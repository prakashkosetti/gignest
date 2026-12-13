import {useContext, useState} from 'react'
import {Link, useNavigate, useParams} from 'react-router'
import {AppContext} from '../App'
import {useApi} from '../hooks'
import Reviews, {Stars} from '../components/Reviews'
import {GigCard, Loading, LoginBanner, money} from '../components/Shared'
import {apiFetch, getErrorMessage} from '../api'

function Similar({gig}) {
  const {data} = useApi(`/api/gigs/?category=${gig.category}&page_size=5`)
  const list = (data?.results || []).filter(g => g.id !== gig.id && !g.is_featured).slice(0, 3)
  if (!list.length) return null
  return <section><h2>Similar gigs</h2><div className="grid">{list.map(g => <GigCard key={g.id} gig={g} />)}</div></section>
}

export default function GigDetail() {
  const {id} = useParams()
  const {user, addToCart, isFav, toggleFav, toast} = useContext(AppContext)
  const navigate = useNavigate()
  const {loading, ok, status, data: gig} = useApi(`/api/gigs/${id}/?u=${user ? 1 : 0}`)
  const [qty, setQty] = useState(1)
  const [msg, setMsg] = useState('')
  const [stats, setStats] = useState(null)   // live rating after someone reviews


  if (loading) return <Loading />
  if (status === 401) return <LoginBanner text="This is a featured gig. Log in to see it." />
  if (!ok) return <p className="error">That gig does not exist.</p>

  const add = async () => {
    if (!user) { navigate('/login', {state: {from: `/gigs/${id}`}}); return }
    setMsg((await addToCart(gig.id, qty)) ? 'Added to your cart.' : 'Could not add to cart.')
  }
const startChat = async () => {
  if (!user) { navigate('/login', {state: {from: `/gigs/${id}`}}); return }
  const res = await apiFetch('/api/chat/', {method: 'POST', body: JSON.stringify({gig: gig.id})})
  const data = await res.json().catch(() => null)
  if (res.ok) navigate(`/messages/${data.id}`); else setMsg(getErrorMessage(data))
}

  const share = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast('Link copied 🔗') } catch { toast('Could not copy the link', 'bad') }
  }

  return (
    <>
      <article className="detail">
        <img src={gig.imageUrl} alt={gig.title} />
        <div>
          <p className="studio">{gig.studio}</p>
          <h1>{gig.title}</h1>
          <p className="meta"><Stars value={stats?.rating ?? gig.rating} /> {stats?.rating ?? gig.rating} · {stats?.total ?? gig.total_reviews} reviews · <span className={`avail ${gig.availability}`}>{gig.availability}</span></p>
          <dl className="facts">
            <div><dt>Delivery</dt><dd>{gig.delivery_days} days</dd></div>
            <div><dt>Revisions</dt><dd>{gig.revisions}</dd></div>
            <div><dt>One package</dt><dd>{money(gig.price)}</dd></div>
          </dl>
          <p>{gig.description}</p>
          <div className="buy">
            <label>Packages<input type="number" min="1" value={qty} onChange={e => setQty(Math.max(1, Number(e.target.value) || 1))} /></label>
            <button className="btn" onClick={add}>ADD TO CART · {money(gig.price * qty)}</button>
            <button type="button" className="btn ghost" onClick={() => toggleFav(gig)} aria-pressed={isFav(gig.id)}>{isFav(gig.id) ? '♥ Saved' : '♡ Save'}</button>
            <button type="button" className="btn ghost" onClick={share}>🔗 Share</button>
            {user?.user_type !== 'freelancer' && <button type="button" className="btn ghost" onClick={startChat}>💬 Chat with freelancer</button>}
            {msg && <span className="muted">{msg} <Link to="/cart">View cart</Link></span>}
          </div>
        </div>
      </article>
      <Reviews gigId={gig.id} ownerName={gig.freelancer_name} onStats={setStats} />
      <Similar gig={gig} />
    </>
  )
}
