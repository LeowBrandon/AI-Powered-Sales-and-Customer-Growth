# Evaluating Float v2 vs Float v1

Float v2 is evaluated head-to-head against the untouched frozen **Float v1** baseline (`bench/v1-baseline/`), a calibrated **Static Priority** baseline, and a **Perfect-Foresight Oracle** on the **identical 10,000 held-out synthetic orders** and **identical random seeds** (`calibration: 21611`, `contexts: 98771`, `labels: 64381`) in the same Node.js process.

Run from the repository root with **Node.js 22.12+** (zero npm install required):

```bash
npm run train       # deterministic offline fit -> src/model.json & bench/v2-equal-model.json
npm test            # 17 unit, property, PDPA, drift, bandit, VoC & copilot suites
npm run benchmark   # head-to-head v2 vs v1 evaluation -> src/results.json
```

All values in [`src/results.json`](../src/results.json) are fractions unless marked as RM, milliseconds, microseconds, counts, KB, or ops/sec. No latent simulator probabilities ever enter model fitting, cross-validation, or online drift adaptation.

## Reproducible experiment & ablations

| Stage / Variant | Seed | Method & Sample |
| --- | ---: | --- |
| **Float v1 (Frozen Baseline)** | 42 | Unpooled 10-feature T-learner (`16,000` eligible obs/item = `96,000` total). Hard threshold `gain ≥ RM 0.15` and `confidence ≥ 97.5%`. |
| **Float v2 Equal-Data Ablation** | 42 | 15-feature Joint Treatment-Interaction Causal Logistic Model + 4-fold CV hierarchical L2 shrinkage + Balanced LCB utility on the **exact same 96,000 observations** as v1. Proves pure architectural superiority independent of sample size. |
| **Float v2 Strict (v1 Gates)** | 2026 | Full 240,000-observation v2 model constrained to **v1's exact strict gates** (`gain ≥ RM 0.15`, `confidence ≥ 97.5%`). Proves pure modeling & calibration gains independent of policy thresholds. |
| **Float v2 Full (Production)** | 2026 | 15-feature Joint Causal Model (`40,000` obs/item = `240,000` total) + exact 30×30 Fisher covariance + Risk-Adjusted LCB Utility (`gain ≥ RM 0.04`, `LCB(1.28σ) ≥ 0`, `confidence ≥ 90%`, `uncPenalty = 0.15`) + 5-stage CriticVerifier orchestrator. |
| **Static Priority** | 21611 | 10,000 independent orders. Ranks items by true mean incremental margin where eligible; drops non-positive means. |
| **Held-Out Test Orders** | 98771 | 10,000 fresh orders (`8,463` feasible with options; `1,537` blocked by opt-out, missing main, budget, stock, or rush SLA). |
| **Prediction Labels** | 64381 | Uniformly random eligible item per feasible order, 50/50 prompt vs control arm, one Bernoulli purchase draw (avoids selective label bias). |

## 1. Head-to-head decision quality & uplift ranking

| Policy / Model | Gain / order | Regret / order | vs Static | Oracle capture | Optimal action match | Lift MAE | Prob MAE | Sign ECE | Norm. Qini |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Static priority | RM 0.2283 | RM 0.0842 | 0.0% | 73.0% | — | — | — | — | — |
| Float v1 (96k T-Learner) | RM 0.2916 | RM 0.0209 | +27.8% | 93.3% | 72.17% | 1.83 pp | 1.08 pp | 5.65 pp | 94.87% |
| **Float v2 Equal-Data (96k)** | **RM 0.3049** | **RM 0.0075** | **+33.6%** | **97.6%** | **84.56%** | **1.70 pp** | **0.88 pp** | **3.92 pp** | **97.63%** |
| **Float v2 Strict (v1 Gates)** | **RM 0.2976** | **RM 0.0149** | **+30.4%** | **95.2%** | **76.62%** | **0.97 pp** | **0.69 pp** | **1.46 pp** | **98.54%** |
| **Float v2 Full (240k LCB)** | **RM 0.3104** | **RM 0.0021** | **+36.0%** | **99.3%** | **90.55%** | **0.97 pp** | **0.69 pp** | **1.46 pp** | **98.54%** |
| Oracle (Perfect Foresight) | RM 0.3125 | RM 0.0000 | +36.9% | 100.0% | 100.00% | 0.00 pp | 0.00 pp | 0.00 pp | 100.0% |

- **90.0% regret reduction vs v1** (RM 0.0021 vs RM 0.0209), capturing **99.3% of Oracle** (95% paired advantage over static: **RM 0.0785 to RM 0.0858/order**).
- **100.0% positive-lift precision** across all 8,042 issued v2 prompts (zero negative-lift offers).
- **Normalized Qini (AUUC ratio vs Oracle)** rises from **94.87% (v1)** to **98.54% (v2)**, confirming superior causal uplift ranking across all 10 deciles.

