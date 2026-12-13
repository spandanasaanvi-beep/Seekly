import { createHash } from 'node:crypto'
import { and, eq, inArray, ne, notInArray } from 'drizzle-orm'
import { db } from './database.js'
import {
  applicationStatusHistory,
  applications,
  conversationParticipants,
  conversations,
  matchHistory,
  matches,
  user,
} from '../../../packages/database/schema.js'

export type MatchCandidate = typeof applications.$inferSelect

export type MatchReasons = {
  itemName: number
  category: number
  description: number
  publicLocation: number
  eventDate: number
  duplicate: number
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokens(value: string): Set<string> {
  const normalized = normalizeText(value)
  return new Set(normalized ? normalized.split(' ').filter(token => token.length >= 2) : [])
}

export function textSimilarity(a: string, b: string): number {
  const left = normalizeText(a)
  const right = normalizeText(b)
  if (!left || !right) return 0
  if (left === right) return 1
  if (left.includes(right) || right.includes(left)) return 0.85
  const leftTokens = tokens(left)
  const rightTokens = tokens(right)
  if (leftTokens.size === 0 || rightTokens.size === 0) return 0
  let intersection = 0
  for (const token of leftTokens) {
    if (rightTokens.has(token)) intersection++
  }
  const union = new Set([...leftTokens, ...rightTokens]).size
  return intersection / union
}

export function scoreMatch(lost: MatchCandidate, found: MatchCandidate, categoryNames: { lost?: string; found?: string } = {}) {
  const nameSimilarity = textSimilarity(lost.itemName, found.itemName)
  const descriptionSimilarity = textSimilarity(lost.description, found.description)
  const locationSimilarity = textSimilarity(lost.publicLocationName, found.publicLocationName)
  const categoryMatch = lost.categoryId !== null
    && found.categoryId !== null
    && lost.categoryId === found.categoryId
  const duplicateMatch = Boolean(lost.duplicateHash && found.duplicateHash && lost.duplicateHash === found.duplicateHash)
  const lostDate = lost.eventDate.getTime()
  const foundDate = found.eventDate.getTime()
  const dayDistance = Number.isFinite(lostDate) && Number.isFinite(foundDate)
    ? Math.abs(lostDate - foundDate) / 86400000
    : 365
  const dateSimilarity = dayDistance <= 30 ? 1 - dayDistance / 30 : 0

  const rawScore =
    nameSimilarity * 30 +
    (categoryMatch ? 20 : 0) +
    descriptionSimilarity * 20 +
    locationSimilarity * 15 +
    dateSimilarity * 10 +
    (duplicateMatch ? 5 : 0)
  const score = Math.max(0, Math.min(100, Math.round(rawScore)))

  const reasons: MatchReasons = {
    itemName: Math.round(nameSimilarity * 30),
    category: categoryMatch ? 20 : 0,
    description: Math.round(descriptionSimilarity * 20),
    publicLocation: Math.round(locationSimilarity * 15),
    eventDate: Math.round(dateSimilarity * 10),
    duplicate: duplicateMatch ? 5 : 0,
  }

  const qualifying =
    score >= 55 &&
    (duplicateMatch || nameSimilarity >= 0.45 || (categoryMatch && descriptionSimilarity >= 0.25))

  return { score, reasons, qualifying }
}

export function createDuplicateHash(input: {
  itemName: string
  description: string
  categoryName: string
  publicLocationName: string
  eventDate: Date
}) {
  const value = [
    normalizeText(input.itemName),
    normalizeText(input.description),
    normalizeText(input.categoryName),
    normalizeText(input.publicLocationName),
    input.eventDate.toISOString().slice(0, 10),
  ].join('|')
  return createHash('sha256').update(value).digest('hex')
}

export async function runMatching(applicationId: string) {
  if (!db) return { created: 0, error: 'Database is not configured.' }

  const [source] = await db.select().from(applications).where(eq(applications.id, applicationId)).limit(1)
  if (!source) return { created: 0, error: 'Application not found.' }
  if (!['pending_review', 'approved'].includes(source.status)) {
    return { created: 0, eligible: false }
  }

  const oppositeType = source.type === 'lost' ? 'found' : 'lost'
  const candidates = await db
    .select()
    .from(applications)
    .where(and(
      eq(applications.type, oppositeType),
      inArray(applications.status, ['pending_review', 'approved']),
      ne(applications.userId, source.userId),
    ))

  let created = 0
  for (const candidate of candidates) {
    const lost = source.type === 'lost' ? source : candidate
    const found = source.type === 'found' ? source : candidate
    const result = scoreMatch(lost, found)
    if (!result.qualifying) continue

    try {
      await db.transaction(async tx => {
        const [match] = await tx.insert(matches).values({
          lostApplicationId: lost.id,
          foundApplicationId: found.id,
          scorePercent: result.score,
          algorithm: 'deterministic-v1',
          status: 'potential',
        }).onConflictDoNothing({
          target: [matches.lostApplicationId, matches.foundApplicationId],
        }).returning()

        if (!match) return
        await tx.insert(matchHistory).values({
          matchId: match.id,
          event: 'created',
          newStatus: 'potential',
          reason: JSON.stringify(result.reasons),
        })
        created++
      })
    } catch (error) {
      console.error('Seekly match creation failed:', error instanceof Error ? error.name : 'unknown_error')
    }
  }
  return { created, eligible: true }
}

export async function getMatchOwnership(matchId: string, userId: string) {
  if (!db) return null
  const [row] = await db
    .select({
      id: matches.id,
      lostApplicationId: matches.lostApplicationId,
      foundApplicationId: matches.foundApplicationId,
      lostUserId: applications.userId,
    })
    .from(matches)
    .where(eq(matches.id, matchId))
    .limit(1)
  if (!row) return null
  const lostApp = await db.select({ userId: applications.userId }).from(applications).where(eq(applications.id, row.lostApplicationId)).limit(1)
  const foundApp = await db.select({ userId: applications.userId }).from(applications).where(eq(applications.id, row.foundApplicationId)).limit(1)
  if (lostApp[0]?.userId === userId) return { side: 'lost' as const, lostUserId: lostApp[0].userId, foundUserId: foundApp[0]?.userId ?? null }
  if (foundApp[0]?.userId === userId) return { side: 'found' as const, lostUserId: lostApp[0]?.userId ?? null, foundUserId: foundApp[0].userId }
  return null
}
