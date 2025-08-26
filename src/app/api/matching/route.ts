import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { getMatchingRecommendations, createMatchedGroup } from '@/lib/matching/service'
import { z } from 'zod'

const CreateGroupSchema = z.object({
  memberUserIds: z.array(z.string()),
  seasonId: z.string(),
  groupName: z.string().optional(),
})

// GET /api/matching - Get matching recommendations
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
    const seasonId = searchParams.get('seasonId')

    if (!seasonId) {
      return NextResponse.json(
        { error: 'Season ID is required' },
        { status: 400 }
      )
    }

    const recommendations = await getMatchingRecommendations(session.user.id, seasonId)

    return NextResponse.json({
      recommendations,
      message: 'Matching recommendations generated successfully'
    })

  } catch (error) {
    console.error('Error getting matching recommendations:', error)
    return NextResponse.json(
      { error: 'Failed to get matching recommendations' },
      { status: 500 }
    )
  }
}

// POST /api/matching - Create a matched group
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
    const validatedData = CreateGroupSchema.parse(body)

    // Validate that user isn't trying to add themselves twice
    if (validatedData.memberUserIds.includes(session.user.id)) {
      return NextResponse.json(
        { error: 'Cannot add yourself as a member' },
        { status: 400 }
      )
    }

    // Create the group
    const groupId = await createMatchedGroup(
      session.user.id,
      validatedData.memberUserIds,
      validatedData.seasonId,
      validatedData.groupName
    )

    return NextResponse.json({
      groupId,
      message: 'Group created successfully'
    })

  } catch (error) {
    console.error('Error creating matched group:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create group' },
      { status: 500 }
    )
  }
}