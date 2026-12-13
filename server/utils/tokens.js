import jwt from 'jsonwebtoken'

export function createAuthToken(userId) {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters')
  }

  return jwt.sign({}, secret, {
    algorithm: 'HS256',
    subject: userId.toString(),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })
}
