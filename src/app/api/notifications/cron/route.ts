import { NextRequest, NextResponse } from 'next/server'
import { sendDailyReminder, notificationService } from '@/lib/notifications/service'
import { db } from '@/lib/db'
import { users, userProfiles, groupMembers, checkIns } from '@/lib/db/schema'
import { eq, and, gte, lte, sql } from 'drizzle-orm'

// This endpoint should be called by a cron service (like Vercel Cron or external scheduler)
// POST /api/notifications/cron - Handle scheduled notification tasks
export async function POST(request: NextRequest) {
  try {
    // Verify the request is from a valid cron service
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { task } = body

    switch (task) {
      case 'daily_reminders': {
        const result = await sendDailyReminders()
        return NextResponse.json({
          task: 'daily_reminders',
          result,
          message: 'Daily reminders sent'
        })
      }

      case 'weekly_summaries': {
        const result = await sendWeeklySummaries()
        return NextResponse.json({
          task: 'weekly_summaries',
          result,
          message: 'Weekly summaries sent'
        })
      }

      case 'cleanup_notifications': {
        const result = await notificationService.cleanupExpiredNotifications()
        return NextResponse.json({
          task: 'cleanup_notifications',
          result,
          message: 'Notification cleanup completed'
        })
      }

      case 'streak_reminders': {
        const result = await sendStreakReminders()
        return NextResponse.json({
          task: 'streak_reminders',
          result,
          message: 'Streak reminders sent'
        })
      }

      default:
        return NextResponse.json(
          { error: 'Invalid task' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('Cron job error:', error)
    return NextResponse.json(
      { error: 'Cron job failed' },
      { status: 500 }
    )
  }
}

/**
 * Send daily check-in reminders to all active users
 */
async function sendDailyReminders(): Promise<{
  sent: number
  failed: number
}> {
  let sent = 0
  let failed = 0

  try {
    // Get all users who have active goals and haven't checked in today
    const usersForReminders = await db
      .select({ 
        userId: users.id,
        displayName: users.displayName,
        // TODO: Add reminderTime when notification preferences are implemented
      })
      .from(users)
      .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
      // TODO: Add WHERE clause when notification preferences are implemented

    for (const user of usersForReminders) {
      try {
        // Check if user has already checked in today
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const tomorrow = new Date(today)
        tomorrow.setDate(tomorrow.getDate() + 1)
        
        const hasCheckedInToday = await db
          .select({ count: sql<number>`count(*)` })
          .from(checkIns)
          .where(
            and(
              eq(checkIns.userId, user.userId),
              gte(checkIns.createdAt, today),
              lte(checkIns.createdAt, tomorrow)
            )
          )

        if (!hasCheckedInToday.length) {
          await sendDailyReminder(user.userId)
          sent++
        }
      } catch (error) {
        console.error(`Failed to send reminder to user ${user.userId}:`, error)
        failed++
      }
    }
  } catch (error) {
    console.error('Error sending daily reminders:', error)
  }

  return { sent, failed }
}

/**
 * Send weekly summaries to users
 */
async function sendWeeklySummaries(): Promise<{
  sent: number
  failed: number
}> {
  let sent = 0
  let failed = 0

  try {
    // Get all users who want weekly summaries (send on Sundays)
    const today = new Date()
    if (today.getDay() !== 0) { // Only send on Sundays
      return { sent: 0, failed: 0 }
    }

    const usersForWeeklySummary = await db
      .select({ 
        userId: users.id,
        displayName: users.displayName
      })
      .from(users)
      .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
      // TODO: Add WHERE clause when notification preferences are implemented

    for (const user of usersForWeeklySummary) {
      try {
        await sendWeeklySummary(user.userId)
        sent++
      } catch (error) {
        console.error(`Failed to send weekly summary to user ${user.userId}:`, error)
        failed++
      }
    }
  } catch (error) {
    console.error('Error sending weekly summaries:', error)
  }

  return { sent, failed }
}

/**
 * Send streak reminders to users at risk of breaking streaks
 */
async function sendStreakReminders(): Promise<{
  sent: number
  failed: number
}> {
  let sent = 0
  let failed = 0

  try {
    // This would get users who have active streaks but haven't checked in today
    // Implementation depends on streak tracking in user stats
    
    // For now, return empty result
    return { sent: 0, failed: 0 }
  } catch (error) {
    console.error('Error sending streak reminders:', error)
    return { sent, failed }
  }
}

/**
 * Send weekly summary to a user
 */
async function sendWeeklySummary(userId: string): Promise<void> {
  try {
    // Calculate user's weekly stats
    const weekStart = new Date()
    weekStart.setDate(weekStart.getDate() - 7)
    weekStart.setHours(0, 0, 0, 0)

    const weekEnd = new Date()
    weekEnd.setHours(23, 59, 59, 999)

    // Get stats for the past week
    const [checkInsCount, tasksCompleted, goalsCompleted] = await Promise.all([
      db.raw(`
        SELECT COUNT(*) as count 
        FROM check_ins 
        WHERE user_id = '${userId}' 
        AND created_at >= '${weekStart.toISOString()}' 
        AND created_at <= '${weekEnd.toISOString()}'
      `),
      db.raw(`
        SELECT COUNT(*) as count 
        FROM tasks t
        INNER JOIN goals g ON t.goal_id = g.id
        WHERE g.user_id = '${userId}' 
        AND t.status = 'COMPLETED'
        AND t.completed_at >= '${weekStart.toISOString()}' 
        AND t.completed_at <= '${weekEnd.toISOString()}'
      `),
      db.raw(`
        SELECT COUNT(*) as count 
        FROM goals 
        WHERE user_id = '${userId}' 
        AND status = 'COMPLETED'
        AND completed_at >= '${weekStart.toISOString()}' 
        AND completed_at <= '${weekEnd.toISOString()}'
      `)
    ])

    const stats = {
      checkIns: checkInsCount[0]?.count || 0,
      tasksCompleted: tasksCompleted[0]?.count || 0,
      goalsCompleted: goalsCompleted[0]?.count || 0,
    }

    const message = `Week in Review:
📝 ${stats.checkIns} check-ins
✅ ${stats.tasksCompleted} tasks completed
🎯 ${stats.goalsCompleted} goals achieved

Keep up the great work! 🚀`

    await notificationService.createNotification(
      userId,
      '📊 Your Weekly Summary',
      message,
      'weekly_summary',
      {
        actionUrl: '/dashboard',
        data: stats,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Expire in 1 week
      }
    )

  } catch (error) {
    console.error('Error sending weekly summary:', error)
    throw error
  }
}