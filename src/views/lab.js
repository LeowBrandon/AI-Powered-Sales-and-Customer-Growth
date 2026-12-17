// View 1: Order Lab (Opportunity 1 — Multi-Agent Basket Pairing & Smart Replanning).

import { items, byId, extras, quantity, total, STATIONS } from '../catalog.js'
import { icon } from '../icons.js'
import { esc, money, pct, pp, confidence, foodHtml, tipHtml } from '../ui.js'

export const LAB_SCENARIOS = [
  ['Classic lunch', 'Mozza Burger & Curly Fries · Dine-in lunch', {}],
  ['Float sold out', 'Trigger inventory stockout replanning', { out: ['float'] }],
  [
    'Drink-lift drift shock',
    'Online CUSUM Drift Guardian detects zero beverage lift & pivots',
    { simulateDrinkDrift: true },
  ],
  [
    'Station congestion',
    'RB Tap & Float Bar backed up — agent routes to another station',
    { congestedStations: ['drink_bar'] },
  ],
  [
    'Delivery melt guard',
    'Afternoon Delivery blocks meltable soft-serve and replans safely',
    {
      basket: { chicken: 2, rb: 2 },
      period: 'Afternoon',
      channel: 'Delivery',
      deliveryMeltGuard: true,
    },
  ],
  [
    'Afternoon for two',
    'Shared meal with drinks — unlocks Ice Cream Waffle interaction',
    { basket: { chicken: 2, rb: 2 }, period: 'Afternoon' },
  ],
  [
    'Kitchen rush',
    'Takeaway peak · strict 30-second prep SLA',
    { basket: { chicken: 1 }, busy: true, channel: 'Takeaway' },
  ],
  ['Tight budget', 'Only RM 3 available for an add-on · tests silence', { budget: 3 }],
]

