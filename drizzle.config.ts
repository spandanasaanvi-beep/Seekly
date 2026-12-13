import { config as loadEnv } from 'dotenv'
import { defineConfig } from 'drizzle-kit'
import { fileURLToPath } from 'node:url'

if (process.env.NODE_ENV !== 'production') {
  loadEnv({
    path: fileURLToPath(new URL('./.env', import.meta.url)),
    override: false,
  })
}

export default defineConfig({
  schema: './packages/database/schema.ts',
  out: './packages/database/migrations_improved',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})
