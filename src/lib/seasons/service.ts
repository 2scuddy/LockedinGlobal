import { db } from '@/lib/db'
import { 
  seasons, 
  groups, 
  groupMembers, 
  users, 
  userProfiles, 
  goals,
  userStats,
  notifications,
  groupLeaderboards
} from '@/lib/db/schema'
import { eq, and, sql, gte, lte, desc, asc, count, avg } from 'drizzle-orm'

export interface SeasonData {
  id: string
  name: string
  description: string | null
  startDate: Date
  endDate: Date
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED'
  createdAt: Date
  updatedAt: Date
}

export interface SeasonStats {
  totalParticipants: number
  totalGroups: number
  activeGoals: number
  completedGoals: number
  totalCheckIns: number
  averageEngagement: number
  retentionRate: number
  topPerformers: Array<{
    userId: string
    name: string
    avatar?: string
    points: number
    streak: number
    goalsCompleted: number
  }>
}

export interface SeasonCommitment {
  userId: string
  seasonId: string
  goals: string[]
  commitmentsText: string
  expectedOutcomes: string
  timeCommitment: number // hours per week
  accountabilityPreferences: {
    checkInFrequency: 'DAILY' | 'WEEKLY' | 'BI_WEEKLY'
    groupSize: 'SMALL' | 'MEDIUM' | 'LARGE'
    mentorshipRole: 'MENTOR' | 'MENTEE' | 'PEER'
  }
  createdAt: Date
  updatedAt: Date
}

export interface GroupReshuffleStrategy {
  strategy: 'PERFORMANCE' | 'CATEGORY' | 'ENGAGEMENT' | 'RANDOM' | 'RETENTION'
  preserveHighPerformers: boolean
  mixExperienceLevels: boolean
  respectPreferences: boolean
  groupSizeTarget: number
  maxGroupSize: number
}

class SeasonManagementService {
  /**
   * Create a new season
   */
  async createSeason(data: {
    name: string
    description?: string
    startDate: Date
    endDate: Date
  }): Promise<SeasonData> {
    try {
      // Validate season duration (should be approximately 90 days)
      const durationDays = Math.floor((data.endDate.getTime() - data.startDate.getTime()) / (1000 * 60 * 60 * 24))
      
      if (durationDays < 75 || durationDays > 105) {
        throw new Error('Season duration should be between 75-105 days for optimal goal achievement')
      }

      // Check for overlapping active seasons
      const overlappingSeason = await db
        .select()
        .from(seasons)
        .where(and(
          eq(seasons.status, 'ACTIVE'),
          sql`${seasons.startDate} <= ${data.endDate} AND ${seasons.endDate} >= ${data.startDate}`
        ))
        .limit(1)

      if (overlappingSeason.length > 0) {
        throw new Error('Cannot create overlapping active seasons')
      }

      const [newSeason] = await db
        .insert(seasons)
        .values({
          name: data.name,
          description: data.description,
          startDate: data.startDate,
          endDate: data.endDate,
          status: data.startDate <= new Date() ? 'ACTIVE' : 'UPCOMING',
        })
        .returning()

      // Send notifications about new season
      await this.notifyNewSeason(newSeason)

      return newSeason
    } catch (error) {
      console.error('Error creating season:', error)
      throw new Error('Failed to create new season')
    }
  }

  /**
   * Get current active season
   */
  async getCurrentSeason(): Promise<SeasonData | null> {
    try {
      const [currentSeason] = await db
        .select()
        .from(seasons)
        .where(eq(seasons.status, 'ACTIVE'))
        .orderBy(desc(seasons.startDate))
        .limit(1)

      return currentSeason || null
    } catch (error) {
      console.error('Error getting current season:', error)
      return null
    }
  }

