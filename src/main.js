// Float v2 · A&W Malaysia Agentic Sales & Customer Growth Lab — Main Application Shell.
// Zero-dependency native ES modules, instant state-driven DOM updates, hash routing,
// local persistence, and full keyboard/dialog accessibility.

import { defaultContext, byId, total } from './catalog.js'
import { decide, valid } from './agent.js'
import { DriftGuardian } from './drift.js'
import { assumptions, project } from './finance.js'
import { SAMPLE_REVIEWS } from './voc.js'
import { COPILOT_PRESETS, runCopilotQuery } from './copilot.js'
import results from './results.json' with { type: 'json' }
import { icon } from './icons.js'
import { esc, downloadCsv, downloadJson, REPO_BASE } from './ui.js'
import { LAB_SCENARIOS, renderLab, renderLabModal } from './views/lab.js'
import { renderStudio, VOC_QUICK_TESTS } from './views/studio.js'
import { renderImpact, IMPACT_SLIDERS } from './views/impact.js'
import { renderBenchmarks } from './views/benchmarks.js'
import { renderActivity } from './views/activity.js'
import { renderCopilotModal } from './views/copilot.js'

const STORAGE_KEY = 'float:activity:v2'
const PAGES = [
  ['Order lab', 'shoppingBag', 'lab'],
  ['Growth studio', 'layers', 'studio'],
  ['Impact', 'chartLine', 'impact'],
  ['Benchmarks', 'gauge', 'benchmarks'],
  ['Activity', 'history', 'activity'],
]

const FINANCE_PRESETS = [
  { orders: 150, lift: 5, deliverySharePct: 0, substitutionPct: 0 },
  { orders: 350, lift: 5, deliverySharePct: 0, substitutionPct: 0 },
  { orders: 250, lift: 5, deliverySharePct: 30, substitutionPct: 10 },
  { orders: 350, lift: 1, deliverySharePct: 0, substitutionPct: 0 },
]

function readLog() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (!Array.isArray(raw)) return []
    return raw.slice(0, 100).filter(
      (l) =>
        l &&
        typeof l.time === 'string' &&
        !Number.isNaN(Date.parse(l.time)) &&
        ['Accepted', 'Declined', 'Skipped', 'Held'].includes(l.result) &&
        valid(l.c) &&
        (l.result === 'Held'
          ? l.pick === null
          : l.pick &&
            Object.hasOwn(byId, l.pick.id) &&
            Number.isFinite(l.pick.lift) &&
            Number.isFinite(l.pick.confidence)),
    )
  } catch {
    return []
  }
}

const getPageFromHash = () => PAGES.find((p) => location.hash === '#' + p[2])?.[2] || 'lab'

const driftGuardian = new DriftGuardian()

const state = {
  page: getPageFromHash(),
  c: structuredClone(defaultContext),
  category: 'All',
  simulateDrinkDrift: false,
  openTrace: false,
  modal: '',
  previewMs: false,
  studioTab: 'bandit',
  heroCtx: { period: 'Afternoon', weather: 'Hot & Sunny', outletType: 'Shopping Mall' },
  heroOut: [],
  reviewInput: SAMPLE_REVIEWS[0].text,
  a: { ...assumptions },
  pilotPlan: { daily: 250, sd: 6, design: 1 },
  showPortfolioUpside: false,
  log: readLog(),
  toast: '',
  copilotQuery: '',
  copilotResult: null,
}

let toastTimer = null
function notify(msg) {
  state.toast = msg
  clearTimeout(toastTimer)
  if (msg) {
    toastTimer = setTimeout(() => {
      state.toast = ''
      renderToastOnly()
    }, 4200)
  }
}

function saveLog(rows, message) {
  state.log = rows
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rows))
    notify(message)
  } catch {
    notify('Storage unavailable · changes kept in memory only')
  }
}

function getDecision() {
  return decide(state.c, { drift: state.simulateDrinkDrift ? driftGuardian : null })
}

