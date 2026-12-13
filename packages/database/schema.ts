import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

export const applicationType = pgEnum('application_type', ['lost', 'found'])
export const applicationStatus = pgEnum('application_status', ['pending_review', 'approved', 'matched', 'resolved', 'rejected', 'withdrawn'])
export const matchStatus = pgEnum('match_status', ['potential', 'accepted', 'rejected', 'confirmed'])
export const reportStatus = pgEnum('report_status', ['open', 'reviewing', 'resolved', 'dismissed'])
export const fraudSeverity = pgEnum('fraud_severity', ['low', 'medium', 'high', 'critical'])
export const fraudReviewStatus = pgEnum('fraud_review_status', ['open', 'reviewing', 'resolved', 'dismissed'])
export const matchParticipantRole = pgEnum('match_participant_role', ['lost_owner', 'found_owner'])
export const matchHistoryEvent = pgEnum('match_history_event', ['created', 'reviewed', 'confirmed', 'rejected'])

// Better Auth 1.7.30 core user table. This is the only SEEKLY user table.
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  role: text('role').notNull().default('user'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
}, (table) => [
  index('session_user_id_idx').on(table.userId),
])

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('account_user_id_idx').on(table.userId),
  uniqueIndex('account_provider_account_idx').on(table.providerId, table.accountId),
])

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('verification_identifier_idx').on(table.identifier),
])

export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }).unique(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique(),
})

