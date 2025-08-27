import {
  pgTable,
  text,
  varchar,
  uuid,
  timestamp,
  integer,
  decimal,
  boolean,
  json,
  pgEnum,
  index,
  primaryKey,
  foreignKey,
  PgColumn,
} from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

// Enums
export const goalFrameworkEnum = pgEnum('goal_framework', [
  'SMART',
  'OKR', 
  'ATOMIC_HABITS',
  'SPRINT_90',
  'PROCESS_OUTCOME',
  'MILESTONE'
])

export const goalCategoryEnum = pgEnum('goal_category', [
  'FITNESS_HEALTH',
  'BUSINESS_CAREER', 
  'RELATIONSHIPS',
  'PERSONAL_DEVELOPMENT',
  'FINANCIAL',
  'EDUCATION',
  'CREATIVE',
  'SPIRITUAL'
])

export const goalStatusEnum = pgEnum('goal_status', [
  'ACTIVE',
  'PAUSED', 
  'COMPLETED',
  'CANCELLED',
  'OVERDUE'
])

export const priorityEnum = pgEnum('priority', ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])

export const taskStatusEnum = pgEnum('task_status', [
  'PENDING',
  'IN_PROGRESS',
  'COMPLETED', 
  'CANCELLED'
])

export const groupStatusEnum = pgEnum('group_status', [
  'FORMING',
  'ACTIVE',
  'COMPLETED',
  'DISBANDED'
])

export const memberRoleEnum = pgEnum('member_role', ['MEMBER', 'LEADER', 'CO_LEADER'])

export const memberStatusEnum = pgEnum('member_status', ['ACTIVE', 'INACTIVE', 'LEFT'])

export const seasonStatusEnum = pgEnum('season_status', ['UPCOMING', 'ACTIVE', 'COMPLETED'])

export const checkInTypeEnum = pgEnum('checkin_type', ['DAILY', 'WEEKLY', 'MILESTONE'])

export const visibilityEnum = pgEnum('visibility', ['PUBLIC', 'GROUP', 'PRIVATE'])

export const reactionTypeEnum = pgEnum('reaction_type', [
  'LIKE',
  'LOVE', 
  'CELEBRATE',
  'SUPPORT',
  'FIRE'
])

export const badgeRarityEnum = pgEnum('badge_rarity', [
  'COMMON',
  'UNCOMMON',
  'RARE',
  'EPIC',
  'LEGENDARY'
])

export const challengeTypeEnum = pgEnum('challenge_type', ['INDIVIDUAL', 'GROUP', 'GLOBAL'])

export const challengeStatusEnum = pgEnum('challenge_status', ['UPCOMING', 'ACTIVE', 'COMPLETED'])

export const prizeTypeEnum = pgEnum('prize_type', ['BADGE', 'POINTS', 'TITLE', 'RECOGNITION'])

// GitHub Integration Enums
export const featureRequestStatusEnum = pgEnum('feature_request_status', [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ACCEPTED',
  'REJECTED',
  'IN_DEVELOPMENT',
  'COMPLETED',
  'CANCELLED'
])

export const featureRequestCategoryEnum = pgEnum('feature_request_category', [
  'FEATURE',
  'ENHANCEMENT',
  'BUG_FIX',
  'DOCUMENTATION',
  'PERFORMANCE',
  'SECURITY',
  'UI_UX'
])

export const voteTypeEnum = pgEnum('vote_type', ['UP', 'DOWN'])

export const effortEstimateEnum = pgEnum('effort_estimate', ['SMALL', 'MEDIUM', 'LARGE', 'XL'])

// Core Tables

// Users table
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  username: varchar('username', { length: 50 }).notNull().unique(),
  displayName: varchar('display_name', { length: 100 }).notNull(),
  avatar: text('avatar'),
  emailVerified: timestamp('email_verified'),
  password: varchar('password', { length: 255 }), // For credentials auth
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  emailIdx: index('users_email_idx').on(table.email),
  usernameIdx: index('users_username_idx').on(table.username),
}))

