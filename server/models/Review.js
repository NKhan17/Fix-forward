import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema(
  {
    repairRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RepairRequest',
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: Number.isInteger,
    },
    comment: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true },
)

reviewSchema.index({ repairRequest: 1 }, { unique: true })
reviewSchema.index({ provider: 1, createdAt: -1 })

const Review = mongoose.model('Review', reviewSchema)

export default Review
