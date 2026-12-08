import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function NavBar() {
  const { token, role, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <nav className="navbar" aria-label="Primary navigation">
      <Link className="brand" to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'}>
        MediSlot
      </Link>
      {token && (
        <div className="nav-links">
          {role === 'patient' && (
            <>
              <Link to="/book">Book Appointment</Link>
              <Link to="/my-appointments">My Appointments</Link>
            </>
          )}
          {role === 'doctor' && <Link to="/doctor">Doctor Panel</Link>}
          <button type="button" className="link-button" onClick={handleLogout}>Logout</button>
        </div>
      )}
      {!token && (
        <div className="nav-links">
          <Link to="/">Sign In</Link>
        </div>
      )}
    </nav>
  )
}
