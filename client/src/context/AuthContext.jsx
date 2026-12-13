import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { clearCsrfToken, setCsrfToken } from '../services/api'
import { getErrorMessage } from '../utils/errors'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState('')

  const clearAuth = useCallback(() => {
    clearCsrfToken()
    setUser(null)
    setAuthError('')
  }, [])

  const refreshUser = useCallback(async () => {
    setAuthError('')
    try {
      const { data } = await api.get('/auth/me')
      setUser({ ...data.user, provider: data.provider })
      const csrfResponse = await api.get('/auth/csrf')
      setCsrfToken(csrfResponse.data.csrfToken)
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

    setLoading(true)
    api
      .get('/auth/me')
      .then(async ({ data }) => {
        if (!active) return
        setUser({ ...data.user, provider: data.provider })
        const csrfResponse = await api.get('/auth/csrf')
        if (active) setCsrfToken(csrfResponse.data.csrfToken)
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
  }, [clearAuth])

  const establishSession = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get('/auth/me')
      setUser({ ...data.user, provider: data.provider })
      const csrfResponse = await api.get('/auth/csrf')
      setCsrfToken(csrfResponse.data.csrfToken)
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
    await api.post('/auth/login', credentials)
    return establishSession()
  }, [establishSession])

  const register = useCallback(async (details) => {
    await api.post('/auth/register', details)
    return establishSession()
  }, [establishSession])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      clearCsrfToken()
      clearAuth()
    }
  }, [clearAuth])

  const value = useMemo(
    () => ({
      user,
      loading,
      authError,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, loading, authError, login, register, logout, refreshUser],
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