const root = document.getElementById('root')

function renderToastOnly() {
  const existing = document.getElementById('toastBox')
  if (existing) existing.remove()
  if (!state.toast) return
  const div = document.createElement('div')
  div.id = 'toastBox'
  div.setAttribute('role', 'status')
  div.className = 'toast'
  div.innerHTML = `${icon('checkCircle', 18)}<span>${esc(state.toast)}</span><button type="button" class="iconBtn" aria-label="Dismiss" data-act="dismiss-toast">${icon('x', 18)}</button>`
  document.body.appendChild(div)
}

function renderModalContent(decision) {
  if (!state.modal) return ''
  let body = ''
  if (state.modal === 'How Float v2 works') {
    body = `
      <p>Float v2 is an independent A&amp;W Malaysia agentic growth lab. All orders, prices, costs, reviews, and responses are simulated locally with zero external APIs or PII.</p>
      <h3>1. Multi-Agent Order Lab (Opportunity 1)</h3>
      <p>A 15-feature joint causal uplift model scores missing categories, checks stock, kitchen station congestion, delivery melt risk, and drift alerts, then passes through an independent CriticVerifier before proposing one full-price add-on.</p>
      <h3>2. Growth Studio (Opportunities 2 &amp; 3)</h3>
      <p>Switch to Growth Studio to test the Contextual LinUCB Hero-Slot Acquisition Bandit and the Bilingual EN/BM/Manglish Review Intelligence &amp; Retention Triage Agent.</p>
      <h3>3. Growth Copilot, Impact &amp; Benchmarks</h3>
      <p>Use Ask Copilot for natural-language tool queries, Impact to stress-test ROI and 3-arm pilot power, and Benchmarks to inspect the verified v2 vs v1 head-to-head scorecard.</p>
      <button type="button" class="cta" data-act="close-modal">Got it</button>`
  } else if (state.modal === 'Clear activity?') {
    body = `
      <p>This permanently removes all saved simulated orders from this browser.</p>
      <button type="button" class="cta" data-act="confirm-clear-activity">Clear history</button>`
  } else if (state.modal === 'Growth Copilot') {
    body = renderCopilotModal(state)
  } else {
    body = renderLabModal(state, decision)
  }

  return `
    <dialog id="appDialog" aria-label="${esc(state.modal)}" class="${state.modal === 'Growth Copilot' ? 'wideDialog' : ''}">
      <div class="modal">
        <div class="row between">
          <h2>${esc(state.modal)}</h2>
          <button type="button" class="iconBtn" aria-label="Close" data-act="close-modal">${icon('x', 20)}</button>
        </div>
        ${body}
      </div>
    </dialog>`
}

