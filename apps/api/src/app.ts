import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { config as loadEnv } from 'dotenv'
import { fileURLToPath } from 'node:url'
import { and, eq, sql } from 'drizzle-orm'
import { isSupabaseConfigured } from './config.js'
import { db } from './database.js'
import { createApplicationImageSignedUrl, uploadApplicationImage } from './storage.js'
import { auth } from './auth.js'
import { verifySession } from './session.js'
import { requireAdmin } from './admin.js'
import { applications, categories, conversations, conversationParticipants, matchHistory, matches, applicationStatusHistory } from '../../../packages/database/schema.js'
import { createDuplicateHash, getMatchOwnership, runMatching, scoreMatch } from './matching.js'

if (process.env.NODE_ENV !== 'production') {
  loadEnv({
    path: fileURLToPath(new URL('../../../.env', import.meta.url)),
    override: false,
  })
}

const app = new Hono()
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',').map(origin => origin.trim()).filter(Boolean) ?? [
  'http://127.0.0.1:5173',
  'http://localhost:5173',
]
app.use('*', cors({ origin: allowedOrigins, credentials: true }))

app.all('/api/auth/*', c => auth.handler(c.req.raw))

app.get('/api/session', async c => {
  const verified = await verifySession(c)
  if (!verified) {
    return c.json({ authenticated: false, user: null }, 401)
  }
  return c.json({ authenticated: true, ...verified })
})

const adminRoutes = new Hono()
adminRoutes.use('*', requireAdmin)
adminRoutes.get('/session-check', async c => {
  const verified = await verifySession(c)
  if (!verified || verified.user.role !== 'admin' || !verified.user.isActive) {
    return c.json({ authorized: false }, 403)
  }
  return c.json({ authorized: true, user: verified.user })
})
app.route('/api/admin', adminRoutes)

app.get('/health', (c) => c.json({ status: 'ok', databaseConfigured: Boolean(process.env.DATABASE_URL) }))

app.get('/api/config/status', (c) => c.json({
  databaseConfigured: Boolean(process.env.DATABASE_URL),
  drizzleConfigured: db !== null,
  authConfigured: Boolean(process.env.BETTER_AUTH_SECRET && process.env.DATABASE_URL),
  supabaseConfigured: isSupabaseConfigured(process.env),
  aiVisionConfigured: Boolean(process.env.AI_VISION_PROVIDER && process.env.AI_VISION_API_KEY),
  emailConfigured: Boolean(process.env.EMAIL_PROVIDER && process.env.EMAIL_API_KEY),
}))

app.get('/api/applications', (c) => c.json({
  configured: Boolean(process.env.DATABASE_URL),
  items: [],
  message: process.env.DATABASE_URL ? undefined : 'Database is not configured.',
}))

app.get('/api/applications/public', async c => {
  if (!db) {
    return c.json({ configured: false, items: [], message: 'Database is not configured.' }, 503)
  }

  const query = c.req.query('q')?.trim()
  const category = c.req.query('category')?.trim()
  const type = c.req.query('type')?.trim()
  const limitParam = Number(c.req.query('limit') ?? '24')
  const limit = Number.isInteger(limitParam) ? Math.min(Math.max(limitParam, 1), 50) : 24

  const conditions = [sql`true`]
  if (query) {
    conditions.push(sql`(item_name ilike ${`%${query}%`} or description ilike ${`%${query}%`} or location_name ilike ${`%${query}%`})`)
  }
  if (category) {
    conditions.push(sql`category = ${category}`)
  }
  if (type === 'lost' || type === 'found') {
    conditions.push(sql`type = ${type}`)
  }

  const result = await db.execute(sql`
    SELECT id, public_id, type, item_name, description, category,
           location_name, event_date, created_at, public_reference_image_path
    FROM seekly_public_applications
    WHERE ${sql.join(conditions, sql` AND `)}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `)

  return c.json({ configured: true, items: [...result] })
})

