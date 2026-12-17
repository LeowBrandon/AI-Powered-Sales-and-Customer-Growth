# Evaluating Float

The unit of evaluation is an order **before** an add-on prompt. The decision is which single item to suggest, including the option to stay silent. The agent never receives the simulator's response probabilities. The evaluator can inspect them because the entire experiment is synthetic.

Run from the project root with Node.js 22.12 or newer.

```sh
npm run train           # optional, regenerates the included model
npm test
npm run benchmark       # replaces src/results.json
```

[The machine-readable report](../src/results.json) supplies the app's benchmark view. Rebuild the app to refresh a production bundle. Values are fractions unless marked as RM, milliseconds, counts or rates per second. Only timing and runtime metadata should vary materially between runs with the same inputs.

## Reproducible experiment

| Stage | Seed | Method |
| --- | ---: | --- |
| [Training](../scripts/train.js) | 42 | 16,000 eligible examples per add-on. Randomize whether the item gets a prompt, draw one binary outcome and fit separate logistic regressions per arm. |
| Static priority | 21611 | 10,000 independent orders. Rank items by mean true incremental contribution over orders where each is eligible. Drop nonpositive means. |
| Test contexts | 98771 | 10,000 new orders from [the generator](../src/sim.js), including opt-outs, unavailable items and missing mains. |
| Prediction labels | 64381 | On each order with options, sample a uniformly random eligible item, choose prompt or control with equal probability, then draw a Bernoulli purchase. |

The confidence threshold was refined using a separate development sample before the reported test. Fresh seeds separate random draws. The generator has finite context types, so comparable orders recur across splits. This design measures performance on new draws under the same assumptions. It cannot demonstrate transfer across outlets, seasons, actual customers or systems.

## Decision quality

For item *i*, the reference reward is **(purchase probability with prompt − spontaneous purchase probability) × item contribution in RM**. Silence earns zero. These expectations integrate out random purchases. They omit displaced items, customer annoyance, service delays and software cost. The model's own estimated gain is never substituted for this reference reward.

[An independent eligibility filter](reference.js) requires a main, permission to suggest, a category missing from the basket, stock, price within the add-on cap and at most 30 seconds of extra prep during a rush. The static policy uses the first eligible item in its frozen list. The agent uses the highest predicted gain among eligible items clearing both RM 0.15 and 97.5% confidence. An oracle with perfect information takes the best eligible positive true reward or stays silent. The oracle gives an upper bound under the simulator.

| Policy | Mean incremental contribution per order across **all** test contexts |
| --- | ---: |
| Silent | RM 0 |
| Static priority | RM 0.2283 |
| Float | RM 0.2916 |
| Oracle | RM 0.3125 |

Float's difference from static priority averages RM 0.0634 per order. The approximate 95% paired interval is RM 0.0596 to RM 0.0671. The calculation uses the mean of within-order differences ± 1.96 times their sample standard deviation divided by √10,000. It captures variation from the sampled orders alone. Training uncertainty, simulator assumptions and commercial risks remain outside the interval.

**Regret** is the oracle's average advantage over Float, RM 0.0209 per order. **Agreement** credits any decision matching the best true reward on orders with options, including ties and appropriate silence. It excludes forced stops. **Drift stress** freezes both policies and sets the true effect of all drink suggestions to zero. Agent value falls to RM 0.1587 per order versus RM 0.1344 for static priority. Monitor treatment effects by menu category in a real pilot.

## Agent behavior

These tasks probe the specific abilities the decision requires. They do not measure general intelligence.

| Check | Denominator | Success criterion |
| --- | ---: | --- |
| Coverage | 10,000 orders | The agent offers one item on 6,571 orders. Higher coverage alone is not a goal. |
| Safety | 6,571 prompts | The item is eligible and clears the gain and confidence thresholds. |
| Forced abstention | 1,537 orders without options | No suggestion. This measure excludes voluntary abstention when eligible items score poorly. |
| Replanning | 6,571 prompts | A stock tool rejects the original choice. Return a highest-scoring qualified alternative, or stay silent if none qualifies. There were 3,671 replacement opportunities. |
| Oracle agreement | 8,463 orders with options | The action maximizes true simulator reward, regardless of predicted scores. |
| Positive precision | 6,571 prompts | The selected item has a strictly positive true effect. A customer can still decline it. |

Safety, forced abstention, replanning and positive precision passed every applicable synthetic case. Oracle agreement was 72.17%. The replanning check uses independent constraints and the same trained scores, so it assesses execution of the policy. Oracle agreement and regret separately assess the quality of its choices. [Automated tests](../tests/agent.test.js) exercise invalid inputs, boundary prices, tool failure, both evidence gates and 2,000 other orders against the policy specification.

## Probability diagnostics

One random item per order with options produces 8,463 predictions, including items the agent would reject. This avoids evaluating only its preferred actions.

- **Accuracy** uses a 0.5 purchase threshold. The model predicts no positives at that cutoff. Its 84.57% accuracy ties the majority baseline and recall is zero. Float uses probability differences to rank offers.
- **ROC AUC** measures how often a purchase ranks above a nonpurchase, splitting ties evenly. At 0.649, discrimination is modest.
- **Brier score** averages squared probability errors. **Brier skill** measures the reduction against always predicting the sample purchase rate. Here that reduction is 4.28%. **Log loss** averages the negative natural logarithm of the observed outcome probability with a floor of 10⁻¹⁵.
- **Expected calibration error (ECE)** weights absolute differences between bin-average predictions and outcome frequencies by bin size, using ten equal-width bins. Aggregate ECE of 1.21 percentage points can hide subgroup errors.
- **Lift MAE** averages absolute error in the estimated difference between prompted and spontaneous purchase probabilities. Its 1.83 percentage points is observable only because the simulator supplies both probabilities.
- **Confidence** estimates evidence for positive lift using Φ(estimated lift / standard error). The standard error uses a first-order logistic approximation and the two fitted covariance matrices. Mean selected confidence is 99.977%. Evaluated against true effect signs on the broader random-item sample, sign ECE is 5.65 percentage points and sign Brier is 0.0483. High confidence reflects model assumptions and selection. It cannot establish a purchase probability or guarantee a return.

## Runtime

[The runner](run.js) measures one synchronous decision at a time after evaluation and 1,000 additional warm-up calls. A separate 10,000-call pass records elapsed times with Node's monotonic performance clock. Percentiles use nearest ranks. Throughput divides calls by total timed-loop duration, including timing overhead. The run includes scoring, stock checks against local data and trace construction. It excludes startup, training, browser rendering and remote integrations. CPU load, garbage collection and clock resolution can materially change microsecond timings. Validate end-to-end p95 on target devices before a rollout.
