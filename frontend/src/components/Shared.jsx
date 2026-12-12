import {useContext, useEffect, useRef, useState} from 'react'
import {Link, NavLink, Navigate, useLocation, useNavigate} from 'react-router'
import {AppContext} from '../App'

export const money = n => '₹' + Number(n).toLocaleString('en-IN', {maximumFractionDigits: 2})
export const dateText = iso => new Date(iso).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'})

export const CATEGORIES = ['Design', 'Writing', 'Development', 'Video', 'Translation']
export const STUDIOS = ['PixelPeak Studio', 'Inkwell Collective', 'CodeCraft Labs', 'FrameForge Films', 'Lumen Works', 'Northwind Creative']

export function Navbar() {
  const {user, logout, cartCount} = useContext(AppContext)
  const [open, setOpen] = useState(false)               // the three-bar menu on small screens
  const [profileOpen, setProfileOpen] = useState(false) // the profile dropdown
  const profileRef = useRef(null)
  const {pathname} = useLocation()

  useEffect(() => { setOpen(false); setProfileOpen(false) }, [pathname])

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') { setOpen(false); setProfileOpen(false) } }
    const onClick = e => { if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false) }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [])

  const isFreelancer = user?.user_type === 'freelancer'

  return (
       <header className="nav">
      <button type="button" className={`menu-btn ${open ? 'open' : ''}`} onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="main-menu">
        <span /><span /><span />
      </button>
      <Link to="/" className="brand">GigNest</Link>
      <nav id="main-menu" className={open ? 'open' : ''} onClick={() => setOpen(false)}>
        <NavLink to="/gigs">Gigs</NavLink>
        {user && !isFreelancer && <NavLink to="/saved">Saved</NavLink>}
        {user && !isFreelancer && <NavLink to="/orders">My orders</NavLink>}
        {isFreelancer && <>
          <NavLink to="/freelancer" end>Dashboard</NavLink>