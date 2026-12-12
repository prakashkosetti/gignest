
import Cookies from 'js-cookie'

// ==========================================
// API CONFIGURATION
// ==========================================

// The only file that knows where the server is.
export const BASE_URL = import.meta.env.VITE_API_BASE_URL
export const apiUrl = path => `${BASE_URL}${path}`

// ==========================================
// TOKEN CONFIGURATION
// ==========================================

const ACCESS_TOKEN_KEY = 'jwt_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const USER_KEY = 'gignest_user'

// Get tokens
export const getAccessToken = () => Cookies.get(ACCESS_TOKEN_KEY)
export const getRefreshToken = () => Cookies.get(REFRESH_TOKEN_KEY)

// Save tokens
export const saveTokens = ({ access, refresh }) => {
  if (access) {
    Cookies.set(ACCESS_TOKEN_KEY, access, {
      expires: 1 / 96, // 15 minutes
      sameSite: 'Lax',
      secure: import.meta.env.PROD
    })
  }

  if (refresh) {
    Cookies.set(REFRESH_TOKEN_KEY, refresh, {
      expires: 7, // 7 days
      sameSite: 'Lax',
      secure: import.meta.env.PROD
    })
  }
}

// Clear tokens
export const clearTokens = () => {
  Cookies.remove(ACCESS_TOKEN_KEY)
  Cookies.remove(REFRESH_TOKEN_KEY)
}

// ==========================================
// USER CONFIGURATION
// ==========================================

// Who is logged in
export const getUser = () => {
  try {
    return getAccessToken()
      ? JSON.parse(localStorage.getItem(USER_KEY))
      : null
  } catch {
    return null
  }
}

export const saveUser = user =>
  localStorage.setItem(USER_KEY, JSON.stringify(user))

export const clearUser = () =>
  localStorage.removeItem(USER_KEY)

// ==========================================
// TOKEN REFRESH
// ==========================================

let refreshing = null

const refreshAccess = async () => {
  const refresh = getRefreshToken()

  if (!refresh) return false

  try {
    const res = await fetch(
      apiUrl('/api/users/token/refresh/'),
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refresh })
      }
    )

    if (!res.ok) return false

    const data = await res.json()

    if (!data.access) return false

    // Save the rotated refresh token if provided.
    saveTokens({
      access: data.access,
      refresh: data.refresh || refresh
    })

    return true

  } catch {
    return false
  }
}

// ==========================================
// CENTRALIZED API REQUEST FUNCTION
// ==========================================

export const apiFetch = async (path, options = {}) => {

  // Send API request
  const send = () => {
    const token = getAccessToken()

    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }

    // Attach access token if available
    if (token !== undefined) {
      headers.Authorization = `Bearer ${token}`
    }

    return fetch(apiUrl(path), {
      ...options,
      headers
    })
  }

  let res = await send()

  // Endpoints that should not trigger automatic refresh
  const isPublicAuthEndpoint = [
    '/api/users/login/',
    '/api/users/register/',
    '/api/users/token/refresh/'
  ].some(endpoint => path.startsWith(endpoint))

  // Handle expired access token
  if (
    res.status === 401 &&
    getAccessToken() !== undefined &&
    !isPublicAuthEndpoint
  ) {

    // Prevent multiple simultaneous refresh requests
    refreshing = refreshing || refreshAccess().finally(() => {
      refreshing = null
    })

    const refreshed = await refreshing

    if (refreshed) {

      // Retry original request with new token
      res = await send()

    } else {

      // Session expired
      clearTokens()
      clearUser()

      window.dispatchEvent(
        new Event('gignest:session-ended')
      )

      res = await send()
    }
  }

  return res
}

// ==========================================
// ERROR HANDLING
// ==========================================

// Supports both:
// { detail: "Error message" }
// { fieldName: ["Error message"] }

export const getErrorMessage = data => {

  const fallback = 'Something went wrong. Please try again.'

  if (!data) return fallback

  if (typeof data.detail === 'string') {
    return data.detail
  }

  const first = Object.entries(data)[0]

  if (!first) return fallback

  const [key, value] = first

  const text = Array.isArray(value)
    ? value[0]
    : String(value)

  return key === 'non_field_errors'
    ? text
    : `${key}: ${text}`
}

// ==========================================
// NUMBER CONVERSION
// ==========================================

export const toNumber = value => Number(value)
