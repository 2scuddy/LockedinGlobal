import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { db } from '@/lib/db'
import { 
  tasks, 
  goals, 
  checkIns, 
  groupMembers, 
  groups, 
  userProfiles,
  users,
  userStats,
  userBadges,
  milestones
} from '@/lib/db/schema'
import { eq, and, desc, sql, gte, lte } from 'drizzle-orm'

interface DashboardSummary {
  user: {
    name: string
    level: number
    points: number
    streak: number
    avatar?: string
  }
  todaysTasks: Array<{
    id: string
    title: string
    goalTitle: string
    priority: string
    dueDate?: string
    completed: boolean
    goalId: string
  }>
  activeGoals: Array<{
    id: string
    title: string
    progress: number
    category: string
    nextMilestone?: string
    daysLeft: number
    totalTasks: number
    completedTasks: number
  }>
  groupUpdates: Array<{
    id: string
    groupName: string
    memberName: string
    action: string
    content: string
    timestamp: string
    type: 'check_in' | 'milestone' | 'goal_complete'
  }>
  recentAchievements: Array<{
    id: string
    type: 'milestone' | 'badge' | 'streak'
    title: string
    description: string
    earnedAt: string
    icon: string
  }>
  quickStats: {
    completedToday: number
    weeklyProgress: number
    groupsActive: number
    upcomingDeadlines: number
  }
}

