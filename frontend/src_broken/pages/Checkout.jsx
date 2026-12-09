import {useContext, useState} from 'react'
import {Link, useNavigate} from 'react-router'
import {apiFetch, getErrorMessage} from '../api'
import {AppContext} from '../App'
import {ErrorBox, money} from '../components/Shared'

const FIELDS = [['full_name', 'Full name'], ['phone', 'Phone'], ['address', 'Address'], ['city', 'City'], ['state', 'State'], ['pincode', 'Pincode']]

export default function Checkout() {
  const {cart, cartTotal, getCart} = useContext(AppContext)
  const navigate = useNavigate()
  const [address, setAddress] = useState({full_name: '', phone: '', address: '', city: '', state: '', pincode: ''})
  const [payment, setPayment] = useState('COD')
  const [brief, setBrief] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (cart.length === 0) return <section className="center-box"><h1>Nothing to check out</h1><Link to="/gigs" className="btn">Find a gig</Link></section>

  const place = async e => {
    e.preventDefault()
    setError(''); setBusy(true)
    // Only three things go to the server. No cart, no total.
    const res = await apiFetch('/api/orders/', {method: 'POST', body: JSON.stringify({payment_method: payment, brief, address})})
    const data = await res.json().catch(() => null)
    if (res.ok) { await getCart(); navigate(`/orders/${data.id}`) }
    else setError(getErrorMessage(data))
    setBusy(false)
  }

  return (
    <form onSubmit={place} className="checkout">
      <div>
        <h1>Checkout</h1>
        <h2>Delivery address</h2>
        <div className="form two">
          {FIELDS.map(([key, label]) => (
            <label key={key}>{label}<input value={address[key]} onChange={e => setAddress({...address, [key]: e.target.value})} required /></label>
          ))}
        </div>
        <h2>Payment</h2>
        <label className="radio"><input type="radio" checked={payment === 'COD'} onChange={() => setPayment('COD')} />Pay on Delivery</label>
        <label className="radio"><input type="radio" checked={payment === 'ONLINE'} onChange={() => setPayment('ONLINE')} />Pay Now</label>
        <h2>Brief for the freelancer</h2>
        <textarea rows="4" value={brief} onChange={e => setBrief(e.target.value)} placeholder="Describe what you need, colours, names, references…" />
      </div>
      <aside className="summary">
        <h2>Your order</h2>
        <ul>{cart.map(i => <li key={i.rowId}><span>{i.title} × {i.quantity}</span><b>{money(i.price * i.quantity)}</b></li>)}</ul>
        <div className="total"><span>Total</span><b>{money(cartTotal)}</b></div>
        <ErrorBox text={error} />
        <button className="btn big" disabled={busy}>{busy ? 'Placing…' : 'Place Order'}</button>
      </aside>
    </form>
  )
}
