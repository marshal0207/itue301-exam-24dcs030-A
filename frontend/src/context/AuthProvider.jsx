import { useMemo, useState } from 'react'
import { AuthContext } from './authContext'

const EMPTY_AUTH = { user: null, token: null, role: null }
const VALID_ROLES = new Set(['patient', 'doctor', 'admin'])

function normalizeAuth(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null

  const payload = value.data && typeof value.data === 'object'
    ? (value.data.data && typeof value.data.data === 'object' ? value.data.data : value.data)
    : value
  const user = payload.user
  const token = payload.token
  const role = payload.role || (user && user.role)

  if (
    !user
    || typeof user !== 'object'
    || Array.isArray(user)
    || typeof token !== 'string'
    || !token.trim()
    || !VALID_ROLES.has(role)
    || (user.role && user.role !== role)
  ) {
    return null
  }

  return {
    user: { ...user, role },
    token,
    role,
  }
}

function readPersistedAuth() {
  try {
    const saved = localStorage.getItem('medislot_auth')
    if (!saved) return EMPTY_AUTH

    const auth = normalizeAuth(JSON.parse(saved))
    if (auth) return auth

    localStorage.removeItem('medislot_auth')
  } catch {
    try {
      localStorage.removeItem('medislot_auth')
    } catch {
      return EMPTY_AUTH
    }
  }

  return EMPTY_AUTH
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readPersistedAuth)

  const login = (authResponse) => {
    const nextAuth = normalizeAuth(authResponse)
    if (!nextAuth) throw new Error('The authentication response is invalid.')

    localStorage.setItem('medislot_auth', JSON.stringify(nextAuth))
    setAuth(nextAuth)
    return nextAuth
  }

  const logout = () => {
    localStorage.removeItem('medislot_auth')
    setAuth(EMPTY_AUTH)
  }

  const value = useMemo(() => ({ ...auth, login, logout }), [auth])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
