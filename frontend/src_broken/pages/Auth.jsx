import {useContext, useState} from 'react'
import {Link, useLocation, useNavigate} from 'react-router'
import {apiFetch, getErrorMessage} from '../api'
import {AppContext} from '../App'
import {ErrorBox} from '../components/Shared'

export function Login() {
  const {login} = useContext(AppContext)
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({username: '', password: ''})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async e => {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      const res = await apiFetch('/api/users/login/', {method: 'POST', body: JSON.stringify(form)})
      const data = await res.json()
      if (res.ok) { login(data); navigate(location.state?.from || '/gigs', {replace: true}) }
      else setError(getErrorMessage(data))
    } catch { setError('Cannot reach the server. Is Django running on port 8000?') }
    setBusy(false)
  }

  return (
    <section className="center-box">
      <h1>Log in</h1>
      <form onSubmit={submit} className="form">
        <label>Username<input value={form.username} onChange={e => setForm({...form, username: e.target.value})} required autoFocus /></label>
        <label>Password<input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required /></label>
        <ErrorBox text={error} />
        <button className="btn" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="muted">New here? <Link to="/register">Create an account</Link></p>
    </section>
  )
}

// Only the four fields Django wants. confirmPassword is checked here and never sent.
const getErrorText = getErrorMessage

export function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({username: '', email: '', password: '', confirmPassword: '', user_type: 'client'})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = key => e => setForm({...form, [key]: e.target.value})

  const submit = async e => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirmPassword) { setError('The two passwords do not match.'); return }
    setBusy(true)
    try {
      const {username, email, password, user_type} = form
      const res = await apiFetch('/api/users/register/', {method: 'POST', body: JSON.stringify({username, email, password, user_type})})
      const data = await res.json()
      if (res.ok) navigate('/login')
      else setError(getErrorText(data))
    } catch { setError('Cannot reach the server. Is Django running on port 8000?') }
    setBusy(false)
  }

  return (
    <section className="center-box">
      <h1>Create your account</h1>
      <form onSubmit={submit} className="form">
        <label>Username<input value={form.username} onChange={set('username')} required /></label>
        <label>Email (optional)<input type="email" value={form.email} onChange={set('email')} /></label>
        <label>Password<input type="password" value={form.password} onChange={set('password')} required /></label>
        <label>Confirm password<input type="password" value={form.confirmPassword} onChange={set('confirmPassword')} required /></label>
        <label>I want to
          <select value={form.user_type} onChange={set('user_type')}>
            <option value="client">Buy gigs (client)</option>
            <option value="freelancer">Sell gigs (freelancer)</option>
          </select>
        </label>
        <ErrorBox text={error} />
        <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
      <p className="muted">Already registered? <Link to="/login">Log in</Link></p>
    </section>
  )
}
