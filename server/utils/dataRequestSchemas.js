import { z } from 'zod'

export const createDataRequestSchema = z.object({
  requestType: z.enum(['access', 'correction', 'deletion']),
  details: z.string().trim().max(2000).optional().default(''),
}).strict()

export const dataRequestParamsSchema = z.object({
  dataRequestId: z.string().regex(/^[a-f\d]{24}$/i),
}).strict()

export const updateDataRequestSchema = z.object({
  status: z.enum(['in_review', 'completed', 'rejected']),
  adminNote: z.string().trim().max(1000).optional().default(''),
}).strict()
