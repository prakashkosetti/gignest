import {useState} from 'react'
import {Link, useParams} from 'react-router'
import {apiFetch, getErrorMessage} from '../api'
import {useApi} from '../hooks'
import {ErrorBox, Loading, Pager, Status, dateText, money} from '../components/Shared'

export function MyOrders() {
  const [page, setPage] = useState(1)
  const {loading, ok, data} = useApi(`/api/orders/?page=${page}`)
  return (
    <section>
      <h1>My orders</h1>
      {loading ? <Loading /> : !ok ? <p className="error">Could not load orders.</p> :
        data.results.length === 0 ? <p className="empty">No orders yet. <Link to="/gigs">Find a gig</Link></p> : <>
          <ul className="rows">
            {data.results.map(o => (
              <li key={o.id} className="row">
                <div className="grow"><b>Order #{o.id}</b><p className="meta">{dateText(o.created_at)} · {o.items_count} item{o.items_count === 1 ? '' : 's'}</p></div>
                <Status value={o.status} />
                <b className="price">{money(o.total_price)}</b>
                <Link to={`/orders/${o.id}`} className="btn ghost">View Details</Link>
              </li>
            ))}
          </ul>
          <Pager page={page} total={data.total_pages} onPage={setPage} />
        </>}
    </section>
  )
}

export function OrderDetail() {
  const {id} = useParams()
  const [tick, setTick] = useState(0)
  const [error, setError] = useState('')
  const {loading, ok, data: o} = useApi(`/api/orders/${id}/`, tick)

  const cancel = async () => {
    if (!window.confirm('Cancel this order?')) return
    const res = await apiFetch(`/api/orders/${id}/cancel/`, {method: 'POST'})
    if (res.ok) setTick(t => t + 1); else setError(getErrorMessage(await res.json().catch(() => null)))
  }

  if (loading && !o) return <Loading />
  if (!ok) return <p className="error">Order not found.</p>
  const a = o.address
  return (
    <section>
      <div className="head"><h1>Order #{o.id}</h1><Status value={o.status} />
        {o.can_cancel && <button className="btn danger" onClick={cancel}>Cancel</button>}</div>
      <ErrorBox text={error} />
      <ul className="rows">
        {o.items.map(i => (
          <li key={i.id} className="row">
            <img className="thumb" src={i.image_url} alt="" />
            <div className="grow"><b>{i.title}</b><p className="meta">{i.studio} · {i.delivery_days} days · {i.quantity} × {money(i.price)}</p></div>
            <Status value={i.status} />
            <b className="price">{money(i.subtotal)}</b>
          </li>
        ))}
      </ul>
      <div className="info">
        <div><h3>Delivery address</h3><p>{a.full_name}<br />{a.address}<br />{a.city}, {a.state} {a.pincode}<br />{a.phone}</p></div>
        <div><h3>Your brief</h3><p className="pre">{o.brief || 'No brief written.'}</p></div>
        <div><h3>Payment</h3><p>{o.payment_method === 'COD' ? 'Pay on Delivery' : 'Paid online'}<br />{o.is_paid ? 'Paid' : 'Not paid yet'}<br /><b>Total {money(o.total_price)}</b></p></div>
      </div>
    </section>
  )
}
