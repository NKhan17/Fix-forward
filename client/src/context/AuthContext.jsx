import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { tokenStorageKey } from '../services/api'
import { getErrorMessage } from '../utils/errors'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => window.localStorage.getItem(tokenStorageKey))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  const clearAuth = useCallback(() => {
    window.localStorage.removeItem(tokenStorageKey)
    setToken(null)
    setUser(null)
    setAuthError('')
  }, [])

  const refreshUser = useCallback(async () => {
    setAuthError('')
    try {
      const { data } = await api.get('/auth/me')
      setUser({ ...data.user, provider: data.provider })
      return data.user
    } catch (error) {
      if (error.response?.status !== 401) {
        setAuthError(getErrorMessage(error))
      }
      throw error
    }
  }, [])

  useEffect(() => {
    let active = true
    const handleUnauthorized = () => clearAuth()
    window.addEventListener('fixforward:unauthorized', handleUnauthorized)

    if (!token) {
      setLoading(false)
      return () => window.removeEventListener('fixforward:unauthorized', handleUnauthorized)
    }

    setLoading(true)
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (active) setUser({ ...data.user, provider: data.provider })
      })
      .catch((error) => {
        if (!active) return
        if (error.response?.status !== 401) {
          setAuthError(getErrorMessage(error))
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      window.removeEventListener('fixforward:unauthorized', handleUnauthorized)
    }
  }, [clearAuth, token])

  const establishSession = useCallback(async (response) => {
    window.localStorage.setItem(tokenStorageKey, response.token)
    setToken(response.token)
    setLoading(true)
    try {
      const { data } = await api.get('/auth/me')
      setUser({ ...data.user, provider: data.provider })
      setAuthError('')
      return data.user
    } catch (error) {
      clearAuth()
      throw error
    } finally {
      setLoading(false)
    }
  }, [clearAuth])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    return establishSession(data)
  }, [establishSession])

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details)
    return establishSession(data)
  }, [establishSession])

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      authError,
      login,
      register,
      logout: clearAuth,
      refreshUser,
    }),
    [user, token, loading, authError, login, register, clearAuth, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
