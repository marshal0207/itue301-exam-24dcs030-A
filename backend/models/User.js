import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    phone: {
      type: String,
      required: true,
      validate: {
        validator: (value) => /^\d{10}$/.test(value),
        message: 'Phone must contain exactly 10 digits.',
      },
    },
    role: { type: String, enum: ['patient', 'doctor', 'admin'], required: true, default: 'patient' },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, value) {
        delete value.password
        delete value.__v
        return value
      },
    },
  },
)

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12)
  }
})

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.password)
}

export default mongoose.model('User', userSchema)
