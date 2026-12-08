import mongoose from 'mongoose'

export async function connectDB() {
  const { MONGO_URI } = process.env
  if (!MONGO_URI) {
    throw new Error('MONGO_URI is not configured.')
  }

  await mongoose.connect(MONGO_URI)

  await Promise.all(
    Object.values(mongoose.models).map((model) => model.init()),
  )

  console.log('MongoDB connected and model indexes are ready.')
}
