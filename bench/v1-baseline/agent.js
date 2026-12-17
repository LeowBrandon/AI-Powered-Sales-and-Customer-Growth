import model from './model.json' with { type: 'json' }
import { features, predict } from './features.js'
import { byId, extras } from '../../src/catalog.js'

export const limits = { gain: 0.15, confidence: 0.975, seconds: 30 }
// Abramowitz-Stegun 26.2.17 normal CDF approximation.
function cdf(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z))
  const tail =
    0.39894228 *
    Math.exp((-z * z) / 2) *
    t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  return z >= 0 ? 1 - tail : tail
}
export function score(context, id) {
  const x = features(context)
  let variance = 0
  const [base, prob] = model.models[id].map(({ w, cov }) => {
    const p = predict(x, w)
    const v = x.reduce((s, a, i) => s + a * cov[i].reduce((t, b, j) => t + b * x[j], 0), 0)
    variance += v * (p * (1 - p)) ** 2
    return p
  })
  const lift = prob - base,
    se = Math.sqrt(variance)
  return { id, base, prob, lift, se, confidence: cdf(lift / se), gain: lift * byId[id].margin }
}
export function valid(c) {
  return (
    c &&
    c.basket &&
    typeof c.basket === 'object' &&
    !Array.isArray(c.basket) &&
    Object.entries(c.basket).every(
      ([id, n]) => Object.hasOwn(byId, id) && Number.isInteger(n) && n > 0 && n <= 9,
    ) &&
    ['Lunch', 'Afternoon', 'Dinner'].includes(c.period) &&
    ['Dine-in', 'Delivery', 'Takeaway'].includes(c.channel) &&
    Array.isArray(c.out) &&
    c.out.every((id) => Object.hasOwn(byId, id)) &&
    Number.isFinite(c.budget) &&
    c.budget >= 0 &&
    typeof c.busy === 'boolean' &&
    typeof c.optOut === 'boolean'
  )
}
// Bounded utility-based agent. Inventory can be supplied as a read-only tool.
// The first feasible plan passing both gates wins. Continue for comparison only.
export function decide(context, inStock = (id) => !context.out.includes(id)) {
  const trace = [],
    ranked = [],
    rejected = []
  let pick = null
  const step = (tool, message) => trace.push({ tool, message })
  function stop(reason) {
    step('Stop', reason)
    return { pick: null, ranked, rejected, trace, reason }
  }
  if (!valid(context)) return stop('Check order inputs before suggesting an item.')
  if (context.optOut) return stop('Customer declined suggestions.')
  const categories = new Set(Object.keys(context.basket).map((id) => byId[id].category))
  if (!categories.has('Mains')) return stop('Add a main to explore pairings.')
  const options = extras.filter((i) => !categories.has(i.category))
  step('Inspect', options.length + ' complementary items to consider.')
  if (!options.length) return stop('Every add-on category is already covered.')
  const plan = options.map((i) => score(context, i.id)).sort((a, b) => b.gain - a.gain)
  step('Predict', 'Ranked by extra purchase probability × unit contribution.')
  for (const candidate of plan) {
    const i = byId[candidate.id]
    let available = false
    try {
      available = inStock(i.id) === true
    } catch {
      ranked.length = 0
      return stop('Inventory check failed. Hold suggestions.')
    }
    const issue =
      i.price > context.budget
        ? 'Over budget'
        : context.busy && i.seconds > limits.seconds
          ? 'Prep time exceeds 30s'
          : context.out.includes(i.id) || !available
            ? 'Unavailable'
            : null
    const gate =
      candidate.gain < limits.gain
        ? 'Below RM 0.15 gain'
        : candidate.confidence < limits.confidence
          ? 'Low confidence'
          : null
    if (!issue) ranked.push({ ...candidate, gate })
    if (issue || gate) {
      rejected.push({ ...candidate, reason: issue || gate })
      if (!pick) step('Replan', i.name + ' · ' + (issue || gate))
    } else if (!pick) {
      pick = candidate
      step('Verify', i.name + ' clears availability, cost, prep and evidence checks.')
    }
  }
  if (!pick) return stop('No pairing clears all constraints and evidence thresholds.')
  step('Propose', 'Ask for approval before showing one full-price suggestion.')
  return { pick, ranked, rejected, trace, reason: null }
}
