import { useEffect, useState } from 'react'
import { api, setUnauthorizedHandler } from './api'
import { useHash, Avatar } from './components'
import Login from './pages/Login'
import OrganizerHome from './pages/OrganizerHome'
import GroupDetail from './pages/GroupDetail'
import ParticipantHome from './pages/ParticipantHome'
import ParticipantGroup from './pages/ParticipantGroup'

export default function App() {
  const [user, setUser] = useState(undefined) // undefined = checking, null = logged out
  const hash = useHash()

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    api.get('login.php').then((r) => setUser(r.user)).catch(() => setUser(null))
  }, [])

  async function logout() {
    try { await api.del('login.php') } catch { /* ignore */ }
    setUser(null)
    window.location.hash = '#/'
  }

  if (user === undefined) return <div className="center muted">Loading…</div>
  if (!user) return <Login onLogin={setUser} />

  const parts = hash.replace('#/', '').split('/')
  let page
  if (user.role === 'organizer') {
    page = parts[0] === 'group' && parts[1] ? <GroupDetail id={parts[1]} /> : <OrganizerHome />
  } else {
    page = parts[0] === 'my' && parts[1] ? <ParticipantGroup id={parts[1]} /> : <ParticipantHome />
  }

  return (
    <>
      <header className="top">
        <a className="brand" href="#/">🎁 MonitoTanaw</a>
        <div className="who">
          <span>{user.name} · {user.role}</span>
          <Avatar name={user.name} />
          <button className="btn ghost" onClick={logout}>Log out</button>
        </div>
      </header>
      <main className="wrap">{page}</main>
    </>
  )
}