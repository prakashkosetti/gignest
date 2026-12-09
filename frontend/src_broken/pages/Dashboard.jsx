import {Link} from 'react-router'
import {useApi} from '../hooks'
import {Loading, Status, money} from '../components/Shared'

export default function Dashboard() {
  const {loading, ok, status, data: d} = useApi('/api/freelancer/dashboard/')
  if (loading) return <Loading />
  if (status === 403) return <p className="error">The dashboard is for freelancer accounts.</p>
  if (!ok) return <p className="error">Could not load the dashboard.</p>
  const max = Math.max(...d.last_7_days.map(x => Number(x.revenue)), 1)
  const cards = [['Gigs', d.total_gigs], ['Orders', d.total_orders], ['Items sold', d.items_sold], ['Revenue', money(d.total_revenue)]]
  return (
    <section>
      <h1>Dashboard</h1>
      <div className="cards4">{cards.map(([label, v]) => <div key={label} className="stat"><span>{label}</span><b>{v}</b></div>)}</div>
      <div className="todo">
        <b>{d.still_to_start}</b> item{d.still_to_start === 1 ? '' : 's'} still to start
        {d.still_to_start > 0 && <Link to="/freelancer/orders" className="btn small">Open sold items</Link>}
      </div>
      <h2>Last 7 days</h2>
      <div className="chart" role="img" aria-label="Revenue for each of the last seven days">
        {d.last_7_days.map(day => (
          <div key={day.date} className="bar-col">
            <span className="bar-val">{Number(day.revenue) ? money(day.revenue) : ''}</span>
            <div className="bar" style={{height: `${(Number(day.revenue) / max) * 100}%`}} />
            <span className="bar-day">{new Date(day.date).toLocaleDateString('en-IN', {weekday: 'short', day: 'numeric'})}</span>
          </div>
        ))}
      </div>
      <div className="two-col">
        <div><h2>Top gigs</h2>
          {d.top_gigs.length === 0 ? <p className="empty">No sales yet.</p> :
            <ul className="rows">{d.top_gigs.map(g => <li key={g.title} className="row"><span className="grow">{g.title}</span><span className="meta">{g.quantity} sold</span><b>{money(g.revenue)}</b></li>)}</ul>}
        </div>
        <div><h2>Items by status</h2>
          <ul className="rows">{Object.entries(d.items_by_status).map(([s, n]) => <li key={s} className="row"><Status value={s} /><b className="grow right">{n}</b></li>)}</ul>
        </div>
      </div>
    </section>
  )
}
