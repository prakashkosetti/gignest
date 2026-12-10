import {useContext, useEffect, useState} from 'react'
import {Link} from 'react-router'
import {apiFetch, getErrorMessage} from '../api'
import {AppContext} from '../App'
import {dateText, ErrorBox} from './Shared'
import './reviews.css'

export const Stars = ({value}) => (
  <span className="stars" aria-label={`${value} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map(n => <span key={n} className={n <= Math.round(value) ? 'on' : ''}>★</span>)}
  </span>
)

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']

function StarPicker({value, onChange}) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <div className="picker" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map(n => (
        <button type="button" key={n} role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className={n <= shown ? 'on' : ''} onMouseEnter={() => setHover(n)} onFocus={() => setHover(n)} onBlur={() => setHover(0)} onClick={() => onChange(n)}>★</button>
      ))}
      <span className="picker-label">{LABELS[shown]}</span>
    </div>
  )
}

// onStats lets the gig page update its star average without reloading.
export default function Reviews({gigId, ownerName, onStats}) {
  const {user, toast} = useContext(AppContext)
  const [list, setList] = useState(null)       // null = still loading
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    const res = await apiFetch(`/api/gigs/${gigId}/reviews/`)
    const data = await res.json().catch(() => null)
    if (res.ok) { setList(data.results); onStats?.({rating: data.average, total: data.count || undefined}) }
    else setList([])
  }
  useEffect(() => { load() }, [gigId, user])   // eslint-disable-line react-hooks/exhaustive-deps

  const mine = list?.find(r => r.mine)
  const isOwner = user && user.username === ownerName
  const startEdit = () => { setRating(mine.rating); setComment(mine.comment); setEditing(true) }

  const submit = async e => {
    e.preventDefault()
    if (!rating) { setError('Please tap a star rating first.'); return }
    setError(''); setBusy(true)
    const res = await apiFetch(`/api/gigs/${gigId}/reviews/`, {method: 'POST', body: JSON.stringify({rating, comment: comment.trim()})})
    const data = await res.json().catch(() => null)
    setBusy(false)
    if (!res.ok) { setError(getErrorMessage(data)); return }
    toast(mine ? 'Review updated ✏️' : 'Thanks for your review! ⭐')
    setEditing(false); setRating(0); setComment('')
    await load()
  }

  const remove = async () => {
    await apiFetch(`/api/gigs/${gigId}/reviews/`, {method: 'DELETE'})
    toast('Review deleted')
    await load()
  }

  const average = list?.length ? list.reduce((n, r) => n + r.rating, 0) / list.length : 0
  const counts = [5, 4, 3, 2, 1].map(s => [s, list?.filter(r => r.rating === s).length || 0])

  return (
    <section className="reviews">
      <h2>Reviews {list?.length > 0 && <span className="muted">({list.length})</span>}</h2>

      {list?.length > 0 && (
        <div className="summary-row">
          <div className="big-avg"><b>{average.toFixed(1)}</b><Stars value={average} /><small>{list.length} review{list.length > 1 ? 's' : ''}</small></div>
          <div className="bars">
            {counts.map(([s, c]) => <div key={s} className="bar"><span>{s}★</span><div><i style={{width: `${(c / list.length) * 100}%`}} /></div><span>{c}</span></div>)}
          </div>
        </div>
      )}

      {!user ? <p className="review-note"><Link to="/login">Log in</Link> to rate this gig and leave a comment.</p>
        : isOwner ? <p className="review-note">This is your gig, so you can’t review it.</p>
        : (!mine || editing) ? (
          <form className="review-form" onSubmit={submit}>
            <h3>{editing ? 'Edit your review' : 'Rate this gig'}</h3>
            <StarPicker value={rating} onChange={v => { setRating(v); setError('') }} />
            <textarea rows="3" maxLength={1000} value={comment} onChange={e => setComment(e.target.value)} placeholder="Share what went well (optional)" />
            <div className="review-foot"><small className="muted">{comment.length}/1000</small>
              <span>{editing && <button type="button" className="btn ghost" onClick={() => { setEditing(false); setError('') }}>Cancel</button>} <button className="btn" disabled={busy}>{busy ? 'Saving…' : editing ? 'Update review' : 'Submit review'}</button></span>
            </div>
            <ErrorBox text={error} />
          </form>
        ) : null}

      {list === null ? <p className="muted">Loading reviews…</p> : list.length === 0 ? <p className="empty">No reviews yet. Be the first to rate this gig!</p> : (
        <ul className="review-list">
          {list.map(r => (
            <li key={r.id} className={r.mine ? 'mine' : ''}>
              <div className="who-row"><span className="avatar">{r.username[0].toUpperCase()}</span><b>{r.username}</b>{r.verified && <span className="verified">✔ Verified buyer</span>}{r.mine && <span className="you">You</span>}<span className="muted date">{dateText(r.created_at)}</span></div>
              <Stars value={r.rating} />
              {r.comment && <p>{r.comment}</p>}
              {r.mine && !editing && <div className="mine-actions"><button className="link-demo" onClick={startEdit}>Edit</button><button className="link-btn" onClick={remove}>Delete</button></div>}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}