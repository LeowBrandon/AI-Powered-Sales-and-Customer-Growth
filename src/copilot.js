// Local Tool-Orchestrating Growth Copilot Agent.
// Parses natural-language manager/operator questions locally (zero external API keys),
// selects the right operational tools (decide, recommendHero, analyzeReview, project,
// pilot, results), executes them with structured trace logging, and returns grounded answers.

import { defaultContext, byId } from './catalog.js'
import { decide } from './agent.js'
import { recommendHero } from './bandit.js'
import { analyzeReview, summarizeBatch } from './voc.js'
import { assumptions, project, pilot } from './finance.js'

export const COPILOT_PRESETS = [
  'Suggest pairing for 2 Golden Aroma Chicken at afternoon dine-in if waffle is sold out',
  'Best hero banner for a rainy dinner at a Drive-Thru outlet?',
  'Analyze review: Waffle sedap tapi tunggu 25 minit masa lunch, app cakap 10 minit je',
  'Can we break even with 180 orders/day across 25 stores at 3.5% lift?',
  'How does Float v2 compare to v1 on regret, drift resilience, and speed?',
]

function parseOrderQuery(q) {
  const lower = q.toLowerCase()
  const basket = {}
  const itemMatchers = [
    ['burger', /\b(\d+)?\s*(?:x\s*)?(?:mozza\s+)?burger/i],
    ['coney', /\b(\d+)?\s*(?:x\s*)?(?:beef\s+)?coney/i],
    ['chicken', /\b(\d+)?\s*(?:x\s*)?(?:golden\s+aroma\s+)?chicken/i],
    ['fries', /\b(\d+)?\s*(?:x\s*)?(?:curly\s+)?fries/i],
    ['rings', /\b(\d+)?\s*(?:x\s*)?(?:onion\s+)?rings/i],
    ['float', /\b(\d+)?\s*(?:x\s*)?(?:rb\s+)?float/i],
    ['rb', /\b(\d+)?\s*(?:x\s*)?(?:a&w\s+)?rb\b(?!\s*float)/i],
    ['waffle', /\b(\d+)?\s*(?:x\s*)?(?:ice\s+cream\s+)?waffle/i],
    ['cone', /\b(\d+)?\s*(?:x\s*)?(?:vanilla\s+)?cone/i],
  ]

  // Check sold-out clauses first so sold-out items aren't added to the basket
  const out = []
  const soldOutClause = lower.match(/(?:if|without|no|sold\s*out|out\s*of)\s+([^,.?!]+)/i)?.[1] || ''
  for (const [id, re] of itemMatchers) {
    if (soldOutClause && re.test(soldOutClause) && /(sold\s*out|out\s*of|unavailable|no\s+)/i.test(lower)) {
      out.push(id)
    }
  }

  // Extract basket items outside the sold-out phrase
  const basketPart = soldOutClause ? lower.replace(soldOutClause, '') : lower
  for (const [id, re] of itemMatchers) {
    if (out.includes(id)) continue
    const m = basketPart.match(re)
    if (m) {
      const qty = m[1] ? Math.min(9, Math.max(1, parseInt(m[1], 10))) : 1
      basket[id] = qty
    }
  }
  if (!Object.keys(basket).length) basket.burger = 1

  const period = /afternoon|petang/.test(lower)
    ? 'Afternoon'
    : /dinner|malam|evening/.test(lower)
      ? 'Dinner'
      : 'Lunch'
  const channel = /delivery|grab|foodpanda/.test(lower)
    ? 'Delivery'
    : /takeaway|tapau|bungkus/.test(lower)
      ? 'Takeaway'
      : 'Dine-in'
  const budgetMatch = lower.match(/(?:budget|cap|under|below|max|rm)\s*(?:rm\s*)?(\d+(?:\.\d+)?)/i)
  const budget = budgetMatch ? Math.min(15, Math.max(0, parseFloat(budgetMatch[1]))) : 10
  const busy = /busy|rush|peak|sibuk/.test(lower)
  const deliveryMeltGuard = /melt|delivery/.test(lower) && channel === 'Delivery'

  return { ...defaultContext, basket, period, channel, out, budget, busy, deliveryMeltGuard }
}

