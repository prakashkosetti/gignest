import {useCallback, useEffect, useRef, useState} from 'react'
import {Link, useParams} from 'react-router'
import {apiFetch, getErrorMessage} from '../api'
import {ErrorBox, Loading} from '../components/Shared'

const timeText = iso => new Date(iso).toLocaleString('en-IN', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'})

// All my conversations
export function Inbox() {
  const [state, setState] = useState({loading: true, ok: false, list: []})
  useEffect(() => {
    let live = true
    const load = () => apiFetch('/api/chat/')
      .then(async res => { const data = await res.json().catch(() => []); if (live) setState({loading: false, ok: res.ok, list: res.ok ? data : []}) })
      .catch(() => live && setState(s => ({...s, loading: false})))
    load()
    const t = setInterval(load, 8000)
    return () => { live = false; clearInterval(t) }
  }, [])

  return (
    <section>
      <h1>Messages</h1>
      {state.loading ? <Loading /> : !state.ok ? <p className="error">Could not load your messages.</p> :
        state.list.length === 0
          ? <p className="empty">No conversations yet. Open a gig and tap “Chat with freelancer” to start one. <Link to="/gigs">Browse gigs</Link></p>
          : <ul className="rows">
              {state.list.map(c => (
                <li key={c.id} className="row">
                  <div className="grow">
                    <b>{c.other_user}</b> {c.unread > 0 && <span className="chat-badge">{c.unread}</span>}
                    <p className="meta">{c.last_message || (c.gig_title ? `About: ${c.gig_title}` : 'No messages yet')}</p>
                  </div>
                  <span className="muted">{timeText(c.last_at)}</span>
                  <Link to={`/messages/${c.id}`} className="btn ghost">Open</Link>
                </li>
              ))}
            </ul>}
    </section>
  )
}

// One conversation
export function Chat() {
  const {id} = useParams()
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading')   // loading | ok | error
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const bottom = useRef(null)
  const seen = useRef(0)

  const load = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/chat/${id}/messages/`)
      if (!res.ok) { setStatus('error'); return }
      setData(await res.json()); setStatus('ok')
    } catch { /* network blip: the next poll will try again */ }
  }, [id])

  useEffect(() => {
    load()
    const t = setInterval(load, 4000)   // new messages show up within a few seconds
    return () => clearInterval(t)
  }, [load])

  useEffect(() => {   // scroll down only when there is something new
    const n = data?.messages.length || 0
    if (n > seen.current) bottom.current?.scrollIntoView({behavior: 'smooth', block: 'end'})
    seen.current = n
  }, [data])

  const send = async e => {
    e.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    setSending(true); setError('')
    const res = await apiFetch(`/api/chat/${id}/messages/`, {method: 'POST', body: JSON.stringify({text: body})})
    if (res.ok) { setText(''); await load() } else setError(getErrorMessage(await res.json().catch(() => null)))
    setSending(false)
  }

  if (status === 'loading') return <Loading />
  if (status === 'error') return <p className="error">That conversation does not exist. <Link to="/messages">Back to messages</Link></p>
  const {conversation: c, messages} = data

  return (
    <section className="chat">
      <div className="chat-head">
        <Link to="/messages" className="btn ghost small">← Messages</Link>
        <div>
          <b>{c.other_user}</b>
          {c.gig_id && <p className="meta">About <Link to={`/gigs/${c.gig_id}`}>{c.gig_title}</Link></p>}
        </div>
      </div>
      <div className="chat-log" aria-live="polite">
        {messages.length === 0 && <p className="empty">Say hello 👋</p>}
        {messages.map(m => (
          <div key={m.id} className={`bubble ${m.mine ? 'mine' : 'theirs'}`}>
            <p>{m.text}</p>
            <span>{timeText(m.created_at)}</span>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <ErrorBox text={error} />
      <form className="chat-form" onSubmit={send}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Type a message…" maxLength={2000} aria-label="Message" />
        <button className="btn" disabled={sending || !text.trim()}>Send</button>
      </form>
    </section>
  )
}