import { z } from 'zod'
import { normalizeLocality, normalizePinCode } from './localityMatching.js'

const serviceCategorySchema = z.enum(['laptops', 'smartphones'])

const safeText = z.string().trim().min(2).max(100).refine(
  (value) => !/[<>]/.test(value),
  { message: 'Use a plain locality name without HTML characters' },
)

const shopAddressSchema = z.object({
  houseBuilding: z.string().trim().min(1).max(120),
  streetArea: z.string().trim().min(2).max(160),
  locality: z.string().trim().max(100).optional().default(''),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pinCode: z.string().trim().min(3).max(20).regex(/^[A-Za-z0-9 -]+$/),
  landmark: z.string().trim().max(120).optional().default(''),
}).strict()

export const updateProviderProfileSchema = z.object({
  ownerName: z.string().trim().min(2).max(80).optional(),
  businessName: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  contactNumber: z.preprocess(
    (value) => value === '' ? '' : value,
    z.string().trim().max(20).refine(
      (value) => value === '' || /^[+0-9() -]{7,20}$/.test(value),
      { message: 'Enter a valid business contact number' },
    ).optional(),
  ),
  shopAddress: shopAddressSchema.nullable().optional(),
  serviceCategories: z.array(serviceCategorySchema).min(1).max(2).refine(
    (categories) => new Set(categories).size === categories.length,
    { message: 'Service categories must be unique' },
  ).optional(),
  serviceAreas: z.array(safeText).min(1).max(20).optional(),
  cityWideCoverage: z.boolean().optional(),
  coverageCity: safeText.optional(),
  coveredPinCodes: z.array(
    z.string().trim().min(3).max(20).regex(/^[A-Za-z0-9 -]+$/),
  ).max(20).optional(),
}).strict().superRefine((data, context) => {
  if (data.serviceAreas) {
    const normalized = data.serviceAreas.map(normalizeLocality)
    if (new Set(normalized).size !== normalized.length) {
      context.addIssue({
        code: 'custom',
        path: ['serviceAreas'],
        message: 'Service areas must be unique after normalization',
      })
    }
  }
  if (data.coveredPinCodes) {
    const normalized = data.coveredPinCodes.map(normalizePinCode)
    if (new Set(normalized).size !== normalized.length) {
      context.addIssue({
        code: 'custom',
        path: ['coveredPinCodes'],
        message: 'PIN codes must be unique after normalization',
      })
    }
  }
}).refine((changes) => Object.keys(changes).length > 0, {
  message: 'Provide at least one provider profile field to update',
})
