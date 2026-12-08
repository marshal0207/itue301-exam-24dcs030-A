import jwt from 'jsonwebtoken'

export default function authGuard(req, res, next) {
  const authorization = req.get('authorization')
  const match = authorization?.match(/^Bearer\s+(.+)$/i)

  if (!match) {
    return res.status(401).json({ success: false, message: 'Authentication token is required.' })
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET)
    if (!payload.id || !['patient', 'doctor', 'admin'].includes(payload.role)) {
      return res.status(401).json({ success: false, message: 'Authentication token is invalid.' })
    }
    req.user = { id: payload.id, role: payload.role }
    return next()
  } catch {
    return res.status(401).json({ success: false, message: 'Authentication token is invalid or expired.' })
  }
}
