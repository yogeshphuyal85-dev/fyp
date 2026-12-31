import { LoaderCircle } from 'lucide-react'
import { useAuth } from '../context/useAuth'
export default function LoadingSpinner() {
  const { t } = useAuth()
  return (
    <LoaderCircle
      role="status"
      aria-label={t.loading}
      className="mx-auto motion-safe:animate-spin"
    />
  )
}
