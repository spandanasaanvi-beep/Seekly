import { createMiddleware } from 'hono/factory'
import { verifySession } from './session.js'

export const requireAdmin = createMiddleware(async (c, next) => {
  const verified = await verifySession(c)

  if (!verified) {
    return c.json({ error: 'Authentication required' }, 401)
  }

  if (!verified.user.isActive || verified.user.role !== 'admin') {
    return c.json({ error: 'Administrator access required' }, 403)
  }

  await next()
})
