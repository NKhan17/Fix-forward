import axios from 'axios'

let csrfToken = null

export function setCsrfToken(token) {
  csrfToken = token
}

export function clearCsrfToken() {
  csrfToken = null
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
})

api.interceptors.request.use((config) => {
  if (
    csrfToken &&
    ['post', 'put', 'patch', 'delete'].includes(config.method?.toLowerCase())
  ) {
    config.headers['X-CSRF-Token'] = csrfToken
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
