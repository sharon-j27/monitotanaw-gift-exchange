import { useEffect, useState } from 'react'

export function Alert({ error, ok }) {
  if (!error && !ok) return null
  return <div className={'alert ' + (error ? 'err' : 'ok')}>{error || ok}</div>
}

export function Pager({ data, onPage }) {
  if (!data || data.pages <= 1) return null
  return (
    <div className="pager">
      <button className="btn ghost" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>‹ Prev</button>
      <span>Page {data.page} of {data.pages} · {data.total} records</span>
      <button className="btn ghost" disabled={data.page >= data.pages} onClick={() => onPage(data.page + 1)}>Next ›</button>
    </div>
  )
}

export function Badge({ status }) {
  return <span className={'badge ' + status}>{status === 'locked' ? '🔒 locked' : 'open'}</span>
}

const GRADS = [
  ['#6aa5ff', '#4b6fe8'], ['#c78bff', '#8f5cf0'], ['#ffb56b', '#f08a4b'],
  ['#ff8fb1', '#e8588a'], ['#5fd3b0', '#2fa88a'], ['#7fd0ff', '#3b9be0'],
]

// Round colored initial, like a profile picture. Same name = same color.
export function Avatar({ name = '?' }) {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % GRADS.length
  const [a, b] = GRADS[h]
  return <div className="avatar" style={{ background: `linear-gradient(135deg,${a},${b})` }}>{name.charAt(0).toUpperCase()}</div>
}

// Navy hero banner with snowy dots
export function Banner({ title, text, deco = '🎄🎁', children }) {
  return (
    <div className="banner">
      <h2>{title}</h2>
      <p>{text}</p>
      {children}
      <div className="deco">{deco}</div>
    </div>
  )
}

export const peso = (n) => '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })

export function useHash() {
  const [h, setH] = useState(window.location.hash || '#/')
  useEffect(() => {
    const f = () => setH(window.location.hash || '#/')
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return h
}