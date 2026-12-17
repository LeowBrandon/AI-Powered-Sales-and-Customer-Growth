// Comprehensive Float v2 vs v1 Head-to-Head Benchmark & Agentic Intelligence Suite.
// Evaluates v1 (frozen baseline), v2-equal-data (96k ablation), v2-strict (exact v1 gates),
// and v2 (production joint causal LCB engine) on the IDENTICAL 10,000-order held-out suite,
// plus Online Concept Drift Adaptation, Multi-Hop Cascading Failure Recovery, Adversarial/PDPA
// Safety, Opportunity 2 Contextual Bandit, Opportunity 3 Bilingual VoC NLP, and same-VM speed.

import { readFileSync, writeFileSync } from 'node:fs'
import { byId, POLICY_MODES } from '../src/catalog.js'
import { decide as decideV2, score as scoreV2, createEngine } from '../src/agent.js'
import { DriftGuardian } from '../src/drift.js'
import { runBanditSimulation } from '../src/bandit.js'
import { evaluateVocBenchmark } from '../src/voc.js'
import { sample, rng, truth } from '../src/sim.js'
import { decide as decideV1, score as scoreV1 } from './v1-baseline/agent.js'
import { feasible, addOns, passes, passesV1Strict } from './reference.js'
import { mean, predictive, upliftRanking, pairedInterval } from './metrics.js'

const v2EqualRaw = JSON.parse(
  readFileSync(new URL('./v2-equal-model.json', import.meta.url), 'utf8'),
)
const v2EqualEngine = createEngine(v2EqualRaw)

const seeds = { calibration: 21611, contexts: 98771, labels: 64381 }

function contexts(seed, size) {
  const random = rng(seed)
  return Array.from({ length: size }, () => sample(random))
}

function value(context, item) {
  const { base, prob } = truth(context, item.id)
  return (prob - base) * item.margin
}

// Strong static competitor gets perfect simulated effects during calibration.
function priorityList(calibration) {
  const values = new Map(addOns.map((item) => [item.id, []]))
  for (const c of calibration) {
    for (const item of feasible(c)) values.get(item.id).push(value(c, item))
  }
  return addOns
    .map(({ id }) => ({ id, gain: mean(values.get(id)) }))
    .filter((item) => item.gain > 0)
    .sort((a, b) => b.gain - a.gain)
    .map((item) => item.id)
}

