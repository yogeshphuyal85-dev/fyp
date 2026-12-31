import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { dashboard, useAuth } from '../context/useAuth'
export default function Home() {
  const { t, user } = useAuth()
  return (
    <main className="card grid md:grid-cols-2">
      <section className="p-8 lg:p-16 my-auto">
        <h1 className="text-4xl lg:text-6xl">{t.tag}</h1>
        <p className="text-lg my-6">{t.intro}</p>
        <div className="flex flex-wrap gap-5 items-center">
          <Link className="primary" to={user ? dashboard(user) : '/login'}>
            {user ? t.dashboard : t.login}
            <ArrowRight size={18} />
          </Link>
          {!user && <Link to="/register">{t.register}</Link>}
        </div>
      </section>
      <div className="landscape" />
    </main>
  )
}
