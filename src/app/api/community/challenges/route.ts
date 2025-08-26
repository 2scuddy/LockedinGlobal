import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { 
  createGroupChallenge, 
  joinChallenge, 
  leaveChallenge,
  getGroupChallenges,
  getChallengeDetails,
  updateChallengeProgress,
  getChallengeLeaderboard
} from '@/lib/community/service'
import { z } from 'zod'

const CreateChallengeSchema = z.object({
  groupId: z.string().min(1, 'Group ID is required'),
  title: z.string().min(1, 'Challenge title is required').max(100, 'Title too long'),
  description: z.string().max(500, 'Description too long'),
  type: z.enum(['STREAK', 'GOAL_COMPLETION', 'CHECK_IN_COUNT', 'CUSTOM']),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  targetValue: z.number().positive().optional(),
  rules: z.string().max(1000, 'Rules too long').optional(),
})

const JoinChallengeSchema = z.object({
  challengeId: z.string().min(1, 'Challenge ID is required'),
})

const UpdateProgressSchema = z.object({
  challengeId: z.string().min(1, 'Challenge ID is required'),
  progressValue: z.number().min(0, 'Progress value cannot be negative'),
  notes: z.string().max(200, 'Notes too long').optional(),
})

// GET /api/community/challenges - Get challenges for a group
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const groupId = searchParams.get('groupId')
    const challengeId = searchParams.get('challengeId')
    const includeLeaderboard = searchParams.get('includeLeaderboard') === 'true'

    // Get specific challenge details
    if (challengeId) {
      const challenge = await getChallengeDetails(challengeId)
      
      if (!challenge) {
        return NextResponse.json(
          { error: 'Challenge not found' },
          { status: 404 }
        )
      }

      let leaderboard = null
      if (includeLeaderboard) {
        leaderboard = await getChallengeLeaderboard(challengeId)
      }

      return NextResponse.json({
        challenge,
        leaderboard,
        message: 'Challenge details retrieved successfully'
      })
    }

    // Get group challenges
    if (!groupId) {
      return NextResponse.json(
        { error: 'Group ID is required' },
        { status: 400 }
      )
    }

    const challenges = await getGroupChallenges(groupId)

    return NextResponse.json({
      challenges,
      message: 'Challenges retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting challenges:', error)
    return NextResponse.json(
      { error: 'Failed to get challenges' },
      { status: 500 }
    )
  }
}

// POST /api/community/challenges - Create a new challenge or join existing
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

    if (action === 'create') {
      const validatedData = CreateChallengeSchema.parse(body)

      const challengeId = await createGroupChallenge(
        validatedData.groupId,
        session.user.id,
        {
          title: validatedData.title,
          description: validatedData.description,
          type: validatedData.type,
          startDate: new Date(validatedData.startDate),
          endDate: new Date(validatedData.endDate),
          targetValue: validatedData.targetValue || 1,
          prize: validatedData.rules
        }
      )

      return NextResponse.json({
        challengeId,
        message: 'Challenge created successfully'
      })

    } else if (action === 'join') {
      const validatedData = JoinChallengeSchema.parse(body)

      const success = await joinChallenge(validatedData.challengeId, session.user.id)

      if (!success) {
        return NextResponse.json(
          { error: 'Failed to join challenge' },
          { status: 400 }
        )
      }

      return NextResponse.json({
        message: 'Joined challenge successfully'
      })

    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "create" or "join"' },
        { status: 400 }
      )
    }

  } catch (error) {
    console.error('Error with challenge action:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to process challenge action' },
      { status: 500 }
    )
  }
}

// PUT /api/community/challenges - Update challenge progress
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
    const validatedData = UpdateProgressSchema.parse(body)

    const success = await updateChallengeProgress(
      validatedData.challengeId,
      session.user.id,
      validatedData.progressValue
    )

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to update progress' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      message: 'Progress updated successfully'
    })

  } catch (error) {
    console.error('Error updating challenge progress:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to update progress' },
      { status: 500 }
    )
  }
}

// DELETE /api/community/challenges - Leave a challenge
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
    const challengeId = searchParams.get('challengeId')

    if (!challengeId) {
      return NextResponse.json(
        { error: 'Challenge ID is required' },
        { status: 400 }
      )
    }

    const success = await leaveChallenge(challengeId, session.user.id)

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to leave challenge' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      message: 'Left challenge successfully'
    })

  } catch (error) {
    console.error('Error leaving challenge:', error)
    return NextResponse.json(
      { error: 'Failed to leave challenge' },
      { status: 500 }
    )
  }
}