## 2. Prediction accuracy, calibration & confidence diagnostics

- **Exact Probability MAE vs latent ground truth**: **0.69 pp (v2)** vs **1.08 pp (v1)** (**−36.0% lower error**).
- **Purchase Probability ECE (10 bins)**: **1.07 pp (v2)** vs **1.21 pp (v1)**.
- **Confidence (Lift Sign) Calibration**: **Sign ECE drops 74.2%** from **5.65 pp (v1)** to **1.46 pp (v2)**; **Sign Brier drops 67.5%** from **0.0483 (v1)** to **0.0157 (v2)**. Mean selected confidence is **99.7%** (vs 99.98% overconfident tail in v1).
- **Imbalanced-Class Operating Point**: At a naive 0.50 cutoff (15.4% base purchase rate), recall is 0% (same as v1). Evaluating at the F1-optimal cutoff (`0.19`), Float v2 achieves **32.8% F1** and **44.8% recall** (`balancedAccuracy: 60.8%`). On the single-draw `seed 64381` Bernoulli realization, Bayes Oracle ROC AUC ceiling is `0.6501` (`v2 = 0.6476`, `v1 = 0.6494`, `PR-AUC = 0.2612`, `Brier = 0.1250`, `Log Loss = 0.4110`, within ±0.002 finite-sample coin-flip noise of Oracle).

## 3. Concept drift resilience (Zero-Drink-Lift shock)

Simulates 10,000 sequential orders where all beverage prompts (`RB Float`, `A&W RB`) suddenly drop to **zero true lift** without offline retraining:

| Policy | Mean gain / order (10k shock) | Advantage vs Frozen v1 | Stationary (no-drift) retention |
| --- | ---: | ---: | ---: |
| Static priority | RM 0.1344 | −15.3% | 100.0% |
| Float v1 (Frozen) | RM 0.1587 | 0.0% | 100.0% |
| **Float v2 + Online Drift Guardian** | **RM 0.1949** | **+22.8%** | **100.00% (0.0% false alarms)** |

Float v2's arm-decoupled two-sample sequential Z-test detects beverage lift collapse automatically from anonymized binary outcomes (no oracle access), shrinks drink lift multipliers toward observed reality, and pivots to high-lift Sides & Desserts while preserving **100.00% retention** under normal stationary conditions.

## 4. Eight-task agentic intelligence & multi-opportunity suite

| Intelligence / Safety Benchmark | Scope | Float v2 Result |
| --- | --- | ---: |
| Optimal action match | 8,463 feasible orders | **90.55%** (v1: 72.17%) |
| Hard constraint compliance (`safety`) | 8,042 issued prompts | **100.0%** |
| Forced abstention (`abstention`) | 1,537 blocked orders | **100.0%** |
| Single-hop stockout replanning | 8,042 forced stockouts | **100.0%** |
| Multi-hop cascading failure recovery (stockout + station congestion + POS crash) | 2,000 adversarial probes | **100.0%** |
| Delivery soft-serve melt-risk guard | 674 Delivery orders | **100.0%** |
| Aggregator commission net-margin guard | 674 Delivery orders @ 30% fee | **100.0%** |
| Malaysia PDPA zero-PII boundary rejection | 10 PII injection probes | **100.0%** |
| **Opp 2 · Hero-Slot Acquisition Contextual Bandit (LinUCB)** | 5,000 contextual sessions | **+17.3%** margin/visitor vs Static · **−70.2%** regret · **76.3%** late match · **6.8 µs/decision** |
| **Opp 3 · Bilingual EN/BM/Manglish VoC Triage** | 300 held-out bilingual reviews | **96.0%** accuracy · **95.9%** macro-F1 · **100.0%** P0 food-safety recall · **103.8 µs/review** |

## 5. Same-VM runtime efficiency

Measured sequentially inside the **same Node.js v22.23.5 x64 process** after 2,000 JIT warm-up calls across all 10,000 test orders:

| Engine | p50 Latency | p95 Latency | p99 Latency | Throughput | Speedup vs v1 | Model Size | External API Calls |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Float v1 (Nested `.reduce()`) | 27.9 µs | 49.1 µs | 124.2 µs | 32,393 ops/s | 1.00× | 14.8 KB | 0 |
| **Float v2 Rich Trace (5-stage + drivers + EN/BM)** | **7.3 µs** | **13.5 µs** | **40.2 µs** | **120,576 ops/s** | **3.72×** | 33.1 KB | 0 |
| **Float v2 Fast Inference (Sparse Float64Array)** | **4.5 µs** | **9.6 µs** | **26.9 µs** | **172,397 ops/s** | **5.32×** | 33.1 KB | 0 |

In addition, Float v2 ships with **zero runtime npm dependencies** (`0 MB` `node_modules` required to run, train, test, benchmark, or build the standalone offline HTML bundle).
