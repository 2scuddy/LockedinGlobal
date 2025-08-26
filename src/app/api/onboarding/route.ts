import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { db } from '@/lib/db'
import { userProfiles, goals, users } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { profile, goals: goalData, matching } = body

    // Update user profile with onboarding data
    await db.update(userProfiles)
      .set({
        bio: profile.bio,
        locationCity: profile.location?.city,
        locationCountry: profile.location?.country,
        // Store preferences as JSON
        notificationPreferences: {
          daily_checkin: true,
          group_updates: true,
          milestone_reminders: true,
          achievement_notifications: true,
          group_challenges: true,
          discord_integration: true,
          email_digest: false,
        },
        privacySettings: {
          profileVisibility: 'GROUP',
          goalVisibility: 'GROUP',
          progressVisibility: 'GROUP',
          locationSharing: profile.location?.city ? true : false,
          discordIntegration: true,
        },
        updatedAt: new Date()
      })
      .where(eq(userProfiles.userId, session.user.id))

    // Create initial goals
    if (goalData.selectedGoals && goalData.selectedGoals.length > 0) {
      const goalInserts = goalData.selectedGoals.map((goal: any) => ({
        userId: session.user.id,
        title: goal.title,
        description: goal.description || '',
        framework: goal.framework,
        category: goal.category,
        priority: goal.priority,
        targetDate: new Date(goal.targetDate),
        progressTarget: '1', // Default target, can be updated later
        progressUnit: 'completion',
        visibility: 'GROUP'
      }))

      await db.insert(goals).values(goalInserts)
    }

    // Store user preferences for group matching (this would be used by matching algorithm)
    // For now, we'll store it in a separate table or as JSON in user profile
    
    return NextResponse.json(
      { 
        message: 'Onboarding completed successfully',
        nextStep: 'group_matching'
      },
      { status: 200 }
    )

  } catch (error) {
    console.error('Onboarding completion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}