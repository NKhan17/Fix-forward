import mongoose from 'mongoose'
import { repairStatuses } from './RepairRequest.js'

const repairUpdateSchema = new mongoose.Schema(
  {
    repairRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RepairRequest',
      required: true,
    },
    fromStatus: {
      type: String,
      enum: repairStatuses,
      default: null,
    },
    toStatus: {
      type: String,
      enum: repairStatuses,
      required: true,
    },
    note: { type: String, trim: true, maxlength: 1000, default: '' },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true },
)

repairUpdateSchema.index({ repairRequest: 1, createdAt: 1 })

const RepairUpdate = mongoose.model('RepairUpdate', repairUpdateSchema)

export default RepairUpdate
