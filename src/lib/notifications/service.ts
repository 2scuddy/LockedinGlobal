import { db } from '@/lib/db'
import { notifications, users, userProfiles, goals, groups, groupMembers } from '@/lib/db/schema'
import { eq, and, desc, sql, inArray } from 'drizzle-orm'

export interface NotificationData {
  id: string
  userId: string
  title: string
  message: string
  type: NotificationType
  category: NotificationCategory
  data?: Record<string, any>
  read: boolean
  actionUrl?: string
  imageUrl?: string
  createdAt: Date
  expiresAt?: Date
}

export type NotificationType = 
  | 'check_in'
  | 'milestone_achieved'
  | 'goal_completed'
  | 'group_invitation'
  | 'group_message'
  | 'challenge_invitation'
  | 'challenge_update'
  | 'achievement_unlocked'
  | 'daily_reminder'
  | 'weekly_summary'
  | 'system_announcement'
  | 'friend_request'
  | 'comment'
  | 'reaction'

export type NotificationCategory = 
  | 'progress'
  | 'social'
  | 'achievement'
  | 'reminder'
  | 'system'

export interface NotificationPreferences {
  email: {
    enabled: boolean
    frequency: 'immediate' | 'daily' | 'weekly' | 'never'
    types: NotificationType[]
  }
  push: {
    enabled: boolean
    types: NotificationType[]
  }
  inApp: {
    enabled: boolean
    types: NotificationType[]
  }
}

class NotificationService {
  /**
   * Create a new notification
   */
  async createNotification(
    userId: string,
    title: string,
    message: string,
    type: NotificationType,
    options?: {
      actionUrl?: string
      imageUrl?: string
      data?: Record<string, any>
      expiresAt?: Date
      sendEmail?: boolean
      sendPush?: boolean
    }
  ): Promise<string> {
    try {
      const category = this.getNotificationCategory(type)
      
      const [notification] = await db
        .insert(notifications)
        .values({
          userId,
          title,
          message,
          type,
          category,
          actionUrl: options?.actionUrl,
          imageUrl: options?.imageUrl,
          data: options?.data ? JSON.stringify(options.data) : null,
          read: false,
          expiresAt: options?.expiresAt,
          createdAt: new Date(),
        })
        .returning()

      // Send real-time notification
      await this.sendRealTimeNotification(userId, {
        id: notification.id,
        title,
        message,
        type,
        category,
        actionUrl: options?.actionUrl,
        imageUrl: options?.imageUrl,
        data: options?.data,
        read: false,
        createdAt: notification.createdAt,
        expiresAt: options?.expiresAt,
        userId
      })

      // Send email notification if requested
      if (options?.sendEmail) {
        await this.sendEmailNotification(userId, title, message, type, options.actionUrl)
      }

      // Send push notification if requested
      if (options?.sendPush) {
        await this.sendPushNotification(userId, title, message, options.actionUrl)
      }

      return notification.id
    } catch (error) {
      console.error('Error creating notification:', error)
      throw new Error('Failed to create notification')
    }
  }