  /**
   * Get upcoming season
   */
  async getUpcomingSeason(): Promise<SeasonData | null> {
    try {
      const [upcomingSeason] = await db
        .select()
        .from(seasons)
        .where(eq(seasons.status, 'UPCOMING'))
        .orderBy(asc(seasons.startDate))
        .limit(1)

      return upcomingSeason || null
    } catch (error) {
      console.error('Error getting upcoming season:', error)
      return null
    }
  }

  /**
   * Get season statistics
   */
  async getSeasonStats(seasonId: string): Promise<SeasonStats> {
    try {
      // Get all groups in this season
      const seasonGroups = await db
        .select({ id: groups.id })
        .from(groups)
        .where(eq(groups.seasonId, seasonId))

      const groupIds = seasonGroups.map(g => g.id)

      // Get participant count
      const participantQuery = groupIds.length > 0 
        ? await db
            .select({ count: count() })
            .from(groupMembers)
            .where(and(
              sql`${groupMembers.groupId} IN (${groupIds.map(id => `'${id}'`).join(',')})`,
              eq(groupMembers.status, 'ACTIVE')
            ))
        : [{ count: 0 }]

      const totalParticipants = participantQuery[0]?.count || 0

      // Get goals statistics for season participants
      const participantIds = groupIds.length > 0
        ? await db
            .select({ userId: groupMembers.userId })
            .from(groupMembers)
            .where(and(
              sql`${groupMembers.groupId} IN (${groupIds.map(id => `'${id}'`).join(',')})`,
              eq(groupMembers.status, 'ACTIVE')
            ))
        : []

      const userIds = participantIds.map(p => p.userId)

      const [goalStats, checkInStats] = await Promise.all([
        userIds.length > 0 
          ? await db
              .select({
                total: count(),
                completed: count(sql`CASE WHEN ${goals.status} = 'COMPLETED' THEN 1 END`)
              })
              .from(goals)
              .where(sql`${goals.userId} IN (${userIds.map(id => `'${id}'`).join(',')})`)
          : [{ total: 0, completed: 0 }],
        userIds.length > 0
          ? await db
              .select({ count: count() })
              .from(db.$with('user_check_ins').as(
                db.select().from(sql`check_ins`)
                  .where(sql`user_id IN (${userIds.map(id => `'${id}'`).join(',')})`)
              ))
          : [{ count: 0 }]
      ])

      // Get top performers
      const topPerformers = userIds.length > 0 
        ? await db
            .select({
              userId: userStats.userId,
              points: userStats.totalPoints,
              streak: userStats.currentStreak,
              goalsCompleted: userStats.goalsCompleted,
              name: userProfiles.displayName,
              avatar: users.image,
            })
            .from(userStats)
            .leftJoin(users, eq(userStats.userId, users.id))
            .leftJoin(userProfiles, eq(userStats.userId, userProfiles.userId))
            .where(sql`${userStats.userId} IN (${userIds.map(id => `'${id}'`).join(',')})`)
            .orderBy(desc(userStats.totalPoints))
            .limit(10)
        : []

      return {
        totalParticipants,
        totalGroups: seasonGroups.length,
        activeGoals: goalStats[0]?.total || 0,
        completedGoals: goalStats[0]?.completed || 0,
        totalCheckIns: checkInStats[0]?.count || 0,
        averageEngagement: totalParticipants > 0 
          ? Math.round((checkInStats[0]?.count || 0) / totalParticipants * 100) / 100
          : 0,
        retentionRate: 0.85, // Would calculate from historical data
        topPerformers: topPerformers.map(p => ({
          userId: p.userId,
          name: p.name || 'Unknown',
          avatar: p.avatar || undefined,
          points: p.points,
          streak: p.streak,
          goalsCompleted: p.goalsCompleted,
        }))
      }
    } catch (error) {
      console.error('Error getting season stats:', error)
      throw new Error('Failed to get season statistics')
    }
  }

