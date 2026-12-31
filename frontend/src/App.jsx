import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import AuthProvider from './context/AuthContext'
import { useAuth } from './context/useAuth'
import Navbar from './components/Navbar'
import PublicRoute from './components/PublicRoute'
import ProtectedRoute from './components/ProtectedRoute'
import LoadingSpinner from './components/LoadingSpinner'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'

function Message({ denied }) {
  const { t } = useAuth()
  return (
    <main>
      <h1>{denied ? '403 · ' + t.denied : '404 · ' + t.missing}</h1>
      <Link to="/">{t.home}</Link>
    </main>
  )
}

function Content() {
  const { t, loading, failure } = useAuth()
  if (loading)
    return (
      <main>
        <LoadingSpinner />
      </main>
    )
  if (failure)
    return (
      <main className="card p-10">
        <p role="alert">{t[failure]}</p>
        <button className="primary mt-4" onClick={() => location.reload()}>
          {t.retry}
        </button>
      </main>
    )
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route element={<ProtectedRoute role="user" />}>
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>
        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="/admin/dashboard" element={<Dashboard />} />
        </Route>
        <Route path="/unauthorized" element={<Message denied />} />
        <Route path="*" element={<Message />} />
      </Routes>
    </>
  )
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Content />
      </AuthProvider>
    </BrowserRouter>
  )
}
