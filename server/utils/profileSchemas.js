import { z } from 'zod'

export const profileAddressSchema = z.object({
  houseBuilding: z.string().trim().min(1).max(120),
  streetArea: z.string().trim().min(2).max(160),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  country: z.string().trim().min(2).max(100),
  pinCode: z.string().trim().min(3).max(20).regex(/^[A-Za-z0-9 -]+$/),
  landmark: z.string().trim().max(120).optional().default(''),
}).strict()

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()).optional(),
  savedAddress: profileAddressSchema.nullable().optional(),
}).strict().refine((changes) => Object.keys(changes).length > 0, {
  message: 'Provide at least one profile field to update',
})
