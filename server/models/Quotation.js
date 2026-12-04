import mongoose from 'mongoose'

const quotationSchema = new mongoose.Schema(
  {
    repairRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RepairRequest',
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
    },
    estimatedCost: { type: Number, required: true, min: 0.01 },
    estimatedCompletionDays: { type: Number, required: true, min: 1, max: 365 },
    diagnosis: { type: String, required: true, trim: true, maxlength: 1000 },
    proposedSolution: { type: String, required: true, trim: true, maxlength: 2000 },
    warrantyDays: { type: Number, required: true, min: 0, max: 3650, default: 0 },
    status: {
      type: String,
      enum: ['OPEN', 'ACCEPTED', 'CLOSED'],
      default: 'OPEN',
      required: true,
    },
  },
  { timestamps: true },
)

quotationSchema.index(
  { repairRequest: 1, provider: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'OPEN' },
    name: 'one_open_quotation_per_provider_and_request',
  },
)
quotationSchema.index({ repairRequest: 1, status: 1, estimatedCost: 1 })

const Quotation = mongoose.model('Quotation', quotationSchema)

export default Quotation
