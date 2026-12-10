import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { Session, UserRole } from '../types/auth.ts'

interface ProtectedRouteProps {
  user: Session | null
  requiredRole?: UserRole
  children: ReactNode
}

export default function ProtectedRoute({ user, requiredRole, children }: ProtectedRouteProps) {
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/" replace />
  }

  return children
}
