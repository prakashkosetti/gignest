import {useContext, useState} from 'react'
import {useNavigate, useSearchParams} from 'react-router'
import {AppContext} from '../App'
import {useApi} from '../hooks'
import {CATEGORIES, GigCard, Loading, LoginBanner, Pager, RecentlyViewed, STUDIOS} from '../components/Shared'

function FeaturedStrip() {
  const {user} = useContext(AppContext)
  const {loading, ok, status, data} = useApi(`/api/gigs/?is_featured=true&page_size=6&u=${user ? 1 : 0}`)
  return (
    <section className="featured">
      <h2>Featured gigs</h2>
      {loading ? <Loading /> :
        status === 401 ? <LoginBanner text="Featured gigs come from top-rated freelancers with limited slots, so members see them first." /> :
        !ok ? <p className="error">Could not load featured gigs.</p> :
        <div className="strip">{data.results.map(g => <GigCard key={g.id} gig={g} />)}</div>}
    </section>
  )
}

export default function Gigs() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [q, setQ] = useState({category: params.get('category') || '', studio: '', rating: '', ordering: '', search: '', page: 1})
  const [typing, setTyping] = useState('')   // what is being typed
  const change = patch => setQ(p => ({...p, page: 1, ...patch}))

  const query = new URLSearchParams()
  Object.entries(q).forEach(([k, v]) => {
    if (k === 'page') { if (v > 1) query.set('page', v) } else if (v !== '') query.set(k, v)
  })
  const {loading, ok, data} = useApi(`/api/gigs/?${query}`)

  const hasFilters = q.category || q.studio || q.rating || q.ordering || q.search
  const clearAll = () => { setTyping(''); setQ({category: '', studio: '', rating: '', ordering: '', search: '', page: 1}) }
  const surprise = () => navigate(`/gigs/${Math.floor(Math.random() * 54) + 1}`)  // seed data has ids 1-54
  const submit = e => { e.preventDefault(); change({search: typing.trim()}) }  // what was submitted

  return (
    <>
      <FeaturedStrip />
      <RecentlyViewed />
      <div className="layout">
        <aside className="filters">
          <h3>Category</h3>
          {['', ...CATEGORIES].map(c => (
            <label key={c} className="radio"><input type="radio" name="cat" checked={q.category === c} onChange={() => change({category: c})} />{c || 'All'}</label>
          ))}
          <h3>Studio</h3>
          {['', ...STUDIOS].map(s => (
            <label key={s} className="radio"><input type="radio" name="studio" checked={q.studio === s} onChange={() => change({studio: s})} />{s || 'All'}</label>
          ))}
          <h3>Rating</h3>
          {[['', 'Any'], ['4', '4 and up'], ['3', '3 and up'], ['2', '2 and up']].map(([v, label]) => (
            <label key={label} className="radio"><input type="radio" name="rating" checked={q.rating === v} onChange={() => change({rating: v})} />{label}</label>
          ))}
        </aside>
        <section className="results">
          <div className="toolbar">
            <form onSubmit={submit} className="search">
              <input value={typing} onChange={e => setTyping(e.target.value)} placeholder="Search title or studio, press Enter" />
            </form>
            <select value={q.ordering} onChange={e => change({ordering: e.target.value})} aria-label="Sort">
              <option value="">Sort: Default</option>
              <option value="price">Price: Low to High</option>
              <option value="-price">Price: High to Low</option>
              <option value="-rating">Rating: High to Low</option>
            </select>
            {hasFilters && <button type="button" className="btn ghost" onClick={clearAll}>✕ Clear filters</button>}
            <button type="button" className="btn ghost" onClick={surprise}>🎲 Surprise me</button>
          </div>
          {loading ? <Loading /> : !ok ? <p className="error">Could not load gigs.</p> :
            data.results.length === 0 ? <p className="empty">No gigs match these filters. Try clearing one.</p> : <>
              <p className="muted">{data.count} gigs</p>
              <div className="grid">{data.results.map(g => <GigCard key={g.id} gig={g} />)}</div>
              <Pager page={q.page} total={data.total_pages} onPage={page => setQ({...q, page})} />
            </>}
        </section>
      </div>
    </>
  )
}
