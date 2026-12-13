const jwt = require('jsonwebtoken')

function requireAdmin(req, res, next) {
  const jwtSecret = process.env.JWT_SECRET
  if (!jwtSecret || jwtSecret.length < 32) {
    return res.status(503).json({ error: 'Yönetici kimlik doğrulaması sunucuda yapılandırılmamış' })
  }

  const authorization = req.get('authorization') || ''
  const match = /^Bearer\s+(\S+)$/i.exec(authorization)
  if (!match) {
    return res.status(401).json({ error: 'Yönetici girişi gerekli' })
  }

  let claims
  try {
    claims = jwt.verify(match[1], jwtSecret, {
      algorithms: ['HS256'],
      audience: 'yakaci-admin',
      issuer: 'yakaci-backend',
    })
  } catch {
    return res.status(401).json({ error: 'Yönetici oturumu geçersiz veya süresi dolmuş' })
  }

  if (claims.sub !== 'admin' || claims.role !== 'admin') {
    return res.status(401).json({ error: 'Geçersiz yönetici oturumu' })
  }
  req.admin = claims
  return next()
}

module.exports = requireAdmin
