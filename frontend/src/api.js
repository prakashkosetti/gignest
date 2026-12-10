import Cookies from 'js-cookie'

// The only file that knows where the server is.
export const BASE_URL = import.meta.env.VITE_API_BASE_URL
export const apiUrl = path => `${BASE_URL}${path}`

const ACCESS_TOKEN_KEY = 'jwt_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const USER_KEY = 'gignest_user'

export const getAccessToken = () => Cookies.get(ACCESS_TOKEN_KEY)
export const getRefreshToken = () => Cookies.get(REFRESH_TOKEN_KEY)

export const saveTokens = ({access, refresh}) => {
  Cookies.set(ACCESS_TOKEN_KEY, access, {expires: 30})
  Cookies.set(REFRESH_TOKEN_KEY, refresh, {expires: 30})
}

export const clearTokens = () => {
  Cookies.remove(ACCESS_TOKEN_KEY)
  Cookies.remove(REFRESH_TOKEN_KEY)
}

// Who is logged in (name + type) - only used to show the right links. The server decides what they may do.
export const getUser = () => {
  try { return getAccessToken() ? JSON.parse(localStorage.getItem(USER_KEY)) : null } catch { return null }
}
export const saveUser = user => localStorage.setItem(USER_KEY, JSON.stringify(user))
export const clearUser = () => localStorage.removeItem(USER_KEY)

// An access token only lives for a day. Swap it for a fresh one using the refresh token.
let refreshing = null
const refreshAccess = async () => {
  const refresh = getRefreshToken()
  if (!refresh) return false
  try {
    const res = await fetch(apiUrl('/api/users/token/refresh/'), {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({refresh})})
    if (!res.ok) return false
    Cookies.set(ACCESS_TOKEN_KEY, (await res.json()).access, {expires: 30})
    return true
  } catch { return false }
}

export const apiFetch = async (path, options = {}) => {
  const send = () => {
    const token = getAccessToken()
    const headers = {'Content-Type': 'application/json', ...(options.headers || {})}
    // No token -> no header at all. Sending "Bearer undefined" would make the server answer 401.
    if (token !== undefined) headers.Authorization = `Bearer ${token}`
    return fetch(apiUrl(path), {...options, headers})
  }
  let res = await send()
  // A 401 with a token usually means the token ran out. Refresh once and try again.
  if (res.status === 401 && getAccessToken() !== undefined && !path.startsWith('/api/users/')) {
    refreshing = refreshing || refreshAccess().finally(() => { refreshing = null })
    if (await refreshing) res = await send()
    else {   // the whole login has expired: carry on as a visitor and tell the app
      clearTokens(); clearUser()
      window.dispatchEvent(new Event('gignest:session-ended'))
      res = await send()
    }
  }
  return res
}
// Copes with both error shapes: {detail: "..."} and {fieldName: ["..."]}
export const getErrorMessage = data => {
  const fallback = 'Something went wrong. Please try again.'
  if (!data) return fallback
  if (typeof data.detail === 'string') return data.detail
  const first = Object.entries(data)[0]
  if (!first) return fallback
  const [key, value] = first
  const text = Array.isArray(value) ? value[0] : String(value)
  return key === 'non_field_errors' ? text : `${key}: ${text}`
}

export const toNumber = value => Number(value)
