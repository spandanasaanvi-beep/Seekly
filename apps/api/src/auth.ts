import { betterAuth } from 'better-auth'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { config as loadEnv } from 'dotenv'
import { fileURLToPath } from 'node:url'
import { db } from './database.js'
import * as schema from '../../../packages/database/schema.js'

if (process.env.NODE_ENV !== 'production') {
  loadEnv({
    path: fileURLToPath(new URL('../../../.env', import.meta.url)),
    override: false,
  })
}

if (!db) {
  throw new Error('Better Auth requires DATABASE_URL')
}

if (!process.env.BETTER_AUTH_SECRET) {
  throw new Error('Better Auth requires BETTER_AUTH_SECRET')
}

const isProduction = process.env.NODE_ENV === 'production'
const configuredBaseURL = process.env.BETTER_AUTH_URL?.trim()
if (isProduction && !configuredBaseURL) {
  throw new Error('BETTER_AUTH_URL is required in production')
}
const baseURL = configuredBaseURL || 'http://127.0.0.1:8787'
const trustedOrigins = isProduction
  ? [
      baseURL,
      ...(process.env.ALLOWED_ORIGINS?.split(',').map(origin => origin.trim()).filter(Boolean) ?? []),
    ]
  : [
      baseURL,
      'http://127.0.0.1:5173',
      'http://localhost:5173',
      ...(process.env.ALLOWED_ORIGINS?.split(',').map(origin => origin.trim()).filter(Boolean) ?? []),
    ]

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
  }),
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'user',
        input: false,
        returned: true,
      },
      isActive: {
        type: 'boolean',
        required: false,
        defaultValue: true,
        input: false,
        returned: true,
      },
    },
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === 'production',
  },
})
