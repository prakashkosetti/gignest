import {useContext, useEffect, useState} from 'react'
import {Link, useNavigate} from 'react-router'
import {apiFetch, getErrorMessage} from '../api'
import {AppContext} from '../App'
import {ErrorBox, money} from '../components/Shared'
import './payment.css'

const FIELDS = [['full_name', 'Full name'], ['phone', 'Phone'], ['address', 'Address'], ['city', 'City'], ['state', 'State'], ['pincode', 'Pincode']]
const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank']
const METHODS = [['card', '💳 Card'], ['upi', '📱 UPI'], ['bank', '🏦 Net Banking']]

const digits = s => s.replace(/\D/g, '')
const fmtCard = s => digits(s).slice(0, 16).replace(/(.{4})(?=.)/g, '$1 ')
const fmtExpiry = s => { const d = digits(s).slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d }

// Returns an error text, or '' when the fields look right. Nothing here is ever sent to the server.
function checkPayment(method, f) {
  if (method === 'card') {
    if (digits(f.number).length !== 16) return 'Enter a 16-digit card number.'
    const [mm, yy] = f.expiry.split('/').map(Number)
    const now = new Date()
    if (!mm || mm < 1 || mm > 12 || !yy || yy < now.getFullYear() % 100 || (yy === now.getFullYear() % 100 && mm < now.getMonth() + 1)) return 'Enter a valid expiry date (MM/YY).'
    if (digits(f.cvv).length !== 3) return 'CVV must be 3 digits.'
    if (!f.name.trim()) return 'Enter the name on the card.'
  }
  if (method === 'upi' && !/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(f.upi.trim())) return 'Enter a valid UPI ID, like name@upi.'
  if (method === 'bank' && !f.bank) return 'Choose your bank.'
  return ''
}

const payLabel = (method, f) =>
  method === 'card' ? `Card ····${digits(f.number).slice(-4)}` : method === 'upi' ? `UPI ${f.upi.trim()}` : `Net Banking (${f.bank})`