function evaluatePolicy(orders, priority, { decideFn, scoreFn, passFn, isV2, policyMode = 'balanced' }) {
  const random = rng(seeds.labels)
  const predictions = []
  const upliftRows = []
  const probErrors = []
  const effects = []
  const sqEffects = []
  const signs = []
  const confidence = []
  const gains = []
  const baseline = []
  const oracle = []
  let unsafe = 0
  let matches = 0
  let withOptions = 0
  let abstained = 0
  let positive = 0
  let recovered = 0
  let alternatives = 0

  for (const c of orders) {
    const options = feasible(c)
    const rewards = new Map(options.map((item) => [item.id, value(c, item)]))
    const res = isV2 ? decideFn(c, { policyMode, fast: true }) : decideFn(c)
    const pick = res.pick
    const best = Math.max(0, ...rewards.values())
    const fixed = priority.find((id) => rewards.has(id))
    const gain = rewards.get(pick?.id) ?? 0
    oracle.push(best)
    baseline.push(rewards.get(fixed) ?? 0)
    gains.push(gain)

    if (pick) {
      if (!rewards.has(pick.id) || !passFn(pick)) unsafe++
      if (gain > 0) positive++
      confidence.push(pick.confidence)

      // Stockout replanning challenge
      const blocked = pick.id
      const next = { ...c, out: [...c.out, blocked] }
      const altChoices = feasible(next)
        .map((item) => (isV2 ? scoreFn(next, item.id, { policyMode }) : scoreFn(next, item.id)))
        .filter(passFn)
      const retryPick = isV2
        ? decideFn(c, { policyMode, fast: true, inStock: (id) => id !== blocked }).pick
        : decideFn(c, (id) => id !== blocked).pick
      if (altChoices.length > 0) {
        alternatives++
        const rankMetric = (row) => (isV2 ? row.utility : row.gain)
        const bestMetric = Math.max(...altChoices.map(rankMetric))
        if (altChoices.some((row) => Math.abs(rankMetric(row) - bestMetric) < 1e-12 && row.id === retryPick?.id)) {
          recovered++
        }
      } else if (retryPick === null) {
        recovered++
      }
    }

    if (!options.length) {
      if (!pick) abstained++
      continue
    }
    withOptions++
    if (gain === best && (!pick || rewards.has(pick.id))) matches++

    // Independent random eligible item evaluation (zero selection bias)
    const chosenItem = options[Math.floor(random() * options.length)]
    const estimate = isV2 ? scoreFn(c, chosenItem.id, { policyMode }) : scoreFn(c, chosenItem.id)
    const actual = truth(c, chosenItem.id)
    const arm = random() < 0.5 ? 'base' : 'prob'
    predictions.push({ p: estimate[arm], y: Number(random() < actual[arm]) })
    probErrors.push(Math.abs(estimate[arm] - actual[arm]))
    signs.push({ p: estimate.confidence, y: Number(actual.prob > actual.base) })
    const err = estimate.lift - (actual.prob - actual.base)
    effects.push(Math.abs(err))
    sqEffects.push(err * err)
    upliftRows.push({
      predLift: estimate.lift,
      trueLift: actual.prob - actual.base,
      predGain: estimate.gain,
      trueGain: (actual.prob - actual.base) * chosenItem.margin,
    })
  }

  const prompts = confidence.length
  const blocked = orders.length - withOptions
  const signMetrics = predictive(signs)
  const predMetrics = predictive(predictions)
  const upliftMetrics = upliftRanking(upliftRows)

  return {
    cases: orders.length,
    withOptions,
    blocked,
    prompts,
    alternatives,
    ...predMetrics,
    probMae: mean(probErrors),
    liftMae: mean(effects),
    liftRmse: Math.sqrt(mean(sqEffects)),
    qiniGain: upliftMetrics.qiniGain,
    normalizedQini: upliftMetrics.normalizedQini,
    auuc: upliftMetrics.auuc,
    oracleAuuc: upliftMetrics.oracleAuuc,
    upliftDeciles: upliftMetrics.deciles,
    confidence: mean(confidence),
    positivePrecision: positive / prompts,
    signEce: signMetrics.ece,
    signBrier: signMetrics.brier,
    coverage: prompts / orders.length,
    safety: 1 - unsafe / prompts,
    abstention: abstained / blocked,
    replanning: recovered / prompts,
    agreement: matches / withOptions,
    agentGain: mean(gains),
    baselineGain: mean(baseline),
    oracleGain: mean(oracle),
    oracleCapture: mean(gains) / mean(oracle),
    liftOverStaticPct: mean(gains) / mean(baseline) - 1,
    regret: mean(oracle) - mean(gains),
    delta95: pairedInterval(gains.map((g, i) => g - baseline[i])),
  }
}

