// Opportunity 2: Hero-Slot Acquisition Contextual Bandit Agent ("Win the First Order").
// Selects the highest-converting full-price signature pairing for A&W Malaysia's
// digital menu / kiosk hero slot using Contextual LinUCB / Ridge-Shrunk Linear Bandit
// sharing statistical strength across Daypart, Weather, and Outlet Format features,
// with live SKU stock constraints and zero extra media spend or discounting.

import { byId } from './catalog.js'
import { rng } from './sim.js'

export const HERO_PAIRINGS = [
  {
    id: 'heritage_mug',
    name: 'Heritage Mug Duo',
    nameMs: 'Duo Mug Warisan',
    items: ['coney', 'float'],
    tagline: 'Beef Coney + frosty RB Float — A&W Malaysia classic since 1963',
    taglineMs: 'Coney Daging + RB Float berais — klasik A&W sejak 1963',
    price: +(byId.coney.price + byId.float.price).toFixed(2),
    margin: +(byId.coney.margin + byId.float.margin).toFixed(2),
    primaryItem: 'float',
  },
  {
    id: 'lunch_classic',
    name: 'Mozza Crunch Set',
    nameMs: 'Set Mozza Rangup',
    items: ['burger', 'fries'],
    tagline: 'Mozza Burger + seasoned Curly Fries for quick lunch energy',
    taglineMs: 'Burger Mozza + Kentang Berlingkar untuk makan tengah hari pantas',
    price: +(byId.burger.price + byId.fries.price).toFixed(2),
    margin: +(byId.burger.margin + byId.fries.margin).toFixed(2),
    primaryItem: 'burger',
  },
  {
    id: 'crispy_family',
    name: 'Golden Aroma Pair',
    nameMs: 'Padanan Ayam Golden Aroma',
    items: ['chicken', 'rb'],
    tagline: 'Golden Aroma Chicken + crisp A&W RB poured cold',
    taglineMs: 'Ayam Golden Aroma + A&W RB sejuk segar',
    price: +(byId.chicken.price + byId.rb.price).toFixed(2),
    margin: +(byId.chicken.margin + byId.rb.margin).toFixed(2),
    primaryItem: 'chicken',
  },
  {
    id: 'afternoon_waffle',
    name: 'Afternoon Waffle Treat',
    nameMs: 'Sajian Wafel Petang',
    items: ['waffle', 'float'],
    tagline: 'Warm Ice Cream Waffle + RB Float for Malaysia afternoon heat',
    taglineMs: 'Wafel Aiskrim panas + RB Float untuk petang Malaysia yang hangat',
    price: +(byId.waffle.price + byId.float.price).toFixed(2),
    margin: +(byId.waffle.margin + byId.float.margin).toFixed(2),
    primaryItem: 'waffle',
  },
]

export const HERO_BY_ID = Object.fromEntries(HERO_PAIRINGS.map((h) => [h.id, h]))
export const WEATHERS = ['Hot & Sunny', 'Rainy / Cool']
export const OUTLET_TYPES = ['Shopping Mall', 'Drive-Thru', 'Highway R&R']
export const HERO_PERIODS = ['Lunch', 'Afternoon', 'Dinner']

const HDIM = 6 // [1, hot, afternoon, dinner, driveThru, highwayRnR]

export function heroFeatures({ period, weather, outletType }) {
  return [
    1,
    weather === 'Hot & Sunny' ? 1 : 0,
    period === 'Afternoon' ? 1 : 0,
    period === 'Dinner' ? 1 : 0,
    outletType === 'Drive-Thru' ? 1 : 0,
    outletType === 'Highway R&R' ? 1 : 0,
  ]
}

// Synthetic ground-truth visitor-to-order conversion probabilities (used ONLY for
// simulation and benchmark evaluation — never read by the bandit agent).
export function heroTrueConversion({ period, weather, outletType }, heroId) {
  const hot = weather === 'Hot & Sunny' ? 1 : 0
  const rain = 1 - hot
  const lunch = period === 'Lunch' ? 1 : 0
  const afternoon = period === 'Afternoon' ? 1 : 0
  const dinner = period === 'Dinner' ? 1 : 0
  const mall = outletType === 'Shopping Mall' ? 1 : 0
  const drive = outletType === 'Drive-Thru' ? 1 : 0
  const rnr = outletType === 'Highway R&R' ? 1 : 0

  const logits = {
    heritage_mug: -1.78 + 0.44 * hot + 0.38 * rnr + 0.22 * afternoon - 0.16 * rain,
    lunch_classic: -1.58 + 0.52 * lunch + 0.42 * drive + 0.18 * rain - 0.26 * afternoon,
    crispy_family: -1.68 + 0.56 * dinner + 0.36 * rain + 0.28 * drive + 0.22 * rnr - 0.2 * afternoon,
    afternoon_waffle: -2.02 + 0.86 * afternoon + 0.52 * mall + 0.44 * hot - 0.65 * drive - 0.38 * lunch,
  }
  return 1 / (1 + Math.exp(-logits[heroId]))
}

