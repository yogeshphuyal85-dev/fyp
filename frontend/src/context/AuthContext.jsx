import { useEffect, useState } from 'react'
import { AuthContext } from './useAuth'
import api from '../services/api'
import en from '../locales/en.json'
import ne from '../locales/ne.json'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [guestLanguage, setGuestLanguage] = useState('en')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [failure, setFailure] = useState('')
  const language = user?.language || guestLanguage
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const end = (e) => {
      setUser(null)
      setNotice(e.detail)
    }
    window.addEventListener('session-ended', end)
    api
      .get('/auth/me', { signal: controller.signal })
      .then(({ user }) => {
        if (active) setUser(user)
      })
      .catch((err) => {
        if (!active) return
        if (err.message === 'expired') setNotice('')
        else if (err.message !== 'SUSPENDED') setFailure(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      controller.abort()
      window.removeEventListener('session-ended', end)
    }
  }, [])

  async function login(values) {
    const { user } = await api.post('/auth/login', values)
    setNotice('')
    setUser(user)
  }
  async function register(values) {
    await api.post('/auth/register', { ...values, language })
    setNotice('created')
  }
  async function signOut(passwords) {
    if (passwords) await api.put('/auth/password', passwords)
    else await api.post('/auth/logout')
    setGuestLanguage(language)
    setNotice(passwords ? 'changed' : '')
    setUser(null)
  }
  async function profile(values) {
    const { user: data } = await api.put('/auth/profile', values)
    setUser((old) => old && { ...old, full_name: data.full_name, email: data.email })
  }
  async function changeLanguage(language) {
    if (!user) return setGuestLanguage(language)
    await api.patch('/auth/language', { language })
    setUser((old) => old && { ...old, language })
  }
  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        notice,
        failure,
        language,
        t: language === 'ne' ? ne : en,
        login,
        register,
        profile,
        logout: () => signOut(),
        changePassword: signOut,
        changeLanguage,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
