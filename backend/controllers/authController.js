import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import httpError from '../utils/httpError.js'

function safeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  }
}

function createToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  )
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body ?? {}
  if (
    typeof name !== 'string' || !name.trim()
    || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    || typeof password !== 'string' || !password
    || typeof phone !== 'string' || !/^\d{10}$/.test(phone)
  ) {
    throw httpError(400, 'Name, valid email, password, and a 10-digit phone number are required.')
  }

  const user = await User.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    phone,
    role: 'patient',
  })

  return res.status(201).json({ success: true, data: { user: safeUser(user) } })
})

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body ?? {}
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw httpError(400, 'Email and password are required.')
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password')
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw httpError(401, 'Email or password is incorrect.')
  }

  return res.status(200).json({
    success: true,
    data: {
      token: createToken(user),
      user: safeUser(user),
    },
  })
})
