import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
export default function ProtectedRoute({ role }) {
  const { user } = useAuth()
  if (!user) return <Navigate replace to="/login" />
  if (role && role !== user.role) return <Navigate replace to="/unauthorized" />
  return <Outlet />
}
