import { useState } from 'react'

const statuses = ['booked', 'checked-in', 'in-consultation', 'completed']

export default function DoctorPanel() {
  const [isAvailable, setIsAvailable] = useState(true)
  const [appointments, setAppointments] = useState([
    { id: '1', appointmentNo: 'MS-2001', patientName: 'Amit Shah', date: '12/12/2026', timeSlot: '09:30', status: 'booked' },
    { id: '2', appointmentNo: 'MS-2002', patientName: 'Priya Patel', date: '12/12/2026', timeSlot: '10:00', status: 'checked-in' },
  ])

  const updateStatus = (id, status) => {
    setAppointments((current) =>
      current.map((appointment) => appointment.id === id ? { ...appointment, status } : appointment),
    )
  }

  return (
    <section className="page">
      <h1>Doctor Panel</h1>
      <div className="doctor-tools card">
        <label className="availability-toggle">
          <input type="checkbox" checked={isAvailable} onChange={(event) => setIsAvailable(event.target.checked)} />
          Available for appointments
        </label>
      </div>
      <div className="appointment-list">
        {appointments.map((appointment) => (
          <article className="card doctor-appointment" key={appointment.id}>
            <h3>{appointment.appointmentNo} - {appointment.patientName}</h3>
            <p>{appointment.date} at {appointment.timeSlot}</p>
            <label>Status
              <select value={appointment.status} onChange={(event) => updateStatus(appointment.id, event.target.value)}>
                {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
          </article>
        ))}
      </div>
    </section>
  )
}
