import { betterAuth } from 'better-auth'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { db } from './database.js'
import * as schema from '../../../packages/database/schema.js'
import { loadSeeklyEnv } from './load-env.js'

loadSeeklyEnv()

const isProduction = process.env.NODE_ENV === 'production'
const configuredBaseURL = process.env.BETTER_AUTH_URL?.trim()
const baseURL = configuredBaseURL || (isProduction ? undefined : 'http://127.0.0.1:8787')
const trustedOrigins = isProduction
  ? [
      ...(baseURL ? [baseURL] : []),
      ...(process.env.ALLOWED_ORIGINS?.split(',').map(origin => origin.trim()).filter(Boolean) ?? []),
    ]
  : [
      ...(baseURL ? [baseURL] : []),
      'http://127.0.0.1:5173',
      'http://localhost:5173',
      'http://127.0.0.1:5174',
      'http://localhost:5174',
      ...(process.env.ALLOWED_ORIGINS?.split(',').map(origin => origin.trim()).filter(Boolean) ?? []),
    ]

export const auth = db && process.env.BETTER_AUTH_SECRET ? betterAuth({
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
}) : null
