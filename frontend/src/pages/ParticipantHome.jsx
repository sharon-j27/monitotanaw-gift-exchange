import { useEffect, useState } from 'react'
import { api } from '../api'
import { Alert, Avatar, Banner, Badge, Pager, peso } from '../components'

export default function ParticipantHome() {
  const [page, setPage] = useState(1)
  const [res, setRes] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('groups.php?page=' + page + '&per_page=10')
      .then(setRes)
      .catch((e) => setError(e.message))
  }, [page])

  return (
    <>
      <Banner
        title="Your gift exchanges"
        text="See who you are giving to and keep your wish list ready."
        deco="🎁✨"
      />

      <Alert error={error} />

      <h3>My groups</h3>
      {!res ? (
        <p className="muted">Loading…</p>
      ) : res.data.length === 0 ? (
        <p className="muted">You have not been added to any group yet.</p>
      ) : (
        <div className="list">
          {res.data.map((g) => (
            <div className="item" key={g.id}>
              <Avatar name={g.group_name} />
              <div className="grow">
                <a className="title" href={'#/my/' + g.id}>{g.group_name}</a> <Badge status={g.status} />
                <div className="muted small">{peso(g.budget)} budget · exchange on {g.exchange_date}</div>
                <div className="muted small">
                  {g.status === 'locked' ? '🎁 Your recipient is ready to view' : '⏳ Waiting for the draw'}
                </div>
              </div>
              <a className="btn ghost" href={'#/my/' + g.id}>Open</a>
            </div>
          ))}
        </div>
      )}
      <Pager data={res} onPage={setPage} />
    </>
  )
}