import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { seasonManagementService } from '@/lib/seasons/service'
import { z } from 'zod'

const CreateSeasonSchema = z.object({
  name: z.string().min(1, 'Season name is required').max(100, 'Name too long'),
  description: z.string().optional(),
  startDate: z.string().datetime('Invalid start date'),
  endDate: z.string().datetime('Invalid end date'),
})

const CommitmentSchema = z.object({
  goals: z.array(z.string()).min(1, 'At least one goal is required'),
  commitmentsText: z.string().min(10, 'Please describe your commitments'),
  expectedOutcomes: z.string().min(10, 'Please describe your expected outcomes'),
  timeCommitment: z.number().min(1).max(40, 'Time commitment should be 1-40 hours per week'),
  accountabilityPreferences: z.object({
    checkInFrequency: z.enum(['DAILY', 'WEEKLY', 'BI_WEEKLY']),
    groupSize: z.enum(['SMALL', 'MEDIUM', 'LARGE']),
    mentorshipRole: z.enum(['MENTOR', 'MENTEE', 'PEER']),
  }),
})

const StartSeasonSchema = z.object({
  seasonId: z.string().uuid('Invalid season ID'),
  reshuffleStrategy: z.object({
    strategy: z.enum(['PERFORMANCE', 'CATEGORY', 'ENGAGEMENT', 'RANDOM', 'RETENTION']),
    preserveHighPerformers: z.boolean().default(true),
    mixExperienceLevels: z.boolean().default(true),
    respectPreferences: z.boolean().default(true),
    groupSizeTarget: z.number().min(4).max(12).default(8),
    maxGroupSize: z.number().min(6).max(15).default(10),
  }).optional(),
})

// GET /api/seasons - Get all seasons or current/upcoming season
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
    const type = url.searchParams.get('type') // 'current', 'upcoming', 'all'
    const seasonId = url.searchParams.get('seasonId')
    const action = url.searchParams.get('action') // 'stats', 'progress'

    switch (action) {
      case 'stats':
        if (!seasonId) {
          return NextResponse.json(
            { error: 'Season ID is required for stats' },
            { status: 400 }
          )
        }

        const stats = await seasonManagementService.getSeasonStats(seasonId)
        return NextResponse.json({
          success: true,
          data: stats
        })

      case 'progress':
        if (!seasonId) {
          return NextResponse.json(
            { error: 'Season ID is required for progress' },
            { status: 400 }
          )
        }

        const progress = await seasonManagementService.getUserSeasonProgress(
          session.user.id,
          seasonId
        )
        return NextResponse.json({
          success: true,
          data: progress
        })

      default:
        // Get seasons based on type
        let seasonData

        switch (type) {
          case 'current':
            seasonData = await seasonManagementService.getCurrentSeason()
            break
          case 'upcoming':
            seasonData = await seasonManagementService.getUpcomingSeason()
            break
          case 'all':
            // Would implement getAllSeasons method
            seasonData = [
              await seasonManagementService.getCurrentSeason(),
              await seasonManagementService.getUpcomingSeason()
            ].filter(Boolean)
            break
          default:
            // Return both current and upcoming
            const [current, upcoming] = await Promise.all([
              seasonManagementService.getCurrentSeason(),
              seasonManagementService.getUpcomingSeason()
            ])
            seasonData = { current, upcoming }
        }

        return NextResponse.json({
          success: true,
          data: seasonData
        })
    }

  } catch (error) {
    console.error('Seasons GET error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch season data' },
      { status: 500 }
    )
  }
}

// POST /api/seasons - Create season, register commitment, or start season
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
    const { action } = body

    switch (action) {
      case 'create':
        // Admin only - would check user role
        const createData = CreateSeasonSchema.parse(body)
        
        const newSeason = await seasonManagementService.createSeason({
          name: createData.name,
          description: createData.description,
          startDate: new Date(createData.startDate),
          endDate: new Date(createData.endDate),
        })

        return NextResponse.json({
          success: true,
          data: newSeason,
          message: 'Season created successfully'
        }, { status: 201 })

      case 'commit':
        const { seasonId, ...commitmentData } = body
        const validatedCommitment = CommitmentSchema.parse(commitmentData)

        if (!seasonId) {
          return NextResponse.json(
            { error: 'Season ID is required' },
            { status: 400 }
          )
        }

        const commitmentSuccess = await seasonManagementService.registerSeasonCommitment(
          session.user.id,
          seasonId,
          validatedCommitment
        )

        if (!commitmentSuccess) {
          return NextResponse.json(
            { error: 'Failed to register commitment' },
            { status: 500 }
          )
        }

        return NextResponse.json({
          success: true,
          message: 'Season commitment registered successfully'
        })

      case 'start':
        // Admin only - would check user role
        const startData = StartSeasonSchema.parse(body)
        
        const startSuccess = await seasonManagementService.startSeason(
          startData.seasonId,
          startData.reshuffleStrategy
        )

        if (!startSuccess) {
          return NextResponse.json(
            { error: 'Failed to start season' },
            { status: 500 }
          )
        }

        return NextResponse.json({
          success: true,
          message: 'Season started successfully'
        })

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('Seasons POST error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid request data',
          details: error.issues
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to process season request' },
      { status: 500 }
    )
  }
}