  /**
   * Register user commitment for upcoming season
   */
  async registerSeasonCommitment(
    userId: string, 
    seasonId: string, 
    commitment: Omit<SeasonCommitment, 'userId' | 'seasonId' | 'createdAt' | 'updatedAt'>
  ): Promise<boolean> {
    try {
      // Verify season exists and is upcoming
      const season = await db
        .select()
        .from(seasons)
        .where(and(
          eq(seasons.id, seasonId),
          eq(seasons.status, 'UPCOMING')
        ))
        .limit(1)

      if (!season.length) {
        throw new Error('Season not found or not open for registration')
      }

      // Store commitment (would need a season_commitments table)
      const commitmentData = {
        userId,
        seasonId,
        ...commitment,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      // For now, store in user profile metadata
      await db
        .update(userProfiles)
        .set({
          metadata: sql`COALESCE(metadata, '{}') || ${JSON.stringify({ 
            seasonCommitment: commitmentData 
          })}`,
          updatedAt: new Date(),
        })
        .where(eq(userProfiles.userId, userId))

      // Create notification
      await db
        .insert(notifications)
        .values({
          userId,
          type: 'season_commitment',
          title: 'Season Commitment Registered',
          message: `Your commitment for ${season[0].name} has been registered. Get ready for an amazing journey!`,
          data: { seasonId, commitmentId: commitmentData },
          read: false,
        })

      return true
    } catch (error) {
      console.error('Error registering season commitment:', error)
      throw new Error('Failed to register season commitment')
    }
  }

  /**
   * Start a new season (activate and reshuffle groups)
   */
  async startSeason(seasonId: string, reshuffleStrategy?: GroupReshuffleStrategy): Promise<boolean> {
    try {
      // Verify season is upcoming
      const season = await db
        .select()
        .from(seasons)
        .where(and(
          eq(seasons.id, seasonId),
          eq(seasons.status, 'UPCOMING')
        ))
        .limit(1)

      if (!season.length) {
        throw new Error('Season not found or already started')
      }

      // End current active season if any
      await this.endCurrentSeason()

      // Activate the new season
      await db
        .update(seasons)
        .set({
          status: 'ACTIVE',
          updatedAt: new Date(),
        })
        .where(eq(seasons.id, seasonId))

      // Perform group reshuffling
      if (reshuffleStrategy) {
        await this.reshuffleGroups(seasonId, reshuffleStrategy)
      } else {
        // Default reshuffling strategy
        await this.reshuffleGroups(seasonId, {
          strategy: 'PERFORMANCE',
          preserveHighPerformers: true,
          mixExperienceLevels: true,
          respectPreferences: true,
          groupSizeTarget: 8,
          maxGroupSize: 10,
        })
      }

      // Send season start notifications
      await this.notifySeasonStart(seasonId)

      return true
    } catch (error) {
      console.error('Error starting season:', error)
      throw new Error('Failed to start season')
    }
  }

  /**
   * Reshuffle groups for a new season
   */
  async reshuffleGroups(seasonId: string, strategy: GroupReshuffleStrategy): Promise<void> {
    try {
      // Get all active users who want to participate
      const activeUsers = await db
        .select({
          userId: users.id,
          name: userProfiles.displayName,
          avatar: users.image,
          points: userStats.totalPoints,
          streak: userStats.currentStreak,
          goalsCompleted: userStats.goalsCompleted,
          preferences: userProfiles.groupPreferences,
          metadata: userProfiles.metadata,
        })
        .from(users)
        .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
        .leftJoin(userStats, eq(users.id, userStats.userId))
        .where(and(
          eq(users.emailVerified, sql`email_verified IS NOT NULL`),
          // Users who have committed to this season
          sql`EXISTS (
            SELECT 1 FROM user_profiles up 
            WHERE up.user_id = users.id 
            AND up.metadata->>'seasonCommitment' IS NOT NULL
          )`
        ))

      if (activeUsers.length === 0) {
        console.log('No users found for group reshuffling')
        return
      }

      // Deactivate old groups from previous season
      await db
        .update(groups)
        .set({
          status: 'COMPLETED',
          updatedAt: new Date(),
        })
        .where(eq(groups.status, 'ACTIVE'))

      // Archive old group memberships
      await db
        .update(groupMembers)
        .set({
          status: 'INACTIVE',
          leftAt: new Date(),
        })
        .where(eq(groupMembers.status, 'ACTIVE'))

      // Group users based on strategy
      const userGroups = await this.groupUsersByStrategy(activeUsers, strategy)

      // Create new groups for the season
      for (let i = 0; i < userGroups.length; i++) {
        const userGroup = userGroups[i]
        
        // Determine group category based on users' most common goal category
        const categories = userGroup.map(user => {
          const commitment = user.metadata?.seasonCommitment
          return commitment?.goals?.[0] || 'PERSONAL_DEVELOPMENT'
        })
        
        const categoryCount = categories.reduce((acc, cat) => {
          acc[cat] = (acc[cat] || 0) + 1
          return acc
        }, {} as Record<string, number>)
        
        const dominantCategory = Object.entries(categoryCount)
          .sort(([,a], [,b]) => b - a)[0]?.[0] || 'PERSONAL_DEVELOPMENT'

        // Create group
        const [newGroup] = await db
          .insert(groups)
          .values({
            name: `Season ${new Date().getFullYear()} Group ${i + 1}`,
            description: `A diverse group of goal achievers working together for 90 days`,
            category: dominantCategory as any,
            maxSize: strategy.maxGroupSize,
            currentSize: userGroup.length,
            status: 'ACTIVE',
            seasonId: seasonId,
          })
          .returning()

        // Add users to group
        const groupMemberInserts = userGroup.map((user, index) => ({
          userId: user.userId,
          groupId: newGroup.id,
          role: index === 0 ? 'LEADER' as const : 'MEMBER' as const,
          status: 'ACTIVE' as const,
          joinedAt: new Date(),
        }))

        await db.insert(groupMembers).values(groupMemberInserts)

        // Initialize group leaderboard
        await db
          .insert(groupLeaderboards)
          .values({
            groupId: newGroup.id,
            seasonId: seasonId,
            rankings: userGroup.map((user, index) => ({
              rank: index + 1,
              userId: user.userId,
              points: user.points || 0,
              streak: user.streak || 0,
              goalsCompleted: user.goalsCompleted || 0,
              change: 0,
            })),
            lastUpdated: new Date(),
          })

        // Send group assignment notifications
        for (const user of userGroup) {
          await db
            .insert(notifications)
            .values({
              userId: user.userId,
              type: 'group_assignment',
              title: 'New Season, New Group!',
              message: `You've been assigned to ${newGroup.name}. Meet your accountability partners and start your journey!`,
              data: { 
                groupId: newGroup.id, 
                seasonId, 
                groupName: newGroup.name,
                groupSize: userGroup.length 
              },
              read: false,
            })
        }
      }

      console.log(`Successfully reshuffled ${activeUsers.length} users into ${userGroups.length} groups`)
    } catch (error) {
      console.error('Error reshuffling groups:', error)
      throw new Error('Failed to reshuffle groups')
    }
  }

  /**
   * Group users based on the specified strategy
   */
  private async groupUsersByStrategy(
    users: any[], 
    strategy: GroupReshuffleStrategy
  ): Promise<any[][]> {
    const targetGroupSize = strategy.groupSizeTarget
    const maxGroupSize = strategy.maxGroupSize
    const groups: any[][] = []

    let sortedUsers = [...users]

    // Sort users based on strategy
    switch (strategy.strategy) {
      case 'PERFORMANCE':
        sortedUsers.sort((a, b) => (b.points || 0) - (a.points || 0))
        break
      case 'ENGAGEMENT':
        sortedUsers.sort((a, b) => (b.streak || 0) - (a.streak || 0))
        break
      case 'RANDOM':
        sortedUsers = this.shuffleArray(sortedUsers)
        break
      default:
        // Keep original order
        break
    }

    // Create balanced groups
    while (sortedUsers.length > 0) {
      const groupSize = Math.min(targetGroupSize, sortedUsers.length)
      const newGroup: any[] = []

      if (strategy.mixExperienceLevels && groups.length === 0) {
        // For the first group, create a template for experience mixing
        const highPerformers = sortedUsers.filter(u => (u.points || 0) > 1000)
        const mediumPerformers = sortedUsers.filter(u => (u.points || 0) >= 500 && (u.points || 0) <= 1000)
        const newUsers = sortedUsers.filter(u => (u.points || 0) < 500)

        // Mix experience levels
        while (newGroup.length < groupSize && sortedUsers.length > 0) {
          if (newGroup.length % 3 === 0 && highPerformers.length > 0) {
            const user = highPerformers.shift()!
            newGroup.push(user)
            sortedUsers.splice(sortedUsers.indexOf(user), 1)
          } else if (newGroup.length % 3 === 1 && mediumPerformers.length > 0) {
            const user = mediumPerformers.shift()!
            newGroup.push(user)
            sortedUsers.splice(sortedUsers.indexOf(user), 1)
          } else if (newUsers.length > 0) {
            const user = newUsers.shift()!
            newGroup.push(user)
            sortedUsers.splice(sortedUsers.indexOf(user), 1)
          } else {
            // Fill with any remaining users
            newGroup.push(sortedUsers.shift()!)
          }
        }
      } else {
        // Simple sequential grouping
        for (let i = 0; i < groupSize; i++) {
          if (sortedUsers.length > 0) {
            newGroup.push(sortedUsers.shift()!)
          }
        }
      }

      if (newGroup.length > 0) {
        groups.push(newGroup)
      }
    }

    return groups
  }

  /**
   * End current active season
   */
  private async endCurrentSeason(): Promise<void> {
    try {
      const currentSeason = await this.getCurrentSeason()
      
      if (currentSeason) {
        // Mark season as completed
        await db
          .update(seasons)
          .set({
            status: 'COMPLETED',
            updatedAt: new Date(),
          })
          .where(eq(seasons.id, currentSeason.id))

        // Mark groups as completed
        await db
          .update(groups)
          .set({
            status: 'COMPLETED',
            updatedAt: new Date(),
          })
          .where(eq(groups.seasonId, currentSeason.id))

        // Send season completion notifications
        await this.notifySeasonEnd(currentSeason.id)
      }
    } catch (error) {
      console.error('Error ending current season:', error)
    }
  }

  /**
   * Utility function to shuffle array
   */
  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    return shuffled
  }

