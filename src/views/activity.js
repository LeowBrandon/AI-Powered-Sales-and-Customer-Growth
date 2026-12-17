// View 5: Activity — Simulated Checkout Log, Drift Telemetry, Replay & Audit Export.

import { byId, total } from '../catalog.js'
import { icon } from '../icons.js'
import { esc, money, pct, statHtml } from '../ui.js'

export function renderActivity(state) {
  const { log, driftSnapshot } = state
  const accepted = log.filter((l) => l.result === 'Accepted')
  const shown = log.filter((l) => l.result === 'Accepted' || l.result === 'Declined')
  const grossSales = accepted.reduce((s, l) => s + (l.pick ? byId[l.pick.id].price : 0), 0)

  return `
    <div class="pageTitle row between">
      <div>
        <h1>Activity</h1>
        <p>Your last 100 simulated checkouts stored locally in this browser (zero PII, zero remote telemetry).</p>
      </div>
      <div class="row tools">
        <button type="button" class="outline" data-act="open-modal" data-modal="Clear activity?" ${!log.length ? 'disabled' : ''}>
          ${icon('trash', 17)}Clear
        </button>
        <button type="button" class="outline" data-act="export-activity-json" ${!log.length ? 'disabled' : ''}>
          ${icon('download', 17)}JSON
        </button>
        <button type="button" class="outline" data-act="export-activity-csv" ${!log.length ? 'disabled' : ''}>
          ${icon('download', 17)}Export CSV
        </button>
      </div>
    </div>

    ${
      log.length === 0
        ? `<div class="panel empty">
            ${icon('history', 36)}
            <h2>No completed orders yet</h2>
            <p>Preview a suggestion or finish a basket in Order Lab to log an anonymized decision trace.</p>
            <button type="button" class="cta" data-act="go-lab">Open order lab</button>
          </div>`
        : `<div class="stats">
            ${statHtml('Completed orders', String(log.length), 'All recorded decisions', true)}
            ${statHtml('Offers shown', String(shown.length), 'Excludes held and skipped')}
            ${statHtml('Accepted', shown.length ? pct(accepted.length / shown.length) : '—', 'Share of shown offers')}
            ${statHtml('Add-on sales', money(grossSales), 'Simulated gross · not causal lift')}
          </div>

          <section class="panel" style="margin-bottom:20px">
            <h2>${icon('activity', 21)}Online Drift Guardian status</h2>
            <div class="driftGrid">
              ${Object.entries(driftSnapshot)
                .map(
                  ([cat, s]) => `
                  <div class="driftCard ${s.status === 'DRIFT_DETECTED' ? 'driftAlert' : ''}">
                    <div class="row between">
                      <b>${esc(cat)}</b>
                      <span class="pill ${s.status === 'DRIFT_DETECTED' ? 'pillWarn' : ''}">${esc(s.status)}</span>
                    </div>
                    <small>Lift multiplier: ${(s.multiplier * 100).toFixed(0)}% · Z-score: ${s.zScore.toFixed(2)}</small>
                  </div>`,
                )
                .join('')}
            </div>
          </section>

          <section class="panel">
            <h2>${icon('history', 21)}Order history</h2>
            ${log
              .map(
                (entry, idx) => `
                <div class="activity">
                  <div>
                    <b>${esc(entry.c.channel)} · ${esc(entry.c.period)}</b>
                    <small>${esc(new Date(entry.time).toLocaleString())}</small>
                  </div>
                  <div>
                    <b>${esc(
                      Object.entries(entry.c.basket)
                        .map(([id, n]) => `${n} × ${byId[id].name}`)
                        .join(', '),
                    )}</b>
                    <small>${
                      entry.pick
                        ? `Suggested ${esc(byId[entry.pick.id].name)} (+${(entry.pick.lift * 100).toFixed(1)} pp · ${entry.c.policyMode || 'balanced'})`
                        : 'No offer'
                    }</small>
                  </div>
                  <div>
                    <b>${esc(entry.result)}</b>
                    <small>${money(total(entry.c.basket) + (entry.result === 'Accepted' && entry.pick ? byId[entry.pick.id].price : 0))}</small>
                  </div>
                  <button type="button" class="plain" data-act="replay-order" data-idx="${idx}">
                    ${icon('rotateCcw', 15)}Replay
                  </button>
                </div>`,
              )
              .join('')}
          </section>`
    }`
}
