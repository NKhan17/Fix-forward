import { z } from 'zod'

export const providerParamsSchema = z
  .object({
    providerId: z.string().regex(/^[a-f\d]{24}$/i),
  })
  .strict()

export const providerDecisionSchema = z
  .object({
    decision: z.enum(['approve', 'reject']),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
