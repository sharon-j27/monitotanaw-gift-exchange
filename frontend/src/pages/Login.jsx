import { useState } from 'react'
import { api } from '../api'
import { Alert, Banner } from '../components'

const EyeIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

const EyeOffIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17.9 17.9A10.9 10.9 0 0 1 12 19c-6.4 0-10-7-10-7a18.7 18.7 0 0 1 4.1-5.1" />
    <path d="M9.9 5.2A9.9 9.9 0 0 1 12 5c6.4 0 10 7 10 7a18.5 18.5 0 0 1-2.2 3.2" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    <path d="M2 2l20 20" />
  </svg>
)

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const r = await api.post('login.php', { username, password })
      onLogin(r.user)
    } catch (err) { setError(err.message) }
    setBusy(false)
  }

  return (
    <div className="login">
      <div className="card">
        <Banner
  title={<>MonitoTanaw<small className="sub">gift-exchange</small></>}
  text="Draw names fairly. Keep wish lists private."
  deco="🎄🎁"
/>
        <Alert error={error} />
        <form onSubmit={submit}>
          <label>Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
          </label>
          <label>Password
            <div className="pw">
              <input
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="eye"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Hide password' : 'Show password'}
                title={show ? 'Hide password' : 'Show password'}
              >
                {show ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </label>
          <button className="btn" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>
        <div className="demo">
          <p className="muted small">Demo accounts (sample data). Tap one to fill the form:</p>
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => { setUsername('sharon'); setPassword('organizer@123') }}>
              Organizer<br /><span className="small">sharonj / organizer@123</span>
            </button>
            <button type="button" className="btn ghost" onClick={() => { setUsername('shaira'); setPassword('participant@123') }}>
              Participant<br /><span className="small">shaira / participant@123</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}