function render({ preserveFocus = false } = {}) {
  const activeEl = preserveFocus ? document.activeElement : null
  const focusId = activeEl?.id || ''
  const focusAct = activeEl?.dataset?.act || ''
  const focusField = activeEl?.dataset?.field || ''
  const selStart = activeEl && 'selectionStart' in activeEl ? activeEl.selectionStart : null

  const decision = getDecision()
  const driftSnapshot = driftGuardian.snapshot()

  let mainHtml = ''
  if (state.page === 'lab') mainHtml = renderLab(state, decision)
  else if (state.page === 'studio') mainHtml = renderStudio(state, results)
  else if (state.page === 'impact') mainHtml = renderImpact(state)
  else if (state.page === 'benchmarks') mainHtml = renderBenchmarks(results)
  else if (state.page === 'activity') mainHtml = renderActivity({ ...state, driftSnapshot })

  root.innerHTML = `
    <header>
      <div class="wrap row between">
        <a href="#lab" class="brand">
          <img alt="" src="/mark.svg" />
          Float<em class="verTag">v2</em><span>A&amp;W Malaysia</span>
        </a>
        <nav aria-label="Primary navigation">
          ${PAGES.map(
            ([name, ico, id]) => `
            <a href="#${id}" ${id === state.page ? 'aria-current="page"' : ''}>
              ${icon(ico, 17)}${esc(name)}
            </a>`,
          ).join('')}
        </nav>
        <div class="row status">
          <button type="button" class="copilotBtn" data-act="open-modal" data-modal="Growth Copilot">
            ${icon('bot', 16)}
            <span>Copilot</span>
          </button>
          <span class="demo">${icon('flask', 14)}Simulation</span>
          <button type="button" class="iconBtn" aria-label="How Float v2 works" data-act="open-modal" data-modal="How Float v2 works">
            ${icon('help', 20)}
          </button>
        </div>
      </div>
    </header>

    <main class="wrap">${mainHtml}</main>

    <footer class="wrap row between">
      <span>Float v2 · Independent A&amp;W Malaysia agentic growth concept · Zero external APIs</span>
      <div class="row" style="gap:16px">
        <a href="${REPO_BASE}bench/README.md" target="_blank" rel="noreferrer">Benchmark methodology ${icon('arrowUpRight', 14)}</a>
        <a href="${REPO_BASE}docs/PROPOSAL.md" target="_blank" rel="noreferrer">Business proposal ${icon('arrowUpRight', 14)}</a>
      </div>
    </footer>
    ${renderModalContent(decision)}
  `

  const dlg = document.getElementById('appDialog')
  if (dlg && !dlg.open) {
    dlg.showModal()
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault()
      state.modal = ''
      render()
    })
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) {
        state.modal = ''
        render()
      }
    })
  }

  renderToastOnly()

  if (preserveFocus) {
    let target = focusId ? document.getElementById(focusId) : null
    if (!target && focusAct && focusField) {
      target = root.querySelector(`[data-act="${focusAct}"][data-field="${focusField}"]`)
    }
    if (target) {
      target.focus()
      if (selStart !== null && 'setSelectionRange' in target) {
        try {
          target.setSelectionRange(selStart, selStart)
        } catch {}
      }
    }
  }
}