// Contextual LinUCB with Sherman-Morrison O(d^2) online inverse updates per arm.
export class HeroBanditAgent {
  constructor(opts = {}) {
    this.alpha = opts.alpha ?? 0.65 // initial exploration coefficient (decays with impressions)
    this.lambda = opts.lambda ?? 2.0
    this.totalPulls = 0
    this.arms = {}
    for (const h of HERO_PAIRINGS) {
      const aInv = Array.from({ length: HDIM }, (_, i) =>
        Array.from({ length: HDIM }, (_, j) => (i === j ? 1 / this.lambda : 0)),
      )
      this.arms[h.id] = {
        aInv,
        b: new Float64Array(HDIM),
        theta: new Float64Array(HDIM),
        impressions: 0,
        conversions: 0,
      }
      // Optimistic initial prior (~24% conversion) ensures every arm is cleanly sampled early
      this.arms[h.id].b[0] = 0.24 * this.lambda
      this.arms[h.id].theta[0] = 0.24
    }
  }

  _quadForm(aInv, x) {
    let q = 0
    for (let i = 0; i < HDIM; i++) {
      if (!x[i]) continue
      let rowDot = 0
      const row = aInv[i]
      for (let j = 0; j < HDIM; j++) if (x[j]) rowDot += row[j]
      q += rowDot
    }
    return Math.max(1e-8, q)
  }

  select(ctx, { out = [], explore = true } = {}) {
    const trace = []
    const x = heroFeatures(ctx)
    const available = HERO_PAIRINGS.filter((h) => !h.items.some((id) => out.includes(id)))
    trace.push({
      tool: 'StockCheck',
      message: `${available.length} of ${HERO_PAIRINGS.length} hero pairings in stock for ${ctx.period} · ${ctx.weather} · ${ctx.outletType}.`,
    })
    if (!available.length) {
      trace.push({ tool: 'Stop', message: 'All signature hero pairings have sold-out components.' })
      return { pick: null, candidates: [], trace }
    }

    const activeAlpha = explore ? this.alpha / Math.sqrt(1 + this.totalPulls / 900) : 0
    const scored = available.map((h) => {
      const arm = this.arms[h.id]
      let rawMean = 0
      for (let i = 0; i < HDIM; i++) rawMean += arm.theta[i] * x[i]
      const meanConv = Math.min(0.65, Math.max(0.01, rawMean))
      const sdConv = Math.sqrt(this._quadForm(arm.aInv, x) * meanConv * (1 - meanConv))
      const ucbConv = explore ? meanConv + activeAlpha * sdConv : meanConv
      return {
        ...h,
        meanConv,
        sdConv,
        expectedMarginPerVisitor: meanConv * h.margin,
        score: ucbConv * h.margin,
        impressions: arm.impressions,
        conversions: arm.conversions,
        ci95: [Math.max(0, meanConv - 1.96 * sdConv), Math.min(1, meanConv + 1.96 * sdConv)],
      }
    })
    scored.sort((a, b) => b.score - a.score)
    const pick = scored[0]
    trace.push({
      tool: explore ? 'ContextualLinUCB' : 'PosteriorRanker',
      message: `Selected ${pick.name} (est. ${(pick.meanConv * 100).toFixed(1)}% conv × RM ${pick.margin.toFixed(2)} = RM ${pick.expectedMarginPerVisitor.toFixed(2)}/visitor).`,
    })
    return { pick, candidates: scored, trace }
  }

