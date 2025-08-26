import { db } from '@/lib/db'
import { 
  users, 
  userProfiles, 
  goals, 
  tasks, 
  milestones, 
  checkIns, 
  groups, 
  groupMembers, 
  userBadges,
  challenges,
  challengeParticipants,
  notifications
} from '@/lib/db/schema'
import { eq, and, gte, lte, desc, sql, count, sum } from 'drizzle-orm'

export interface PlatformMetrics {
  users: {
    total: number
    newThisWeek: number
    newThisMonth: number
    activeToday: number
    activeThisWeek: number
    retentionRate: number
  }
  goals: {
    total: number
    active: number
    completed: number
    completionRate: number
    averageCompletionTime: number
    byCategory: Array<{ category: string; count: number }>
    byFramework: Array<{ framework: string; count: number }>
  }
  engagement: {
    checkInsToday: number
    checkInsThisWeek: number
    checkInsThisMonth: number
    averageCheckInsPerUser: number
    streakDistribution: Array<{ range: string; count: number }>
    topPerformers: Array<{ userId: string; name: string; streak: number; points: number }>
  }
  groups: {
    total: number
    active: number
    averageSize: number
    totalMembers: number
    activeGroups: number
    groupCompletionRates: Array<{ groupId: string; name: string; completionRate: number }>
  }
  challenges: {
    total: number
    active: number
    completed: number
    participationRate: number
    averageParticipants: number
  }
  notifications: {
    sentToday: number
    sentThisWeek: number
    openRate: number
    clickRate: number
  }
}

export interface UserAnalytics {
  userId: string
  profile: {
    name: string
    email: string
    joinedAt: string
    lastActive: string
    level: number
    totalPoints: number
  }
  goals: {
    total: number
    active: number
    completed: number
    completionRate: number
    categories: string[]
  }
  engagement: {
    totalCheckIns: number
    currentStreak: number
    longestStreak: number
    averageCheckInsPerWeek: number
    lastCheckIn?: string
  }
  social: {
    groupsJoined: number
    challengesParticipated: number
    badgesEarned: number
    helpedOthers: number
  }
  trends: {
    weeklyActivity: Array<{ week: string; checkIns: number; tasksCompleted: number }>
    goalProgress: Array<{ goalId: string; title: string; progress: number; category: string }>
  }
}

export interface GroupAnalytics {
  groupId: string
  groupName: string
  stats: {
    memberCount: number
    activeMembers: number
    averageEngagement: number
    totalCheckIns: number
    completedGoals: number
    activeChallenges: number
  }
  performance: {
    completionRate: number
    averageStreak: number
    topPerformers: Array<{ userId: string; name: string; points: number }>
    engagementTrend: Array<{ date: string; checkIns: number; activity: number }>
  }
  demographics: {
    experienceLevels: Array<{ level: string; count: number }>
    goalCategories: Array<{ category: string; count: number }>
    timeZones: Array<{ timeZone: string; count: number }>
  }
}

