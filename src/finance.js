export const assumptions = {
  stores: 20,
  orders: 350,
  lift: 5,
  price: 6,
  margin: 3.6,
  setup: 60000,
  monthly: 6000,
}
export function project({ stores, orders, lift, price, margin, setup, monthly }) {
  const volume = stores * orders * 30
  const units = (volume * lift) / 100
  const cost = setup + 12 * monthly
  const cash = units * margin - monthly
  return {
    volume,
    units,
    revenue: units * price * 12,
    contribution: units * margin * 12,
    cost,
    cash,
    net: cash * 12 - setup,
    roi: cost ? (cash * 12 - setup) / cost : null,
    breakEven: (cost / (12 * volume * margin)) * 100,
    payback: cash > 0 ? setup / cash : null,
  }
}
// Illustrative independent-session approximation. Re-estimate variance and
// outlet-day dependence from a pre-period before enrolling a live sample.
export function pilot(a, { stores = 12, daily = 250, sd = 6, days = 56, design = 1 } = {}) {
  const { volume, cost } = project(a)
  const hurdle = cost / (volume * 12)
  const expected = (a.margin * a.lift) / 100
  const gap = expected - hurdle
  const target = gap > 0 ? Math.ceil(2 * (((1.96 + 0.84) * sd) / gap) ** 2 * design) : null
  const available = Math.floor((stores * daily * days) / 3)
  return { hurdle, expected, target, available }
}
