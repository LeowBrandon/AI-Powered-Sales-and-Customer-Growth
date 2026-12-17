import React, { useRef, useEffect } from 'react'
import { X, ChevronDown, Info } from 'lucide-react'
import { byId } from './catalog'
export const money = (v, d = 2) =>
  (v < 0 && Math.abs(v) >= 0.5 * 10 ** -d ? '−' : '') +
  'RM ' +
  Math.abs(v).toLocaleString('en-MY', { minimumFractionDigits: d, maximumFractionDigits: d })
export const pct = (v, d = 1) => (v * 100).toFixed(d) + '%'
export const pp = (v) => (v * 100).toFixed(1) + ' pp'
export const confidence = (v) => (v > 0.999 ? '>99.9%' : pct(v))
export function Food({ id, hero = false }) {
  if (hero && id === 'float') return <img className="float" src="/assets/float.webp" alt="" />
  const i = byId[id].index
  // Align each viewport to its individual cell in the generated menu atlas.
  return (
    <span
      aria-hidden="true"
      className="food"
      style={{
        backgroundPosition: (i % 3) * 50 + '% ' + [0, 47.7, 100][Math.floor(i / 3)] + '%',
        clipPath: i >= 6 ? 'inset(0)' : i >= 3 ? 'inset(2% 0 1%)' : 'inset(0 0 6%)',
      }}
    />
  )
}
export function Modal({ title, close, children }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <div className="row between">
          <h2>{title}</h2>
          <button className="iconBtn" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Tip({ children }) {
  return (
    <span className="tip">
      <button aria-label={children} type="button">
        <Info size={14} />
      </button>
      <span role="tooltip">{children}</span>
    </span>
  )
}
export function Select({ label, icon: Icon, options, value, onChange }) {
  return (
    <label className="select">
      <Icon size={17} />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  )
}
export function download(name, rows) {
  const url = URL.createObjectURL(
    new Blob(
      [
        rows
          .map((r) => r.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))
          .join('\r\n'),
      ],
      { type: 'text/csv;charset=utf-8' },
    ),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = name + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
