import {useEffect, useState} from 'react'
import {apiFetch} from './api'

// GET helper. Returns {loading, ok, status, data}. Change `tick` to reload.
export const useApi = (path, tick = 0) => {
  const [state, setState] = useState({loading: true, ok: false, status: 0, data: null})
  useEffect(() => {
    if (!path) return
    let live = true
    setState(s => ({...s, loading: true}))
    apiFetch(path)
      .then(async res => {
        const data = await res.json().catch(() => null)
        if (live) setState({loading: false, ok: res.ok, status: res.status, data})
      })
      .catch(() => live && setState({loading: false, ok: false, status: 0, data: null}))
    return () => { live = false }
  }, [path, tick])
  return state
}

// Small gig summary kept in the browser for Saved and Recently viewed.
export const slim = g => ({id: g.id, title: g.title, studio: g.studio, imageUrl: g.imageUrl, price: g.price, rating: g.rating,
  delivery_days: g.delivery_days, revisions: g.revisions, availability: g.availability})
export const readList = key => { try { return JSON.parse(localStorage.getItem(key)) || [] } catch { return [] } }
export const writeList = (key, list) => { try { localStorage.setItem(key, JSON.stringify(list)) } catch { /* storage full or blocked */ } }
