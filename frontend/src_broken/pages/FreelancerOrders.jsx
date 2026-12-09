import {useState} from 'react'
import {apiFetch, getErrorMessage} from '../api'
import {useApi} from '../hooks'
import {ErrorBox, Loading, Pager, Status, dateText, money} from '../components/Shared'

const LABEL = {shipped: 'Start work', delivered: 'Mark delivered'}

export default function FreelancerOrders() {
  const [page, setPage] = useState(1)
  const [tick, setTick] = useState(0)
  const [error, setError] = useState('')
  const {loading, ok, status, data} = useApi(`/api/freelancer/orders/?page=${page}`, tick)

  const advance = async item => {
    const res = await apiFetch(`/api/freelancer/orders/${item.id}/`, {method: 'PATCH', body: JSON.stringify({status: item.next_status})})
    if (res.ok) { setError(''); setTick(t => t + 1) } else setError(getErrorMessage(await res.json().catch(() => null)))
  }

  if (status === 403) return <p className="error">Only freelancer accounts can see sold items.</p>
  return (
    <section>
      <h1>Sold items</h1>
      <ErrorBox text={error} />
      {loading && !data ? <Loading /> : !ok ? <p className="error">Could not load orders.</p> :
        data.results.length === 0 ? <p className="empty">Nothing sold yet.</p> : <>
          <ul className="rows">
            {data.results.map(i => (
              <li key={i.id} className="row">
                <div className="grow"><b>{i.title}</b><p className="meta">Order #{i.order_id} · {i.buyer} · {dateText(i.created_at)} · qty {i.quantity}</p>
                  {i.brief && <p className="meta pre">Brief: {i.brief}</p>}</div>
                <b className="price">{money(i.amount)}</b>
                <Status value={i.status} />
                {i.next_status ? <button className="btn" onClick={() => advance(i)}>{LABEL[i.next_status]}</button> : <span className="btn-space" />}
              </li>
            ))}
          </ul>
          <Pager page={page} total={data.total_pages} onPage={setPage} />
        </>}
    </section>
  )
}
