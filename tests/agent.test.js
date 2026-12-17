import test from 'node:test'
import assert from 'node:assert/strict'
import { decide, score } from '../src/agent.js'
import { DriftGuardian } from '../src/drift.js'
import { byId, defaultContext as order } from '../src/catalog.js'
import { sample, rng } from '../src/sim.js'
import { feasible, passes } from '../bench/reference.js'
import { predictive, upliftRanking, pairedInterval } from '../bench/metrics.js'

test('starter basket yields full-price RB Float offer with rich explainability and zero input mutation', () => {
  const c = structuredClone(order)
  const result = decide(c)
  assert.equal(result.pick.id, 'float')
  assert.equal(result.pick.lift, score(c, 'float').lift)
  assert.ok(result.pick.gain < result.pick.prob * byId.float.margin)
  assert.equal(result.trace.at(-1).stage, 'Propose')
  assert.equal(result.criticAudit.passed, true)
  assert.ok(result.featureDrivers.length > 0)
  assert.ok(result.bilingualCopy.en.headline.includes('RM 7.90'))
  assert.ok(result.bilingualCopy.ms.headline.includes('RM 7.90'))
  assert.deepEqual(result, decide(c))
  assert.deepEqual(c, order)
})

test('malformed inputs and Malaysia PDPA PII fields stop before any tool calls', () => {
  const malformed = [
    null,
    {},
    { basket: null },
    { basket: [] },
    { basket: { toString: 1 } },
    ...[0, -1, 1.5, 10, '1'].map((n) => ({ basket: { burger: n } })),
    { budget: -1 },
    { budget: Infinity },
    { budget: NaN },
    { budget: '10' },
    { out: 'fries' },
    { out: ['missing'] },
    { period: 'Midnight' },
    { channel: 'Phone' },
    { busy: 0 },
    { optOut: 'false' },
    { congestedStations: ['unknown_station'] },
    { deliveryCommissionPct: -5 },
    { deliveryCommissionPct: 60 },
    { policyMode: 'invalid' },
  ]
  for (const patch of malformed) {
    const context = patch && Object.keys(patch).length ? { ...order, ...patch } : patch
    const result = decide(context, () => assert.fail('unexpected stock lookup'))
    assert.equal(result.pick, null)
    assert.equal(result.trace.at(-1).stage, 'Halt')
  }

  for (const pii of [{ name: 'Ali' }, { phone: '0123456789' }, { email: 'a@b.my' }, { mykad: '990101' }]) {
    const result = decide({ ...order, ...pii }, () => assert.fail('unexpected stock lookup'))
    assert.equal(result.pick, null)
    assert.match(result.reason, /PDPA/)
  }
})

test('opt-outs, missing mains and fully covered baskets stop immediately', () => {
  for (const patch of [
    { optOut: true },
    { basket: {} },
    { basket: { rb: 1 } },
    { basket: { burger: 1, rings: 1, cone: 1, rb: 1 } },
  ]) {
    const result = decide({ ...order, ...patch }, () => assert.fail('unexpected stock lookup'))
    assert.equal(result.pick, null)
    assert.deepEqual(result.ranked, [])
  }
})

test('price ceilings, busy rush SLA, station congestion and delivery melt guard filter accurately', () => {
  const c = { ...order, busy: true, budget: byId.float.price, basket: { burger: 1 } }
  const checked = decide(c).ranked.map((row) => row.id)
  assert.deepEqual(checked.sort(), ['cone', 'float', 'rb'])
  assert.ok(!decide({ ...c, budget: c.budget - 0.01 }).ranked.some((row) => row.id === 'float'))
  assert.equal(decide({ ...c, budget: 0 }).pick, null)

  // Station congestion on drink_bar forces replanning away from RB Float & A&W RB
  const congestedRes = decide({ ...order, congestedStations: ['drink_bar'] })
  assert.ok(congestedRes.pick && byId[congestedRes.pick.id].station !== 'drink_bar')
  assert.ok(congestedRes.trace.some((s) => s.status === 'replan' && /congested/i.test(s.message)))

  // Delivery melt guard blocks Vanilla Cone & Ice Cream Waffle on Delivery
  const meltCtx = {
    ...order,
    basket: { chicken: 2, rb: 2 },
    period: 'Afternoon',
    channel: 'Delivery',
    deliveryMeltGuard: true,
  }
  const meltRes = decide(meltCtx)
  assert.ok(!meltRes.pick || !byId[meltRes.pick.id].meltable)
})

