import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { 
  processGamificationAction,
  getUserStatsDetailed,
  awardPoints,
  checkBadgeEligibility
} from '@/lib/gamification/engine'
import { z } from 'zod'

const ProcessActionSchema = z.object({
  action: z.enum(['check_in', 'task_complete', 'milestone_complete', 'goal_complete', 'group_participation', 'helping_others', 'challenge_win']),
  metadata: z.record(z.string(), z.any()).optional(),
})

const AwardPointsSchema = z.object({
  userId: z.string(),
  points: z.number().positive(),
  action: z.string(),
  referenceId: z.string().optional(),
})

// GET /api/gamification - Get user stats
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
    const userId = searchParams.get('userId') || session.user.id

    // Only allow users to view their own stats unless admin
    if (userId !== session.user.id) {
      // TODO: Add admin check
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    const stats = await getUserStatsDetailed(userId)

    if (!stats) {
      return NextResponse.json(
        { error: 'User stats not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      stats,
      message: 'User stats retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting user stats:', error)
    return NextResponse.json(
      { error: 'Failed to get user stats' },
      { status: 500 }
    )
  }
}

// POST /api/gamification - Process gamification action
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
    const { action, metadata } = ProcessActionSchema.parse(body)

    const result = await processGamificationAction(
      session.user.id,
      action,
      metadata
    )

    return NextResponse.json({
      result,
      message: 'Gamification action processed successfully'
    })

  } catch (error) {
    console.error('Error processing gamification action:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to process gamification action' },
      { status: 500 }
    )
  }
}

// PUT /api/gamification - Award points manually (admin only)
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // TODO: Add admin check
    // if (!isAdmin(session.user.id)) {
    //   return NextResponse.json(
    //     { error: 'Admin access required' },
    //     { status: 403 }
    //   )
    // }

    const body = await request.json()
    const { userId, points, action, referenceId } = AwardPointsSchema.parse(body)

    const success = await awardPoints(userId, points, action, referenceId)

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to award points' },
        { status: 500 }
      )
    }

    // Check for new badges after awarding points
    const newBadges = await checkBadgeEligibility(userId)

    return NextResponse.json({
      success: true,
      newBadges,
      message: 'Points awarded successfully'
    })

  } catch (error) {
    console.error('Error awarding points:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to award points' },
      { status: 500 }
    )
  }
}