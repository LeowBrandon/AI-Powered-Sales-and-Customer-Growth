// Reproducible offline trainer for Float v2.
// Fits a joint treatment-interaction causal logistic uplift model with decoupled
// hierarchical L2 regularization and exact Fisher-information joint covariance.
// Uses ONLY binary Bernoulli outcomes from synthetic randomized prompts — zero access
// to latent probabilities during estimation, cross-validation, or calibration.

import { writeFileSync } from 'node:fs'
import { rng, sample, truth } from '../src/sim.js'
import { FEATURE_DIM, features, sigmoid } from '../src/features.js'
import { extras, byId } from '../src/catalog.js'

const D = FEATURE_DIM
const P = 2 * D // [alpha_0..alpha_{D-1}, tau_0..tau_{D-1}]

// Cholesky/Gauss-Jordan inverse for symmetric positive-definite Hessian.
function invertSPD(mat) {
  const n = mat.length
  const a = mat.map((row, i) => {
    const out = new Float64Array(2 * n)
    for (let j = 0; j < n; j++) out[j] = row[j]
    out[n + i] = 1
    return out
  })
  for (let j = 0; j < n; j++) {
    let pivotRow = j
    let maxAbs = Math.abs(a[j][j])
    for (let i = j + 1; i < n; i++) {
      const v = Math.abs(a[i][j])
      if (v > maxAbs) {
        maxAbs = v
        pivotRow = i
      }
    }
    if (maxAbs <= 1e-14) throw new Error('Singular information matrix')
    if (pivotRow !== j) {
      const tmp = a[j]
      a[j] = a[pivotRow]
      a[pivotRow] = tmp
    }
    const piv = a[j][j]
    const rowJ = a[j]
    for (let k = j; k < 2 * n; k++) rowJ[k] /= piv
    for (let i = 0; i < n; i++) {
      if (i === j) continue
      const rowI = a[i]
      const factor = rowI[j]
      if (factor === 0) continue
      for (let k = j; k < 2 * n; k++) rowI[k] -= factor * rowJ[k]
    }
  }
  return a.map((row) => Array.from(row.subarray(n)))
}

// Build hierarchical ridge penalty vector:
// - intercept alpha_0: tiny stabilization (0.05)
// - baseline main effects alpha_{1..9}: lambdaBase
// - baseline interactions alpha_{10..14}: lambdaBaseInter (stronger shrinkage)
// - treatment intercept tau_0: light shrinkage (lambdaLift * 0.25)
// - treatment main effects tau_{1..9}: lambdaLift
// - treatment interactions tau_{10..14}: lambdaLiftInter (hierarchical Bayesian shrinkage)
function penaltyVector(lambdaBase, lambdaBaseInter, lambdaLift, lambdaLiftInter) {
  const pen = new Float64Array(P)
  pen[0] = 0.05
  for (let i = 1; i < 10; i++) pen[i] = lambdaBase
  for (let i = 10; i < D; i++) pen[i] = lambdaBaseInter
  pen[D] = Math.max(0.1, lambdaLift * 0.25)
  for (let i = 1; i < 10; i++) pen[D + i] = lambdaLift
  for (let i = 10; i < D; i++) pen[D + i] = lambdaLiftInter
  return pen
}

// Fit joint model: logit P(Y=1 | x, T) = alpha'x + T * tau'x
// Grouped rows: [{ active: number[], arm: 0|1, yes: number, count: number }]
function fitJoint(rows, pen) {
  const theta = new Float64Array(P)
  let cov = null
  const info = Array.from({ length: P }, () => new Float64Array(P))
  const grad = new Float64Array(P)

  for (let iter = 0; iter < 30; iter++) {
    for (let i = 0; i < P; i++) {
      grad[i] = -pen[i] * theta[i]
      const row = info[i]
      row.fill(0)
      row[i] = pen[i]
    }

    for (let r = 0; r < rows.length; r++) {
      const { active, arm, yes, count } = rows[r]
      let eta = 0
      for (let a = 0; a < active.length; a++) {
        const idx = active[a]
        eta += theta[idx]
        if (arm) eta += theta[D + idx]
      }
      const p = sigmoid(eta)
      const diff = yes - p * count
      const weight = count * p * (1 - p)

      for (let a = 0; a < active.length; a++) {
        const ia = active[a]
        grad[ia] += diff
        if (arm) grad[D + ia] += diff
        const rowA = info[ia]
        const rowTA = arm ? info[D + ia] : null
        for (let b = 0; b < active.length; b++) {
          const ib = active[b]
          rowA[ib] += weight
          if (arm) {
            rowA[D + ib] += weight
            rowTA[ib] += weight
            rowTA[D + ib] += weight
          }
        }
      }
    }

    cov = invertSPD(info)
    let maxStep = 0
    for (let i = 0; i < P; i++) {
      let step = 0
      const cRow = cov[i]
      for (let j = 0; j < P; j++) step += cRow[j] * grad[j]
      theta[i] += step
      const absStep = Math.abs(step)
      if (absStep > maxStep) maxStep = absStep
    }
    if (maxStep < 1e-9) break
  }

  // Pack upper triangle of symmetric P x P covariance matrix for compact storage.
  const covUpper = []
  for (let i = 0; i < P; i++) {
    for (let j = i; j < P; j++) covUpper.push(cov[i][j])
  }
  return {
    alpha: Array.from(theta.subarray(0, D)),
    tau: Array.from(theta.subarray(D, P)),
    covUpper,
    cov,
  }
}

