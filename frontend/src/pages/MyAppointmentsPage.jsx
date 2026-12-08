import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AppointmentCard from '../components/AppointmentCard'
import { useAuth } from '../context/useAuth'
import { apiRequest } from '../services/api'

const statusFilters = ['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled']
const visitFilters = ['All', 'in-person', 'video']

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([])
  const [statusFilter, setStatusFilter] = useState('All')
  const [visitFilter, setVisitFilter] = useState('All')
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancellingId, setCancellingId] = useState(null)
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const appointmentsRequest = useRef(null)

  useEffect(() => {
    let active = true

    async function loadAppointments() {
      try {
        if (appointmentsRequest.current?.token !== token) {
          appointmentsRequest.current = {
            token,
            promise: apiRequest('/appointments/my', {
              token,
              onUnauthorized: () => {
                logout()
                navigate('/')
              },
            }),
          }
        }
        const response = await appointmentsRequest.current.promise
        if (!Array.isArray(response?.data?.appointments)) {
          throw new Error('The appointment list response is invalid.')
        }
        if (active) setAppointments(response.data.appointments)
      } catch (requestError) {
        if (requestError.status !== 401 && active) {
          setError('Unable to load your appointments. Please try again.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadAppointments()
    return () => { active = false }
  }, [token, logout, navigate])

  const filteredAppointments = appointments.filter((appointment) =>
    (statusFilter === 'All' || appointment.status === statusFilter)
    && (visitFilter === 'All' || appointment.visitType === visitFilter),
  )

  const handleCancel = async (appointmentNo) => {
    const selectedAppointment = appointments.find((appointment) => appointment.appointmentNo === appointmentNo)
    if (!selectedAppointment) {
      setFeedback('Unable to find that appointment. Refresh and try again.')
      return
    }

    setFeedback('')
    setCancellingId(selectedAppointment._id)
    try {
      const response = await apiRequest(`/appointments/${selectedAppointment._id}/cancel`, {
        method: 'PATCH',
        token,
        onUnauthorized: () => {
          logout()
          navigate('/')
        },
      })
      const updatedAppointment = response?.data?.appointment
      if (!updatedAppointment?._id) {
        throw new Error('Cancellation succeeded but the updated appointment was not returned.')
      }
      setAppointments((current) =>
        current.map((appointment) =>
          appointment._id === updatedAppointment._id
            ? {
                ...appointment,
                ...updatedAppointment,
                doctorId: updatedAppointment.doctorId?.name
                  ? updatedAppointment.doctorId
                  : appointment.doctorId,
              }
            : appointment,
        ),
      )
      setFeedback(`Appointment ${updatedAppointment.appointmentNo} cancelled.`)
    } catch (requestError) {
      if (requestError.status !== 401) {
        setFeedback(requestError.message || 'Unable to cancel this appointment. Please try again.')
      }
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <section className="page">
      <h1>My Appointments</h1>
      <div className="filters">
        <label>Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            {statusFilters.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label>Visit type
          <select value={visitFilter} onChange={(event) => setVisitFilter(event.target.value)}>
            {visitFilters.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
      </div>
      {feedback && <p className={feedback.startsWith('Unable') ? 'form-error' : 'success-message'} role="status">{feedback}</p>}
      {loading && <p role="status">Loading appointments...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && !error && (
        <div className="appointment-list">
          {filteredAppointments.length === 0
            ? <p>No appointments match the selected filters.</p>
            : filteredAppointments.map((appointment) => (
                <div key={appointment._id} aria-busy={cancellingId === appointment._id}>
                  <AppointmentCard
                    appointmentNo={appointment.appointmentNo}
                    doctorName={appointment.doctorId?.name || 'Doctor'}
                    date={appointment.date}
                    timeSlot={appointment.timeSlot}
                    visitType={appointment.visitType}
                    status={appointment.status}
                    fee={appointment.fee}
                    onCancel={handleCancel}
                  />
                </div>
              ))}
        </div>
      )}
    </section>
  )
}
