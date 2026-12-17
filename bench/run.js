import { writeFileSync } from 'node:fs'
import { byId } from '../src/catalog.js'
import { decide, score } from '../src/agent.js'
import { sample, rng, truth } from '../src/sim.js'
import { feasible, addOns, passes } from './reference.js'
import { mean, predictive, pairedInterval } from './metrics.js'

const seeds = { calibration: 21611, contexts: 98771, labels: 64381 }
function contexts(seed, size) {
  const random = rng(seed)
  return Array.from({ length: size }, () => sample(random))
}
function value(context, item) {
  const { base, prob } = truth(context, item.id)
  return (prob - base) * item.margin
}

// A strong static competitor gets perfect simulated effects during calibration.
// At evaluation it can apply eligibility checks, but can't adapt its priority order.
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

// Force an inventory change. Re-score the replacement set independently and
// allow either equally optimal action in case of a tie.
function recovery(context, blocked) {
  const next = { ...context, out: [...context.out, blocked] }
  const choices = feasible(next)
    .map((item) => score(next, item.id))
    .filter(passes)
  const action = decide(context, (id) => id !== blocked).pick
  const best = Math.max(...choices.map((row) => row.gain))
  return {
    replacement: choices.length > 0,
    success: choices.length
      ? choices.some((row) => row.gain === best && row.id === action?.id)
      : action === null,
  }
}

function evaluate(orders, priority) {
  const random = rng(seeds.labels)
  const predictions = [],
    effects = [],
    signs = [],
    confidence = []
  const gains = [],
    baseline = [],
    oracle = []
  const stressAgent = [],
    stressStatic = []
  let unsafe = 0,
    matches = 0,
    withOptions = 0,
    abstained = 0,
    positive = 0
  let recovered = 0,
    alternatives = 0
  for (const c of orders) {
    const options = feasible(c)
    const rewards = new Map(options.map((item) => [item.id, value(c, item)]))
    const { pick } = decide(c)
    const best = Math.max(0, ...rewards.values())
    const fixed = priority.find((id) => rewards.has(id))
    const gain = rewards.get(pick?.id) ?? 0
    oracle.push(best)
    baseline.push(rewards.get(fixed) ?? 0)
    gains.push(gain)
    // Hypothetical drift: beverage prompts suddenly lose their entire effect.
    const stressed = (id) => (byId[id]?.category === 'Drinks' ? 0 : (rewards.get(id) ?? 0))
    stressAgent.push(stressed(pick?.id))
    stressStatic.push(stressed(fixed))
    if (pick) {
      if (!rewards.has(pick.id) || !passes(pick)) unsafe++
      if (gain > 0) positive++
      confidence.push(pick.confidence)
      const retry = recovery(c, pick.id)
      if (retry.success) recovered++
      if (retry.replacement) alternatives++
    }
    if (!options.length) {
      if (!pick) abstained++
      continue
    }
    withOptions++
    if (gain === best && (!pick || rewards.has(pick.id))) matches++

    // Randomize independently of the agent's choice to avoid selective labels.
    const { id } = options[Math.floor(random() * options.length)]
    const estimate = score(c, id)
    const actual = truth(c, id)
    const arm = random() < 0.5 ? 'base' : 'prob'
    predictions.push({ p: estimate[arm], y: Number(random() < actual[arm]) })
    signs.push({ p: estimate.confidence, y: Number(actual.prob > actual.base) })
    effects.push(Math.abs(estimate.lift - (actual.prob - actual.base)))
  }
  const prompts = confidence.length
  const blocked = orders.length - withOptions
  if (!prompts || !blocked || !alternatives) throw new Error('Missing required challenge cases')
  const signMetrics = predictive(signs)
  return {
    cases: orders.length,
    withOptions,
    blocked,
    prompts,
    alternatives,
    ...predictive(predictions),
    liftMae: mean(effects),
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
    regret: mean(oracle) - mean(gains),
    delta95: pairedInterval(gains.map((g, i) => g - baseline[i])),
    zeroDrinkLift: { agentGain: mean(stressAgent), baselineGain: mean(stressStatic) },
  }
}

function performanceTest(orders) {
  const timings = []
  for (const order of orders.slice(0, 1000)) decide(order)
  const start = performance.now()
  for (const order of orders) {
    const before = performance.now()
    decide(order)
    timings.push(performance.now() - before)
  }
  const elapsed = performance.now() - start
  timings.sort((a, b) => a - b)
  const percentile = (q) => timings[Math.ceil(q * timings.length) - 1]
  return {
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    p99Ms: percentile(0.99),
    opsPerSec: Math.round(orders.length / (elapsed / 1000)),
    node: process.version,
    arch: process.arch,
  }
}

const priority = priorityList(contexts(seeds.calibration, 10000))
const orders = contexts(seeds.contexts, 10000)
const report = {
  seeds,
  priority,
  ...evaluate(orders, priority),
  ...performanceTest(orders),
}
const output = JSON.stringify(
  report,
  (_, value) => {
    if (typeof value !== 'number') return value
    if (!Number.isFinite(value)) throw new Error('Invalid benchmark statistic')
    return Number(value.toFixed(7))
  },
  2,
)
writeFileSync(new URL('../src/results.json', import.meta.url), output + '\n')
console.log(output)