export function renderLab(state, decision) {
  const { c, category, simulateDrinkDrift } = state
  const { pick: p, ranked, trace, rejected, reason, featureDrivers, criticAudit } = decision
  const item = p && byId[p.id]
  const count = quantity(c.basket)
  const basketTotal = total(c.basket)
  const congested = c.congestedStations || []
  const all = [...ranked.filter((r) => !r.gate), ...rejected].sort((a, b) => b.utility - a.utility)
  const skipped = trace.filter((t) => t.stage === 'Replan').length
  const alteredCount =
    (c.budget !== 10 ? 1 : 0) +
    (c.busy ? 1 : 0) +
    (c.optOut ? 1 : 0) +
    c.out.length +
    congested.length +
    (c.deliveryMeltGuard ? 1 : 0) +
    (c.deliveryCommissionPct > 0 ? 1 : 0) +
    (simulateDrinkDrift ? 1 : 0)

  const menuHtml = items
    .filter((i) => category === 'All' || category === i.category)
    .map((i) => {
      const n = c.basket[i.id] || 0
      const out = c.out.includes(i.id)
      const stBusy = congested.includes(i.station)
      return `
        <div class="tile ${n ? 'chosen' : ''} ${out ? 'sold' : ''}">
          <button
            type="button"
            class="add"
            data-act="basket-delta"
            data-id="${i.id}"
            data-delta="1"
            ${out || n === 9 ? 'disabled' : ''}
          >
            ${foodHtml(i.id)}
            <span class="visuallyHidden">Add </span>
            <strong>${esc(i.name)}</strong>
            <small>${money(i.price)}</small>
            ${!n && !out ? `<span class="plus">${icon('plus', 15)}</span>` : ''}
            ${out ? '<span class="out">Sold out</span>' : ''}
            ${!out && stBusy && !n ? '<span class="stationTag">Busy</span>' : ''}
          </button>
          ${
            n
              ? `<div class="stepper row">
                  <button type="button" aria-label="Remove one ${esc(i.name)}" data-act="basket-delta" data-id="${i.id}" data-delta="-1">${icon('minus', 15)}</button>
                  <strong>${n}</strong>
                  <button type="button" aria-label="Add one ${esc(i.name)}" data-act="basket-delta" data-id="${i.id}" data-delta="1" ${n >= 9 ? 'disabled' : ''}>${icon('plus', 15)}</button>
                </div>`
              : ''
          }
        </div>`
    })
    .join('')

  const driversHtml =
    featureDrivers && featureDrivers.length
      ? `<div class="drivers">
          <span class="driversLabel">Top causal drivers:</span>
          ${featureDrivers
            .map(
              (d) =>
                `<span class="driverChip ${d.direction}">${d.logOddsLift >= 0 ? '+' : '−'} ${esc(d.label)}</span>`,
            )
            .join('')}
        </div>`
      : ''

  const traceHtml = trace
    .map(
      (t) => `
      <li class="traceItem trace-${t.status}">
        <span class="traceBadge">${esc(t.stage)}</span>
        <b>${esc(t.tool)}</b>
        <span>${esc(t.message)}</span>
      </li>`,
    )
    .join('')

  return `
    <div class="pageTitle between row">
      <div>
        <h1>Order lab</h1>
        <p>Build a basket and let the 5-stage AI agent select, verify, and explain the highest-margin full-price pairing.</p>
      </div>
      <div class="row tools">
        <button type="button" class="outline" data-act="open-modal" data-modal="Load scenario">
          ${icon('shuffle', 17)}
          Scenarios
        </button>
        <button type="button" class="outline ${alteredCount ? 'highlight' : ''}" data-act="open-modal" data-modal="Constraints">
          ${icon('sliders', 17)}
          Constraints${alteredCount ? `<span class="badgeCount">${alteredCount}</span>` : ''}
        </button>
      </div>
    </div>

    <div class="columns lab">
      <div class="buildArea">
        <section class="panel builder">
          <div class="between row sectionTitle">
            <h2>${icon('shoppingBag', 22)}Order builder</h2>
            <button type="button" class="plain" data-act="clear-basket" ${!count ? 'disabled' : ''}>
              ${icon('rotateCcw', 15)}
              Clear basket
            </button>
          </div>

          <div class="row selectors">
            <label class="select">
              ${icon('store', 17)}
              <select aria-label="Channel" data-act="set-select" data-field="channel">
                ${['Dine-in', 'Takeaway', 'Delivery']
                  .map((o) => `<option ${c.channel === o ? 'selected' : ''}>${o}</option>`)
                  .join('')}
              </select>
              ${icon('chevronDown', 16)}
            </label>
            <label class="select">
              ${icon('sun', 17)}
              <select aria-label="Daypart" data-act="set-select" data-field="period">
                ${['Lunch', 'Afternoon', 'Dinner']
                  .map((o) => `<option ${c.period === o ? 'selected' : ''}>${o}</option>`)
                  .join('')}
              </select>
              ${icon('chevronDown', 16)}
            </label>
          </div>

          <div class="policyBar row between">
            <div class="segControl row" role="group" aria-label="Decision policy mode">
              <button type="button" aria-pressed="${c.policyMode === 'balanced'}" data-act="set-policy" data-mode="balanced">Balanced LCB · v2</button>
              <button type="button" aria-pressed="${c.policyMode === 'strict'}" data-act="set-policy" data-mode="strict">Strict Gate · v1</button>
            </div>
            <button type="button" class="driftToggle ${simulateDrinkDrift ? 'active' : ''}" aria-pressed="${simulateDrinkDrift}" data-act="toggle-drift">
              ${icon('activity', 14)}
              ${simulateDrinkDrift ? 'Drink Drift Active' : 'Simulate Drift'}
            </button>
          </div>

          <div class="tabs row">
            ${['All', 'Mains', 'Sides', 'Drinks', 'Desserts']
              .map(
                (cat) =>
                  `<button type="button" aria-pressed="${cat === category}" data-act="set-category" data-cat="${cat}">${cat}</button>`,
              )
              .join('')}
          </div>

          <div class="menu">${menuHtml}</div>

          <button type="button" class="basket row between" ${!count ? 'disabled' : ''} data-act="open-modal" data-modal="Basket">
            <span class="row">${icon('basket', 21)} Basket <span class="count">${count}</span></span>
            <span class="row">${money(basketTotal)}${icon('chevronRight', 18)}</span>
          </button>
        </section>

        <button type="button" class="jump" data-act="jump-decision">
          ${icon('sparkles', 17)} ${p ? esc(item.name) : 'No offer'}
          <span>View decision ${icon('chevronDown', 16)}</span>
        </button>
      </div>

      <section id="decision" tabindex="-1" class="panel decision" aria-label="Recommendation">
        <div class="row between sectionTitle">
          <h2>${icon('sparkles', 22)}Growth agent v2</h2>
          <span class="live ${simulateDrinkDrift ? 'liveWarn' : ''}">
            <i></i>
            ${simulateDrinkDrift ? 'Drift Guard' : 'Critic Verified'}
          </span>
        </div>

        <div aria-live="polite">
          ${
            p
              ? `<div class="hero ${p.id === 'float' ? 'signature' : ''}">
                  <div class="sunburst"></div>
                  <div class="bubbles"></div>
                  <div class="heroArt">${foodHtml(p.id, true)}</div>
                  <div class="heroText">
                    <span class="eyebrow">${icon('sparkles', 13)}Top pick · ${esc(c.policyMode === 'balanced' ? 'LCB v2' : 'Strict')}</span>
                    <h3>${esc(item.name)}</h3>
                    <div class="heroPrice">+ ${money(item.price)}</div>
                    <button type="button" class="cta" data-act="open-modal" data-modal="Offer preview">
                      Preview offer ${icon('arrowRight', 17)}
                    </button>
                  </div>
                </div>`
              : `<div class="hold">
                  ${icon('pauseCircle', 32)}
                  <h3>No offer</h3>
                  <p>${esc(reason)}</p>
                  ${
                    count > 0
                      ? `<button type="button" class="outline" data-act="record-decision" data-result="Held">
                          Log decision ${icon('check', 16)}
                        </button>`
                      : ''
                  }
                </div>`
          }
        </div>

        ${
          p
            ? `<div class="metrics">
                <div>
                  <span>
                    ${icon('trendingUp', 16)}
                    Uplift
                    ${tipHtml('Estimated causal lift in purchase probability (pp) with 95% joint Delta-method interval.')}
                  </span>
                  <strong>+${pp(p.lift)}</strong>
                  <small class="ciNote">95% CI ${pp(Math.max(0, p.ci95[0]))}–${pp(p.ci95[1])}</small>
                </div>
                <div>
                  <span>
                    ${icon('coins', 16)}
                    Extra margin
                    ${tipHtml('Predicted uplift × net unit contribution (after any delivery commission).')}
                  </span>
                  <strong>${money(p.gain)}</strong>
                  <small class="ciNote">Net unit ${money(p.netMargin)}</small>
                </div>
                <div>
                  <span>
                    ${icon('shieldCheck', 16)}
                    Confidence
                    ${tipHtml('Calibrated joint-model evidence that true lift > 0. Audited by CriticVerifier.')}
                  </span>
                  <strong>${confidence(p.confidence)}</strong>
                  <small class="ciNote">${criticAudit.checksRun}/6 checks ok</small>
                </div>
              </div>

              <div class="explanation">
                <h3>Why this pairing?</h3>
                <p>
                  ${skipped > 0 ? `After ${skipped} operational or policy replan${skipped > 1 ? 's' : ''}, ` : ''}
                  ${skipped ? 'the' : 'The'} basket has no ${{ Drinks: 'drink', Sides: 'side', Desserts: 'dessert' }[item.category]}.
                  <strong>${esc(item.name)}</strong> achieves the highest risk-adjusted incremental contribution for this
                  ${c.period.toLowerCase()} ${c.channel.toLowerCase()} order.
                </p>
                ${driversHtml}
                <div class="row checks">
                  <span>${icon('checkCircle', 15)}In stock</span>
                  <span>${icon('timer', 15)}${item.seconds}s · ${esc(STATIONS[item.station].name)}</span>
                  <span>${icon('checkCircle', 15)}Within ${money(c.budget, 0)}</span>
                  ${c.channel === 'Delivery' && c.deliveryMeltGuard ? `<span>${icon('shieldCheck', 15)}Melt-safe</span>` : ''}
                </div>
              </div>

              <div class="probability">
                <h3>
                  Purchase probability
                  ${tipHtml('Counterfactual purchase probability estimated by the 15-feature joint causal model.')}
                </h3>
                ${[
                  [p.base, 'Without offer'],
                  [p.prob, 'With offer'],
                ]
                  .map(
                    ([v, label]) => `
                    <div class="barRow">
                      <span>${label}</span>
                      <div class="track"><div style="width:${pct(v)}"></div></div>
                      <b>${pct(v)}</b>
                    </div>`,
                  )
                  .join('')}
              </div>`
            : `<p class="note">
                ${c.busy ? '30s rush SLA' : 'Standard prep'} · ${money(c.budget, 0)} cap · ${c.out.length} sold out
                ${congested.length ? ` · ${congested.length} station congested` : ''}
                ${c.deliveryMeltGuard ? ' · Melt guard on' : ''}
                ${c.optOut ? ' · Opted out' : ''}
              </p>`
        }

        ${
          all.length
            ? `<details>
                <summary>${icon('listOrdered', 18)}Compare options (${all.length})${icon('chevronDown', 17)}</summary>
                <div class="comparison">
                  ${all
                    .map(
                      (r) => `
                      <div class="row">
                        ${foodHtml(r.id)}
                        <div>
                          <strong>${esc(byId[r.id].name)}</strong>
                          <small>${esc(r.reason || (p?.id === r.id ? 'Top pick · Critic verified' : 'Eligible backup'))}</small>
                        </div>
                        <div>
                          <b>${money(r.gain)}</b>
                          <small>+${pp(r.lift)} · ${confidence(r.confidence)}</small>
                        </div>
                      </div>`,
                    )
                    .join('')}
                </div>
              </details>`
            : ''
        }

        <details ${state.openTrace ? 'open' : ''}>
          <summary>${icon('gitBranch', 18)}Agent execution trace (${trace.length} steps)${icon('chevronDown', 17)}</summary>
          <ol class="traceList">${traceHtml}</ol>
        </details>
        <p class="footnote">Local 15-feature joint causal agent · 0 remote calls · simulated orders &amp; illustrative RM prices.</p>
      </section>
    </div>`
}