  /**
   * Get user notifications with pagination
   */
  async getUserNotifications(
    userId: string,
    options?: {
      limit?: number
      offset?: number
      unreadOnly?: boolean
      types?: NotificationType[]
      categories?: NotificationCategory[]
    }
  ): Promise<NotificationData[]> {
    try {
      const whereConditions = [eq(notifications.userId, userId)]
      
      if (options?.unreadOnly) {
        whereConditions.push(eq(notifications.read, false))
      }
      
      if (options?.types?.length) {
        whereConditions.push(inArray(notifications.type, options.types))
      }
      
      if (options?.categories?.length) {
        whereConditions.push(inArray(notifications.category, options.categories))
      }

      // Add expiration filter
      whereConditions.push(
        sql`(expires_at IS NULL OR expires_at > NOW())`
      )

      const results = await db
        .select()
        .from(notifications)
        .where(and(...whereConditions))
        .orderBy(desc(notifications.createdAt))
        .limit(options?.limit || 50)
        .offset(options?.offset || 0)

      return results.map(notification => ({
        id: notification.id,
        userId: notification.userId,
        title: notification.title,
        message: notification.message,
        type: notification.type as NotificationType,
        category: notification.category as NotificationCategory,
        data: notification.data ? JSON.parse(notification.data) : undefined,
        read: notification.read,
        actionUrl: notification.actionUrl,
        imageUrl: notification.imageUrl,
        createdAt: notification.createdAt,
        expiresAt: notification.expiresAt,
      }))
    } catch (error) {
      console.error('Error getting user notifications:', error)
      return []
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string, userId: string): Promise<boolean> {
    try {
      await db
        .update(notifications)
        .set({ read: true, updatedAt: new Date() })
        .where(and(
          eq(notifications.id, notificationId),
          eq(notifications.userId, userId)
        ))

      return true
    } catch (error) {
      console.error('Error marking notification as read:', error)
      return false
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<boolean> {
    try {
      await db
        .update(notifications)
        .set({ read: true, updatedAt: new Date() })
        .where(and(
          eq(notifications.userId, userId),
          eq(notifications.read, false)
        ))

      return true
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
      return false
    }
  }

  /**
   * Get unread notification count
   */
  async getUnreadCount(userId: string): Promise<number> {
    try {
      const result = await db
        .select({ count: sql<number>`cast(count(*) as integer)` })
        .from(notifications)
        .where(and(
          eq(notifications.userId, userId),
          eq(notifications.read, false),
          sql`(expires_at IS NULL OR expires_at > NOW())`
        ))

      return result[0]?.count || 0
    } catch (error) {
      console.error('Error getting unread count:', error)
      return 0
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    try {
      await db
        .delete(notifications)
        .where(and(
          eq(notifications.id, notificationId),
          eq(notifications.userId, userId)
        ))

      return true
    } catch (error) {
      console.error('Error deleting notification:', error)
      return false
    }
  }

  /**
   * Send notification to group members
   */
  async notifyGroupMembers(
    groupId: string,
    title: string,
    message: string,
    type: NotificationType,
    options?: {
      excludeUserId?: string
      actionUrl?: string
      imageUrl?: string
      data?: Record<string, any>
    }
  ): Promise<void> {
    try {
      const members = await db
        .select({ userId: groupMembers.userId })
        .from(groupMembers)
        .where(eq(groupMembers.groupId, groupId))

      const memberIds = members
        .map(m => m.userId)
        .filter(id => id !== options?.excludeUserId)

      await Promise.all(
        memberIds.map(userId =>
          this.createNotification(userId, title, message, type, {
            actionUrl: options?.actionUrl,
            imageUrl: options?.imageUrl,
            data: options?.data
          })
        )
      )
    } catch (error) {
      console.error('Error notifying group members:', error)
    }
  }

  /**
   * Clean up expired notifications
   */
  async cleanupExpiredNotifications(): Promise<number> {
    try {
      const result = await db
        .delete(notifications)
        .where(
          sql`expires_at IS NOT NULL AND expires_at < NOW()`
        )

      // Also clean up old read notifications (older than 30 days)
      await db
        .delete(notifications)
        .where(
          sql`read = true AND created_at < NOW() - INTERVAL '30 days'`
        )

      return 1 // Return count would require additional query
    } catch (error) {
      console.error('Error cleaning up notifications:', error)
      return 0
    }
  }

  /**
   * Send real-time notification via WebSocket/SSE
   */
  private async sendRealTimeNotification(
    userId: string,
    notification: NotificationData
  ): Promise<void> {
    try {
      // In a real implementation, this would use WebSockets or Server-Sent Events
      // For now, we'll simulate this with a simple approach
      
      // This could integrate with services like Pusher, Socket.IO, or native WebSockets
      console.log(`Real-time notification sent to user ${userId}:`, notification.title)
      
      // TODO: Implement actual real-time delivery mechanism
    } catch (error) {
      console.error('Error sending real-time notification:', error)
    }
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(
    userId: string,
    title: string,
    message: string,
    type: NotificationType,
    actionUrl?: string
  ): Promise<void> {
    try {
      // Get user email
      const user = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1)

      if (!user.length) return

      // In a real implementation, this would use an email service like:
      // - SendGrid
      // - AWS SES
      // - Resend
      // - Nodemailer with SMTP
      
      console.log(`Email notification sent to ${user[0].email}:`, title)
      
      // TODO: Implement actual email sending
    } catch (error) {
      console.error('Error sending email notification:', error)
    }
  }

  /**
   * Send push notification
   */
  private async sendPushNotification(
    userId: string,
    title: string,
    message: string,
    actionUrl?: string
  ): Promise<void> {
    try {
      // In a real implementation, this would use:
      // - Web Push API for browsers
      // - Firebase Cloud Messaging (FCM)
      // - Apple Push Notification Service (APNs)
      
      console.log(`Push notification sent to user ${userId}:`, title)
      
      // TODO: Implement actual push notification delivery
    } catch (error) {
      console.error('Error sending push notification:', error)
    }
  }

  /**
   * Get notification category from type
   */
  private getNotificationCategory(type: NotificationType): NotificationCategory {
    const categoryMap: Record<NotificationType, NotificationCategory> = {
      'check_in': 'social',
      'milestone_achieved': 'achievement',
      'goal_completed': 'achievement',
      'group_invitation': 'social',
      'group_message': 'social',
      'challenge_invitation': 'social',
      'challenge_update': 'social',
      'achievement_unlocked': 'achievement',
      'daily_reminder': 'reminder',
      'weekly_summary': 'reminder',
      'system_announcement': 'system',
      'friend_request': 'social',
      'comment': 'social',
      'reaction': 'social',
    }

    return categoryMap[type] || 'system'
  }
}

// Export singleton instance
export const notificationService = new NotificationService()

// Helper functions for common notification scenarios

/**
 * Notify when someone achieves a milestone
 */
export async function notifyMilestoneAchievement(
  userId: string,
  milestoneName: string,
  goalTitle: string,
  groupId?: string
): Promise<void> {
  try {
    await notificationService.createNotification(
      userId,
      '🎯 Milestone Achieved!',
      `Congratulations! You've completed the milestone "${milestoneName}" for your goal "${goalTitle}".`,
      'milestone_achieved',
      {
        actionUrl: `/goals`,
        data: { goalTitle, milestoneName },
        sendPush: true
      }
    )

    // Notify group members if in a group
    if (groupId) {
      const userName = await getUserDisplayName(userId)
      await notificationService.notifyGroupMembers(
        groupId,
        '🎉 Group Member Achievement',
        `${userName} just achieved the milestone "${milestoneName}" in their goal "${goalTitle}"!`,
        'milestone_achieved',
        {
          excludeUserId: userId,
          actionUrl: `/groups/${groupId}`,
          data: { userName, goalTitle, milestoneName }
        }
      )
    }
  } catch (error) {
    console.error('Error notifying milestone achievement:', error)
  }
}

/**
 * Notify about new check-ins
 */
export async function notifyCheckIn(
  userId: string,
  groupId: string,
  goalTitle: string,
  content: string
): Promise<void> {
  try {
    const userName = await getUserDisplayName(userId)
    
    await notificationService.notifyGroupMembers(
      groupId,
      '📝 New Check-in',
      `${userName} shared an update on their goal "${goalTitle}": ${content.substring(0, 100)}${content.length > 100 ? '...' : ''}`,
      'check_in',
      {
        excludeUserId: userId,
        actionUrl: `/groups/${groupId}`,
        data: { userName, goalTitle, content: content.substring(0, 200) }
      }
    )
  } catch (error) {
    console.error('Error notifying check-in:', error)
  }
}

/**
 * Send daily reminder
 */
export async function sendDailyReminder(userId: string): Promise<void> {
  try {
    await notificationService.createNotification(
      userId,
      '🌅 Daily Check-in Reminder',
      'Time for your daily check-in! Share your progress and keep the momentum going.',
      'daily_reminder',
      {
        actionUrl: '/dashboard',
        sendPush: true,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // Expire in 24 hours
      }
    )
  } catch (error) {
    console.error('Error sending daily reminder:', error)
  }
}

/**
 * Notify about challenge invitations
 */
export async function notifyChallengeInvitation(
  userId: string,
  challengeTitle: string,
  inviterName: string,
  groupId: string
): Promise<void> {
  try {
    await notificationService.createNotification(
      userId,
      '🏆 Challenge Invitation',
      `${inviterName} invited you to join the challenge "${challengeTitle}". Are you up for it?`,
      'challenge_invitation',
      {
        actionUrl: `/groups/${groupId}/challenges`,
        data: { challengeTitle, inviterName, groupId },
        sendPush: true
      }
    )
  } catch (error) {
    console.error('Error notifying challenge invitation:', error)
  }
}

/**
 * Notify about achievement unlocks
 */
export async function notifyAchievementUnlocked(
  userId: string,
  badgeName: string,
  badgeDescription: string,
  points: number
): Promise<void> {
  try {
    await notificationService.createNotification(
      userId,
      '🏅 Achievement Unlocked!',
      `You've earned the "${badgeName}" badge! ${badgeDescription} (+${points} points)`,
      'achievement_unlocked',
      {
        actionUrl: '/profile/achievements',
        data: { badgeName, badgeDescription, points },
        sendPush: true
      }
    )
  } catch (error) {
    console.error('Error notifying achievement unlock:', error)
  }
}

/**
 * Helper function to get user display name
 */
async function getUserDisplayName(userId: string): Promise<string> {
  try {
    const user = await db
      .select({ displayName: userProfiles.displayName })
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1)

    return user[0]?.displayName || 'Someone'
  } catch (error) {
    return 'Someone'
  }
}

export default NotificationService