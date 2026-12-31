import { Navigate, Outlet } from 'react-router-dom'
import { useAuth, dashboard } from '../context/useAuth'
export default function PublicRoute() {
  const { user } = useAuth()
  return user ? <Navigate replace to={dashboard(user)} /> : <Outlet />
}
