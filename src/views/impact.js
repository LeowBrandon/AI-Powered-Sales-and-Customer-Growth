// View 3: Business Impact — 12-Month Rollout Economics, Channel Stress & Dual-Comparator 3-Arm Pilot Power.

import { project, pilot, portfolioUpside } from '../finance.js'
import { icon } from '../icons.js'
import { esc, money, pct, statHtml, cashCurveSvg, REPO_BASE } from '../ui.js'

export const IMPACT_SLIDERS = [
  ['stores', 'Participating outlets', 1, 80, 1],
  ['orders', 'Eligible orders / outlet / day', 50, 600, 10],
  ['lift', 'Incremental attach rate', -2, 12, 0.1],
  ['price', 'Average add-on price', 1, 15, 0.1],
  ['margin', 'Contribution per add-on', 0.1, 15, 0.1],
  ['setup', 'One-time investment (incl. pilot)', 5000, 200000, 5000],
  ['monthly', 'Monthly operating cost', 0, 25000, 500],
]

export const FRICTION_SLIDERS = [
  ['deliverySharePct', 'Delivery aggregator share (%)', 0, 60, 5],
  ['deliveryCommissionPct', 'Aggregator commission (%)', 0, 35, 1],
  ['substitutionPct', 'Item substitution drag (%)', 0, 35, 1],
  ['abandonmentLossRm', 'Abandonment loss / session (RM)', 0, 0.15, 0.01],
]

