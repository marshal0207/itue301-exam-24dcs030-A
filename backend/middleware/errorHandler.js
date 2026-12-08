export function notFoundHandler(_req, res) {
  return res.status(404).json({ success: false, message: 'Route not found.' })
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return

  let status = error.status || 500
  let message = status >= 500 ? 'An unexpected server error occurred.' : error.message

  if (error.name === 'ValidationError') {
    status = 400
    message = 'Request data is invalid.'
  } else if (error.name === 'CastError') {
    status = 400
    message = 'A request ID or value is invalid.'
  } else if (error.code === 11000) {
    status = 409
    message = 'A record with these details already exists.'
  } else if (error.type === 'entity.parse.failed') {
    status = 400
    message = 'Request body contains invalid JSON.'
  }

  if (status < 400 || status > 599) {
    status = 500
    message = 'An unexpected server error occurred.'
  }

  if (status >= 500) console.error('Request failed with an internal server error.')
  return res.status(status).json({ success: false, message })
}
