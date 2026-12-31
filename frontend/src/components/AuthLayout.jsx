import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import AccountForm from './AccountForm'

export default function AuthLayout({ mode }) {
  const { t, notice } = useAuth()
  const login = mode === 'login'
  return (
    <main className="auth card grid md:grid-cols-2">
      <div className="landscape flex items-end p-6 lg:p-12">
        <h2 className="text-white text-2xl lg:text-4xl">{t.tag}</h2>
      </div>
      <section className="p-6 sm:p-10 lg:p-14 my-auto">
        <h1>{login ? t.welcome : t.register}</h1>
        <p className="mt-2 mb-6">{login ? t.access : t.intro}</p>
        {login && notice && (
          <p className="mb-4" role={['created', 'changed'].includes(notice) ? 'status' : 'alert'}>
            {t[notice]}
          </p>
        )}
        <AccountForm mode={mode} />
        <p className="text-center mt-6">
          {login ? t.newHere : t.existing}{' '}
          <Link to={login ? '/register' : '/login'}>{login ? t.register : t.login}</Link>
        </p>
      </section>
    </main>
  )
}
