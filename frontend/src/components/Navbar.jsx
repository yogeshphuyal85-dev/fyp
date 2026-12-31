import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { PawPrint, Languages, LogOut } from 'lucide-react'
import { useAuth, dashboard } from '../context/useAuth'

export function Logout() {
  const { logout, t } = useAuth()
  const [error, setError] = useState('')
  return (
    <div>
      <button
        className="inline-flex items-center gap-2"
        onClick={() => logout().catch((e) => setError(e.message))}
      >
        <LogOut size={17} />
        {t.logout}
      </button>
      {error && <p role="alert">{t[error]}</p>}
    </div>
  )
}

export default function Navbar() {
  const { user, t, language, changeLanguage } = useAuth()
  const { pathname } = useLocation()
  const [status, setStatus] = useState('')
  async function select(e) {
    setStatus('loading')
    try {
      await changeLanguage(e.target.value)
      setStatus('')
    } catch (err) {
      setStatus(err.message)
    }
  }
  return (
    <header className="bg-white border-b border-black/5">
      <nav className="mx-auto max-w-7xl flex flex-wrap items-center gap-4 px-4 sm:px-8 py-5">
        <Link to="/" className="brand mr-auto flex items-center gap-2">
          <span className="rounded-xl bg-forest text-gold p-2">
            <PawPrint size={23} />
          </span>
          <span>
            WildGuard <span className="text-[#38784c]">Nepal</span>
          </span>
        </Link>
        {user && (
          <div className="flex flex-wrap gap-5 items-center order-last w-full lg:w-auto lg:order-none">
            <NavLink to={dashboard(user)}>{t.dashboard}</NavLink>
            <NavLink to="/profile">{t.profile}</NavLink>
            {pathname !== '/profile' && <Logout />}
          </div>
        )}
        {pathname !== '/profile' && (
          <label className="flex items-center gap-1">
            <Languages size={17} />
            <select
              aria-label={t.language}
              value={language}
              disabled={status === 'loading'}
              onChange={select}
            >
              <option value="en">English</option>
              <option value="ne">नेपाली</option>
            </select>
          </label>
        )}
        {status && <span role="status">{t[status]}</span>}
      </nav>
    </header>
  )
}
