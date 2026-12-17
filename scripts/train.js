import { writeFileSync } from 'node:fs'
import { rng, sample, truth } from '../src/sim.js'
import { features, predict } from '../src/features.js'
import { extras, byId } from '../src/catalog.js'

// Small positive-definite matrices. Ridge makes unused feature columns invertible.
function inverse(a) {
  const n = a.length
  const m = a.map((row, i) => row.concat(row.map((_, j) => +(i === j))))
  for (let j = 0; j < n; j++) {
    const pivot = m[j][j]
    if (!(pivot > 0)) throw Error('Ill-conditioned information matrix')
    m[j] = m[j].map((v) => v / pivot)
    for (let i = 0; i < n; i++) {
      if (i === j) continue
      const scale = m[i][j]
      for (let k = 0; k < 2 * n; k++) m[i][k] -= scale * m[j][k]
    }
  }
  return m.map((row) => row.slice(n))
}
// Newton fit on grouped binomial counts. No simulator probabilities enter the fit.
function fit(rows) {
  const n = rows[0].x.length
  let w = Array(n).fill(0),
    cov
  for (let step = 0; step < 25; step++) {
    const info = w.map((_, i) => w.map((_, j) => +(i === j)))
    const gradient = w.map((v) => -v)
    for (const { x, yes, count } of rows) {
      const p = predict(x, w)
      for (let j = 0; j < n; j++) {
        gradient[j] += x[j] * (yes - p * count)
        for (let k = 0; k < n; k++) info[j][k] += x[j] * x[k] * count * p * (1 - p)
      }
    }
    cov = inverse(info)
    const delta = cov.map((row) => row.reduce((s, v, i) => s + v * gradient[i], 0))
    w = w.map((v, i) => v + delta[i])
    if (delta.every((d) => Math.abs(d) < 1e-8)) return { w, cov }
  }
  throw Error('Did not converge')
}
const seed = 42,
  r = rng(seed),
  recordsPerItem = 16000,
  models = {}
for (const item of extras) {
  const groups = [new Map(), new Map()]
  for (let i = 0; i < recordsPerItem;) {
    const c = sample(r)
    const categories = Object.keys(c.basket).map((k) => byId[k].category)
    if (
      !categories.includes('Mains') ||
      categories.includes(item.category) ||
      c.optOut ||
      c.budget < item.price ||
      c.out.includes(item.id) ||
      (c.busy && item.seconds > 30)
    )
      continue
    const x = features(c),
      arm = +(r() < 0.5),
      key = x.join('')
    const map = groups[arm]
    if (!map.has(key)) map.set(key, { x, count: 0, yes: 0 })
    const row = map.get(key)
    row.count++
    row.yes += +(r() < truth(c, item.id)[arm ? 'prob' : 'base'])
    i++
  }
  models[item.id] = groups.map((m) => fit([...m.values()]))
}
writeFileSync(
  new URL('../src/model.json', import.meta.url),
  JSON.stringify({ seed, recordsPerItem, models }, (_, v) =>
    typeof v === 'number' ? +v.toFixed(9) : v,
  ) + '\n',
)
console.log(
  'Fitted',
  extras.length * 2,
  'logistic models using',
  recordsPerItem * extras.length,
  'synthetic observations',
)
