import { db } from '@/lib/db'
import { 
  users, 
  userStats, 
  badges, 
  userBadges, 
  goals, 
  checkIns, 
  tasks, 
  milestones,
  groupLeaderboards,
  challenges
} from '@/lib/db/schema'
import { eq, and, gte, lte, desc, sql, sum, count } from 'drizzle-orm'
import { notifyAchievementUnlocked } from '@/lib/notifications/service'

export interface PointSystem {
  checkIn: number
  taskComplete: number
  milestoneComplete: number
  goalComplete: number
  streakBonus: number
  groupParticipation: number
  helpingOthers: number
  challengeWin: number
}

export interface UserStats {
  userId: string
  totalPoints: number
  level: number
  experiencePoints: number
  experienceToNextLevel: number
  streak: number
  longestStreak: number
  goalsCompleted: number
  tasksCompleted: number
  milestonesCompleted: number
  checkInsCount: number
  badgesEarned: number
  challengesWon: number
  rank: number
}

export interface Badge {
  id: string
  name: string
  description: string
  icon: string
  category: 'STREAK' | 'GOALS' | 'COMMUNITY' | 'MILESTONE' | 'SPECIAL'
  rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY'
  requirements: BadgeRequirement[]
  points: number
}

export interface BadgeRequirement {
  type: 'streak' | 'goals_completed' | 'tasks_completed' | 'check_ins' | 'community_help' | 'challenges_won'
  value: number
  timeframe?: 'daily' | 'weekly' | 'monthly' | 'all_time'
}

export interface Achievement {
  id: string
  name: string
  description: string
  icon: string
  points: number
  unlockedAt: Date
  badgeId?: string
}

export interface LeaderboardEntry {
  userId: string
  displayName: string
  avatar?: string
  points: number
  level: number
  rank: number
  streak: number
  badges: number
  change: number // position change from last week
}

// Default point system configuration
export const DEFAULT_POINT_SYSTEM: PointSystem = {
  checkIn: 10,
  taskComplete: 25,
  milestoneComplete: 100,
  goalComplete: 500,
  streakBonus: 5, // multiplier per day
  groupParticipation: 15,
  helpingOthers: 20,
  challengeWin: 200,
}

// Level thresholds for experience points
export const LEVEL_THRESHOLDS = [
  0,     // Level 1
  100,   // Level 2
  250,   // Level 3
  450,   // Level 4
  700,   // Level 5
  1000,  // Level 6
  1350,  // Level 7
  1750,  // Level 8
  2200,  // Level 9
  2700,  // Level 10
  3250,  // Level 11
  3850,  // Level 12
  4500,  // Level 13
  5200,  // Level 14
  5950,  // Level 15
  6750,  // Level 16
  7600,  // Level 17
  8500,  // Level 18
  9450,  // Level 19
  10450, // Level 20
]