// NextAuth.js required tables
export const accounts = pgTable('accounts', {
  userId: uuid('userId')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: varchar('type', { length: 255 })
    .$type<'oauth' | 'oidc' | 'email'>()
    .notNull(),
  provider: varchar('provider', { length: 255 }).notNull(),
  providerAccountId: varchar('providerAccountId', { length: 255 }).notNull(),
  refresh_token: text('refresh_token'),
  access_token: text('access_token'),
  expires_at: integer('expires_at'),
  token_type: varchar('token_type', { length: 255 }),
  scope: varchar('scope', { length: 255 }),
  id_token: text('id_token'),
  session_state: varchar('session_state', { length: 255 }),
}, (account) => ({
  compoundKey: primaryKey({
    columns: [account.provider, account.providerAccountId],
  }),
  userIdIdx: index('accounts_userId_idx').on(account.userId),
}))

export const sessions = pgTable('sessions', {
  sessionToken: varchar('sessionToken', { length: 255 })
    .notNull()
    .primaryKey(),
  userId: uuid('userId')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expires: timestamp('expires', { mode: 'date' }).notNull(),
}, (session) => ({
  userIdIdx: index('sessions_userId_idx').on(session.userId),
}))

export const verificationTokens = pgTable('verificationToken', {
  identifier: varchar('identifier', { length: 255 }).notNull(),
  token: varchar('token', { length: 255 }).notNull(),
  expires: timestamp('expires', { mode: 'date' }).notNull(),
}, (vt) => ({
  compoundKey: primaryKey({ columns: [vt.identifier, vt.token] }),
}))

// User profiles table
export const userProfiles = pgTable('user_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  displayName: varchar('display_name', { length: 100 }),
  bio: text('bio'),
  locationCity: varchar('location_city', { length: 100 }),
  locationCountry: varchar('location_country', { length: 100 }),
  timeZone: varchar('time_zone', { length: 50 }).default('UTC'),
  languages: json('languages').$type<string[]>().default(['en']),
  theme: varchar('theme', { length: 10 }).default('system'),
  // Notification preferences stored as JSON
  notificationPreferences: json('notification_preferences').$type<{
    daily_checkin: boolean
    group_updates: boolean
    milestone_reminders: boolean
    achievement_notifications: boolean
    group_challenges: boolean
    discord_integration: boolean
    email_digest: boolean
  }>().default({
    daily_checkin: true,
    group_updates: true,
    milestone_reminders: true,
    achievement_notifications: true,
    group_challenges: true,
    discord_integration: true,
    email_digest: false,
  }),
  // Matching preferences stored as JSON
  matchingPreferences: json('matching_preferences').$type<{
    maxGroupSize: number
    preferredTimeZones: string[]
    languagePreferences: string[]
    experienceLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'
    commitmentLevel: 'LOW' | 'MEDIUM' | 'HIGH'
    communicationStyle: 'STRUCTURED' | 'CASUAL' | 'MINIMAL'
    focusAreas: string[]
  }>().default({
    maxGroupSize: 10,
    preferredTimeZones: [],
    languagePreferences: [],
    experienceLevel: 'INTERMEDIATE',
    commitmentLevel: 'MEDIUM',
    communicationStyle: 'CASUAL',
    focusAreas: [],
  }),
  // Privacy settings stored as JSON
  privacySettings: json('privacy_settings').$type<{
    profileVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
    goalVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
    progressVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
    locationSharing: boolean
    discordIntegration: boolean
  }>().default({
    profileVisibility: 'PUBLIC',
    goalVisibility: 'GROUP',
    progressVisibility: 'GROUP',
    locationSharing: false,
    discordIntegration: true,
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('user_profiles_user_id_idx').on(table.userId),
}))

