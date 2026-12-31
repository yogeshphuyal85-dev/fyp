import { useState } from 'react'
import { useAuth } from '../context/useAuth'
import AccountForm from '../components/AccountForm'
import { Logout } from '../components/Navbar'

export default function Profile() {
  const { t, user, language, changeLanguage } = useAuth()
  const initials = user.full_name
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => [...n][0])
    .join('')
    .toUpperCase()
  return (
    <main>
      <div className="flex flex-wrap gap-4 items-center mb-7">
        <span className="rounded-full bg-forest text-gold p-4 text-xl">{initials}</span>
        <div className="mr-auto">
          <h1>{user.full_name}</h1>
          <p>
            {t.role} · {t[user.role]} &nbsp; {t.status} · {t[user.status]}
          </p>
        </div>
        <Logout />
      </div>
      <div className="grid md:grid-cols-2 gap-6 items-start">
        <section className="card p-6 sm:p-9">
          <h2 className="mb-5">{t.profile}</h2>
          <AccountForm mode="profile" />
          <LanguagePreference {...{ t, language, changeLanguage }} />
        </section>
        <section className="card p-6 sm:p-9">
          <h2>{t.change}</h2>
          <p className="mt-2 mb-5">{t.sessions}</p>
          <AccountForm mode="change" />
        </section>
      </div>
    </main>
  )
}

function LanguagePreference({ language, changeLanguage, t }) {
  const [status, setStatus] = useState('')
  return (
    <div className="mt-6 border-t border-black/10 pt-4">
      <label>
        {t.language}
        <select
          className="ml-4"
          disabled={status === 'loading'}
          value={language}
          onChange={async (e) => {
            setStatus('loading')
            try {
              await changeLanguage(e.target.value)
              setStatus('saved')
            } catch (err) {
              setStatus(err.message)
            }
          }}
        >
          <option value="en">English</option>
          <option value="ne">नेपाली</option>
        </select>
      </label>
      <p role="status">{t[status]}</p>
    </div>
  )
}
