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
    connect_timeout: 10,
    idle_timeout: 20,
    max_lifetime: 60 * 30,
  })

  return drizzle(sql, { schema })
}

export const db = createDatabaseClient()