class AnalyticsService {
  /**
   * Get comprehensive platform metrics
   */
  async getPlatformMetrics(): Promise<PlatformMetrics> {
    try {
      const now = new Date()
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const weekStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000)
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

      // User metrics
      const [totalUsers, newUsersWeek, newUsersMonth, activeToday, activeWeek] = await Promise.all([
        this.getUserCount(),
        this.getUserCount(weekStart),
        this.getUserCount(monthStart),
        this.getActiveUserCount(todayStart),
        this.getActiveUserCount(weekStart)
      ])

      // Goal metrics
      const [goalStats, goalsByCategory, goalsByFramework] = await Promise.all([
        this.getGoalStats(),
        this.getGoalsByCategory(),
        this.getGoalsByFramework()
      ])

      // Engagement metrics
      const [checkInStats, streakDistribution, topPerformers] = await Promise.all([
        this.getCheckInStats(),
        this.getStreakDistribution(),
        this.getTopPerformers()
      ])

      // Group metrics
      const [groupStats, groupCompletionRates] = await Promise.all([
        this.getGroupStats(),
        this.getGroupCompletionRates()
      ])

      // Challenge metrics
      const challengeStats = await this.getChallengeStats()

      // Notification metrics
      const notificationStats = await this.getNotificationStats()

      return {
        users: {
          total: totalUsers,
          newThisWeek: newUsersWeek,
          newThisMonth: newUsersMonth,
          activeToday: activeToday,
          activeThisWeek: activeWeek,
          retentionRate: totalUsers > 0 ? (activeWeek / totalUsers) * 100 : 0
        },
        goals: {
          total: goalStats.total,
          active: goalStats.active,
          completed: goalStats.completed,
          completionRate: goalStats.total > 0 ? (goalStats.completed / goalStats.total) * 100 : 0,
          averageCompletionTime: goalStats.averageCompletionTime,
          byCategory: goalsByCategory,
          byFramework: goalsByFramework
        },
        engagement: {
          checkInsToday: checkInStats.today,
          checkInsThisWeek: checkInStats.week,
          checkInsThisMonth: checkInStats.month,
          averageCheckInsPerUser: checkInStats.averagePerUser,
          streakDistribution,
          topPerformers
        },
        groups: {
          total: groupStats.total,
          active: groupStats.active,
          averageSize: groupStats.averageSize,
          totalMembers: groupStats.totalMembers,
          activeGroups: groupStats.active,
          groupCompletionRates
        },
        challenges: challengeStats,
        notifications: notificationStats
      }
    } catch (error) {
      console.error('Error getting platform metrics:', error)
      throw new Error('Failed to get platform metrics')
    }
  }

  /**
   * Get detailed user analytics
   */
  async getUserAnalytics(userId: string): Promise<UserAnalytics | null> {
    try {
      // Get user profile
      const userProfile = await db
        .select({
          name: userProfiles.displayName,
          email: users.email,
          createdAt: users.createdAt,
          lastActiveAt: userProfiles.lastActiveAt,
          level: userProfiles.level,
          totalPoints: userProfiles.totalPoints,
        })
        .from(users)
        .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
        .where(eq(users.id, userId))
        .limit(1)

      if (!userProfile.length) return null

      const profile = userProfile[0]

      // Get goal statistics
      const goalStats = await this.getUserGoalStats(userId)

      // Get engagement statistics
      const engagementStats = await this.getUserEngagementStats(userId)

      // Get social statistics
      const socialStats = await this.getUserSocialStats(userId)

      // Get trends data
      const trends = await this.getUserTrends(userId)

      return {
        userId,
        profile: {
          name: profile.name || 'Unknown User',
          email: profile.email,
          joinedAt: profile.createdAt.toISOString(),
          lastActive: profile.lastActiveAt?.toISOString() || '',
          level: profile.level || 1,
          totalPoints: profile.totalPoints || 0,
        },
        goals: goalStats,
        engagement: engagementStats,
        social: socialStats,
        trends
      }
    } catch (error) {
      console.error('Error getting user analytics:', error)
      return null
    }
  }

  /**
   * Get group analytics
   */
  async getGroupAnalytics(groupId: string): Promise<GroupAnalytics | null> {
    try {
      // Implementation for group analytics
      // This would include member performance, engagement trends, etc.
      
      // For now, return basic structure
      return {
        groupId,
        groupName: 'Sample Group',
        stats: {
          memberCount: 0,
          activeMembers: 0,
          averageEngagement: 0,
          totalCheckIns: 0,
          completedGoals: 0,
          activeChallenges: 0
        },
        performance: {
          completionRate: 0,
          averageStreak: 0,
          topPerformers: [],
          engagementTrend: []
        },
        demographics: {
          experienceLevels: [],
          goalCategories: [],
          timeZones: []
        }
      }
    } catch (error) {
      console.error('Error getting group analytics:', error)
      return null
    }
  }

  // Private helper methods

  private async getUserCount(since?: Date): Promise<number> {
    const whereCondition = since ? gte(users.createdAt, since) : undefined
    
    const result = await db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(users)
      .where(whereCondition)

    return result[0]?.count || 0
  }

  private async getActiveUserCount(since: Date): Promise<number> {
    const result = await db
      .select({ count: sql<number>`cast(count(distinct user_id) as integer)` })
      .from(checkIns)
      .where(gte(checkIns.createdAt, since))

    return result[0]?.count || 0
  }

  private async getGoalStats() {
    const [total, active, completed] = await Promise.all([
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(goals),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(goals).where(eq(goals.status, 'ACTIVE')),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(goals).where(eq(goals.status, 'COMPLETED'))
    ])

    return {
      total: total[0]?.count || 0,
      active: active[0]?.count || 0,
      completed: completed[0]?.count || 0,
      averageCompletionTime: 30 // TODO: Calculate actual average
    }
  }

  private async getGoalsByCategory() {
    const result = await db
      .select({
        category: goals.category,
        count: sql<number>`cast(count(*) as integer)`
      })
      .from(goals)
      .groupBy(goals.category)

    return result.map(row => ({ category: row.category, count: row.count }))
  }

  private async getGoalsByFramework() {
    const result = await db
      .select({
        framework: goals.framework,
        count: sql<number>`cast(count(*) as integer)`
      })
      .from(goals)
      .groupBy(goals.framework)

    return result.map(row => ({ framework: row.framework, count: row.count }))
  }

  private async getCheckInStats() {
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const weekStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000)
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

    const [today, week, month, totalUsers] = await Promise.all([
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(checkIns).where(gte(checkIns.createdAt, todayStart)),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(checkIns).where(gte(checkIns.createdAt, weekStart)),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(checkIns).where(gte(checkIns.createdAt, monthStart)),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(users)
    ])

    return {
      today: today[0]?.count || 0,
      week: week[0]?.count || 0,
      month: month[0]?.count || 0,
      averagePerUser: totalUsers[0]?.count > 0 ? (week[0]?.count || 0) / (totalUsers[0].count) : 0
    }
  }

  private async getStreakDistribution() {
    // Mock implementation - would need actual streak calculation
    return [
      { range: '1-3 days', count: 150 },
      { range: '4-7 days', count: 80 },
      { range: '8-30 days', count: 45 },
      { range: '31+ days', count: 25 }
    ]
  }

  private async getTopPerformers() {
    const result = await db
      .select({
        userId: userProfiles.userId,
        name: userProfiles.displayName,
        streak: userProfiles.currentStreak,
        points: userProfiles.totalPoints,
      })
      .from(userProfiles)
      .orderBy(desc(userProfiles.totalPoints))
      .limit(10)

    return result.map(user => ({
      userId: user.userId,
      name: user.name || 'Unknown User',
      streak: user.streak || 0,
      points: user.points || 0
    }))
  }

  private async getGroupStats() {
    const [total, active, memberStats] = await Promise.all([
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(groups),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(groups).where(eq(groups.status, 'ACTIVE')),
      db.select({
        totalMembers: sql<number>`cast(count(*) as integer)`,
        averageSize: sql<number>`cast(avg(member_count) as integer)`
      }).from(sql`(SELECT group_id, count(*) as member_count FROM group_members GROUP BY group_id) as group_sizes`)
    ])

    return {
      total: total[0]?.count || 0,
      active: active[0]?.count || 0,
      totalMembers: memberStats[0]?.totalMembers || 0,
      averageSize: memberStats[0]?.averageSize || 0
    }
  }

  private async getGroupCompletionRates() {
    // Mock implementation
    return [
      { groupId: '1', name: 'Fitness Warriors', completionRate: 85 },
      { groupId: '2', name: 'Code Crushers', completionRate: 78 },
      { groupId: '3', name: 'Book Club', completionRate: 92 }
    ]
  }

  private async getChallengeStats() {
    const [total, active, completed] = await Promise.all([
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(challenges),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(challenges).where(eq(challenges.status, 'ACTIVE')),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(challenges).where(eq(challenges.status, 'COMPLETED'))
    ])

    const participantStats = await db
      .select({
        averageParticipants: sql<number>`cast(avg(participant_count) as integer)`
      })
      .from(sql`(SELECT challenge_id, count(*) as participant_count FROM challenge_participants GROUP BY challenge_id) as challenge_sizes`)

    return {
      total: total[0]?.count || 0,
      active: active[0]?.count || 0,
      completed: completed[0]?.count || 0,
      participationRate: 75, // Mock
      averageParticipants: participantStats[0]?.averageParticipants || 0
    }
  }

  private async getNotificationStats() {
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const weekStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000)

    const [sentToday, sentWeek] = await Promise.all([
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(notifications).where(gte(notifications.createdAt, todayStart)),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(notifications).where(gte(notifications.createdAt, weekStart))
    ])

    return {
      sentToday: sentToday[0]?.count || 0,
      sentThisWeek: sentWeek[0]?.count || 0,
      openRate: 68, // Mock - would need tracking
      clickRate: 24  // Mock - would need tracking
    }
  }

  private async getUserGoalStats(userId: string) {
    const [total, active, completed] = await Promise.all([
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(goals).where(eq(goals.userId, userId)),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(goals).where(and(eq(goals.userId, userId), eq(goals.status, 'ACTIVE'))),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(goals).where(and(eq(goals.userId, userId), eq(goals.status, 'COMPLETED')))
    ])

    const categories = await db
      .select({ category: goals.category })
      .from(goals)
      .where(eq(goals.userId, userId))
      .groupBy(goals.category)

    return {
      total: total[0]?.count || 0,
      active: active[0]?.count || 0,
      completed: completed[0]?.count || 0,
      completionRate: total[0]?.count > 0 ? ((completed[0]?.count || 0) / total[0].count) * 100 : 0,
      categories: categories.map(c => c.category)
    }
  }

  private async getUserEngagementStats(userId: string) {
    const checkInCount = await db
      .select({ count: sql<number>`cast(count(*) as integer)` })
      .from(checkIns)
      .where(eq(checkIns.userId, userId))

    const userProfile = await db
      .select({
        currentStreak: userProfiles.currentStreak,
        longestStreak: userProfiles.longestStreak,
      })
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1)

    const lastCheckIn = await db
      .select({ createdAt: checkIns.createdAt })
      .from(checkIns)
      .where(eq(checkIns.userId, userId))
      .orderBy(desc(checkIns.createdAt))
      .limit(1)

    return {
      totalCheckIns: checkInCount[0]?.count || 0,
      currentStreak: userProfile[0]?.currentStreak || 0,
      longestStreak: userProfile[0]?.longestStreak || 0,
      averageCheckInsPerWeek: (checkInCount[0]?.count || 0) / 12, // Assuming 12 weeks of data
      lastCheckIn: lastCheckIn[0]?.createdAt.toISOString()
    }
  }

  private async getUserSocialStats(userId: string) {
    const [groupsJoined, challengesParticipated, badgesEarned] = await Promise.all([
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(groupMembers).where(eq(groupMembers.userId, userId)),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(challengeParticipants).where(eq(challengeParticipants.userId, userId)),
      db.select({ count: sql<number>`cast(count(*) as integer)` }).from(userBadges).where(eq(userBadges.userId, userId))
    ])

    return {
      groupsJoined: groupsJoined[0]?.count || 0,
      challengesParticipated: challengesParticipated[0]?.count || 0,
      badgesEarned: badgesEarned[0]?.count || 0,
      helpedOthers: 5 // Mock - would need comments/reactions tracking
    }
  }

  private async getUserTrends(userId: string) {
    // Mock implementation - would need actual weekly aggregation
    return {
      weeklyActivity: [
        { week: '2024-W1', checkIns: 5, tasksCompleted: 12 },
        { week: '2024-W2', checkIns: 7, tasksCompleted: 15 },
        { week: '2024-W3', checkIns: 6, tasksCompleted: 18 },
        { week: '2024-W4', checkIns: 8, tasksCompleted: 20 }
      ],
      goalProgress: [
        { goalId: '1', title: 'Get Fit', progress: 65, category: 'FITNESS_HEALTH' },
        { goalId: '2', title: 'Learn React', progress: 40, category: 'EDUCATION' }
      ]
    }
  }
}

export const analyticsService = new AnalyticsService()
export default AnalyticsService