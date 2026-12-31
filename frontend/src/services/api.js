import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  timeout: 12000,
  headers: { 'X-WildGuard': '1' },
})
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status
    const code = error.response?.data?.code
    const login = error.config?.url === '/auth/login'
    const key =
      code ||
      {
        400: 'badInput',
        401: login ? 'invalid' : 'expired',
        403: 'denied',
        409: 'duplicate',
        429: 'limited',
      }[status] ||
      (status ? 'failed' : 'offline')
    if (!login && (status === 401 || code === 'SUSPENDED'))
      window.dispatchEvent(new CustomEvent('session-ended', { detail: key }))
    return Promise.reject(new Error(key))
  },
)
export default api