// User stats table
export const userStats = pgTable('user_stats', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull().unique(),
  totalPoints: integer('total_points').default(0).notNull(),
  experiencePoints: integer('experience_points').default(0).notNull(),
  level: integer('level').default(1).notNull(),
  currentStreak: integer('current_streak').default(0).notNull(),
  bestStreak: integer('best_streak').default(0).notNull(),
  longestStreak: integer('longest_streak').default(0).notNull(),
  goalsCompleted: integer('goals_completed').default(0).notNull(),
  tasksCompleted: integer('tasks_completed').default(0).notNull(),
  checkInsTotal: integer('check_ins_total').default(0).notNull(),
  challengesWon: integer('challenges_won').default(0).notNull(),
  helpfulVotes: integer('helpful_votes').default(0).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('user_stats_user_id_idx').on(table.userId),
  pointsIdx: index('user_stats_points_idx').on(table.totalPoints),
  levelIdx: index('user_stats_level_idx').on(table.level),
}))

// Seasons table
export const seasons = pgTable('seasons', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date').notNull(),
  status: seasonStatusEnum('status').default('UPCOMING').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  statusIdx: index('seasons_status_idx').on(table.status),
  datesIdx: index('seasons_dates_idx').on(table.startDate, table.endDate),
}))

// Goals table
export const goals = pgTable('goals', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  framework: goalFrameworkEnum('framework').notNull(),
  category: goalCategoryEnum('category').notNull(),
  status: goalStatusEnum('status').default('ACTIVE').notNull(),
  priority: priorityEnum('priority').default('MEDIUM').notNull(),
  startDate: timestamp('start_date').defaultNow().notNull(),
  targetDate: timestamp('target_date').notNull(),
  // Progress tracking
  progressCurrent: decimal('progress_current', { precision: 10, scale: 2 }).default('0').notNull(),
  progressTarget: decimal('progress_target', { precision: 10, scale: 2 }).notNull(),
  progressUnit: varchar('progress_unit', { length: 50 }).notNull(),
  // Metadata
  visibility: visibilityEnum('visibility').default('GROUP').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
}, (table) => ({
  userIdIdx: index('goals_user_id_idx').on(table.userId),
  statusIdx: index('goals_status_idx').on(table.status),
  categoryIdx: index('goals_category_idx').on(table.category),
  targetDateIdx: index('goals_target_date_idx').on(table.targetDate),
}))

// Tasks table
export const tasks = pgTable('tasks', {
  id: uuid('id').primaryKey().defaultRandom(),
  goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  status: taskStatusEnum('status').default('PENDING').notNull(),
  priority: priorityEnum('priority').default('MEDIUM').notNull(),
  dueDate: timestamp('due_date'),
  estimatedTime: integer('estimated_time'), // in minutes
  actualTime: integer('actual_time'), // in minutes
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
}, (table) => ({
  goalIdIdx: index('tasks_goal_id_idx').on(table.goalId),
  statusIdx: index('tasks_status_idx').on(table.status),
  dueDateIdx: index('tasks_due_date_idx').on(table.dueDate),
}))

// Milestones table
export const milestones = pgTable('milestones', {
  id: uuid('id').primaryKey().defaultRandom(),
  goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  targetDate: timestamp('target_date').notNull(),
  status: taskStatusEnum('status').default('PENDING').notNull(), // Reusing task status
  reward: text('reward'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
}, (table) => ({
  goalIdIdx: index('milestones_goal_id_idx').on(table.goalId),
  statusIdx: index('milestones_status_idx').on(table.status),
  targetDateIdx: index('milestones_target_date_idx').on(table.targetDate),
}))

// Groups table
export const groups = pgTable('groups', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description'),
  category: goalCategoryEnum('category').notNull(),
  maxSize: integer('max_size').default(10).notNull(),
  currentSize: integer('current_size').default(0).notNull(),
  status: groupStatusEnum('status').default('FORMING').notNull(),
  seasonId: uuid('season_id').references(() => seasons.id),
  discordChannelId: varchar('discord_channel_id', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  categoryIdx: index('groups_category_idx').on(table.category),
  statusIdx: index('groups_status_idx').on(table.status),
  seasonIdIdx: index('groups_season_id_idx').on(table.seasonId),
}))

