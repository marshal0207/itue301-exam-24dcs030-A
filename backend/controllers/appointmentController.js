import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import Appointment from '../models/Appointment.js'
import Doctor from '../models/Doctor.js'
import appointmentEvents from '../events/appointmentEvents.js'
import asyncHandler from '../utils/asyncHandler.js'
import httpError from '../utils/httpError.js'

const nextStatus = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
}

function validateId(id) {
  if (!/^[a-f\d]{24}$/i.test(id) || !mongoose.Types.ObjectId.isValid(id)) {
    throw httpError(400, 'Appointment ID is invalid.')
  }
}

function makeAppointmentNo() {
  return `MS-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`
}

export const createAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.validatedAppointment
  const doctor = await Doctor.findById(doctorId)
  if (!doctor) throw httpError(404, 'Doctor not found.')
  if (!doctor.isAvailable) throw httpError(400, 'Doctor is currently unavailable.')

  const occupied = await Appointment.findOne({
    doctorId,
    date,
    timeSlot,
    status: { $ne: 'cancelled' },
  }).select('_id')
  if (occupied) throw httpError(409, 'This doctor time slot is already booked.')

  const fee = visitType === 'video'
    ? Math.round(doctor.consultationFee * 0.8)
    : doctor.consultationFee

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const appointment = await Appointment.create({
        appointmentNo: makeAppointmentNo(),
        patientId: req.user.id,
        doctorId,
        date,
        timeSlot,
        visitType,
        fee,
        status: 'booked',
      })

      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: appointment.date,
        timeSlot: appointment.timeSlot,
      })

      return res.status(201).json({
        success: true,
        data: { appointmentNo: appointment.appointmentNo, appointment },
      })
    } catch (error) {
      if (error.code !== 11000) throw error
      if (error.keyPattern?.doctorId) {
        throw httpError(409, 'This doctor time slot is already booked.')
      }
      if (!error.keyPattern?.appointmentNo || attempt === 2) throw error
    }
  }

  throw httpError(500, 'Unable to create the appointment.')
})

export const listMyAppointments = asyncHandler(async (req, res) => {
  let appointments
  let doctorProfile

  if (req.user.role === 'doctor') {
    doctorProfile = await Doctor.findOne({ userId: req.user.id }).select('_id isAvailable')
    if (!doctorProfile) throw httpError(404, 'Doctor profile not found.')

    appointments = await Appointment.find({ doctorId: doctorProfile._id })
      .populate('patientId', 'name email phone')
      .sort({ createdAt: -1 })
  } else {
    appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ createdAt: -1 })
  }

  return res.status(200).json({
    success: true,
    data: {
      appointments,
      ...(doctorProfile ? { doctor: doctorProfile } : {}),
    },
  })
})

export const cancelAppointment = asyncHandler(async (req, res) => {
  validateId(req.params.id)
  const appointment = await Appointment.findOne({
    _id: req.params.id,
    patientId: req.user.id,
  })
  if (!appointment) throw httpError(404, 'Appointment not found.')
  if (appointment.status !== 'booked') {
    throw httpError(400, 'Only booked appointments can be cancelled.')
  }

  const cancelled = await Appointment.findOneAndUpdate(
    { _id: appointment._id, patientId: req.user.id, status: 'booked' },
    { $set: { status: 'cancelled' } },
    { new: true, runValidators: true },
  )
  if (!cancelled) throw httpError(400, 'Only booked appointments can be cancelled.')

  return res.status(200).json({ success: true, data: { appointment: cancelled } })
})

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  validateId(req.params.id)
  const { status } = req.body ?? {}
  const appointment = await Appointment.findById(req.params.id)
  if (!appointment) throw httpError(404, 'Appointment not found.')

  const doctor = await Doctor.findOne({ _id: appointment.doctorId, userId: req.user.id }).select('_id')
  if (!doctor) throw httpError(403, 'You may only update appointments assigned to you.')

  if (typeof status !== 'string' || nextStatus[appointment.status] !== status) {
    throw httpError(400, 'Appointment status must advance to the next permitted status.')
  }

  const updated = await Appointment.findOneAndUpdate(
    { _id: appointment._id, status: appointment.status },
    { $set: { status } },
    { new: true, runValidators: true },
  )
  if (!updated) throw httpError(400, 'Appointment status changed; reload and try again.')

  return res.status(200).json({ success: true, data: { appointment: updated } })
})
