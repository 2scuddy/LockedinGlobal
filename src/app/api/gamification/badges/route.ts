import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { BADGE_DEFINITIONS, getUserStatsDetailed } from '@/lib/gamification/engine'
import { db } from '@/lib/db'
import { userBadges } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

// GET /api/gamification/badges - Get user badges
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

    // Only allow users to view their own badges unless admin
    if (userId !== session.user.id) {
      // TODO: Add admin check
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      )
    }

    // Get user's earned badges
    const earnedBadges = await db
      .select()
      .from(userBadges)
      .where(eq(userBadges.userId, userId))

    const earnedBadgeIds = new Set(earnedBadges.map(b => b.badgeId))

    // Get user stats for progress calculation
    const userStats = await getUserStatsDetailed(userId)

    // Combine badge definitions with user progress
    const allBadges = Object.values(BADGE_DEFINITIONS).flat()
    const badges = allBadges.map(badge => {
      const isEarned = earnedBadgeIds.has(badge.id)
      const earnedData = earnedBadges.find(b => b.badgeId === badge.id)
      
      let progress = 0
      let nextMilestone = 0

      if (!isEarned && userStats && badge.criteria) {
        const requirement = badge.criteria // Use criteria for progress
        
        switch (requirement.type) {
          case 'streak':
            progress = Math.min(100, (userStats.longestStreak / requirement.value) * 100)
            nextMilestone = requirement.value
            break
          case 'goals_completed':
            progress = Math.min(100, (userStats.goalsCompleted / requirement.value) * 100)
            nextMilestone = requirement.value
            break
          case 'tasks_completed':
            progress = Math.min(100, (userStats.tasksCompleted / requirement.value) * 100)
            nextMilestone = requirement.value
            break
          case 'check_ins':
            progress = Math.min(100, (userStats.checkInsCount / requirement.value) * 100)
            nextMilestone = requirement.value
            break
          case 'challenges_won':
            progress = Math.min(100, (userStats.challengesWon / requirement.value) * 100)
            nextMilestone = requirement.value
            break
          default:
            progress = 0
        }
      }

      return {
        ...badge,
        isEarned,
        earnedAt: earnedData?.earnedAt,
        progress: isEarned ? 100 : progress,
        nextMilestone: isEarned ? undefined : nextMilestone
      }
    })

    // Sort badges: earned first, then by rarity, then by progress
    const sortedBadges = badges.sort((a, b) => {
      if (a.isEarned !== b.isEarned) return a.isEarned ? -1 : 1
      
      const rarityOrder = ['LEGENDARY', 'EPIC', 'RARE', 'UNCOMMON', 'COMMON']
      const aRarityIndex = rarityOrder.indexOf(a.rarity)
      const bRarityIndex = rarityOrder.indexOf(b.rarity)
      
      if (aRarityIndex !== bRarityIndex) return aRarityIndex - bRarityIndex
      
      return (b.progress || 0) - (a.progress || 0)
    })

    return NextResponse.json({
      badges: sortedBadges,
      summary: {
        total: badges.length,
        earned: badges.filter(b => b.isEarned).length,
        totalPoints: earnedBadges.length > 0 
          ? badges.filter(b => b.isEarned).reduce((sum, b) => sum + b.points, 0)
          : 0
      },
      message: 'Badges retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting badges:', error)
    return NextResponse.json(
      { error: 'Failed to get badges' },
      { status: 500 }
    )
  }
}