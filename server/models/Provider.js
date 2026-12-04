import mongoose from 'mongoose'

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

const Provider = mongoose.model('Provider', providerSchema)

export default Provider