// Badge definitions organized by category
export const BADGE_DEFINITIONS = {
  streak: [
    {
      id: 'streak_3',
      name: 'Getting Started',
      description: 'Maintain a 3-day streak',
      icon: '🔥',
      category: 'STREAK' as const,
      rarity: 'COMMON' as const,
      criteria: { type: 'streak' as const, threshold: 3 },
      points: 50
    },
    {
      id: 'streak_7',
      name: 'Week Warrior',
      description: 'Maintain a 7-day streak',
      icon: '⚡',
      category: 'STREAK' as const,
      rarity: 'COMMON' as const,
      criteria: { type: 'streak' as const, threshold: 7 },
      points: 100
    },
    {
      id: 'streak_30',
      name: 'Month Master',
      description: 'Maintain a 30-day streak',
      icon: '💪',
      category: 'STREAK' as const,
      rarity: 'UNCOMMON' as const,
      criteria: { type: 'streak' as const, threshold: 30 },
      points: 500
    },
    {
      id: 'streak_100',
      name: 'Century Club',
      description: 'Maintain a 100-day streak',
      icon: '👑',
      category: 'STREAK' as const,
      rarity: 'RARE' as const,
      criteria: { type: 'streak' as const, threshold: 100 },
      points: 2000
    },
  ],
  goals: [
    {
      id: 'first_goal',
      name: 'Goal Setter',
      description: 'Complete your first goal',
      icon: '🎯',
      category: 'GOALS' as const,
      rarity: 'COMMON' as const,
      criteria: { type: 'goals_completed' as const, threshold: 1 },
      points: 100
    },
    {
      id: 'goals_5',
      name: 'Achiever',
      description: 'Complete 5 goals',
      icon: '⭐',
      category: 'GOALS' as const,
      rarity: 'UNCOMMON' as const,
      criteria: { type: 'goals_completed' as const, threshold: 5 },
      points: 1000
    },
    {
      id: 'goals_10',
      name: 'Goal Crusher',
      description: 'Complete 10 goals',
      icon: '💎',
      category: 'GOALS' as const,
      rarity: 'RARE' as const,
      criteria: { type: 'goals_completed' as const, threshold: 10 },
      points: 2500
    },
  ],
  community: [
    {
      id: 'helper',
      name: 'Helper',
      description: 'Help 10 community members',
      icon: '🤝',
      category: 'COMMUNITY' as const,
      rarity: 'COMMON' as const,
      criteria: { type: 'community_help' as const, threshold: 10 },
      points: 250
    },
    {
      id: 'mentor',
      name: 'Mentor',
      description: 'Help 50 community members',
      icon: '🧠',
      category: 'COMMUNITY' as const,
      rarity: 'UNCOMMON' as const,
      criteria: { type: 'community_help' as const, threshold: 50 },
      points: 1000
    },
  ],
  engagement: [
    {
      id: 'first_week',
      name: 'First Week',
      description: 'Complete your first week',
      icon: '📅',
      category: 'ENGAGEMENT' as const,
      rarity: 'COMMON' as const,
      criteria: { type: 'check_ins' as const, threshold: 7 },
      points: 100
    },
    {
      id: 'tasks_100',
      name: 'Task Master',
      description: 'Complete 100 tasks',
      icon: '✅',
      category: 'ENGAGEMENT' as const,
      rarity: 'UNCOMMON' as const,
      criteria: { type: 'tasks_completed' as const, threshold: 100 },
      points: 500
    },
  ],
  special: [
    {
      id: 'early_adopter',
      name: 'Early Adopter',
      description: 'One of the first 100 users',
      icon: '🌟',
      category: 'SPECIAL' as const,
      rarity: 'EPIC' as const,
      criteria: { type: 'special' as const, threshold: 1 },
      points: 1000
    },
  ]
}

/**
 * Get all badges as a flat array (for backward compatibility)
 */
export function getAllBadges() {
  const allBadges: any[] = []
  Object.values(BADGE_DEFINITIONS).forEach(categoryBadges => {
    allBadges.push(...categoryBadges)
  })
  return allBadges
}

/**
 * Calculate points for a specific action (alias for calculateActionPoints)
 */
export function calculatePoints(
  action: 'check_in' | 'task_completed' | 'milestone_completed' | 'goal_completed' | string,
  data: Record<string, any> = {}
): number {
  switch (action) {
    case 'check_in':
      const streakBonus = (data.streak || 0) * 2
      return DEFAULT_POINT_SYSTEM.checkIn + streakBonus
    
    case 'task_completed':
      const priorityMultiplier: Record<string, number> = {
        'LOW': 0.5,
        'MEDIUM': 1.0,
        'HIGH': 1.5,
        'CRITICAL': 2.0
      }
      const priority = data.priority || 'MEDIUM'
      return Math.round(DEFAULT_POINT_SYSTEM.taskComplete * (priorityMultiplier[priority] || 1.0))
    
    case 'milestone_completed':
      return DEFAULT_POINT_SYSTEM.milestoneComplete
    
    case 'goal_completed':
      return DEFAULT_POINT_SYSTEM.goalComplete
    
    default:
      return 0
  }
}

/**
 * Calculate points for a specific action
 */
export function calculateActionPoints(
  action: keyof PointSystem,
  multiplier: number = 1,
  pointSystem: PointSystem = DEFAULT_POINT_SYSTEM
): number {
  return Math.round(pointSystem[action] * multiplier)
}

/**
 * Check for new badges a user has earned (alias for checkBadgeEligibility)
 */
