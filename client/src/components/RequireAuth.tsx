import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { access } = useAuth()
  const loc = useLocation()
  if (!access) {
    return <Navigate to="/splash" state={{ from: loc.pathname }} replace />
  }
  return <>{children}</>
}
