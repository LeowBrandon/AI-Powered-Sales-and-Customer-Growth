// View 4: Benchmarks — Comprehensive Head-to-Head Float v2 vs v1 Evaluation Dashboard.
// Displays frozen, reproducible results across Decision Value, Qini Uplift Ranking,
// Probability & Confidence Calibration, Concept Drift Recovery, 8 Agentic Intelligence
// & Multi-Opportunity Benchmarks, and Same-VM Runtime Efficiency.

import { icon } from '../icons.js'
import {
  esc,
  money,
  pct,
  pp,
  confidence,
  statHtml,
  qiniCurveSvg,
  calibrationSvg,
  driftCurveSvg,
  REPO_BASE,
} from '../ui.js'

export function renderBenchmarks(r) {
  const { v1, v2, v2EqualData, v2Strict, driftStress, agenticSuite, banditBench, vocBench, runtime } = r
  const regretCut = 1 - v2.regret / v1.regret

  const tableRows = [
    {
      name: 'Static priority',
      gain: money(v1.baselineGain, 4),
      regret: money(v1.oracleGain - v1.baselineGain, 4),
      vsStatic: '0.0%',
      oraclePct: pct(v1.baselineGain / v1.oracleGain),
      match: '—',
      liftMae: '—',
      signEce: '—',
      qini: '—',
      ops: '—',
      highlight: false,
    },
    {
      name: 'Float v1 (96k T-Learner)',
      gain: money(v1.agentGain, 4),
      regret: money(v1.regret, 4),
      vsStatic: '+' + pct(v1.liftOverStaticPct),
      oraclePct: pct(v1.oracleCapture),
      match: pct(v1.agreement),
      liftMae: pp(v1.liftMae, 2),
      signEce: pp(v1.signEce, 2),
      qini: pct(v1.normalizedQini),
      ops: v1.opsPerSec.toLocaleString(),
      highlight: false,
    },
    {
      name: 'Float v2 Equal-Data (96k)',
      gain: money(v2EqualData.agentGain, 4),
      regret: money(v2EqualData.regret, 4),
      vsStatic: '+' + pct(v2EqualData.liftOverStaticPct),
      oraclePct: pct(v2EqualData.oracleCapture),
      match: pct(v2EqualData.agreement),
      liftMae: pp(v2EqualData.liftMae, 2),
      signEce: pp(v2EqualData.signEce, 2),
      qini: pct(v2EqualData.normalizedQini),
      ops: v2.opsPerSec.toLocaleString(),
      highlight: false,
    },
    {
      name: 'Float v2 Strict (v1 Gates)',
      gain: money(v2Strict.agentGain, 4),
      regret: money(v2Strict.regret, 4),
      vsStatic: '+' + pct(v2Strict.liftOverStaticPct),
      oraclePct: pct(v2Strict.oracleCapture),
      match: pct(v2Strict.agreement),
      liftMae: pp(v2Strict.liftMae, 2),
      signEce: pp(v2Strict.signEce, 2),
      qini: pct(v2Strict.normalizedQini),
      ops: v2.opsPerSec.toLocaleString(),
      highlight: false,
    },
    {
      name: 'Float v2 Full (240k LCB)',
      gain: money(v2.agentGain, 4),
      regret: money(v2.regret, 4),
      vsStatic: '+' + pct(v2.liftOverStaticPct),
      oraclePct: pct(v2.oracleCapture),
      match: pct(v2.agreement),
      liftMae: pp(v2.liftMae, 2),
      signEce: pp(v2.signEce, 2),
      qini: pct(v2.normalizedQini),
      ops: v2.opsPerSec.toLocaleString(),
      highlight: true,
    },
    {
      name: 'Oracle (Perfect Foresight)',
      gain: money(v1.oracleGain, 4),
      regret: 'RM 0.0000',
      vsStatic: '+' + pct(v1.oracleGain / v1.baselineGain - 1),
      oraclePct: '100.0%',
      match: '100.0%',
      liftMae: '0.00 pp',
      signEce: '0.00 pp',
      qini: '100.0%',
      ops: '—',
      highlight: false,
    },
  ]

  return `
    <div class="pageTitle row between">
      <div>
        <h1>Benchmarks · v2 vs v1</h1>
        <p>Frozen head-to-head run on the identical 10,000 held-out synthetic orders, plus drift, bandit, VoC, and same-VM speed tests.</p>
      </div>
      <a class="outline" target="_blank" rel="noreferrer" href="${REPO_BASE}bench/README.md">
        Methodology ${icon('arrowUpRight', 16)}
      </a>
    </div>

    <div class="stats">
      ${statHtml('Margin vs static', '+' + pct(v2.liftOverStaticPct), `v1 was +${pct(v1.liftOverStaticPct)} · ${pct(v2.oracleCapture)} of Oracle`, true)}
      ${statHtml('Regret cut vs v1', '−' + pct(regretCut), `${money(v2.regret, 4)} vs v1 ${money(v1.regret, 4)}`)}
      ${statHtml('Lift MAE / Sign ECE', `${pp(v2.liftMae, 2)} / ${pp(v2.signEce, 2)}`, `v1 was ${pp(v1.liftMae, 2)} / ${pp(v1.signEce, 2)}`)}
      ${statHtml('Same-VM speedup', `${r.speedupVsV1}× faster`, `${v2.opsPerSec.toLocaleString()} vs v1 ${v1.opsPerSec.toLocaleString()} ops/s`)}
    </div>

    <section class="panel" style="margin-bottom:22px">
      <div class="sectionTitle between row">
        <h2>${icon('chartBar', 21)}Head-to-head policy &amp; ablation scorecard (10,000 held-out orders)</h2>
        <span class="pill">Seeds 21611 · 98771 · 64381</span>
      </div>
      <div class="tableWrap">
        <table class="benchTable">
          <thead>
            <tr>
              <th>Policy / Model</th>
              <th>Gain / order</th>
              <th>Regret</th>
              <th>vs Static</th>
              <th>Oracle %</th>
              <th>Optimal match</th>
              <th>Lift MAE</th>
              <th>Sign ECE</th>
              <th>Norm. Qini</th>
              <th>Ops/sec</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows
              .map(
                (row) => `
                <tr class="${row.highlight ? 'hlRow' : ''}">
                  <td><b>${esc(row.name)}</b></td>
                  <td>${row.gain}</td>
                  <td>${row.regret}</td>
                  <td>${row.vsStatic}</td>
                  <td>${row.oraclePct}</td>
                  <td>${row.match}</td>
                  <td>${row.liftMae}</td>
                  <td>${row.signEce}</td>
                  <td>${row.qini}</td>
                  <td>${row.ops}</td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>
      <p class="tableNote">
        Float v2 beats Float v1 even on the <b>exact same 96,000 training rows</b> (Regret −64%, Optimal Match +12.4 pp)
        and under <b>v1's exact strict gates</b> (Lift MAE −47%, Sign ECE −74%). No simulator probabilities enter training or cross-validation.
      </p>
    </section>

    <div class="columns reports">
      <section class="panel group">
        <h2>${icon('trendingUp', 21)}Qini / Cumulative Uplift Ranking</h2>
        <p>Measures how accurately the model ranks orders by true incremental contribution (Normalized Qini: <b>${pct(v2.normalizedQini)}</b> vs v1 ${pct(v1.normalizedQini)}).</p>
        ${qiniCurveSvg(v2.upliftDeciles, v1.upliftDeciles)}
        <div class="pair"><span>95% paired advantage over static</span><b>${v2.delta95.map((x) => money(x, 3)).join(' to ')}</b></div>
        <div class="pair"><span>Exact probability MAE vs truth</span><b>${pp(v2.probMae, 2)} (v1: ${pp(v1.probMae, 2)}, −${pct(1 - v2.probMae / v1.probMae)})</b></div>
        <div class="pair"><span>Positive-lift precision / coverage</span><b>${pct(v2.positivePrecision)} / ${pct(v2.coverage)}</b></div>
      </section>

      <section class="panel group">
        <h2>${icon('chartBar', 21)}Probability &amp; Confidence Calibration</h2>
        <p>Reliability diagram across decile probability bins plus imbalanced-class operating point metrics.</p>
        ${calibrationSvg(v2.reliabilityBins, v1.reliabilityBins)}
        <div class="pair"><span>Purchase ECE · v2 vs v1</span><b>${pp(v2.ece, 2)} vs ${pp(v1.ece, 2)}</b></div>
        <div class="pair"><span>Lift Sign Brier · v2 vs v1</span><b>${v2.signBrier.toFixed(4)} vs ${v1.signBrier.toFixed(4)} (−${pct(1 - v2.signBrier / v1.signBrier)})</b></div>
        <div class="pair"><span>Optimal F1 / Recall (@${v2.optimalThreshold.toFixed(2)} cutoff)</span><b>${pct(v2.optimalF1)} / ${pct(v2.optimalRecall)} (v1 @0.5: 0.0%)</b></div>
        <div class="pair"><span>ROC AUC / PR-AUC (seed 64381)</span><b>${v2.auc.toFixed(3)} / ${v2.prAuc.toFixed(3)} (Oracle: 0.650)</b></div>
      </section>

      <section class="panel group">
        <h2>${icon('activity', 21)}Concept Drift Recovery (Zero-Drink-Lift Shock)</h2>
        <p>Simulates a sudden collapse of beverage prompt lift across 10,000 sequential orders without offline retraining.</p>
        ${driftCurveSvg(driftStress.curve, driftStress.detectedAtOrder)}
        <div class="pair"><span>Adaptive v2 + Drift Guardian</span><b>${money(driftStress.v2AdaptiveGain, 4)} (+${pct(driftStress.advantageOverV1Pct)} vs v1)</b></div>
        <div class="pair"><span>Frozen v1 / Static priority</span><b>${money(driftStress.v1FrozenGain, 4)} / ${money(driftStress.baselineGain, 4)}</b></div>
        <div class="pair"><span>Post-detection steady gain</span><b>${money(driftStress.v2AdaptivePostDetectionGain, 4)} / order</b></div>
        <div class="pair"><span>Stationary (no-drift) retention</span><b>${pct(driftStress.stationaryRetentionPct, 2)} (0.0% false alarms)</b></div>
      </section>

      <section class="panel group">
        <h2>${icon('brain', 21)}8-Task Agentic Intelligence &amp; Efficiency</h2>
        <div class="pair"><span>Optimal action match · feasible cases</span><b>${pct(v2.agreement)} (v1: ${pct(v1.agreement)})</b></div>
        <div class="pair"><span>Safety · Abstention · Stockout replan</span><b>${pct(v2.safety)} · ${pct(v2.abstention)} · ${pct(v2.replanning)}</b></div>
        <div class="pair"><span>Cascading failure recovery (${agenticSuite.cascadingCases.toLocaleString()} probes)</span><b>${pct(agenticSuite.cascadingFailureRecovery)}</b></div>
        <div class="pair"><span>Delivery melt guard · PDPA PII block</span><b>${pct(agenticSuite.deliveryMeltSafety)} · ${pct(agenticSuite.pdpaPiiRejection)}</b></div>
        <div class="pair"><span>Opp 2 Hero Bandit (5k sessions)</span><b>+${pct(banditBench.liftVsStaticPct)} margin · −${pct(banditBench.regretReductionPct)} regret</b></div>
        <div class="pair"><span>Opp 3 Bilingual VoC (${vocBench.cases} EN/BM/Manglish)</span><b>${pct(vocBench.accuracy)} acc · ${pct(vocBench.safetyRecall)} P0 safety</b></div>
        <div class="pair"><span>Fast / Rich latency (p50 · p95)</span><b>${(v2.p50Ms * 1000).toFixed(1)}/${(v2.p95Ms * 1000).toFixed(1)} µs · ${(r.richPerf.p50Ms * 1000).toFixed(1)}/${(r.richPerf.p95Ms * 1000).toFixed(1)} µs</b></div>
        <div class="pair"><span>Runtime · Model payload · Remote calls</span><b>${esc(runtime.node)} ${esc(runtime.arch)} · ${runtime.v2ModelKb} KB · 0</b></div>
        <p style="margin-top:12px">
          High confidence (${confidence(v2.confidence)} mean selected) reflects synthetic assumptions and must be validated in a live randomized A&amp;W Malaysia pilot.
        </p>
      </section>
    </div>`
}
