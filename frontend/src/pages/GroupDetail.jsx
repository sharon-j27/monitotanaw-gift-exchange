
import { useEffect, useState } from 'react'
import { api } from '../api'
import { Alert, Avatar, Badge, Pager, peso } from '../components'

const empty = {
  id: null,
  first_name: '',
  last_name: '',
  email: '',
  password: ''
}

export default function GroupDetail({ id }) {
  const [group, setGroup] = useState(null)
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [res, setRes] = useState(null)
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [tick, setTick] = useState(0)

  // NEW: Existing users from database
  const [existingUsers, setExistingUsers] = useState([])

  useEffect(() => {
    api.get('groups.php?id=' + id)
      .then((r) => setGroup(r.data[0]))
      .catch((e) => setError(e.message))
  }, [id, tick])

  useEffect(() => {
    const qs = new URLSearchParams({
      group_id: id,
      page,
      per_page: 10,
      ...(q && { q })
    })

    api.get('participants.php?' + qs)
      .then(setRes)
      .catch((e) => setError(e.message))
  }, [id, q, page, tick])

  const locked = group && group.status === 'locked'

  // UPDATED: Load existing users when opening Add Participant
  async function openForm(f) {
    setError('')
    setOk('')
    setForm(f)

    if (!f.id) {
      try {
        const r = await api.get('users.php?group_id=' + id)
        setExistingUsers(r.data || [])
      } catch (e) {
        setError(e.message)
      }
    }
  }

  // NEW: Select an existing user
  function selectExistingUser(email) {
    const selected = existingUsers.find(
      (u) => u.email === email
    )

    if (!selected) {
      setForm({
        ...form,
        first_name: '',
        last_name: '',
        email: '',
        password: ''
      })
      return
    }

    const parts = (selected.name || '').trim().split(/\s+/)

    setForm({
      ...form,
      first_name: parts.shift() || '',
      last_name: parts.join(' '),
      email: selected.email,
      password: ''
    })
  }

  async function save(e) {
    e.preventDefault()
    if (busy) return

    setBusy(true)
    setError('')
    setOk('')

    try {
      if (form.id) {
        await api.put(
          'participants.php?id=' + form.id,
          {
            first_name: form.first_name,
            last_name: form.last_name
          }
        )
        setOk('Participant updated')
      } else {
        await api.post('participants.php', {
          group_id: Number(id),
          ...form
        })
        setOk('Participant added')
      }

      setForm(null)
      setTick((t) => t + 1)

    } catch (err) {
      setError(err.message)
    }

    setBusy(false)
  }

  async function remove(p) {
    if (!window.confirm(
      'Remove ' + p.first_name + ' ' + p.last_name + '?'
    )) return

    setError('')
    setOk('')

    try {
      await api.del('participants.php?id=' + p.id)
      setOk('Participant removed')
      setTick((t) => t + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  async function runDraw() {
    if (!window.confirm(
      'Lock the group and run the draw? This can only be done once and cannot be undone.'
    )) return

    setError('')
    setOk('')

    try {
      const r = await api.post('draw.php', {
        group_id: Number(id)
      })

      setOk(
        r.message +
        ' Each participant can now see who they are giving to. You cannot see the pairs.'
      )

      setTick((t) => t + 1)

    } catch (err) {
      setError(err.message)
    }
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
      <a href="#/">‹ Back to groups</a>

      <div className="banner" style={{ marginTop: '.8rem' }}>
        <h2>
          {group.group_name} <Badge status={group.status} />
        </h2>

        <p>
          {peso(group.budget)} budget · exchange on {group.exchange_date} · {group.participant_count} participants
        </p>

        {!locked && (
          <button className="btn" onClick={runDraw}>
            🎲 Lock &amp; run draw
          </button>
        )}

        <div className="deco">
          {locked ? '🔒🎁' : '🎄🎁'}
        </div>
      </div>

      <Alert error={form ? '' : error} ok={ok} />

      {locked && (
        <div className="alert ok">
          The draw is done. Names are secret: even you cannot see who drew whom.
        </div>
      )}

      <div className="row between">
        <h3>Participants</h3>

        {!locked && (
          <button
            className="btn ghost"
            onClick={() => openForm({ ...empty })}
          >
            + Add participant
          </button>
        )}
      </div>

      {form && (
        <form className="card" onSubmit={save}>
          <h3>
            {form.id ? 'Edit participant' : 'Add participant'}
          </h3>

          <Alert error={error} />

          <div className="grid2">
            <label>
              First name
              <input
                value={form.first_name}
                onChange={(e) =>
                  setForm({ ...form, first_name: e.target.value })
                }
                required
              />
            </label>

            <label>
              Last name
              <input
                value={form.last_name}
                onChange={(e) =>
                  setForm({ ...form, last_name: e.target.value })
                }
                required
              />
            </label>
          </div>

          {!form.id && (
            <div className="grid2">
              <label>
                Email
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  required
                />
              </label>

              <label>
                Starting password{' '}
                <span className="muted small">
                  (only for a new account)
                </span>

                <input
                  type="password"
                  minLength="6"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
              </label>
            </div>
          )}

          {/* NEW DROPDOWN - BELOW THE ORIGINAL FIELDS */}
          {!form.id && (
            <label>
              Select Existing Participants

              <select
                value={
                  existingUsers.some((u) => u.email === form.email)
                    ? form.email
                    : ''
                }
                onChange={(e) => selectExistingUser(e.target.value)}
              >
                <option value="">
                  -- Select existing participant --
                </option>

                {existingUsers.map((u) => (
                  <option key={u.id} value={u.email}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </label>
          )}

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

      <input
        className="search"
        placeholder="Search participants…"
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setPage(1)
        }}
      />

      {!res ? (
        <p className="muted">Loading…</p>
      ) : res.data.length === 0 ? (
        <p className="muted">No participants yet.</p>
      ) : (
        <div className="list">
          {res.data.map((p) => (
            <div className="item" key={p.id}>
              <Avatar name={p.first_name + ' ' + p.last_name} />

              <div className="grow">
                <div className="title">
                  {p.first_name} {p.last_name}
                </div>

                <div className="muted small">
                  {p.email}
                </div>
              </div>

              {!locked && (
                <div className="row">
                  <button
                    className="btn ghost"
                    onClick={() =>
                      openForm({
                        id: p.id,
                        first_name: p.first_name,
                        last_name: p.last_name
                      })
                    }
                  >
                    Edit
                  </button>

                  <button
                    className="btn danger"
                    onClick={() => remove(p)}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Pager data={res} onPage={setPage} />
    </>
  )
}
