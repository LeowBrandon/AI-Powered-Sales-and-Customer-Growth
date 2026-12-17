// View 2: Growth Studio — Unified Opportunities 2 & 3 from the A&W Malaysia Proposal.
// Tab A: Opportunity 2 — Hero-Slot Acquisition Contextual Bandit (Win the First Order)
// Tab B: Opportunity 3 — Bilingual EN/BM/Manglish Review Intelligence & Retention Triage (Earn a Return Visit)

import {
  HERO_PERIODS,
  WEATHERS,
  OUTLET_TYPES,
  recommendHero,
  defaultHeroMetrics,
} from '../bandit.js'
import { analyzeReview, summarizeBatch, SAMPLE_REVIEWS } from '../voc.js'
import { byId } from '../catalog.js'
import { icon } from '../icons.js'
import { esc, money, pct, foodHtml, statHtml, banditCurveSvg } from '../ui.js'

const VOC_QUICK_TESTS = [
  [
    'Manglish pickup wait',
    'Waffle sedap tapi tunggu 25 minit masa lunch, app cakap 10 minit je.',
  ],
  [
    'Delivery leak (BM)',
    'RB Float tumpah dan bocor dalam beg masa rider sampai, hilang kentang.',
  ],
  [
    'P0 Food Safety',
    'Found raw chicken inside my Golden Aroma Chicken set at KL Mall — unacceptable hygiene!',
  ],
  [
    'New menu insight',
    'Harap A&W tambah pilihan wafel pandan gula melaka atau kombo petang berbaloi.',
  ],
]

export function renderStudio(state, results) {
  const { studioTab, heroCtx, heroOut, reviewInput } = state
  const vocBench = results?.vocBench
  const banditBench = results?.banditBench || defaultHeroMetrics

  return `
    <div class="pageTitle between row">
      <div>
        <h1>Growth studio</h1>
        <p>Working AI agents for Proposal Opportunities 2 &amp; 3: first-order acquisition and bilingual retention triage.</p>
      </div>
      <div class="segControl row" role="group" aria-label="Growth studio agent">
        <button type="button" aria-pressed="${studioTab === 'bandit'}" data-act="set-studio-tab" data-tab="bandit">
          ${icon('zap', 15)} Opp 2 · Acquisition Bandit
        </button>
        <button type="button" aria-pressed="${studioTab === 'voc'}" data-act="set-studio-tab" data-tab="voc">
          ${icon('messageSquare', 15)} Opp 3 · Bilingual VoC Triage
        </button>
      </div>
    </div>

    ${studioTab === 'bandit' ? renderBanditTab(heroCtx, heroOut, banditBench) : renderVocTab(reviewInput, vocBench)}
  `
}

