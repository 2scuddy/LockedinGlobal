import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { 
  discordService,
  setupGroupDiscordChannel,
  notifyGroupCheckIn,
  notifyGroupMilestone
} from '@/lib/discord/service'
import { db } from '@/lib/db'
import { groups, groupMembers } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { z } from 'zod'

const SetupChannelSchema = z.object({
  groupId: z.string().min(1, 'Group ID is required'),
})

const SendNotificationSchema = z.object({
  type: z.enum(['check_in', 'milestone', 'challenge', 'reminder']),
  groupId: z.string().min(1, 'Group ID is required'),
  data: z.record(z.string(), z.any()),
})

const CreateInviteSchema = z.object({
  groupId: z.string().min(1, 'Group ID is required'),
  maxUses: z.number().optional().default(1),
})

// GET /api/discord - Get Discord configuration and status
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
    const groupId = searchParams.get('groupId')

    if (groupId) {
      // Check if user is a member of the group
      const membership = await db
        .select()
        .from(groupMembers)
        .where(and(
          eq(groupMembers.groupId, groupId),
          eq(groupMembers.userId, session.user.id)
        ))
        .limit(1)

      if (!membership.length) {
        return NextResponse.json(
          { error: 'Access denied' },
          { status: 403 }
        )
      }

      // Get group Discord configuration
      const group = await db
        .select({
          id: groups.id,
          name: groups.name,
          discordChannelId: groups.discordChannelId,
        })
        .from(groups)
        .where(eq(groups.id, groupId))
        .limit(1)

      if (!group.length) {
        return NextResponse.json(
          { error: 'Group not found' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        group: group[0],
        discordEnabled: !!group[0].discordChannelId,
        message: 'Group Discord status retrieved successfully'
      })
    }

    // Return general Discord configuration status
    return NextResponse.json({
      discordEnabled: !!(process.env.DISCORD_BOT_TOKEN && process.env.DISCORD_CLIENT_ID),
      features: {
        groupChannels: !!process.env.DISCORD_GUILD_ID,
        notifications: !!process.env.DISCORD_BOT_TOKEN,
        invites: !!process.env.DISCORD_BOT_TOKEN,
      },
      message: 'Discord configuration retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting Discord configuration:', error)
    return NextResponse.json(
      { error: 'Failed to get Discord configuration' },
      { status: 500 }
    )
  }
}

