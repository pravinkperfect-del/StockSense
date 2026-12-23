import { useState } from 'react'
import { Boxes, Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { login } from '../auth'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) return setError('Enter your email and password.')
    setBusy(true)
    try {
      await login(email, password)
      onLogin()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="brand login-brand">
          <div className="brand-icon"><Boxes size={24} /></div>
          <div>
            <h2>StockSense</h2>
            <span>SMART INVENTORY</span>
          </div>
        </div>

        <h1>Sign in</h1>
        <p className="login-sub">Manage stock, forecasts and alerts in one place.</p>

        <label>Email</label>
        <div className="login-field">
          <Mail size={16} />
          <input type="email" placeholder="you@company.com" value={email}
            onChange={e => { setEmail(e.target.value); setError('') }} />
        </div>

        <label>Password</label>
        <div className="login-field">
          <Lock size={16} />
          <input type={show ? 'text' : 'password'} placeholder="Enter your password" value={password}
            onChange={e => { setPassword(e.target.value); setError('') }} />
          <button type="button" className="eye-button" onClick={() => setShow(s => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        {error && <div className="login-error" role="alert">{error}</div>}

        <button type="submit" className="primary-button login-submit" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