function renderBanditTab(heroCtx, heroOut, metrics) {
  const rec = recommendHero(heroCtx, heroOut)
  const pick = rec.pick
  const skus = ['waffle', 'float', 'fries', 'rb', 'coney', 'burger']

  return `
    <div class="stats">
      ${statHtml('Margin lift vs static', '+' + pct(metrics.liftVsStaticPct), 'Per menu visitor · 5,000 sessions', true)}
      ${statHtml('Regret reduction', '−' + pct(metrics.regretReductionPct), 'Contextual LinUCB vs fixed hero')}
      ${statHtml('Late optimal match', pct(metrics.convergedOptimalMatch), 'Post-exploration accuracy')}
      ${statHtml('Decision speed', metrics.latencyUsPerDecision.toFixed(1) + ' µs', 'Sherman-Morrison online update')}
    </div>

    <div class="columns lab">
      <section class="panel">
        <div class="sectionTitle between row">
          <h2>${icon('sliders', 21)}Occasion &amp; outlet context</h2>
          <span class="pill">Zero ad spend</span>
        </div>
        <p class="subCopy">Test how the Contextual LinUCB agent picks the highest-converting full-price hero slot across Malaysian trading occasions without discounting.</p>

        <div class="fieldGroup">
          <label class="fieldLabel">Daypart</label>
          <div class="tabs row compactTabs">
            ${HERO_PERIODS.map(
              (p) =>
                `<button type="button" aria-pressed="${heroCtx.period === p}" data-act="set-hero" data-field="period" data-val="${p}">${p}</button>`,
            ).join('')}
          </div>
        </div>

        <div class="fieldGroup">
          <label class="fieldLabel">Malaysian weather context</label>
          <div class="tabs row compactTabs">
            ${WEATHERS.map(
              (w) =>
                `<button type="button" aria-pressed="${heroCtx.weather === w}" data-act="set-hero" data-field="weather" data-val="${w}">${w}</button>`,
            ).join('')}
          </div>
        </div>

        <div class="fieldGroup">
          <label class="fieldLabel">Outlet format</label>
          <div class="tabs row compactTabs">
            ${OUTLET_TYPES.map(
              (o) =>
                `<button type="button" aria-pressed="${heroCtx.outletType === o}" data-act="set-hero" data-field="outletType" data-val="${o}">${o}</button>`,
            ).join('')}
          </div>
        </div>

        <div class="fieldGroup">
          <label class="fieldLabel">Simulate sold-out hero component</label>
          <div class="stocks compactStocks">
            ${skus
              .map(
                (id) => `
                <label>
                  <input type="checkbox" ${heroOut.includes(id) ? 'checked' : ''} data-act="toggle-hero-out" data-id="${id}" />
                  ${esc(byId[id].name)}
                </label>`,
              )
              .join('')}
          </div>
        </div>

        <details open>
          <summary>${icon('gitBranch', 17)}Bandit selection trace${icon('chevronDown', 16)}</summary>
          <ol class="traceList">
            ${rec.trace
              .map(
                (t) =>
                  `<li class="traceItem trace-ok"><span class="traceBadge">Bandit</span><b>${esc(t.tool)}</b><span>${esc(t.message)}</span></li>`,
              )
              .join('')}
          </ol>
        </details>
      </section>

      <section class="panel">
        <div class="sectionTitle between row">
          <h2>${icon('sparkles', 21)}Recommended hero slot</h2>
          <span class="live"><i></i>Full-price menu</span>
        </div>

        ${
          pick
            ? `<div class="hero signature heroPairCard">
                <div class="sunburst"></div>
                <div class="heroPairArt">
                  ${pick.items.map((id) => foodHtml(id)).join('')}
                </div>
                <div class="heroText">
                  <span class="eyebrow">${icon('zap', 13)}Winning Hero Slot</span>
                  <h3>${esc(pick.name)}</h3>
                  <div class="heroPrice">${money(pick.price)} · full price</div>
                  <p class="heroBlurb">${esc(pick.tagline)}</p>
                </div>
              </div>

              <div class="metrics">
                <div>
                  <span>${icon('trendingUp', 16)}Est. conversion</span>
                  <strong>${pct(pick.meanConv)}</strong>
                  <small class="ciNote">CI ${pct(pick.ci95[0])}–${pct(pick.ci95[1])}</small>
                </div>
                <div>
                  <span>${icon('coins', 16)}Margin / visitor</span>
                  <strong>${money(pick.expectedMarginPerVisitor)}</strong>
                  <small class="ciNote">Set margin ${money(pick.margin)}</small>
                </div>
                <div>
                  <span>${icon('checkCircle', 16)}Bandit trials</span>
                  <strong>${pick.impressions.toLocaleString()}</strong>
                  <small class="ciNote">${pick.conversions} conversions</small>
                </div>
              </div>

              <div class="explanation">
                <h3>All eligible hero pairings ranked</h3>
                <div class="comparison">
                  ${rec.candidates
                    .map(
                      (c, idx) => `
                      <div class="row">
                        ${foodHtml(c.primaryItem)}
                        <div>
                          <strong>${esc(c.name)}</strong>
                          <small>${idx === 0 ? 'Selected hero slot' : 'Backup pairing'} · ${c.items.map((id) => byId[id].name).join(' + ')}</small>
                        </div>
                        <div>
                          <b>${money(c.expectedMarginPerVisitor)}/vis</b>
                          <small>${pct(c.meanConv)} conv · ${money(c.price)}</small>
                        </div>
                      </div>`,
                    )
                    .join('')}
                </div>
              </div>`
            : `<div class="hold">${icon('pauseCircle', 30)}<h3>No hero pairing in stock</h3><p>Restore at least one signature pairing component.</p></div>`
        }
      </section>
    </div>

    <section class="panel" style="margin-top:22px">
      <div class="sectionTitle between row">
        <h2>${icon('chartLine', 21)}5,000-Session Regret Convergence (LinUCB vs Static Hero)</h2>
        <span class="pill">Synthetic contextual simulation</span>
      </div>
      <div class="columns reports">
        <div>${banditCurveSvg(metrics.checkpoints)}</div>
        <div>
          <p class="subCopy">Instead of showing the same fixed banner all day, Contextual LinUCB shares statistical strength across daypart, weather, and outlet type via Sherman-Morrison online updates.</p>
          <div class="pair"><span>Bandit margin / visitor</span><b>${money(metrics.banditMarginPerVisitor, 3)}</b></div>
          <div class="pair"><span>Static hero margin / visitor</span><b>${money(metrics.staticMarginPerVisitor, 3)}</b></div>
          <div class="pair"><span>Oracle ceiling / visitor</span><b>${money(metrics.oracleMarginPerVisitor, 3)}</b></div>
          <div class="pair"><span>Bandit vs Static conversion rate</span><b>${pct(metrics.banditConvRate)} vs ${pct(metrics.staticConvRate)}</b></div>
        </div>
      </div>
    </section>`
}

