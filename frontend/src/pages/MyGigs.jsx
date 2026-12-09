import {useState} from 'react'
import {Link, useNavigate, useParams} from 'react-router'
import {apiFetch, getErrorMessage} from '../api'
import {useApi} from '../hooks'
import {CATEGORIES, ErrorBox, Loading, Pager, STUDIOS, money} from '../components/Shared'

export function MyGigs() {
  const [page, setPage] = useState(1)
  const [typing, setTyping] = useState('')
  const [search, setSearch] = useState('')
  const [tick, setTick] = useState(0)
  const [error, setError] = useState('')
  const {loading, ok, status, data} = useApi(`/api/freelancer/gigs/?page=${page}${search ? `&search=${encodeURIComponent(search)}` : ''}`, tick)

  const remove = async gig => {
    if (!window.confirm(`Delete "${gig.title}"?`)) return
    const res = await apiFetch(`/api/gigs/${gig.id}/`, {method: 'DELETE'})  // 204, no body
    if (res.status === 204) { setError(''); if (data.results.length === 1 && page > 1) setPage(page - 1); else setTick(t => t + 1) }
    else setError(getErrorMessage(await res.json().catch(() => null)))
  }

  if (status === 403) return <p className="error">Only freelancer accounts have a My Gigs page.</p>
  return (
    <section>
      <div className="head"><h1>My gigs</h1><Link to="/freelancer/gigs/new" className="btn">Add Gig</Link></div>
      <form className="search" onSubmit={e => { e.preventDefault(); setPage(1); setSearch(typing.trim()) }}>
        <input value={typing} onChange={e => setTyping(e.target.value)} placeholder="Search your gigs, press Enter" />
      </form>
      <ErrorBox text={error} />
      {loading && !data ? <Loading /> : !ok ? <p className="error">Could not load gigs.</p> :
        data.results.length === 0 ? <p className="empty">No gigs found.</p> : <>
          <ul className="rows">
            {data.results.map(g => (
              <li key={g.id} className="row">
                <img className="thumb" src={g.image_url} alt="" />
                <div className="grow"><b>{g.title}</b><p className="meta">{g.category} · {g.studio} · {g.delivery_days} days · {g.availability}{g.is_featured ? ' · Featured' : ''}</p></div>
                <b className="price">{money(g.price)}</b>
                <Link to={`/freelancer/gigs/${g.id}/edit`} className="btn ghost">Edit</Link>
                <button className="btn danger" onClick={() => remove(g)}>Delete</button>
              </li>
            ))}
          </ul>
          <Pager page={page} total={data.total_pages} onPage={setPage} />
        </>}
    </section>
  )
}

const EMPTY = {title: '', studio: STUDIOS[0], delivery_days: 3, revisions: 1, category: 'Design', price: '', imageUrl: '', availability: 'Available', description: '', is_featured: false}

export function GigForm() {
  const {id} = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const {loading, ok, data} = useApi(id ? `/api/gigs/${id}/` : null)

  if (id && loading) return <Loading />
  if (id && !ok) return <p className="error">Gig not found.</p>
  const f = form ?? (id ? {...EMPTY, ...data} : EMPTY)
  const set = key => e => setForm({...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value})

  const save = async e => {
    e.preventDefault()
    setError(''); setBusy(true)
    const body = {title: f.title, studio: f.studio, delivery_days: Number(f.delivery_days), revisions: Number(f.revisions), category: f.category,
      price: String(f.price), imageUrl: f.imageUrl, availability: f.availability, description: f.description, is_featured: f.is_featured}
    const res = await apiFetch(id ? `/api/gigs/${id}/` : '/api/gigs/', {method: id ? 'PATCH' : 'POST', body: JSON.stringify(body)})
    if (res.ok) navigate('/freelancer/gigs')
    else setError(getErrorMessage(await res.json().catch(() => null)))
    setBusy(false)
  }

  return (
    <section className="center-box wide">
      <h1>{id ? 'Edit gig' : 'Add gig'}</h1>
      <form onSubmit={save} className="form two">
        <label className="full">Title<input value={f.title} onChange={set('title')} required /></label>
        <label>Studio<input list="studios" value={f.studio} onChange={set('studio')} required /><datalist id="studios">{STUDIOS.map(s => <option key={s} value={s} />)}</datalist></label>
        <label>Category<select value={f.category} onChange={set('category')}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
        <label>Delivery days<input type="number" min="1" value={f.delivery_days} onChange={set('delivery_days')} required /></label>
        <label>Revisions included<input type="number" min="0" value={f.revisions} onChange={set('revisions')} required /></label>
        <label>Price of one package (₹)<input type="number" min="1" step="0.01" value={f.price} onChange={set('price')} required /></label>
        <label>Availability<select value={f.availability} onChange={set('availability')}><option>Available</option><option>Busy</option></select></label>
        <label className="full">Image address<input type="url" value={f.imageUrl} onChange={set('imageUrl')} placeholder="https://…" /></label>
        <label className="full">Description<textarea rows="4" value={f.description} onChange={set('description')} /></label>
        <label className="radio full"><input type="checkbox" checked={f.is_featured} onChange={set('is_featured')} />Featured gig (members only)</label>
        <div className="full"><ErrorBox text={error} /></div>
        <div className="full actions"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button><Link to="/freelancer/gigs" className="btn ghost">Cancel</Link></div>
      </form>
    </section>
  )
}
