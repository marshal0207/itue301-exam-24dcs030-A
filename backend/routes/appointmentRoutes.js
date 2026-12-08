import { Router } from 'express'
import {
  cancelAppointment,
  createAppointment,
  listMyAppointments,
  updateAppointmentStatus,
} from '../controllers/appointmentController.js'
import authGuard from '../middleware/authGuard.js'
import authorize from '../middleware/authorize.js'
import validateAppointment from '../middleware/validateAppointment.js'

const router = Router()
router.post('/', authGuard, authorize('patient'), validateAppointment, createAppointment)
router.get('/my', authGuard, authorize('patient', 'doctor'), listMyAppointments)
router.patch('/:id/cancel', authGuard, authorize('patient'), cancelAppointment)
router.patch('/:id/status', authGuard, authorize('doctor'), updateAppointmentStatus)

export default router