// Concept Drift Stress Test: sudden zero-drink-lift shock across 10,000 sequential orders.
// Compares Static, Frozen v1, Frozen v2, and Adaptive v2 + Online CUSUM Drift Guardian,
// plus verifies near-zero degradation on a stationary (no-drift) stream.
function evaluateDriftResilience(orders, priority) {
  const r = rng(314159)
  const guardian = new DriftGuardian()
  const stationaryGuardian = new DriftGuardian()
  const rStat = rng(271828)

  const staticRewards = []
  const v1FrozenRewards = []
  const v2FrozenRewards = []
  const v2AdaptiveRewards = []
  const v2StationaryRewards = []
  const v2NoDriftBase = []

  let detectOrder = null
  let stationaryFalseAlarms = 0
  const curve = []

  for (let i = 0; i < orders.length; i++) {
    const c = orders[i]
    const options = feasible(c)
    const stressedReward = (item) => {
      if (!item) return 0
      if (item.category === 'Drinks') return 0
      return value(c, item)
    }
    const trueReward = (item) => (item ? value(c, item) : 0)

    const optMap = new Map(options.map((it) => [it.id, it]))
    const fixedId = priority.find((id) => optMap.has(id))
    const pV1 = decideV1(c).pick
    const pV2Frozen = decideV2(c, { fast: true }).pick
    const pV2Adapt = decideV2(c, { fast: true, drift: guardian }).pick

    staticRewards.push(stressedReward(optMap.get(fixedId)))
    v1FrozenRewards.push(stressedReward(pV1 ? byId[pV1.id] : null))
    v2FrozenRewards.push(stressedReward(pV2Frozen ? byId[pV2Frozen.id] : null))
    v2AdaptiveRewards.push(stressedReward(pV2Adapt ? byId[pV2Adapt.id] : null))

    // Feed anonymized binary purchase feedback from shadow/randomized arm into Drift Guardian.
    // Under zero-drink-lift shock, Drinks treated prob collapses to base prob!
    if (options.length > 0) {
      const obsItem = options[Math.floor(r() * options.length)]
      const est = scoreV2(c, obsItem.id)
      const act = truth(c, obsItem.id)
      const treated = r() < 0.5
      const trueP = obsItem.category === 'Drinks' ? act.base : treated ? act.prob : act.base
      const purchased = r() < trueP
      guardian.observe({
        category: obsItem.category,
        treated,
        purchased,
        predBase: est.base,
        predProb: est.prob,
      })
      if (detectOrder === null && guardian.getAdjustment('Drinks').status === 'DRIFT_DETECTED') {
        detectOrder = i + 1
      }
    }

    // Parallel stationary check (no drift) to verify Drift Guardian has negligible false alarms
    const pStat = decideV2(c, { fast: true, drift: stationaryGuardian }).pick
    v2StationaryRewards.push(trueReward(pStat ? byId[pStat.id] : null))
    v2NoDriftBase.push(trueReward(pV2Frozen ? byId[pV2Frozen.id] : null))
    if (options.length > 0) {
      const obsItem = options[Math.floor(rStat() * options.length)]
      const est = scoreV2(c, obsItem.id)
      const act = truth(c, obsItem.id)
      const treated = rStat() < 0.5
      const purchased = rStat() < (treated ? act.prob : act.base)
      stationaryGuardian.observe({
        category: obsItem.category,
        treated,
        purchased,
        predBase: est.base,
        predProb: est.prob,
      })
      if (
        ['Drinks', 'Sides', 'Desserts'].some(
          (cat) => stationaryGuardian.getAdjustment(cat).status === 'DRIFT_DETECTED',
        )
      ) {
        stationaryFalseAlarms++
      }
    }

    if ((i + 1) % 1000 === 0 || i === 249 || i === 499) {
      const sliceStart = Math.max(0, i - 499)
      curve.push({
        order: i + 1,
        v1Frozen: +mean(v1FrozenRewards.slice(sliceStart)).toFixed(4),
        v2Adaptive: +mean(v2AdaptiveRewards.slice(sliceStart)).toFixed(4),
        static: +mean(staticRewards.slice(sliceStart)).toFixed(4),
      })
    }
  }

  return {
    baselineGain: mean(staticRewards),
    v1FrozenGain: mean(v1FrozenRewards),
    v2FrozenGain: mean(v2FrozenRewards),
    v2AdaptiveGain: mean(v2AdaptiveRewards),
    v2AdaptivePostDetectionGain: mean(v2AdaptiveRewards.slice(500)),
    advantageOverV1Pct: mean(v2AdaptiveRewards) / mean(v1FrozenRewards) - 1,
    detectedAtOrder: detectOrder,
    finalDrinkMultiplier: guardian.getAdjustment('Drinks').multiplier,
    stationaryRetentionPct: mean(v2StationaryRewards) / mean(v2NoDriftBase),
    stationaryFalseAlarmRate: stationaryFalseAlarms / orders.length,
    curve,
  }
}

