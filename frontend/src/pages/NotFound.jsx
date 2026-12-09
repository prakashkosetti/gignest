import {Link} from 'react-router'

export default function NotFound() {
  return (
    <section className="center-box">
      <h1>Page not found</h1>
      <p className="muted">That address doesn't lead anywhere in GigNest.</p>
      <Link to="/gigs" className="btn">Go to gigs</Link>
    </section>
  )
}