// Group members table
export const groupMembers = pgTable('group_members', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  groupId: uuid('group_id').references(() => groups.id, { onDelete: 'cascade' }).notNull(),
  role: memberRoleEnum('role').default('MEMBER').notNull(),
  status: memberStatusEnum('status').default('ACTIVE').notNull(),
  joinedAt: timestamp('joined_at').defaultNow().notNull(),
  leftAt: timestamp('left_at'),
  // Member stats within group
  groupPoints: integer('group_points').default(0).notNull(),
  groupStreak: integer('group_streak').default(0).notNull(),
  groupCheckIns: integer('group_check_ins').default(0).notNull(),
  groupGoalsCompleted: integer('group_goals_completed').default(0).notNull(),
}, (table) => ({
  userGroupIdx: index('group_members_user_group_idx').on(table.userId, table.groupId),
  groupIdIdx: index('group_members_group_id_idx').on(table.groupId),
  statusIdx: index('group_members_status_idx').on(table.status),
  // Unique constraint to prevent duplicate memberships
  userGroupUnique: index('group_members_user_group_unique').on(table.userId, table.groupId),
}))

// Check-ins table
export const checkIns = pgTable('check_ins', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'cascade' }),
  groupId: uuid('group_id').references(() => groups.id, { onDelete: 'set null' }),
  type: checkInTypeEnum('type').notNull(),
  content: text('content').notNull(),
  mood: integer('mood'), // 1-5 scale
  photos: json('photos').$type<string[]>().default([]),
  // Progress data stored as JSON
  progressData: json('progress_data').$type<{
    current?: number
    notes?: string
    tasks_completed?: string[]
  }>(),
  progressNotes: text('progress_notes'),
  visibility: visibilityEnum('visibility').default('GROUP').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('check_ins_user_id_idx').on(table.userId),
  goalIdIdx: index('check_ins_goal_id_idx').on(table.goalId),
  groupIdIdx: index('check_ins_group_id_idx').on(table.groupId),
  typeIdx: index('check_ins_type_idx').on(table.type),
  createdAtIdx: index('check_ins_created_at_idx').on(table.createdAt),
}))

// Reactions table
export const reactions = pgTable('reactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  checkInId: uuid('check_in_id').references(() => checkIns.id, { onDelete: 'cascade' }),
  commentId: uuid('comment_id').references(() => comments.id, { onDelete: 'cascade' }),
  type: reactionTypeEnum('type').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  userCheckInIdx: index('reactions_user_checkin_idx').on(table.userId, table.checkInId),
  userCommentIdx: index('reactions_user_comment_idx').on(table.userId, table.commentId),
  checkInIdIdx: index('reactions_checkin_id_idx').on(table.checkInId),
  commentIdIdx: index('reactions_comment_id_idx').on(table.commentId),
}))

// Comments table  
export const comments = pgTable('comments', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  checkInId: uuid('check_in_id').references(() => checkIns.id, { onDelete: 'cascade' }).notNull(),
  parentId: uuid('parent_id').references((): PgColumn => comments.id, { onDelete: 'cascade' }), // For reply threads
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('comments_user_id_idx').on(table.userId),
  checkInIdIdx: index('comments_checkin_id_idx').on(table.checkInId),
  parentIdIdx: index('comments_parent_id_idx').on(table.parentId),
  createdAtIdx: index('comments_created_at_idx').on(table.createdAt),
}))

// Badges table
export const badges = pgTable('badges', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 100 }).notNull().unique(),
  description: text('description').notNull(),
  icon: varchar('icon', { length: 100 }).notNull(),
  rarity: badgeRarityEnum('rarity').notNull(),
  // Criteria stored as JSON
  criteria: json('criteria').$type<{
    type: 'STREAK' | 'GOALS_COMPLETED' | 'TASKS_COMPLETED' | 'CHECK_INS' | 'CHALLENGES_WON' | 'POINTS' | 'COMMUNITY_HELP' | 'SPECIAL'
    threshold: number
    category?: string
  }>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  nameIdx: index('badges_name_idx').on(table.name),
  rarityIdx: index('badges_rarity_idx').on(table.rarity),
}))