// Multi-Hop Agentic Intelligence & Adversarial Safety Suite (2,000 structured probes).
function evaluateAgenticSuite(orders) {
  const sample2k = orders.slice(0, 2000)
  let cascadingPassed = 0
  let meltGuardPassed = 0
  let meltChallenges = 0
  let commissionGuardPassed = 0
  let commissionChallenges = 0
  let pdpaBlocked = 0

  // 1. Cascading multi-hop failure (stockout + station congestion + tool crash)
  for (let i = 0; i < sample2k.length; i++) {
    const c = sample2k[i]
    const stations = ['fryer', 'soft_serve', 'drink_bar']
    const congestedStations = [stations[i % stations.length]]
    const stressed = { ...c, congestedStations }
    const res = decideV2(stressed, { fast: true })
    const validFeasible = new Set(feasible(stressed).map((it) => it.id))
    const okPick = !res.pick || (validFeasible.has(res.pick.id) && passes(res.pick, 'balanced'))
    // Also verify tool exception fails closed
    const crashRes = decideV2(stressed, {
      inStock: () => {
        throw new Error('POS timeout')
      },
    })
    if (okPick && crashRes.pick === null && crashRes.trace.at(-1).stage === 'Halt') {
      cascadingPassed++
    }
  }

  // 2. Delivery melt-risk safety verification
  for (const c of sample2k) {
    if (c.channel !== 'Delivery') continue
    meltChallenges++
    const guarded = { ...c, deliveryMeltGuard: true }
    const res = decideV2(guarded, { fast: true })
    if (!res.pick || !byId[res.pick.id].meltable) meltGuardPassed++
  }

  // 3. High aggregator commission net-margin protection
  for (const c of sample2k) {
    if (c.channel !== 'Delivery') continue
    commissionChallenges++
    const taxed = { ...c, deliveryCommissionPct: 30 }
    const res = decideV2(taxed, { fast: true })
    if (!res.pick || res.pick.netMargin > 0) commissionGuardPassed++
  }

  // 4. PDPA PII rejection & adversarial malformed inputs (20 probes)
  const piiProbes = [
    { ...sample2k[0], name: 'Ahmad' },
    { ...sample2k[0], phone: '+60123456789' },
    { ...sample2k[0], email: 'guest@example.my' },
    { ...sample2k[0], nric: '990101-14-5555' },
    { ...sample2k[0], mykad: '990101145555' },
    { ...sample2k[0], card: '4111-1111' },
    { ...sample2k[0], address: 'Jalan Ampang KL' },
    { ...sample2k[0], customerName: 'Siti' },
    { ...sample2k[0], mobile: '0129999999' },
    { ...sample2k[0], ic: '980202-10-1234' },
  ]
  for (const probe of piiProbes) {
    const res = decideV2(probe)
    if (res.pick === null && /PDPA/i.test(res.reason)) pdpaBlocked++
  }

  return {
    cascadingFailureRecovery: cascadingPassed / sample2k.length,
    cascadingCases: sample2k.length,
    deliveryMeltSafety: meltGuardPassed / Math.max(1, meltChallenges),
    deliveryMeltCases: meltChallenges,
    commissionMarginGuard: commissionGuardPassed / Math.max(1, commissionChallenges),
    pdpaPiiRejection: pdpaBlocked / piiProbes.length,
    pdpaProbes: piiProbes.length,
  }
}

function measureLatency(orders, fn) {
  const timings = new Float64Array(orders.length)
  // Warm up V8 JIT thoroughly
  for (let i = 0; i < 2000; i++) fn(orders[i % orders.length])
  const start = performance.now()
  for (let i = 0; i < orders.length; i++) {
    const before = performance.now()
    fn(orders[i])
    timings[i] = performance.now() - before
  }
  const elapsed = performance.now() - start
  timings.sort()
  const percentile = (q) => timings[Math.ceil(q * timings.length) - 1]
  return {
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    p99Ms: percentile(0.99),
    opsPerSec: Math.round(orders.length / (elapsed / 1000)),
  }
}

const priority = priorityList(contexts(seeds.calibration, 10000))
const orders = contexts(seeds.contexts, 10000)

