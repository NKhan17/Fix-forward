import mongoose from 'mongoose'

const authSessionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    csrfHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true },
)

authSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

const AuthSession = mongoose.model('AuthSession', authSessionSchema)

export default AuthSession
