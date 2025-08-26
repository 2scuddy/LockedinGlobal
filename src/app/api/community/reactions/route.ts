import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { addReaction, removeReaction, getReactions } from '@/lib/community/service'
import { z } from 'zod'

const AddReactionSchema = z.object({
  referenceId: z.string().min(1, 'Reference ID is required'),
  referenceType: z.enum(['check_in', 'comment', 'challenge']),
  reactionType: z.string().min(1, 'Reaction type is required'), // emoji or reaction name
})

const RemoveReactionSchema = z.object({
  reactionId: z.string().min(1, 'Reaction ID is required'),
})

// GET /api/community/reactions - Get reactions for a reference
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const referenceId = searchParams.get('referenceId')
    const referenceType = searchParams.get('referenceType')

    if (!referenceId || !referenceType) {
      return NextResponse.json(
        { error: 'Reference ID and type are required' },
        { status: 400 }
      )
    }

    const reactions = await getReactions(referenceId, referenceType as any)

    return NextResponse.json({
      reactions,
      message: 'Reactions retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting reactions:', error)
    return NextResponse.json(
      { error: 'Failed to get reactions' },
      { status: 500 }
    )
  }
}

// POST /api/community/reactions - Add a reaction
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
    const validatedData = AddReactionSchema.parse(body)

    const reactionId = await addReaction(
      session.user.id,
      validatedData.referenceId,
      validatedData.referenceType,
      validatedData.reactionType
    )

    return NextResponse.json({
      reactionId,
      message: 'Reaction added successfully'
    })

  } catch (error) {
    console.error('Error adding reaction:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to add reaction' },
      { status: 500 }
    )
  }
}

// DELETE /api/community/reactions - Remove a reaction
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const validatedData = RemoveReactionSchema.parse(body)

    const success = await removeReaction(validatedData.reactionId, session.user.id)

    if (!success) {
      return NextResponse.json(
        { error: 'Reaction not found or access denied' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      message: 'Reaction removed successfully'
    })

  } catch (error) {
    console.error('Error removing reaction:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to remove reaction' },
      { status: 500 }
    )
  }
}