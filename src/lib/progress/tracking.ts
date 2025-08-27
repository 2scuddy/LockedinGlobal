import { db } from '@/lib/db'
import { checkIns, goals, tasks, milestones, groupMembers, userProfiles } from '@/lib/db/schema'
import { eq, and, gte, lte, desc, sql } from 'drizzle-orm'
import { notifyGroupCheckIn, notifyGroupMilestone } from '@/lib/discord/service'
import { notifyMilestoneAchievement, notifyCheckIn } from '@/lib/notifications/service'

export interface ProgressData {
  goalId: string
  currentProgress: number
  targetProgress: number
  progressPercentage: number
  streak: StreakData
  milestones: MilestoneProgress[]
  tasks: TaskProgress[]
  heatMapData: HeatMapData[]
  weeklyProgress: WeeklyProgressData[]
}

export interface StreakData {
  current: number
  longest: number
  lastCheckIn: Date | null
  streakBroken: boolean
  streakDates: Date[]
}

export interface MilestoneProgress {
  id: string
  title: string
  description?: string
  targetDate: Date
  completedDate?: Date
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE'
  progress: number
}

export interface TaskProgress {
  id: string
  title: string
  description?: string
  dueDate?: Date
  completedDate?: Date
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
}

export interface HeatMapData {
  date: string // YYYY-MM-DD format
  count: number
  level: 0 | 1 | 2 | 3 | 4 // GitHub-style intensity levels
}

export interface WeeklyProgressData {
  weekStart: string
  checkInsCount: number
  tasksCompleted: number
  milestonesCompleted: number
  progressPoints: number
}

/**
 * Get comprehensive progress data for a goal
 */
export async function getGoalProgress(goalId: string, userId: string): Promise<ProgressData | null> {
  try {
    // Verify goal ownership
    const goal = await db
      .select()
      .from(goals)
      .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
      .limit(1)

    if (!goal.length) return null

    const [goalData] = goal

    // Get all check-ins for this goal
    const goalCheckIns = await db
      .select()
      .from(checkIns)
      .where(eq(checkIns.goalId, goalId))
      .orderBy(desc(checkIns.createdAt))

    // Get tasks and milestones
    const [goalTasks, goalMilestones] = await Promise.all([
      db.select().from(tasks).where(eq(tasks.goalId, goalId)),
      db.select().from(milestones).where(eq(milestones.goalId, goalId))
    ])

    // Calculate progress metrics
    const streak = calculateStreak(goalCheckIns)
    const heatMapData = generateHeatMapData(goalCheckIns)
    const weeklyProgress = generateWeeklyProgress(goalCheckIns, goalTasks, goalMilestones)
    
    // Process milestones
    const milestoneProgress: MilestoneProgress[] = goalMilestones.map(milestone => ({
      id: milestone.id,
      title: milestone.title,
      description: milestone.description || undefined,
      targetDate: milestone.targetDate,
      completedDate: milestone.completedAt || undefined,
      status: getMilestoneStatus(milestone),
      progress: milestone.status === 'COMPLETED' ? 100 : 0 // Could be more sophisticated
    }))

    // Process tasks
    const taskProgress: TaskProgress[] = goalTasks.map(task => ({
      id: task.id,
      title: task.title,
      description: task.description || undefined,
      dueDate: task.dueDate || undefined,
      completedDate: task.completedAt || undefined,
      status: getTaskStatus(task),
      priority: task.priority
    }))

    // Calculate overall progress
    const completedTasks = taskProgress.filter(t => t.status === 'COMPLETED').length
    const totalTasks = taskProgress.length
    const completedMilestones = milestoneProgress.filter(m => m.status === 'COMPLETED').length
    const totalMilestones = milestoneProgress.length

    let progressPercentage = 0
    if (totalTasks > 0 && totalMilestones > 0) {
      // Weighted progress: 70% tasks, 30% milestones
      progressPercentage = (completedTasks / totalTasks) * 0.7 + (completedMilestones / totalMilestones) * 0.3
    } else if (totalTasks > 0) {
      progressPercentage = completedTasks / totalTasks
    } else if (totalMilestones > 0) {
      progressPercentage = completedMilestones / totalMilestones
    }

    return {
      goalId,
      currentProgress: Math.round(progressPercentage * 100),
      targetProgress: 100,
      progressPercentage: Math.round(progressPercentage * 100),
      streak,
      milestones: milestoneProgress,
      tasks: taskProgress,
      heatMapData,
      weeklyProgress
    }

  } catch (error) {
    console.error('Error getting goal progress:', error)
    return null
  }
}