export function renderImpact(state) {
  const { a, pilotPlan, showPortfolioUpside } = state
  const f = project(a)
  const p = pilot(a, pilotPlan)
  const upside = portfolioUpside({ stores: a.stores })
  const rm = (v) => money(v, 0)
  const sales = Array.from({ length: 13 }, (_, i) => f.cash * i - a.setup)

  const renderSlider = ([key, label, min, max, step]) => {
    const val = a[key] ?? 0
    const fmtVal =
      key === 'lift'
        ? val.toFixed(1) + ' pp'
        : ['price', 'margin', 'setup', 'monthly', 'abandonmentLossRm'].includes(key)
          ? money(val, step < 1 ? 2 : 0)
          : key.endsWith('Pct')
            ? val + '%'
            : val
    const effectiveMax = key === 'margin' ? a.price : max
    return `
      <label class="slider">
        <span class="between row">${esc(label)}<b>${esc(fmtVal)}</b></span>
        <input
          type="range"
          aria-label="${esc(label)}"
          min="${min}"
          max="${effectiveMax}"
          step="${step}"
          value="${val}"
          data-act="set-finance"
          data-field="${key}"
        />
      </label>`
  }

  return `
    <div class="pageTitle row between">
      <div>
        <h1>Business impact</h1>
        <p>Stress-test a 12-month A&amp;W Malaysia rollout with channel commissions, substitution drag, and 3-arm pilot power.</p>
      </div>
      <button type="button" class="outline" data-act="export-impact">
        ${icon('download', 17)}
        Export model
      </button>
    </div>

    <div class="stats">
      ${statHtml('Added revenue', rm(f.revenue), 'Annual · full-price sales', true)}
      ${statHtml('Net benefit', rm(f.net), `After ${rm(f.cost)} total investment`)}
      ${statHtml('First-year ROI', f.roi === null ? '—' : pct(f.roi), 'Net benefit ÷ total investment')}
      ${statHtml('Payback', f.payback === null ? 'None' : f.payback.toFixed(1) + ' mo', `Effective margin ${money(f.effectiveMargin)}/extra`)}
    </div>

    <div class="columns impact">
      <section class="panel">
        <div class="row between">
          <h2>${icon('sliders', 21)}Rollout &amp; channel assumptions</h2>
          <button type="button" class="plain" data-act="reset-finance">
            ${icon('rotateCcw', 14)}Reset
          </button>
        </div>

        <div class="tabs row compactTabs">
          ${[
            ['Low volume', { orders: 150, lift: 5, deliverySharePct: 0, substitutionPct: 0 }],
            ['High traffic', { orders: 350, lift: 5, deliverySharePct: 0, substitutionPct: 0 }],
            ['Delivery mix (30%)', { orders: 250, lift: 5, deliverySharePct: 30, substitutionPct: 10 }],
            ['Weak lift', { orders: 350, lift: 1, deliverySharePct: 0, substitutionPct: 0 }],
          ]
            .map(([label, preset], idx) => {
              const active =
                a.orders === preset.orders &&
                a.lift === preset.lift &&
                (a.deliverySharePct || 0) === preset.deliverySharePct
              return `<button type="button" aria-pressed="${active}" data-act="preset-finance" data-idx="${idx}">${label}</button>`
            })
            .join('')}
        </div>

        ${IMPACT_SLIDERS.map(renderSlider).join('')}

        <details style="margin-top:16px">
          <summary>${icon('shieldAlert', 17)}Real-world channel &amp; substitution stress tests${icon('chevronDown', 16)}</summary>
          <div style="padding-bottom:6px">
            ${FRICTION_SLIDERS.map(renderSlider).join('')}
          </div>
        </details>
      </section>

      <div class="stack">
        <section class="panel group">
          <h2>${icon('trendingUp', 21)}Cumulative net benefit</h2>
          ${cashCurveSvg(sales, a.setup, f.net)}
          <div class="pair"><span>Month 0 · Setup &amp; pilot cap</span><b>${rm(-a.setup)}</b></div>
          <div class="pair"><span>Monthly cash contribution after support</span><b>${rm(f.cash)}</b></div>
          <div class="pair"><span>Effective margin per add-on</span><b>${money(f.effectiveMargin)}</b></div>
          <div class="pair"><span>Break-even lift by month 12</span><b>${f.breakEven === null ? 'N/A' : f.breakEven.toFixed(2) + ' pp'}</b></div>
        </section>

        <section class="panel group">
          <h2>${icon('wallet', 21)}Commercial discipline &amp; phased scope</h2>
          <p>
            ${f.volume.toLocaleString()} eligible orders/month × ${a.lift} pp lift =
            ${Math.round(f.units).toLocaleString()} extra add-ons/month (30 days/month).
            Core ROI counts <strong>Opportunity 1 only</strong> — zero credit taken for new visits or retention.
          </p>
          <label class="switch" style="margin-top:4px">
            <input type="checkbox" ${showPortfolioUpside ? 'checked' : ''} data-act="toggle-upside" />
            Show separate phased upside (Opp 2 Bandit + Opp 3 VoC)
          </label>
          ${
            showPortfolioUpside
              ? `<div class="upsideBox">
                  <div class="pair"><span>Opp 2 · Hero-slot acquisition (+1.2 pp conv)</span><b>+${rm(upside.opp2Annual)}/yr</b></div>
                  <div class="pair"><span>Opp 3 · Bilingual VoC retention recovery</span><b>+${rm(upside.opp3Annual)}/yr</b></div>
                  <small>Separate validation gates required. Excluded from Opportunity 1 ROI above.</small>
                </div>`
              : ''
          }
          <a href="${REPO_BASE}docs/PROPOSAL.md" target="_blank" rel="noreferrer" style="margin-top:10px">
            Read the full commercial proposal ${icon('arrowUpRight', 15)}
          </a>
        </section>
      </div>
    </div>

    <section class="panel pilot">
      <h2>${icon('flask', 21)}3-Arm pilot feasibility &amp; statistical power</h2>
      <p>
        12 pilot outlets · 56 days · 1:1:1 randomization across <b>Current Checkout</b>, <b>Static Priority</b>, and <b>Float v2</b>.
        Fund rollout only if Float v2 clears BOTH the total investment hurdle vs silence AND the incremental AI hurdle vs fixed ranking.
      </p>
      <div class="planning">
        ${[
          ['daily', 'Daily sessions / pilot store', 50, 500, 10],
          ['sd', 'Session margin SD (RM)', 1, 15, 0.5],
          ['design', 'Cluster design effect', 1, 4, 0.1],
        ]
          .map(
            ([k, label, min, max, step]) => `
            <label class="slider">
              <span class="row between">${esc(label)}<b>${pilotPlan[k]}</b></span>
              <input type="range" min="${min}" max="${max}" step="${step}" aria-label="${esc(label)}" value="${pilotPlan[k]}" data-act="set-pilot" data-field="${k}" />
            </label>`,
          )
          .join('')}
      </div>

      <div class="pilotGrid">
        <div class="pilotResult">
          <strong>
            Gate 1 (vs Current Checkout): ${!p.target ? 'Below the investment hurdle' : p.target <= p.available ? 'Enough sessions in this scenario' : 'More sessions needed'}
          </strong>
          <p>
            ${money(p.expected, 3)} expected gain/session vs ${money(p.hurdle, 3)} hurdle.
            ${p.target ? `${p.target.toLocaleString()} sessions/arm needed · ${p.available.toLocaleString()} available.` : 'Assumed lift cannot cover rollout cost.'}
          </p>
        </div>
        <div class="pilotResult pilotResultSecondary">
          <strong>
            Gate 2 (vs Static Popularity): ${!p.targetVsStatic ? 'Incremental AI gain below hurdle' : p.targetVsStatic <= p.available ? 'Powered to beat static ranking' : 'Needs longer pilot or higher volume'}
          </strong>
          <p>
            ${money(p.advantageOverStatic, 3)} incremental AI gain vs ${money(p.aiExtraHurdle, 3)} AI extra cost hurdle.
            ${p.targetVsStatic ? `${p.targetVsStatic.toLocaleString()} sessions/arm needed · ${p.available.toLocaleString()} available.` : 'Static rule may be more cost-effective at this lift.'}
          </p>
        </div>
      </div>
      <small>Two-sided 95% confidence interval · 80% statistical power · cluster-adjusted by design effect. Re-estimate variance from 4-week pre-trial POS audit.</small>
    </section>`
}