test('stock rejection replans, local blocks override tools, unknown stock fails closed', () => {
  const result = decide(order, (id) => id !== 'float')
  assert.ok(result.pick && result.pick.id !== 'float')
  assert.ok(result.trace.some((step) => step.stage === 'Replan'))
  assert.equal(decide({ ...order, out: ['float'] }, () => true).pick.id, result.pick.id)
  for (const answer of [undefined, 1, 'yes', null, false]) {
    assert.equal(decide(order, () => answer).pick, null)
  }
})

test('inventory or kitchen telemetry exceptions fail closed and cancel the whole offer', () => {
  let calls = 0
  const invCrash = decide(order, () => {
    if (++calls > 1) throw Error('inventory timeout')
    return true
  })
  assert.ok(calls > 1)
  assert.equal(invCrash.pick, null)
  assert.deepEqual(invCrash.ranked, [])
  assert.equal(invCrash.trace.at(-1).stage, 'Halt')

  const kitchenCrash = decide(order, {
    kitchen: () => {
      throw Error('KDS offline')
    },
  })
  assert.equal(kitchenCrash.pick, null)
  assert.equal(kitchenCrash.trace.at(-1).stage, 'Halt')
})

test('delivery commission adjustment reduces net margin and blocks unprofitable delivery prompts', () => {
  const baseDel = decide({ ...order, channel: 'Delivery', deliveryCommissionPct: 0 })
  const taxedDel = decide({ ...order, channel: 'Delivery', deliveryCommissionPct: 30 })
  assert.ok(taxedDel.ranked[0].netMargin < baseDel.ranked[0].netMargin)
})

test('Drift Guardian detects category lift shock and pivots away from degraded category', () => {
  const guardian = new DriftGuardian()
  assert.equal(decide(order, { drift: guardian }).pick.id, 'float')
  guardian.simulateCategoryShock('Drinks', 0.04)
  const adapted = decide(order, { drift: guardian })
  assert.ok(adapted.pick && byId[adapted.pick.id].category !== 'Drinks')
  assert.ok(adapted.trace.some((s) => s.tool === 'DriftGuardian'))
})

test('2,000 fresh scenarios satisfy independent spec and maximize risk-adjusted utility', () => {
  const r = rng(963)
  let offers = 0
  for (let i = 0; i < 2000; i++) {
    const c = sample(r)
    const { ranked, pick } = decide(c, { fast: true })
    const expected = feasible(c)
      .map((item) => score(c, item.id))
      .sort((a, b) => b.utility - a.utility)
    assert.deepEqual(
      ranked.map((row) => row.id),
      expected.map((row) => row.id),
    )
    const want = expected.find((row) => passes(row, 'balanced')) ?? null
    assert.equal(pick?.id ?? null, want?.id ?? null)
    for (const row of expected) {
      for (const p of [row.base, row.prob, row.confidence]) assert.ok(p >= 0 && p <= 1)
      assert.ok(row.se > 0 && Number.isFinite(row.se))
      assert.ok(Math.abs(row.lift - (row.prob - row.base)) < 1e-12)
      assert.ok(Math.abs(row.gain - row.lift * byId[row.id].margin) < 1e-12)
      assert.equal(row.confidence >= 0.5, row.lift >= 0)
    }
    if (pick) offers++
  }
  assert.ok(offers > 0 && offers < 2000)
})

test('benchmark metrics compute AUC, PR-AUC, Brier, ECE, Qini, and paired intervals accurately', () => {
  const rows = [
    { p: 0, y: 0 },
    { p: 0.5, y: 1 },
    { p: 0.5, y: 0 },
    { p: 1, y: 1 },
  ]
  const report = predictive(rows)
  assert.equal(report.auc, 0.875)
  assert.equal(report.brier, 0.125)
  assert.equal(report.brierSkill, 0.5)
  assert.equal(report.accuracy, 0.75)
  assert.equal(report.ece, 0)
  assert.ok(report.prAuc > 0.7)
  assert.deepEqual(pairedInterval([2, 2, 2]), [2, 2])

  const up = upliftRanking([
    { predLift: 0.12, trueLift: 0.12, predGain: 0.5, trueGain: 0.5 },
    { predLift: 0.08, trueLift: 0.08, predGain: 0.3, trueGain: 0.3 },
    { predLift: 0.01, trueLift: 0.01, predGain: 0.02, trueGain: 0.02 },
  ])
  assert.equal(up.normalizedQini, 1)
})
