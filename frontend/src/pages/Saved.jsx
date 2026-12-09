import {useContext} from 'react'
import {Link} from 'react-router'
import {AppContext} from '../App'
import {GigCard} from '../components/Shared'

export default function Saved() {
  const {favs} = useContext(AppContext)
  return (
    <>
      <h1>Saved gigs</h1>
      {favs.length === 0
        ? <p className="empty">Nothing saved yet. Tap the ♡ on any gig to keep it here. <Link to="/gigs">Browse gigs</Link></p>
        : <div className="grid">{favs.map(g => <GigCard key={g.id} gig={g} />)}</div>}
    </>
  )
}
