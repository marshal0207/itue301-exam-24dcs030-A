import appointmentEvents from '../events/appointmentEvents.js'

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

function formatDate(value) {
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? String(value ?? 'unknown') : date.toISOString().slice(0, 10)
}

appointmentEvents.on('appointment-booked', (appointment = {}) => {
  void (async () => {
    let appointmentNo = 'unknown'
    try {
      appointmentNo = String(appointment?.appointmentNo || 'unknown')
      const doctorName = String(appointment?.doctorName || 'unknown')
      const date = formatDate(appointment?.date)
      const timeSlot = String(appointment?.timeSlot || 'unknown')
      console.log(`[REMINDER] Started for appointment ${appointmentNo}; Doctor: ${doctorName}; Date: ${date}; Time slot: ${timeSlot}`)
      await delay(2000)
      console.log(`[REMINDER] Completed for appointment ${appointmentNo}; Doctor: ${doctorName}; Date: ${date}; Time slot: ${timeSlot}`)
    } catch {
      console.error(`[REMINDER] Failed for appointment ${appointmentNo}.`)
    }
  })()
})