export async function checkForNewBadges(
  userId: string,
  userStats: any
): Promise<Array<{ badgeId: string; category: string }>> {
  try {
    // Get existing badges
    const existingBadges = await db
      .select({ badgeId: userBadges.badgeId })
      .from(userBadges)
      .where(eq(userBadges.userId, userId))
    
    const existingBadgeIds = existingBadges.map(b => b.badgeId)
    const newBadges: Array<{ badgeId: string; category: string }> = []
    
    // Check each category
    Object.entries(BADGE_DEFINITIONS).forEach(([category, badges]) => {
      badges.forEach(badge => {
        // Skip if already earned
        if (existingBadgeIds.includes(badge.id)) return
        
        // Check if user meets criteria
        let qualifies = false
        const criteria = badge.criteria
        
        switch (criteria.type as string) {
          case 'streak':
            qualifies = (userStats.currentStreak || 0) >= criteria.threshold ||
                       (userStats.longestStreak || 0) >= criteria.threshold
            break
          case 'goals_completed':
            qualifies = (userStats.completedGoals || 0) >= criteria.threshold
            break
          case 'tasks_completed':
            qualifies = (userStats.tasksCompleted || 0) >= criteria.threshold
            break
          case 'check_ins':
            qualifies = (userStats.totalCheckIns || 0) >= criteria.threshold
            break
          case 'community_help':
            qualifies = (userStats.helpedOthers || 0) >= criteria.threshold
            break
          case 'challenges_won':
            qualifies = (userStats.challengesWon || 0) >= criteria.threshold
            break
        }
        
        if (qualifies) {
          newBadges.push({ badgeId: badge.id, category })
        }
      })
    })
    
    return newBadges
  } catch (error) {
    console.error('Error checking for new badges:', error)
    return []
  }
}

/**
 * Award points to a user for an action
 */
export async function awardPoints(
  userId: string,
  points: number,
  action: string,
  referenceId?: string
): Promise<boolean> {
  try {
    // Update user stats
    await db
      .update(userStats)
      .set({
        totalPoints: sql`${userStats.totalPoints} + ${points}`,
        experiencePoints: sql`${userStats.experiencePoints} + ${points}`,
        updatedAt: new Date(),
      })
      .where(eq(userStats.userId, userId))

    // Check for level up
    await checkLevelUp(userId)

    // Check for new badge eligibility
    await checkBadgeEligibility(userId)

    return true
  } catch (error) {
    console.error('Error awarding points:', error)
    return false
  }
}

/**
 * Check if user should level up
 */
export async function checkLevelUp(userId: string): Promise<boolean> {
  try {
    const [userStatsData] = await db
      .select()
      .from(userStats)
      .where(eq(userStats.userId, userId))
      .limit(1)

    if (!userStatsData) return false

    const currentLevel = userStatsData.level
    const newLevel = calculateLevel(userStatsData.experiencePoints)

    if (newLevel > currentLevel) {
      await db
        .update(userStats)
        .set({
          level: newLevel,
          updatedAt: new Date(),
        })
        .where(eq(userStats.userId, userId))

      // Award level up bonus
      const levelUpBonus = newLevel * 100
      await db
        .update(userStats)
        .set({
          totalPoints: sql`${userStats.totalPoints} + ${levelUpBonus}`,
        })
        .where(eq(userStats.userId, userId))

      return true
    }

    return false
  } catch (error) {
    console.error('Error checking level up:', error)
    return false
  }
}

/**
 * Calculate level based on experience points
 */
export function calculateLevel(experiencePoints: number): number {
  if (experiencePoints < 0) return 1
  
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (experiencePoints >= LEVEL_THRESHOLDS[i]) {
      return i + 1
    }
  }
  
  return 1
}

/**
 * Calculate experience needed for next level
 */
export function calculateExperienceToNextLevel(currentLevel: number, currentXP: number): number {
  const nextLevelXP = Math.pow(currentLevel, 2) * 100
  return Math.max(0, nextLevelXP - currentXP)
}

/**
 * Check badge eligibility for a user
 */
