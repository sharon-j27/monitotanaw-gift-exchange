
import { useEffect, useState } from 'react'
import { api } from '../api'
import { Alert, Avatar, Banner, Badge, Pager, peso } from '../components'

const empty = {
  id: null,
  group_name: '',
  budget: '',
  exchange_date: ''
}

// Get today's date using local time
function getToday() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export default function OrganizerHome() {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [res, setRes] = useState(null)
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [tick, setTick] = useState(0)

  const today = getToday()

  useEffect(() => {
    const qs = new URLSearchParams({
      page,
      per_page: 10,
      ...(q && { q }),
      ...(status && { status })
    })

    api.get('groups.php?' + qs)
      .then(setRes)
      .catch((e) => setError(e.message))
  }, [q, status, page, tick])

  function openForm(f) {
    setError('')
    setOk('')
    setForm(f)
  }

  async function save(e) {
    e.preventDefault()

    if (busy) return

    setError('')
    setOk('')

    // Prevent past exchange dates
    if (form.exchange_date < today) {
      setError('Please select today or a future exchange date.')
      return
    }

    setBusy(true)

    const body = {
      group_name: form.group_name,
      budget: form.budget,
      exchange_date: form.exchange_date
    }

    try {
      if (form.id) {
        await api.put('groups.php?id=' + form.id, body)
      } else {
        await api.post('groups.php', body)
      }

      setOk(form.id ? 'Group updated' : 'Group created')
      setForm(null)
      setTick((t) => t + 1)

    } catch (err) {
      setError(err.message)
    }

    setBusy(false)
  }

  async function remove(g) {
    if (!window.confirm(
      'Delete "' + g.group_name + '" and all its participants?'
    )) return

    setError('')
    setOk('')

    try {
      await api.del('groups.php?id=' + g.id)
      setOk('Group deleted')
      setTick((t) => t + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <>
      <Banner
        title="Plan your gift exchange"
        text="Create a group, add people, then run the draw."
      >
        <button
          className="btn new-group-btn"
          onClick={() => openForm({ ...empty })}
        >
          + New group
        </button>
      </Banner>

      <Alert error={form ? '' : error} ok={ok} />

      {form && (
        <form className="card" onSubmit={save}>
          <h3>{form.id ? 'Edit group' : 'New group'}</h3>

          <Alert error={error} />

          <label>
            Group name
            <input
              value={form.group_name}
              onChange={(e) =>
                setForm({ ...form, group_name: e.target.value })
              }
              required
            />
          </label>

          <div className="grid2">
            <label>
              Budget (₱)
              <input
                type="number"
                min="1"
                step="0.01"
                value={form.budget}
                onChange={(e) =>
                  setForm({ ...form, budget: e.target.value })
                }
                required
              />
            </label>

            <label>
              Exchange date
              <input
                type="date"
                min={today}
                value={form.exchange_date}
                onChange={(e) =>
                  setForm({ ...form, exchange_date: e.target.value })
                }
                required
              />
            </label>
          </div>

          <div className="row">
            <button className="btn" disabled={busy}>
              {busy ? 'Saving…' : 'Save'}
            </button>

            <button
              type="button"
              className="btn ghost"
              onClick={() => setForm(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <h3>My groups</h3>

      <div className="row filters">
        <input
          placeholder="Search group name…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(1)
          }}
        />

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All</option>
          <option value="open">Open</option>
          <option value="locked">Locked</option>
        </select>
      </div>

      {!res ? (
        <p className="muted">Loading…</p>
      ) : res.data.length === 0 ? (
        <p className="muted">No groups yet.</p>
      ) : (
        <div className="list">
          {res.data.map((g) => (
            <div className="item" key={g.id}>
              <Avatar name={g.group_name} />

              <div className="grow">
                <a
                  className="title"
                  href={'#/group/' + g.id}
                >
                  {g.group_name}
                </a>

                <Badge status={g.status} />

                <div className="muted small">
                  {peso(g.budget)} · {g.exchange_date} ·
                  {' '}{g.participant_count} participants
                </div>
              </div>

              <div className="row">
                <a
                  className="btn ghost"
                  href={'#/group/' + g.id}
                >
                  Open
                </a>

                {g.status === 'open' && (
                  <button
                    className="btn ghost"
                    onClick={() => openForm({
                      id: g.id,
                      group_name: g.group_name,
                      budget: g.budget,
                      exchange_date: g.exchange_date
                    })}
                  >
                    Edit
                  </button>
                )}

                <button
                  className="btn danger"
                  onClick={() => remove(g)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pager data={res} onPage={setPage} />
    </>
  )
}
