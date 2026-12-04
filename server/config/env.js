import { z } from 'zod'

function isOrigin(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && url.origin === value
  } catch {
    return false
  }
}

const optionalCredential = z.preprocess(
  (value) => value === '' ? undefined : value,
  z.string().trim().min(1).optional(),
)

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(5000),
  CLIENT_URL: z.string().url().refine(isOrigin, {
    message: 'must be an origin without a path or trailing slash',
  }).default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d*(s|m|h|d|w|y)$/).default('7d'),
  CLOUDINARY_CLOUD_NAME: optionalCredential,
  CLOUDINARY_API_KEY: optionalCredential,
  CLOUDINARY_API_SECRET: optionalCredential,
}).superRefine((environment, context) => {
  const cloudinaryCredentials = [
    environment.CLOUDINARY_CLOUD_NAME,
    environment.CLOUDINARY_API_KEY,
    environment.CLOUDINARY_API_SECRET,
  ]
  const configuredCloudinaryCredentials = cloudinaryCredentials.filter(Boolean).length

  if (configuredCloudinaryCredentials > 0 && configuredCloudinaryCredentials < 3) {
    context.addIssue({
      code: 'custom',
      path: ['CLOUDINARY_API_SECRET'],
      message: 'all three Cloudinary credentials must be configured together',
    })
  }

  if (environment.NODE_ENV === 'production') {
    if (!environment.CLIENT_URL.startsWith('https://')) {
      context.addIssue({
        code: 'custom',
        path: ['CLIENT_URL'],
        message: 'must use HTTPS in production',
      })
    }

    if (configuredCloudinaryCredentials !== 3) {
      context.addIssue({
        code: 'custom',
        path: ['CLOUDINARY_API_SECRET'],
        message: 'all Cloudinary credentials are required in production',
      })
    }
  }
})

export function loadConfig(environment = process.env) {
  const result = environmentSchema.safeParse(environment)

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ')
    throw new Error(`Invalid server environment configuration: ${details}`)
  }

  return {
    port: result.data.PORT,
    nodeEnv: result.data.NODE_ENV,
    clientUrl: result.data.CLIENT_URL,
    mongoUri: result.data.MONGODB_URI,
    jwtSecret: result.data.JWT_SECRET,
    jwtExpiresIn: result.data.JWT_EXPIRES_IN,
  }
}