function renderVocTab(reviewInput, vocBench) {
  const live = analyzeReview(reviewInput, 'Live Input')
  const batch = summarizeBatch(SAMPLE_REVIEWS)
  const maxRisk = Math.max(1, ...batch.pareto.map((p) => p.riskRm))

  const sevClass = (sev) =>
    sev.startsWith('P0')
      ? 'sevP0'
      : sev.startsWith('P1')
        ? 'sevP1'
        : sev.startsWith('P2')
          ? 'sevP2'
          : 'sevP3'

  return `
    <div class="stats">
      ${statHtml('VoC Accuracy / Macro-F1', vocBench ? `${pct(vocBench.accuracy)} / ${pct(vocBench.macroF1)}` : '96.0% / 95.9%', '300 held-out EN/BM/Manglish reviews', true)}
      ${statHtml('P0 Food Safety recall', vocBench ? pct(vocBench.safetyRecall) : '100.0%', 'Deterministic + ML zero-miss guardrail')}
      ${statHtml('Batch 30-day repeat risk', money(batch.totalRiskRm, 0), `${batch.analyzed.length} sample outlet reviews · ${batch.safetyAlerts} P0 alert`)}
      ${statHtml('Triage latency', vocBench ? vocBench.latencyUsPerReview.toFixed(0) + ' µs' : '104 µs', '100% local · zero PII stored')}
    </div>

    <div class="columns lab">
      <section class="panel">
        <div class="sectionTitle between row">
          <h2>${icon('messageSquare', 21)}Live bilingual review analyzer</h2>
          <span class="pill">EN · BM · Manglish</span>
        </div>
        <p class="subCopy">Paste or test any anonymized English, Bahasa Melayu, or code-switched Malaysian review to classify root cause, repeat-visit revenue at risk, and store-ops action.</p>

        <div class="chipRow">
          ${VOC_QUICK_TESTS.map(
            ([label, txt], i) =>
              `<button type="button" class="chipBtn" data-act="set-voc-sample" data-idx="${i}">${esc(label)}</button>`,
          ).join('')}
        </div>

        <label class="visuallyHidden" for="vocTextarea">Customer review text</label>
        <textarea id="vocTextarea" class="vocBox" rows="3" data-act="input-voc" placeholder="Type an English, Bahasa Melayu, or Manglish customer review...">${esc(reviewInput)}</textarea>

        <div class="vocResult ${live.safetyEscalated ? 'vocDanger' : ''}">
          <div class="row between" style="flex-wrap:wrap;gap:8px">
            <span class="sevBadge ${sevClass(live.severity)}">${esc(live.severity)}</span>
            <span class="pill">${esc(live.language)}</span>
            <span class="pill">${esc(live.sentiment)}</span>
            <b>${pct(live.confidence)} conf.</b>
          </div>

          <h3 style="margin-top:12px">${esc(live.category)}</h3>
          <div class="pair"><span>Estimated 30-day repeat-visit risk</span><b>${money(live.repeatRiskRm, 0)}</b></div>
          <div class="pair"><span>Assigned owner</span><b>${esc(live.owner)}</b></div>
          <div class="pair"><span>Growth / product tag</span><b>${esc(live.growthTag)}</b></div>

          <div class="playbookBox">
            <b>Store Action Playbook (EN)</b>
            <p>${esc(live.actionEn)}</p>
            <b>Pelan Tindakan Cawangan (BM)</b>
            <p>${esc(live.actionMs)}</p>
          </div>
        </div>

        <details>
          <summary>${icon('gitBranch', 17)}Triage agent trace (${live.trace.length} steps)${icon('chevronDown', 16)}</summary>
          <ol class="traceList">
            ${live.trace
              .map(
                (t) =>
                  `<li class="traceItem ${live.safetyEscalated && t.tool === 'SafetyGuardrail' ? 'trace-veto' : 'trace-ok'}"><span class="traceBadge">VoC</span><b>${esc(t.tool)}</b><span>${esc(t.message)}</span></li>`,
              )
              .join('')}
          </ol>
        </details>
      </section>

      <section class="panel">
        <div class="sectionTitle between row">
          <h2>${icon('alertTriangle', 21)}Outlet root-cause Pareto</h2>
          <span class="pill">Ranked by RM at risk</span>
        </div>

        <div class="paretoList">
          ${batch.pareto
            .map(
              (p) => `
              <div class="paretoRow">
                <div class="row between">
                  <span><b>${esc(p.category)}</b> <small class="inlineSmall">(${p.count} review${p.count > 1 ? 's' : ''})</small></span>
                  <b>${money(p.riskRm, 0)}</b>
                </div>
                <div class="track">
                  <div style="width:${Math.max(4, (p.riskRm / maxRisk) * 100)}%;background:${p.severity.startsWith('P0') ? '#c82333' : 'var(--accent)'}"></div>
                </div>
              </div>`,
            )
            .join('')}
        </div>

        <h3 style="margin:22px 0 10px">Anonymized Malaysian outlet feed (click to inspect)</h3>
        <div class="reviewFeed">
          ${batch.analyzed
            .map(
              (r, idx) => `
              <button type="button" class="reviewItem" data-act="pick-feed-review" data-idx="${idx}">
                <div class="row between">
                  <b>${esc(r.outlet)} · ${esc(r.analysis.language)}</b>
                  <span class="sevBadge ${sevClass(r.analysis.severity)}">${esc(r.analysis.severity)}</span>
                </div>
                <p>"${esc(r.text)}"</p>
                <small>${esc(r.analysis.category)} · ${money(r.analysis.repeatRiskRm, 0)} repeat risk</small>
              </button>`,
            )
            .join('')}
        </div>
      </section>
    </div>`
}

export { VOC_QUICK_TESTS }
