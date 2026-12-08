import 'dotenv/config'
import app from './app.js'
import { connectDB } from './config/db.js'

const port = Number(process.env.PORT) || 5000

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be configured with at least 32 characters.')
  process.exit(1)
}

try {
  await connectDB()
  app.listen(port, () => {
    console.log(`MediSlot API listening on port ${port}.`)
  })
} catch {
  console.error('Backend startup failed. Check MONGO_URI and MongoDB availability.')
  process.exit(1)
}