export async function checkBadgeEligibility(userId: string): Promise<string[]> {
  try {
    const userStatsData = await getUserStatsDetailed(userId)
    if (!userStatsData) return []

    // Get badges user already has
    const existingBadges = await db
      .select({ badgeId: userBadges.badgeId })
      .from(userBadges)
      .where(eq(userBadges.userId, userId))

    const existingBadgeIds = new Set(existingBadges.map(b => b.badgeId))
    const newBadges: string[] = []

    // Check each badge definition
    const allBadges = getAllBadges()
    for (const badge of allBadges) {
      if (existingBadgeIds.has(badge.id)) continue

      const isEligible = checkBadgeRequirements([badge.criteria], userStatsData)
      
      if (isEligible) {
        await awardBadge(userId, badge.id)
        newBadges.push(badge.id)
      }
    }

    return newBadges
  } catch (error) {
    console.error('Error checking badge eligibility:', error)
    return []
  }
}

/**
 * Check if user meets badge requirements
 */
function checkBadgeRequirements(requirements: any, userStats: any): boolean {
  // Handle both old format (array) and new format (single criteria object)
  const criteriaArray = Array.isArray(requirements) ? requirements : [requirements]
  
  for (const requirement of criteriaArray) {
    switch (requirement.type) {
      case 'streak':
        if (userStats.longestStreak < (requirement.value || requirement.threshold)) return false
        break
      case 'goals_completed':
        if (userStats.goalsCompleted < (requirement.value || requirement.threshold)) return false
        break
      case 'tasks_completed':
        if (userStats.tasksCompleted < (requirement.value || requirement.threshold)) return false
        break
      case 'check_ins':
        if (userStats.checkInsCount < (requirement.value || requirement.threshold)) return false
        break
      case 'community_help':
        if ((userStats.communityHelp || 0) < (requirement.value || requirement.threshold)) return false
        break
      case 'challenges_won':
        if (userStats.challengesWon < (requirement.value || requirement.threshold)) return false
        break
      default:
        return false
    }
  }
  return true
}

/**
 * Award a badge to a user
 */
export async function awardBadge(userId: string, badgeId: string): Promise<boolean> {
  try {
    const allBadges = getAllBadges()
    const badge = allBadges.find(b => b.id === badgeId)
    if (!badge) return false

    // Insert badge award
    await db
      .insert(userBadges)
      .values({
        userId,
        badgeId,
        unlockedAt: new Date(),
      })

    // Award badge points
    await awardPoints(userId, badge.points, 'badge_earned', badgeId)

    // Send achievement notification (non-blocking)
    notifyAchievementUnlocked(
      userId,
      badge.name,
      badge.description,
      badge.points
    ).catch(error => {
      console.error('Achievement notification failed:', error)
    })

    return true
  } catch (error) {
    console.error('Error awarding badge:', error)
    return false
  }
}

/**
 * Get detailed user stats for gamification
 */
export async function getUserStatsDetailed(userId: string): Promise<UserStats | null> {
  try {
    // Get basic user stats
    const [userStatsData] = await db
      .select()
      .from(userStats)
      .where(eq(userStats.userId, userId))
      .limit(1)

    if (!userStatsData) return null

    // Get additional counts
    const [goalCounts, taskCounts, checkInCounts, badgeCounts] = await Promise.all([
      db
        .select({ count: sql<number>`cast(count(*) as integer)` })
        .from(goals)
        .where(and(eq(goals.userId, userId), eq(goals.status, 'COMPLETED'))),
      
      db
        .select({ count: sql<number>`cast(count(*) as integer)` })
        .from(tasks)
        .innerJoin(goals, eq(tasks.goalId, goals.id))
        .where(and(eq(goals.userId, userId), eq(tasks.status, 'COMPLETED'))),
      
      db
        .select({ count: sql<number>`cast(count(*) as integer)` })
        .from(checkIns)
        .where(eq(checkIns.userId, userId)),
      
      db
        .select({ count: sql<number>`cast(count(*) as integer)` })
        .from(userBadges)
        .where(eq(userBadges.userId, userId))
    ])

    return {
      userId,
      totalPoints: userStatsData.totalPoints,
      level: userStatsData.level,
      experiencePoints: userStatsData.experiencePoints,
      experienceToNextLevel: calculateExperienceToNextLevel(userStatsData.level, userStatsData.experiencePoints),
      streak: userStatsData.currentStreak,
      longestStreak: userStatsData.longestStreak,
      goalsCompleted: goalCounts[0]?.count || 0,
      tasksCompleted: taskCounts[0]?.count || 0,
      milestonesCompleted: 0, // TODO: Implement milestone counting
      checkInsCount: checkInCounts[0]?.count || 0,
      badgesEarned: badgeCounts[0]?.count || 0,
      challengesWon: userStatsData.challengesWon,
      rank: 0 // Will be calculated in leaderboard
    }
  } catch (error) {
    console.error('Error getting user stats:', error)
    return null
  }
}

