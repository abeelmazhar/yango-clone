import { Navigate } from 'react-router-dom'
import { useAuth } from '../../app/AuthProvider'
import type { AuthRole } from '../../lib/auth'

export function RequireRole({ role, children }: { role: AuthRole; children: React.ReactNode }) {
  const { token, role: current } = useAuth()
  if (!token || !current) return <Navigate to={role === 'user' ? '/auth/login' : '/driver/login'} replace />
  if (current !== role) return <Navigate to={current === 'user' ? '/app' : '/driver'} replace />
  return children
}