// POST /api/discord - Handle Discord actions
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
      case 'setup_channel': {
        const validatedData = SetupChannelSchema.parse(body)

        // Verify user is admin of the group
        const membership = await db
          .select()
          .from(groupMembers)
          .where(and(
            eq(groupMembers.groupId, validatedData.groupId),
            eq(groupMembers.userId, session.user.id),
            eq(groupMembers.role, 'ADMIN')
          ))
          .limit(1)

        if (!membership.length) {
          return NextResponse.json(
            { error: 'Admin access required' },
            { status: 403 }
          )
        }

        // Get group name
        const group = await db
          .select({ name: groups.name })
          .from(groups)
          .where(eq(groups.id, validatedData.groupId))
          .limit(1)

        if (!group.length) {
          return NextResponse.json(
            { error: 'Group not found' },
            { status: 404 }
          )
        }

        const success = await setupGroupDiscordChannel(
          validatedData.groupId,
          group[0].name
        )

        if (!success) {
          return NextResponse.json(
            { error: 'Failed to setup Discord channel' },
            { status: 500 }
          )
        }

        return NextResponse.json({
          message: 'Discord channel setup successfully'
        })
      }

      case 'send_notification': {
        const validatedData = SendNotificationSchema.parse(body)

        // Verify user is a member of the group
        const membership = await db
          .select()
          .from(groupMembers)
          .where(and(
            eq(groupMembers.groupId, validatedData.groupId),
            eq(groupMembers.userId, session.user.id)
          ))
          .limit(1)

        if (!membership.length) {
          return NextResponse.json(
            { error: 'Access denied' },
            { status: 403 }
          )
        }

        let success = false

        switch (validatedData.type) {
          case 'check_in':
            success = await notifyGroupCheckIn(
              validatedData.groupId,
              validatedData.data.userName,
              validatedData.data.goalTitle,
              validatedData.data.content,
              validatedData.data.mood
            )
            break

          case 'milestone':
            success = await notifyGroupMilestone(
              validatedData.groupId,
              validatedData.data.userName,
              validatedData.data.goalTitle,
              validatedData.data.milestoneName
            )
            break

          default:
            return NextResponse.json(
              { error: 'Unsupported notification type' },
              { status: 400 }
            )
        }

        if (!success) {
          return NextResponse.json(
            { error: 'Failed to send notification' },
            { status: 500 }
          )
        }

        return NextResponse.json({
          message: 'Notification sent successfully'
        })
      }

      case 'create_invite': {
        const validatedData = CreateInviteSchema.parse(body)

        // Verify user is a member of the group
        const membership = await db
          .select()
          .from(groupMembers)
          .where(and(
            eq(groupMembers.groupId, validatedData.groupId),
            eq(groupMembers.userId, session.user.id)
          ))
          .limit(1)

        if (!membership.length) {
          return NextResponse.json(
            { error: 'Access denied' },
            { status: 403 }
          )
        }

        // Get group's Discord channel
        const group = await db
          .select({ discordChannelId: groups.discordChannelId })
          .from(groups)
          .where(eq(groups.id, validatedData.groupId))
          .limit(1)

        if (!group.length || !group[0].discordChannelId) {
          return NextResponse.json(
            { error: 'Group Discord channel not found' },
            { status: 404 }
          )
        }

        const inviteLink = await discordService.createInviteLink(
          group[0].discordChannelId,
          validatedData.maxUses
        )

        if (!inviteLink) {
          return NextResponse.json(
            { error: 'Failed to create invite link' },
            { status: 500 }
          )
        }

        return NextResponse.json({
          inviteLink,
          message: 'Invite link created successfully'
        })
      }

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('Error handling Discord action:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to process Discord action' },
      { status: 500 }
    )
  }
}

// PUT /api/discord - Update Discord settings
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { groupId, settings } = body

    if (!groupId) {
      return NextResponse.json(
        { error: 'Group ID is required' },
        { status: 400 }
      )
    }

    // Verify user is admin of the group
    const membership = await db
      .select()
      .from(groupMembers)
      .where(and(
        eq(groupMembers.groupId, groupId),
        eq(groupMembers.userId, session.user.id),
        eq(groupMembers.role, 'ADMIN')
      ))
      .limit(1)

    if (!membership.length) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    // Update group Discord settings
    await db
      .update(groups)
      .set({
        discordSettings: JSON.stringify(settings),
        updatedAt: new Date(),
      })
      .where(eq(groups.id, groupId))

    return NextResponse.json({
      message: 'Discord settings updated successfully'
    })

  } catch (error) {
    console.error('Error updating Discord settings:', error)
    return NextResponse.json(
      { error: 'Failed to update Discord settings' },
      { status: 500 }
    )
  }
}

// DELETE /api/discord - Disconnect Discord from group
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
    const groupId = searchParams.get('groupId')

    if (!groupId) {
      return NextResponse.json(
        { error: 'Group ID is required' },
        { status: 400 }
      )
    }

    // Verify user is admin of the group
    const membership = await db
      .select()
      .from(groupMembers)
      .where(and(
        eq(groupMembers.groupId, groupId),
        eq(groupMembers.userId, session.user.id),
        eq(groupMembers.role, 'ADMIN')
      ))
      .limit(1)

    if (!membership.length) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    // Remove Discord channel ID from group
    await db
      .update(groups)
      .set({
        discordChannelId: null,
        discordSettings: null,
        updatedAt: new Date(),
      })
      .where(eq(groups.id, groupId))

    return NextResponse.json({
      message: 'Discord disconnected successfully'
    })

  } catch (error) {
    console.error('Error disconnecting Discord:', error)
    return NextResponse.json(
      { error: 'Failed to disconnect Discord' },
      { status: 500 }
    )
  }
}