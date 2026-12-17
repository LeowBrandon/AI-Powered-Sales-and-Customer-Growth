# Float v2 | Agentic Sales & Customer Growth Concept for A&W Malaysia

**Investment & Technical Concept Proposal for A&W Malaysia's Growth Team** · Independent concept · Version 2.0 · December 2026

> **Management Decision Gate** · Release **RM 6,000 for a 2-week discovery & POS data audit** from a capped **RM 60,000 implementation and pilot budget**. Validate whether Float v2's full-price agentic checkout pairing agent increases *realized whole-order contribution* (net of substitutions, delivery commissions, kitchen queues, and abandonment) before funding a 20-store rollout. Fund full rollout **only** if Float v2 beats **both** current checkout and a fixed popularity rule in a 3-arm randomized controlled pilot.

Float v2 upgrades the original v1 checkout experiment into a unified, zero-dependency **Agentic AI Growth Platform** covering all three commercial levers of the A&W Malaysia growth brief — **completing the basket (Opportunity 1)**, **winning the first order (Opportunity 2)**, and **earning a return visit (Opportunity 3)** — while keeping the initial funded business case strictly disciplined to Opportunity 1 alone.

[Detailed README & Product Tour](../README.md) · [Evaluation & v2 vs v1 Benchmarks](../bench/README.md) · [Commercial Case](#4-commercial-assessment) · [16-Week Execution Plan](#5-execution-plan) · [Sources & Evidence](#6-evidence--sources)

---

## 1. Business Assessment

### A&W Malaysia's heritage, footprint, and commercial pressure

A&W entered Malaysia in 1963 and holds rare multi-generational heritage anchored by distinctive signature items — **RB Floats in frosty mugs, Beef/Chicken Coneys, Golden Aroma Chicken, Curly Fries, and Ice Cream Waffles** [1]. Unlike undifferentiated burger chains, A&W possesses proprietary menu icons that do not require deep discounting to excite guests when surfaced at the right occasion.

However, public disclosures from parent **Malayan United Industries Berhad (MUI)** show acute margin and footprint pressure:

- **Store footprint contraction**: MUI reported **89 outlets in June 2025**, moving to **80 outlets in June 2026** (including four in Sabah), reflecting **13 outlet exits and 4 openings** in FY26 [1, 2].
- **Revenue & channel-economics squeeze**: Fast-food segment external revenue declined ~21% from **RM 194.826m (FY25) to RM 154.012m (FY26)** [2]. Management specifically notes a **RM 14.9m decline in food-aggregator sales** after removing stackable discounts to restore channel unit economics [2].
- **Strategic takeaway**: Because A&W deliberately stepped away from margin-eroding stackable discounts on aggregators, sustainable growth must come from **full-price basket completion, higher organic menu conversion, and operational consistency** rather than subsidizing orders with vouchers or higher ad spend. *(Scope note: MUI's overlapping disclosures provide business context; they do not establish same-store trends or guarantee that AI recommendations alone reverse top-line contraction.)*

### Competitive & Global F&B AI Benchmark

| Competitor / F&B Leader | How They Use Digital & AI | Strategic Implication for A&W Malaysia |
| --- | --- | --- |
| **McDonald's Malaysia** [4] | Links QR loyalty rewards seamlessly across dine-in kiosks, drive-thru, and delivery inside the McD App. | High switching cost for rewards-driven diners. A&W must deliver immediate value to **guest checkouts without requiring app registration or loyalty points**. |
| **ZUS Coffee** [5] | Combines mobile pre-ordering, subscription perks, and app-native upsell flows to dominate afternoon beverage occasions. | Competes directly for Malaysia's hot afternoon drink & treat break — where A&W's **RB Float** and **Ice Cream Waffle** have strong, under-merchandised appeal. |
| **Grab Malaysia (GrabX 2026)** [6] | Launched **Grab More** across Malaysia, where AI coordinates multi-merchant delivery baskets in one checkout. | A guest ordering A&W mains on Grab can add a drink from a rival beverage brand unless A&W makes its own signature drink/side effortless to pair — and any delivery pilot must factor in aggregator commissions and melt-risk packaging. |
| **Starbucks (Deep Brew)** [7] | Uses contextual reinforcement learning factoring real-time store inventory, time of day, and weather to rank digital menu prompts. | Proves that **contextual occasion + live stock** drive relevance without invasive personal tracking. |
| **Yum! Brands × NVIDIA** [8] | Piloting voice-AI drive-thru ordering and kitchen operational intelligence at selected Taco Bell and Pizza Hut sites. | Demonstrates operational AI upside, but heavy hardware (voice kiosks, vision cameras) is capital-intensive. A&W should start with **lightweight, zero-hardware software agents** integrated into existing ordering screens. |

### Customer Friction Hypotheses to Validate in Discovery

Public reviews on A&W Malaysia's App Store listing highlight friction such as **confusing pickup collection timing** [3]. Single reviews generate testable hypotheses rather than statistical proof. During the RM 6,000 Discovery Phase, A&W should run structured contextual observations with 30 consenting adult guests across three outlet formats (Shopping Mall, Drive-Thru, Highway R&R), capturing friction themes without storing personal identifiers:

| Malaysian Dining Occasion | Core Friction / Untapped Opportunity | AI-Enabled Full-Price Response |
| --- | --- | --- |
| **Weekday Lunch Rush** | Extra prompts slow queues or offer slow-prep items (waffles, onion rings) during fryer/grill bottlenecks. | Recommend fast (<30s), high-margin items (`RB Float`, `A&W RB`, `Vanilla Cone`) only when the target kitchen station is uncongested; stay silent otherwise. |
| **Hot Afternoon Shared Break** | Guests overlook A&W's iconic `Ice Cream Waffle` and `RB Float` sharing pairings on standard text menus. | Model the **afternoon × group** interaction explicitly to surface full-price dessert/mug pairings when dining in; suppress meltable items on Delivery via **Delivery Melt Guard**. |
| **Rediscovery / First Digital Visit** | Static hero banners fail to adapt to Malaysian weather (afternoon heat vs rainy evenings) or outlet format (Drive-Thru vs Mall). | Use a lightweight **Contextual LinUCB Bandit** to rotate full-price signature hero pairings by daypart, weather, outlet format, and live SKU stock. |
| **Post-Visit Service Failure** | Bilingual English, Bahasa Melayu, and Manglish feedback arrives across app/delivery channels without systematic root-cause triage or P0 food-safety routing. | Deploy a local **Bilingual VoC Triage Agent** that isolates food-safety hazards immediately (100% recall) and ranks store fixes by 30-day repeat-visit revenue at risk. |

---

## 2. Three AI Growth Opportunities

Ranked by speed to causal revenue proof, operational risk, and independence from personal customer data:

| Priority | Opportunity & Agent Built in Float v2 | Commercial Mechanism (No Discounts / No Extra Media) | Primary Evaluation Metric |
| --- | --- | --- | --- |
| **1. Complete the Current Basket** *(Funded Core Pilot)* | **Float v2 Multi-Agent Basket Orchestrator** (`src/agent.js`, `src/drift.js`) — 15-feature joint causal uplift model + LCB risk-adjusted utility + live stock, station load, delivery melt guard, CUSUM drift guardian, and independent `CriticVerifier`. | Predicts *causal uplift* $P(\text{buy}\mid\text{prompt}) - P(\text{buy}\mid\text{silence})$ so A&W avoids interrupting guests who would already buy, while surfacing the single highest net-margin full-price add-on. | Realized whole-order contribution (RM) per assigned eligible session (including abandonment & substitution). |
| **2. Win the First Order** *(Phase 2 — Working Prototype Built)* | **Hero-Slot Acquisition Contextual Bandit** (`src/bandit.js`) — Contextual LinUCB with Sherman-Morrison online updates over 4 full-price signature pairings across Daypart × Weather × Outlet Format × Stock. | Dynamically optimizes the existing kiosk/app hero banner without buying media or cutting prices, matching afternoon heat to `Afternoon Waffle Treat` and rainy dinners to `Golden Aroma Pair`. | Completed orders & net contribution per menu visitor vs static hero (holding creative & media spend fixed). |
| **3. Earn a Return Visit** *(Phase 2 — Working Prototype Built)* | **Bilingual EN/BM/Manglish VoC & Retention Triage Agent** (`src/voc.js`) — Local Multinomial Naive Bayes + negation-aware bigrams + deterministic zero-miss P0 Food Safety guardrail + EN/BM store playbooks. | Prevents churn from avoidable failures (app pickup ETA mismatch, soggy fries, melted delivery floats) by routing store-level fixes ranked by estimated 30-day repeat-visit RM at risk. | Matched-store drop in repeat complaints, hygiene response SLA, and consented 30-day repeat purchase rate. |

---

## 3. AI Solution Demonstration (Float v2 vs Float v1)

Float v2 is a **zero-dependency, 100% local Agentic AI platform** (`0` paid API calls, `0 MB` `node_modules` required, runs in any modern browser or Node 22+ and compiles to a standalone offline `dist/Float-v2.html`).

### How Float v2 Advances Beyond GitHub MVP v1

1. **5-Stage Multi-Agent Orchestration with Independent Critic**: Replaces v1's single-pass `if/for` loop with a structured **`IntakeGuard` (schema + Malaysia PDPA zero-PII enforcement) → `CausalUplift` (15-feature joint causal model + feature attribution) → `DriftGuardian` (online CUSUM/Z-test shrinkage) → `OpsTools` (fail-closed inventory + kitchen station congestion + Delivery Melt Guard + aggregator commission net-margin) → `CriticVerifier` (6-point independent safety audit + bounded replanning loop)**.
2. **Joint Treatment-Interaction Causal Model + Risk-Adjusted LCB Utility**: Replaces v1's unpooled 10-feature T-learner and rigid `RM 0.15 / 97.5%` cutoff with a 30-parameter pooled treatment-interaction logistic model (`4`-fold CV hierarchical L2 shrinkage), exact 30×30 Fisher covariance via multivariate Delta method, and Risk-Adjusted Lower Confidence Bound utility.
   - **Verified Head-to-Head on Exact v1 10,000-Order Testbed**:
     - Incremental margin/order rises from **RM 0.2916 (v1)** to **RM 0.3104 (v2)** — **99.3% of Perfect Oracle (RM 0.3125)** and **+36.0% vs Static Priority** (v1 was +27.8%).
     - Policy regret slashed **−90.0%** (**RM 0.0021 vs RM 0.0209**); even on the **exact same 96,000 training rows**, v2 cuts regret by **−64.1%** (RM 0.0075).
     - Optimal action match jumps **+18.4 pp** (**90.55% vs 72.17%**); Lift MAE drops **−47.0%** (**0.97 pp vs 1.83 pp**); Lift Sign calibration error (Sign ECE) drops **−74.2%** (**1.46 pp vs 5.65 pp**); Normalized Qini climbs from **94.87% to 98.54%**.
3. **Online Concept Drift Defense**: Under a sudden **Zero-Drink-Lift Shock** across 10,000 orders without retraining, Float v2's `DriftGuardian` detects beverage collapse automatically from anonymized outcomes and achieves **RM 0.1949/order (+22.8% over Frozen v1's RM 0.1587)** while preserving **100.00% stationary retention (0.0% false alarms)** when no drift occurs.
4. **3.7×–5.3× Faster Same-VM Execution**: Compiled `Float64Array` covariance blocks and zero-allocation sparse binary index loops run at **172,397 decisions/sec (`p50 = 4.5 µs, p95 = 9.6 µs`)** in fast mode and **120,576 decisions/sec (`p50 = 7.3 µs`)** with full 5-stage traces, causal drivers, and bilingual copy — vs v1's **32,393 decisions/sec (`p50 = 27.9 µs`)** on identical hardware.
5. **Working Opportunity 2, Opportunity 3 & Local Growth Copilot**: Adds the Contextual LinUCB Hero Bandit (**+17.3%** margin/visitor vs static, **−70.2%** cumulative regret, **6.8 µs/decision**), the Bilingual EN/BM/Manglish VoC Triage Agent (**96.0%** accuracy, **95.9%** macro-F1, **100.0%** P0 food-safety recall, **103.8 µs/review**), and a local natural-language **Tool-Orchestrating Growth Copilot**.

---

## 4. Commercial Assessment

All financial inputs below are **illustrative planning assumptions in MYR** for **Opportunity 1 alone** (zero credit granted to Opportunity 2 acquisition, Opportunity 3 retention, or free PR). Replace all inputs with audited A&W POS figures during Weeks 1–2.

### Budget & Resource Plan (Capped Year-1 Investment = RM 132,000)

| Work Package | Resource Basis | Budget (RM) |
| --- | --- | ---: |
| **Gate 0 — Discovery, POS volume & unit-margin audit** | 10 person-days × RM 600 | **RM 6,000** |
| POS / Kiosk sandbox, stock & station API, feature flag & logging | 25 person-days × RM 600 | RM 15,000 |
| Causal uplift fitting, 3-arm trial design, drift monitor & readout | 18 person-days × RM 600 | RM 10,800 |
| Bilingual EN/BM UX, PDPA privacy review & security QA | 12 person-days × RM 600 | RM 7,200 |
| Store crew briefing & pilot cover (20 outlets) | 20 outlets × RM 500 | RM 10,000 |
| Pilot hosting, POS vendor sandbox fees & contingency | Capped allowance | RM 11,000 |
| **Total One-Time Investment (incl. Pilot)** | | **RM 60,000** |
| Ongoing analytics, drift monitoring & technical support | 8 person-days × RM 600/mo | RM 4,800/mo |
| Lightweight edge/server hosting & logging (0 LLM/API fees!) | Monthly allowance | RM 1,200/mo |
| **Total Year-1 Spend (One-Time + 12 Operating Months)** | | **RM 132,000** |

*Wage benchmark*: DOSM reports a 2025 mean monthly salary of **RM 6,747** (~RM 337/working day) for Malaysian citizen professionals [9]. **RM 600/day** applies a ~1.78× loaded rate covering specialist overhead and short-term contracting. Because Float v2 runs locally in ~5–7 µs with zero external LLM/inference API calls, marginal inference cost per prompt is effectively **RM 0.00**.

### Traffic Reality Check & Sensitivity Matrix (20 Rollout Stores, 12 Months)

MUI's FY26 fast-food external revenue (RM 154.012m) across 80 year-end outlets averages ~RM 5,274/outlet-day (~293 total tickets/day at an illustrative RM 18 ticket before channel/eligibility filters) [2]. Therefore **350 eligible sessions/outlet-day** represents an ambitious top-tier store cohort; **150–250 sessions/outlet-day** is the conservative planning anchor until POS discovery completes.

| Scenario | Eligible / Store-Day | Attach Lift | Delivery Mix / Subst. Drag | Effective Margin | Annual Added Sales | Year-1 Net Benefit | Year-1 ROI | Payback |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| **High traffic (dine-in/kiosk)** | 350 | +5.0 pp | 0% / 0% | RM 3.60 | RM 756,000 | **+RM 321,600** | **+243.6%** | **1.9 mo** |
| **Realistic Delivery mix (30% @ 22% fee)** | 250 | +5.0 pp | 30% / 10% | RM 2.88 | RM 540,000 | **+RM 127,200** | **+96.4%** | **3.9 mo** |
| **Conservative lower volume** | 150 | +5.0 pp | 0% / 0% | RM 3.60 | RM 324,000 | **+RM 62,400** | **+47.3%** | **5.9 mo** |
| **Moderate lift, lower margin** | 350 | +3.0 pp | 0% / 0% | RM 2.40 | RM 453,600 | **+RM 49,440** | **+37.5%** | **6.6 mo** |
| **Weak lift downside** | 350 | +1.0 pp | 0% / 0% | RM 3.60 | RM 151,200 | **−RM 41,280** | **−31.3%** | None |
| **Low volume + weak lift downside** | 150 | +2.0 pp | 0% / 0% | RM 2.40 | RM 129,600 | **−RM 80,160** | **−60.7%** | None |

- **Break-even lift**: **1.46 pp** at 350 sessions/day, **3.40 pp** at 150 sessions/day (before substitution/abandonment drag).
- **Isolated Phase 2 Upside (excluded from above ROI)**: If validated in separate Phase 2 trials across 20 stores, Opportunity 2 (+1.2 pp hero conversion on 220 visitors/store-day) and Opportunity 3 (preventing 25% churn across 320 monthly complaints) offer an illustrative **~RM 209k/year** additional contribution — funded only after Opportunity 1 clears its pilot gates.

---

## 5. Execution Plan

### 16-Week Staged Pilot & Rollout Roadmap

| Phase | Owner | Deliverable & Go / No-Go Gate |
| --- | --- | --- |
| **Weeks 1–2 · Discovery (RM 6,000 cap)** | Finance + Operations | Audit 4 weeks of outlet-by-daypart POS traffic, attachment rates, item contribution margins, and kitchen queue times. Conduct 30 anonymized guest interviews. **Stop at RM 6,000** if channel volume or margin data cannot support a powered trial. |
| **Weeks 3–4 · Shadow Integration** | Engineering + Store Ops | Connect read-only SKU stock and station load flags; verify Malaysia PDPA zero-PII logging [10]; run an A/A logging reconciliation test against POS receipts and test the instant operations kill-switch. |
| **Weeks 5–7 · Safe Exploration & Refitting** | Data Science + Product | Replace synthetic weights completely by collecting randomized exploration prompts vs silence on approved full-price items. Refit Float v2's 15-feature joint causal model with 4-fold CV, validate calibration & Qini on held-out dates/outlets, and freeze weights + policy thresholds. |
| **Weeks 8–15 · 12-Store, 56-Day 3-Arm RCT** | Product + Analytics + Ops | Randomize eligible sessions **1:1:1** within outlet × daypart × day across **(A) Current Checkout**, **(B) Static Popularity Priority**, and **(C) Float v2**. Monitor Drift Guardian & safety guardrails daily; freeze concurrent menu promos. |
| **Week 16 · Finance Readout & Scale Gate** | Finance + Leadership | Reconcile realized whole-order contribution with outlet-day clustered 95% CIs. **Gate 1**: Float v2 lower 95% bound must exceed full annualized cost hurdle vs Current Checkout (`RM 0.052/session` at high volume -> ~34,660 sessions/arm needed at SD RM 6, 80% power; 12 stores × 250/day × 56 days supplies 56,000/arm). **Gate 2**: Must beat Static Priority by more than AI's incremental cost; otherwise adopt the simpler fixed rule or disable prompts. If passed, scale to 20 stores with a persistent 10% holdout control and launch Phase 2 trials for Opp 2 & Opp 3. |

### Key Risks, Operational Guardrails & Immediate Rollback Triggers

| Risk | Built-In Float v2 Safeguard & Operational Control |
| --- | --- |
| **Synthetic-to-real transfer gap** | Synthetic weights are strictly forbidden in production; Weeks 5–7 refit on real A&W randomized POS exploration logs before any live evaluation. |
| **Category prompt fatigue / concept drift** | `DriftGuardian` monitors anonymized treatment vs control lift per category in real time, triggering automatic Empirical-Bayes shrinkage and ops alerts on >2.65σ shortfall. |
| **Stale stock, melted delivery items, or kitchen bottlenecks** | Fail-closed inventory check (any timeout cancels prompt); station-specific congestion routing; Delivery Melt Guard blocks soft-serve on Delivery; 30s rush prep SLA. |
| **Checkout abandonment or guest annoyance** | Strict full-price transparency, explicit equal-weight decline button, opt-out respected immediately, and operational guardrails: **suspend pilot** if checkout completion drops >0.5 pp, p95 checkout time rises >5s, or complaints rise >1 per 1,000 sessions. **Immediate kill-switch** on price mismatch, out-of-stock recommendation, or ignored opt-out. |
| **Malaysia PDPA & halal/allergen safety** | `IntakeGuard` programmatically rejects personal identifier fields (`name`, `phone`, `email`, `mykad`, `card`, `address`) [10]; static human-approved EN/BM copy templates prevent any AI-generated halal, dietary, or allergen claims. |

---

## 6. Evidence & Sources

Public sources reviewed 17 December 2026. Company disclosures describe their respective businesses; all prototype figures, synthetic benchmarks, budgets, and pilot parameters are independent proposals.

1. [Malayan United Industries Berhad, Annual Report 2025, pp. 30–31](https://www.muiglobal.com/wp-content/uploads/2025/11/1_Malayan-United-Industries-Berhad-Annual-Report-2025_compressed.pdf) — A&W Malaysia 1963 heritage, signature products, and June 2025 outlet count (89).
2. [Malayan United Industries Berhad, Annual Report 2026, pp. 32–33 & Note 32(i)](https://www.muiglobal.com/wp-content/uploads/2026/10/MUIB_Annual-Report-2026-full-book_compressed-1.pdf) — Outlet count (80; 13 exits, 4 openings), removal of stackable aggregator discounts (RM 14.9m decline), and fast-food segment external revenue (RM 194.826m → RM 154.012m).
3. [A&W Malaysia, Apple App Store (Malaysia)](https://apps.apple.com/my/app/a-w-malaysia/id1596445738) — Ordering app listing and published guest pickup-timing review.
4. [McDonald's Malaysia — McD App & Rewards](https://www.mcdonalds.com.my/en/mcdapp).
5. [ZUS Coffee — ZUS App & Loyalty Club](https://zuscoffee.com/zus-app/).
6. [Grab Malaysia — GrabX 2026 AI Experiences & Grab More Availability (8 April 2026)](https://www.grab.com/my/press/others/grab-unveils-13-ai-powered-experiences-at-grabx-2026-as-southeast-asias-intelligent-everyday-guide/).
7. [Microsoft — Starbucks Deep Brew Contextual Recommendations (6 May 2019)](https://news.microsoft.com/source/features/digital-transformation/starbucks-turns-to-technology-to-brew-up-a-more-personal-connection-with-its-customers/).
8. [Yum! Brands — NVIDIA AI Collaboration (18 March 2025)](https://www.yum.com/wps/portal/yumbrands/Yumbrands/news/press-releases/yum+brands+to+accelerate+ai+innovation+in+an+industry-first+collaboration+with+nvidia+++).
9. [Department of Statistics Malaysia (DOSM) — Salaries & Wages by Occupation 2025](https://open.dosm.gov.my/data-catalogue/wages_occupation) ([CSV](https://storage.dosm.gov.my/labour/wages_occupation.csv)) — RM 6,747 mean monthly wage for Malaysian citizen professionals.
10. [Malaysia Personal Data Protection Commissioner (JPDP) — Seven Data Protection Principles](https://www.pdp.gov.my/prinsip-perlindungan-data-peribadi/) — Baseline framework for PDPA compliance review.
