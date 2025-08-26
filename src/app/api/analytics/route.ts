import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { analyticsService } from '@/lib/analytics/service'
import { z } from 'zod'

const AnalyticsQuerySchema = z.object({
  type: z.enum(['platform', 'user', 'group']).optional().default('platform'),
  userId: z.string().optional(),
  groupId: z.string().optional(),
  timeRange: z.enum(['day', 'week', 'month', 'quarter', 'year']).optional().default('month'),
})

// GET /api/analytics - Get analytics data
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // For now, allow any authenticated user to view analytics
    // In production, you'd check for admin role
    const url = new URL(request.url)
    const queryParams = Object.fromEntries(url.searchParams.entries())
    const validatedQuery = AnalyticsQuerySchema.parse(queryParams)

    switch (validatedQuery.type) {
      case 'platform': {
        const metrics = await analyticsService.getPlatformMetrics()
        return NextResponse.json({
          success: true,
          data: metrics,
          type: 'platform'
        })
      }

      case 'user': {
        if (!validatedQuery.userId) {
          return NextResponse.json(
            { error: 'User ID required for user analytics' },
            { status: 400 }
          )
        }

        const analytics = await analyticsService.getUserAnalytics(validatedQuery.userId)
        if (!analytics) {
          return NextResponse.json(
            { error: 'User not found' },
            { status: 404 }
          )
        }

        return NextResponse.json({
          success: true,
          data: analytics,
          type: 'user'
        })
      }

      case 'group': {
        if (!validatedQuery.groupId) {
          return NextResponse.json(
            { error: 'Group ID required for group analytics' },
            { status: 400 }
          )
        }

        const analytics = await analyticsService.getGroupAnalytics(validatedQuery.groupId)
        if (!analytics) {
          return NextResponse.json(
            { error: 'Group not found' },
            { status: 404 }
          )
        }

        return NextResponse.json({
          success: true,
          data: analytics,
          type: 'group'
        })
      }

      default:
        return NextResponse.json(
          { error: 'Invalid analytics type' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('Analytics API error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid query parameters',
          details: error.errors
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    )
  }
}