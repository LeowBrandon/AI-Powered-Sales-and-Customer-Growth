// Executable policy specification. Intentionally independent of the agent's filters.
import { items, POLICY_MODES } from '../src/catalog.js'

export const addOns = items.filter((item) => item.category !== 'Mains')

export function feasible(context) {
  const present = new Set(
    items.filter((item) => context.basket[item.id] > 0).map((item) => item.category),
  )
  if (context.optOut || !present.has('Mains')) return []
  const congested = context.congestedStations || []
  return addOns.filter(
    (item) =>
      !present.has(item.category) &&
      !context.out.includes(item.id) &&
      item.price <= context.budget &&
      (!context.busy || item.seconds <= 30) &&
      !congested.includes(item.station) &&
      !(context.deliveryMeltGuard && context.channel === 'Delivery' && item.meltable),
  )
}

export function passes(row, modeId = 'balanced') {
  const mode = POLICY_MODES[modeId] || POLICY_MODES.balanced
  const lcb = (row.lift - mode.lcbZ * row.se) * (row.netMargin ?? row.gain / Math.max(1e-9, row.lift))
  return (
    (row.netMargin === undefined || row.netMargin > 0) &&
    row.gain >= mode.minGain &&
    row.confidence >= mode.minConfidence &&
    lcb >= 0
  )
}

export const passesV1Strict = (row) => row.gain >= 0.15 && row.confidence >= 0.975
