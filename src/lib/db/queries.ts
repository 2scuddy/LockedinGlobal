import { eq, desc, asc, and, or, count, sql, like, gte, lte } from 'drizzle-orm'
import { db } from './index'
import { 
  users, 
  userProfiles, 
  userStats, 
  goals, 
  tasks, 
  milestones,
  checkIns, 
  groups, 
  groupMembers, 
  badges,
  userBadges,
  challenges,
  challengeParticipants,
} from './schema'
import type { User, Goal, CheckIn, Group, Challenge, GoalCategory, GoalStatus, GoalFramework } from '@/types'

// User queries
export async function createUser(data: {
  email: string
  username: string
  displayName: string
  avatar?: string
}) {
  const [user] = await db.insert(users).values(data).returning()
  
  // Create associated profile and stats
  await Promise.all([
    db.insert(userProfiles).values({ userId: user.id }),
    db.insert(userStats).values({ userId: user.id })
  ])
  
  return user
}

export async function getUserById(id: string) {
  const result = await db.query.users.findFirst({
    where: eq(users.id, id),
    with: {
      profile: true,
      stats: true,
      badges: {
        with: {
          badge: true
        }
      }
    }
  })
  return result
}

export async function getUserByEmail(email: string) {
  return await db.query.users.findFirst({
    where: eq(users.email, email),
    with: {
      profile: true,
      stats: true
    }
  })
}

export async function getUserByUsername(username: string) {
  return await db.query.users.findFirst({
    where: eq(users.username, username),
    with: {
      profile: true,
      stats: true
    }
  })
}