/**
 * Calculate streak data from check-ins
 */
export function calculateStreak(checkIns: any[]): StreakData {
  if (checkIns.length === 0) {
    return {
      current: 0,
      longest: 0,
      lastCheckIn: null,
      streakBroken: false,
      streakDates: []
    }
  }

  // Sort check-ins by date (most recent first)
  const sortedCheckIns = checkIns
    .map(checkIn => new Date(checkIn.createdAt))
    .sort((a, b) => b.getTime() - a.getTime())

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  const lastCheckIn = sortedCheckIns[0]
  lastCheckIn.setHours(0, 0, 0, 0)

  // Check if streak is broken (no check-in today or yesterday)
  const streakBroken = lastCheckIn.getTime() < yesterday.getTime()

  // Calculate current streak
  let currentStreak = 0
  let streakDates: Date[] = []
  
  if (!streakBroken) {
    // Group check-ins by date and count consecutive days
    const checkInDates = new Set(
      sortedCheckIns.map(date => date.toDateString())
    )

    let currentDate = new Date(today)
    
    // If no check-in today, start from yesterday
    if (!checkInDates.has(today.toDateString())) {
      currentDate = new Date(yesterday)
    }

    while (checkInDates.has(currentDate.toDateString())) {
      currentStreak++
      streakDates.push(new Date(currentDate))
      currentDate.setDate(currentDate.getDate() - 1)
    }
  }

  // Calculate longest streak
  let longestStreak = 0
  let tempStreak = 0
  let previousDate: Date | null = null

  for (const checkInDate of sortedCheckIns.reverse()) {
    if (previousDate === null) {
      tempStreak = 1
    } else {
      const dayDiff = Math.abs(checkInDate.getTime() - previousDate.getTime()) / (1000 * 60 * 60 * 24)
      if (dayDiff <= 1) {
        tempStreak++
      } else {
        longestStreak = Math.max(longestStreak, tempStreak)
        tempStreak = 1
      }
    }
    previousDate = checkInDate
  }
  longestStreak = Math.max(longestStreak, tempStreak)

  return {
    current: currentStreak,
    longest: longestStreak,
    lastCheckIn: sortedCheckIns[0] || null,
    streakBroken,
    streakDates: streakDates.reverse()
  }
}

/**
 * Generate GitHub-style heat map data
 */
export function generateHeatMapData(checkIns: any[], startDate?: Date, endDate?: Date): HeatMapData[] {
  const end = endDate || new Date()
  const start = startDate || new Date(end.getTime() - (365 * 24 * 60 * 60 * 1000)) // 1 year back

  // Count check-ins per day
  const checkInCounts = new Map<string, number>()
  
  checkIns.forEach(checkIn => {
    const date = new Date(checkIn.createdAt).toISOString().split('T')[0]
    checkInCounts.set(date, (checkInCounts.get(date) || 0) + 1)
  })

  // Generate data for each day in the range
  const heatMapData: HeatMapData[] = []
  const currentDate = new Date(start)

  while (currentDate <= end) {
    const dateString = currentDate.toISOString().split('T')[0]
    const count = checkInCounts.get(dateString) || 0
    
    // Convert count to GitHub-style level (0-4)
    let level: 0 | 1 | 2 | 3 | 4 = 0
    if (count > 0) {
      if (count >= 4) level = 4
      else if (count >= 3) level = 3
      else if (count >= 2) level = 2
      else level = 1
    }

    heatMapData.push({
      date: dateString,
      count,
      level
    })

    currentDate.setDate(currentDate.getDate() + 1)
  }

  return heatMapData
}

/**
 * Generate weekly progress summary
 */
