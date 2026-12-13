import { z } from 'zod'

function isOrigin(value) {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && url.origin === value
  } catch {
    return false
  }

}

function parseOrigins(value) {
  return value.split(',').map((origin) => origin.trim()).filter(Boolean)
}

const optionalCredential = z.preprocess(
  (value) => value === '' ? undefined : value,
  z.string().trim().min(1).optional(),
)

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(5000),
  CLIENT_URL: z.string().min(1).refine(
    (value) => parseOrigins(value).length > 0 && parseOrigins(value).every(isOrigin),
    { message: 'must contain one or more origins without paths or trailing slashes' },
  ).default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d*(s|m|h|d|w|y)$/).default('7d'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).optional(),
  CLOUDINARY_CLOUD_NAME: optionalCredential,
  CLOUDINARY_API_KEY: optionalCredential,
  CLOUDINARY_API_SECRET: optionalCredential,
  GEOCODING_PROVIDER_URL: optionalCredential,
  GEOCODING_API_KEY: optionalCredential,
  GEOCODING_API_KEY_PARAM: optionalCredential,
  GEOCODING_ATTRIBUTION_LABEL: optionalCredential,
  GEOCODING_ATTRIBUTION_URL: optionalCredential,
  GEOCODING_CONTACT_EMAIL: optionalCredential,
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
    if (!parseOrigins(environment.CLIENT_URL).every((origin) => origin.startsWith('https://'))) {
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
    clientUrl: parseOrigins(result.data.CLIENT_URL)[0],
    clientUrls: parseOrigins(result.data.CLIENT_URL),
    mongoUri: result.data.MONGODB_URI,
    jwtSecret: result.data.JWT_SECRET,
    jwtExpiresIn: result.data.JWT_EXPIRES_IN,
    cookieSameSite: result.data.COOKIE_SAME_SITE,
  }
}