// GET /api/dashboard - Get dashboard summary data
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const userId = session.user.id

    // Get user profile and stats
    const userProfile = await db
      .select({
        displayName: users.displayName,
        avatar: users.avatar,
        bio: userProfiles.bio,
        level: sql<number>`COALESCE(user_stats.level, 1)`,
        totalPoints: sql<number>`COALESCE(user_stats.total_points, 0)`,
        currentStreak: sql<number>`COALESCE(user_stats.current_streak, 0)`,
      })
      .from(users)
      .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
      .leftJoin(userStats, eq(users.id, userStats.userId))
      .where(eq(users.id, userId))
      .limit(1)

    if (!userProfile.length) {
      return NextResponse.json(
        { error: 'User profile not found' },
        { status: 404 }
      )
    }

    const user = userProfile[0]

    // Get today's date range
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Get this week's date range  
    const weekStart = new Date(today)
    weekStart.setDate(weekStart.getDate() - weekStart.getDay())
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekEnd.getDate() + 7)

    // Parallel data fetching
    const [
      todaysTasks,
      activeGoals,
      userGroups,
      recentCheckIns,
      recentBadges,
      weeklyStats
    ] = await Promise.all([
      // Today's tasks
      db
        .select({
          id: tasks.id,
          title: tasks.title,
          goalTitle: goals.title,
          priority: tasks.priority,
          dueDate: tasks.dueDate,
          status: tasks.status,
          goalId: goals.id,
        })
        .from(tasks)
        .innerJoin(goals, eq(tasks.goalId, goals.id))
        .where(and(
          eq(goals.userId, userId),
          eq(goals.status, 'ACTIVE'),
          gte(tasks.dueDate, today),
          lte(tasks.dueDate, tomorrow)
        ))
        .orderBy(tasks.priority, tasks.dueDate),

      // Active goals with progress
      db
        .select({
          id: goals.id,
          title: goals.title,
          category: goals.category,
          targetDate: goals.targetDate,
          status: goals.status,
          totalTasks: sql<number>`cast(count(tasks.id) as integer)`,
          completedTasks: sql<number>`cast(sum(case when tasks.status = 'COMPLETED' then 1 else 0 end) as integer)`,
        })
        .from(goals)
        .leftJoin(tasks, eq(goals.id, tasks.goalId))
        .where(and(
          eq(goals.userId, userId),
          eq(goals.status, 'ACTIVE')
        ))
        .groupBy(goals.id)
        .limit(5),

      // User's groups
      db
        .select({
          groupId: groupMembers.groupId,
          groupName: groups.name,
        })
        .from(groupMembers)
        .innerJoin(groups, eq(groupMembers.groupId, groups.id))
        .where(eq(groupMembers.userId, userId)),

      // Recent check-ins from groups
      db
        .select({
          id: checkIns.id,
          content: checkIns.content,
          createdAt: checkIns.createdAt,
          groupId: checkIns.groupId,
          userName: users.displayName,
          groupName: groups.name,
        })
        .from(checkIns)
        .innerJoin(users, eq(checkIns.userId, users.id))
        .leftJoin(groups, eq(checkIns.groupId, groups.id))
        .where(and(
          sql`${checkIns.groupId} IN (SELECT group_id FROM group_members WHERE user_id = ${userId})`,
          gte(checkIns.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)) // Last 24 hours
        ))
        .orderBy(desc(checkIns.createdAt))
        .limit(10),

      // Recent badges
      db
        .select({
          id: userBadges.id,
          badgeId: userBadges.badgeId,
          earnedAt: userBadges.unlockedAt,
        })
        .from(userBadges)
        .where(eq(userBadges.userId, userId))
        .orderBy(desc(userBadges.unlockedAt))
        .limit(5),

      // Weekly stats
      db
        .select({
          completedTasks: sql<number>`cast(count(case when tasks.status = 'COMPLETED' and tasks.completed_at >= ${weekStart} then 1 end) as integer)`,
          totalTasks: sql<number>`cast(count(tasks.id) as integer)`,
          checkIns: sql<number>`cast(count(case when check_ins.created_at >= ${weekStart} then 1 end) as integer)`,
        })
        .from(goals)
        .leftJoin(tasks, eq(goals.id, tasks.goalId))
        .leftJoin(checkIns, eq(goals.id, checkIns.goalId))
        .where(eq(goals.userId, userId))
    ])

    // Process active goals data
    const processedGoals = activeGoals.map(goal => {
      const progress = goal.totalTasks > 0 
        ? Math.round((goal.completedTasks / goal.totalTasks) * 100) 
        : 0

      const daysLeft = Math.max(0, Math.ceil(
        (new Date(goal.targetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      ))

      return {
        id: goal.id,
        title: goal.title,
        progress,
        category: goal.category,
        daysLeft,
        totalTasks: goal.totalTasks,
        completedTasks: goal.completedTasks,
        nextMilestone: undefined // TODO: Get next milestone
      }
    })

    // Process today's tasks
    const processedTasks = todaysTasks.map(task => ({
      id: task.id,
      title: task.title,
      goalTitle: task.goalTitle,
      priority: task.priority,
      dueDate: task.dueDate?.toISOString(),
      completed: task.status === 'COMPLETED',
      goalId: task.goalId,
    }))

    // Process group updates
    const groupUpdates = recentCheckIns.map(checkIn => ({
      id: checkIn.id,
      groupName: checkIn.groupName || 'Unknown Group',
      memberName: checkIn.userName || 'Unknown User',
      action: 'checked in',
      content: checkIn.content.substring(0, 100) + (checkIn.content.length > 100 ? '...' : ''),
      timestamp: formatTimeAgo(checkIn.createdAt),
      type: 'check_in' as const
    }))

    // Process recent achievements (mock badges for now)
    const recentAchievements = recentBadges.map(badge => ({
      id: badge.id,
      type: 'badge' as const,
      title: getBadgeName(badge.badgeId),
      description: getBadgeDescription(badge.badgeId),
      earnedAt: formatTimeAgo(badge.earnedAt),
      icon: getBadgeIcon(badge.badgeId)
    }))

    // Calculate quick stats
    const weeklyProgress = weeklyStats[0]?.totalTasks > 0 
      ? Math.round((weeklyStats[0].completedTasks / weeklyStats[0].totalTasks) * 100)
      : 0

    const quickStats = {
      completedToday: todaysTasks.filter(t => t.status === 'COMPLETED').length,
      weeklyProgress,
      groupsActive: userGroups.length,
      upcomingDeadlines: todaysTasks.length + 2 // TODO: Calculate actual upcoming deadlines
    }

    const dashboardData: DashboardSummary = {
      user: {
        name: user.displayName || session.user.name || 'User',
        level: user.level || 1,
        points: user.totalPoints || 0,
        streak: user.currentStreak || 0,
        avatar: user.avatar || session.user.image
      },
      todaysTasks: processedTasks,
      activeGoals: processedGoals,
      groupUpdates,
      recentAchievements,
      quickStats
    }

    return NextResponse.json({
      dashboard: dashboardData,
      message: 'Dashboard data retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting dashboard data:', error)
    return NextResponse.json(
      { error: 'Failed to get dashboard data' },
      { status: 500 }
    )
  }
}

// Helper functions
function formatTimeAgo(date: Date): string {
  const now = new Date()
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

  if (diffInSeconds < 60) return 'Just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`
  return date.toLocaleDateString()
}

function getBadgeName(badgeId: string): string {
  const badgeNames: Record<string, string> = {
    'streak_3': 'Getting Started',
    'streak_7': 'Week Warrior', 
    'streak_30': 'Month Master',
    'first_goal': 'Goal Setter',
    'goals_5': 'Achiever',
    'helper': 'Helper'
  }
  return badgeNames[badgeId] || 'Achievement'
}

function getBadgeDescription(badgeId: string): string {
  const descriptions: Record<string, string> = {
    'streak_3': '3-day check-in streak',
    'streak_7': '7-day check-in streak',
    'streak_30': '30-day check-in streak',
    'first_goal': 'Completed first goal',
    'goals_5': 'Completed 5 goals',
    'helper': 'Helped 10 community members'
  }
  return descriptions[badgeId] || 'Special achievement unlocked'
}

function getBadgeIcon(badgeId: string): string {
  const icons: Record<string, string> = {
    'streak_3': '🔥',
    'streak_7': '⚡',
    'streak_30': '💪',
    'first_goal': '🎯',
    'goals_5': '⭐',
    'helper': '🤝'
  }
  return icons[badgeId] || '🏆'
}