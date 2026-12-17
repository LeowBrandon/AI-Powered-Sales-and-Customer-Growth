export const mean = (values) => values.reduce((sum, x) => sum + x, 0) / values.length

// Probability that a random positive ranks above a random negative. Split ties evenly.
function auc(sorted, positives) {
  let wins = 0
  let negatives = 0
  for (let i = 0; i < sorted.length; ) {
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

// Average Precision (PR-AUC) for imbalanced binary purchase outcomes.
function prAuc(descSorted, positives) {
  let tp = 0
  let ap = 0
  for (let i = 0; i < descSorted.length; i++) {
    if (descSorted[i].y) {
      tp++
      ap += tp / (i + 1)
    }
  }
  return positives ? ap / positives : 0
}

// Find optimal F1 and balanced accuracy operating point across candidate probability thresholds.
function optimalOperatingPoint(rows, positives) {
  const negatives = rows.length - positives
  let bestF1 = 0
  let bestRec = 0
  let bestPrec = 0
  let bestThr = 0.2
  let bestBalAcc = 0.5
  for (let t = 5; t <= 50; t++) {
    const thr = t / 100
    let tp = 0
    let fp = 0
    let tn = 0
    for (let i = 0; i < rows.length; i++) {
      const pred = rows[i].p >= thr
      if (pred && rows[i].y) tp++
      else if (pred && !rows[i].y) fp++
      else if (!pred && !rows[i].y) tn++
    }
    const prec = tp + fp > 0 ? tp / (tp + fp) : 0
    const rec = positives > 0 ? tp / positives : 0
    const spec = negatives > 0 ? tn / negatives : 0
    const f1 = prec + rec > 0 ? (2 * prec * rec) / (prec + rec) : 0
    const bal = (rec + spec) / 2
    if (bal > bestBalAcc) bestBalAcc = bal
    if (f1 > bestF1) {
      bestF1 = f1
      bestRec = rec
      bestPrec = prec
      bestThr = thr
    }
  }
  return {
    optimalThreshold: bestThr,
    optimalF1: bestF1,
    optimalRecall: bestRec,
    optimalPrecision: bestPrec,
    balancedAccuracy: bestBalAcc,
  }
}

export function predictive(rows) {
  const sorted = rows.slice().sort((a, b) => a.p - b.p)
  const desc = sorted.slice().reverse()
  const positives = rows.reduce((n, row) => n + row.y, 0)
  const bins = Array.from({ length: 10 }, (_, idx) => ({
    binStart: idx / 10,
    binEnd: (idx + 1) / 10,
    count: 0,
    sum: 0,
    hits: 0,
  }))
  for (const { p, y } of rows) {
    const bin = bins[Math.min(9, Math.max(0, Math.floor(p * 10)))]
    bin.count++
    bin.sum += p
    bin.hits += y
  }
  const prevalence = positives / rows.length
  const brier = mean(rows.map(({ p, y }) => (p - y) ** 2))
  const op = optimalOperatingPoint(rows, positives)
  const reliabilityBins = bins
    .filter((b) => b.count > 0)
    .map((b) => ({
      binStart: b.binStart,
      binEnd: b.binEnd,
      count: b.count,
      meanPred: b.sum / b.count,
      meanObs: b.hits / b.count,
    }))

  return {
    predictions: rows.length,
    accuracy: mean(rows.map(({ p, y }) => Number(p >= 0.5 === Boolean(y)))),
    majorityAccuracy: Math.max(positives, rows.length - positives) / rows.length,
    auc: auc(sorted, positives),
    prAuc: prAuc(desc, positives),
    recall: rows.filter(({ p, y }) => y && p >= 0.5).length / positives,
    ...op,
    brier,
    brierSkill: 1 - brier / (prevalence * (1 - prevalence)),
    ece: bins.reduce((n, bin) => n + Math.abs(bin.sum - bin.hits), 0) / rows.length,
    logLoss: mean(rows.map(({ p, y }) => -Math.log(Math.max(1e-15, y ? p : 1 - p)))),
    observedRate: prevalence,
    predictedRate: mean(rows.map(({ p }) => p)),
    reliabilityBins,
  }
}

// Compute Qini coefficient, normalized Qini (AUUC ratio vs random), and decile uplift curve.
// Input rows: [{ predLift, trueLift, predGain, trueGain }]
export function upliftRanking(rows) {
  const n = rows.length
  const byPred = rows.slice().sort((a, b) => b.predGain - a.predGain)
  const byOracle = rows.slice().sort((a, b) => b.trueGain - a.trueGain)
  const totalGain = rows.reduce((s, r) => s + r.trueGain, 0)

  let areaModel = 0
  let areaOracle = 0
  let cumModel = 0
  let cumOracle = 0
  for (let i = 0; i < n; i++) {
    cumModel += byPred[i].trueGain
    cumOracle += byOracle[i].trueGain
    areaModel += cumModel
    areaOracle += cumOracle
  }
  const areaRandom = (totalGain * (n + 1)) / 2
  const qiniGain = (areaModel - areaRandom) / (n * n)
  const oracleQiniGain = (areaOracle - areaRandom) / (n * n)
  const normalizedQini = oracleQiniGain > 0 ? qiniGain / oracleQiniGain : 0

  // 10 cumulative deciles for plotting the Qini / Uplift Gain curve in Benchmarks UI
  const deciles = [{ pct: 0, modelCum: 0, randomCum: 0, oracleCum: 0 }]
  let cm = 0
  let co = 0
  for (let d = 1; d <= 10; d++) {
    const start = Math.floor(((d - 1) * n) / 10)
    const end = Math.floor((d * n) / 10)
    for (let i = start; i < end; i++) {
      cm += byPred[i].trueGain
      co += byOracle[i].trueGain
    }
    deciles.push({
      pct: d * 10,
      modelCum: cm / n,
      randomCum: (totalGain * (d / 10)) / n,
      oracleCum: co / n,
    })
  }

  return {
    qiniGain,
    normalizedQini,
    auuc: areaModel / (n * n),
    oracleAuuc: areaOracle / (n * n),
    deciles,
  }
}

// Sampling uncertainty over independent contexts; the simulator fixes treatment effects.
export function pairedInterval(deltas) {
  const center = mean(deltas)
  const variance = deltas.reduce((s, x) => s + (x - center) ** 2, 0) / (deltas.length - 1)
  const radius = 1.96 * Math.sqrt(variance / deltas.length)
  return [center - radius, center + radius]
}
