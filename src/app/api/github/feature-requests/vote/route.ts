import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { db } from '@/lib/db'
import { featureRequests, featureRequestVotes } from '@/lib/db/schema'
import { eq, and, sql } from 'drizzle-orm'
import { z } from 'zod'

const VoteSchema = z.object({
  featureRequestId: z.string().uuid('Invalid feature request ID'),
  voteType: z.enum(['UP', 'DOWN']),
  comment: z.string().optional(),
})

// POST /api/github/feature-requests/vote - Vote on a feature request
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
    const validatedData = VoteSchema.parse(body)

    // Check if feature request exists
    const featureRequest = await db
      .select()
      .from(featureRequests)
      .where(eq(featureRequests.id, validatedData.featureRequestId))
      .limit(1)

    if (!featureRequest.length) {
      return NextResponse.json(
        { error: 'Feature request not found' },
        { status: 404 }
      )
    }

    // Check if user has already voted
    const existingVote = await db
      .select()
      .from(featureRequestVotes)
      .where(
        and(
          eq(featureRequestVotes.featureRequestId, validatedData.featureRequestId),
          eq(featureRequestVotes.userId, session.user.id)
        )
      )
      .limit(1)

    let voteChange = 0
    let action = ''

    if (existingVote.length > 0) {
      const currentVote = existingVote[0]
      
      if (currentVote.voteType === validatedData.voteType) {
        // User is removing their vote
        await db
          .delete(featureRequestVotes)
          .where(eq(featureRequestVotes.id, currentVote.id))
        
        voteChange = validatedData.voteType === 'UP' ? -1 : 1
        action = 'removed'
      } else {
        // User is changing their vote
        await db
          .update(featureRequestVotes)
          .set({
            voteType: validatedData.voteType,
            comment: validatedData.comment,
            updatedAt: new Date(),
          })
          .where(eq(featureRequestVotes.id, currentVote.id))
        
        voteChange = validatedData.voteType === 'UP' ? 2 : -2
        action = 'changed'
      }
    } else {
      // User is voting for the first time
      await db
        .insert(featureRequestVotes)
        .values({
          featureRequestId: validatedData.featureRequestId,
          userId: session.user.id,
          voteType: validatedData.voteType,
          comment: validatedData.comment,
        })
      
      voteChange = validatedData.voteType === 'UP' ? 1 : -1
      action = 'added'
    }

    // Update vote count on feature request
    const newVotesCount = featureRequest[0].votesCount + voteChange
    
    await db
      .update(featureRequests)
      .set({
        votesCount: Math.max(0, newVotesCount), // Ensure votes don't go negative
        updatedAt: new Date(),
      })
      .where(eq(featureRequests.id, validatedData.featureRequestId))

    // Get updated vote counts for response
    const voteStats = await db
      .select({
        upVotes: sql<number>`count(*) filter (where vote_type = 'UP')`,
        downVotes: sql<number>`count(*) filter (where vote_type = 'DOWN')`,
        totalVotes: sql<number>`count(*)`,
      })
      .from(featureRequestVotes)
      .where(eq(featureRequestVotes.featureRequestId, validatedData.featureRequestId))

    // Determine user's current vote status
    let userVote = null
    if (action !== 'removed') {
      userVote = validatedData.voteType
    }

    return NextResponse.json({
      success: true,
      data: {
        featureRequestId: validatedData.featureRequestId,
        userVote,
        voteStats: {
          upVotes: Number(voteStats[0]?.upVotes || 0),
          downVotes: Number(voteStats[0]?.downVotes || 0),
          totalVotes: Number(voteStats[0]?.totalVotes || 0),
          netVotes: Math.max(0, newVotesCount),
        },
        action,
        voteChange,
      },
      message: `Vote ${action} successfully`
    })

  } catch (error) {
    console.error('Feature request vote error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid vote data',
          details: error.issues
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to process vote' },
      { status: 500 }
    )
  }
}

// GET /api/github/feature-requests/vote - Get vote statistics for feature requests
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const url = new URL(request.url)
    const featureRequestId = url.searchParams.get('featureRequestId')

    if (!featureRequestId) {
      return NextResponse.json(
        { error: 'Feature request ID is required' },
        { status: 400 }
      )
    }

    // Get detailed vote statistics
    const voteStats = await db
      .select({
        upVotes: sql<number>`count(*) filter (where vote_type = 'UP')`,
        downVotes: sql<number>`count(*) filter (where vote_type = 'DOWN')`,
        totalVotes: sql<number>`count(*)`,
      })
      .from(featureRequestVotes)
      .where(eq(featureRequestVotes.featureRequestId, featureRequestId))

    // Get user's vote if exists
    const userVote = await db
      .select({
        voteType: featureRequestVotes.voteType,
        comment: featureRequestVotes.comment,
        createdAt: featureRequestVotes.createdAt,
      })
      .from(featureRequestVotes)
      .where(
        and(
          eq(featureRequestVotes.featureRequestId, featureRequestId),
          eq(featureRequestVotes.userId, session.user.id)
        )
      )
      .limit(1)

    // Get recent voters (for activity feed)
    const recentVoters = await db
      .select({
        voteType: featureRequestVotes.voteType,
        createdAt: featureRequestVotes.createdAt,
        voterName: sql<string>`users.name`,
        voterAvatar: sql<string>`users.image`,
      })
      .from(featureRequestVotes)
      .leftJoin(sql`users`, eq(featureRequestVotes.userId, sql`users.id`))
      .where(eq(featureRequestVotes.featureRequestId, featureRequestId))
      .orderBy(sql`${featureRequestVotes.createdAt} desc`)
      .limit(10)

    const stats = voteStats[0] || { upVotes: 0, downVotes: 0, totalVotes: 0 }

    return NextResponse.json({
      success: true,
      data: {
        featureRequestId,
        voteStats: {
          upVotes: Number(stats.upVotes),
          downVotes: Number(stats.downVotes),
          totalVotes: Number(stats.totalVotes),
          netVotes: Number(stats.upVotes) - Number(stats.downVotes),
          ratio: Number(stats.totalVotes) > 0 
            ? Number(stats.upVotes) / Number(stats.totalVotes) 
            : 0,
        },
        userVote: userVote.length > 0 ? {
          voteType: userVote[0].voteType,
          comment: userVote[0].comment,
          createdAt: userVote[0].createdAt,
        } : null,
        recentActivity: recentVoters.map(voter => ({
          voteType: voter.voteType,
          voterName: voter.voterName || 'Anonymous',
          voterAvatar: voter.voterAvatar,
          createdAt: voter.createdAt,
        })),
      }
    })

  } catch (error) {
    console.error('Feature request vote stats error:', error)

    return NextResponse.json(
      { error: 'Failed to fetch vote statistics' },
      { status: 500 }
    )
  }
}