// User badges (earned badges)
export const userBadges = pgTable('user_badges', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  badgeId: uuid('badge_id').references(() => badges.id, { onDelete: 'cascade' }).notNull(),
  unlockedAt: timestamp('unlocked_at').defaultNow().notNull(),
  earnedAt: timestamp('earned_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('user_badges_user_id_idx').on(table.userId),
  badgeIdIdx: index('user_badges_badge_id_idx').on(table.badgeId),
  userBadgeUnique: index('user_badges_user_badge_unique').on(table.userId, table.badgeId),
}))

// Challenges table
export const challenges = pgTable('challenges', {
  id: uuid('id').primaryKey().defaultRandom(),
  groupId: uuid('group_id').references(() => groups.id, { onDelete: 'cascade' }), // null for global challenges
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description').notNull(),
  type: challengeTypeEnum('type').notNull(),
  category: goalCategoryEnum('category').notNull(),
  targetValue: integer('target_value').notNull(),
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date').notNull(),
  status: challengeStatusEnum('status').default('UPCOMING').notNull(),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  winner: uuid('winner').references(() => users.id, { onDelete: 'set null' }),
  prize: text('prize'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  groupIdIdx: index('challenges_group_id_idx').on(table.groupId),
  statusIdx: index('challenges_status_idx').on(table.status),
  categoryIdx: index('challenges_category_idx').on(table.category),
  typeIdx: index('challenges_type_idx').on(table.type),
  datesIdx: index('challenges_dates_idx').on(table.startDate, table.endDate),
}))

// Challenge participants table
export const challengeParticipants = pgTable('challenge_participants', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  challengeId: uuid('challenge_id').references(() => challenges.id, { onDelete: 'cascade' }).notNull(),
  progress: decimal('progress', { precision: 10, scale: 2 }).default('0').notNull(),
  rank: integer('rank'),
  isCompleted: boolean('is_completed').default(false).notNull(),
  joinedAt: timestamp('joined_at').defaultNow().notNull(),
}, (table) => ({
  userChallengeIdx: index('challenge_participants_user_challenge_idx').on(table.userId, table.challengeId),
  challengeIdIdx: index('challenge_participants_challenge_id_idx').on(table.challengeId),
  rankIdx: index('challenge_participants_rank_idx').on(table.rank),
  userChallengeUnique: index('challenge_participants_user_challenge_unique').on(table.userId, table.challengeId),
}))

// Prizes table
export const prizes = pgTable('prizes', {
  id: uuid('id').primaryKey().defaultRandom(),
  challengeId: uuid('challenge_id').references(() => challenges.id, { onDelete: 'cascade' }).notNull(),
  rank: integer('rank').notNull(),
  type: prizeTypeEnum('type').notNull(),
  value: text('value').notNull(), // Could be badge ID, points amount, or title
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  challengeIdIdx: index('prizes_challenge_id_idx').on(table.challengeId),
  rankIdx: index('prizes_rank_idx').on(table.rank),
}))

// Group leaderboards table
export const groupLeaderboards = pgTable('group_leaderboards', {
  id: uuid('id').primaryKey().defaultRandom(),
  groupId: uuid('group_id').references(() => groups.id, { onDelete: 'cascade' }).notNull(),
  seasonId: uuid('season_id').references(() => seasons.id, { onDelete: 'cascade' }).notNull(),
  // Rankings stored as JSON array
  rankings: json('rankings').$type<Array<{
    rank: number
    userId: string
    points: number
    streak: number
    goalsCompleted: number
    change: number
  }>>().default([]),
  lastUpdated: timestamp('last_updated').defaultNow().notNull(),
}, (table) => ({
  groupSeasonIdx: index('group_leaderboards_group_season_idx').on(table.groupId, table.seasonId),
  groupSeasonUnique: index('group_leaderboards_group_season_unique').on(table.groupId, table.seasonId),
}))

