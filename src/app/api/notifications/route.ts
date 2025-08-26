import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { 
  notificationService, 
  NotificationType, 
  NotificationCategory 
} from '@/lib/notifications/service'
import { z } from 'zod'

const CreateNotificationSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  message: z.string().min(1, 'Message is required'),
  type: z.enum([
    'check_in', 'milestone_achieved', 'goal_completed', 'group_invitation',
    'group_message', 'challenge_invitation', 'challenge_update', 
    'achievement_unlocked', 'daily_reminder', 'weekly_summary',
    'system_announcement', 'friend_request', 'comment', 'reaction'
  ]),
  actionUrl: z.string().optional(),
  imageUrl: z.string().optional(),
  data: z.record(z.string(), z.any()).optional(),
  expiresAt: z.string().optional(),
  sendEmail: z.boolean().optional(),
  sendPush: z.boolean().optional(),
})

const MarkAsReadSchema = z.object({
  notificationId: z.string().min(1, 'Notification ID is required'),
})

const BulkActionSchema = z.object({
  action: z.enum(['mark_read', 'delete']),
  notificationIds: z.array(z.string()).optional(),
  all: z.boolean().optional(),
})

// GET /api/notifications - Get user notifications
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')
    const unreadOnly = searchParams.get('unreadOnly') === 'true'
    const types = searchParams.get('types')?.split(',') as NotificationType[] || undefined
    const categories = searchParams.get('categories')?.split(',') as NotificationCategory[] || undefined

    const notifications = await notificationService.getUserNotifications(
      session.user.id,
      {
        limit: Math.min(limit, 100), // Max 100 notifications per request
        offset,
        unreadOnly,
        types,
        categories
      }
    )

    const unreadCount = await notificationService.getUnreadCount(session.user.id)

    return NextResponse.json({
      notifications,
      unreadCount,
      hasMore: notifications.length === limit,
      message: 'Notifications retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting notifications:', error)
    return NextResponse.json(
      { error: 'Failed to get notifications' },
      { status: 500 }
    )
  }
}

// POST /api/notifications - Create a new notification or perform actions
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const action = body.action

    switch (action) {
      case 'create': {
        // Only allow admins to create system notifications
        // For now, we'll allow any authenticated user (in production, add admin check)
        const validatedData = CreateNotificationSchema.parse(body)

        const notificationId = await notificationService.createNotification(
          body.targetUserId || session.user.id, // Allow targeting other users for admins
          validatedData.title,
          validatedData.message,
          validatedData.type,
          {
            actionUrl: validatedData.actionUrl,
            imageUrl: validatedData.imageUrl,
            data: validatedData.data,
            expiresAt: validatedData.expiresAt ? new Date(validatedData.expiresAt) : undefined,
            sendEmail: validatedData.sendEmail,
            sendPush: validatedData.sendPush,
          }
        )

        return NextResponse.json({
          notificationId,
          message: 'Notification created successfully'
        })
      }

      case 'mark_read': {
        const validatedData = MarkAsReadSchema.parse(body)

        const success = await notificationService.markAsRead(
          validatedData.notificationId,
          session.user.id
        )

        if (!success) {
          return NextResponse.json(
            { error: 'Notification not found or access denied' },
            { status: 404 }
          )
        }

        return NextResponse.json({
          message: 'Notification marked as read'
        })
      }

      case 'mark_all_read': {
        const success = await notificationService.markAllAsRead(session.user.id)

        return NextResponse.json({
          success,
          message: 'All notifications marked as read'
        })
      }

      case 'bulk_action': {
        const validatedData = BulkActionSchema.parse(body)

        if (validatedData.action === 'mark_read') {
          if (validatedData.all) {
            await notificationService.markAllAsRead(session.user.id)
          } else if (validatedData.notificationIds?.length) {
            await Promise.all(
              validatedData.notificationIds.map(id =>
                notificationService.markAsRead(id, session.user.id)
              )
            )
          }

          return NextResponse.json({
            message: 'Notifications marked as read'
          })
        } else if (validatedData.action === 'delete') {
          if (validatedData.notificationIds?.length) {
            await Promise.all(
              validatedData.notificationIds.map(id =>
                notificationService.deleteNotification(id, session.user.id)
              )
            )
          }

          return NextResponse.json({
            message: 'Notifications deleted'
          })
        }

        return NextResponse.json(
          { error: 'Invalid bulk action' },
          { status: 400 }
        )
      }

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('Error handling notification action:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to process notification action' },
      { status: 500 }
    )
  }
}

// DELETE /api/notifications - Delete a notification
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const notificationId = searchParams.get('notificationId')

    if (!notificationId) {
      return NextResponse.json(
        { error: 'Notification ID is required' },
        { status: 400 }
      )
    }

    const success = await notificationService.deleteNotification(
      notificationId,
      session.user.id
    )

    if (!success) {
      return NextResponse.json(
        { error: 'Notification not found or access denied' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      message: 'Notification deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting notification:', error)
    return NextResponse.json(
      { error: 'Failed to delete notification' },
      { status: 500 }
    )
  }
}