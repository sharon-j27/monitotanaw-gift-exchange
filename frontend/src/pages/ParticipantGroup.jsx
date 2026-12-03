import { useEffect, useState } from 'react'
import { api } from '../api'
import { Alert, Badge, Pager, peso } from '../components'

const empty = { id: null, item_name: '', description: '', preferred_color: '', estimated_price: '' }

// One wish-list row (used for my list and for my recipient's list)
function ItemRow({ w, onEdit, onDelete }) {
  const details = [w.description, w.preferred_color, w.estimated_price != null && peso(w.estimated_price)]
    .filter(Boolean)
    .join(' · ')
  return (
    <div className="item">
      <div className="grow">
        <div className="title">{w.item_name}</div>
        <div className="muted small">{details}</div>
      </div>
      {onEdit && (
        <div className="row">
          <button className="btn ghost" onClick={() => onEdit(w)}>Edit</button>
          <button className="btn danger" onClick={() => onDelete(w)}>Delete</button>
        </div>
      )}
    </div>
  )
}

export default function ParticipantGroup({ id }) {
  const [group, setGroup] = useState(null)
  const [draw, setDraw] = useState(null)
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [mine, setMine] = useState(null)
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [tick, setTick] = useState(0)

  const myPid = group ? group.my_participant_id : null

  // 1. The group (budget, date, status, and my participant id)
  useEffect(() => {
    api.get('groups.php?id=' + id)
      .then((r) => setGroup(r.data[0]))
      .catch((e) => setError(e.message))
  }, [id])

  // 2. Who I give to, after the draw
  useEffect(() => {
    if (!group || group.status !== 'locked') return
    api.get('draw.php?group_id=' + id)
      .then(setDraw)
      .catch((e) => setError(e.message))
  }, [group, id])

  // 3. My own wish list
  useEffect(() => {
    if (!myPid) return
    const qs = new URLSearchParams({ participant_id: myPid, page, per_page: 10, ...(q && { q }) })
    api.get('wishlists.php?' + qs)
      .then(setMine)
      .catch((e) => setError(e.message))
  }, [myPid, q, page, tick])

  async function save(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true); setError(''); setOk('')
    const body = {
      item_name: form.item_name,
      description: form.description,
      preferred_color: form.preferred_color,
      estimated_price: form.estimated_price,
    }
    try {
      if (form.id) await api.put('wishlists.php?id=' + form.id, body)
      else await api.post('wishlists.php', { group_id: Number(id), participant_id: myPid, ...body })
      setOk(form.id ? 'Item updated' : 'Item added')
      setForm(null)
      setTick((t) => t + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(err.message) // shown inside the form, right above the Save button
    }
    setBusy(false)
  }

  async function remove(w) {
    if (!window.confirm('Delete "' + w.item_name + '"?')) return
    setError(''); setOk('')
    try {
      await api.del('wishlists.php?id=' + w.id)
      setOk('Item deleted')
      setTick((t) => t + 1)
    } catch (err) { setError(err.message) }
  }

  function openForm(item) {
    setError(''); setOk('')
    setForm(item)
  }

  if (!group) {
    return (
      <>
        <a href="#/">‹ Back</a>
        <Alert error={error} />
        <p className="muted">Loading…</p>
      </>
    )
  }

  return (
    <>
      <a href="#/">‹ Back</a>
      <h2>{group.group_name} <Badge status={group.status} /></h2>
      <p className="muted">{peso(group.budget)} budget · exchange on {group.exchange_date}</p>

      {/* Page-level messages. While the form is open, errors show inside the form instead. */}
      <Alert error={form ? '' : error} ok={ok} />
      {!myPid && (
        <div className="alert err">
          Your participant record was not found. Make sure api/groups.php returns my_participant_id.
        </div>
      )}

      <div className="card">
        <h3>🎁 You are giving a gift to…</h3>
        {group.status !== 'locked' ? (
          <p className="muted">The draw has not been run yet. Check back after your organizer locks the group.</p>
        ) : !draw ? (
          <p className="muted">Loading…</p>
        ) : (
          <>
            <p className="big">{draw.recipient.first_name} {draw.recipient.last_name}</p>
            <h4>Their wish list</h4>
            {draw.wish_list.length === 0 ? (
              <p className="muted">They have not added anything yet.</p>
            ) : (
              <div className="list">
                {draw.wish_list.map((w) => <ItemRow key={w.id} w={w} />)}
              </div>
            )}
          </>
        )}
      </div>

      <div className="row between">
        <h3>My wish list</h3>
        <button className="btn" disabled={!myPid} onClick={() => openForm({ ...empty })}>+ Add item</button>
      </div>

      {form && (
        <form className="card" onSubmit={save}>
          <h3>{form.id ? 'Edit item' : 'New item'}</h3>
          <Alert error={error} />
          <label>Item name
            <input value={form.item_name} onChange={(e) => setForm({ ...form, item_name: e.target.value })} required />
          </label>
          <label>Description
            <input value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <div className="grid2">
            <label>Preferred color
              <input value={form.preferred_color || ''} onChange={(e) => setForm({ ...form, preferred_color: e.target.value })} />
            </label>
            <label>Estimated price (₱)
              <input type="number" min="0" step="0.01" value={form.estimated_price ?? ''} onChange={(e) => setForm({ ...form, estimated_price: e.target.value })} />
            </label>
          </div>
          <div className="row">
            <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
            <button type="button" className="btn ghost" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      <input className="search" placeholder="Search my items…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} />

      {!mine ? (
        <p className="muted">Loading…</p>
      ) : mine.data.length === 0 ? (
        <p className="muted">Your wish list is empty.</p>
      ) : (
        <div className="list">
          {mine.data.map((w) => <ItemRow key={w.id} w={w} onEdit={openForm} onDelete={remove} />)}
        </div>
      )}
      <Pager data={mine} onPage={setPage} />
    </>
  )
}