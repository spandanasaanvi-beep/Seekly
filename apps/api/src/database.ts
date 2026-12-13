import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { config as loadEnv } from 'dotenv'
import { fileURLToPath } from 'node:url'
import * as schema from '../../../packages/database/schema.js'

if (process.env.NODE_ENV !== 'production') {
  loadEnv({
    path: fileURLToPath(new URL('../../../.env', import.meta.url)),
    override: false,
  })
}

function createDatabaseClient() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    return null
  }

  const sql = postgres(connectionString, {
    ssl: 'require',
    max: 1,
    prepare: false,
  })

  return drizzle(sql, { schema })
}

export const db = createDatabaseClient()