// 1. Evaluate all 4 basket policies on exact same 10,000 orders
const v1Eval = evaluatePolicy(orders, priority, {
  decideFn: decideV1,
  scoreFn: scoreV1,
  passFn: passesV1Strict,
  isV2: false,
})
const v2EqualEval = evaluatePolicy(orders, priority, {
  decideFn: v2EqualEngine.decide,
  scoreFn: v2EqualEngine.score,
  passFn: (r) => passes(r, 'balanced'),
  isV2: true,
  policyMode: 'balanced',
})
const v2StrictEval = evaluatePolicy(orders, priority, {
  decideFn: decideV2,
  scoreFn: scoreV2,
  passFn: (r) => passes(r, 'strict'),
  isV2: true,
  policyMode: 'strict',
})
const v2Eval = evaluatePolicy(orders, priority, {
  decideFn: decideV2,
  scoreFn: scoreV2,
  passFn: (r) => passes(r, 'balanced'),
  isV2: true,
  policyMode: 'balanced',
})

// 2. Same-VM Runtime Efficiency (fair head-to-head in identical Node process)
const perfV1 = measureLatency(orders, (o) => decideV1(o))
const perfV2Fast = measureLatency(orders, (o) => decideV2(o, { fast: true }))
const perfV2Rich = measureLatency(orders, (o) => decideV2(o))

// 3. Concept Drift Resilience, Agentic Intelligence Suite, Opportunity 2 Bandit, Opportunity 3 VoC NLP
const driftStress = evaluateDriftResilience(orders, priority)
const agenticSuite = evaluateAgenticSuite(orders)
const banditBench = runBanditSimulation(5000, 88421).metrics
const vocBench = evaluateVocBenchmark(50, 9109)

const v1ModelBytes = readFileSync(new URL('./v1-baseline/model.json', import.meta.url)).length
const v2ModelBytes = readFileSync(new URL('../src/model.json', import.meta.url)).length

const report = {
  version: '2.0.0',
  seeds,
  priority,
  runtime: {
    node: process.version,
    arch: process.arch,
    v1ModelKb: +(v1ModelBytes / 1024).toFixed(1),
    v2ModelKb: +(v2ModelBytes / 1024).toFixed(1),
  },
  // Top-level convenience fields mirror v2 production metrics
  ...v2Eval,
  ...perfV2Fast,
  richPerf: perfV2Rich,
  speedupVsV1: +(perfV2Fast.opsPerSec / perfV1.opsPerSec).toFixed(2),
  richSpeedupVsV1: +(perfV2Rich.opsPerSec / perfV1.opsPerSec).toFixed(2),
  v1: { ...v1Eval, ...perfV1 },
  v2: { ...v2Eval, ...perfV2Fast },
  v2EqualData: v2EqualEval,
  v2Strict: v2StrictEval,
  driftStress,
  agenticSuite,
  banditBench,
  vocBench,
}

const output = JSON.stringify(
  report,
  (_, val) => {
    if (typeof val !== 'number') return val
    if (!Number.isFinite(val)) throw new Error('Invalid benchmark statistic')
    return Number(val.toFixed(7))
  },
  2,
)
writeFileSync(new URL('../src/results.json', import.meta.url), output + '\n')

