import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function ProtectedRoute({ children, role }) {
  const { token, role: userRole } = useAuth()

  if (!token) return <Navigate to="/" replace />
  if (role && userRole !== role) {
    const destination = userRole === 'doctor'
      ? '/doctor'
      : userRole === 'patient'
        ? '/my-appointments'
        : '/'
    return <Navigate to={destination} replace />
  }
  return children
}
