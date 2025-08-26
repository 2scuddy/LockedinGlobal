import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { 
  createCommunityVote,
  castVote,
  getCommunityVotes,
  getVoteDetails,
  updateVoteStatus,
  getUserVoteHistory
} from '@/lib/community/service'
import { z } from 'zod'

const CreateVoteSchema = z.object({
  title: z.string().min(1, 'Vote title is required').max(100, 'Title too long'),
  description: z.string().max(500, 'Description too long'),
  type: z.enum(['FEATURE_REQUEST', 'GROUP_DECISION', 'COMMUNITY_POLL', 'GOAL_SUGGESTION']),
  options: z.array(z.string().min(1).max(100)).min(2, 'At least 2 options required').max(10, 'Maximum 10 options allowed'),
  groupId: z.string().optional(), // For group-specific votes
  category: z.string().optional(),
  endDate: z.string().min(1, 'End date is required'),
  allowMultipleChoices: z.boolean().default(false),
  requireComment: z.boolean().default(false),
})

const CastVoteSchema = z.object({
  voteId: z.string().min(1, 'Vote ID is required'),
  selectedOptions: z.array(z.string()).min(1, 'At least one option must be selected'),
  comment: z.string().max(200, 'Comment too long').optional(),
})

const UpdateVoteStatusSchema = z.object({
  voteId: z.string().min(1, 'Vote ID is required'),
  status: z.enum(['ACTIVE', 'CLOSED', 'IMPLEMENTED', 'REJECTED']),
  resolution: z.string().max(500, 'Resolution too long').optional(),
})

// GET /api/community/votes - Get community votes
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const voteId = searchParams.get('voteId')
    const groupId = searchParams.get('groupId')
    const type = searchParams.get('type')
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Get specific vote details
    if (voteId) {
      const vote = await getVoteDetails(voteId)
      
      if (!vote) {
        return NextResponse.json(
          { error: 'Vote not found' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        vote,
        message: 'Vote details retrieved successfully'
      })
    }

    // Get filtered votes
    const votes = await getCommunityVotes({
      groupId: groupId || undefined,
      type: type as any || undefined,
      status: status as any || undefined,
      limit,
      offset
    })

    return NextResponse.json({
      votes,
      message: 'Votes retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting votes:', error)
    return NextResponse.json(
      { error: 'Failed to get votes' },
      { status: 500 }
    )
  }
}

// POST /api/community/votes - Create a new vote or cast vote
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
      const validatedData = CreateVoteSchema.parse(body)

      const voteId = await createCommunityVote(
        session.user.id,
        validatedData.title,
        validatedData.description,
        validatedData.type,
        validatedData.options,
        new Date(validatedData.endDate),
        {
          groupId: validatedData.groupId,
          category: validatedData.category,
          allowMultipleChoices: validatedData.allowMultipleChoices,
          requireComment: validatedData.requireComment,
        }
      )

      return NextResponse.json({
        voteId,
        message: 'Vote created successfully'
      })

    } else if (action === 'cast') {
      const validatedData = CastVoteSchema.parse(body)

      const success = await castVote(
        validatedData.voteId,
        session.user.id,
        validatedData.selectedOptions,
        validatedData.comment
      )

      if (!success) {
        return NextResponse.json(
          { error: 'Failed to cast vote. You may have already voted or vote may be closed.' },
          { status: 400 }
        )
      }

      return NextResponse.json({
        message: 'Vote cast successfully'
      })

    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "create" or "cast"' },
        { status: 400 }
      )
    }

  } catch (error) {
    console.error('Error with vote action:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to process vote action' },
      { status: 500 }
    )
  }
}

// PUT /api/community/votes - Update vote status (admin/creator only)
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
    const validatedData = UpdateVoteStatusSchema.parse(body)

    const success = await updateVoteStatus(
      validatedData.voteId,
      validatedData.status,
      session.user.id,
      validatedData.resolution
    )

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to update vote status. You may not have permission.' },
        { status: 403 }
      )
    }

    return NextResponse.json({
      message: 'Vote status updated successfully'
    })

  } catch (error) {
    console.error('Error updating vote status:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to update vote status' },
      { status: 500 }
    )
  }
}