app.post('/api/applications', async c => {
  const verified = await verifySession(c)
  if (!verified) {
    return c.json({ error: 'Authentication required' }, 401)
  }
  if (!db) {
    return c.json({ error: 'Database is not configured.' }, 503)
  }

  let body: {
    type?: unknown
    name?: unknown
    description?: unknown
    category?: unknown
    publicLocation?: unknown
    location?: unknown
    date?: unknown
    details?: unknown
  }
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Invalid JSON body.' }, 400)
  }

  const textValue = (value: unknown) => typeof value === 'string' ? value.trim() : ''
  const type = textValue(body.type).toLowerCase()
  const name = textValue(body.name)
  const description = textValue(body.description)
  const categoryName = textValue(body.category)
  const publicLocation = textValue(body.publicLocation)
  const location = textValue(body.location)
  const date = textValue(body.date)
  const details = textValue(body.details) || null

  if (type !== 'lost' && type !== 'found') {
    return c.json({ error: 'Application type must be lost or found.' }, 400)
  }
  if (name.length < 2 || name.length > 120) {
    return c.json({ error: 'Item name must be between 2 and 120 characters.' }, 400)
  }
  if (description.length < 10 || description.length > 3000) {
    return c.json({ error: 'Description must be between 10 and 3000 characters.' }, 400)
  }
  if (!categoryName || categoryName.length > 80) {
    return c.json({ error: 'Please select a valid category.' }, 400)
  }
  if (publicLocation.length < 2 || publicLocation.length > 160) {
    return c.json({ error: 'Public location must be between 2 and 160 characters.' }, 400)
  }
  if (location.length < 2 || location.length > 240) {
    return c.json({ error: 'Exact location must be between 2 and 240 characters.' }, 400)
  }

  const eventDate = new Date(`${date}T00:00:00.000Z`)
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(eventDate.getTime())) {
    return c.json({ error: 'Please provide a valid event date.' }, 400)
  }

  let categoryId: string | null = null
  const [existingCategory] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.name, categoryName))
    .limit(1)

  if (existingCategory) {
    categoryId = existingCategory.id
  } else {
    await db.insert(categories).values({ name: categoryName }).onConflictDoNothing({ target: categories.name })
    const [createdCategory] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.name, categoryName))
      .limit(1)
    categoryId = createdCategory?.id ?? null
  }

  const publicId = `SKL-${crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`
  const duplicateHash = createDuplicateHash({
    itemName: name,
    description,
    categoryName,
    publicLocationName: publicLocation,
    eventDate,
  })
  const [application] = await db.insert(applications).values({
    publicId,
    userId: verified.user.id,
    type,
    itemName: name,
    description,
    categoryId,
    locationName: location,
    publicLocationName: publicLocation,
    eventDate,
    identifyingDetails: details,
    duplicateHash,
    status: 'pending_review',
  }).returning()

  if (!application) {
    return c.json({ error: 'Application could not be saved.' }, 500)
  }

  let matchingError: string | null = null
  const matching = await runMatching(application.id)
  if (matching.error) {
    matchingError = matching.error
  }

  return c.json({
    application,
    matching: {
      candidatesCreated: matching.created,
      status: matching.error ? 'failed' : 'completed',
      ...(matching.error ? { error: 'Automatic matching could not complete.' } : {}),
    },
  }, 201)
})

app.get('/api/applications/mine', async c => {
  const verified = await verifySession(c)
  if (!verified) {
    return c.json({ error: 'Authentication required' }, 401)
  }
  if (!db) {
    return c.json({ error: 'Database is not configured.' }, 503)
  }

  const type = c.req.query('type')?.trim().toLowerCase()
  const conditions = [eq(applications.userId, verified.user.id)]
  if (type === 'lost' || type === 'found') {
    conditions.push(eq(applications.type, type))
  }

  const rows = await db
    .select({
      id: applications.id,
      publicId: applications.publicId,
      type: applications.type,
      itemName: applications.itemName,
      description: applications.description,
      locationName: applications.locationName,
      publicLocationName: applications.publicLocationName,
      eventDate: applications.eventDate,
      identifyingDetails: applications.identifyingDetails,
      status: applications.status,
      createdAt: applications.createdAt,
      updatedAt: applications.updatedAt,
    })
    .from(applications)
    .where(and(...conditions))
    .orderBy(applications.createdAt)

  return c.json({ applications: [...rows].reverse() })
})

