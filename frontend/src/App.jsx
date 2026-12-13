import {createContext, useCallback, useEffect, useState} from 'react'
import {Route, Routes} from 'react-router'
import {readList, slim, writeList} from './hooks'
import {apiFetch, clearTokens, clearUser, getAccessToken, getErrorMessage, getRefreshToken, getUser, saveTokens, saveUser, toNumber} from './api'
import {BackToTop, Navbar, Protected} from './components/Shared'
import Home from './pages/Home'
import {Login, Register} from './pages/Auth'
import Gigs from './pages/Gigs'
import GigDetail from './pages/GigDetail'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import {MyOrders, OrderDetail} from './pages/Orders'
import Dashboard from './pages/Dashboard'
import {MyGigs, GigForm} from './pages/MyGigs'
import FreelancerOrders from './pages/FreelancerOrders'
import Saved from './pages/Saved'
import NotFound from './pages/NotFound'
import {Inbox, Chat} from './pages/Messages'

export const AppContext = createContext(null)

// Keep the row id and the gig id apart the moment data enters React; keep price a number.
const formatCartItem = row => ({
  rowId: row.id,
  gigId: row.gig,
  title: row.gig_title,
  deliveryDays: row.gig_delivery_days,
  price: toNumber(row.gig_price),
  quantity: row.quantity,
})

export default function App() {
  const [user, setUser] = useState(getUser())
  const [cart, setCart] = useState([])
  const [favs, setFavs] = useState(() => readList('gignest_favs'))
  const [recent, setRecent] = useState(() => readList('gignest_recent'))
  const [toasts, setToasts] = useState([])

  const toast = (text, kind = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t.slice(-2), {id, text, kind}])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000)
  }
    useEffect(() => {   // api.js says so when the login has fully expired
    const ended = () => { setUser(null); setCart([]); toast('Your session expired. Please log in again.', 'bad') }
    window.addEventListener('gignest:session-ended', ended)
    return () => window.removeEventListener('gignest:session-ended', ended)
     }, [])  // eslint-disable-line react-hooks/exhaustive-deps
  const isFav = id => favs.some(g => g.id === id)
  const toggleFav = gig => {
    const next = isFav(gig.id) ? favs.filter(g => g.id !== gig.id) : [slim(gig), ...favs]
    setFavs(next); writeList('gignest_favs', next)
    toast(isFav(gig.id) ? 'Removed from saved gigs' : 'Saved ♥ — find it under Saved')
  }
  const trackView = gig => {
    setRecent(prev => {
      if (prev[0]?.id === gig.id) return prev
      const next = [slim(gig), ...prev.filter(g => g.id !== gig.id)].slice(0, 8)
      writeList('gignest_recent', next)
      return next
    })
  }

  const getCart = useCallback(async () => {
    if (getAccessToken() === undefined) { setCart([]); return }
    const res = await apiFetch('/api/cart/')
    if (res.ok) setCart((await res.json()).items.map(formatCartItem))
  }, [])

  useEffect(() => { getCart() }, [user, getCart])

  const addToCart = async (gigId, quantity = 1) => {
    const res = await apiFetch('/api/cart/add/', {method: 'POST', body: JSON.stringify({gig: gigId, quantity})})
    const data = res.ok ? null : await res.json().catch(() => null)
    await getCart()
    toast(res.ok ? 'Added to your cart 🛒' : getErrorMessage(data), res.ok ? 'ok' : 'bad')
    return res.ok
  }
  const updateQuantity = async (rowId, quantity) => {
    if (quantity < 1) return
    await apiFetch(`/api/cart/items/${rowId}/`, {method: 'PATCH', body: JSON.stringify({quantity})})
    await getCart()
  }
  const removeFromCart = async rowId => {
    await apiFetch(`/api/cart/items/${rowId}/`, {method: 'DELETE'})
    await getCart()
  }

  const login = data => {
    const who = {username: data.username, user_type: data.user_type}
    saveTokens(data)
    saveUser(who)
    setUser(who)
  }
  // Tell the server first; clear the cookies only after the answer comes back.
  const logout = async () => {
    await apiFetch('/api/users/logout/', {method: 'POST', body: JSON.stringify({refresh: getRefreshToken()})}).catch(() => {})
    clearTokens()
    clearUser()
    setUser(null)
    setCart([])
  }

  const cartCount = cart.reduce((n, i) => n + i.quantity, 0)
  const cartTotal = cart.reduce((n, i) => n + i.price * i.quantity, 0)

  return (
    <AppContext.Provider value={{user, login, logout, cart, cartCount, cartTotal, favs, isFav, toggleFav, recent, trackView, toast, getCart, addToCart, updateQuantity, removeFromCart}}>
      <Navbar />
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/gigs" element={<Gigs />} />
          <Route path="/saved" element={<Protected hideFromFreelancers><Saved /></Protected>} />
          <Route path="/gigs/:id" element={<GigDetail />} />
          <Route path="/cart" element={<Protected><Cart /></Protected>} />
          <Route path="/checkout" element={<Protected><Checkout /></Protected>} />
          <Route path="/orders" element={<Protected hideFromFreelancers><MyOrders /></Protected>} />
          <Route path="/orders/:id" element={<Protected hideFromFreelancers><OrderDetail /></Protected>} />
          <Route path="/freelancer" element={<Protected><Dashboard /></Protected>} />
          <Route path="/freelancer/gigs" element={<Protected><MyGigs /></Protected>} />
          <Route path="/freelancer/gigs/new" element={<Protected><GigForm /></Protected>} />          <Route path="/freelancer/gigs/:id/edit" element={<Protected><GigForm /></Protected>} />
          <Route path="/freelancer/orders" element={<Protected><FreelancerOrders /></Protected>} />
          <Route path="/messages" element={<Protected><Inbox /></Protected>} />
          <Route path="/messages/:id" element={<Protected><Chat /></Protected>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <BackToTop />
      <div className="toasts" aria-live="polite">{toasts.map(t => <div key={t.id} className={`toast ${t.kind}`}>{t.text}</div>)}</div>
    </AppContext.Provider>
  )
}