// --- Delegated Click, Input, Change & Submit Handlers ---
root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]')
  if (!el) return
  const act = el.dataset.act

  if (act === 'basket-delta') {
    const id = el.dataset.id
    const delta = Number(el.dataset.delta)
    const nextQty = (state.c.basket[id] || 0) + delta
    const basket = { ...state.c.basket }
    if (nextQty <= 0) delete basket[id]
    else basket[id] = Math.min(9, nextQty)
    state.c = { ...state.c, basket }
    render()
  } else if (act === 'clear-basket') {
    state.c = { ...state.c, basket: {} }
    state.category = 'All'
    render()
  } else if (act === 'set-category') {
    state.category = el.dataset.cat
    render()
  } else if (act === 'set-policy') {
    state.c = { ...state.c, policyMode: el.dataset.mode }
    render()
  } else if (act === 'toggle-drift') {
    state.simulateDrinkDrift = !state.simulateDrinkDrift
    if (state.simulateDrinkDrift) {
      driftGuardian.simulateCategoryShock('Drinks', 0.04)
      state.openTrace = true
    } else {
      driftGuardian.reset()
    }
    render()
  } else if (act === 'open-modal') {
    state.modal = el.dataset.modal
    if (state.modal === 'Offer preview') state.previewMs = false
    render()
  } else if (act === 'close-modal') {
    state.modal = ''
    render()
  } else if (act === 'load-scenario') {
    const [, , opts] = LAB_SCENARIOS[Number(el.dataset.idx)]
    const { simulateDrinkDrift = false, ...ctxPatch } = opts
    state.c = { ...structuredClone(defaultContext), ...ctxPatch }
    state.simulateDrinkDrift = simulateDrinkDrift
    notify('')
    if (simulateDrinkDrift) {
      driftGuardian.simulateCategoryShock('Drinks', 0.04)
      state.openTrace = true
    } else {
      driftGuardian.reset()
      state.openTrace = Boolean(ctxPatch.out?.length || ctxPatch.congestedStations?.length || ctxPatch.deliveryMeltGuard)
    }
    state.category = 'All'
    state.modal = ''
    render()
  } else if (act === 'reset-constraints') {
    state.c = {
      ...state.c,
      budget: 10,
      out: [],
      busy: false,
      congestedStations: [],
      deliveryMeltGuard: false,
      deliveryCommissionPct: 0,
      optOut: false,
    }
    state.simulateDrinkDrift = false
    driftGuardian.reset()
    render()
  } else if (act === 'set-lang') {
    state.previewMs = el.dataset.ms === '1'
    render()
  } else if (act === 'record-decision') {
    const decision = getDecision()
    const result = el.dataset.result
    const entry = {
      c: structuredClone(state.c),
      pick: decision.pick,
      result,
      time: new Date().toISOString(),
    }
    saveLog([entry, ...state.log].slice(0, 100), `${result} · saved in Activity`)
    state.c = {
      ...state.c,
      basket: {},
      optOut: false,
    }
    state.modal = ''
    state.category = 'All'
    render()
  } else if (act === 'jump-decision') {
    const target = document.getElementById('decision')
    if (target) {
      target.focus()
      target.scrollIntoView({ block: 'start', behavior: 'smooth' })
    }
  } else if (act === 'set-studio-tab') {
    state.studioTab = el.dataset.tab
    render()
  } else if (act === 'set-hero') {
    state.heroCtx = { ...state.heroCtx, [el.dataset.field]: el.dataset.val }
    render()
  } else if (act === 'set-voc-sample') {
    state.reviewInput = VOC_QUICK_TESTS[Number(el.dataset.idx)][1]
    render()
  } else if (act === 'pick-feed-review') {
    state.reviewInput = SAMPLE_REVIEWS[Number(el.dataset.idx)].text
    render()
  } else if (act === 'preset-finance') {
    state.a = { ...state.a, ...FINANCE_PRESETS[Number(el.dataset.idx)] }
    render()
  } else if (act === 'reset-finance') {
    state.a = { ...assumptions }
    render()
  } else if (act === 'export-impact') {
    const f = project(state.a)
    const sales = Array.from({ length: 13 }, (_, i) => f.cash * i - state.a.setup)
    downloadCsv('float-v2-impact', [
      ['Input', 'Value'],
      ...IMPACT_SLIDERS.map(([k, name]) => [name, state.a[k]]),
      ['Delivery share %', state.a.deliverySharePct],
      ['Delivery commission %', state.a.deliveryCommissionPct],
      ['Substitution drag %', state.a.substitutionPct],
      ...Object.entries(f),
      ['Month', 'Cumulative net RM'],
      ...sales.map((v, i) => [i, v]),
    ])
  } else if (act === 'export-activity-csv') {
    downloadCsv('float-v2-activity', [
      [
        'UTC',
        'Channel',
        'Period',
        'Policy',
        'Basket',
        'Base RM',
        'Limit RM',
        'Busy',
        'Opt out',
        'Out',
        'Pick',
        'Lift',
        'Confidence',
        'Outcome',
        'Final RM',
      ],
      ...state.log.map(({ time, c, pick, result }) => [
        time,
        c.channel,
        c.period,
        c.policyMode || 'balanced',
        JSON.stringify(c.basket),
        total(c.basket).toFixed(2),
        c.budget,
        c.busy,
        c.optOut,
        c.out.join(' '),
        pick?.id || '',
        pick?.lift ?? '',
        pick?.confidence ?? '',
        result,
        (total(c.basket) + (result === 'Accepted' && pick ? byId[pick.id].price : 0)).toFixed(2),
      ]),
    ])
  } else if (act === 'export-activity-json') {
    downloadJson('float-v2-activity', state.log)
  } else if (act === 'replay-order') {
    const entry = state.log[Number(el.dataset.idx)]
    if (entry) {
      state.c = structuredClone(entry.c)
      location.hash = 'lab'
      state.page = 'lab'
      render()
    }
  } else if (act === 'confirm-clear-activity') {
    saveLog([], 'Activity cleared')
    state.modal = ''
    render()
  } else if (act === 'go-lab') {
    location.hash = 'lab'
    state.page = 'lab'
    render()
  } else if (act === 'copilot-preset') {
    const q = COPILOT_PRESETS[Number(el.dataset.idx)]
    state.copilotQuery = q
    state.copilotResult = runCopilotQuery(q, results)
    render()
  } else if (act === 'copilot-apply') {
    const action = state.copilotResult?.action
    if (!action) return
    if (action.orderCtx) {
      state.c = { ...structuredClone(defaultContext), ...action.orderCtx }
      state.openTrace = true
    }
    if (action.studioTab) state.studioTab = action.studioTab
    if (action.heroCtx) state.heroCtx = action.heroCtx
    if (action.reviewText) state.reviewInput = action.reviewText
    if (action.financeCfg) state.a = { ...state.a, ...action.financeCfg }
    state.modal = ''
    state.page = action.hash || 'lab'
    location.hash = state.page
    render()
  }
})