  // O(d^2) Sherman-Morrison exact online ridge inverse update
  update(ctx, heroId, converted) {
    const arm = this.arms[heroId]
    if (!arm) return
    this.totalPulls += 1
    const x = heroFeatures(ctx)
    const y = converted ? 1 : 0
    arm.impressions += 1
    if (converted) arm.conversions += 1

    // v = A^-1 x
    const v = new Float64Array(HDIM)
    for (let i = 0; i < HDIM; i++) {
      let s = 0
      const row = arm.aInv[i]
      for (let j = 0; j < HDIM; j++) if (x[j]) s += row[j]
      v[i] = s
    }
    let denom = 1
    for (let i = 0; i < HDIM; i++) if (x[i]) denom += v[i]

    for (let i = 0; i < HDIM; i++) {
      const row = arm.aInv[i]
      const vi = v[i] / denom
      for (let j = 0; j < HDIM; j++) row[j] -= vi * v[j]
    }
    for (let i = 0; i < HDIM; i++) {
      if (x[i]) arm.b[i] += y
    }
    for (let i = 0; i < HDIM; i++) {
      let s = 0
      const row = arm.aInv[i]
      for (let j = 0; j < HDIM; j++) s += row[j] * arm.b[j]
      arm.theta[i] = s
    }
  }
}

export function runBanditSimulation(sessions = 5000, seed = 88421) {
  const r = rng(seed)
  const agent = new HeroBanditAgent()
  const one = (xs) => xs[Math.floor(r() * xs.length)]
  const staticHeroId = 'lunch_classic'

  let banditReward = 0
  let staticReward = 0
  let oracleReward = 0
  let banditHits = 0
  let staticHits = 0
  let optimalMatches = 0
  let lateMatches = 0
  const lateStart = Math.floor(sessions * 0.6)
  const checkpoints = []

  const t0 = performance.now()
  for (let i = 1; i <= sessions; i++) {
    const ctx = {
      period: one(HERO_PERIODS),
      weather: one(WEATHERS),
      outletType: one(OUTLET_TYPES),
    }
    const out = r() < 0.08 ? [one(['waffle', 'float', 'fries', 'rb'])] : []
    const { pick } = agent.select(ctx, { out, explore: true })

    const eligible = HERO_PAIRINGS.filter((h) => !h.items.some((id) => out.includes(id)))
    let bestReward = 0
    let bestId = null
    for (const h of eligible) {
      const rew = heroTrueConversion(ctx, h.id) * h.margin
      if (rew > bestReward) {
        bestReward = rew
        bestId = h.id
      }
    }
    const chosenTrueConv = pick ? heroTrueConversion(ctx, pick.id) : 0
    const chosenReward = pick ? chosenTrueConv * pick.margin : 0

    const staticPick = eligible.find((h) => h.id === staticHeroId) || eligible[0] || null
    const staticConv = staticPick ? heroTrueConversion(ctx, staticPick.id) : 0
    const sRew = staticPick ? staticConv * staticPick.margin : 0

    if (pick) {
      const converted = r() < chosenTrueConv
      agent.update(ctx, pick.id, converted)
      if (converted) banditHits++
    }
    if (staticPick && r() < staticConv) staticHits++

    banditReward += chosenReward
    staticReward += sRew
    oracleReward += bestReward
    if (pick && pick.id === bestId) {
      optimalMatches++
      if (i > lateStart) lateMatches++
    }

    if (i % 500 === 0 || i === 100 || i === 250) {
      checkpoints.push({
        session: i,
        banditMean: +(banditReward / i).toFixed(4),
        staticMean: +(staticReward / i).toFixed(4),
        oracleMean: +(oracleReward / i).toFixed(4),
        cumRegret: +(oracleReward - banditReward).toFixed(2),
        staticCumRegret: +(oracleReward - staticReward).toFixed(2),
      })
    }
  }
  const elapsedMs = performance.now() - t0

  return {
    agent,
    metrics: {
      sessions,
      banditMarginPerVisitor: banditReward / sessions,
      staticMarginPerVisitor: staticReward / sessions,
      oracleMarginPerVisitor: oracleReward / sessions,
      liftVsStaticPct: banditReward / staticReward - 1,
      avgRegret: (oracleReward - banditReward) / sessions,
      staticRegret: (oracleReward - staticReward) / sessions,
      regretReductionPct: 1 - (oracleReward - banditReward) / (oracleReward - staticReward),
      overallOptimalMatch: optimalMatches / sessions,
      convergedOptimalMatch: lateMatches / (sessions - lateStart),
      banditConvRate: banditHits / sessions,
      staticConvRate: staticHits / sessions,
      latencyUsPerDecision: (elapsedMs * 1000) / sessions,
      checkpoints,
    },
  }
}

const prewarmed = runBanditSimulation(5000, 88421)
export const defaultHeroAgent = prewarmed.agent
export const defaultHeroMetrics = prewarmed.metrics

export function recommendHero(ctx, out = []) {
  return defaultHeroAgent.select(ctx, { out, explore: false })
}
