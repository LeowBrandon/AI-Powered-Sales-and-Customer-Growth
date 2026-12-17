export const mean = (values) => values.reduce((sum, x) => sum + x, 0) / values.length

// Probability that a random positive ranks above a random negative. Split ties evenly.
function auc(sorted, positives) {
  let wins = 0
  let negatives = 0
  for (let i = 0; i < sorted.length;) {
    let end = i
    let hits = 0
    while (end < sorted.length && sorted[end].p === sorted[i].p) {
      hits += sorted[end++].y
    }
    const misses = end - i - hits
    wins += hits * (negatives + misses / 2)
    negatives += misses
    i = end
  }
  if (!positives || !negatives) throw new Error('AUC requires both classes')
  return wins / (positives * negatives)
}

export function predictive(rows) {
  const sorted = rows.slice().sort((a, b) => a.p - b.p)
  const positives = rows.reduce((n, row) => n + row.y, 0)
  const bins = Array.from({ length: 10 }, () => ({ count: 0, sum: 0, hits: 0 }))
  for (const { p, y } of rows) {
    const bin = bins[Math.min(9, Math.floor(p * 10))]
    bin.count++
    bin.sum += p
    bin.hits += y
  }
  const prevalence = positives / rows.length
  const brier = mean(rows.map(({ p, y }) => (p - y) ** 2))
  return {
    predictions: rows.length,
    accuracy: mean(rows.map(({ p, y }) => Number(p >= 0.5 === Boolean(y)))),
    majorityAccuracy: Math.max(positives, rows.length - positives) / rows.length,
    auc: auc(sorted, positives),
    recall: rows.filter(({ p, y }) => y && p >= 0.5).length / positives,
    brier,
    brierSkill: 1 - brier / (prevalence * (1 - prevalence)),
    ece: bins.reduce((n, bin) => n + Math.abs(bin.sum - bin.hits), 0) / rows.length,
    logLoss: mean(rows.map(({ p, y }) => -Math.log(Math.max(1e-15, y ? p : 1 - p)))),
    observedRate: prevalence,
    predictedRate: mean(rows.map(({ p }) => p)),
  }
}

// Sampling uncertainty over independent contexts; the simulator fixes treatment effects.
export function pairedInterval(deltas) {
  const center = mean(deltas)
  const variance = deltas.reduce((s, x) => s + (x - center) ** 2, 0) / (deltas.length - 1)
  const radius = 1.96 * Math.sqrt(variance / deltas.length)
  return [center - radius, center + radius]
}
