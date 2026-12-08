import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import Doctor from '../models/Doctor.js'
import User from '../models/User.js'

async function seedData() {
  const email = process.env.DEMO_DOCTOR_EMAIL?.trim().toLowerCase()
  const password = process.env.DEMO_DOCTOR_PASSWORD
  if (!email || !password || password.length < 12 || password.startsWith('replace-with-')) {
    throw new Error('Set DEMO_DOCTOR_EMAIL and a strong DEMO_DOCTOR_PASSWORD (at least 12 characters) in backend/.env.')
  }

  await connectDB()

  let user = await User.findOne({ email }).select('+password')
  if (user && user.role !== 'doctor') {
    throw new Error('The configured demo email already belongs to a non-doctor account; choose a different email.')
  }
  if (!user) {
    user = await User.create({
      name: 'Dr Patel',
      email,
      password,
      phone: '9999999999',
      role: 'doctor',
    })
  }

  const doctors = [
    { name: 'Dr Patel', specialization: 'Cardiologist', consultationFee: 500, isAvailable: true, userId: user._id },
    { name: 'Dr Shah', specialization: 'Dermatologist', consultationFee: 700, isAvailable: true },
    { name: 'Dr Mehta', specialization: 'Neurologist', consultationFee: 1000, isAvailable: false },
  ]

  for (const doctor of doctors) {
    const { name, ...values } = doctor
    await Doctor.findOneAndUpdate(
      { name },
      { $set: values },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    )
  }

  console.log('Seeded three doctors and the configured demo doctor account.')
}

try {
  await seedData()
} catch {
  console.error('Seeding failed. Check the configured demo credentials and MongoDB availability.')
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
