import {useContext} from 'react'
import {Link, useNavigate} from 'react-router'
import {AppContext} from '../App'
import {money} from '../components/Shared'

export default function Cart() {
  const {cart, cartTotal, updateQuantity, removeFromCart} = useContext(AppContext)
  const navigate = useNavigate()
  if (cart.length === 0) return (
    <section className="center-box"><h1>Your cart is empty</h1><Link to="/gigs" className="btn">Find a gig</Link></section>
  )
  return (
    <section>
      <h1>Your cart</h1>
      <ul className="rows">
        {cart.map(item => (
          <li key={item.rowId} className="row">
            <div className="grow"><Link to={`/gigs/${item.gigId}`}><b>{item.title}</b></Link>
              <p className="meta">{item.deliveryDays} days · {money(item.price)} per package</p></div>
            <div className="qty">
              <button className="btn ghost" onClick={() => updateQuantity(item.rowId, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="One less">−</button>
              <span>{item.quantity}</span>
              <button className="btn ghost" onClick={() => updateQuantity(item.rowId, item.quantity + 1)} aria-label="One more">+</button>
            </div>
            <b className="price">{money(item.price * item.quantity)}</b>
            <button className="link-btn" onClick={() => removeFromCart(item.rowId)}>Remove</button>
          </li>
        ))}
      </ul>
      <div className="total"><span>Total</span><b>{money(cartTotal)}</b></div>
      <button className="btn big" onClick={() => navigate('/checkout')}>Checkout</button>
    </section>
  )
}
