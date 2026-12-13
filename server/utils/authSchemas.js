import { z } from 'zod'

const serviceCategorySchema = z.enum(['laptops', 'smartphones'])

const registrationSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
    password: z
      .string()
      .min(8)
      .refine((password) => Buffer.byteLength(password, 'utf8') <= 72, {
        message: 'Password must be no more than 72 bytes',
      }),
    role: z.enum(['customer', 'provider']).default('customer'),
    privacyAccepted: z.boolean().optional(),
    termsAccepted: z.boolean().optional(),
    businessName: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    serviceCategories: z
      .array(serviceCategorySchema)
      .min(1)
      .max(2)
      .refine((categories) => new Set(categories).size === categories.length, {
        message: 'Service categories must be unique',
      })
      .optional(),
    serviceAreas: z
      .array(z.string().trim().min(2).max(100))
      .min(1)
      .max(20)
      .optional(),
  })
  .strict()
  .superRefine((data, context) => {
    if (data.role === 'provider') {
      for (const field of ['businessName', 'serviceCategories', 'serviceAreas']) {
        if (!data[field]) {
          context.addIssue({
            code: 'custom',
            path: [field],
            message: `${field} is required for provider registration`,
          })
        }
      }
    } else if (
      data.businessName !== undefined ||
      data.description !== undefined ||
      data.serviceCategories !== undefined ||
      data.serviceAreas !== undefined
    ) {
      context.addIssue({
        code: 'custom',
        message: 'Provider business details are only valid for provider accounts',
      })
    }
  })

const loginSchema = z
  .object({
    email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
    password: z
      .string()
      .min(1)
      .refine((password) => Buffer.byteLength(password, 'utf8') <= 72, {
        message: 'Password must be no more than 72 bytes',
      }),
  })
  .strict()

export { loginSchema, registrationSchema }
