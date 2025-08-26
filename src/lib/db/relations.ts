import { relations } from 'drizzle-orm'
import {
  users,
  accounts,
  sessions,
  userProfiles,
  userStats,
  goals,
  tasks,
  milestones,
  groups,
  groupMembers,
  seasons,
  checkIns,
  reactions,
  comments,
  badges,
  userBadges,
  challenges,
  challengeParticipants,
  prizes,
  groupLeaderboards,
  notifications,
} from './schema'

// User relations
export const usersRelations = relations(users, ({ one, many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  profile: one(userProfiles, {
    fields: [users.id],
    references: [userProfiles.userId],
  }),
  stats: one(userStats, {
    fields: [users.id],
    references: [userStats.userId],
  }),
  goals: many(goals),
  groupMemberships: many(groupMembers),
  checkIns: many(checkIns),
  reactions: many(reactions),
  comments: many(comments),
  badges: many(userBadges),
  challengeParticipations: many(challengeParticipants),
  notifications: many(notifications),
  createdChallenges: many(challenges),
}))

// NextAuth.js relations
export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}))

export const userProfilesRelations = relations(userProfiles, ({ one }) => ({
  user: one(users, {
    fields: [userProfiles.userId],
    references: [users.id],
  }),
}))

export const userStatsRelations = relations(userStats, ({ one }) => ({
  user: one(users, {
    fields: [userStats.userId],
    references: [users.id],
  }),
}))

// Goal relations
export const goalsRelations = relations(goals, ({ one, many }) => ({
  user: one(users, {
    fields: [goals.userId],
    references: [users.id],
  }),
  tasks: many(tasks),
  milestones: many(milestones),
  checkIns: many(checkIns),
}))

export const tasksRelations = relations(tasks, ({ one }) => ({
  goal: one(goals, {
    fields: [tasks.goalId],
    references: [goals.id],
  }),
}))

export const milestonesRelations = relations(milestones, ({ one }) => ({
  goal: one(goals, {
    fields: [milestones.goalId],
    references: [goals.id],
  }),
}))

// Group relations
export const groupsRelations = relations(groups, ({ one, many }) => ({
  season: one(seasons, {
    fields: [groups.seasonId],
    references: [seasons.id],
  }),
  members: many(groupMembers),
  challenges: many(challenges),
  checkIns: many(checkIns),
  leaderboard: one(groupLeaderboards, {
    fields: [groups.id],
    references: [groupLeaderboards.groupId],
  }),
}))

export const groupMembersRelations = relations(groupMembers, ({ one }) => ({
  user: one(users, {
    fields: [groupMembers.userId],
    references: [users.id],
  }),
  group: one(groups, {
    fields: [groupMembers.groupId],
    references: [groups.id],
  }),
}))

export const seasonsRelations = relations(seasons, ({ many }) => ({
  groups: many(groups),
  leaderboards: many(groupLeaderboards),
}))

// Check-in relations
export const checkInsRelations = relations(checkIns, ({ one, many }) => ({
  user: one(users, {
    fields: [checkIns.userId],
    references: [users.id],
  }),
  goal: one(goals, {
    fields: [checkIns.goalId],
    references: [goals.id],
  }),
  group: one(groups, {
    fields: [checkIns.groupId],
    references: [groups.id],
  }),
  reactions: many(reactions),
  comments: many(comments),
}))

export const reactionsRelations = relations(reactions, ({ one }) => ({
  user: one(users, {
    fields: [reactions.userId],
    references: [users.id],
  }),
  checkIn: one(checkIns, {
    fields: [reactions.checkInId],
    references: [checkIns.id],
  }),
  comment: one(comments, {
    fields: [reactions.commentId],
    references: [comments.id],
  }),
}))

export const commentsRelations = relations(comments, ({ one, many }) => ({
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
  checkIn: one(checkIns, {
    fields: [comments.checkInId],
    references: [checkIns.id],
  }),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
  }),
  replies: many(comments),
  reactions: many(reactions),
}))

// Badge relations
export const badgesRelations = relations(badges, ({ many }) => ({
  userBadges: many(userBadges),
}))

export const userBadgesRelations = relations(userBadges, ({ one }) => ({
  user: one(users, {
    fields: [userBadges.userId],
    references: [users.id],
  }),
  badge: one(badges, {
    fields: [userBadges.badgeId],
    references: [badges.id],
  }),
}))

// Challenge relations
export const challengesRelations = relations(challenges, ({ one, many }) => ({
  group: one(groups, {
    fields: [challenges.groupId],
    references: [groups.id],
  }),
  creator: one(users, {
    fields: [challenges.createdBy],
    references: [users.id],
  }),
  participants: many(challengeParticipants),
  prizes: many(prizes),
}))

export const challengeParticipantsRelations = relations(challengeParticipants, ({ one }) => ({
  user: one(users, {
    fields: [challengeParticipants.userId],
    references: [users.id],
  }),
  challenge: one(challenges, {
    fields: [challengeParticipants.challengeId],
    references: [challenges.id],
  }),
}))

export const prizesRelations = relations(prizes, ({ one }) => ({
  challenge: one(challenges, {
    fields: [prizes.challengeId],
    references: [challenges.id],
  }),
}))

// Leaderboard relations
export const groupLeaderboardsRelations = relations(groupLeaderboards, ({ one }) => ({
  group: one(groups, {
    fields: [groupLeaderboards.groupId],
    references: [groups.id],
  }),
  season: one(seasons, {
    fields: [groupLeaderboards.seasonId],
    references: [seasons.id],
  }),
}))

// Notification relations
export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}))