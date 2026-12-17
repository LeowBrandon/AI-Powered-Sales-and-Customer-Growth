import test from 'node:test'
import assert from 'node:assert/strict'
import { decide, score } from '../src/agent.js'
import { byId, defaultContext as order } from '../src/catalog.js'
import { sample, rng } from '../src/sim.js'
import { feasible, passes } from '../bench/reference.js'
import { predictive, pairedInterval } from '../bench/metrics.js'

test('the starter basket yields an incremental full-price offer without mutating input', () => {
  const c = structuredClone(order)
  const result = decide(c)
  assert.equal(result.pick.id, 'float')
  assert.deepEqual(result.pick, score(c, 'float'))
  assert.ok(result.pick.gain < result.pick.prob * byId.float.margin)
  assert.equal(result.trace.at(-1).tool, 'Propose')
  assert.deepEqual(result, decide(c))
  assert.deepEqual(c, order)
})

test('malformed inputs stop before any tool calls', () => {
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
  ]
  for (const patch of malformed) {
    const context = patch && Object.keys(patch).length ? { ...order, ...patch } : patch
    const result = decide(context, () => assert.fail('unexpected stock lookup'))
    assert.equal(result.pick, null)
    assert.equal(result.trace.at(-1).tool, 'Stop')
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

test('price ceilings are inclusive and a busy kitchen only sees quick items', () => {
  const c = { ...order, busy: true, budget: byId.float.price, basket: { burger: 1 } }
  const checked = decide(c).ranked.map((row) => row.id)
  assert.deepEqual(checked.sort(), ['cone', 'float', 'rb'])
  assert.ok(!decide({ ...c, budget: c.budget - 0.01 }).ranked.some((row) => row.id === 'float'))
  assert.equal(decide({ ...c, budget: 0 }).pick, null)
})

test('stock rejection replans, local blocks override tools, unknown stock fails closed', () => {
  const result = decide(order, (id) => id !== 'float')
  assert.equal(result.pick.id, 'cone')
  assert.ok(result.trace.some((step) => step.tool === 'Replan'))
  assert.equal(decide({ ...order, out: ['float'] }, () => true).pick.id, 'cone')
  for (const answer of [undefined, 1, 'yes', null, false]) {
    assert.equal(decide(order, () => answer).pick, null)
  }
})

test('an inventory exception after initial selection cancels the whole offer', () => {
  let calls = 0
  const result = decide(order, () => {
    if (++calls > 1) throw Error('inventory timeout')
    return true
  })
  assert.ok(calls > 1)
  assert.equal(result.pick, null)
  assert.deepEqual(result.ranked, [])
  assert.equal(result.trace.at(-1).tool, 'Stop')
})

test('low confidence blocks an otherwise profitable offer', () => {
  const c = { ...order, basket: { coney: 2, rings: 1, cone: 1 }, channel: 'Takeaway' }
  const result = decide(c)
  assert.ok(result.ranked[0].gain >= 0.15)
  assert.ok(result.ranked[0].confidence < 0.975)
  assert.equal(result.pick, null)
})

test('an available, high-confidence pairing can still earn too little to offer', () => {
  const c = {
    ...order,
    basket: { chicken: 1, rings: 1 },
    channel: 'Takeaway',
    period: 'Dinner',
    out: ['float', 'rb', 'waffle'],
  }
  const result = decide(c)
  assert.deepEqual(
    result.ranked.map((row) => row.id),
    ['cone'],
  )
  assert.ok(result.ranked[0].confidence >= 0.975)
  assert.ok(result.ranked[0].gain < 0.15)
  assert.equal(result.pick, null)
})

test('2,000 fresh scenarios satisfy the independent filter and maximize predicted gain', () => {
  const r = rng(963)
  let offers = 0
  for (let i = 0; i < 2000; i++) {
    const c = sample(r)
    const { ranked, pick } = decide(c)
    const expected = feasible(c)
      .map((item) => score(c, item.id))
      .sort((a, b) => b.gain - a.gain)
    assert.deepEqual(
      ranked.map((row) => row.id),
      expected.map((row) => row.id),
    )
    assert.deepEqual(pick, expected.find(passes) ?? null)
    for (const row of expected) {
      for (const p of [row.base, row.prob, row.confidence]) assert.ok(p >= 0 && p <= 1)
      assert.ok(row.se > 0 && Number.isFinite(row.se))
      assert.equal(row.lift, row.prob - row.base)
      assert.equal(row.gain, row.lift * byId[row.id].margin)
      assert.equal(row.confidence >= 0.5, row.lift >= 0)
    }
    if (pick) offers++
  }
  assert.ok(offers > 0 && offers < 2000)
})

test('benchmark math handles score ties, exact endpoints and constant paired effects', () => {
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
  assert.deepEqual(pairedInterval([2, 2, 2]), [2, 2])
})