export async function updateUserProfile(userId: string, data: Partial<{
  displayName: string
  avatar: string
  bio: string
  locationCity: string
  locationCountry: string
  theme: string
  notificationPreferences: any
  privacySettings: any
}>) {
  const { displayName, avatar, ...profileData } = data
  
  // Update user table fields
  if (displayName || avatar) {
    await db.update(users)
      .set({ 
        ...(displayName && { displayName }),
        ...(avatar && { avatar }),
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
  }
  
  // Update profile table fields
  if (Object.keys(profileData).length > 0) {
    await db.update(userProfiles)
      .set({
        ...profileData,
        updatedAt: new Date()
      })
      .where(eq(userProfiles.userId, userId))
  }
}

// Goal queries
export async function createGoal(data: {
  userId: string
  title: string
  description?: string
  framework: GoalFramework
  category: GoalCategory
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  targetDate: Date
  progressTarget: number
  progressUnit: string
  visibility?: 'PUBLIC' | 'GROUP' | 'PRIVATE'
}) {
  const [goal] = await db.insert(goals).values({
    ...data,
    progressTarget: data.progressTarget.toString(),
    visibility: data.visibility || 'GROUP'
  }).returning()
  return goal
}

export async function getUserGoals(userId: string, filters?: {
  status?: GoalStatus
  category?: GoalCategory
  limit?: number
}) {
  let query = db.query.goals.findMany({
    where: and(
      eq(goals.userId, userId),
      filters?.status ? eq(goals.status, filters.status) : undefined,
      filters?.category ? eq(goals.category, filters.category) : undefined
    ),
    with: {
      tasks: {
        orderBy: [asc(tasks.dueDate)]
      },
      milestones: {
        orderBy: [asc(milestones.targetDate)]
      }
    },
    orderBy: [desc(goals.createdAt)],
    limit: filters?.limit || 50
  })

  return await query
}

export async function updateGoalProgress(goalId: string, progress: number, notes?: string) {
  await db.update(goals)
    .set({
      progressCurrent: progress.toString(),
      updatedAt: new Date()
    })
    .where(eq(goals.id, goalId))
  
  // If progress reaches target, mark as completed
  const goal = await db.query.goals.findFirst({
    where: eq(goals.id, goalId)
  })
  
  if (goal && parseFloat(goal.progressCurrent) >= parseFloat(goal.progressTarget)) {
    await db.update(goals)
      .set({
        status: 'COMPLETED',
        completedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(goals.id, goalId))
  }
}

// Check-in queries
export async function createCheckIn(data: {
  userId: string
  goalId?: string
  groupId?: string
  type: 'DAILY' | 'WEEKLY' | 'MILESTONE'
  content: string
  mood?: number
  photos?: string[]
  progressData?: any
  visibility?: 'PUBLIC' | 'GROUP' | 'PRIVATE'
}) {
  const [checkIn] = await db.insert(checkIns).values({
    ...data,
    visibility: data.visibility || 'GROUP'
  }).returning()
  
  // Update user stats
  await db.update(userStats)
    .set({
      checkInsTotal: sql`${userStats.checkInsTotal} + 1`,
      updatedAt: new Date()
    })
    .where(eq(userStats.userId, data.userId))
  
  return checkIn
}

export async function getUserCheckIns(userId: string, options?: {
  goalId?: string
  groupId?: string
  limit?: number
  offset?: number
}) {
  return await db.query.checkIns.findMany({
    where: and(
      eq(checkIns.userId, userId),
      options?.goalId ? eq(checkIns.goalId, options.goalId) : undefined,
      options?.groupId ? eq(checkIns.groupId, options.groupId) : undefined
    ),
    with: {
      goal: true,
      group: true,
      reactions: {
        with: {
          user: true
        }
      },
      comments: {
        with: {
          user: true,
          reactions: true
        },
        orderBy: [asc(checkIns.createdAt)]
      }
    },
    orderBy: [desc(checkIns.createdAt)],
    limit: options?.limit || 20,
    offset: options?.offset || 0
  })
}

// Group queries
export async function createGroup(data: {
  name: string
  description?: string
  category: GoalCategory
  maxSize?: number
  seasonId?: string
}) {
  const [group] = await db.insert(groups).values({
    ...data,
    maxSize: data.maxSize || 10
  }).returning()
  return group
}

export async function findAvailableGroups(category: GoalCategory, options?: {
  maxSize?: number
  excludeGroupIds?: string[]
}) {
  return await db.query.groups.findMany({
    where: and(
      eq(groups.category, category),
      eq(groups.status, 'FORMING'),
      options?.excludeGroupIds?.length 
        ? sql`${groups.id} NOT IN (${options.excludeGroupIds.join(', ')})` 
        : undefined,
      sql`${groups.currentSize} < ${groups.maxSize}`
    ),
    with: {
      members: {
        with: {
          user: {
            with: {
              profile: true
            }
          }
        }
      }
    },
    orderBy: [desc(groups.createdAt)]
  })
}

export async function joinGroup(userId: string, groupId: string) {
  // Check if group has space
  const group = await db.query.groups.findFirst({
    where: eq(groups.id, groupId)
  })
  
  if (!group || group.currentSize >= group.maxSize) {
    throw new Error('Group is full')
  }
  
  // Check if user is already a member
  const existingMember = await db.query.groupMembers.findFirst({
    where: and(
      eq(groupMembers.userId, userId),
      eq(groupMembers.groupId, groupId),
      eq(groupMembers.status, 'ACTIVE')
    )
  })
  
  if (existingMember) {
    throw new Error('User is already a member of this group')
  }
  
  // Add user to group
  const [member] = await db.insert(groupMembers).values({
    userId,
    groupId,
    role: 'MEMBER'
  }).returning()
  
  // Update group size
  await db.update(groups)
    .set({
      currentSize: sql`${groups.currentSize} + 1`,
      updatedAt: new Date()
    })
    .where(eq(groups.id, groupId))
  
  return member
}

export async function getUserGroups(userId: string) {
  return await db.query.groupMembers.findMany({
    where: and(
      eq(groupMembers.userId, userId),
      eq(groupMembers.status, 'ACTIVE')
    ),
    with: {
      group: {
        with: {
          members: {
            with: {
              user: {
                with: {
                  profile: true,
                  stats: true
                }
              }
            }
          },
          season: true
        }
      }
    }
  })
}

// Challenge queries
export async function getActiveChallenges(options?: {
  type?: 'INDIVIDUAL' | 'GROUP' | 'GLOBAL'
  category?: GoalCategory
  groupId?: string
}) {
  return await db.query.challenges.findMany({
    where: and(
      eq(challenges.status, 'ACTIVE'),
      options?.type ? eq(challenges.type, options.type) : undefined,
      options?.category ? eq(challenges.category, options.category) : undefined,
      options?.groupId ? eq(challenges.groupId, options.groupId) : undefined
    ),
    with: {
      participants: {
        with: {
          user: {
            with: {
              profile: true
            }
          }
        },
        orderBy: [asc(challengeParticipants.rank)]
      },
      prizes: true
    },
    orderBy: [desc(challenges.createdAt)]
  })
}

export async function joinChallenge(userId: string, challengeId: string) {
  // Check if user is already participating
  const existing = await db.query.challengeParticipants.findFirst({
    where: and(
      eq(challengeParticipants.userId, userId),
      eq(challengeParticipants.challengeId, challengeId)
    )
  })
  
  if (existing) {
    throw new Error('User is already participating in this challenge')
  }
  
  const [participant] = await db.insert(challengeParticipants).values({
    userId,
    challengeId
  }).returning()
  
  return participant
}

// Badge and achievement queries
export async function checkAndAwardBadges(userId: string) {
  const user = await getUserById(userId)
  if (!user) return []
  
  const availableBadges = await db.query.badges.findMany()
  const newBadges = []
  
  for (const badge of availableBadges) {
    // Check if user already has this badge
    const hasBadge = user.badges.some(ub => ub.badge.id === badge.id)
    if (hasBadge) continue
    
    // Check if user meets criteria
    let qualifies = false
    
    switch (badge.criteria.type) {
      case 'GOALS_COMPLETED':
        qualifies = user.stats.goalsCompleted >= badge.criteria.threshold
        break
      case 'STREAK':
        qualifies = user.stats.currentStreak >= badge.criteria.threshold || 
                   user.stats.bestStreak >= badge.criteria.threshold
        break
      case 'POINTS':
        qualifies = user.stats.totalPoints >= badge.criteria.threshold
        break
      // Add other criteria types as needed
    }
    
    if (qualifies) {
      await db.insert(userBadges).values({
        userId,
        badgeId: badge.id
      })
      newBadges.push(badge)
    }
  }
  
  return newBadges
}

// Search and discovery
export async function searchUsers(query: string, options?: {
  limit?: number
  excludeUserIds?: string[]
}) {
  return await db.query.users.findMany({
    where: and(
      or(
        like(users.username, `%${query}%`),
        like(users.displayName, `%${query}%`)
      ),
      options?.excludeUserIds?.length 
        ? sql`${users.id} NOT IN (${options.excludeUserIds.join(', ')})` 
        : undefined
    ),
    with: {
      profile: true,
      stats: true
    },
    limit: options?.limit || 10
  })
}

export async function getLeaderboard(options?: {
  type?: 'points' | 'streak' | 'goals'
  period?: 'daily' | 'weekly' | 'monthly' | 'all_time'
  limit?: number
}) {
  const orderBy = options?.type === 'streak' 
    ? [desc(userStats.currentStreak)]
    : options?.type === 'goals'
    ? [desc(userStats.goalsCompleted)]
    : [desc(userStats.totalPoints)]
  
  return await db.query.userStats.findMany({
    with: {
      user: {
        with: {
          profile: true
        }
      }
    },
    orderBy,
    limit: options?.limit || 50
  })
}