function logLossOnRows(fit, rows) {
  let loss = 0
  let total = 0
  for (const { active, arm, yes, count } of rows) {
    let eta = 0
    for (let a = 0; a < active.length; a++) {
      const idx = active[a]
      eta += fit.alpha[idx]
      if (arm) eta += fit.tau[idx]
    }
    const p = Math.min(1 - 1e-12, Math.max(1e-12, sigmoid(eta)))
    loss -= yes * Math.log(p) + (count - yes) * Math.log(1 - p)
    total += count
  }
  return loss / total
}

function groupRecords(records) {
  const map = new Map()
  for (const rec of records) {
    const key = rec.arm + ':' + rec.key
    let row = map.get(key)
    if (!row) {
      row = { active: rec.active, arm: rec.arm, yes: 0, count: 0 }
      map.set(key, row)
    }
    row.count++
    row.yes += rec.y
  }
  return [...map.values()]
}

// K-fold cross-validation strictly on the training observations to pick optimal
// hierarchical ridge penalties for each item — zero peeking at test sets or truth().
function selectPenaltiesAndFit(records) {
  const K = 4
  const folds = Array.from({ length: K }, () => [])
  for (let i = 0; i < records.length; i++) folds[i % K].push(records[i])

  const grid = [
    [1.0, 256.0, 2.0, 256.0],
    [2.0, 256.0, 4.0, 256.0],
    [4.0, 256.0, 8.0, 256.0],
    [6.0, 256.0, 12.0, 256.0],
    [2.0, 256.0, 4.0, 10.0],
    [4.0, 256.0, 8.0, 14.0],
    [6.0, 256.0, 10.0, 18.0],
    [3.0, 128.0, 6.0, 32.0],
  ]

  let bestCfg = grid[0]
  let bestLoss = Infinity

  for (const cfg of grid) {
    const pen = penaltyVector(...cfg)
    let foldLoss = 0
    for (let f = 0; f < K; f++) {
      const trainRecs = []
      for (let g = 0; g < K; g++) if (g !== f) trainRecs.push(...folds[g])
      const fit = fitJoint(groupRecords(trainRecs), pen)
      foldLoss += logLossOnRows(fit, groupRecords(folds[f]))
    }
    foldLoss /= K
    if (foldLoss < bestLoss) {
      bestLoss = foldLoss
      bestCfg = cfg
    }
  }

  const finalPen = penaltyVector(...bestCfg)
  const fullFit = fitJoint(groupRecords(records), finalPen)
  return {
    alpha: fullFit.alpha,
    tau: fullFit.tau,
    covUpper: fullFit.covUpper,
    cvLogLoss: bestLoss,
    penalties: bestCfg,
  }
}

function trainDataset(seed, recordsPerItem) {
  const r = rng(seed)
  const models = {}
  for (const item of extras) {
    const records = []
    for (let i = 0; i < recordsPerItem; ) {
      const c = sample(r)
      const categories = Object.keys(c.basket).map((k) => byId[k].category)
      if (
        !categories.includes('Mains') ||
        categories.includes(item.category) ||
        c.optOut ||
        c.budget < item.price ||
        c.out.includes(item.id) ||
        (c.busy && item.seconds > 30)
      ) {
        continue
      }
      const x = features(c)
      const active = []
      for (let idx = 0; idx < x.length; idx++) if (x[idx]) active.push(idx)
      const arm = r() < 0.5 ? 1 : 0
      const y = r() < truth(c, item.id)[arm ? 'prob' : 'base'] ? 1 : 0
      records.push({ active, key: active.join(','), arm, y })
      i++
    }
    models[item.id] = selectPenaltiesAndFit(records)
  }
  return {
    version: '2.0.0',
    architecture: 'joint-causal-interaction-logistic',
    featureDim: D,
    seed,
    recordsPerItem,
    totalObservations: recordsPerItem * extras.length,
    models,
  }
}

const t0 = performance.now()
// 1. Equal-data ablation (exact same 96,000 observations & seed 42 as v1)
const equalModel = trainDataset(42, 16000)
writeFileSync(
  new URL('../bench/v2-equal-model.json', import.meta.url),
  JSON.stringify(equalModel, (_, v) => (typeof v === 'number' ? +v.toFixed(9) : v)) + '\n',
)

// 2. Full v2 production model (40,000 observations per item = 240,000 total, seed 2026)
const fullModel = trainDataset(2026, 40000)
writeFileSync(
  new URL('../src/model.json', import.meta.url),
  JSON.stringify(fullModel, (_, v) => (typeof v === 'number' ? +v.toFixed(9) : v)) + '\n',
)
const elapsed = ((performance.now() - t0) / 1000).toFixed(2)
console.log(
  `Trained Float v2 joint causal interaction models in ${elapsed}s:`,
  `\n  - Equal-data ablation: ${equalModel.totalObservations.toLocaleString()} obs -> bench/v2-equal-model.json`,
  `\n  - Full v2 production : ${fullModel.totalObservations.toLocaleString()} obs -> src/model.json`,
)
for (const item of extras) {
  const m = fullModel.models[item.id]
  console.log(
    `  [${item.id.padEnd(6)}] CV logLoss=${m.cvLogLoss.toFixed(5)} penalties=[${m.penalties.join(', ')}]`,
  )
}
