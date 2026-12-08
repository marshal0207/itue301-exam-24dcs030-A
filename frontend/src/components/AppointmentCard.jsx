function formatAppointmentDate(value) {
  if (typeof value !== 'string') return value
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return value

  const isoDate = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/)
  if (!isoDate) return value

  return `${isoDate[3]}/${isoDate[2]}/${isoDate[1]}`
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusClass = status.toLowerCase().replaceAll(' ', '-')

  return (
    <article className="appointment-card">
      <div className="appointment-heading">
        <div>
          <span className="appointment-number">{appointmentNo}</span>
          <h3>{doctorName}</h3>
        </div>
        <div className="badges">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span className={`status-badge ${statusClass}`}>{status}</span>
        </div>
      </div>
      <dl className="appointment-details">
        <div><dt>Date</dt><dd>{formatAppointmentDate(date)}</dd></div>
        <div><dt>Time</dt><dd>{timeSlot}</dd></div>
        <div><dt>Visit type</dt><dd>{visitType}</dd></div>
        <div><dt>Fee</dt><dd>Rs {fee}</dd></div>
      </dl>
      {status === 'booked' && (
        <button type="button" className="cancel-button" onClick={() => onCancel(appointmentNo)}>
          Cancel
        </button>
      )}
    </article>
  )
}
