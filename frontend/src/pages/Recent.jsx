import {useContext} from 'react'
import {Link} from 'react-router'
import {AppContext} from '../App'
import {GigCard} from '../components/Shared'

export default function Recent() {
  const {recent} = useContext(AppContext)
  return (
    <>
      <h1>Recently viewed</h1>
      {recent.length === 0
        ? <p className="empty">You haven't viewed any gigs yet. <Link to="/gigs">Browse gigs</Link></p>
        : <div className="grid">{recent.map(g => <GigCard key={g.id} gig={g} />)}</div>}
    </>
  )
}