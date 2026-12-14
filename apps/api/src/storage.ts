import { createClient } from '@supabase/supabase-js'
import { and, eq, or } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { db } from './database.js'
import {
  applicationImages,
  applications,
  matches,
} from '../../../packages/database/schema.js'

const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'seekly-images'
const SIGNED_URL_EXPIRY_SECONDS = 300
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export type VerifiedStorageUser = {
  id: string
  role: string
  isActive: boolean
}

function getServerSupabaseClient() {
  const url = process.env.SUPABASE_URL?.replace(/\/rest\/v1\/?$/, '')
  const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || (!secretKey?.startsWith('sb_secret_') && !secretKey?.startsWith('eyJ'))) {
    return null
  }

  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export function validateUploadFile(file: { type: string; size: number }) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return 'Only JPEG, PNG and WebP images are allowed.'
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_SIZE_BYTES) {
    return 'Image size must be greater than zero and no more than 5 MB.'
  }
  return null
}

export async function uploadApplicationImage(input: {
  applicationId: string
  file: File
  verifiedUser: VerifiedStorageUser
}) {
  if (!db) {
    return { error: 'Database is not configured.', status: 503 } as const
  }

  const fileError = validateUploadFile(input.file)
  if (fileError) {
    return { error: fileError, status: 400 } as const
  }

  const [application] = await db
    .select({
      id: applications.id,
      userId: applications.userId,
      status: applications.status,
    })
    .from(applications)
    .where(eq(applications.id, input.applicationId))
    .limit(1)

  if (!application) {
    return { error: 'Application not found.', status: 404 } as const
  }

  if (application.userId !== input.verifiedUser.id) {
    return { error: 'You do not own this application.', status: 403 } as const
  }

  if (!['pending_review', 'approved', 'matched'].includes(application.status)) {
    return { error: 'This application cannot accept new images.', status: 409 } as const
  }

  const supabase = getServerSupabaseClient()
  if (!supabase) {
    return { error: 'Private image storage is not configured.', status: 503 } as const
  }

  const extension = input.file.type === 'image/png'
    ? 'png'
    : input.file.type === 'image/webp'
      ? 'webp'
      : 'jpg'
  const objectName = `${crypto.randomUUID()}.${extension}`
  const objectPath = `${application.userId}/applications/${application.id}/${objectName}`

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, await input.file.arrayBuffer(), {
      contentType: input.file.type,
      upsert: false,
    })

  if (uploadError) {
    return { error: 'Image upload failed.', status: 502 } as const
  }

  try {
    await db.insert(applicationImages).values({
      applicationId: application.id,
      storagePath: objectPath,
      mimeType: input.file.type,
      sizeBytes: input.file.size,
      isPublic: false,
    })
  } catch {
    await supabase.storage.from(STORAGE_BUCKET).remove([objectPath])
    return { error: 'Image metadata could not be saved.', status: 500 } as const
  }

  return { objectPath, mimeType: input.file.type, sizeBytes: input.file.size } as const
}

export async function createApplicationImageSignedUrl(input: {
  applicationId: string
  objectPath: string
  verifiedUser: VerifiedStorageUser | null
}) {
  if (!db) {
    return null
  }

  const [application] = await db
    .select({
      id: applications.id,
      userId: applications.userId,
      status: applications.status,
    })
    .from(applications)
    .where(eq(applications.id, input.applicationId))
    .limit(1)

  if (!application) {
    return null
  }

  const [image] = await db
    .select({
      storagePath: applicationImages.storagePath,
      isPublic: applicationImages.isPublic,
    })
    .from(applicationImages)
    .where(and(
      eq(applicationImages.applicationId, input.applicationId),
      eq(applicationImages.storagePath, input.objectPath),
    ))
    .limit(1)

  if (!image) {
    return null
  }

  const pathParts = input.objectPath.split('/')
  if (
    pathParts.length < 4 ||
    pathParts[0] !== application.userId ||
    pathParts[1] !== 'applications' ||
    pathParts[2] !== input.applicationId
  ) {
    return null
  }

  let authorized = false

  if (!input.verifiedUser) {
    authorized = application.status === 'approved' && image.isPublic
  } else if (!input.verifiedUser.isActive) {
    authorized = false
  } else if (application.userId === input.verifiedUser.id) {
    authorized = true
  } else if (input.verifiedUser.role === 'admin') {
    authorized = true
  } else {
    const lostApplications = alias(applications, 'lost_applications')
    const foundApplications = alias(applications, 'found_applications')
    const [matched] = await db
      .select({ id: matches.id })
      .from(matches)
      .innerJoin(lostApplications, eq(matches.lostApplicationId, lostApplications.id))
      .innerJoin(foundApplications, eq(matches.foundApplicationId, foundApplications.id))
      .where(and(
        eq(matches.status, 'confirmed'),
        or(
          eq(lostApplications.id, input.applicationId),
          eq(foundApplications.id, input.applicationId),
        ),
        or(
          eq(lostApplications.userId, input.verifiedUser.id),
          eq(foundApplications.userId, input.verifiedUser.id),
        ),
      ))
      .limit(1)

    authorized = Boolean(matched)
  }

  if (!authorized) {
    return null
  }

  const supabase = getServerSupabaseClient()
  if (!supabase) {
    return null
  }

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(image.storagePath, SIGNED_URL_EXPIRY_SECONDS)

  if (error || !data?.signedUrl) {
    return null
  }

  return {
    signedUrl: data.signedUrl,
    expiresIn: SIGNED_URL_EXPIRY_SECONDS,
  }
}