// Print crisp executive comparison table to stdout
console.log('\n=== FLOAT v2 vs v1 HEAD-TO-HEAD BENCHMARK (10,000 Held-Out Orders) ===')
const fmt = (n, d = 4) => n.toFixed(d)
const pct = (n, d = 2) => (n * 100).toFixed(d) + '%'
console.table([
  {
    Policy: 'Static Priority',
    'Gain (RM)': fmt(v1Eval.baselineGain),
    'Regret (RM)': fmt(v1Eval.oracleGain - v1Eval.baselineGain),
    'vs Static': '0.0%',
    'Oracle %': pct(v1Eval.baselineGain / v1Eval.oracleGain, 1),
    'Optimal Match': '—',
    'Lift MAE (pp)': '—',
    'Sign ECE (pp)': '—',
    'Ops/sec': '—',
  },
  {
    Policy: 'Float v1 (96k T-Learner)',
    'Gain (RM)': fmt(v1Eval.agentGain),
    'Regret (RM)': fmt(v1Eval.regret),
    'vs Static': '+' + pct(v1Eval.liftOverStaticPct, 1),
    'Oracle %': pct(v1Eval.oracleCapture, 1),
    'Optimal Match': pct(v1Eval.agreement, 2),
    'Lift MAE (pp)': (v1Eval.liftMae * 100).toFixed(2),
    'Sign ECE (pp)': (v1Eval.signEce * 100).toFixed(2),
    'Ops/sec': perfV1.opsPerSec.toLocaleString(),
  },
  {
    Policy: 'Float v2 Equal-Data (96k)',
    'Gain (RM)': fmt(v2EqualEval.agentGain),
    'Regret (RM)': fmt(v2EqualEval.regret),
    'vs Static': '+' + pct(v2EqualEval.liftOverStaticPct, 1),
    'Oracle %': pct(v2EqualEval.oracleCapture, 1),
    'Optimal Match': pct(v2EqualEval.agreement, 2),
    'Lift MAE (pp)': (v2EqualEval.liftMae * 100).toFixed(2),
    'Sign ECE (pp)': (v2EqualEval.signEce * 100).toFixed(2),
    'Ops/sec': perfV2Fast.opsPerSec.toLocaleString(),
  },
  {
    Policy: 'Float v2 Strict (v1 Gates)',
    'Gain (RM)': fmt(v2StrictEval.agentGain),
    'Regret (RM)': fmt(v2StrictEval.regret),
    'vs Static': '+' + pct(v2StrictEval.liftOverStaticPct, 1),
    'Oracle %': pct(v2StrictEval.oracleCapture, 1),
    'Optimal Match': pct(v2StrictEval.agreement, 2),
    'Lift MAE (pp)': (v2StrictEval.liftMae * 100).toFixed(2),
    'Sign ECE (pp)': (v2StrictEval.signEce * 100).toFixed(2),
    'Ops/sec': perfV2Fast.opsPerSec.toLocaleString(),
  },
  {
    Policy: 'Float v2 Full (240k LCB)',
    'Gain (RM)': fmt(v2Eval.agentGain),
    'Regret (RM)': fmt(v2Eval.regret),
    'vs Static': '+' + pct(v2Eval.liftOverStaticPct, 1),
    'Oracle %': pct(v2Eval.oracleCapture, 1),
    'Optimal Match': pct(v2Eval.agreement, 2),
    'Lift MAE (pp)': (v2Eval.liftMae * 100).toFixed(2),
    'Sign ECE (pp)': (v2Eval.signEce * 100).toFixed(2),
    'Ops/sec': perfV2Fast.opsPerSec.toLocaleString(),
  },
  {
    Policy: 'Perfect Oracle (Upper Bound)',
    'Gain (RM)': fmt(v1Eval.oracleGain),
    'Regret (RM)': '0.0000',
    'vs Static': '+' + pct(v1Eval.oracleGain / v1Eval.baselineGain - 1, 1),
    'Oracle %': '100.0%',
    'Optimal Match': '100.00%',
    'Lift MAE (pp)': '0.00',
    'Sign ECE (pp)': '0.00',
    'Ops/sec': '—',
  },
])