export function generateWeeklyProgress(
  checkIns: any[], 
  tasks: any[], 
  milestones: any[]
): WeeklyProgressData[] {
  const weeks = new Map<string, WeeklyProgressData>()
  const now = new Date()
  
  // Generate last 12 weeks
  for (let i = 11; i >= 0; i--) {
    const weekStart = new Date(now.getTime() - (i * 7 * 24 * 60 * 60 * 1000))
    weekStart.setDate(weekStart.getDate() - weekStart.getDay()) // Start of week (Sunday)
    weekStart.setHours(0, 0, 0, 0)
    
    const weekKey = weekStart.toISOString().split('T')[0]
    weeks.set(weekKey, {
      weekStart: weekKey,
      checkInsCount: 0,
      tasksCompleted: 0,
      milestonesCompleted: 0,
      progressPoints: 0
    })
  }

  // Count check-ins per week
  checkIns.forEach(checkIn => {
    const checkInDate = new Date(checkIn.createdAt)
    const weekStart = new Date(checkInDate)
    weekStart.setDate(weekStart.getDate() - weekStart.getDay())
    weekStart.setHours(0, 0, 0, 0)
    
    const weekKey = weekStart.toISOString().split('T')[0]
    const weekData = weeks.get(weekKey)
    if (weekData) {
      weekData.checkInsCount++
      weekData.progressPoints += 10 // 10 points per check-in
    }
  })

  // Count completed tasks per week
  tasks.filter(task => task.completedAt).forEach(task => {
    const completedDate = new Date(task.completedAt)
    const weekStart = new Date(completedDate)
    weekStart.setDate(weekStart.getDate() - weekStart.getDay())
    weekStart.setHours(0, 0, 0, 0)
    
    const weekKey = weekStart.toISOString().split('T')[0]
    const weekData = weeks.get(weekKey)
    if (weekData) {
      weekData.tasksCompleted++
      // Points based on priority
      const pointsMap: Record<string, number> = {
        'LOW': 5,
        'MEDIUM': 10,
        'HIGH': 15,
        'CRITICAL': 20
      }
      const points = pointsMap[task.priority] || 10
      weekData.progressPoints += points
    }
  })

  // Count completed milestones per week
  milestones.filter(milestone => milestone.completedAt).forEach(milestone => {
    const completedDate = new Date(milestone.completedAt)
    const weekStart = new Date(completedDate)
    weekStart.setDate(weekStart.getDate() - weekStart.getDay())
    weekStart.setHours(0, 0, 0, 0)
    
    const weekKey = weekStart.toISOString().split('T')[0]
    const weekData = weeks.get(weekKey)
    if (weekData) {
      weekData.milestonesCompleted++
      weekData.progressPoints += 50 // 50 points per milestone
    }
  })

  return Array.from(weeks.values())
}

/**
 * Get milestone status
 */
function getMilestoneStatus(milestone: any): 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' {
  if (milestone.status === 'COMPLETED') return 'COMPLETED'
  if (milestone.status === 'IN_PROGRESS') return 'IN_PROGRESS'
  
  const now = new Date()
  const targetDate = new Date(milestone.targetDate)
  
  if (now > targetDate) return 'OVERDUE'
  return 'PENDING'
}

/**
 * Get task status
 */
function getTaskStatus(task: any): 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' {
  if (task.status === 'COMPLETED') return 'COMPLETED'
  if (task.status === 'IN_PROGRESS') return 'IN_PROGRESS'
  
  if (task.dueDate) {
    const now = new Date()
    const dueDate = new Date(task.dueDate)
    
    if (now > dueDate) return 'OVERDUE'
  }
  
  return 'PENDING'
}

/**
 * Record a check-in for progress tracking
 */
export async function recordCheckIn(
  userId: string,
  goalId: string,
  content: string,
  mood?: number,
  progressNotes?: string,
  groupId?: string
): Promise<string> {
  try {
    const [checkIn] = await db
      .insert(checkIns)
      .values({
        userId,
        goalId,
        groupId: groupId || undefined,
        content,
        mood: mood || undefined,
        type: 'DAILY',
        visibility: 'GROUP',
        createdAt: new Date(),
      })
      .returning()

    // Send Discord notification if group is specified
    if (groupId) {
      try {
        // Get user and goal info for the notification
        const [userInfo, goalInfo] = await Promise.all([
          // TODO: Fix displayName access - field may not exist
          // db
          //   .select({ displayName: userProfiles.displayName })
          //   .from(userProfiles)
          //   .where(eq(userProfiles.userId, userId))
          //   .limit(1),
          Promise.resolve([{ displayName: 'User' }]), // Temporary fallback
          db
            .select({ title: goals.title })
            .from(goals)
            .where(eq(goals.id, goalId))
            .limit(1)
        ])

        if (userInfo.length && goalInfo.length) {
          // Send Discord notification (non-blocking)
          notifyGroupCheckIn(
            groupId,
            userInfo[0].displayName || 'User',
            goalInfo[0].title,
            content,
            mood?.toString()
          ).catch(error => {
            console.error('Discord notification failed:', error)
          })

          // Send in-app notifications to group members (non-blocking)
          notifyCheckIn(
            userId,
            groupId,
            goalInfo[0].title,
            content
          ).catch(error => {
            console.error('In-app notification failed:', error)
          })
        }
      } catch (discordError) {
        console.error('Error sending Discord notification:', discordError)
        // Don't fail the check-in if Discord notification fails
      }
    }

    return checkIn.id
  } catch (error) {
    console.error('Error recording check-in:', error)
    throw new Error('Failed to record check-in')
  }
}

