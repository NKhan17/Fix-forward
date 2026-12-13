import jwt from 'jsonwebtoken'

function parseDuration(value) {
  const match = /^([1-9]\d*)(s|m|h|d|w|y)$/.exec(value)
  if (!match) {
    throw new Error('JWT_EXPIRES_IN must use a supported duration')
  }
  const amount = Number(match[1])
  const unitMs = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
    w: 7 * 24 * 60 * 60 * 1000,
    y: 365 * 24 * 60 * 60 * 1000,
  }
  return amount * unitMs[match[2]]
}

export function getJwtDurationMs() {
  return parseDuration(process.env.JWT_EXPIRES_IN || '7d')
}

export function createAuthToken(userId, sessionId) {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters')
  }

  return jwt.sign({ sid: sessionId }, secret, {
    algorithm: 'HS256',
    subject: userId.toString(),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })
}
