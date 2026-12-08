import mongoose from 'mongoose'
import Doctor from '../models/Doctor.js'
import cache from '../utils/cache.js'
import asyncHandler from '../utils/asyncHandler.js'
import httpError from '../utils/httpError.js'

const DOCTORS_CACHE_KEY = 'doctors:all'

function validateId(id) {
  if (!/^[a-f\d]{24}$/i.test(id) || !mongoose.Types.ObjectId.isValid(id)) {
    throw httpError(400, 'Doctor ID is invalid.')
  }
}

export const listDoctors = asyncHandler(async (_req, res) => {
  const cachedDoctors = cache.get(DOCTORS_CACHE_KEY)
  if (cachedDoctors !== undefined) {
    res.set('X-Cache', 'HIT')
    return res.status(200).json({
      success: true,
      data: { doctors: cachedDoctors },
    })
  }

  const doctors = await Doctor.find()
    .select('name specialization consultationFee isAvailable')
    .sort({ name: 1 })
    .lean()

  cache.set(DOCTORS_CACHE_KEY, doctors)
  res.set('X-Cache', 'MISS')
  return res.status(200).json({ success: true, data: { doctors } })
})

export const updateDoctor = asyncHandler(async (req, res) => {
  validateId(req.params.id)

  const updates = {}
  for (const field of ['name', 'specialization', 'consultationFee', 'isAvailable']) {
    if (Object.hasOwn(req.body ?? {}, field)) updates[field] = req.body[field]
  }
  if (Object.keys(updates).length === 0) {
    throw httpError(400, 'At least one supported doctor field is required.')
  }
  if (Object.hasOwn(updates, 'isAvailable') && typeof updates.isAvailable !== 'boolean') {
    throw httpError(400, 'isAvailable must be a boolean.')
  }
  if (Object.hasOwn(updates, 'name') && (typeof updates.name !== 'string' || !updates.name.trim())) {
    throw httpError(400, 'Doctor name must be a non-empty string.')
  }
  if (Object.hasOwn(updates, 'specialization') && (typeof updates.specialization !== 'string' || !updates.specialization.trim())) {
    throw httpError(400, 'Specialization must be a non-empty string.')
  }

  const doctor = await Doctor.findById(req.params.id)
  if (!doctor) throw httpError(404, 'Doctor not found.')
  if (!doctor.userId || doctor.userId.toString() !== req.user.id) {
    throw httpError(403, 'You may only update your own doctor profile.')
  }

  Object.assign(doctor, updates)
  await doctor.save()
  cache.del(DOCTORS_CACHE_KEY)
  return res.status(200).json({ success: true, data: { doctor } })
})
