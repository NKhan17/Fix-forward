import { z } from 'zod'

const httpsUrlSchema = z
  .string()
  .url()
  .refine((value) => {
    try {
      return new URL(value).protocol === 'https:'
    } catch {
      return false
    }
  }, {
    message: 'Image URLs must use HTTPS',
  })

const locationSchema = z
  .object({
    city: z.string().trim().min(2).max(100),
    region: z.string().trim().min(2).max(100),
    country: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().max(20).optional(),
    houseBuilding: z.string().trim().min(1).max(120).optional(),
    streetArea: z.string().trim().min(2).max(160).optional(),
    landmark: z.string().trim().max(120).optional(),
  })
  .strict()

const repairFields = {
  deviceCategory: z.enum(['laptops', 'smartphones']),
  title: z.string().trim().min(3).max(120).optional(),
  brand: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(120),
  issueCategory: z.enum([
    'screen',
    'battery',
    'charging',
    'keyboard',
    'camera',
    'software',
    'performance',
    'water_damage',
    'other',
  ]),
  description: z.string().trim().min(10).max(2000),
  images: z.array(httpsUrlSchema).max(5).default([]),
  location: locationSchema,
}

export const createRepairSchema = z.object(repairFields).strict()

export const updateRepairSchema = z
  .object(repairFields)
  .partial()
  .strict()
  .refine((changes) => Object.keys(changes).length > 0, {
    message: 'Provide at least one repair field to update',
  })

export const cancelRepairSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .default({})

export const repairParamsSchema = z
  .object({
    repairRequestId: z.string().regex(/^[a-f\d]{24}$/i),
  })
  .strict()
