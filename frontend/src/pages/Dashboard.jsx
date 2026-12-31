import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  Bell,
  Map,
  ScanLine,
  ClipboardList,
  BookOpen,
  Users,
  ShieldCheck,
  Activity,
  FilePlus,
  UserRound,
} from 'lucide-react'
import { useAuth } from '../context/useAuth'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'

const adminModules = [
  [ShieldCheck, 'review'],
  [BookOpen, 'manage'],
  [Users, 'users'],
  [Activity, 'risk'],
  [Bell, 'alerts'],
]
const userModules = [
  [FilePlus, 'report'],
  [ClipboardList, 'reports'],
  [BookOpen, 'species'],
  [ScanLine, 'ai'],
  [Map, 'map'],
  [Bell, 'alerts'],
]

export default function Dashboard() {
  const { user, t } = useAuth()
  const [status, setStatus] = useState('loading')
  const admin = user.role === 'admin'
  const modules = admin ? adminModules : userModules
  useEffect(() => {
    let active = true
    api
      .get('/auth/' + user.role + '-test')
      .then(() => {
        if (active) setStatus('ready')
      })
      .catch((err) => {
        if (active) setStatus(err.message)
      })
    return () => {
      active = false
    }
  }, [user.role])
  if (status === 'loading')
    return (
      <main>
        <LoadingSpinner />
      </main>
    )
  if (status === 'denied') return <Navigate replace to="/unauthorized" />
  if (status !== 'ready')
    return (
      <main role="alert">
        {t[status]} <button onClick={() => location.reload()}>{t.retry}</button>
      </main>
    )
  return (
    <main className={admin ? 'grid lg:grid-cols-[16rem_1fr] gap-7' : ''}>
      {admin && (
        <aside className="bg-forest text-white rounded-2xl p-6 space-y-5">
          <h2>{t.admin}</h2>
          <p className="text-gold">{t.overview}</p>
          {modules.map(([, key]) => (
            <div key={key}>
              {t[key]}
              <small className="block text-white/75">{t.soon}</small>
            </div>
          ))}
          <Link className="flex gap-2 text-white" to="/profile">
            <UserRound size={18} />
            {t.profile}
          </Link>
        </aside>
      )}
      <section>
        <div className="card p-7 sm:p-10 mb-7">
          <span className="uppercase font-semibold tracking-wider text-[#38784c]">
            {t[user.role]}
          </span>
          <h1 className="my-3">
            {t.hello}, {user.full_name}
          </h1>
          <Link to="/profile">{t.profile} →</Link>
        </div>
        <h2 className="mb-4">{t.overview}</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map(([Icon, key]) => (
            <article key={key} className="card p-6">
              <Icon className="text-leaf mb-5" />
              <h3>{t[key]}</h3>
              <p className="mt-1">{t.soon}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
