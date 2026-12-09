import {Link} from 'react-router'
import {CATEGORIES} from '../components/Shared'

export default function Home() {
  return (
    <section className="hero">
      <h1>Hire a studio for the job you can't finish yourself.</h1>
      <p>Logos, articles, websites and videos from freelancers who quote one clear price and a delivery date.</p>
      <div className="chips">
        {CATEGORIES.map(c => <Link key={c} to={`/gigs?category=${c}`} className="chip">{c}</Link>)}
      </div>
      <Link to="/gigs" className="btn big">Browse all gigs</Link>
    </section>
  )
}
