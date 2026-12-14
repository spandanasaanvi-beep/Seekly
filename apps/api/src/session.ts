import type { Context } from 'hono'
import { eq } from 'drizzle-orm'
import { auth } from './auth.js'
import { db } from './database.js'
import { user } from '../../../packages/database/schema.js'

export async function verifySession(c: Context) {
  if (!db || !auth) {
    return null
  }

  const result = await auth.api.getSession({
    headers: c.req.raw.headers,
    query: {
      disableCookieCache: true,
    },
  })

  if (!result?.session || !result.user) {
    return null
  }

  const [databaseUser] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      role: user.role,
      isActive: user.isActive,
      image: user.image,
    })
    .from(user)
    .where(eq(user.id, result.user.id))
    .limit(1)

  if (!databaseUser || !databaseUser.isActive) {
    return null
  }

  return {
    session: {
      id: result.session.id,
      expiresAt: result.session.expiresAt,
    },
    user: databaseUser,
  }
}
