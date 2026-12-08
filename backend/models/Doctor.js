import mongoose from 'mongoose'

const doctorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    specialization: { type: String, required: true, trim: true },
    consultationFee: { type: Number, required: true, min: 100, max: 5000 },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true },
)

export default mongoose.model('Doctor', doctorSchema)
