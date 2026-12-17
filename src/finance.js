// Commercial projection & 3-arm pilot power analysis engine for A&W Malaysia.
// Preserves exact v1 baseline arithmetic while adding channel commission drag,
// substitution/abandonment stress testing, and dual-comparator pilot power.

export const assumptions = {
  stores: 20,
  orders: 350,
  lift: 5,
  price: 6,
  margin: 3.6,
  setup: 60000,
  monthly: 6000,
  deliverySharePct: 0,
  deliveryCommissionPct: 22,
  substitutionPct: 0,
  abandonmentLossRm: 0,
}

export function project(input) {
  const {
    stores,
    orders,
    lift,
    price,
    margin,
    setup,
    monthly,
    deliverySharePct = 0,
    deliveryCommissionPct = 22,
    substitutionPct = 0,
    abandonmentLossRm = 0,
  } = input

  const volume = stores * orders * 30
  const units = (volume * lift) / 100

  // Effective unit contribution after delivery aggregator commission drag & substitution
  const commissionDrag = (deliverySharePct / 100) * (deliveryCommissionPct / 100) * price
  const effectiveMargin = Math.max(0, (margin - commissionDrag) * (1 - substitutionPct / 100))

  const monthlyContribution = units * effectiveMargin - volume * abandonmentLossRm
  const cost = setup + 12 * monthly
  const cash = monthlyContribution - monthly
  const net = cash * 12 - setup
  const breakEven =
    effectiveMargin > 0
      ? ((cost / 12 + volume * abandonmentLossRm) / (volume * effectiveMargin)) * 100
      : null

  return {
    volume,
    units,
    effectiveMargin,
    revenue: units * price * 12,
    contribution: monthlyContribution * 12,
    cost,
    cash,
    net,
    roi: cost ? net / cost : null,
    breakEven,
    payback: cash > 0 ? setup / cash : null,
  }
}

// 3-Arm Randomized Controlled Pilot Power Calculator:
// Compares Float v2 against BOTH:
//   (1) Current checkout (silence) — must clear total annualized cost hurdle
//   (2) Static popularity priority — must clear incremental AI cost hurdle
export function pilot(
  a,
  { stores = 12, daily = 250, sd = 6, days = 56, design = 1, staticShare = 0.72 } = {},
) {
  const f = project(a)
  const hurdle = f.cost / (f.volume * 12)
  const expected = (f.effectiveMargin * a.lift) / 100 - (a.abandonmentLossRm || 0)
  const gap = expected - hurdle
  const zSum = 1.96 + 0.84 // two-sided 95% CI, 80% power
  const target = gap > 0 ? Math.ceil(2 * ((zSum * sd) / gap) ** 2 * design) : null
  const available = Math.floor((stores * daily * days) / 3)

  // Secondary gate: incremental advantage over static popularity rule
  // Assume static rule costs 40% of AI rollout and captures `staticShare` of AI lift
  const aiExtraHurdle = hurdle * 0.6
  const advantageOverStatic = expected * (1 - staticShare)
  const staticGap = advantageOverStatic - aiExtraHurdle
  const targetVsStatic =
    staticGap > 0 ? Math.ceil(2 * ((zSum * sd) / staticGap) ** 2 * design) : null

  return {
    hurdle,
    expected,
    target,
    available,
    advantageOverStatic,
    aiExtraHurdle,
    targetVsStatic,
  }
}

// Separate phased portfolio scenario for Opportunities 2 (Acquisition Bandit) & 3 (VoC Retention).
// Kept strictly isolated from the core Opportunity 1 business case so management can evaluate each gate independently.
export function portfolioUpside({
  stores = 20,
  menuVisitorsPerDay = 220,
  heroLiftPp = 1.2,
  avgTicketMargin = 9.5,
  monthlyComplaints = 320,
  preventedChurnRate = 0.25,
  retainedVisitValue = 28,
} = {}) {
  const opp2Annual =
    stores * menuVisitorsPerDay * 365 * (heroLiftPp / 100) * avgTicketMargin
  const opp3Annual = monthlyComplaints * 12 * preventedChurnRate * retainedVisitValue
  return {
    opp2Annual,
    opp3Annual,
    combinedPhasedUpside: opp2Annual + opp3Annual,
  }
}
