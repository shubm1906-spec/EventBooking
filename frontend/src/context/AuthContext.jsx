import { createContext, useCallback, useEffect, useMemo, useState } from 'react'

import {
  ACCESS_TOKEN_KEY,
  USER_STORAGE_KEY,
  clearStoredSession,
  getStoredTokens,
  setStoredSession,
} from '../services/api'
import { authService } from '../services/authService'

export const AuthContext = createContext(null)

function readInitialUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readInitialUser)
  const [initializing, setInitializing] = useState(
    () => Boolean(localStorage.getItem(ACCESS_TOKEN_KEY))
  )

  useEffect(() => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY)
    if (!token) {
      return
    }

    let cancelled = false
    authService
      .getMe()
      .then((profile) => {
        if (!cancelled) {
          setUser(profile)
          setStoredSession({ user: profile })
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredSession()
          setUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setInitializing(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const handleExpired = () => {
      clearStoredSession()
      setUser(null)
    }
    window.addEventListener('etbs:session-expired', handleExpired)
    return () => window.removeEventListener('etbs:session-expired', handleExpired)
  }, [])

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials)
    setStoredSession({
      access: data.access,
      refresh: data.refresh,
      user: data.user,
    })
    setUser(data.user)
    return data.user
  }, [])

  const loginAdmin = useCallback(async (credentials) => {
    const data = await authService.loginAdmin(credentials)
    setStoredSession({
      access: data.access,
      refresh: data.refresh,
      user: data.user,
    })
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload)
    setStoredSession({
      access: data.access,
      refresh: data.refresh,
      user: data.user,
    })
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    const { refresh } = getStoredTokens()
    try {
      await authService.logout(refresh)
    } catch {
      // Clear local session even if token already expired on the server
    } finally {
      clearStoredSession()
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      initializing,
      login,
      loginAdmin,
      register,
      logout,
    }),
    [user, initializing, login, loginAdmin, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
