import { z } from 'zod'

export const createQuotationSchema = z
  .object({
    estimatedCost: z.number().positive().max(100000000),
    estimatedCompletionDays: z.number().int().min(1).max(365),
    diagnosis: z.string().trim().min(5).max(1000),
    proposedSolution: z.string().trim().min(5).max(2000),
    warrantyDays: z.number().int().min(0).max(3650).default(0),
  })
  .strict()

export const progressSchema = z
  .object({
    status: z.enum(['REPAIRING', 'READY']),
    note: z.string().trim().max(1000).optional(),
  })
  .strict()

export const collectionSchema = z
  .object({
    note: z.string().trim().max(1000).optional(),
  })
  .strict()
  .default({})

export const quotationParamsSchema = z
  .object({
    repairRequestId: z.string().regex(/^[a-f\d]{24}$/i),
    quotationId: z.string().regex(/^[a-f\d]{24}$/i),
  })
  .strict()
