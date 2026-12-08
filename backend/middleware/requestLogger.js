export default function requestLogger(req, res, next) {
  const startedAt = process.hrtime.bigint()
  const requestPath = req.originalUrl.split('?')[0]

  res.on('finish', () => {
    const responseTime = Number(process.hrtime.bigint() - startedAt) / 1e6
    console.log(`[${req.method}] [${requestPath}] [${res.statusCode}] [${responseTime.toFixed(2)} ms]`)
  })

  next()
}
