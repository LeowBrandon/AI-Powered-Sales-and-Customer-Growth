import React, { useState } from 'react'
import {
  ArrowRight,
  Check,
  ChevronRight,
  ChevronDown,
  ShoppingBag,
  Sun,
  Store,
  RotateCcw,
  SlidersHorizontal,
  Plus,
  Minus,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Coins,
  GitBranch,
  ListOrdered,
  CirclePause,
  Shuffle,
  ShoppingBasket,
  Timer,
  CheckCircle2,
} from 'lucide-react'
import { items, defaultContext, byId, extras, quantity, total } from './catalog'
import { decide } from './agent'
import { Food, Select, Tip, money, confidence, pct, pp, Modal } from './ui'

const scenarios = [
  ['Classic lunch', 'A burger and fries, dine-in', {}],
  ['Float sold out', 'Watch the agent replan around a stockout', { out: ['float'] }],
  [
    'Afternoon for two',
    'A shared meal with drinks',
    { basket: { chicken: 2, rb: 2 }, period: 'Afternoon' },
  ],
  [
    'Dinner delivery',
    'A coney with no sides',
    { basket: { coney: 1 }, period: 'Dinner', channel: 'Delivery' },
  ],
  [
    'Kitchen rush',
    'Takeaway, maximum 30 seconds of prep',
    { basket: { chicken: 1 }, busy: true, channel: 'Takeaway' },
  ],
  ['Tight budget', 'Only RM 3 available for an extra', { budget: 3 }],
]
function Counter({ item, n, change }) {
  return (
    <div className="stepper row">
      <button aria-label={'Remove one ' + item.name} onClick={() => change(-1)}>
        <Minus />
      </button>
      <strong>{n}</strong>
      <button aria-label={'Add one ' + item.name} disabled={n >= 9} onClick={() => change(1)}>
        <Plus />
      </button>
    </div>
  )
}
function Builder({ c, set, open, category, filter }) {
  const basket = c.basket
  const count = quantity(basket)
  function change(id, d) {
    const next = { ...basket, [id]: (basket[id] || 0) + d }
    if (!next[id]) delete next[id]
    set({ basket: next })
  }
  return (
    <section className="panel builder">
      <div className="between row sectionTitle">
        <h2>
          <ShoppingBag />
          Order builder
        </h2>
        <button
          className="plain"
          onClick={() => {
            set({ basket: {} })
            filter('All')
          }}
          disabled={!count}
        >
          <RotateCcw size={15} />
          Clear basket
        </button>
      </div>
      <div className="row selectors">
        <Select
          label="Channel"
          value={c.channel}
          onChange={(channel) => set({ channel })}
          icon={Store}
          options={['Dine-in', 'Takeaway', 'Delivery']}
        />
        <Select
          label="Daypart"
          value={c.period}
          onChange={(period) => set({ period })}
          icon={Sun}
          options={['Lunch', 'Afternoon', 'Dinner']}
        />
      </div>
      <div className="tabs row">
        {['All', 'Mains', 'Sides', 'Drinks', 'Desserts'].map((cat) => (
          <button aria-pressed={cat === category} key={cat} onClick={() => filter(cat)}>
            {cat}
          </button>
        ))}
      </div>
      <div className="menu">
        {items
          .filter((i) => category === 'All' || category === i.category)
          .map((i) => {
            const n = basket[i.id],
              out = c.out.includes(i.id)
            return (
              <div className={'tile ' + (n ? 'chosen' : '') + (out ? ' sold' : '')} key={i.id}>
                <button
                  className="add"
                  onClick={() => change(i.id, 1)}
                  disabled={out || n === 9}
                >
                  <Food id={i.id} />
                  <span className="visuallyHidden">Add </span>
                  <strong>{i.name}</strong>
                  <small>{money(i.price)}</small>
                  {!n && !out && (
                    <span className="plus">
                      <Plus />
                    </span>
                  )}
                  {out && <span className="out">Sold out</span>}
                </button>
                {n && <Counter n={n} item={i} change={(d) => change(i.id, d)} />}
              </div>
            )
          })}
      </div>
      <button className="basket row between" disabled={!count} onClick={() => open('Basket')}>
        <span className="row">
          <ShoppingBasket /> Basket <span className="count">{count}</span>
        </span>
        <span className="row">
          {money(total(basket))}
          <ChevronRight size={18} />
        </span>
      </button>
    </section>
  )
}
function Disclosure({ icon: Icon, title, children }) {
  return (
    <details>
      <summary>
        <Icon size={18} />
        {title}
        <ChevronDown size={17} />
      </summary>
      {children}
    </details>
  )
}
function Decision({ decision, c, open, record }) {
  const { pick: p, ranked, trace, rejected, reason } = decision
  const item = p && byId[p.id]
  const all = [...ranked.filter((r) => !r.gate), ...rejected].sort((a, b) => b.gain - a.gain)
  const skipped = trace.filter((t) => t.tool === 'Replan').length
  const hint = c.busy ? '30s prep limit' : 'Standard prep'
  return (
    <section id="decision" tabIndex={-1} className="panel decision" aria-label="Recommendation">
      <div className="row between sectionTitle">
        <h2>
          <Sparkles />
          Growth agent
        </h2>
        <span className="live">
          <i />
          Live
        </span>
      </div>
      <div aria-live="polite">
        {p ? (
          <div className={'hero ' + (p.id === 'float' ? 'signature' : '')} key={p.id}>
            <div className="sunburst" />
            <div className="bubbles" />
            <div className="heroArt">
              <Food id={p.id} hero />
            </div>
            <div className="heroText">
              <span className="eyebrow">
                <Sparkles size={14} fill="currentColor" />
                Top pick
              </span>
              <h3>{item.name}</h3>
              <div className="heroPrice">+ {money(item.price)}</div>
              <button className="cta" onClick={() => open('Offer preview')}>
                Preview offer <ArrowRight size={17} />
              </button>
            </div>
          </div>
        ) : (
          <div className="hold">
            <CirclePause size={32} />
            <h3>No offer</h3>
            <p>{reason}</p>
            {quantity(c.basket) > 0 && (
              <button className="outline" onClick={() => record('Held')}>
                Log decision
                <Check size={16} />
              </button>
            )}
          </div>
        )}
      </div>
      {p && (
        <>
          <div className="metrics">
            <div>
              <span>
                <TrendingUp />
                Uplift
                <Tip>Estimated increase in add-on purchase probability in percentage points.</Tip>
              </span>
              <strong>+{pp(p.lift)}</strong>
            </div>
            <div>
              <span>
                <Coins />
                Extra margin
                <Tip>Predicted lift × unit contribution. Expected incremental RM per offer.</Tip>
              </span>
              <strong>{money(p.gain)}</strong>
            </div>
            <div>
              <span>
                <ShieldCheck />
                Confidence
                <Tip>
                  Model support for a positive effect under synthetic assumptions. This is different
                  from purchase probability.
                </Tip>
              </span>
              <strong>{confidence(p.confidence)}</strong>
            </div>
          </div>
          <div className="explanation">
            <h3>Why this pairing?</h3>
            <p>
              {skipped > 0
                ? 'After ' + skipped + ' failed check' + (skipped > 1 ? 's' : '') + ', '
                : ''}
              {skipped ? 'the' : 'The'} basket has no{' '}
              {{ Drinks: 'drink', Sides: 'side', Desserts: 'dessert' }[item.category]}. {item.name}{' '}
              has the highest expected extra margin among qualifying options for this{' '}
              {c.period.toLowerCase()} order.
            </p>
            <div className="row checks">
              <span>
                <CheckCircle2 />
                In stock
              </span>
              <span>
                <Timer />
                {item.seconds}s prep
              </span>
              <span>
                <CheckCircle2 />
                Within {money(c.budget, 0)}
              </span>
            </div>
          </div>
          <div className="probability">
            <h3>
              Purchase probability
              <Tip>
                Estimated chance of the customer buying this item. Both predictions come from
                simulated data.
              </Tip>
            </h3>
            {[
              [p.base, 'Without offer'],
              [p.prob, 'With offer'],
            ].map(([v, label]) => (
              <div className="barRow" key={label}>
                <span>{label}</span>
                <div className="track">
                  <div style={{ width: pct(v) }} />
                </div>
                <b>{pct(v)}</b>
              </div>
            ))}
          </div>
        </>
      )}
      {!p && (
        <p className="note">
          {hint} · {money(c.budget, 0)} limit · {c.out.length} sold out {c.optOut && '· Opted out'}
        </p>
      )}
      {all.length > 0 && (
        <Disclosure icon={ListOrdered} title={'Compare options (' + all.length + ')'}>
          <div className="comparison">
            {all.map((r) => (
              <div className="row" key={r.id}>
                <Food id={r.id} />
                <div>
                  <strong>{byId[r.id].name}</strong>
                  <small>{r.reason || (p?.id === r.id ? 'Top pick' : 'Eligible')}</small>
                </div>
                <div>
                  {money(r.gain)}
                  <small>{pp(r.lift)} lift</small>
                </div>
              </div>
            ))}
          </div>
        </Disclosure>
      )}
      <Disclosure icon={GitBranch} title="Decision trace">
        <ol>
          {trace.map(({ tool, message }, i) => (
            <li key={i}>
              <b>{tool}</b> · {message}
            </li>
          ))}
        </ol>
      </Disclosure>
      <p className="footnote">Estimates use simulated orders and illustrative prices.</p>
    </section>
  )
}
function Settings({ c, set, close }) {
  return (
    <>
      <p>Changes apply immediately to this simulated order.</p>
      <label className="between row">
        <b>Maximum add-on price</b>
        <b>{money(c.budget, 0)}</b>
      </label>
      <input
        type="range"
        min="0"
        max="15"
        value={c.budget}
        aria-label="Maximum add-on price"
        onChange={(e) => set({ budget: +e.target.value })}
      />
      {Object.entries({
        busy: 'Busy kitchen · 30s prep limit',
        optOut: 'Customer opted out of offers',
      }).map(([k, s]) => (
        <label key={k} className="switch">
          <input type="checkbox" checked={c[k]} onChange={(e) => set({ [k]: e.target.checked })} />
          {s}
        </label>
      ))}
      <h3>Sold out for add-ons</h3>
      <p>Existing items stay in the basket. Remove an item before marking it sold out.</p>
      <div className="stocks">
        {extras.map((i) => (
          <label key={i.id}>
            <input
              type="checkbox"
              disabled={!!c.basket[i.id]}
              checked={c.out.includes(i.id)}
              onChange={(e) =>
                set({ out: e.target.checked ? [...c.out, i.id] : c.out.filter((v) => v !== i.id) })
              }
            />
            {i.name}
          </label>
        ))}
      </div>
      <div className="row between">
        <button
          className="plain"
          onClick={() => set({ budget: 10, out: [], busy: false, optOut: false })}
        >
          Restore defaults
        </button>
        <button className="cta" onClick={close}>
          Done
          <Check size={16} />
        </button>
      </div>
    </>
  )
}
function Preview({ item, c, record }) {
  const [ms, language] = useState(false)
  return (
    <div className="preview">
      <div className="tabs row">
        {['English', 'Bahasa Melayu'].map((s, i) => (
          <button key={s} aria-pressed={ms === !!i} onClick={() => language(!!i)}>
            {s}
          </button>
        ))}
      </div>
      <div className="hero">
        <div className="sunburst" />
        <Food hero id={item.id} />
      </div>
      <div lang={ms ? 'ms' : 'en'}>
        <h2>
          {ms ? 'Tambah ' : 'Add '}
          {item.name}
          {ms ? ' untuk ' : ' for '}
          {money(item.price)}?
        </h2>
        <p>
          {ms ? 'Jumlah baharu' : 'New order total'} · {money(total(c.basket) + item.price)}
        </p>
        <button className="cta" onClick={() => record('Accepted')}>
          {ms ? 'Ya, tambah' : 'Yes, add it'}
          <Plus size={18} />
        </button>
        <button className="plain" onClick={() => record('Declined')}>
          {ms ? 'Tidak, terima kasih' : 'No, thanks'}
        </button>
      </div>
      <small>Simulated checkout · saves one outcome in Activity and ends this order.</small>
    </div>
  )
}
export function Lab({ c, update, save }) {
  const [modal, open] = useState(''),
    [category, filter] = useState('All')
  const set = (patch) => update({ ...c, ...patch })
  const close = () => open('')
  const decision = decide(c)
  const { pick } = decision
  function load(opts) {
    update({ ...defaultContext, ...opts })
    filter('All')
    close()
  }
  function record(result) {
    save({ c, pick, result, time: new Date().toISOString() })
    load({ basket: {}, busy: c.busy, out: c.out, period: c.period, channel: c.channel })
  }
  const altered = c.budget !== 10 || c.busy || c.optOut || c.out.length > 0
  return (
    <>
      <div className="pageTitle between row">
        <div>
          <h1>Order lab</h1>
          <p>Build a basket and let the agent find the best full-price add-on.</p>
        </div>
        <div className="row tools">
          <button className="outline" onClick={() => open('Load scenario')}>
            <Shuffle />
            Scenarios
          </button>
          <button
            className={'outline ' + (altered ? 'highlight' : '')}
            onClick={() => open('Constraints')}
          >
            <SlidersHorizontal />
            Constraints{altered && <i />}
          </button>
        </div>
      </div>
      <div className="columns lab">
        <div className="buildArea">
          <Builder {...{ c, set, open, category, filter }} />
          <button
            className="jump"
            onClick={() => {
              const el = document.getElementById('decision')
              el.focus()
              el.scrollIntoView({ block: 'start' })
            }}
          >
            <Sparkles size={17} /> {pick ? byId[pick.id].name : 'No offer'}{' '}
            <span>
              View decision <ChevronDown size={16} />
            </span>
          </button>
        </div>
        <Decision {...{ decision, c, open, record }} />
      </div>
      {modal && (
        <Modal title={modal} close={close}>
          {modal === 'Load scenario' && (
            <>
              <p>Replace the current basket and constraints with a sample order.</p>
              {scenarios.map(([s, d, opts]) => (
                <button className="scenario" key={s} onClick={() => load(opts)}>
                  <div>
                    {s}
                    <small>{d}</small>
                  </div>
                  <ChevronRight size={18} />
                </button>
              ))}
            </>
          )}
          {modal === 'Constraints' && <Settings {...{ c, set, close }} />}
          {modal === 'Offer preview' && pick && <Preview item={byId[pick.id]} {...{ c, record }} />}
          {modal === 'Basket' && (
            <>
              {Object.entries(c.basket).map(([id, n]) => (
                <div key={id} className="row line">
                  <Food id={id} />
                  <b>
                    {n} × {byId[id].name}
                  </b>
                  <strong>{money(n * byId[id].price)}</strong>
                </div>
              ))}
              <div className="between row">
                <h3>Total</h3>
                <h3>{money(total(c.basket))}</h3>
              </div>
              <div className="row between">
                <button className="plain" onClick={close}>
                  Edit basket
                </button>
                <button className="cta" onClick={() => record(pick ? 'Skipped' : 'Held')}>
                  Finish without offer
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </>
  )
}
