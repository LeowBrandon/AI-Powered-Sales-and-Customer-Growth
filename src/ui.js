// Shared formatting, safe HTML escaping, food sprite visuals, tooltips, and SVG chart builders.

import { byId } from './catalog.js'
import { icon } from './icons.js'

export const REPO_BASE =
  'https://github.com/LeowBrandon/AI-Powered-Sales-and-Customer-Growth/blob/feature/float-v2-agentic-growth/'

export function esc(val) {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export const money = (v, d = 2) =>
  (v < 0 && Math.abs(v) >= 0.5 * 10 ** -d ? '−' : '') +
  'RM ' +
  Math.abs(v).toLocaleString('en-MY', { minimumFractionDigits: d, maximumFractionDigits: d })

export const pct = (v, d = 1) => (v * 100).toFixed(d) + '%'
export const pp = (v, d = 1) => (v * 100).toFixed(d) + ' pp'
export const confidence = (v) => (v > 0.999 ? '>99.9%' : pct(v))

export function foodHtml(id, hero = false) {
  if (hero && id === 'float') {
    return `<img class="float" src="/assets/float.webp" alt="" />`
  }
  const i = byId[id].index
  const bgPos = `${(i % 3) * 50}% ${[0, 47.7, 100][Math.floor(i / 3)]}%`
  const clip = i >= 6 ? 'inset(0)' : i >= 3 ? 'inset(2% 0 1%)' : 'inset(0 0 6%)'
  return `<span aria-hidden="true" class="food" style="background-position:${bgPos};clip-path:${clip}"></span>`
}

export function tipHtml(text) {
  return `<span class="tip"><button type="button" aria-label="${esc(text)}">${icon('info', 14)}</button><span role="tooltip">${esc(text)}</span></span>`
}

export function statHtml(label, value, caption, accent = false) {
  return `<div class="stat${accent ? ' statAccent' : ''}"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(caption)}</small></div>`
}

export function downloadCsv(name, rows) {
  const csv = rows
    .map((r) => r.map((v) => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(','))
    .join('\r\n')
  downloadBlob(name + '.csv', csv, 'text/csv;charset=utf-8')
}

export function downloadJson(name, data) {
  downloadBlob(name + '.json', JSON.stringify(data, null, 2), 'application/json;charset=utf-8')
}

function downloadBlob(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

// --- Clean Reusable SVG Data Visualizations ---

// 1. Cumulative 12-Month Net Cash Curve (Impact View)
export function cashCurveSvg(sales, setup, net) {
  const max = Math.max(0, ...sales)
  const min = Math.min(0, ...sales)
  const span = Math.max(1, max - min)
  const y = (v) => 16 + ((max - v) / span) * 148
  const pts = sales.map((v, i) => [16 + i * 35.5, y(v)])
  const ptStr = pts.map((p) => p.join(',')).join(' ')
  const polyStr = `16,164 ${ptStr} 442,164`
  const yZero = y(0)
  return `
    <div class="curve">
      <svg viewBox="0 0 460 178" role="img" aria-label="Monthly net benefit from ${esc(money(-setup, 0))} to ${esc(money(net, 0))}">
        <defs>
          <linearGradient id="cashFill" x2="0" y2="1">
            <stop stop-color="#ff9f48" stop-opacity=".42"/>
            <stop offset="1" stop-color="#ffeddd" stop-opacity=".06"/>
          </linearGradient>
        </defs>
        ${pts.map(([x]) => `<line x1="${x}" x2="${x}" y1="12" y2="164" stroke="#f2ede6"/>`).join('')}
        <polygon points="${polyStr}" fill="url(#cashFill)"/>
        <line x1="16" x2="442" y1="${yZero}" y2="${yZero}" stroke="#9d9081" stroke-dasharray="4 4"/>
        <text x="18" y="${Math.max(14, yZero - 5)}" font-size="11" fill="#766554">RM 0</text>
        <polyline points="${ptStr}" fill="none" stroke="#e85314" stroke-width="3" stroke-linejoin="round"/>
        ${pts
          .map(
            ([x, cy], i) =>
              `<circle cx="${x}" cy="${cy}" r="${i % 3 === 0 ? 4.2 : 2.3}" fill="#e85314"><title>Month ${i} · ${esc(money(sales[i], 0))}</title></circle>`,
          )
          .join('')}
      </svg>
      <div class="between row"><span>M0</span><span>M3</span><span>M6</span><span>M9</span><span>M12</span></div>
    </div>`
}

// 2. Qini / Cumulative Uplift Gain Curve (Benchmarks View)
export function qiniCurveSvg(v2Deciles, v1Deciles) {
  const maxY = Math.max(0.01, ...v2Deciles.map((d) => d.oracleCum)) * 1.06
  const x = (pctVal) => 38 + (pctVal / 100) * 392
  const y = (val) => 168 - (val / maxY) * 144
  const line = (arr, key) => arr.map((d) => `${x(d.pct).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ')
  return `
    <div class="svgChart">
      <svg viewBox="0 0 448 196" role="img" aria-label="Qini cumulative uplift gain curve comparing Float v2, Float v1, Random, and Oracle">
        ${[0, 0.25, 0.5, 0.75, 1]
          .map((t) => {
            const yy = 168 - t * 144
            return `<line x1="38" x2="430" y1="${yy}" y2="${yy}" stroke="#f2ede6"/><text x="32" y="${yy + 3}" text-anchor="end" font-size="10" fill="#82786e">${(maxY * t).toFixed(2)}</text>`
          })
          .join('')}
        <polyline points="${line(v2Deciles, 'randomCum')}" fill="none" stroke="#b9afa4" stroke-width="1.8" stroke-dasharray="4 4"/>
        <polyline points="${line(v2Deciles, 'oracleCum')}" fill="none" stroke="#2c2521" stroke-width="2" stroke-dasharray="2 3"/>
        <polyline points="${line(v1Deciles, 'modelCum')}" fill="none" stroke="#8c7a6b" stroke-width="2.2"/>
        <polyline points="${line(v2Deciles, 'modelCum')}" fill="none" stroke="#e85314" stroke-width="3"/>
        ${v2Deciles
          .map(
            (d) =>
              `<circle cx="${x(d.pct).toFixed(1)}" cy="${y(d.modelCum).toFixed(1)}" r="3.2" fill="#e85314"><title>Top ${d.pct}% · v2 RM ${d.modelCum.toFixed(3)}</title></circle>`,
          )
          .join('')}
        <text x="38" y="187" font-size="10.5" fill="#776d63">0%</text>
        <text x="234" y="187" text-anchor="middle" font-size="10.5" fill="#776d63">Targeted eligible population (ranked by uplift)</text>
        <text x="430" y="187" text-anchor="end" font-size="10.5" fill="#776d63">100%</text>
      </svg>
      <div class="legend row">
        <span><i style="background:#e85314"></i>Float v2</span>
        <span><i style="background:#8c7a6b"></i>Float v1</span>
        <span><i style="background:#2c2521"></i>Oracle</span>
        <span><i style="background:#b9afa4"></i>Random</span>
      </div>
    </div>`
}

// 3. Probability Calibration Reliability Diagram (Benchmarks View)
export function calibrationSvg(v2Bins, v1Bins) {
  const maxVal = 0.55
  const x = (p) => 38 + (Math.min(maxVal, p) / maxVal) * 392
  const y = (p) => 168 - (Math.min(maxVal, p) / maxVal) * 144
  const pts = (bins) => bins.map((b) => `${x(b.meanPred).toFixed(1)},${y(b.meanObs).toFixed(1)}`).join(' ')
  return `
    <div class="svgChart">
      <svg viewBox="0 0 448 196" role="img" aria-label="Calibration reliability diagram comparing predicted vs observed purchase rate">
        ${[0, 0.1, 0.2, 0.3, 0.4, 0.5]
          .map((t) => {
            const yy = y(t)
            return `<line x1="38" x2="430" y1="${yy}" y2="${yy}" stroke="#f2ede6"/><text x="32" y="${yy + 3}" text-anchor="end" font-size="10" fill="#82786e">${Math.round(t * 100)}%</text>`
          })
          .join('')}
        <line x1="${x(0)}" y1="${y(0)}" x2="${x(0.5)}" y2="${y(0.5)}" stroke="#b9afa4" stroke-width="1.8" stroke-dasharray="4 4"/>
        <polyline points="${pts(v1Bins)}" fill="none" stroke="#8c7a6b" stroke-width="2"/>
        <polyline points="${pts(v2Bins)}" fill="none" stroke="#127d55" stroke-width="3"/>
        ${v2Bins
          .map(
            (b) =>
              `<circle cx="${x(b.meanPred).toFixed(1)}" cy="${y(b.meanObs).toFixed(1)}" r="${Math.min(6.5, Math.max(3, Math.sqrt(b.count) / 11))}" fill="#127d55" fill-opacity="0.9"><title>Pred ${(b.meanPred * 100).toFixed(1)}% vs Obs ${(b.meanObs * 100).toFixed(1)}% (n=${b.count})</title></circle>`,
          )
          .join('')}
        <text x="38" y="187" font-size="10.5" fill="#776d63">0%</text>
        <text x="234" y="187" text-anchor="middle" font-size="10.5" fill="#776d63">Predicted purchase probability vs Observed rate</text>
        <text x="430" y="187" text-anchor="end" font-size="10.5" fill="#776d63">50%</text>
      </svg>
      <div class="legend row">
        <span><i style="background:#127d55"></i>Float v2 (ECE 1.07 pp)</span>
        <span><i style="background:#8c7a6b"></i>Float v1 (ECE 1.21 pp)</span>
        <span><i style="background:#b9afa4"></i>Perfect calibration</span>
      </div>
    </div>`
}

// 4. Concept Drift Recovery Curve (Zero-Drink-Lift Shock)
export function driftCurveSvg(curve, detectedAtOrder) {
  const maxY = 0.25
  const x = (ord) => 38 + (ord / 10000) * 392
  const y = (val) => 168 - (Math.min(maxY, Math.max(0, val)) / maxY) * 144
  const line = (key) => curve.map((p) => `${x(p.order).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ')
  const detX = detectedAtOrder ? x(detectedAtOrder) : null
  return `
    <div class="svgChart">
      <svg viewBox="0 0 448 196" role="img" aria-label="Rolling contribution under sudden Zero-Drink-Lift drift shock">
        ${[0, 0.05, 0.1, 0.15, 0.2, 0.25]
          .map((t) => {
            const yy = y(t)
            return `<line x1="38" x2="430" y1="${yy}" y2="${yy}" stroke="#f2ede6"/><text x="32" y="${yy + 3}" text-anchor="end" font-size="10" fill="#82786e">${t.toFixed(2)}</text>`
          })
          .join('')}
        ${
          detX
            ? `<line x1="${detX.toFixed(1)}" x2="${detX.toFixed(1)}" y1="22" y2="168" stroke="#b45309" stroke-dasharray="3 3"/><text x="${(detX + 5).toFixed(1)}" y="34" font-size="10" font-weight="700" fill="#b45309">Drift alert (#${detectedAtOrder})</text>`
            : ''
        }
        <polyline points="${line('static')}" fill="none" stroke="#b9afa4" stroke-width="1.8" stroke-dasharray="4 4"/>
        <polyline points="${line('v1Frozen')}" fill="none" stroke="#8c7a6b" stroke-width="2.2"/>
        <polyline points="${line('v2Adaptive')}" fill="none" stroke="#e85314" stroke-width="3"/>
        <text x="38" y="187" font-size="10.5" fill="#776d63">Order 0</text>
        <text x="234" y="187" text-anchor="middle" font-size="10.5" fill="#776d63">Rolling RM/order under zero-drink-lift shock</text>
        <text x="430" y="187" text-anchor="end" font-size="10.5" fill="#776d63">10,000</text>
      </svg>
      <div class="legend row">
        <span><i style="background:#e85314"></i>Adaptive v2 + Drift Guardian</span>
        <span><i style="background:#8c7a6b"></i>Frozen v1</span>
        <span><i style="background:#b9afa4"></i>Static priority</span>
      </div>
    </div>`
}

// 5. Opportunity 2 Contextual Bandit Regret Convergence Chart
export function banditCurveSvg(checkpoints) {
  const maxY = Math.max(1, ...checkpoints.map((c) => c.staticCumRegret)) * 1.06
  const x = (s) => 42 + (s / 5000) * 388
  const y = (v) => 168 - (v / maxY) * 144
  const line = (key) =>
    '42,168 ' + checkpoints.map((c) => `${x(c.session).toFixed(1)},${y(c[key]).toFixed(1)}`).join(' ')
  return `
    <div class="svgChart">
      <svg viewBox="0 0 448 196" role="img" aria-label="Cumulative regret convergence of Opportunity 2 Hero-Slot Contextual Bandit vs Static Hero">
        ${[0, 0.25, 0.5, 0.75, 1]
          .map((t) => {
            const yy = 168 - t * 144
            return `<line x1="42" x2="430" y1="${yy}" y2="${yy}" stroke="#f2ede6"/><text x="36" y="${yy + 3}" text-anchor="end" font-size="10" fill="#82786e">RM ${Math.round(maxY * t)}</text>`
          })
          .join('')}
        <polyline points="${line('staticCumRegret')}" fill="none" stroke="#8c7a6b" stroke-width="2.2" stroke-dasharray="4 3"/>
        <polyline points="${line('cumRegret')}" fill="none" stroke="#127d55" stroke-width="3"/>
        <text x="42" y="187" font-size="10.5" fill="#776d63">0</text>
        <text x="236" y="187" text-anchor="middle" font-size="10.5" fill="#776d63">Sessions (lower cumulative regret is better)</text>
        <text x="430" y="187" text-anchor="end" font-size="10.5" fill="#776d63">5,000</text>
      </svg>
      <div class="legend row">
        <span><i style="background:#127d55"></i>Contextual LinUCB Bandit (−70.2% regret)</span>
        <span><i style="background:#8c7a6b"></i>Static fixed hero banner</span>
      </div>
    </div>`
}