// Notifications table
export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  type: varchar('type', { length: 50 }).notNull(),
  title: varchar('title', { length: 200 }).notNull(),
  message: text('message').notNull(),
  data: json('data').$type<Record<string, any>>().default({}), // Additional data for the notification
  read: boolean('read').default(false).notNull(),
  actionUrl: text('action_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('notifications_user_id_idx').on(table.userId),
  readIdx: index('notifications_read_idx').on(table.read),
  typeIdx: index('notifications_type_idx').on(table.type),
  createdAtIdx: index('notifications_created_at_idx').on(table.createdAt),
}))

// GitHub Integration Tables

// Feature requests table
export const featureRequests = pgTable('feature_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description').notNull(),
  category: featureRequestCategoryEnum('category').notNull(),
  status: featureRequestStatusEnum('status').default('SUBMITTED').notNull(),
  priority: priorityEnum('priority').default('MEDIUM').notNull(),
  submittedBy: uuid('submitted_by').references(() => users.id, { onDelete: 'set null' }),
  assignedTo: uuid('assigned_to').references(() => users.id, { onDelete: 'set null' }),
  githubIssueNumber: integer('github_issue_number'),
  githubUrl: text('github_url'),
  estimatedEffort: effortEstimateEnum('estimated_effort'),
  implementedIn: varchar('implemented_in', { length: 50 }), // Version or release
  votesCount: integer('votes_count').default(0).notNull(),
  commentsCount: integer('comments_count').default(0).notNull(),
  tags: json('tags').$type<string[]>().default([]),
  metadata: json('metadata').$type<{
    mockups?: string[]
    relatedIssues?: string[]
    dependencies?: string[]
    businessValue?: 'LOW' | 'MEDIUM' | 'HIGH'
    technicalComplexity?: 'LOW' | 'MEDIUM' | 'HIGH'
  }>().default({}),
  submittedAt: timestamp('submitted_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
}, (table) => ({
  submittedByIdx: index('feature_requests_submitted_by_idx').on(table.submittedBy),
  statusIdx: index('feature_requests_status_idx').on(table.status),
  categoryIdx: index('feature_requests_category_idx').on(table.category),
  priorityIdx: index('feature_requests_priority_idx').on(table.priority),
  votesCountIdx: index('feature_requests_votes_count_idx').on(table.votesCount),
  submittedAtIdx: index('feature_requests_submitted_at_idx').on(table.submittedAt),
  githubIssueIdx: index('feature_requests_github_issue_idx').on(table.githubIssueNumber),
}))

// Feature request votes table
export const featureRequestVotes = pgTable('feature_request_votes', {
  id: uuid('id').primaryKey().defaultRandom(),
  featureRequestId: uuid('feature_request_id').references(() => featureRequests.id, { onDelete: 'cascade' }).notNull(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  voteType: voteTypeEnum('vote_type').notNull(),
  comment: text('comment'), // Optional comment with the vote
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  featureRequestUserIdx: index('feature_request_votes_request_user_idx').on(table.featureRequestId, table.userId),
  featureRequestIdIdx: index('feature_request_votes_request_id_idx').on(table.featureRequestId),
  userIdIdx: index('feature_request_votes_user_id_idx').on(table.userId),
  voteTypeIdx: index('feature_request_votes_type_idx').on(table.voteType),
  // Unique constraint to prevent duplicate votes
  userRequestUnique: index('feature_request_votes_user_request_unique').on(table.userId, table.featureRequestId),
}))

// Feature request comments table
export const featureRequestComments = pgTable('feature_request_comments', {
  id: uuid('id').primaryKey().defaultRandom(),
  featureRequestId: uuid('feature_request_id').references(() => featureRequests.id, { onDelete: 'cascade' }).notNull(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  parentId: uuid('parent_id').references((): PgColumn => featureRequestComments.id, { onDelete: 'cascade' }), // For reply threads
  content: text('content').notNull(),
  isFromMaintainer: boolean('is_from_maintainer').default(false).notNull(),
  githubCommentId: integer('github_comment_id'), // Link to GitHub comment if synced
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  featureRequestIdIdx: index('feature_request_comments_request_id_idx').on(table.featureRequestId),
  userIdIdx: index('feature_request_comments_user_id_idx').on(table.userId),
  parentIdIdx: index('feature_request_comments_parent_id_idx').on(table.parentId),
  createdAtIdx: index('feature_request_comments_created_at_idx').on(table.createdAt),
  githubCommentIdx: index('feature_request_comments_github_comment_idx').on(table.githubCommentId),
}))