export const applications = pgTable('applications', {
  id: uuid('id').primaryKey().defaultRandom(),
  publicId: text('public_id').notNull().unique(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  type: applicationType('type').notNull(),
  itemName: text('item_name').notNull(),
  description: text('description').notNull(),
  categoryId: uuid('category_id').references(() => categories.id),
  locationName: text('location_name').notNull(),
  publicLocationName: text('public_location_name').notNull(),
  latitude: doublePrecision('latitude'),
  longitude: doublePrecision('longitude'),
  eventDate: timestamp('event_date', { withTimezone: true }).notNull(),
  identifyingDetails: text('identifying_details'),
  status: applicationStatus('status').notNull().default('pending_review'),
  duplicateHash: text('duplicate_hash'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('applications_status_idx').on(table.status),
  index('applications_location_idx').on(table.locationName),
  index('applications_public_location_idx').on(table.publicLocationName),
  index('applications_item_name_idx').on(table.itemName),
  index('applications_description_idx').on(table.description),
  index('applications_category_idx').on(table.categoryId),
  index('applications_event_date_idx').on(table.eventDate),
  index('applications_category_date_idx').on(table.categoryId, table.eventDate),
  index('applications_coordinates_idx').on(table.latitude, table.longitude),
  uniqueIndex('applications_duplicate_idx').on(table.duplicateHash),
])

export const applicationStatusHistory = pgTable('application_status_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  applicationId: uuid('application_id').notNull().references(() => applications.id, { onDelete: 'cascade' }),
  previousStatus: applicationStatus('previous_status'),
  newStatus: applicationStatus('new_status').notNull(),
  changedByUserId: text('changed_by_user_id').references(() => user.id, { onDelete: 'set null' }),
  reason: text('reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('application_status_history_application_idx').on(table.applicationId),
  index('application_status_history_created_idx').on(table.createdAt),
])

export const applicationImages = pgTable('application_images', {
  id: uuid('id').primaryKey().defaultRandom(),
  applicationId: uuid('application_id').notNull().references(() => applications.id, { onDelete: 'cascade' }),
  storagePath: text('storage_path').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  isPublic: boolean('is_public').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('application_images_application_idx').on(table.applicationId),
])

export const matches = pgTable('matches', {
  id: uuid('id').primaryKey().defaultRandom(),
  lostApplicationId: uuid('lost_application_id').notNull().references(() => applications.id, { onDelete: 'cascade' }),
  foundApplicationId: uuid('found_application_id').notNull().references(() => applications.id, { onDelete: 'cascade' }),
  scorePercent: integer('score_percent'),
  algorithm: text('algorithm').notNull(),
  status: matchStatus('status').notNull().default('potential'),
  lostConfirmed: boolean('lost_confirmed').notNull().default(false),
  foundConfirmed: boolean('found_confirmed').notNull().default(false),
  lostConfirmedAt: timestamp('lost_confirmed_at', { withTimezone: true }),
  foundConfirmedAt: timestamp('found_confirmed_at', { withTimezone: true }),
  rejectedAt: timestamp('rejected_at', { withTimezone: true }),
  rejectionReason: text('rejection_reason'),
  rejectedByUserId: text('rejected_by_user_id').references(() => user.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex('matches_pair_idx').on(table.lostApplicationId, table.foundApplicationId),
  index('matches_status_idx').on(table.status),
])

export const matchHistory = pgTable('match_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  matchId: uuid('match_id').notNull().references(() => matches.id, { onDelete: 'cascade' }),
  event: matchHistoryEvent('event').notNull(),
  previousStatus: matchStatus('previous_status'),
  newStatus: matchStatus('new_status').notNull(),
  actorUserId: text('actor_user_id').references(() => user.id, { onDelete: 'set null' }),
  reason: text('reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('match_history_match_idx').on(table.matchId),
  index('match_history_created_idx').on(table.createdAt),
])

export const conversations = pgTable('conversations', {
  id: uuid('id').primaryKey().defaultRandom(),
  matchId: uuid('match_id').notNull().references(() => matches.id, { onDelete: 'cascade' }).unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const conversationParticipants = pgTable('conversation_participants', {
  id: uuid('id').primaryKey().defaultRandom(),
  conversationId: uuid('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  role: matchParticipantRole('role').notNull(),
  authorized: boolean('authorized').notNull().default(true),
  joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex('conversation_participant_idx').on(table.conversationId, table.userId),
  index('conversation_participant_user_idx').on(table.userId),
])

export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  conversationId: uuid('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  senderId: text('sender_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('messages_conversation_created_idx').on(table.conversationId, table.createdAt),
])

export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  payload: text('payload').notNull(),
  readAt: timestamp('read_at', { withTimezone: true }),
  emailSentAt: timestamp('email_sent_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('notifications_user_created_idx').on(table.userId, table.createdAt),
])

export const fraudFlags = pgTable('fraud_flags', {
  id: uuid('id').primaryKey().defaultRandom(),
  applicationId: uuid('application_id').references(() => applications.id, { onDelete: 'cascade' }),
  reportedUserId: text('reported_user_id').references(() => user.id, { onDelete: 'set null' }),
  severity: fraudSeverity('severity').notNull(),
  status: fraudReviewStatus('status').notNull().default('open'),
  reason: text('reason').notNull(),
  detectedBy: text('detected_by').notNull(),
  assignedAdminUserId: text('assigned_admin_user_id').references(() => user.id, { onDelete: 'set null' }),
  resolutionNote: text('resolution_note'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
}, (table) => [
  index('fraud_flags_application_idx').on(table.applicationId),
  index('fraud_flags_status_severity_idx').on(table.status, table.severity),
])

export const fraudEvidence = pgTable('fraud_evidence', {
  id: uuid('id').primaryKey().defaultRandom(),
  fraudFlagId: uuid('fraud_flag_id').notNull().references(() => fraudFlags.id, { onDelete: 'cascade' }),
  referenceType: text('reference_type').notNull(),
  referenceId: text('reference_id'),
  storagePath: text('storage_path'),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index('fraud_evidence_flag_idx').on(table.fraudFlagId),
])

export const reports = pgTable('reports', {
  id: uuid('id').primaryKey().defaultRandom(),
  reporterId: text('reporter_id').references(() => user.id, { onDelete: 'set null' }),
  applicationId: uuid('application_id').references(() => applications.id, { onDelete: 'cascade' }),
  reason: text('reason').notNull(),
  status: reportStatus('status').notNull().default('open'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const adminAuditLogs = pgTable('admin_audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  adminUserId: text('admin_user_id').notNull().references(() => user.id),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: uuid('entity_id'),
  details: text('details'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})
