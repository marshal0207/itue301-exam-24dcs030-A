import mongoose from 'mongoose'

const activeStatuses = ['booked', 'checked-in', 'in-consultation', 'completed']

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true, trim: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: Date, required: true },
    timeSlot: { type: String, required: true },
    visitType: { type: String, enum: ['in-person', 'video'], required: true },
    fee: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'],
      default: 'booked',
      required: true,
    },
  },
  { timestamps: true },
)

appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: activeStatuses } },
    name: 'unique_active_doctor_time_slot',
  },
)
appointmentSchema.index({ patientId: 1, date: -1 })

export default mongoose.model('Appointment', appointmentSchema)