// GitHub integration metadata table
export const githubIntegration = pgTable('github_integration', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  githubUsername: varchar('github_username', { length: 100 }).notNull(),
  githubUserId: integer('github_user_id').notNull(),
  githubAvatarUrl: text('github_avatar_url'),
  accessToken: text('access_token'), // Encrypted GitHub access token
  refreshToken: text('refresh_token'), // Encrypted GitHub refresh token
  scopes: json('scopes').$type<string[]>().default([]),
  contributionStats: json('contribution_stats').$type<{
    totalCommits: number
    totalPRs: number
    totalIssues: number
    totalReviews: number
    lastContribution: string
    repositories: string[]
  }>().default({
    totalCommits: 0,
    totalPRs: 0,
    totalIssues: 0,
    totalReviews: 0,
    lastContribution: '',
    repositories: []
  }),
  permissions: json('permissions').$type<{
    canCreateIssues: boolean
    canCommentOnIssues: boolean
    canVoteOnFeatures: boolean
    canSubmitPRs: boolean
  }>().default({
    canCreateIssues: true,
    canCommentOnIssues: true,
    canVoteOnFeatures: true,
    canSubmitPRs: true
  }),
  isActive: boolean('is_active').default(true).notNull(),
  linkedAt: timestamp('linked_at').defaultNow().notNull(),
  lastSyncAt: timestamp('last_sync_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('github_integration_user_id_idx').on(table.userId),
  githubUserIdIdx: index('github_integration_github_user_id_idx').on(table.githubUserId),
  githubUsernameIdx: index('github_integration_github_username_idx').on(table.githubUsername),
  isActiveIdx: index('github_integration_is_active_idx').on(table.isActive),
  // Unique constraints
  userIdUnique: index('github_integration_user_id_unique').on(table.userId),
  githubUserIdUnique: index('github_integration_github_user_id_unique').on(table.githubUserId),
}))

// Community roadmap table
export const communityRoadmap = pgTable('community_roadmap', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description').notNull(),
  category: featureRequestCategoryEnum('category').notNull(),
  status: featureRequestStatusEnum('status').default('SUBMITTED').notNull(),
  priority: priorityEnum('priority').default('MEDIUM').notNull(),
  quarterTarget: varchar('quarter_target', { length: 10 }), // e.g., "2024Q1"
  estimatedEffort: effortEstimateEnum('estimated_effort'),
  dependencies: json('dependencies').$type<string[]>().default([]), // IDs of other roadmap items
  linkedFeatureRequests: json('linked_feature_requests').$type<string[]>().default([]),
  linkedGithubIssues: json('linked_github_issues').$type<number[]>().default([]),
  progressPercentage: integer('progress_percentage').default(0).notNull(),
  communityVotes: integer('community_votes').default(0).notNull(),
  businessValue: varchar('business_value', { length: 10 }).default('MEDIUM'), // LOW, MEDIUM, HIGH
  technicalComplexity: varchar('technical_complexity', { length: 10 }).default('MEDIUM'), // LOW, MEDIUM, HIGH
  assignedTeam: varchar('assigned_team', { length: 100 }),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  startedAt: timestamp('started_at'),
  completedAt: timestamp('completed_at'),
}, (table) => ({
  statusIdx: index('community_roadmap_status_idx').on(table.status),
  categoryIdx: index('community_roadmap_category_idx').on(table.category),
  priorityIdx: index('community_roadmap_priority_idx').on(table.priority),
  quarterTargetIdx: index('community_roadmap_quarter_target_idx').on(table.quarterTarget),
  communityVotesIdx: index('community_roadmap_community_votes_idx').on(table.communityVotes),
  progressIdx: index('community_roadmap_progress_idx').on(table.progressPercentage),
  createdByIdx: index('community_roadmap_created_by_idx').on(table.createdBy),
}))