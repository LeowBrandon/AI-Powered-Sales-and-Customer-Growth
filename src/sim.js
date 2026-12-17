// Scenario generator. Hidden response curves are hypotheses, never used by inference.
import { defaultContext, extras } from './catalog.js'
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function sample(r) {
  const one = (xs) => xs[Math.floor(r() * xs.length)]
  const basket = {}
  if (r() > 0.045) basket[one(['burger', 'chicken', 'coney'])] = r() < 0.22 ? 2 : 1
  for (const [chance, ids] of [
    [0.38, ['fries', 'rings']],
    [0.35, ['rb', 'float']],
    [0.12, ['waffle', 'cone']],
  ]) {
    if (r() < chance) basket[one(ids)] = 1
  }
  return {
    ...defaultContext,
    basket,
    period: one(['Lunch', 'Afternoon', 'Dinner']),
    channel: one(['Dine-in', 'Delivery', 'Takeaway']),
    budget: one([4, 6, 8, 10, 10, 12]),
    out: extras.filter(() => r() < 0.08).map((i) => i.id),
    busy: r() < 0.18,
    optOut: r() < 0.05,
  }
}
export function truth({ basket: b, period, channel }, id) {
  const side = +!!(b.fries || b.rings),
    drink = +!!(b.float || b.rb)
  const group = +((b.burger || 0) + (b.coney || 0) + (b.chicken || 0) > 1)
  const hot = +(period === 'Afternoon'),
    late = +(period === 'Dinner')
  const dine = +(channel === 'Dine-in'),
    delivery = +(channel === 'Delivery')
  const chicken = +!!b.chicken,
    coney = +!!b.coney
  // Latent spontaneous demand, then effect of a visible prompt in log-odds.
  const [a, d] = {
    float: [
      -2.3 + 0.38 * dine + 0.25 * side + 0.2 * hot,
      0.17 + 0.42 * dine + 0.23 * side + 0.25 * hot - 0.29 * delivery - 0.19 * chicken,
    ],
    rb: [
      -1.76 + 0.35 * chicken + 0.21 * side,
      0.3 + 0.4 * chicken + 0.21 * delivery - 0.24 * dine + 0.14 * side,
    ],
    fries: [
      -1.85 + 0.4 * drink + 0.16 * group,
      0.39 + 0.29 * coney + 0.21 * drink + 0.22 * delivery - 0.26 * chicken,
    ],
    rings: [-2.17 + 0.24 * late, 0.3 + 0.49 * chicken + 0.24 * late + 0.14 * drink - 0.32 * coney],
    waffle: [
      -2.78 + 0.38 * hot + 0.32 * group,
      0.04 + 0.5 * hot + 0.27 * dine + 0.45 * group - 0.34 * delivery + 0.2 * hot * group,
    ],
    cone: [-2 + 0.18 * hot, 0.38 + 0.46 * hot + 0.14 * dine - 0.73 * delivery + 0.36 * group],
  }[id]
  const sigmoid = (x) => 1 / (1 + Math.exp(-x))
  return { base: sigmoid(a), prob: sigmoid(a + d) }
}