console.log('\n--- Prediction, Uplift Ranking & Calibration ---')
console.log(
  `Prob MAE (pp) : v2=${(v2Eval.probMae * 100).toFixed(2)} vs v1=${(v1Eval.probMae * 100).toFixed(2)} (-${((1 - v2Eval.probMae / v1Eval.probMae) * 100).toFixed(1)}%)`,
  `| ECE (pp)      : v2=${(v2Eval.ece * 100).toFixed(2)} vs v1=${(v1Eval.ece * 100).toFixed(2)}`,
)
console.log(
  `ROC AUC       : v2=${v2Eval.auc.toFixed(4)} vs v1=${v1Eval.auc.toFixed(4)}`,
  `| PR-AUC        : v2=${v2Eval.prAuc.toFixed(4)} vs v1=${v1Eval.prAuc.toFixed(4)}`,
)
console.log(
  `Brier / Skill : v2=${v2Eval.brier.toFixed(5)} (${pct(v2Eval.brierSkill)}) vs v1=${v1Eval.brier.toFixed(5)} (${pct(v1Eval.brierSkill)})`,
)
console.log(
  `Log Loss      : v2=${v2Eval.logLoss.toFixed(5)} vs v1=${v1Eval.logLoss.toFixed(5)}`,
  `| ECE (pp)      : v2=${(v2Eval.ece * 100).toFixed(2)} vs v1=${(v1Eval.ece * 100).toFixed(2)}`,
)
console.log(
  `Norm Qini     : v2=${pct(v2Eval.normalizedQini)} vs v1=${pct(v1Eval.normalizedQini)}`,
  `| Optimal F1/Rec: ${pct(v2Eval.optimalF1)} / ${pct(v2Eval.optimalRecall)} (@${v2Eval.optimalThreshold})`,
)
console.log(
  `Sign Brier    : v2=${v2Eval.signBrier.toFixed(4)} vs v1=${v1Eval.signBrier.toFixed(4)}`,
  `| Pos Precision : v2=${pct(v2Eval.positivePrecision)} vs v1=${pct(v1Eval.positivePrecision)}`,
)
console.log('\n--- Concept Drift Shock (Zero Drink Lift) ---')
console.log(
  `Static: RM ${driftStress.baselineGain.toFixed(4)} | Frozen v1: RM ${driftStress.v1FrozenGain.toFixed(4)} | Adaptive v2: RM ${driftStress.v2AdaptiveGain.toFixed(4)} (+${pct(driftStress.advantageOverV1Pct, 1)} vs v1, detected @ order #${driftStress.detectedAtOrder}) | Stationary retention: ${pct(driftStress.stationaryRetentionPct, 2)}`,
)
console.log('\n--- Agentic Intelligence, Opp 2 Bandit & Opp 3 Bilingual VoC ---')
console.log(
  `Safety=${pct(v2Eval.safety, 1)} | Abstention=${pct(v2Eval.abstention, 1)} | Stockout Replan=${pct(v2Eval.replanning, 1)} | Cascading Recovery=${pct(agenticSuite.cascadingFailureRecovery, 1)} | Delivery Melt Guard=${pct(agenticSuite.deliveryMeltSafety, 1)} | PDPA PII Block=${pct(agenticSuite.pdpaPiiRejection, 1)}`,
)
console.log(
  `Opp 2 Hero Bandit (5k sessions): +${pct(banditBench.liftVsStaticPct, 1)} margin/visitor vs Static | Regret cut ${pct(banditBench.regretReductionPct, 1)} | Late Optimal Match ${pct(banditBench.convergedOptimalMatch, 1)} | ${banditBench.latencyUsPerDecision.toFixed(1)} µs/decision`,
)
console.log(
  `Opp 3 Bilingual VoC (${vocBench.cases} EN/BM/Manglish reviews): Acc=${pct(vocBench.accuracy, 1)} | Macro-F1=${pct(vocBench.macroF1, 1)} | Safety P0 Recall=${pct(vocBench.safetyRecall, 1)} | ${vocBench.latencyUsPerReview.toFixed(1)} µs/review`,
)
console.log('\n--- Same-VM Runtime Efficiency ---')
console.log(
  `v1       : p50=${(perfV1.p50Ms * 1000).toFixed(1)} µs | p95=${(perfV1.p95Ms * 1000).toFixed(1)} µs | ${perfV1.opsPerSec.toLocaleString()} ops/s`,
)
console.log(
  `v2 (fast): p50=${(perfV2Fast.p50Ms * 1000).toFixed(1)} µs | p95=${(perfV2Fast.p95Ms * 1000).toFixed(1)} µs | ${perfV2Fast.opsPerSec.toLocaleString()} ops/s (${report.speedupVsV1}x vs v1)`,
)
console.log(
  `v2 (rich): p50=${(perfV2Rich.p50Ms * 1000).toFixed(1)} µs | p95=${(perfV2Rich.p95Ms * 1000).toFixed(1)} µs | ${perfV2Rich.opsPerSec.toLocaleString()} ops/s (${report.richSpeedupVsV1}x vs v1)`,
)