export function runCopilotQuery(query, resultsData = null) {
  const q = String(query || '').trim()
  const lower = q.toLowerCase()
  const toolsCalled = []

  if (!q) {
    return {
      intent: 'help',
      title: 'Float v2 Growth Copilot',
      summary: 'Ask about basket pairings, hero-slot acquisition, bilingual reviews, ROI/break-even, or v2 vs v1 benchmarks.',
      toolsCalled: [],
      details: [],
      action: null,
    }
  }

  // 1. Voice-of-Customer / Review Analysis intent
  if (/review|feedback|triage|complaint|sedap|tunggu|raw|melted|tumpah|ulasan/.test(lower)) {
    const colonIdx = q.indexOf(':')
    const reviewText = colonIdx > -1 ? q.slice(colonIdx + 1).trim() : q
    if (/top|batch|summary|issues|pareto|hurting/.test(lower) && colonIdx === -1) {
      toolsCalled.push({ tool: 'summarizeBatch()', status: 'ok' })
      const batch = summarizeBatch()
      const top = batch.pareto.slice(0, 3)
      return {
        intent: 'voc_batch',
        title: 'Voice-of-Customer Priority Triage',
        summary: `Analyzed ${batch.analyzed.length} bilingual outlet reviews · ${batch.safetyAlerts} P0 safety alert(s) · RM ${batch.totalRiskRm} estimated 30-day repeat-visit revenue at risk.`,
        toolsCalled,
        details: top.map(
          (t) => `${t.category} (${t.severity}): ${t.count} reports · RM ${t.riskRm} repeat risk`,
        ),
        action: { label: 'Open Review Intelligence', hash: 'studio', studioTab: 'voc' },
      }
    }
    toolsCalled.push({ tool: 'analyzeReview(text)', status: 'ok' })
    const res = analyzeReview(reviewText)
    return {
      intent: 'voc_single',
      title: `Review Triage · ${res.category}`,
      summary: `${res.language} · ${res.sentiment} · ${res.severity} (${(res.confidence * 100).toFixed(1)}% confidence) · Est. RM ${res.repeatRiskRm} repeat-visit risk.`,
      toolsCalled,
      details: [
        `Action (EN): ${res.actionEn}`,
        `Action (BM): ${res.actionMs}`,
        `Owner: ${res.owner}`,
        `Growth opportunity: ${res.growthTag}`,
      ],
      action: { label: 'Open Review Intelligence', hash: 'studio', studioTab: 'voc', reviewText },
    }
  }

  // 2. Hero-Slot Acquisition Bandit intent (Opportunity 2)
  if (/hero|banner|first order|acquisition|bandit|rainy|sunny|drive-?thru|mall|r&r|weather/.test(lower)) {
    const period = /afternoon|petang/.test(lower)
      ? 'Afternoon'
      : /dinner|malam/.test(lower)
        ? 'Dinner'
        : 'Lunch'
    const weather = /rain|cool|hujan/.test(lower) ? 'Rainy / Cool' : 'Hot & Sunny'
    const outletType = /drive/.test(lower)
      ? 'Drive-Thru'
      : /r&r|highway|transit/.test(lower)
        ? 'Highway R&R'
        : 'Shopping Mall'
    toolsCalled.push({ tool: `recommendHero(${period}, ${weather}, ${outletType})`, status: 'ok' })
    const res = recommendHero({ period, weather, outletType })
    const pick = res.pick
    return {
      intent: 'hero',
      title: `Hero Slot · ${pick.name}`,
      summary: `For ${period} · ${weather} · ${outletType}, the contextual bandit recommends "${pick.name}" (RM ${pick.price.toFixed(2)} full price).`,
      toolsCalled,
      details: [
        `Estimated visitor conversion: ${(pick.meanConv * 100).toFixed(1)}% (95% CI ${(pick.ci95[0] * 100).toFixed(1)}%–${(pick.ci95[1] * 100).toFixed(1)}%)`,
        `Expected contribution per visitor: RM ${pick.expectedMarginPerVisitor.toFixed(2)}`,
        `Pairing: ${pick.tagline}`,
      ],
      action: {
        label: 'Open Acquisition Bandit',
        hash: 'studio',
        studioTab: 'bandit',
        heroCtx: { period, weather, outletType },
      },
    }
  }

  // 3. Benchmark / v2 vs v1 comparison intent
  if (/benchmark|v1|v2|compare|regret|drift|latency|speed|accuracy|calibration|qini|auuc/.test(lower)) {
    toolsCalled.push({ tool: 'readBenchmarkReport(results.json)', status: 'ok' })
    if (resultsData && resultsData.v2 && resultsData.v1) {
      const { v1, v2, driftStress } = resultsData
      return {
        intent: 'benchmark',
        title: 'Float v2 vs v1 Verified Scorecard',
        summary: `On the identical 10,000-order held-out suite, Float v2 cuts policy regret by ${((1 - v2.regret / v1.regret) * 100).toFixed(1)}% and achieves ${(v2.opsPerSec / v1.opsPerSec).toFixed(1)}× higher throughput.`,
        toolsCalled,
        details: [
          `Incremental margin/order: RM ${v2.agentGain.toFixed(4)} vs v1 RM ${v1.agentGain.toFixed(4)} (Oracle RM ${v2.oracleGain.toFixed(4)})`,
          `Optimal action match: ${(v2.agreement * 100).toFixed(1)}% vs v1 ${(v1.agreement * 100).toFixed(1)}%`,
          `Lift MAE: ${(v2.liftMae * 100).toFixed(2)} pp vs v1 ${(v1.liftMae * 100).toFixed(2)} pp · Sign ECE: ${(v2.signEce * 100).toFixed(2)} pp vs v1 ${(v1.signEce * 100).toFixed(2)} pp`,
          `Drink-lift drift shock: Adaptive v2 RM ${driftStress.v2AdaptiveGain.toFixed(4)} vs Frozen v1 RM ${driftStress.v1FrozenGain.toFixed(4)}`,
          `Throughput: ${v2.opsPerSec.toLocaleString()} vs ${v1.opsPerSec.toLocaleString()} decisions/sec (same runtime)`,
        ],
        action: { label: 'Open Benchmarks Dashboard', hash: 'benchmarks' },
      }
    }
  }

  // 4. Financial / ROI / Break-even / Pilot Power intent
  if (/roi|break.?even|payback|profit|cost|stores?|orders?\/day|lift|pilot|budget|rm\s*\d{4,}/.test(lower) && !/burger|coney|chicken|fries|waffle|float|cone/.test(lower)) {
    const stores = parseInt(lower.match(/(\d+)\s*(?:stores?|outlets?)/)?.[1] || assumptions.stores, 10)
    const orders = parseInt(lower.match(/(\d+)\s*(?:orders?|sessions?)/)?.[1] || assumptions.orders, 10)
    const lift = parseFloat(lower.match(/(\d+(?:\.\d+)?)\s*(?:%|pp|point)/)?.[1] || assumptions.lift)
    const cfg = {
      ...assumptions,
      stores: Math.min(80, Math.max(1, stores)),
      orders: Math.min(600, Math.max(50, orders)),
      lift: Math.min(12, Math.max(-2, lift)),
    }
    toolsCalled.push({ tool: `project({stores:${cfg.stores}, orders:${cfg.orders}, lift:${cfg.lift}})`, status: 'ok' })
    toolsCalled.push({ tool: 'pilot(cfg)', status: 'ok' })
    const f = project(cfg)
    const p = pilot(cfg)
    return {
      intent: 'finance',
      title: `Commercial Projection · ${cfg.stores} stores × ${cfg.orders}/day @ ${cfg.lift} pp`,
      summary: `Year-1 net benefit: ${f.net < 0 ? '−' : ''}RM ${Math.abs(Math.round(f.net)).toLocaleString()} (ROI ${(f.roi * 100).toFixed(1)}%), break-even lift is ${f.breakEven.toFixed(2)} pp.`,
      toolsCalled,
      details: [
        `Annual added sales: RM ${Math.round(f.revenue).toLocaleString()} · Contribution: RM ${Math.round(f.contribution).toLocaleString()}`,
        `Payback period: ${f.payback ? f.payback.toFixed(1) + ' operating months' : 'Does not pay back in Year 1'}`,
        `Pilot power (12 stores, 56 days): ${p.target ? p.target.toLocaleString() + ' sessions/arm needed vs ' + p.available.toLocaleString() + ' available' : 'Expected gain below cost hurdle'}`,
      ],
      action: { label: 'Apply in Impact Simulator', hash: 'impact', financeCfg: cfg },
    }
  }

  // 5. Default: Basket Pairing & Replanning Agent intent (Opportunity 1)
  const ctx = parseOrderQuery(q)
  toolsCalled.push({ tool: 'IntakeGuard -> CausalUplift -> OpsTools -> CriticVerifier', status: 'ok' })
  const res = decide(ctx)
  const basketDesc = Object.entries(ctx.basket)
    .map(([id, n]) => `${n}× ${byId[id].name}`)
    .join(', ')

  if (!res.pick) {
    return {
      intent: 'order_hold',
      title: 'Agent Decision · Hold (No Offer)',
      summary: `For ${basketDesc} (${ctx.channel} · ${ctx.period}), Float v2 stays silent: ${res.reason}`,
      toolsCalled,
      details: res.trace.slice(-4).map((t) => `${t.stage} [${t.tool}]: ${t.message}`),
      action: { label: 'Load in Order Lab', hash: 'lab', orderCtx: ctx },
    }
  }

  const item = byId[res.pick.id]
  return {
    intent: 'order_pick',
    title: `Agent Decision · ${item.name} (+RM ${item.price.toFixed(2)})`,
    summary: `For ${basketDesc} (${ctx.channel} · ${ctx.period}${ctx.out.length ? ' · out: ' + ctx.out.join(', ') : ''}), Float v2 recommends ${item.name}: +${(res.pick.lift * 100).toFixed(1)} pp uplift, RM ${res.pick.gain.toFixed(2)} expected extra margin, ${(res.pick.confidence * 100).toFixed(1)}% confidence.`,
    toolsCalled,
    details: [
      ...res.trace.filter((t) => t.status === 'replan' || t.stage === 'Verify').map((t) => `${t.stage} [${t.tool}]: ${t.message}`),
      `Critic Audit: passed ${res.criticAudit.checksRun} safety & policy checks (${res.criticAudit.vetoes.length} vetoes).`,
    ],
    action: { label: 'Load in Order Lab', hash: 'lab', orderCtx: ctx },
  }
}
