import bcrypt from 'bcrypt'
import mongoose from 'mongoose'

const savedAddressSchema = new mongoose.Schema(
  {
    houseBuilding: { type: String, required: true, trim: true, maxlength: 120 },
    streetArea: { type: String, required: true, trim: true, maxlength: 160 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    state: { type: String, required: true, trim: true, maxlength: 100 },
    country: { type: String, required: true, trim: true, maxlength: 100 },
    pinCode: { type: String, required: true, trim: true, maxlength: 20 },
    landmark: { type: String, trim: true, maxlength: 120, default: '' },
  },
  { _id: false },
)

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    password: {
      type: String,
      required: true,
      select: false,
      minlength: 8,
      maxlength: 72,
    },
    role: {
      type: String,
      enum: ['customer', 'provider', 'admin'],
      default: 'customer',
      required: true,
    },
    savedAddress: { type: savedAddressSchema, default: null },
    privacyPolicyVersion: { type: String, trim: true, default: '' },
    privacyPolicyAcceptedAt: { type: Date, default: null },
    termsVersion: { type: String, trim: true, default: '' },
    termsAcceptedAt: { type: Date, default: null },
  },
  { timestamps: true },
)

userSchema.index({ email: 1 }, { unique: true })

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12)
  }
})

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.password)
}

userSchema.set('toJSON', {
  transform(_document, result) {
    delete result.password
    delete result.__v
    delete result.privacyPolicyVersion
    delete result.privacyPolicyAcceptedAt
    delete result.termsVersion
    delete result.termsAcceptedAt
    return result
  },
})

const User = mongoose.model('User', userSchema)

export default User