document.body.addEventListener('click', (e) => {
  if (e.target.closest('[data-act="dismiss-toast"]')) {
    notify('')
    renderToastOnly()
  }
})

root.addEventListener('change', (e) => {
  const el = e.target
  const act = el.dataset.act
  if (!act) return

  if (act === 'set-select') {
    state.c = { ...state.c, [el.dataset.field]: el.value }
    render({ preserveFocus: true })
  } else if (act === 'set-bool') {
    state.c = { ...state.c, [el.dataset.field]: el.checked }
    render({ preserveFocus: true })
  } else if (act === 'toggle-station') {
    const st = el.dataset.station
    const cur = state.c.congestedStations || []
    const next = el.checked ? [...new Set([...cur, st])] : cur.filter((s) => s !== st)
    state.c = { ...state.c, congestedStations: next }
    render({ preserveFocus: true })
  } else if (act === 'toggle-out') {
    const id = el.dataset.id
    const next = el.checked ? [...new Set([...state.c.out, id])] : state.c.out.filter((x) => x !== id)
    state.c = { ...state.c, out: next }
    render({ preserveFocus: true })
  } else if (act === 'toggle-hero-out') {
    const id = el.dataset.id
    state.heroOut = el.checked
      ? [...new Set([...state.heroOut, id])]
      : state.heroOut.filter((x) => x !== id)
    render({ preserveFocus: true })
  } else if (act === 'toggle-upside') {
    state.showPortfolioUpside = el.checked
    render({ preserveFocus: true })
  }
})

root.addEventListener('input', (e) => {
  const el = e.target
  const act = el.dataset.act
  if (!act) return

  if (act === 'set-range') {
    state.c = { ...state.c, [el.dataset.field]: Number(el.value) }
    render({ preserveFocus: true })
  } else if (act === 'set-finance') {
    const field = el.dataset.field
    const next = { ...state.a, [field]: Number(el.value) }
    next.margin = Math.min(next.margin, next.price)
    state.a = next
    render({ preserveFocus: true })
  } else if (act === 'set-pilot') {
    state.pilotPlan = { ...state.pilotPlan, [el.dataset.field]: Number(el.value) }
    render({ preserveFocus: true })
  } else if (act === 'input-voc') {
    state.reviewInput = el.value
    render({ preserveFocus: true })
  }
})

root.addEventListener('submit', (e) => {
  const form = e.target.closest('[data-act="copilot-submit"]')
  if (!form) return
  e.preventDefault()
  const input = document.getElementById('copilotInput')
  state.copilotQuery = input ? input.value : ''
  state.copilotResult = runCopilotQuery(state.copilotQuery, results)
  render()
})

window.addEventListener('hashchange', () => {
  state.page = getPageFromHash()
  window.scrollTo(0, 0)
  notify('')
  render()
})

render()
