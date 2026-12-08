import cors from 'cors'
import express from 'express'
import appointmentRoutes from './routes/appointmentRoutes.js'
import authRoutes from './routes/authRoutes.js'
import doctorRoutes from './routes/doctorRoutes.js'
import './listeners/reminderListener.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import requestLogger from './middleware/requestLogger.js'

const app = express()

app.use(requestLogger)
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '20kb' }))
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/doctors', doctorRoutes)
app.use('/api/v1/appointments', appointmentRoutes)
app.use(notFoundHandler)
app.use(errorHandler)

export default app
