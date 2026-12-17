import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ChartNoAxesCombined,
  Gauge,
  History,
  ShoppingBag,
  CircleHelp,
  FlaskConical,
  ArrowUpRight,
  CheckCircle2,
  X,
} from 'lucide-react'
import { Lab } from './Lab'
import { Benchmarks, Activity, Impact, repo } from './Reports'
import { defaultContext, byId } from './catalog'
import { assumptions } from './finance'
import { Modal } from './ui'
import { valid } from './agent'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/manrope'
import './styles.css'

const pages = [
  ['Order lab', ShoppingBag, 'lab'],
  ['Impact', ChartNoAxesCombined, 'impact'],
  ['Benchmarks', Gauge, 'benchmarks'],
  ['Activity', History, 'activity'],
]
const key = 'float:activity:v1'
function readLog() {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]')
      .slice(0, 100)
      .filter(
        (l) =>
          l &&
          typeof l.time === 'string' &&
          new Date(l.time).toISOString() === l.time &&
          ['Accepted', 'Declined', 'Skipped', 'Held'].includes(l.result) &&
          valid(l.c) &&
          (l.result === 'Held'
            ? l.pick === null
            : l.pick &&
              Object.hasOwn(byId, l.pick.id) &&
              Number.isFinite(l.pick.lift) &&
              Number.isFinite(l.pick.confidence)),
      )
  } catch {
    return []
  }
}
const getPage = () => pages.find((p) => location.hash === '#' + p[2])?.[2] || 'lab'
function App() {
  const [page, setPage] = useState(getPage)
  const [help, toggle] = useState(false)
  const [c, update] = useState(defaultContext)
  const [a, set] = useState(assumptions)
  const [log, logSet] = useState(readLog)
  const [toast, notify] = useState('')
  useEffect(() => {
    const change = () => {
      setPage(getPage())
      window.scrollTo(0, 0)
      notify('')
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => notify(''), 4200)
      return () => clearTimeout(id)
    }
  }, [toast])
  function store(rows, message) {
    logSet(rows)
    try {
      localStorage.setItem(key, JSON.stringify(rows))
      notify(message)
    } catch {
      notify('Storage unavailable · changes in memory only')
    }
  }
  return (
    <>
      <header>
        <div className="wrap row between">
          <a href="#lab" className="brand">
            <img alt="" src="/mark.svg" />
            Float<span>A&amp;W Malaysia</span>
          </a>
          <nav>
            {pages.map(([name, Icon, id]) => (
              <a key={id} aria-current={id === page ? 'page' : undefined} href={'#' + id}>
                <Icon />
                {name}
              </a>
            ))}
          </nav>
          <div className="row status">
            <span className="demo">
              <FlaskConical size={15} />
              Simulation
            </span>
            <button className="iconBtn" aria-label="How Float works" onClick={() => toggle(true)}>
              <CircleHelp size={20} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {page === 'lab' && (
          <Lab
            c={c}
            update={update}
            save={(row) => store([row, ...log].slice(0, 100), row.result + ' · saved in Activity')}
          />
        )}
        {page === 'impact' && <Impact a={a} set={set} />}
        {page === 'benchmarks' && <Benchmarks />}
        {page === 'activity' && (
          <Activity
            log={log}
            replay={(order) => {
              if (order) update(order)
              location.hash = 'lab'
            }}
            clear={() => store([], 'Activity cleared')}
          />
        )}
      </main>
      <footer className="wrap row between">
        <span>Float · Independent A&amp;W Malaysia concept</span>
        <a href={repo + 'docs/PROPOSAL.md'} target="_blank" rel="noreferrer">
          Business proposal <ArrowUpRight size={15} />
        </a>
      </footer>
      {help && (
        <Modal title="How Float works" close={() => toggle(false)}>
          <p>
            Float is an independent A&amp;W Malaysia growth experiment. All orders, prices, costs
            and responses in this demo are simulated.
          </p>
          <h3>1. Build a basket</h3>
          <p>
            Select a main, choose a channel and change the time of day. Try the sold-out scenario to
            force a new plan.
          </p>
          <h3>2. Inspect the decision</h3>
          <p>
            For each missing category, the agent predicts purchase probability with and without a
            prompt. It seeks at least RM 0.15 in extra contribution and 97.5% model confidence in
            positive lift. It can stay silent.
          </p>
          <h3>3. Simulate checkout</h3>
          <p>
            Preview a single suggestion in English or Bahasa Melayu. Activity saves the last 100
            completed orders locally. Use Impact to test a rollout and Benchmarks to inspect model
            quality.
          </p>
          <button className="cta" onClick={() => toggle(false)}>
            Got it
          </button>
        </Modal>
      )}
      {toast && (
        <div role="status" className="toast">
          <CheckCircle2 size={18} />
          {toast}
          <button className="iconBtn" aria-label="Dismiss" onClick={() => notify('')}>
            <X size={18} />
          </button>
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
