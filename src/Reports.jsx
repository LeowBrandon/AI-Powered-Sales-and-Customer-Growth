import React, { useState } from 'react'
import {
  ArrowUpRight,
  FlaskConical,
  ChartColumn,
  Download,
  Gauge,
  History,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
  Trash2,
  Wallet,
  Brain,
} from 'lucide-react'
import { money, pct, pp, download, Modal, confidence } from './ui'
import { byId, total } from './catalog'
import { project, assumptions, pilot } from './finance'
import r from './results.json'

export const repo =
  'https://github.com/LeowBrandon/AI-Powered-Sales-and-Customer-Growth/blob/feature/float-growth-agent/'
function Stat({ label, value, caption }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{caption}</small>
    </div>
  )
}
function Head({ title, sub, children }) {
  return (
    <div className="pageTitle row between">
      <div>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {children}
    </div>
  )
}
function Group({ icon: Icon, title, rows, children }) {
  return (
    <section className="panel group">
      <h2>
        <Icon />
        {title}
      </h2>
      {rows?.map(([key, value]) => (
        <div className="pair" key={key}>
          <span>{key}</span>
          <b>{value}</b>
        </div>
      ))}
      {children}
    </section>
  )
}
const sliders = [
  ['stores', 'Participating outlets', 1, 80, 1],
  ['orders', 'Eligible orders / outlet / day', 50, 600, 10],
  ['lift', 'Incremental attach rate', -2, 12, 0.1],
  ['price', 'Average add-on price', 1, 15, 0.1],
  ['margin', 'Contribution per add-on', 0.1, 15, 0.1],
  ['setup', 'One-time investment', 5000, 200000, 5000],
  ['monthly', 'Monthly operating cost', 0, 25000, 500],
]
export function Impact({ a, set }) {
  const f = project(a)
  const rm = (v) => money(v, 0)
  const rate = (v) => v.toFixed(2) + ' pp'
  const sales = [...Array(13)].map((_, i) => f.cash * i - a.setup)
  const max = Math.max(0, ...sales),
    min = Math.min(0, ...sales)
  const y = (v) => 15 + ((max - v) / (max - min)) * 150
  const points = sales.map((v, i) => [12 + i * 36, y(v)])
  const csv = () =>
    download('float-impact', [
      ['Input', 'Value'],
      ...sliders.map(([k, name]) => [name, a[k]]),
      ...Object.entries(f),
      ['Month', 'Cumulative net RM'],
      ...sales.map((v, i) => [i, v]),
    ])
  return (
    <>
      <Head
        title="Business impact"
        sub="Stress-test a 12-month rollout with illustrative assumptions."
      >
        <button className="outline" onClick={csv}>
          <Download />
          Export model
        </button>
      </Head>
      <div className="stats">
        <Stat
          label="Added revenue"
          value={rm(f.revenue)}
          caption="Annual · before variable costs"
        />
        <Stat
          label="Net benefit"
          value={rm(f.net)}
          caption={'After ' + rm(f.cost) + ' investment'}
        />
        <Stat label="First-year ROI" value={pct(f.roi)} caption="Net benefit ÷ total investment" />
        <Stat
          label="Payback"
          value={f.payback === null ? 'None' : f.payback.toFixed(1) + ' mo'}
          caption="At steady monthly volume"
        />
      </div>
      <div className="columns impact">
        <section className="panel">
          <div className="row between">
            <h2>
              <SlidersHorizontal />
              Rollout assumptions
            </h2>
            <button className="plain" onClick={() => set(assumptions)}>
              <RotateCcw size={14} />
              Reset
            </button>
          </div>
          <div className="tabs row">
            {[
              ['Low volume', 150, 5],
              ['High traffic', 350, 5],
              ['Weak lift', 350, 1],
            ].map(([s, orders, lift]) => (
              <button
                key={s}
                aria-pressed={orders === a.orders && lift === a.lift}
                onClick={() => set({ ...a, orders, lift })}
              >
                {s}
              </button>
            ))}
          </div>
          {sliders.map(([key, label, min, max, step]) => (
            <label className="slider" key={key}>
              <span className="between row">
                {label}
                <b>
                  {key === 'lift'
                    ? a.lift.toFixed(1) + ' pp'
                    : ['price', 'margin', 'setup', 'monthly'].includes(key)
                      ? money(a[key], step === 0.1 ? 2 : 0)
                      : a[key]}
                </b>
              </span>
              <input
                type="range"
                aria-label={label}
                min={min}
                max={key === 'margin' ? a.price : max}
                step={step}
                value={a[key]}
                onChange={(e) => {
                  const next = { ...a, [key]: +e.target.value }
                  set({ ...next, margin: Math.min(next.margin, next.price) })
                }}
              />
            </label>
          ))}
        </section>
        <div className="stack">
          <Group title="Cumulative net benefit" icon={TrendingUp}>
            <div className="curve">
              <svg
                viewBox="0 0 456 176"
                role="img"
                aria-label={'Monthly net benefit from ' + rm(-a.setup) + ' to ' + rm(f.net)}
              >
                <defs>
                  <linearGradient id="fill" x2="0" y2="1">
                    <stop stopColor="#ff9f48" stopOpacity=".46" />
                    <stop offset="1" stopColor="#ffeddd" stopOpacity=".12" />
                  </linearGradient>
                </defs>
                {points.map(([x], i) => (
                  <line key={i} x1={x} x2={x} y1={10} y2={166} stroke="#f3efe8" />
                ))}
                <polygon points={[[12, 166], ...points, [444, 166]].join(' ')} fill="url(#fill)" />
                <line x1={12} x2={444} y1={y(0)} y2={y(0)} stroke="#a79b8d" strokeDasharray="4 4" />
                <text x="14" y={y(0) - 4} fontSize="11" fill="#766554">
                  RM 0
                </text>
                <polyline points={points.join(' ')} fill="none" stroke="#ed5918" strokeWidth="3" />
                {points.map(([x, cy], i) => (
                  <circle key={i} cx={x} cy={cy} r={i % 3 === 0 ? 4 : 2} fill="#ed5918">
                    <title>
                      Month {i} · {rm(sales[i])}
                    </title>
                  </circle>
                ))}
              </svg>
              <div className="between row">
                {[0, 3, 6, 9, 12].map((i) => (
                  <span key={i}>M{i}</span>
                ))}
              </div>
            </div>
            <div className="pair">
              <span>Month 0 · Setup</span>
              <b>{rm(-a.setup)}</b>
            </div>
            <div className="pair">
              <span>Monthly cash contribution after costs</span>
              <b>{rm(f.cash)}</b>
            </div>
            <div className="pair">
              <span>Break-even lift by month 12</span>
              <b>{rate(f.breakEven)}</b>
            </div>
          </Group>
          <Group title="How to read this model" icon={Wallet}>
            <p>
              {f.volume.toLocaleString()} eligible orders/month × {a.lift} percentage points of lift
              = {Math.round(f.units).toLocaleString()} extra add-ons/month. Lift includes unprompted
              orders. Each month uses 30 days.
            </p>
            <p>
              This is a scenario, separate from the synthetic benchmark. Validate demand, margin and
              substitution in a controlled pilot.
            </p>
            <a href={repo + 'docs/PROPOSAL.md'} target="_blank" rel="noreferrer">
              Read the commercial proposal <ArrowUpRight size={16} />
            </a>
          </Group>
        </div>
      </div>
      <Pilot a={a} />
    </>
  )
}
function Pilot({ a }) {
  const [plan, change] = useState({ daily: 250, sd: 6, design: 1 })
  const { target, available, hurdle, expected } = pilot(a, plan)
  return (
    <section className="panel pilot">
      <h2>
        <FlaskConical />
        Pilot feasibility
      </h2>
      <p>
        12 pilot outlets · 56 days · three equal arms. Estimate whether Float can clear the cost of
        rollout versus current checkout. The fixed suggestion comparison needs its own power
        analysis.
      </p>
      <div className="planning">
        {[
          ['daily', 'Daily sessions per pilot store', 50, 500, 10],
          ['sd', 'Session margin SD (RM)', 1, 15, 0.5],
          ['design', 'Design effect', 1, 4, 0.1],
        ].map(([k, name, min, max, step]) => (
          <label className="slider" key={k}>
            <span className="row between">
              {name}
              <b>{plan[k]}</b>
            </span>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              aria-label={name}
              value={plan[k]}
              onChange={(e) => change({ ...plan, [k]: +e.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="pilotResult">
        <strong>
          {!target
            ? 'Below the investment hurdle'
            : target <= available
              ? 'Enough sessions in this scenario'
              : 'More sessions needed'}
        </strong>
        <p>
          {money(expected, 3)} expected extra contribution per session against a {money(hurdle, 3)}{' '}
          cost hurdle.{' '}
          {target
            ? target.toLocaleString() +
              ' sessions needed per arm, with ' +
              available.toLocaleString() +
              ' available.'
            : 'The assumed effect cannot cover the cost.'}
        </p>
      </div>
      <small>
        Illustrative normal approximation · two-sided 95% interval · 80% power. Design effect
        inflates sample size for dependence. Verify assumptions with pre-trial data.
      </small>
    </section>
  )
}
export function Benchmarks() {
  return (
    <>
      <Head
        title="Benchmarks"
        sub="A frozen test run on 10,000 simulated baskets. No live sales data."
      >
        <a className="outline" target="_blank" rel="noreferrer" href={repo + 'bench/README.md'}>
          Methodology
          <ArrowUpRight />
        </a>
      </Head>
      <div className="stats">
        <Stat
          label="Margin vs static"
          value={'+' + pct(r.agentGain / r.baselineGain - 1)}
          caption="Relative · per simulated basket"
        />
        <Stat
          label="Offer coverage"
          value={pct(r.coverage)}
          caption={r.prompts.toLocaleString() + ' offers / 10,000 baskets'}
        />
        <Stat label="Lift error" value={pp(r.liftMae)} caption="Mean absolute error" />
        <Stat
          label="P95 latency"
          value={Math.round(r.p95Ms * 1000) + ' µs'}
          caption="Local agent only · warm Node"
        />
      </div>
      <div className="columns reports">
        <Group title="Decision value" icon={TrendingUp}>
          <p>Mean incremental contribution per basket, including abstentions. Higher is better.</p>
          {[
            [r.baselineGain, 'Static priority'],
            [r.agentGain, 'Float agent'],
            [r.oracleGain, 'Perfect foresight'],
          ].map(([v, k]) => (
            <div key={k} className="barRow">
              <span>{k}</span>
              <div className="track">
                <div
                  style={{
                    width: pct(v / r.oracleGain),
                    background: v === r.agentGain ? 'var(--accent)' : '#e6ded5',
                  }}
                />
              </div>
              <b>{money(v, 3)}</b>
            </div>
          ))}
          <p>
            95% paired interval for the agent advantage over static priority:{' '}
            {r.delta95.map((x) => money(x, 3)).join(' to ')}. This reflects simulated sampling error
            only.
          </p>
        </Group>
        <Group
          title="Prediction quality"
          icon={ChartColumn}
          rows={[
            ['Accuracy / majority baseline', pct(r.accuracy) + ' / ' + pct(r.majorityAccuracy)],
            ['ROC AUC', r.auc.toFixed(3)],
            ['Brier score / log loss', r.brier.toFixed(4) + ' / ' + r.logLoss.toFixed(4)],
            ['Expected calibration error', pp(r.ece)],
          ]}
        >
          <p>
            At a 50% cutoff every prediction is negative, so recall is zero. The agent uses
            probability differences for ranking. Accuracy alone is misleading.
          </p>
        </Group>
        <Group
          title="Agent behavior"
          icon={Brain}
          rows={[
            ['Optimal action match · feasible cases', pct(r.agreement)],
            ['Constraint compliance', pct(r.safety)],
            ['Correct holds · ' + r.blocked + ' blocked', pct(r.abstention)],
            ['Replanning · ' + r.prompts + ' stockouts', pct(r.replanning)],
            ['Mean confidence · selected', confidence(r.confidence)],
            ['Lift sign calibration error', pp(r.signEce)],
          ]}
        >
          <p>
            High confidence reflects synthetic training assumptions. The model cannot establish real
            causal lift.
          </p>
        </Group>
        <Group
          title="Efficiency & resilience"
          icon={Gauge}
          rows={[
            ['Warm decisions / second', r.opsPerSec.toLocaleString()],
            [
              'P50 / P99 latency',
              [r.p50Ms, r.p99Ms].map((v) => Math.round(v * 1000)).join(' / ') + ' µs',
            ],
            ['Runtime', r.node + ' · ' + r.arch],
            ['Remote calls / decision', '0'],
            [
              'Zero drink lift · agent / static',
              money(r.zeroDrinkLift.agentGain, 3) + ' / ' + money(r.zeroDrinkLift.baselineGain, 3),
            ],
          ]}
        >
          <p>
            Stress case removes the true effect for drinks without retraining. Latency excludes
            rendering and external services.
          </p>
        </Group>
      </div>
    </>
  )
}
export function Activity({ log, replay, clear }) {
  const [confirm, ask] = useState(false)
  const accepted = log.filter((l) => l.result === 'Accepted')
  const shown = log.filter((l) => ['Accepted', 'Declined'].includes(l.result))
  const csv = () =>
    download('float-activity', [
      [
        'UTC',
        'Channel',
        'Period',
        'Basket',
        'Base RM',
        'Limit RM',
        'Busy',
        'Opt out',
        'Out',
        'Pick',
        'Lift',
        'Confidence',
        'Outcome',
        'Final RM',
      ],
      ...log.map(({ time, c, pick, result }) => [
        time,
        c.channel,
        c.period,
        JSON.stringify(c.basket),
        total(c.basket).toFixed(2),
        c.budget,
        c.busy,
        c.optOut,
        c.out.join(' '),
        pick?.id || '',
        pick?.lift ?? '',
        pick?.confidence ?? '',
        result,
        (total(c.basket) + (result === 'Accepted' ? byId[pick.id].price : 0)).toFixed(2),
      ]),
    ])
  return (
    <>
      <Head title="Activity" sub="Your last 100 simulated checkouts, stored in this browser.">
        <div className="row tools">
          <button className="outline" onClick={() => ask(true)} disabled={!log.length}>
            <Trash2 />
            Clear
          </button>
          <button className="outline" onClick={csv} disabled={!log.length}>
            <Download />
            Export CSV
          </button>
        </div>
      </Head>
      {log.length === 0 ? (
        <div className="panel empty">
          <History size={36} />
          <h2>No completed orders yet</h2>
          <p>Preview a suggestion or finish a basket to record a decision.</p>
          <button className="cta" onClick={() => replay()}>
            Open order lab
          </button>
        </div>
      ) : (
        <>
          <div className="stats">
            <Stat label="Completed orders" value={log.length} caption="All recorded outcomes" />
            <Stat label="Offers shown" value={shown.length} caption="Excludes held and skipped" />
            <Stat
              label="Accepted"
              value={shown.length ? pct(accepted.length / shown.length) : '—'}
              caption="Share of shown offers"
            />
            <Stat
              label="Add-on sales"
              value={money(accepted.reduce((s, l) => s + byId[l.pick.id].price, 0))}
              caption="Simulated gross · no causal claim"
            />
          </div>
          <section className="panel">
            <h2>
              <History />
              Order history
            </h2>
            {log.map(({ time, c, pick, result }) => (
              <div className="activity" key={time}>
                <div>
                  <b>
                    {c.channel} · {c.period}
                  </b>
                  <small>{new Date(time).toLocaleString()}</small>
                </div>
                <div>
                  <b>
                    {Object.entries(c.basket)
                      .map(([id, n]) => n + ' × ' + byId[id].name)
                      .join(', ')}
                  </b>
                  <small>{pick ? 'Suggested ' + byId[pick.id].name : 'No offer'}</small>
                </div>
                <b>{result}</b>
                <button className="plain" onClick={() => replay(c)}>
                  <RotateCcw size={15} />
                  Replay
                </button>
              </div>
            ))}
          </section>
        </>
      )}
      {confirm && (
        <Modal title="Clear activity?" close={() => ask(false)}>
          <p>This removes all saved orders in this browser.</p>
          <button
            className="cta"
            onClick={() => {
              clear()
              ask(false)
            }}
          >
            Clear history
          </button>
        </Modal>
      )}
    </>
  )
}
