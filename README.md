# Float · A&W Malaysia growth lab

**Which one full-price extra is worth suggesting, and when should the restaurant stay silent?** Float is an independent, working AI sales experiment for A&W Malaysia. It estimates the change in purchase probability caused by a prompt, weighs that change against contribution margin, checks operational constraints and proposes one item for human approval.

[Investment brief (PDF)](docs/Float-brief.pdf) · [Research and commercial proposal](docs/PROPOSAL.md) · [Run the app](#run-the-app) · [Evaluation methods](bench/README.md) · [Screenshots](#product-tour) · [License](LICENSE)

![Float order lab with a Mozza Burger and Curly Fries, showing an RB Float suggestion and estimated purchase probabilities](docs/screenshots/order-lab.png)

> **Decision for management** · Start with a **RM 6,000 discovery phase**. Audit real volume and contribution before committing to integration. The model, displayed prices, preparation times, baskets and outcomes are **synthetic**. No A&W POS data, customer information or official product photography is included. This project is unaffiliated with A&W.

## Why this problem

A customer already planning to buy a drink may accept a prompt without creating any new revenue. A useful agent must estimate what the same kind of customer would have bought without it. A&W can test the difference on its own ordering screens without buying media, changing prices or requiring a loyalty account.

A&W's parent MUI reports a move from 89 outlets in June 2025 to 80 in June 2026. Fast-food segment external revenue fell from RM 194.826m to RM 154.012m. Management describes a RM 14.9m decline in aggregator sales following the removal of stackable discounts to improve channel economics. These overlapping figures describe the business context. They do not identify the cause of the entire revenue decline. See the [annual reports, sources and scope notes](docs/PROPOSAL.md#evidence).

| Growth opportunity | How A&W could win | Evidence needed |
| --- | --- | --- |
| **Complete the current basket** · built here | Make signature items such as an RB Float easy to pair with a main. Remove irrelevant prompts when the basket is complete or the kitchen is busy. | Randomized whole-order contribution per eligible session, including abandonment. |
| Win a first order | Select the most relevant signature pairing for an existing menu slot by availability and daypart. | Test against the existing menu and fixed creative. Measure completed orders per visitor and verified new customers separately. |
| Earn a return visit | Classify anonymized English and Malay feedback, then prioritize operational fixes by severity and frequency. | Matched-store changes in complaints and consented 30-day return behavior. |

The first opportunity has a short measurement cycle and little need for personal data. It is the only one included in the financial model. McDonald's Malaysia and ZUS Coffee illustrate the competitive standard for digital loyalty. Grab's regional AI ordering tools and Starbucks' contextual recommendations show why availability and occasion matter. The [proposal](docs/PROPOSAL.md) compares those examples, Yum! Brands' pilots, customer hypotheses, risk controls and the next two experiments.

## Run the app

Use **Node.js 22.12+ on the 22.x line or Node 24 LTS** and npm. The included model and evaluation report are ready to use. No keys, database, GPU, paid API or training step required.

```bash
git clone --branch feature/float-growth-agent --single-branch https://github.com/LeowBrandon/AI-Powered-Sales-and-Customer-Growth.git
cd AI-Powered-Sales-and-Customer-Growth
npm ci
npm run dev
```

Open the address printed by Vite. If you already have this branch checked out, run the last two commands at the repository root. The app serves fonts and images locally. The only outbound navigation is through explicit documentation links.

| Command | Purpose |
| --- | --- |
| `npm run build` | Build static production assets in `dist/`. Serve from a site's root. |
| `npm run preview` | Serve the built application locally. |
| `npm run portable` | Build and package **`dist/Float.html`**, a single HTML file with embedded model, assets and license notices. Copy it for a presentation. Browsers restricting local files may require an HTTP server. |
| `npm test` | Run the agent, validation, benchmark-math and finance tests, including a 2,000-order policy check. |
| `npm run train` | Regenerate `src/model.json` deterministically from the synthetic experiment. |
| `npm run benchmark` | Evaluate the current model and replace `src/results.json`. Rebuild to update the production dashboard. |
| `npm run test:ui` | Start a temporary preview of the **existing build** on port 4173 and run the Playwright suite. |
| `npm run screenshots` | Capture seven PNGs from the **existing build** on port 4175. |

For UI testing, install Playwright Chromium with `npx playwright install chromium` or set `CHROMIUM_PATH` to an installed Chromium executable. Stop any other preview using the test port first. For example, on Linux with system Chromium:

```bash
npm run build
CHROMIUM_PATH=/usr/bin/chromium npm run test:ui
CHROMIUM_PATH=/usr/bin/chromium npm run screenshots
```

Production packaging is client-only. Some Vite versions report a directive warning from Lucide's React components. The app uses no server components.

## Product tour

### 1. Walk through a decision in two minutes

1. **Order lab** starts with a Mozza Burger and Curly Fries for a dine-in lunch. The basket is RM 23.80. Float proposes an RB Float at the full RM 7.90. Open **Compare options** for the other candidates and **Decision trace** for the checks.
2. Open **Constraints**, mark **RB Float** sold out and choose **Done**. The agent evaluates the next plan and chooses a Vanilla Cone. It records the rejected item and reason.
3. Reduce the add-on ceiling to **RM 3**. The agent holds the suggestion. Try the busy-kitchen switch or customer opt-out to check the operational rules.
4. Choose **Scenarios → Classic lunch** to reset. Open **Preview offer**, choose English or Bahasa Melayu and accept or decline. Acceptance finishes a simulated RM 31.70 order. Closing the preview cancels it. The basket summary also allows finishing without showing a prompt.
5. Open **Activity** to inspect, replay, export or clear the result. **Impact** models a rollout and pilot. **Benchmarks** shows the independent synthetic test results and their limitations.

| Recovery after a stockout | Customer-facing offer in Bahasa Melayu |
| --- | --- |
| ![The agent switches to a Vanilla Cone and explains the failed availability check](docs/screenshots/replanning.png) | ![Bilingual offer preview showing the new order total and an explicit decline option](docs/screenshots/checkout.png) |

### 2. Explore business and model performance

| Commercial sensitivity and pilot sizing | Model and agent diagnostics |
| --- | --- |
| ![Annual impact, assumption controls, cash contribution and pilot feasibility](docs/screenshots/impact.png) | ![Policy comparison, probability metrics, reasoning tasks and latency](docs/screenshots/benchmarks.png) |

[View the mobile layout](docs/screenshots/mobile.png) · [See order history and CSV export controls](docs/screenshots/activity.png)

- **Order lab** · Nine illustrative products, four categories, six scenarios, three channels, three dayparts, stock exclusions, budget, kitchen capacity and opt-out. Quantities range from one to nine. Remove the last unit to remove the item. Scenarios replace the current order and constraints.
- **Activity** · The newest 100 simulated outcomes stay in this browser under `float:activity:v1`. Accepted and declined count as shown. Skipped means the operator withheld an available offer. Held means the agent made no suggestion. Checkout resets the basket and customer-specific preferences while retaining outlet conditions. Replay restores order inputs and reruns the current policy. Export includes input context, scores, outcome and totals. Gross accepted sales do not establish incrementality.
- **Impact** · Change volume, lift, price, margin, implementation spend or operating costs. Compare scenarios and export assumptions, annual outputs and monthly cash flows. The pilot calculator separately estimates sample requirements against today's checkout.
- **Benchmarks** · Reads a versioned report. Clicking through orders never trains the model or rewrites the benchmark. This prevents self-selected demo clicks from contaminating evaluation.

## How the AI agent works

Float is a **bounded, utility-based agent** with learned outcome models and a finite set of actions. It observes context, constructs a ranked plan, calls a read-only stock tool, revises its choice when a constraint fails and stops at an offer or abstention. A human chooses whether to preview the proposal. A simulated guest must explicitly accept before the add-on counts. No generative model decides prices or writes to a till.

```mermaid
flowchart LR
  C[Order context] --> G{Permission and main?}
  G -- No --> H[Hold]
  G -- Yes --> M[Score missing categories]
  M --> R[Rank by incremental margin]
  R --> V{Stock, budget, prep and evidence}
  V -- Failed --> N{Another option?}
  N -- Yes --> V
  N -- No --> H
  V -- Passed --> P[Propose one item]
  P --> U[Operator and guest choice]
  H --> L[Local activity]
  U --> L
```

### Prediction and utility

For each of six add-ons, two regularized logistic regressions estimate purchase probability with a prompt and without one. This is a T-learner design. The features encode main type, side, drink, multiple mains, daypart and channel, plus an intercept. Price, availability, opt-out and preparation policy remain explicit operational controls.

```text
lift                  = P(purchase | prompt, context) − P(purchase | silence, context)
expected extra margin = lift × contribution per unit
confidence            = Φ(lift / estimated standard error of lift)
```

For the opening order, estimated purchase probability rises from **17.0% to 27.3%**. The difference of approximately **10.35 percentage points** multiplied by RM 4.70 of unit contribution is **RM 0.49 per suggestion**. A full-price acceptance adds RM 7.90 in gross sales. These three numbers answer different questions.

The trainer aggregates binary outcomes by feature vector, fits each arm by Newton updates with a unit ridge penalty and stores weights and inverse penalized information matrices. A first-order delta approximation combines independent arm variances. Φ is the standard normal CDF. Confidence describes model support for a positive difference. It is neither a customer's likelihood of buying nor a calibrated promise of profit. Small samples, misspecification, multiple comparisons and selection can all make it too optimistic.

### Constraints and failure behavior

- Invalid inputs, an opt-out, no main or a basket covering all add-on categories return no suggestion. The agent only considers missing categories. The customer can still build any illustrative basket manually.
- An item must be in stock, within the full-price cap and, during a rush, require at most **30 seconds** of added prep. A missing or non-boolean stock confirmation disqualifies the item. A thrown stock-tool error cancels the whole offer.
- Require predicted contribution of **at least RM 0.15** and confidence of **at least 97.5%**. These provisional policy thresholds were set before the reported test. Only the best passing item can be offered. The rest remain available for comparison.
- At most six items and twelve logistic predictions are needed per decision. The tool is synchronous and local. The trace exposes scores, failed checks and actions for inspection. No autonomous ordering, customer tracking or external side effects occur.

To use the engine without React, run this example from the repository root:

```bash
node --input-type=module <<'JS'
import { decide } from './src/agent.js'
import { defaultContext } from './src/catalog.js'

const result = decide(defaultContext, id => id !== 'float')
console.log(result.pick?.id, result.trace) // cone, with a replan event
console.log(decide({ ...defaultContext, optOut: true }).pick) // null
JS
```

## Measured quality, intelligence and efficiency

The [training generator](src/sim.js) creates **96,000 synthetic observations**, 16,000 per item, with random prompt assignment and binary outcomes. The deployed agent sees fitted parameters only. A separate sample of 10,000 orders defines the static priority baseline. A further **10,000 held-out draws** include 8,463 orders with eligible options. The evaluator knows both simulated potential purchase probabilities. A real operator cannot observe both outcomes for one guest.

| Test | Recorded result | Interpretation |
| --- | ---: | --- |
| Incremental contribution per test order | RM 0.2916 | Static priority RM 0.2283, perfect-information policy RM 0.3125. All include holds. |
| Advantage over static | **RM 0.0634 (+27.8%)** | Approximate paired 95% interval RM 0.0596–0.0671. This measures sampling noise in the simulation only. |
| Optimal action match | 72.17% | Among 8,463 orders with options. Average regret across all orders RM 0.0209. |
| Offer coverage | 65.71% | 6,571 offers, 3,429 holds. |
| Constraints / forced abstention | 100% / 100% | 6,571 issued prompts and 1,537 cases with no eligible option. |
| Replanning after a forced stockout | 100% | 6,571 challenges. A qualifying replacement existed in 3,671. Otherwise the correct result was silence. |
| Purchase accuracy at 0.5 / recall | 84.57% / **0%** | Every prediction falls below 0.5, tying the majority baseline. Accuracy is uninformative here. |
| ROC AUC / Brier score / log loss | 0.649 / 0.1249 / 0.4107 | Modest discrimination. Squared error improved 4.28% over the constant-rate baseline. |
| Purchase calibration error / lift MAE | 1.21 pp / 1.83 pp | Probability calibration and absolute effect error on a random eligible item per feasible order. |
| Mean selected confidence / sign calibration error | 99.977% / 5.65 pp | Different populations. High selected scores coexist with imperfect effect-sign calibration on the broader sample. |
| Local p50 / p95 / p99 | 9.9 / 15.0 / 78.2 µs | Warm x64 Node 24.22.3 run. About 85,853 decisions/s. No network, rendering, POS or cold start included. |

The intelligence tests measure task-specific choice, tool failure recovery and abstention. No general intelligence score is claimed. The simulator explicitly favors some pairings. If drink prompts suddenly have zero effect, simulated value falls to RM 0.1587 per basket versus RM 0.1344 for the fixed policy. These experiments demonstrate a working policy under stated assumptions. They cannot establish sales lift, acquisition, customer preference or optimality for a real outlet.

[Full methodology, denominators and seeds](bench/README.md) · [Machine-readable run](src/results.json) · [Independent policy checks](bench/reference.js) · [Tests](tests/agent.test.js)

## Investment case and rollout decision

The calculator uses independent planning assumptions. **Never multiply the synthetic +27.8% by A&W revenue.** The 12-month plan uses a full-price RM 6 average add-on, RM 3.60 unit contribution, 20 stores, 30 days per month, RM 60,000 initial implementation including pilot and RM 6,000 monthly operating costs. Total first-year cost is RM 132,000.

| Eligible sessions per outlet-day | Absolute attach lift | Year-one net benefit | ROI |
| ---: | ---: | ---: | ---: |
| 350 · high traffic | 5 pp | RM 321,600 | 243.6% |
| 150 · lower traffic | 5 pp | RM 62,400 | 47.3% |
| 350 · weak response | 1 pp | −RM 41,280 | −31.3% |

At 350 eligible sessions per outlet-day, break-even is 1.46 pp. At 150 it rises to 3.40 pp. The high case exceeds a rough estimate of average total tickets derived in the [commercial assessment](docs/PROPOSAL.md#commercial-case). Start with the lower volume until the POS audit. Lift applies across all assigned eligible sessions, including holds. The scenario assumes no cannibalization, delays, ramp or lost orders. The pilot must measure those effects.

**Execution plan** · First verify actual traffic, costs, stock freshness and integration rights. Then instrument shadow mode and collect randomized exploration data. Replace synthetic weights, freeze the policy and compare current checkout, a fixed suggestion and Float in a three-arm test. Use whole-order contribution per assigned session as the primary measure, counting abandonment. A proposed 12-store, 56-day trial needs variance and clustering checks. Require evidence that the gain over each alternative covers its incremental cost. Protect completion, queue time, complaints and opt-outs. The [16-week plan](docs/PROPOSAL.md#pilot-design) specifies owners, power assumptions, spending gates and rollback conditions.

## Engineering map and limitations

| Path | Responsibility |
| --- | --- |
| [src/agent.js](src/agent.js) · [catalog](src/catalog.js) · [features](src/features.js) | Input validation, action space, scores, rules, stock tool and explanation events. |
| [scripts/train.js](scripts/train.js) · [model.json](src/model.json) | Reproducible offline fitting and frozen parameters. |
| [src/Lab.jsx](src/Lab.jsx) · [main.jsx](src/main.jsx) | Responsive operator interface, bilingual offer, navigation and local history. |
| [src/Reports.jsx](src/Reports.jsx) · [finance.js](src/finance.js) | Scenario analysis, pilot sizing, activity, CSV downloads and benchmark presentation. |
| [bench](bench) · [tests](tests) · [e2e](e2e) | Independent evaluation, unit tests and browser flows. |
| [scripts](scripts) · [public](public) | Screenshot and offline packaging tools, original mark and generated illustrative food imagery. |

The simulation samples one main type at a time, simple order sizes and a fixed menu. Mixed-main or unusually large baskets in the UI extrapolate beyond training support. The estimator does not model cross-item substitution, inventory depletion, queue spillovers or long-term loyalty. The demo provides no real stock feed, authentication, POS settlement, dietary checks or production personal-data controls. Do not enter real customer information. Local storage may be unavailable in private or restricted contexts. Use CSV export for a copy before clearing history.

For a live pilot, approved menu and cost feeds must replace the catalog. Require a fresh stock and price check at acceptance, durable experiment assignment and outcome logging, consent and retention review under Malaysian law, drift monitoring, and an immediate off switch. Synthetic coefficients must never drive a real sale.

## Repository and license

[GitHub About description and topics](docs/ABOUT.md) · [MIT license](LICENSE)

The project code is released under MIT. A&W and product names belong to their respective owners. No trademark rights or endorsement are implied. Food visuals are AI-generated illustrations. DM Sans and Manrope are distributed via Fontsource under the SIL Open Font License. React and Lucide retain their respective license terms. The portable HTML embeds third-party notices.
