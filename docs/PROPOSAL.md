# Float | A growth experiment for A&W Malaysia

**Investment recommendation for the Malaysian growth team** · Independent concept · December 2026

> Release **RM6,000 for discovery** from a capped RM60,000 implementation and pilot budget. Find out whether a single useful pairing at checkout increases *whole-order contribution* after allowing for substitutions, queues and abandoned orders. Keep menu prices unchanged. Fund rollout only if the agent beats both today's experience and a simple fixed suggestion.

The immediate customer promise is a quick way to complete an order with a local favourite, at a visible price, with an equally easy way to skip. The business gets a test of which pairings deserve space on its own screens. Checkout can earn more from an existing visit. Winning a new visit needs a separate test before the customer starts an order.

[Try the prototype](../README.md) · [Commercial case](#commercial-case) · [Pilot design](#pilot-design) · [Evidence](#evidence)

## Business assessment

A&W entered Malaysia in 1963. Its parent identifies RB floats, coneys and waffles as signature items [1]. The opportunity is to make those products easy to discover at the right occasion. Another generic loyalty currency would compete with established rewards programmes and require an account.

**A smaller estate increases the value of each visit.** MUI reports 89 outlets in June 2025 and 80 in June 2026, including four in Sabah. In FY26 it reported 13 exits and four openings. Fast-food segment external revenue went from RM194.826m to RM154.012m, down about 21%. Management also reports a RM14.9m drop in food-aggregator sales following removal of stackable discounts to improve channel economics [1, 2]. These figures overlap. They cannot be added or interpreted as a same-store sales trend, proof that discounts caused the entire change, or evidence that recommendations will reverse it.

**Where customers already have alternatives**

| What competitors and platforms offer | Implication for A&W |
| --- | --- |
| McDonald's Malaysia links QR rewards to in-store, drive-through and delivery purchases. ZUS Coffee pairs app purchases with points and status [4, 5]. | Both use digital loyalty. Offer a useful choice to guests who have no account or points balance. |
| Grab lists Malaysia among markets for Grab More, where AI coordinates delivery from multiple merchants [6]. | A customer can add a drink from another merchant. Test A&W's distinctive drink with its own meal first. Check aggregator rules and commissions before a delivery pilot. |
| Microsoft describes Starbucks using reinforcement learning with inventory and time of day for app recommendations [7]. | Use current availability and occasion. Keep sensitive customer histories out of the first experiment. |
| Yum! reports US pilots with NVIDIA at selected Taco Bell and Pizza Hut sites, covering AI work including voice ordering and operational intelligence [8]. | Keep the pilot narrow and instrument staff impact. Voice, cameras and a new ordering stack are unnecessary here. |

These are product capabilities and company reports. None supplies a transferable Malaysian profit lift for Float.

**Customer hypotheses to verify.** A&W Malaysia already lists an ordering app. A published user review describes confusing collection timing [3]. One review helps design an interview question. It cannot establish prevalence or current app quality. During discovery, observe 30 consenting adult customers across three store types, including abandoners where feasible. Ask what they came for, what they would already have bought and what information slowed them down. Record themes without identifiers.

| Occasion | Friction to test | Testable response |
| --- | --- | --- |
| Short lunch break | Another choice slows checkout | Show a fast item once or stay silent. Track time and completion. |
| Shared afternoon meal | Guests overlook a signature dessert | Test a waffle when capacity allows. Check whether another side disappears. |
| First visit or rediscovery | The menu gives few clues about a local signature | Test an RB float and coney pairing before checkout. Track incremental completed orders per menu visitor. |

## Growth opportunities

Ranked by ease of measuring **incremental contribution**, implementation effort and dependence on customer identity.

| Priority | AI intervention and business mechanism | Data, cost exposure and decision |
| --- | --- | --- |
| **1. Complete the basket** | Predict the change in purchase likelihood when an item is suggested. Pick one affordable, available extra with positive expected contribution. | Anonymous order context and POS outcomes. Medium integration effort. Build first because every assigned session produces a measurable outcome, including a zero for abandonment. |
| **2. Win the first order** | Use a contextual model to choose which signature pairing leads the existing mobile menu by daypart and outlet availability. | Existing menu traffic and creative. Low media cost, medium attribution risk. Randomise the hero against the usual menu and a fixed pairing. Count contribution per visitor and incremental first orders, avoiding extra advertising spend. |
| **3. Earn a return visit** | Classify anonymised English and Bahasa Malaysia feedback into avoidable failures, then prioritise store fixes by volume, severity and repeat purchase at risk. | Requires authorised feedback, bilingual review and consent for any linkage. Higher privacy and measurement burden. Randomise the timing of non-urgent fixes across matched outlets. Track 30-day return and repeat complaints. Escalate safety incidents immediately. |

For opportunity 2, report first orders only for consenting users with reliable history. A first session on a device is an unreliable proxy. Track new-to-brand trial separately with an optional customer survey. Hold homepage slots, discounts and media spend constant. A better conversion rate among existing visitors cannot establish increased footfall. Keep both later experiments separate from the checkout business case.

## What the agent does

1. **Observe.** Read a basket, daypart, channel, offer ceiling, stock, kitchen pressure and opt-out. Suppress an offer when the guest declines, there is no main or every extra category is covered.
2. **Estimate.** For each missing category's items, two learned response models estimate the purchase probability with and without the prompt. Multiply the difference by item contribution. High spontaneous demand alone gives little reason to interrupt.
3. **Check and replan.** Skip unavailable items, prices over the cap and slow preparation during a rush. Require at least RM0.15 estimated incremental contribution and a 97.5% model evidence score for a positive effect. Select the best remaining candidate or stay silent. These are provisional screening rules. The score depends on the fitted model and cannot guarantee a sale, statistical validity after selection or real-world uplift.
4. **Keep the operator in control.** Explain the decision for review. Require approval before any offer, display the full price, default to no addition and honour a decline without prompting again.

**Demonstration.** At lunch, try a dine-in Mozza Burger and Curly Fries with a RM10 ceiling. The synthetic model favours an RB Float. Mark it unavailable and the agent can replan to a Vanilla Cone. Lower the ceiling to RM3 and it stays silent. The [implementation](../src/agent.js) and [illustrative menu](../src/catalog.js) run locally. This prototype has no store integration. Simulation checks decision logic under known assumptions. A live randomised trial must measure causal impact, including customers who substitute a different item.

## Commercial case

All operating inputs below are planning assumptions in Malaysian ringgit. Replace them with outlet logs, supplier costs and signed quotes. The model grants **zero value** to new customers, repeat visits, prevented waste or free publicity.

### A high-traffic scenario

| Monthly driver | Assumption or calculation |
| --- | ---: |
| Eligible sessions before seeing the decision | 20 outlets × 350 per day × 30 days = 210,000 |
| Absolute change in add-on purchase rate across **all assigned sessions** | 5 percentage points, for example 15% to 20% |
| Extra add-ons, assuming one per incremental purchase | 10,500 |
| Incremental net sales at an illustrative RM6 | RM63,000 |
| Contribution at RM3.60 per extra after RM2.40 variable costs | RM37,800 |
| Less operating support | RM6,000 |
| Monthly cash contribution after support | **RM31,800** |

The five-point assumption includes skipped, suppressed and failed offers. At 60% exposure, that would require about 8.33 points of lift among exposed sessions if unexposed sessions were unaffected. Never multiply the five points by exposure again. The forecast assumes no lost main orders, displaced items or service slowdown. In the trial, replace this simplified attachment calculation with observed differences in total basket contribution, including those losses.

**Traffic reality check.** FY26 fast-food segment external revenue divided by 80 year-end outlets and 365 days gives roughly RM5,274 per outlet-day. An assumed RM18 ticket gives about 293 total tickets per day, before channel or eligibility filters. Outlet openings, exits and channel mix make this a rough scale check only [2]. **350 eligible sessions is an ambitious selected-store scenario.** Use 150 as a lower-volume planning case until the POS audit. Never apply the high case to every outlet.

### Investment and sensitivity

| Work package | Planning basis | Cost |
| --- | --- | ---: |
| Discovery, volume and margin audit | 10 person-days × RM600 | RM6,000 |
| POS sandbox, stock checks, feature flag and event logging | 25 person-days × RM600 | RM15,000 |
| Data science, trial design, model fitting and readout | 18 person-days × RM600 | RM10,800 |
| UX, security, bilingual QA and privacy review | 12 person-days × RM600 | RM7,200 |
| Training and store cover, including pilot sites | 20 outlets × RM500 | RM10,000 |
| Pilot infrastructure, vendor fees and contingency | Capped allowance | RM11,000 |
| **One-time total including pilot** | | **RM60,000** |
| Ongoing analytics and technical support | 8 person-days × RM600 each month | RM4,800/month |
| Monitoring and integration hosting | Monthly allowance | RM1,200/month |

DOSM reports a 2025 mean monthly wage of RM6,747 for Malaysian citizen professionals [9]. At 20 working days this is about RM337/day. RM600/day assumes roughly 1.78 times that broad wage for specialist time, employment overhead and short assignments. This is a budget allowance. Obtain engineering, POS vendor and legal quotes before release. New kiosks, extended pilots and platform contracts require separate approval. Local inference avoids per-prompt model API charges.

Across **12 operating months after the pilot**, total spend is RM132,000. At the high-traffic assumptions, annual extra sales are RM756,000. Annual contribution before project costs is RM453,600. Net benefit is **RM321,600** and ROI is **243.6%** (net benefit divided by total spend). Simple payback is 1.89 operating months after rollout, excluding pilot elapsed time, tax, financing and ramp-up. These are scenarios, with no realised return implied.

| Eligible per store-day | Absolute lift | Contribution per extra | Annual net benefit | ROI |
| ---: | ---: | ---: | ---: | ---: |
| 150 | 2 pp | RM2.40 | −RM80,160 | −60.7% |
| 350 | 1 pp | RM3.60 | −RM41,280 | −31.3% |
| 350 | 3 pp | RM2.40 | RM49,440 | 37.5% |
| 150 | 5 pp | RM3.60 | RM62,400 | 47.3% |
| 350 | 5 pp | RM3.60 | RM321,600 | 243.6% |

Break-even requires RM11,000 monthly contribution before project costs, including one-twelfth of the initial spend. At RM3.60 contribution this means about 3,056 incremental purchases monthly. Required lift is **1.46 pp** at 350 sessions or **3.40 pp** at 150. At high traffic even a one-point increase in abandonment would erase RM0.10 per eligible session if the lost orders contributed RM10 each. That would consume over half the assumed RM0.18 benefit.

## Pilot design

**Proposed scope** · One company-controlled digital ordering channel, up to 12 pilot outlets spanning high and ordinary volumes, lunch and afternoon trade. Exclude third-party ordering until there is explicit platform permission. Operations owns the kill switch. The product owner approves the frozen policy and store team reviews offers during the pilot.

| Timing | Accountable owner and gate |
| --- | --- |
| Weeks 1–2 | Finance and operations audit four weeks of pre-trial volume, attachment, price, actual costs and variance. Interview guests. Confirm staff capacity, integration rights and privacy review. Stop at RM6,000 if the channel cannot supply adequate traffic or reliable margin data. |
| Weeks 3–4 | Engineering validates event joins, stock freshness and rollback in shadow mode. Run identical experiences in two randomly assigned groups to detect logging defects. Reconcile transactions to POS before exposure. |
| Weeks 5–7 | With approval, randomise safe candidates versus silence in a separate exploration sample. Log candidate sets and assignment probabilities. Fit and validate on real data with overlap and propensity checks, independent later dates and held-out stores. Drop unsupported candidates. Freeze weights, menu version and thresholds before evaluation. |
| Weeks 8–15 | Run the pre-registered test for the required sample over whole trading weeks. Monitor operational safety daily. Keep promotions balanced and avoid concurrent menu experiments. Extend only with revised duration and budget approval. |
| Week 16 | Finance and analytics reconcile outcomes, uncertainty and store heterogeneity. If the gate passes, phase deployment to 20 stores with a persistent control and monthly revalidation. Otherwise keep the better inexpensive policy or turn prompts off. |

### Test design and decision rule

- Randomise eligible sessions **before** ranking, 1:1:1 within outlet, daypart and day. Keep the assignment stable across retries. Compare current checkout, a pre-declared fixed popularity order and Float. The two suggestion arms use identical layouts, full prices, frequency limits, stock, budget and prep constraints. Exclude only pre-defined ineligible sessions. Retain failures, operator vetoes and agent abstentions in their original arms.
- **Primary measure** is realised whole-order contribution per assigned eligible session, using net receipts less food, packaging, payment, platform, incremental labour and refund costs. Give abandoned orders zero revenue and retain any incurred cost. Estimate differences with block adjustment and confidence intervals accounting for outlet-day dependence. Check queue spillover and repeat exposure. If interference dominates, redesign around randomised time blocks and recalculate power.
- **Power illustration.** At RM6 session-level standard deviation, an expected RM0.18 gain and high-volume cost hurdle of RM0.0524 per session, a two-sided 95% interval and 80% power need roughly `2 × (1.96 + 0.84)² × 6² / (0.18 − 0.05238)² ≈ 34,660` independent sessions per arm. Twelve stores × 250 sessions × 56 days gives 56,000 per arm before dependence. At 150/day it gives 33,600. Use observed variance, clustering, missingness and the smaller likely advantage over fixed ranking to size the trial. This illustration alone cannot establish adequate power.
- **Fund only incremental value.** Test in fixed sequence, first against current checkout, then against fixed ranking only if the first passes. Require the lower 95% bound to exceed each comparator's incremental cost hurdle at verified rollout volume. Use RM132,000 divided by annual eligible sessions versus existing checkout and the extra cost of AI versus the cheaper fixed rule for the second comparison. If the agent only beats current checkout, favour the fixed rule if independently justified. An inconclusive test earns no automatic rollout.
- **Operational gates.** Proposed limits are a completion decline under 0.5 pp, p95 checkout time increase under five seconds and complaint increase under one per 1,000 sessions versus current experience. Check uncertainty against these limits. Track attachment, substitution, ticket, acceptance, opt-out, refunds, coverage and staff vetoes by store and daypart. Suspend on a guardrail breach pending review. Stop immediately on an incorrect price, unavailable recommendation, privacy incident or ignored opt-out.

### Controls before customer exposure

| Risk | Mitigation and owner |
| --- | --- |
| Synthetic model fails in a new store or season | Analytics replaces synthetic weights before live evaluation, checks calibration, incremental margin and abstentions by channel, then reverts to silence on drift. |
| Stale stock, overload or unsafe copy | Operations rechecks price and availability at acceptance, hides prompts on timeout and approves bilingual menu text. Make no dietary, allergen or halal claims from inference. |
| Intrusive targeting or data misuse | Privacy lead reviews Malaysia's PDPA obligations [10]. Use short-lived random session keys and minimum necessary event fields. Keep names, phone numbers and payment details out. Restrict access, document retention and delete event-level records after the approved audit period. |
| Artificially strong results from missing orders | Engineering logs assignment, candidate eligibility, decision, exposure, human veto and outcome. Reconcile against POS totals, inspect sample ratios and distinguish missing outcomes from true abandonment. Pause analysis if joins fail. |

**First action for management.** Nominate one POS owner and one finance lead. Request an outlet-by-daypart summary of eligible sessions, fulfilled orders, item mix, contribution and service time for the preceding four weeks. Those numbers decide whether a profitable, adequately powered pilot fits the budget.

## Evidence

Public sources reviewed 17 December 2026. Management commentary and vendor announcements describe their own businesses. The pilot thresholds, interview design, costs and response scenarios are independent proposals.

1. [Malayan United Industries Berhad, 2025 annual report, pp. 30–31](https://www.muiglobal.com/wp-content/uploads/2025/11/1_Malayan-United-Industries-Berhad-Annual-Report-2025_compressed.pdf) · Heritage, menu and prior outlet count.
2. [MUI, 2026 annual report, pp. 32–33 and Note 32(i)](https://www.muiglobal.com/wp-content/uploads/2026/10/MUIB_Annual-Report-2026-full-book_compressed-1.pdf) · Store changes, discount policy and fast-food segment external revenue in RM thousands. [Report index](https://www.muiglobal.com/bursa/annual-report/).
3. [A&W Malaysia, Malaysian App Store listing](https://apps.apple.com/my/app/a-w-malaysia/id1596445738) · Developer description and a customer-reported pickup issue. Reviews are self-selected and change over time.
4. [McDonald's Malaysia, app and rewards](https://www.mcdonalds.com.my/en/mcdapp).
5. [ZUS Coffee, app and club](https://zuscoffee.com/zus-app/).
6. [Grab Malaysia, GrabX announcement and market availability appendix, 8 April 2026](https://www.grab.com/my/press/others/grab-unveils-13-ai-powered-experiences-at-grabx-2026-as-southeast-asias-intelligent-everyday-guide/).
7. [Microsoft, Starbucks recommendation systems, 6 May 2019](https://news.microsoft.com/source/features/digital-transformation/starbucks-turns-to-technology-to-brew-up-a-more-personal-connection-with-its-customers/).
8. [Yum! Brands, NVIDIA collaboration, 18 March 2025](https://www.yum.com/wps/portal/yumbrands/Yumbrands/news/press-releases/yum+brands+to+accelerate+ai+innovation+in+an+industry-first+collaboration+with+nvidia+++).
9. [Department of Statistics Malaysia, annual salaries and wages by occupation](https://open.dosm.gov.my/data-catalogue/wages_occupation) · [CSV](https://storage.dosm.gov.my/labour/wages_occupation.csv), 2025, both sexes, professionals, mean monthly wages.
10. [Malaysia Personal Data Protection Commissioner, seven data protection principles](https://www.pdp.gov.my/prinsip-perlindungan-data-peribadi/) · Starting point for legal review.
