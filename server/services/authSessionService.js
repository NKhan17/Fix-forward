import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import AuthSession from '../models/AuthSession.js'
import AppError from '../utils/AppError.js'
import { createAuthToken, getJwtDurationMs } from '../utils/tokens.js'

function hashCsrfToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

export async function createAuthSession(userId) {
  const sessionId = randomUUID()
  const csrfToken = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + getJwtDurationMs())

  await AuthSession.create({
    sessionId,
    user: userId,
    csrfHash: hashCsrfToken(csrfToken),
    expiresAt,
  })

  return {
    sessionId,
    csrfToken,
    expiresAt,
    token: createAuthToken(userId, sessionId),
  }
}

export async function findActiveAuthSession(sessionId, userId) {
  return AuthSession.findOne({
    sessionId,
    user: userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  })
}

export async function issueCsrfToken(sessionId) {
  const csrfToken = randomBytes(32).toString('base64url')
  const session = await AuthSession.findOneAndUpdate(
    {
      sessionId,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    { $set: { csrfHash: hashCsrfToken(csrfToken) } },
    { returnDocument: 'after' },
  )
  if (!session) {
    throw new AppError('The authentication session is no longer active', 401, 'INVALID_SESSION')
  }
  return csrfToken
}

export async function revokeAuthSession(sessionId) {
  await AuthSession.updateOne(
    { sessionId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  )
}

export function csrfTokenMatches(token, session) {
  if (!token || !session?.csrfHash) return false
  const suppliedHash = hashCsrfToken(token)
  const suppliedBuffer = Buffer.from(suppliedHash, 'hex')
  const sessionBuffer = Buffer.from(session.csrfHash, 'hex')
  return suppliedBuffer.length === sessionBuffer.length &&
    timingSafeEqual(suppliedBuffer, sessionBuffer)
}
