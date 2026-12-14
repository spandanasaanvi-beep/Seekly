import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from '../../../packages/database/schema.js'
import { loadSeeklyEnv } from './load-env.js'

loadSeeklyEnv()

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
