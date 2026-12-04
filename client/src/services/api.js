import axios from 'axios'

export const tokenStorageKey = 'fixforward.token'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
})

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem(tokenStorageKey)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? ''
    const isCredentialSubmission = /\/auth\/(login|register)$/.test(url)
    if (error.response?.status === 401 && !isCredentialSubmission) {
      window.dispatchEvent(new Event('fixforward:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export default api