/**
 * Get global leaderboard
 */
export async function getGlobalLeaderboard(limit: number = 50): Promise<LeaderboardEntry[]> {
  try {
    const leaderboard = await db
      .select({
        userId: users.id,
        displayName: sql<string>`COALESCE(user_profiles.display_name, users.email)`,
        points: userStats.totalPoints,
        level: userStats.level,
        streak: userStats.currentStreak,
        badges: sql<number>`cast(count(user_badges.id) as integer)`,
      })
      .from(userStats)
      .innerJoin(users, eq(userStats.userId, users.id))
      .leftJoin(sql`user_profiles`, eq(users.id, sql`user_profiles.user_id`))
      .leftJoin(userBadges, eq(users.id, userBadges.userId))
      .groupBy(users.id, userStats.totalPoints, userStats.level, userStats.currentStreak)
      .orderBy(desc(userStats.totalPoints))
      .limit(limit)

    return leaderboard.map((entry, index) => ({
      userId: entry.userId,
      displayName: entry.displayName,
      points: entry.points,
      level: entry.level,
      rank: index + 1,
      streak: entry.streak,
      badges: entry.badges,
      change: 0 // TODO: Implement rank change tracking
    }))
  } catch (error) {
    console.error('Error getting global leaderboard:', error)
    return []
  }
}

/**
 * Get group leaderboard
 */
export async function getGroupLeaderboard(groupId: string, seasonId: string): Promise<LeaderboardEntry[]> {
  try {
    // This would get leaderboard for a specific group
    // Implementation would depend on group member tracking
    return []
  } catch (error) {
    console.error('Error getting group leaderboard:', error)
    return []
  }
}

/**
 * Process action and award points
 */
export async function processGamificationAction(
  userId: string,
  action: string,
  metadata?: Record<string, any>
): Promise<{ pointsAwarded: number; newBadges: string[]; leveledUp: boolean }> {
  try {
    let pointsAwarded = 0
    let leveledUp = false

    // Calculate points based on action
    switch (action) {
      case 'check_in':
        pointsAwarded = calculateActionPoints('checkIn')
        // Streak bonus
        const streakBonus = (metadata?.streakDays || 0) * DEFAULT_POINT_SYSTEM.streakBonus
        pointsAwarded += streakBonus
        break
      
      case 'task_complete':
        const taskPriority = metadata?.priority || 'MEDIUM'
        const multiplierMap: Record<string, number> = {
          'LOW': 0.5,
          'MEDIUM': 1.0,
          'HIGH': 1.5,
          'CRITICAL': 2.0
        }
        const multiplier = multiplierMap[taskPriority] || 1.0
        pointsAwarded = calculateActionPoints('taskComplete', multiplier)
        break
      
      case 'milestone_complete':
        pointsAwarded = calculateActionPoints('milestoneComplete')
        break
      
      case 'goal_complete':
        pointsAwarded = calculateActionPoints('goalComplete')
        break
      
      default:
        pointsAwarded = 0
    }

    // Award points
    if (pointsAwarded > 0) {
      await awardPoints(userId, pointsAwarded, action, metadata?.referenceId)
      leveledUp = await checkLevelUp(userId)
    }

    // Check for new badges
    const newBadges = await checkBadgeEligibility(userId)

    return {
      pointsAwarded,
      newBadges,
      leveledUp
    }
  } catch (error) {
    console.error('Error processing gamification action:', error)
    return { pointsAwarded: 0, newBadges: [], leveledUp: false }
  }
}