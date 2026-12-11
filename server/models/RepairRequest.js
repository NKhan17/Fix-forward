import mongoose from 'mongoose'

const repairStatuses = [
  'REPORTED',
  'QUOTED',
  'ACCEPTED',
  'REPAIRING',
  'READY',
  'COLLECTED',
  'CANCELLED',
]

const locationSchema = new mongoose.Schema(
  {
    city: { type: String, required: true, trim: true, maxlength: 100 },
    region: { type: String, required: true, trim: true, maxlength: 100 },
    country: { type: String, required: true, trim: true, maxlength: 100 },
    postalCode: { type: String, trim: true, maxlength: 20 },
    houseBuilding: { type: String, trim: true, maxlength: 120 },
    streetArea: { type: String, trim: true, maxlength: 160 },
    landmark: { type: String, trim: true, maxlength: 120 },
  },
  { _id: false },
)

const repairRequestSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    deviceCategory: {
      type: String,
      enum: ['laptops', 'smartphones'],
      required: true,
    },
    title: { type: String, trim: true, maxlength: 120, default: '' },
    brand: { type: String, required: true, trim: true, maxlength: 80 },
    model: { type: String, required: true, trim: true, maxlength: 120 },
    issueCategory: {
      type: String,
      enum: [
        'screen',
        'battery',
        'charging',
        'keyboard',
        'camera',
        'software',
        'performance',
        'water_damage',
        'other',
      ],
      required: true,
    },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    images: {
      type: [
        {
          type: String,
          trim: true,
          validate: {
            validator(value) {
              try {
                return new URL(value).protocol === 'https:'
              } catch {
                return false
              }
            },
            message: 'Repair image URLs must use HTTPS',
          },
        },
      ],
      default: [],
      validate: {
        validator: (images) => images.length <= 5,
        message: 'A repair request can include at most five images',
      },
    },
    location: { type: locationSchema, required: true },
    status: {
      type: String,
      enum: repairStatuses,
      default: 'REPORTED',
      required: true,
    },
    acceptedQuotation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      default: null,
    },
    selectedProvider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      default: null,
    },
  },
  { timestamps: true },
)

repairRequestSchema.index({ customer: 1, createdAt: -1 })
repairRequestSchema.index({ status: 1, deviceCategory: 1, 'location.city': 1 })

const RepairRequest = mongoose.model('RepairRequest', repairRequestSchema)

export { repairStatuses }
export default RepairRequest
