import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { apiRequest } from '../services/api'

const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30']

function getLocalDateInputValue(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default function BookAppointmentPage() {
  const [doctorId, setDoctorId] = useState('')
  const [date, setDate] = useState('')
  const [timeSlot, setTimeSlot] = useState('')
  const [visitType, setVisitType] = useState('in-person')
  const [message, setMessage] = useState('')
  const [isSuccess, setIsSuccess] = useState(false)
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(true)
  const [doctorsError, setDoctorsError] = useState('')
  const [isBooking, setIsBooking] = useState(false)
  const [doctors, setDoctors] = useState([])
  const [minimumDate] = useState(getLocalDateInputValue)
  const { token, logout } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    let active = true

    async function loadDoctors() {
      try {
        const response = await apiRequest('/doctors')
        if (!Array.isArray(response?.data?.doctors)) {
          throw new Error('The doctor list response is invalid.')
        }
        if (active) setDoctors(response.data.doctors)
      } catch (error) {
        if (active) setDoctorsError(error.message || 'Unable to load doctors. Please try again.')
      } finally {
        if (active) setIsLoadingDoctors(false)
      }
    }

    loadDoctors()
    return () => { active = false }
  }, [])

  const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId)
  const estimatedFee = useMemo(() => {
    if (!selectedDoctor) return null
    return visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
  }, [selectedDoctor, visitType])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage('')
    setIsSuccess(false)
    if (!doctorId || !date || !timeSlot) {
      setMessage('Doctor, date and time slot are required.')
      return
    }
    if (!selectedDoctor?.isAvailable) {
      setMessage('This doctor is currently unavailable.')
      return
    }

    setIsBooking(true)
    try {
      const response = await apiRequest('/appointments', {
        method: 'POST',
        token,
        onUnauthorized: () => {
          logout()
          navigate('/')
        },
        body: { doctorId, date, timeSlot, visitType },
      })
      const appointmentNo = response?.data?.appointmentNo
      if (!appointmentNo) throw new Error('Booking succeeded but no appointment number was returned.')
      setIsSuccess(true)
      setMessage(`Booking successful. Appointment number: ${appointmentNo}`)
    } catch (error) {
      if (error.status !== 401) setMessage(error.message || 'Unable to book this appointment. Please try again.')
    } finally {
      setIsBooking(false)
    }
  }

  return (
    <section className="page">
      <h1>Book an Appointment</h1>
      {isLoadingDoctors && <p role="status">Loading doctors...</p>}
      {doctorsError && <p className="form-error" role="alert">{doctorsError}</p>}
      {!isLoadingDoctors && !doctorsError && (
        <form onSubmit={handleSubmit} className="form booking-form card">
          <label>Doctor
            <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)} required>
              <option value="">Select a doctor</option>
              {doctors.map((doctor) => (
                <option key={doctor._id} value={doctor._id} disabled={!doctor.isAvailable}>
                  {doctor.name} - {doctor.specialization} - {doctor.isAvailable ? `Rs ${doctor.consultationFee}` : 'Unavailable'}
                </option>
              ))}
            </select>
          </label>
          <label>Date
            <input type="date" value={date} min={minimumDate} onChange={(event) => setDate(event.target.value)} required />
          </label>
          <label>Time slot
            <select value={timeSlot} onChange={(event) => setTimeSlot(event.target.value)} required>
              <option value="">Select a time slot</option>
              {timeSlots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
            </select>
          </label>
          <fieldset>
            <legend>Visit type</legend>
            <label className="radio-label"><input type="radio" value="in-person" checked={visitType === 'in-person'} onChange={(event) => setVisitType(event.target.value)} /> In-person</label>
            <label className="radio-label"><input type="radio" value="video" checked={visitType === 'video'} onChange={(event) => setVisitType(event.target.value)} /> Video</label>
          </fieldset>
          {estimatedFee !== null && <p className="fee-estimate">Estimated fee: <strong>Rs {estimatedFee}</strong></p>}
          {message && <p className={isSuccess ? 'success-message' : 'form-error'} role={isSuccess ? 'status' : 'alert'}>{message}</p>}
          <button type="submit" disabled={isBooking}>
            {isBooking ? 'Booking...' : 'Book Appointment'}
          </button>
        </form>
      )}
    </section>
  )
}
