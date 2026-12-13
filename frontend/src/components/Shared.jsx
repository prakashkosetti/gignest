import {useContext, useEffect, useState} from 'react'
import {Link, NavLink, Navigate, useLocation, useNavigate} from 'react-router'
import {AppContext} from '../App'
import {apiFetch} from '../api'

export const money = n => '₹' + Number(n).toLocaleString('en-IN', {maximumFractionDigits: 2})
export const dateText = iso => new Date(iso).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'})

export const CATEGORIES = ['Design', 'Writing', 'Development', 'Video', 'Translation']
export const STUDIOS = ['PixelPeak Studio', 'Inkwell Collective', 'CodeCraft Labs', 'FrameForge Films', 'Lumen Works', 'Northwind Creative']

export function Navbar() {
  const {user, logout, cartCount} = useContext(AppContext)
  const [open, setOpen] = useState(false)   // the three-bar menu on small screens
  const {pathname} = useLocation()

  useEffect(() => { setOpen(false) }, [pathname])

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

const [unread, setUnread] = useState(0)
useEffect(() => {
  if (!user) { setUnread(0); return }
  let live = true
  const check = () => apiFetch('/api/chat/unread/').then(r => r.ok ? r.json() : null).then(d => { if (live && d) setUnread(d.unread) }).catch(() => {})
  check()
  const t = setInterval(check, 15000)
  return () => { live = false; clearInterval(t) }
}, [user])

  const isFreelancer = user?.user_type === 'freelancer'

  return (
    <header className="nav">
      <button type="button" className={`menu-btn ${open ? 'open' : ''}`} onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="main-menu">
        <span /><span /><span />
      </button>
      <Link to="/" className="brand">GigNest</Link>
      <nav id="main-menu" className={open ? 'open' : ''} onClick={() => setOpen(false)}>
        <NavLink to="/gigs">Gigs</NavLink>
        {user && <NavLink to="/messages">Messages{unread > 0 && <span className="chat-badge">{unread}</span>}</NavLink>}
        {user && !isFreelancer && <NavLink to="/saved">Saved</NavLink>}
        {user && !isFreelancer && <NavLink to="/orders">My orders</NavLink>}
        {isFreelancer && <>
          <NavLink to="/freelancer" end>Dashboard</NavLink>
          <NavLink to="/freelancer/gigs">My gigs</NavLink>
          <NavLink to="/freelancer/orders">Sold items</NavLink>
        </>}
      </nav>
      <div className="nav-end">
        <ThemeToggle />
        {user ? <>
          <Link to="/cart" className="cart-link">Cart <b key={cartCount} className="bump">{cartCount}</b></Link>
          <span className="who">{user.username}</span>
          <button className="btn ghost" onClick={logout}>Log out</button>
        </> : <>
          <Link to="/login" className="btn ghost">Log in</Link>
          <Link to="/register" className="btn">Create account</Link>
        </>}
      </div>
    </header>
  )
}

export function Protected({children, hideFromFreelancers}) {
  const {user} = useContext(AppContext)
  const location = useLocation()
  if (!user) return <Navigate to="/login" state={{from: location.pathname}} replace />
  if (hideFromFreelancers && user.user_type === 'freelancer') return <Navigate to="/freelancer" replace />
  return children
}

export const Status = ({value}) => <span className={`status ${value}`}>{value}</span>

export const LoginBanner = ({text}) => (
  <div className="banner">
    <span>{text}</span>
    <Link to="/login" className="btn small">Log in</Link>
  </div>
)

export const Loading = () => <div className="grid" aria-busy="true">{[0, 1, 2].map(i => <div key={i} className="card skeleton"><div className="sk-img" /><div className="sk-line" /><div className="sk-line short" /></div>)}</div>
export const ErrorBox = ({text}) => text ? <p className="error" role="alert">{text}</p> : null

export function Pager({page, total, onPage}) {
  if (!total || total < 2) return null
  return (
    <div className="pager">
      <button className="btn ghost" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span>Page {page} of {total}</span>
      <button className="btn ghost" disabled={page >= total} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  )
}

export function GigCard({gig}) {
  const {user, isFav, toggleFav, addToCart} = useContext(AppContext)
  const navigate = useNavigate()
  const saved = isFav(gig.id)
  const isFreelancer = user?.user_type === 'freelancer'
  const quickAdd = e => {
    e.preventDefault(); e.stopPropagation()
    if (!user) { navigate('/login', {state: {from: `/gigs/${gig.id}`}}); return }
    addToCart(gig.id, 1)
  }
  const heart = e => { e.preventDefault(); e.stopPropagation(); toggleFav(gig) }
  return (
    <Link to={`/gigs/${gig.id}`} className="card gig-card">
      <div className="img-wrap">
        <img src={gig.imageUrl} alt={gig.title} loading="lazy" />
        {!isFreelancer && (
          <button type="button" className={`heart ${saved ? 'on' : ''}`} onClick={heart} aria-pressed={saved} aria-label={saved ? 'Remove from saved' : 'Save gig'}>{saved ? '♥' : '♡'}</button>
        )}
        <button type="button" className="quick-add" onClick={quickAdd}>+ Quick add</button>
      </div>
      <div className="card-body">
        <p className="studio">{gig.studio}</p>
        <h3>{gig.title}</h3>
        <p className="meta">{gig.delivery_days} days delivery · {gig.revisions} revisions</p>
        <div className="card-foot">
          <b className="price">{money(gig.price)}</b>
          <span className="rating">★ {gig.rating}</span>
          <span className={`avail ${gig.availability}`}>{gig.availability}</span>
        </div>
      </div>
    </Link>
  )
}

// Recently viewed has been removed. Kept as an empty component so pages that still import it don't break.
export function RecentlyViewed() {
  return null
}

// Floating button that appears after scrolling down.
export function BackToTop() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 500)
    window.addEventListener('scroll', onScroll, {passive: true})
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  if (!show) return null
  return <button type="button" className="to-top" aria-label="Back to top" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>↑</button>
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const flip = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('gignest_theme', next) } catch { /* storage blocked */ }
    setTheme(next)
  }
  return <button type="button" className="theme-toggle" onClick={flip} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title="Switch theme">{theme === 'dark' ? '☀️' : '🌙'}</button>
}