app.get('/api/applications/:id/private', async c => {
  const verified = await verifySession(c)
  if (!verified) {
    return c.json({ error: 'Authentication required' }, 401)
  }
  if (!db) {
    return c.json({ error: 'Database is not configured.' }, 503)
  }

  const applicationId = c.req.param('id')
  const [application] = await db.execute(sql`
    SELECT id, public_id, type, item_name, description, location_name,
           public_location_name, latitude, longitude, identifying_details,
           user_id, status, event_date, created_at
    FROM applications
    WHERE id = ${applicationId}
    LIMIT 1
  `)
    .then(rows => [...rows])
    .catch(() => [])

  if (!application) {
    return c.json({ error: 'Application not found.' }, 404)
  }

  const appRecord = application as Record<string, unknown>
  let authorized = appRecord.user_id === verified.user.id

  if (verified.user.role === 'admin' && verified.user.isActive) {
    authorized = true
  }

  if (!authorized) {
    const matches = await db.execute(sql`
      SELECT 1
      FROM matches m
      JOIN applications lost_app ON lost_app.id = m.lost_application_id
      JOIN applications found_app ON found_app.id = m.found_application_id
      WHERE m.status = 'confirmed'
        AND ${applicationId} IN (m.lost_application_id, m.found_application_id)
        AND (${verified.user.id} = lost_app.user_id OR ${verified.user.id} = found_app.user_id)
      LIMIT 1
    `).then(rows => [...rows]).catch(() => [])

    authorized = matches.length > 0
  }

  if (!authorized) {
    return c.json({ error: 'Application access is not authorized.' }, 403)
  }

  return c.json({ application: appRecord })
})

app.post('/api/applications/:id/images', async c => {
  const verified = await verifySession(c)
  if (!verified) {
    return c.json({ error: 'Authentication required' }, 401)
  }

  let body: Record<string, string | File>
  try {
    body = await c.req.parseBody() as Record<string, string | File>
  } catch {
    return c.json({ error: 'Invalid multipart form data.' }, 400)
  }

  const file = body.file
  if (!(file instanceof File)) {
    return c.json({ error: 'An image file is required.' }, 400)
  }

  const result = await uploadApplicationImage({
    applicationId: c.req.param('id'),
    file,
    verifiedUser: {
      id: verified.user.id,
      role: verified.user.role,
      isActive: verified.user.isActive,
    },
  })

  if ('error' in result) {
    return c.json({ error: result.error }, result.status)
  }

  return c.json({ uploaded: true, image: result }, 201)
})

app.post('/api/storage/signed-url', async c => {
  const verified = await verifySession(c)
  let body: { applicationId?: unknown; objectPath?: unknown }
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Invalid JSON body.' }, 400)
  }

  if (typeof body.applicationId !== 'string' || typeof body.objectPath !== 'string') {
    return c.json({ error: 'Application ID and object path are required.' }, 400)
  }

  const result = await createApplicationImageSignedUrl({
    applicationId: body.applicationId,
    objectPath: body.objectPath,
    verifiedUser: verified
      ? {
          id: verified.user.id,
          role: verified.user.role,
          isActive: verified.user.isActive,
        }
      : null,
  })

  if (!result) {
    return c.json({ error: 'Image access is not authorized.' }, 403)
  }

  return c.json(result)
})

app.all('*', (c) => c.json({ error: 'Route not implemented in preview mode' }, 501))

export { app }
