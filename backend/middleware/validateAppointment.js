import mongoose from 'mongoose'
import httpError from '../utils/httpError.js'

const allowedTimeSlots = new Set([
  '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30',
])

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export default function validateAppointment(req, _res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body ?? {}

  if (typeof doctorId !== 'string' || !/^[a-f\d]{24}$/i.test(doctorId) || !mongoose.Types.ObjectId.isValid(doctorId)) {
    return next(httpError(400, 'A valid doctor ID is required.'))
  }
  if (!isValidDate(date)) {
    return next(httpError(400, 'Date must be a valid YYYY-MM-DD date.'))
  }

  const today = new Date()
  const todayDate = `${today.getUTCFullYear()}-${String(today.getUTCMonth() + 1).padStart(2, '0')}-${String(today.getUTCDate()).padStart(2, '0')}`
  if (date < todayDate) {
    return next(httpError(400, 'Appointment date cannot be in the past.'))
  }
  if (!allowedTimeSlots.has(timeSlot)) {
    return next(httpError(400, 'Time slot is invalid.'))
  }
  if (!['in-person', 'video'].includes(visitType)) {
    return next(httpError(400, 'Visit type must be in-person or video.'))
  }

  req.validatedAppointment = {
    doctorId,
    date: new Date(`${date}T00:00:00.000Z`),
    timeSlot,
    visitType,
  }
  return next()
}