function PaymentModal({total, onClose, onPaid}) {
  const [method, setMethod] = useState('card')
  const [f, setF] = useState({number: '', expiry: '', cvv: '', name: '', upi: '', bank: ''})
  const [step, setStep] = useState('form')   // form -> processing -> success | failed
  const [error, setError] = useState('')
  const [forceFail, setForceFail] = useState(false)
  const set = patch => { setF({...f, ...patch}); setError('') }

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape' && step !== 'processing' && step !== 'success') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, onClose])

  const pay = e => {
    e.preventDefault()
    const problem = checkPayment(method, f)
    if (problem) { setError(problem); return }
    setStep('processing')
    setTimeout(() => {                       // pretend the bank is thinking
      if (forceFail) { setStep('failed'); return }
      setStep('success')
      setTimeout(() => onPaid(payLabel(method, f)), 1300)
    }, 2000)
  }

  return (
    <div className="pay-backdrop" onClick={() => step === 'form' && onClose()}>
      <div className="pay-modal" role="dialog" aria-modal="true" aria-label="Payment" onClick={e => e.stopPropagation()}>
        {step === 'processing' && <div className="pay-state"><div className="spinner" /><h2>Processing payment…</h2><p className="muted">Please don’t close this window.</p></div>}
        {step === 'success' && <div className="pay-state"><div className="tick">✓</div><h2>Payment successful</h2><p className="muted">{money(total)} paid. Placing your order…</p></div>}
        {step === 'failed' && (
          <div className="pay-state">
            <div className="cross">✕</div><h2>Payment failed</h2>
            <p className="muted">This was a simulated failure. No money moved.</p>
            <div className="pay-actions"><button className="btn" onClick={() => { setForceFail(false); setStep('form') }}>Try again</button><button className="btn ghost" onClick={onClose}>Cancel</button></div>
          </div>
        )}
        {step === 'form' && (
          <form onSubmit={pay}>
            <div className="pay-head"><h2>Pay {money(total)}</h2><button type="button" className="pay-x" onClick={onClose} aria-label="Close">✕</button></div>
            <p className="demo-note">🧪 Demo payment. No real money is charged, and nothing you type here is saved.</p>
            <div className="pay-tabs" role="tablist">
              {METHODS.map(([key, label]) => <button type="button" key={key} role="tab" aria-selected={method === key} className={method === key ? 'on' : ''} onClick={() => { setMethod(key); setError('') }}>{label}</button>)}
            </div>
            {method === 'card' && <div className="form">
              <label>Card number<input inputMode="numeric" autoComplete="off" placeholder="4242 4242 4242 4242" value={f.number} onChange={e => set({number: fmtCard(e.target.value)})} /></label>
              <div className="two">
                <label>Expiry<input inputMode="numeric" autoComplete="off" placeholder="MM/YY" value={f.expiry} onChange={e => set({expiry: fmtExpiry(e.target.value)})} /></label>
                <label>CVV<input inputMode="numeric" type="password" autoComplete="off" placeholder="•••" maxLength={3} value={f.cvv} onChange={e => set({cvv: digits(e.target.value)})} /></label>
              </div>
              <label>Name on card<input autoComplete="off" value={f.name} onChange={e => set({name: e.target.value})} /></label>
              <button type="button" className="link-demo" onClick={() => set({number: '4242 4242 4242 4242', expiry: '12/30', cvv: '123', name: 'Test User'})}>Fill test card</button>
            </div>}
            {method === 'upi' && <div className="form">
              <label>UPI ID<input autoComplete="off" placeholder="name@upi" value={f.upi} onChange={e => set({upi: e.target.value})} /></label>
              <button type="button" className="link-demo" onClick={() => set({upi: 'test@upi'})}>Fill test UPI ID</button>
            </div>}
            {method === 'bank' && <div className="form">
              <label>Choose your bank
                <select value={f.bank} onChange={e => set({bank: e.target.value})}><option value="">Select bank…</option>{BANKS.map(b => <option key={b}>{b}</option>)}</select>
              </label>
            </div>}
            <label className="fail-toggle"><input type="checkbox" checked={forceFail} onChange={e => setForceFail(e.target.checked)} /> Simulate a failed payment</label>
            <ErrorBox text={error} />
            <button className="btn big pay-btn">Pay {money(total)}</button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function Checkout() {
  const {cart, cartTotal, getCart, toast} = useContext(AppContext)
  const navigate = useNavigate()
  const [address, setAddress] = useState({full_name: '', phone: '', address: '', city: '', state: '', pincode: ''})
  const [payment, setPayment] = useState('COD')
  const [brief, setBrief] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [paying, setPaying] = useState(false)

  if (cart.length === 0 && !busy) return <section className="center-box"><h1>Nothing to check out</h1><Link to="/gigs" className="btn">Find a gig</Link></section>

  const sendOrder = async () => {
    setError(''); setBusy(true)
    // Only three things go to the server. No cart, no total, no payment details.
    const res = await apiFetch('/api/orders/', {method: 'POST', body: JSON.stringify({payment_method: payment, brief, address})})
    const data = await res.json().catch(() => null)
    setBusy(false)
    if (res.ok) { await getCart(); navigate(`/orders/${data.id}`); return true }
    setError(getErrorMessage(data))
    return false
  }

  const place = e => {
    e.preventDefault()
    if (payment === 'ONLINE') setPaying(true)   // Pay Now: show the dummy payment window first
    else sendOrder()
  }

  const paid = async label => {
    const ok = await sendOrder()
    setPaying(false)
    if (ok) toast(`Paid with ${label} ✅`)
  }

  return (
    <>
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
          <label className="radio"><input type="radio" checked={payment === 'ONLINE'} onChange={() => setPayment('ONLINE')} />Pay Now (card, UPI or net banking)</label>
          <h2>Brief for the freelancer</h2>
          <textarea rows="4" value={brief} onChange={e => setBrief(e.target.value)} placeholder="Describe what you need, colours, names, references…" />
        </div>
        <aside className="summary">
          <h2>Your order</h2>
          <ul>{cart.map(i => <li key={i.rowId}><span>{i.title} × {i.quantity}</span><b>{money(i.price * i.quantity)}</b></li>)}</ul>
          <div className="total"><span>Total</span><b>{money(cartTotal)}</b></div>
          <ErrorBox text={error} />
          <button className="btn big" disabled={busy}>{busy ? 'Placing…' : payment === 'ONLINE' ? `Pay ${money(cartTotal)}` : 'Place Order'}</button>
        </aside>
      </form>
      {paying && <PaymentModal total={cartTotal} onClose={() => setPaying(false)} onPaid={paid} />}
    </>
  )
}