  /**
   * Send notifications for new season
   */
  private async notifyNewSeason(season: SeasonData): Promise<void> {
    try {
      // Get all active users
      const activeUsers = await db
        .select({ id: users.id })
        .from(users)
        .where(sql`email_verified IS NOT NULL`)

      const notifications_data = activeUsers.map(user => ({
        userId: user.id,
        type: 'new_season' as const,
        title: '🌟 New Season Alert!',
        message: `${season.name} is coming! Register your commitment and get ready for your next 90-day transformation.`,
        data: { seasonId: season.id, seasonName: season.name },
        read: false,
      }))

      // Batch insert notifications
      if (notifications_data.length > 0) {
        await db.insert(notifications).values(notifications_data)
      }
    } catch (error) {
      console.error('Error sending new season notifications:', error)
    }
  }

  /**
   * Send notifications for season start
   */
  private async notifySeasonStart(seasonId: string): Promise<void> {
    try {
      // Get all participants in this season
      const seasonGroups = await db
        .select({ id: groups.id })
        .from(groups)
        .where(eq(groups.seasonId, seasonId))

      const groupIds = seasonGroups.map(g => g.id)

      if (groupIds.length === 0) return

      const participants = await db
        .select({ userId: groupMembers.userId })
        .from(groupMembers)
        .where(and(
          sql`${groupMembers.groupId} IN (${groupIds.map(id => `'${id}'`).join(',')})`,
          eq(groupMembers.status, 'ACTIVE')
        ))

      const notifications_data = participants.map(p => ({
        userId: p.userId,
        type: 'season_started' as const,
        title: '🚀 Season Started!',
        message: 'Your new 90-day journey begins now! Connect with your group and start making progress on your goals.',
        data: { seasonId },
        read: false,
      }))

      if (notifications_data.length > 0) {
        await db.insert(notifications).values(notifications_data)
      }
    } catch (error) {
      console.error('Error sending season start notifications:', error)
    }
  }

