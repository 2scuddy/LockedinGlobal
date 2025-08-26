import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { getGlobalLeaderboard, getGroupLeaderboard } from '@/lib/gamification/engine'

// GET /api/gamification/leaderboard - Get leaderboard data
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
    const type = searchParams.get('type') || 'global'
    const groupId = searchParams.get('groupId')
    const seasonId = searchParams.get('seasonId')
    const limit = parseInt(searchParams.get('limit') || '50')

    let leaderboard = []

    if (type === 'global') {
      leaderboard = await getGlobalLeaderboard(limit)
    } else if (type === 'group' && groupId && seasonId) {
      leaderboard = await getGroupLeaderboard(groupId, seasonId)
    } else {
      return NextResponse.json(
        { error: 'Invalid leaderboard type or missing parameters' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      leaderboard,
      type,
      message: 'Leaderboard retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting leaderboard:', error)
    return NextResponse.json(
      { error: 'Failed to get leaderboard' },
      { status: 500 }
    )
  }
}