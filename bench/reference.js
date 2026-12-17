// Executable policy specification. Intentionally independent of the agent's filters.
import { items } from '../src/catalog.js'

export const addOns = items.filter((item) => item.category !== 'Mains')

export function feasible(context) {
  const present = new Set(
    items.filter((item) => context.basket[item.id] > 0).map((item) => item.category),
  )
  if (context.optOut || !present.has('Mains')) return []
  return addOns.filter(
    (item) =>
      !present.has(item.category) &&
      !context.out.includes(item.id) &&
      item.price <= context.budget &&
      (!context.busy || item.seconds <= 30),
  )
}

export const passes = (row) => row.gain >= 0.15 && row.confidence >= 0.975
