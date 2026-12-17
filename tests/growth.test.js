import test from 'node:test'
import assert from 'node:assert/strict'
import { recommendHero, runBanditSimulation, HERO_PAIRINGS } from '../src/bandit.js'
import { analyzeReview, summarizeBatch, evaluateVocBenchmark } from '../src/voc.js'
import { runCopilotQuery } from '../src/copilot.js'

test('Opportunity 2 Hero-Slot Bandit adapts to occasion and respects sold-out items', () => {
  const afternoonMall = recommendHero({
    period: 'Afternoon',
    weather: 'Hot & Sunny',
    outletType: 'Shopping Mall',
  })
  assert.ok(afternoonMall.pick)
  assert.equal(afternoonMall.candidates.length, HERO_PAIRINGS.length)

  // Marking waffle sold out must drop Afternoon Waffle Treat automatically
  const noWaffle = recommendHero(
    { period: 'Afternoon', weather: 'Hot & Sunny', outletType: 'Shopping Mall' },
    ['waffle'],
  )
  assert.ok(!noWaffle.candidates.some((c) => c.items.includes('waffle')))

  // Bandit beats static hero over 2,000 sessions
  const sim = runBanditSimulation(2000, 88421)
  assert.ok(sim.metrics.banditMarginPerVisitor > sim.metrics.staticMarginPerVisitor)
  assert.ok(sim.metrics.regretReductionPct > 0.3)
})

test('Opportunity 3 Bilingual VoC Agent classifies EN, BM, Manglish and escalates 100% of food safety', () => {
  const manglish = analyzeReview('Waffle sedap tapi tunggu 25 minit masa lunch, app cakap 10 minit je.')
  assert.equal(manglish.language, 'Manglish (EN+BM)')
  assert.equal(manglish.category, 'Wait Time & App Pickup')
  assert.equal(manglish.safetyEscalated, false)

  const safetyBm = analyzeReview('Ayam Golden Aroma masih mentah dan berdarah, sakit perut lepas makan!')
  assert.equal(safetyBm.category, 'Food Safety & Hygiene')
  assert.equal(safetyBm.safetyEscalated, true)
  assert.equal(safetyBm.severity, 'P0 Safety')

  const praise = analyzeReview('Staf di PJ Drive-Thru sangat mesra, RB Float memang padu dan sedap!')
  assert.equal(praise.category, 'Service & Brand Love')
  assert.equal(praise.sentiment, 'Positive')
  assert.equal(praise.repeatRiskRm, 0)

  const batch = summarizeBatch()
  assert.equal(batch.analyzed.length, 10)
  assert.ok(batch.safetyAlerts >= 1)
  assert.ok(batch.totalRiskRm > 0)

  const bench = evaluateVocBenchmark(50, 9109)
  assert.ok(bench.accuracy >= 0.9)
  assert.ok(bench.macroF1 >= 0.9)
  assert.equal(bench.safetyRecall, 1)
})

test('Growth Copilot routes natural-language queries across all tools locally', () => {
  const q1 = runCopilotQuery('Suggest pairing for 2 Golden Aroma Chicken at afternoon dine-in if waffle is sold out')
  assert.equal(q1.intent, 'order_pick')
  assert.ok(q1.action.orderCtx.out.includes('waffle'))
  assert.ok(q1.toolsCalled.length > 0)

  const q2 = runCopilotQuery('Best hero banner for a rainy dinner at a Drive-Thru outlet?')
  assert.equal(q2.intent, 'hero')
  assert.equal(q2.action.heroCtx.weather, 'Rainy / Cool')

  const q3 = runCopilotQuery('Analyze review: Found raw chicken in my burger')
  assert.equal(q3.intent, 'voc_single')
  assert.match(q3.title, /Food Safety/)

  const q4 = runCopilotQuery('Can we break even with 180 orders/day across 25 stores at 3.5% lift?')
  assert.equal(q4.intent, 'finance')
  assert.equal(q4.action.financeCfg.stores, 25)
  assert.equal(q4.action.financeCfg.orders, 180)
})