export function renderLabModal(state, decision) {
  const { modal, c, previewMs, simulateDrinkDrift } = state
  const { pick } = decision
  const congested = c.congestedStations || []

  if (modal === 'Load scenario') {
    return `
      <p>Load a preset scenario to test multi-hop replanning, station congestion, delivery melt safety, or concept drift recovery.</p>
      ${LAB_SCENARIOS.map(
        ([name, desc], idx) => `
          <button type="button" class="scenario" data-act="load-scenario" data-idx="${idx}">
            <div><b>${esc(name)}</b><small>${esc(desc)}</small></div>
            ${icon('chevronRight', 18)}
          </button>`,
      ).join('')}`
  }

  if (modal === 'Constraints') {
    return `
      <p>Operational controls apply live to the multi-agent decision pipeline.</p>
      <label class="between row">
        <b>Maximum add-on price</b>
        <b id="budgetVal">${money(c.budget, 0)}</b>
      </label>
      <input type="range" min="0" max="15" step="1" value="${c.budget}" aria-label="Maximum add-on price" data-act="set-range" data-field="budget" />

      <label class="between row">
        <b>Delivery aggregator commission</b>
        <b id="commVal">${c.deliveryCommissionPct || 0}%</b>
      </label>
      <input type="range" min="0" max="35" step="5" value="${c.deliveryCommissionPct || 0}" aria-label="Delivery commission" data-act="set-range" data-field="deliveryCommissionPct" />

      <label class="switch">
        <input type="checkbox" ${c.busy ? 'checked' : ''} data-act="set-bool" data-field="busy" />
        Busy kitchen · 30s prep SLA
      </label>
      <label class="switch">
        <input type="checkbox" ${c.deliveryMeltGuard ? 'checked' : ''} data-act="set-bool" data-field="deliveryMeltGuard" />
        Delivery melt guard · block soft-serve on Delivery
      </label>
      <label class="switch">
        <input type="checkbox" ${simulateDrinkDrift ? 'checked' : ''} data-act="toggle-drift" />
        Simulate Drink-Lift Drift Shock (CUSUM alert)
      </label>
      <label class="switch">
        <input type="checkbox" ${c.optOut ? 'checked' : ''} data-act="set-bool" data-field="optOut" />
        Customer opted out of offers
      </label>

      <h3>Congested kitchen stations</h3>
      <div class="stocks">
        ${['fryer', 'drink_bar', 'soft_serve']
          .map(
            (st) => `
            <label>
              <input type="checkbox" ${congested.includes(st) ? 'checked' : ''} data-act="toggle-station" data-station="${st}" />
              ${esc(STATIONS[st].name)}
            </label>`,
          )
          .join('')}
      </div>

      <h3>Sold out for add-ons</h3>
      <p>Items already in the basket stay locked until removed.</p>
      <div class="stocks">
        ${extras
          .map(
            (i) => `
            <label>
              <input type="checkbox" ${c.basket[i.id] ? 'disabled' : ''} ${c.out.includes(i.id) ? 'checked' : ''} data-act="toggle-out" data-id="${i.id}" />
              ${esc(i.name)}
            </label>`,
          )
          .join('')}
      </div>

      <div class="row between">
        <button type="button" class="plain" data-act="reset-constraints">Restore defaults</button>
        <button type="button" class="cta" data-act="close-modal">Done ${icon('check', 16)}</button>
      </div>`
  }

  if (modal === 'Offer preview' && pick) {
    const item = byId[pick.id]
    const copy = decision.bilingualCopy[previewMs ? 'ms' : 'en']
    return `
      <div class="preview">
        <div class="tabs row">
          <button type="button" aria-pressed="${!previewMs}" data-act="set-lang" data-ms="0">English</button>
          <button type="button" aria-pressed="${previewMs}" data-act="set-lang" data-ms="1">Bahasa Melayu</button>
        </div>
        <div class="hero">
          <div class="sunburst"></div>
          ${foodHtml(item.id, true)}
        </div>
        <div lang="${previewMs ? 'ms' : 'en'}">
          <h2>${esc(copy.headline)}</h2>
          <p class="previewSub">${esc(copy.subline)}</p>
          <p class="previewTotal">${esc(copy.totalLabel)}</p>
          <button type="button" class="cta" data-act="record-decision" data-result="Accepted">
            ${esc(copy.accept)} ${icon('plus', 18)}
          </button>
          <button type="button" class="plain" data-act="record-decision" data-result="Declined">
            ${esc(copy.decline)}
          </button>
        </div>
        <small>Simulated full-price checkout · saves one anonymized outcome in Activity and ends this order.</small>
      </div>`
  }

  if (modal === 'Basket') {
    return `
      ${Object.entries(c.basket)
        .map(
          ([id, n]) => `
          <div class="row line">
            ${foodHtml(id)}
            <b>${n} × ${esc(byId[id].name)}</b>
            <strong>${money(n * byId[id].price)}</strong>
          </div>`,
        )
        .join('')}
      <div class="between row" style="margin:14px 0 18px">
        <h3>Total</h3>
        <h3>${money(total(c.basket))}</h3>
      </div>
      <div class="row between">
        <button type="button" class="plain" data-act="close-modal">Edit basket</button>
        <button type="button" class="cta" data-act="record-decision" data-result="${pick ? 'Skipped' : 'Held'}">
          Finish without offer
        </button>
      </div>`
  }

  return ''
}
