import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { apiRequest } from '../services/api'

const statuses = ['booked', 'checked-in', 'in-consultation', 'completed']

function formatAppointmentDate(value) {
  if (typeof value !== 'string') return 'Date unavailable'
  const isoDate = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/)
  if (!isoDate) return value
  return `${isoDate[3]}/${isoDate[2]}/${isoDate[1]}`
}

export default function DoctorPanel() {
  const [doctorId, setDoctorId] = useState(null)
  const [isAvailable, setIsAvailable] = useState(false)
  const [isUpdatingAvailability, setIsUpdatingAvailability] = useState(false)
  const [availabilityError, setAvailabilityError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [statusErrors, setStatusErrors] = useState({})
  const [appointments, setAppointments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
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
        const doctor = response?.data?.doctor
        if (
          !doctor
          || typeof doctor._id !== 'string'
          || typeof doctor.isAvailable !== 'boolean'
        ) {
          throw new Error('The doctor profile response is invalid.')
        }
        if (active) {
          setDoctorId(doctor._id)
          setIsAvailable(doctor.isAvailable)
          setAppointments(response.data.appointments)
        }
      } catch (error) {
        if (active && error.status !== 401) {
          setLoadError(error.message || 'Unable to load doctor appointments. Please try again.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    loadAppointments()
    return () => { active = false }
  }, [token, logout, navigate])

  const updateAvailability = async (event) => {
    const nextAvailability = event.target.checked
    setAvailabilityError('')
    setIsUpdatingAvailability(true)

    try {
      const response = await apiRequest(`/doctors/${doctorId}`, {
        method: 'PATCH',
        body: { isAvailable: nextAvailability },
        token,
        onUnauthorized: () => {
          logout()
          navigate('/')
        },
      })
      const updatedDoctor = response?.data?.doctor
      if (updatedDoctor?._id !== doctorId || updatedDoctor.isAvailable !== nextAvailability) {
        throw new Error('The server did not confirm the requested availability.')
      }
      setIsAvailable(nextAvailability)
    } catch (error) {
      if (error.status !== 401) {
        setAvailabilityError(error.message || 'Unable to update availability. Please try again.')
      }
    } finally {
      setIsUpdatingAvailability(false)
    }
  }

  const updateStatus = async (id, status) => {
    setStatusErrors((current) => ({ ...current, [id]: '' }))
    setUpdatingId(id)

    try {
      const response = await apiRequest(`/appointments/${id}/status`, {
        method: 'PATCH',
        body: { status },
        token,
        onUnauthorized: () => {
          logout()
          navigate('/')
        },
      })
      const updatedAppointment = response?.data?.appointment
      if (updatedAppointment?._id !== id || updatedAppointment.status !== status) {
        throw new Error('The server did not confirm the requested appointment status.')
      }

      setAppointments((current) =>
        current.map((appointment) =>
          appointment._id === id
            ? {
                ...appointment,
                ...updatedAppointment,
                patientId: updatedAppointment.patientId?.name
                  ? updatedAppointment.patientId
                  : appointment.patientId,
              }
            : appointment,
        ),
      )
    } catch (error) {
      if (error.status !== 401) {
        setStatusErrors((current) => ({
          ...current,
          [id]: error.message || 'Unable to update appointment status. Please try again.',
        }))
      }
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <section className="page">
      <h1>Doctor Panel</h1>
      <div className="doctor-tools card">
        <label className="availability-toggle">
          <input
            type="checkbox"
            checked={isAvailable}
            disabled={isLoading || isUpdatingAvailability || !doctorId || Boolean(loadError)}
            onChange={updateAvailability}
          />
          Available for appointments
        </label>
        {availabilityError && <p className="form-error" role="alert">{availabilityError}</p>}
      </div>
      {isLoading && <p role="status">Loading doctor appointments...</p>}
      {loadError && <p className="form-error" role="alert">{loadError}</p>}
      {!isLoading && !loadError && appointments.length === 0 && (
        <p>No appointments have been booked with you yet.</p>
      )}
      {!isLoading && !loadError && appointments.length > 0 && (
        <div className="appointment-list">
          {appointments.map((appointment) => (
            <article className="card doctor-appointment" key={appointment._id}>
              <h3>{appointment.appointmentNo} - {appointment.patientId?.name || 'Patient'}</h3>
              <p>{formatAppointmentDate(appointment.date)} at {appointment.timeSlot}</p>
              <p>
                Patient: {appointment.patientId?.email || 'Email unavailable'}
                {appointment.patientId?.phone ? ` | ${appointment.patientId.phone}` : ''}
              </p>
              <p>Visit type: {appointment.visitType} | Fee: Rs {appointment.fee}</p>
              {appointment.status === 'cancelled'
                ? <p>Status: cancelled</p>
                : (
                    <label>Status
                      <select
                        value={appointment.status}
                        disabled={updatingId === appointment._id}
                        onChange={(event) => updateStatus(appointment._id, event.target.value)}
                      >
                        {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </label>
                  )}
              {statusErrors[appointment._id] && (
                <p className="form-error" role="alert">{statusErrors[appointment._id]}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
