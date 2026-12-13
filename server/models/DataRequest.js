import mongoose from 'mongoose'

const dataRequestSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['customer', 'provider'],
      required: true,
    },
    requestType: {
      type: String,
      enum: ['access', 'correction', 'deletion'],
      required: true,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    status: {
      type: String,
      enum: ['submitted', 'in_review', 'completed', 'rejected'],
      default: 'submitted',
      required: true,
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
  },
  { timestamps: true },
)

dataRequestSchema.index({ status: 1, createdAt: 1 })

const DataRequest = mongoose.model('DataRequest', dataRequestSchema)

export default DataRequest