/**
 * Update task progress
 */
export async function updateTaskProgress(
  taskId: string,
  userId: string,
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED',
  progressNotes?: string
): Promise<boolean> {
  try {
    // Verify task belongs to user's goal
    const task = await db
      .select({ goalId: tasks.goalId })
      .from(tasks)
      .innerJoin(goals, eq(tasks.goalId, goals.id))
      .where(and(eq(tasks.id, taskId), eq(goals.userId, userId)))
      .limit(1)

    if (!task.length) return false

    const updateData: any = {
      status,
      progressNotes,
      updatedAt: new Date(),
    }

    if (status === 'COMPLETED') {
      updateData.completedAt = new Date()
    }

    await db
      .update(tasks)
      .set(updateData)
      .where(eq(tasks.id, taskId))

    return true
  } catch (error) {
    console.error('Error updating task progress:', error)
    return false
  }
}

/**
 * Update milestone progress
 */
export async function updateMilestoneProgress(
  milestoneId: string,
  userId: string,
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED',
  progressNotes?: string
): Promise<boolean> {
  try {
    // Verify milestone belongs to user's goal and get milestone details
    const milestoneDetails = await db
      .select({ 
        goalId: milestones.goalId,
        title: milestones.title,
        goalTitle: goals.title
      })
      .from(milestones)
      .innerJoin(goals, eq(milestones.goalId, goals.id))
      .where(and(eq(milestones.id, milestoneId), eq(goals.userId, userId)))
      .limit(1)

    if (!milestoneDetails.length) return false

    const updateData: any = {
      status,
      progressNotes,
      updatedAt: new Date(),
    }

    if (status === 'COMPLETED') {
      updateData.completedAt = new Date()
    }

    await db
      .update(milestones)
      .set(updateData)
      .where(eq(milestones.id, milestoneId))

    // Send Discord notification if milestone is completed
    if (status === 'COMPLETED') {
      try {
        // Get user's groups that contain this goal
        const userGroups = await db
          .select({ groupId: groupMembers.groupId })
          .from(groupMembers)
          .where(eq(groupMembers.userId, userId))

        // Get user display name
        // TODO: Fix displayName access - field may not exist  
        // const userInfo = await db
        //   .select({ displayName: userProfiles.displayName })
        //   .from(userProfiles)
        //   .where(eq(userProfiles.userId, userId))
        //   .limit(1)
        const userInfo = [{ displayName: 'User' }] // Temporary fallback

        if (userGroups.length && userInfo.length) {
          const userName = userInfo[0].displayName || 'User'
          const { title: milestoneName, goalTitle } = milestoneDetails[0]

          // Send notifications to all user's groups (non-blocking)
          userGroups.forEach(group => {
            // Discord notifications
            notifyGroupMilestone(
              group.groupId,
              userName,
              goalTitle,
              milestoneName
            ).catch(error => {
              console.error('Discord milestone notification failed:', error)
            })

            // In-app notifications
            notifyMilestoneAchievement(
              userId,
              milestoneName,
              goalTitle,
              group.groupId
            ).catch(error => {
              console.error('In-app milestone notification failed:', error)
            })
          })
        }
      } catch (discordError) {
        console.error('Error sending Discord milestone notification:', discordError)
        // Don't fail the milestone update if Discord notification fails
      }
    }

    return true
  } catch (error) {
    console.error('Error updating milestone progress:', error)
    return false
  }
}