import mongoose from 'mongoose'
import {
  normalizeLocality,
  normalizePinCodeValues,
  normalizeServiceAreaValues,
} from '../utils/localityMatching.js'

const shopAddressSchema = new mongoose.Schema(
  {
    houseBuilding: { type: String, required: true, trim: true, maxlength: 120 },
    streetArea: { type: String, required: true, trim: true, maxlength: 160 },
    locality: { type: String, trim: true, maxlength: 100, default: '' },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    state: { type: String, required: true, trim: true, maxlength: 100 },
    pinCode: { type: String, required: true, trim: true, maxlength: 20 },
    landmark: { type: String, trim: true, maxlength: 120, default: '' },
  },
  { _id: false },
)

const providerSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    businessName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    contactNumber: { type: String, trim: true, maxlength: 20, default: '' },
    shopAddress: { type: shopAddressSchema, default: null },
    profileImage: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator(value) {
          if (!value) return true
          try {
            return new URL(value).protocol === 'https:'
          } catch {
            return false
          }
        },
        message: 'Provider profile images must use HTTPS',
      },
    },
    serviceCategories: {
      type: [
        {
          type: String,
          enum: ['laptops', 'smartphones'],
        },
      ],
      required: true,
      validate: {
        validator: (categories) => categories.length > 0,
        message: 'Select at least one service category',
      },
    },
    serviceAreas: {
      type: [
        {
          type: String,
          trim: true,
          minlength: 2,
          maxlength: 100,
        },
      ],
      required: true,
      validate: {
        validator: (areas) => areas.length > 0,
        message: 'Add at least one service area',
      },
    },
    normalizedServiceAreas: {
      type: [String],
      default: [],
    },
    cityWideCoverage: { type: Boolean, default: false },
    coverageCity: { type: String, trim: true, maxlength: 100, default: '' },
    normalizedCoverageCity: { type: String, default: '' },
    coveredPinCodes: {
      type: [String],
      default: [],
    },
    normalizedCoveredPinCodes: {
      type: [String],
      default: [],
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      required: true,
    },
    verificationReviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verificationReviewedAt: { type: Date, default: null },
    verificationReason: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
)

providerSchema.index({ owner: 1 }, { unique: true })
providerSchema.index({ normalizedServiceAreas: 1, verificationStatus: 1 })
providerSchema.index({ normalizedCoveredPinCodes: 1 })
providerSchema.index({ normalizedCoverageCity: 1, cityWideCoverage: 1 })

providerSchema.pre('save', function normalizeCoverageValues() {
  this.normalizedServiceAreas = normalizeServiceAreaValues(this.serviceAreas)
  this.normalizedCoveredPinCodes = normalizePinCodeValues(this.coveredPinCodes)
  this.normalizedCoverageCity = normalizeLocality(this.coverageCity)
})

const Provider = mongoose.model('Provider', providerSchema)

export default Provider
