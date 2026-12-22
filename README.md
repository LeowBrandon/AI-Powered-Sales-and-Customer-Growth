# Float v2 · A&W Malaysia Agentic Sales & Customer Growth Platform

**How can A&W Malaysia grow basket value, win first orders, and protect customer retention — without offering more discounts or spending more on ads?**

**Float v2** is an independent, zero-dependency **Agentic AI growth platform** built for A&W Malaysia. It upgrades the original Float v1 single-pass checkout prototype into a full **5-stage multi-agent orchestrator** with a **15-feature joint causal uplift engine**, **online concept-drift defense**, **independent safety critic**, **working agents for all three growth opportunities** (Basket Completion, Contextual Hero-Slot Acquisition Bandit, and Bilingual EN/BM/Manglish Review Intelligence), and a **local tool-orchestrating Growth Copilot** — running locally in **4.5–7.3 µs** with **zero paid API calls, zero PII, and zero `node_modules` required**.

[Concept Proposal](docs/PROPOSAL.md) · [Evaluation & v2 vs v1 Benchmarks](bench/README.md) · [Quick Start](#quick-start-zero-install) · [Product Tour & Screenshots](#product-tour--screenshots) · [Agentic AI Architecture](#agentic-ai-architecture) · [GitHub About & Topics](#github-about-sidebar--topics) · [MIT License](LICENSE)

![Float v2 Order Lab showing Mozza Burger and Curly Fries with a Critic-Verified RB Float pairing, 95% uplift confidence interval, and top causal feature drivers](docs/screenshots/order-lab.png)

> **Management Decision Gate & Transparency Notice** · Start with a **RM 6,000 two-week Discovery & POS Audit** before committing to integration. All orders, prices, preparation times, customer reviews, and benchmark outcomes in this repository are **synthetic**; no proprietary A&W POS data, customer records, or official product photography are used. This project is independent and unaffiliated with A&W.

---

## Executive Evaluation: Float v2 vs GitHub MVP v1

A rigorous audit of MVP v1 (`main` branch, preserved untouched in [`bench/v1-baseline/`](bench/v1-baseline/)) showed strong commercial honesty and clean UI craft, alongside six concrete technical and strategic gaps that Float v2 resolves and beats quantitatively on the **exact same 10,000 held-out orders and seeds (`21611 · 98771 · 64381`)** inside the **same Node.js runtime**:

| Evaluation Dimension | Float v1 (`main` Baseline) | **Float v2 (This Branch)** | Verified Improvement |
| --- | ---: | ---: | ---: |
| **Incremental Margin / Order** *(Oracle: RM 0.3125)* | RM 0.2916 (+27.8% vs Static) | **RM 0.3104 (+36.0% vs Static)** | **+6.4% gain · 99.3% of Oracle** |
| **Policy Regret / Order** *(Lower is better)* | RM 0.0209 | **RM 0.0021** *(Equal-96k: RM 0.0075)* | **−90.0% regret cut (−64.1% on equal data!)** |
| **Optimal Action Match** *(8,463 feasible orders)* | 72.17% | **90.55%** *(Equal-96k: 84.56%)* | **+18.4 pp (+25.5% relative)** |
| **Normalized Qini (Uplift Ranking)** | 94.87% | **98.54%** | **+3.67 pp closer to Oracle** |
| **Lift MAE / Exact Probability MAE** | 1.83 pp / 1.08 pp | **0.97 pp / 0.69 pp** | **−47.0% / −36.0% lower error** |
| **Confidence Sign ECE / Sign Brier** | 5.65 pp / 0.0483 | **1.46 pp / 0.0157** | **−74.2% / −67.5% better calibrated** |
| **Purchase Calibration ECE / Optimal F1 & Recall** | 1.21 pp / 0% recall @0.5 | **1.07 pp / 32.8% F1 · 44.8% recall @0.19** | **Solves 0% recall blindspot** |
| **Concept Drift Shock (Zero-Drink-Lift)** | RM 0.1587 *(frozen)* | **RM 0.1949** *(100.0% stationary retention)* | **+22.8% margin recovery under drift** |
| **Agentic Safety, Melt Guard, Cascading & PDPA** | 3 basic checks (100%) | **6/6 safety & multi-hop suites (100.0%)** | **Adds station, melt, fee & PDPA guards** |
| **Proposal Opportunity Coverage** | 1 of 3 built (Basket only) | **3 of 3 working + Tool-Using Copilot** | **Adds Opp 2 Bandit (+17.3%) & Opp 3 VoC (96.0%)** |
| **Same-VM Inference Speed (p50 / p95 / ops/s)** | 27.9 / 49.1 µs · 32,393/s | **4.5 / 9.6 µs · 172,397/s** *(Rich: 7.3 µs)* | **5.32× faster fast-path · 3.72× faster rich** |
| **Runtime Dependencies / Install Footprint** | React + Vite + Lucide (~320 MB) | **0 runtime npm dependencies (0 MB)** | **Instant startup · 983 KB offline HTML** |

---

## Business Context & Alignment with A&W Malaysia's Mission

Parent company **Malayan United Industries Berhad (MUI)** reports A&W Malaysia moved from **89 outlets (June 2025) to 80 outlets (June 2026)**, while fast-food segment external revenue fell from **RM 194.826m to RM 154.012m**, including a **RM 14.9m decline in aggregator sales** after removing stackable discounts to protect unit economics ([sources & scope notes](docs/PROPOSAL.md#6-evidence--sources)). Competing against loyalty leaders like **McDonald's Malaysia** and **ZUS Coffee**, and multi-merchant AI aggregators like **Grab More**, requires lifting full-price unit contribution without buying more media or eroding margins with vouchers.

Float v2 implements **all three growth opportunities** from the business proposal as working, benchmarked AI agents:

| Opportunity | Working AI Agent in Float v2 | Commercial Lever (Full Price, Zero Ad Spend) | Verified Synthetic Benchmark |
| --- | --- | --- | --- |
| **1. Complete the Current Basket** *(Funded Core Pilot)* | **5-Stage Multi-Agent Basket Orchestrator** (`src/agent.js`, `src/drift.js`) | Surfaces one verified full-price extra only when causal lift × net margin clears risk-adjusted utility, stock, station load, melt risk, and drift checks. | **+36.0%** margin vs Static · **−90.0%** regret vs v1 · **100%** safety & replanning |
| **2. Win the First Order** *(Phase 2)* | **Hero-Slot Acquisition Contextual Bandit** (`src/bandit.js`) | Contextual LinUCB rotates full-price signature pairings (*Afternoon Waffle Treat*, *Heritage Mug Duo*, *Mozza Crunch Set*, *Golden Aroma Pair*) by daypart, Malaysian weather, outlet format & live stock. | **+17.3%** margin/visitor vs Static · **−70.2%** cumulative regret · **6.8 µs/decision** |
| **3. Earn a Return Visit** *(Phase 2)* | **Bilingual EN/BM/Manglish VoC Triage Agent** (`src/voc.js`) | Classifies anonymized English, Bahasa Melayu, and Manglish reviews, escalates 100% of food-safety hazards immediately, and ranks store fixes by 30-day repeat-visit RM at risk. | **96.0%** accuracy · **95.9%** macro-F1 · **100.0%** P0 safety recall · **103.8 µs/review** |

---

## Agentic AI Architecture

Float v2 replaces v1's single-pass `if/for` loop with a **5-stage tool-orchestrating multi-agent architecture** featuring an independent **CriticVerifier** and **Online Drift Guardian**:

```mermaid
flowchart LR
  U[Order Context] --> IG[Stage 1: IntakeGuard<br/>Schema + Malaysia PDPA Zero-PII]
  IG -- Invalid / Opt-Out / Complete --> H[Hold / Silence]
  IG -- Valid --> CU[Stage 2: CausalUplift<br/>15-Feature Joint Model + Drivers]
  CU --> DG[Stage 2b: DriftGuardian<br/>Two-Sample Z-Test Shrinkage]
  DG --> OT[Stage 3: OpsTools<br/>Inventory + Station Load + Melt + Net Margin]
  OT --> CV{Stage 4: CriticVerifier<br/>6-Point Safety & Policy Audit}
  CV -- Veto / Constraint Failed --> RP{Bounded Replan<br/>Next Candidate?}
  RP -- Yes --> OT
  RP -- No --> H
  CV -- Verified --> PR[Stage 5: Propose One Full-Price Offer<br/>Bilingual EN/BM + Human Approval]
  PR --> LOG[Local Anonymized Activity Log]
```

### 1. Mathematical Foundation: Joint Treatment-Interaction Causal Uplift & LCB Policy

Instead of v1's unpooled T-learner (which doubles treatment-effect variance and misses feature interactions), Float v2 fits a **30-parameter joint causal logistic model** per add-on item (`scripts/train.js`) using **4-fold cross-validated hierarchical L2 regularization** across 15 sparse binary features (`10` base basket/channel/daypart features + `5` domain interactions: `afternoon × group`, `dine-in × side`, `dine-in × afternoon`, `delivery × group`, `chicken × delivery`):

```math
\mathrm{logit}\,P(Y = 1 \mid x, T) = \alpha^\top x + T \cdot \tau^\top x
```

**Exact Multivariate Delta-Method Uncertainty**: Inverting the full 30×30 penalized Fisher Information matrix yields exact joint covariance blocks $(\Sigma_{\alpha\alpha}, \Sigma_{\alpha\tau}, \Sigma_{\tau\tau})$. With $p_0 = \sigma(\hat\alpha^\top x)$, $p_1 = \sigma((\hat\alpha + \hat\tau)^\top x)$, $g_1 = p_1(1-p_1)$, and $g_0 = g_1 - p_0(1-p_0)$:

```math
\mathrm{Var}(\hat\Delta) = g_0^2 (x^\top \Sigma_{\alpha\alpha} x) + 2 g_0 g_1 (x^\top \Sigma_{\alpha\tau} x) + g_1^2 (x^\top \Sigma_{\tau\tau} x)
```

**Zero-Allocation Sparse Inference**: Because binary feature vector $x$ has only 2–6 active entries per order, `activeFeatures()` writes active indices into a pre-allocated `Int32Array` and evaluates quadratic forms directly over flat `Float64Array` covariance blocks — cutting inference latency by **5.32×** over v1's nested `.reduce()` closures.

**Risk-Adjusted Lower Confidence Bound (LCB) Utility**: Candidates pass when net unit contribution $`m_i^{\text{net}} \gt 0`$, expected extra margin $`\hat G_i = \hat\Delta_i m_i^{\text{net}} \ge \text{RM } 0.04`$, calibrated positive-lift confidence $`\Phi(\hat\Delta_i / \text{SE}_i) \ge 90\%`$, and $`\text{LCB}_{1.28} = (\hat\Delta_i - 1.28\,\text{SE}_i) m_i^{\text{net}} \ge 0`$, ranked by $`U_i = \hat G_i - 0.15\,\text{SE}_i m_i^{\text{net}}`$. A **Strict Gate (v1 parity)** mode (`RM 0.15 / 97.5%`) is also available live in the Order Lab for direct comparison.

### 2. Online Concept Drift Guardian (`src/drift.js`)

Monitors anonymized post-decision treatment vs control purchase rates per category (`Drinks`, `Sides`, `Desserts`) using **arm-decoupled exponential forgetting** (`decay = 0.9965`) and a **standardized two-sample shortfall Z-test** (`alertZ = 2.65`, hysteresis enabled). Under stationary conditions it retains **100.00%** of value with **0.0% false alarms**; under a sudden **Zero-Drink-Lift Shock**, it detects beverage collapse automatically and shrinks drink lift multipliers toward observed reality, pivoting safely to Sides and Desserts.

### 3. Operational Tool Registry & Independent `CriticVerifier`

- **`IntakeGuard`**: Validates input types, bounds, enums, and **programmatically blocks Malaysia PDPA personal identifier fields** (`name`, `phone`, `email`, `nric`, `mykad`, `card`, `address`).
- **`InventoryTool`**: Synchronous read-only SKU check — **fails closed** on missing, non-boolean, or thrown errors.
- **`KitchenTelemetryTool`**: Tracks station-level congestion (`Grill`, `Fryer`, `RB Tap & Float Bar`, `Soft-Serve & Waffle`), enforces the 30s rush prep SLA, and enforces **Delivery Melt Guard** (blocking `Vanilla Cone` & `Ice Cream Waffle` on Delivery).
- **`MarginGuardrailTool`**: Adjusts unit contribution for configurable Delivery aggregator commissions (`0%–35%`), preventing margin-negative suggestions.
- **`CriticVerifier`**: Runs 6 independent post-ranking checks (price ceiling, positive net margin, opt-out compliance, drift safety, zero PII, verified EN/BM copy) and triggers bounded replanning on any veto.

### 4. Local Tool-Orchestrating Growth Copilot (`src/copilot.js`)

A fast, 100% offline command agent inside the header bar that parses natural-language business and operational questions, routes them to the exact local tools (`decide`, `recommendHero`, `analyzeReview`, `summarizeBatch`, `project`, `pilot`, `results.json`), prints the tool execution trace, and provides a 1-click button to load the scenario directly into the relevant workspace view.

---

## Product Tour & Screenshots

### 1. Multi-Agent Order Lab, Drift Replanning & Bilingual Checkout (Opportunity 1)

| Online Drift Replanning & 5-Stage Agent Trace | Bilingual Bahasa Melayu Full-Price Checkout |
| --- | --- |
| ![Drift Guardian detecting beverage lift collapse and replanning from RB Float to Vanilla Cone with 5-stage execution trace](docs/screenshots/replanning.png) | ![Bilingual Bahasa Melayu full-price offer preview with contextual tagline, transparent RM 31.70 total, and explicit decline option](docs/screenshots/checkout.png) |

1. **Order Lab** opens with `1× Mozza Burger` + `1× Curly Fries` (Dine-in Lunch, RM 23.80). Float v2 proposes **RB Float (+RM 7.90)** with **+11.4 pp uplift (95% CI 8.7–14.1 pp)**, **RM 0.54 extra margin**, **>99.9% confidence**, **Top Causal Drivers** (`+ Dine-in frosty mug`, `+ Savoury side already in basket`), and **Critic Verified (6/6 checks)**.
2. Click **Simulate Drift** (or load **Scenarios → Drink-lift drift shock**): the `DriftGuardian` fires a CUSUM alert on `Drinks`, shrinks beverage lift to 4%, and seamlessly replans to **Vanilla Cone (+RM 3.50)** while logging every stage (`PLAN → PREDICT → MONITOR → VERIFY → PROPOSE`).
3. Try **Scenarios → Station congestion** (blocks `RB Tap & Float Bar`), **Delivery melt guard** (blocks soft-serve on Delivery), or **Tight budget** (agent holds silently).
4. Click **Preview offer** to inspect transparent full-price **English / Bahasa Melayu** guest messaging and log outcomes to **Activity**.

### 2. Growth Studio: Acquisition Bandit (Opp 2) & Bilingual VoC Triage (Opp 3)

| Opportunity 2 · Contextual LinUCB Hero-Slot Bandit | Opportunity 3 · Bilingual EN/BM/Manglish VoC Triage |
| --- | --- |
| ![Growth Studio Opportunity 2 Contextual LinUCB hero-slot bandit selecting Afternoon Waffle Treat with 5,000-session regret convergence chart](docs/screenshots/growth-studio-bandit.png) | ![Growth Studio Opportunity 3 Bilingual VoC analyzer triggering P0 Food Safety escalation with EN/BM store playbook and multi-outlet Pareto chart](docs/screenshots/growth-studio-voc.png) |

- **Opp 2 · Acquisition Bandit**: Switch Daypart (`Lunch / Afternoon / Dinner`), Malaysian Weather (`Hot & Sunny / Rainy`), Outlet Format (`Shopping Mall / Drive-Thru / Highway R&R`), and sold-out SKU checkboxes to watch Contextual LinUCB adapt the full-price hero pairing in **6.8 µs** alongside its 5,000-session regret convergence curve (**+17.3% margin/visitor vs Static**, **−70.2% regret**).
- **Opp 3 · Bilingual VoC Triage**: Paste any English, Bahasa Melayu, or code-switched Manglish review (or click a preset/outlet feed review) for instant classification, sentiment, **100% P0 Food Safety escalation**, estimated 30-day repeat-visit risk (RM), bilingual EN/BM store action playbooks, and a multi-outlet root-cause Pareto chart.

### 3. Local Tool-Using Growth Copilot & Commercial Impact Simulator

| Local Tool-Orchestrating Growth Copilot | Commercial ROI, Channel Stress & 3-Arm Pilot Power |
| --- | --- |
| ![Growth Copilot modal answering a multi-constraint order query locally with tool execution trace and 1-click Load in Order Lab button](docs/screenshots/copilot.png) | ![Business Impact simulator showing RM 756,000 added sales, RM 321,600 net benefit, 243.6% ROI, cumulative cash curve, and dual-comparator 3-arm pilot power](docs/screenshots/impact.png) |

### 4. Head-to-Head Benchmarks (v2 vs v1), Activity & Mobile Layout

| Head-to-Head v2 vs v1 Benchmarks & Visual Diagnostics | Activity Log, Drift Telemetry & Mobile Layout |
| --- | --- |
| ![Benchmarks dashboard comparing Float v2 vs Float v1 with ablation table, Qini uplift curve, calibration reliability diagram, concept drift recovery curve, and 8-task scorecard](docs/screenshots/benchmarks.png) | ![Activity log showing local checkout history, JSON/CSV audit export, and live Online Drift Guardian status cards](docs/screenshots/activity.png) |

[Inspect the 390px mobile responsive layout](docs/screenshots/mobile.png) *(Verified zero horizontal overflow across all 5 views × 8 breakpoints from 320px to 1440px.)*

---

## Verified Benchmarks Summary

All results are reproducible via `npm run benchmark` and stored in [`src/results.json`](src/results.json). Full formulas, seeds, and denominators live in [`bench/README.md`](bench/README.md).

### Head-to-Head Policy & Ablation Scorecard (10,000 Held-Out Orders)

| Policy / Model | Gain / Order | Regret | vs Static | Oracle % | Optimal Match | Lift MAE | Sign ECE | Norm. Qini | Same-VM Ops/s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Static priority | RM 0.2283 | RM 0.0842 | 0.0% | 73.0% | — | — | — | — | — |
| Float v1 (96k T-Learner) | RM 0.2916 | RM 0.0209 | +27.8% | 93.3% | 72.17% | 1.83 pp | 5.65 pp | 94.87% | 32,393 |
| **Float v2 Equal-Data (96k)** | **RM 0.3049** | **RM 0.0075** | **+33.6%** | **97.6%** | **84.56%** | **1.70 pp** | **3.92 pp** | **97.63%** | **172,397** |
| **Float v2 Strict (v1 Gates)** | **RM 0.2976** | **RM 0.0149** | **+30.4%** | **95.2%** | **76.62%** | **0.97 pp** | **1.46 pp** | **98.54%** | **172,397** |
| **Float v2 Full (240k LCB)** | **RM 0.3104** | **RM 0.0021** | **+36.0%** | **99.3%** | **90.55%** | **0.97 pp** | **1.46 pp** | **98.54%** | **172,397** |
| Perfect Oracle | RM 0.3125 | RM 0.0000 | +36.9% | 100.0% | 100.00% | 0.00 pp | 0.00 pp | 100.0% | — |

### Intelligence, Safety, Drift & Multi-Opportunity Benchmarks

- **Safety & Constraint Compliance**: `100.0%` across 8,042 issued prompts · **Forced Abstention**: `100.0%` across 1,537 blocked orders · **Single-Hop Stockout Replanning**: `100.0%` · **Positive-Lift Precision**: `100.0%`.
- **Cascading Multi-Hop Failure Recovery**: `100.0%` across 2,000 probes (simultaneous stockout + station congestion + fail-closed POS tool crash).
- **Delivery Melt Guard / Commission Margin Guard / PDPA PII Rejection**: `100.0% / 100.0% / 100.0%`.
- **Zero-Drink-Lift Concept Drift Shock**: Adaptive v2 achieves **RM 0.1949/order (+22.8% over Frozen v1's RM 0.1587)** while retaining **100.00%** on stationary no-drift traffic (0.0% false alarms).
- **Opportunity 2 Hero Bandit (5,000 sessions)**: **+17.3%** margin/visitor vs Static (**RM 3.128 vs RM 2.666**), **−70.2%** cumulative regret, **76.3%** post-exploration optimal match, **6.8 µs/decision**.
- **Opportunity 3 Bilingual VoC (300 held-out EN/BM/Manglish reviews)**: **96.0%** accuracy, **95.9%** macro-F1, **100.0%** P0 food-safety escalation recall, **103.8 µs/review**.

---

## Commercial Case & 16-Week Execution Plan

The funded core case models **Opportunity 1 only** across 20 rollout stores (RM 60,000 capped one-time setup + pilot, RM 6,000/mo ongoing support = **RM 132,000 Year-1 total spend**; **0** remote LLM/API fees). **Never multiply synthetic benchmark percentages by A&W's real revenue.**

| Scenario (20 Stores · 12 Months) | Eligible / Store-Day | Lift | Delivery / Subst. Drag | Year-1 Net Benefit | ROI | Payback |
| --- | ---: | ---: | --- | ---: | ---: | ---: |
| High traffic (dine-in/kiosk) | 350 | 5.0 pp | 0% / 0% | **+RM 321,600** | **+243.6%** | 1.9 mo |
| Delivery mix (30% @ 22% fee) | 250 | 5.0 pp | 30% / 10% | **+RM 127,200** | **+96.4%** | 3.9 mo |
| Lower volume (conservative) | 150 | 5.0 pp | 0% / 0% | **+RM 62,400** | **+47.3%** | 5.9 mo |
| Weak lift downside | 350 | 1.0 pp | 0% / 0% | −RM 41,280 | −31.3% | None |

**Execution Roadmap** ([full 16-week protocol](docs/PROPOSAL.md#5-execution-plan)):
1. **Weeks 1–2 (RM 6,000 Gate)**: Audit 4 weeks of outlet POS volume, margins, and service times; interview 30 consenting guests. Stop if channel volume cannot support a powered pilot.
2. **Weeks 3–4 (Shadow Mode)**: Verify live stock/station feeds, PDPA zero-PII event logging, A/A POS reconciliation, and instant kill-switch.
3. **Weeks 5–7 (Exploration & Refit)**: Collect real randomized prompt vs silence outcomes, replace synthetic weights completely, validate calibration/Qini on held-out dates, and freeze policy.
4. **Weeks 8–15 (12-Store, 56-Day 3-Arm RCT)**: Compare **Current Checkout**, **Static Priority**, and **Float v2** on realized whole-order contribution per assigned session. Enforce strict guardrails (completion drop <0.5 pp, p95 checkout time +<5s, complaints <1/1,000).
5. **Week 16 (Scale Gate)**: Roll out to 20 stores only if Float v2 clears both cost hurdles with 95% confidence; launch Phase 2 validation for Opportunity 2 & Opportunity 3 separately.

---

## Quick Start (Zero Install)

Float v2 has **zero runtime npm dependencies**. All you need is **Node.js 22.12+** (no `npm install`, no API keys, no database, no GPU):

```bash
git clone --branch feature/float-v2-agentic-growth --single-branch https://github.com/LeowBrandon/AI-Powered-Sales-and-Customer-Growth.git
cd AI-Powered-Sales-and-Customer-Growth
npm run dev
```

Open `http://127.0.0.1:5173/` in your browser — cold start takes **<20 ms**.

### CLI Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start zero-dependency local dev server at `http://127.0.0.1:5173/`. |
| `npm run build` | Bundle static production site in `dist/` **and** self-contained **`dist/Float-v2.html`** (983 KB offline presentation bundle with embedded assets, models & MIT license). |
| `npm run preview` | Serve the production `dist/` bundle at `http://127.0.0.1:4173/`. |
| `npm test` | Run all **17** unit, property (2,000-order spec check), PDPA, drift, bandit, VoC, finance, and copilot test suites (`node --test`). |
| `npm run train` | Deterministically re-fit both the full 240k v2 causal model (`src/model.json`) and 96k equal-data ablation (`bench/v2-equal-model.json`). |
| `npm run benchmark` | Run the full v2 vs v1 head-to-head benchmark suite and regenerate `src/results.json`. |
| `npm run test:ui` | Run the Python Playwright Chromium E2E test suite across all 5 views, 40 responsive viewport checks (`320–1440px`), and `dist/Float-v2.html`. |
| `npm run screenshots` | Capture all 10 high-resolution screenshots into `docs/screenshots/`. |

### Programmatic Node.js Usage (Headless Agent API)

```bash
node --input-type=module <<'JS'
import { decide } from './src/agent.js'
import { DriftGuardian } from './src/drift.js'
import { defaultContext } from './src/catalog.js'
import { recommendHero } from './src/bandit.js'
import { analyzeReview } from './src/voc.js'

// 1. Opportunity 1 — Basket pairing + stockout replanning + Drift Guardian
const guardian = new DriftGuardian()
guardian.simulateCategoryShock('Drinks', 0.04)
const res = decide(defaultContext, { drift: guardian })
console.log('Basket pick:', res.pick?.id, 'Critic passed:', res.criticAudit.passed)

// 2. Opportunity 2 — Hero-slot contextual bandit
console.log('Hero slot:', recommendHero({ period: 'Afternoon', weather: 'Hot & Sunny', outletType: 'Shopping Mall' }).pick.name)

// 3. Opportunity 3 — Bilingual EN/BM/Manglish review triage
console.log('VoC triage:', analyzeReview('Waffle sedap tapi tunggu 25 minit masa lunch, app cakap 10 minit je.').category)
JS
```

---

## Engineering Map & Limitations

| Path | Responsibility |
| --- | --- |
| [`src/agent.js`](src/agent.js) · [`src/features.js`](src/features.js) · [`src/catalog.js`](src/catalog.js) | 5-stage multi-agent orchestrator, compiled `Float64Array` causal scorer, PDPA guard, station/melt tools, `CriticVerifier`, causal drivers & EN/BM copy. |
| [`src/drift.js`](src/drift.js) | Online Drift Guardian (arm-decoupled two-sample Z-test + Empirical-Bayes category shrinkage). |
| [`src/bandit.js`](src/bandit.js) · [`src/voc.js`](src/voc.js) · [`src/copilot.js`](src/copilot.js) | Opportunity 2 Contextual LinUCB Hero Bandit, Opportunity 3 Bilingual EN/BM/Manglish VoC Triage Agent, and Local Tool-Orchestrating Growth Copilot. |
| [`src/finance.js`](src/finance.js) · [`src/sim.js`](src/sim.js) | Commercial ROI, delivery commission/substitution stress, dual-comparator 3-arm pilot power, and synthetic order generator. |
| [`src/main.js`](src/main.js) · [`src/views/`](src/views/) · [`src/ui.js`](src/ui.js) · [`src/styles.css`](src/styles.css) | Zero-dependency responsive web app, bespoke SVG icons & charts (Qini, Reliability, Drift, Cash, Bandit), and accessible dialogs. |
| [`scripts/train.js`](scripts/train.js) · [`scripts/build.js`](scripts/build.js) · [`scripts/serve.js`](scripts/serve.js) | Reproducible trainer, zero-dependency module-scoped bundler + offline HTML packager, and instant local HTTP server. |
| [`bench/`](bench/) · [`tests/`](tests/) · [`e2e/app.py`](e2e/app.py) | Frozen v1 baseline (`bench/v1-baseline/`), head-to-head benchmark harness, 17 Node unit/property tests, and Chromium E2E suite. |

**Limitations**: Synthetic simulations validate agent architecture, calibration math, and constraint safety under stated assumptions — they cannot prove real-world Malaysian store sales lift, customer acquisition, or cross-item substitution. A live pilot requires audited POS margins, fresh stock/station feeds at acceptance, Malaysia PDPA legal review, and complete replacement of synthetic parameters with randomized store exploration data.

---

## GitHub About Sidebar & Topics

Documented in [`docs/ABOUT.md`](docs/ABOUT.md) and synchronized to the GitHub repository sidebar:

- **Description**: `Float v2 — Agentic AI sales & customer growth platform for A&W Malaysia. Multi-agent causal uplift pairing (−90% regret, 5.3× faster vs v1), CUSUM drift defense, contextual acquisition bandit, bilingual EN/BM review triage, local copilot & ROI pilot simulator.`
- **Topics**: `agentic-ai` · `ai-agent` · `causal-inference` · `uplift-modeling` · `contextual-bandits` · `concept-drift` · `nlp` · `bilingual-nlp` · `recommendation-system` · `machine-learning` · `food-and-beverage` · `malaysia` · `sales-analytics` · `customer-experience` · `zero-dependencies` · `javascript`

---

## License

Released under the **[MIT License](LICENSE)** (`Copyright (c) 2026 LeowBrandon and Float contributors`).

A&W and menu product names belong to their respective trademark owners; no affiliation or endorsement is implied. Illustrative food visuals in `public/assets/` are AI-generated illustrations. The standalone `dist/Float-v2.html` bundle embeds full license notices.