  /**
   * Send notifications for season end
   */
  private async notifySeasonEnd(seasonId: string): Promise<void> {
    try {
      // Similar to season start but for completion
      const seasonGroups = await db
        .select({ id: groups.id })
        .from(groups)
        .where(eq(groups.seasonId, seasonId))

      const groupIds = seasonGroups.map(g => g.id)

      if (groupIds.length === 0) return

      const participants = await db
        .select({ userId: groupMembers.userId })
        .from(groupMembers)
        .where(and(
          sql`${groupMembers.groupId} IN (${groupIds.map(id => `'${id}'`).join(',')})`,
          eq(groupMembers.status, 'ACTIVE')
        ))

      const notifications_data = participants.map(p => ({
        userId: p.userId,
        type: 'season_completed' as const,
        title: '🎉 Season Complete!',
        message: 'Congratulations on completing your 90-day journey! Reflect on your achievements and get ready for the next season.',
        data: { seasonId },
        read: false,
      }))

      if (notifications_data.length > 0) {
        await db.insert(notifications).values(notifications_data)
      }
    } catch (error) {
      console.error('Error sending season end notifications:', error)
    }
  }

  /**
   * Get season progress for a user
   */
  async getUserSeasonProgress(userId: string, seasonId: string): Promise<{
    goalsSet: number
    goalsCompleted: number
    checkInsTotal: number
    streakCurrent: number
    streakBest: number
    groupRank: number
    groupSize: number
    seasonRank: number
    totalParticipants: number
  }> {
    try {
      // Get user's group in this season
      const userGroup = await db
        .select({
          groupId: groupMembers.groupId,
          groupSize: groups.currentSize,
        })
        .from(groupMembers)
        .leftJoin(groups, eq(groupMembers.groupId, groups.id))
        .where(and(
          eq(groupMembers.userId, userId),
          eq(groups.seasonId, seasonId),
          eq(groupMembers.status, 'ACTIVE')
        ))
        .limit(1)

      // Get user stats and goals for this season time period
      const season = await db
        .select()
        .from(seasons)
        .where(eq(seasons.id, seasonId))
        .limit(1)

      if (!season.length) {
        throw new Error('Season not found')
      }

      const userStats_data = await db
        .select()
        .from(userStats)
        .where(eq(userStats.userId, userId))
        .limit(1)

      const userGoals = await db
        .select({ id: goals.id, status: goals.status })
        .from(goals)
        .where(and(
          eq(goals.userId, userId),
          gte(goals.createdAt, season[0].startDate),
          lte(goals.createdAt, season[0].endDate)
        ))

      // Calculate ranks (simplified for now)
      const groupRank = 1 // Would calculate from group leaderboard
      const seasonRank = 1 // Would calculate from season-wide stats

      return {
        goalsSet: userGoals.length,
        goalsCompleted: userGoals.filter(g => g.status === 'COMPLETED').length,
        checkInsTotal: userStats_data[0]?.checkInsTotal || 0,
        streakCurrent: userStats_data[0]?.currentStreak || 0,
        streakBest: userStats_data[0]?.bestStreak || 0,
        groupRank,
        groupSize: userGroup[0]?.groupSize || 0,
        seasonRank,
        totalParticipants: 100, // Would calculate actual number
      }
    } catch (error) {
      console.error('Error getting user season progress:', error)
      throw new Error('Failed to get user season progress')
    }
  }
}

export const seasonManagementService = new SeasonManagementService()
export default SeasonManagementService