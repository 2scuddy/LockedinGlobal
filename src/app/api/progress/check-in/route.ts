import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { recordCheckIn } from '@/lib/progress/tracking'
import { moderateUserContent, analyzeCheckInContent, aiService } from '@/lib/ai/moderation'
import { z } from 'zod'

const CheckInSchema = z.object({
  goalId: z.string().min(1, 'Goal ID is required'),
  content: z.string().min(1, 'Check-in content is required'),
  mood: z.enum(['EXCELLENT', 'GOOD', 'OKAY', 'STRUGGLING', 'DIFFICULT']).optional(),
  progressNotes: z.string().optional(),
  groupId: z.string().optional(),
})

// POST /api/progress/check-in - Record a check-in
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
    const validatedData = CheckInSchema.parse(body)

    // AI Content Moderation and Analysis
    let aiInsights: any = {}
    let moderationResult: any = { allowed: true }
    
    try {
      // Run content moderation
      moderationResult = await moderateUserContent(validatedData.content, 'check_in')
      
      if (!moderationResult.allowed) {
        return NextResponse.json(
          { 
            error: 'Content violates community guidelines', 
            reason: moderationResult.reason,
            suggested: moderationResult.filteredContent 
          },
          { status: 400 }
        )
      }

      // Run content analysis and wellbeing assessment in parallel
      const [contentAnalysis, wellbeingAssessment] = await Promise.all([
        analyzeCheckInContent(validatedData.content),
        aiService.assessWellbeing(validatedData.content)
      ])

      aiInsights = {
        contentAnalysis,
        wellbeingAssessment,
        moderationPassed: true
      }

      // Log high-risk wellbeing concerns (in production, this might trigger admin notifications)
      if (wellbeingAssessment.requiresAttention) {
        console.warn(`High-risk content detected from user ${session.user.id}:`, wellbeingAssessment.concerns)
      }

    } catch (aiError) {
      console.error('AI analysis failed:', aiError)
      // Continue with check-in even if AI analysis fails
      aiInsights.error = 'AI analysis unavailable'
    }

    // Use filtered content if moderation suggested improvements
    const finalContent = moderationResult.filteredContent || validatedData.content

    // Convert mood string to number
    const moodNumber = validatedData.mood ? {
      'EXCELLENT': 5,
      'GOOD': 4,
      'OKAY': 3,
      'STRUGGLING': 2,
      'DIFFICULT': 1
    }[validatedData.mood] : undefined

    const checkInId = await recordCheckIn(
      session.user.id,
      validatedData.goalId,
      finalContent,
      moodNumber,
      validatedData.progressNotes,
      validatedData.groupId
    )

    // Include AI insights in response
    return NextResponse.json({
      checkInId,
      message: 'Check-in recorded successfully',
      aiInsights,
      contentModified: !!moderationResult.filteredContent
    })

  } catch (error) {
    console.error('Error recording check-in:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to record check-in' },
      { status: 500 }
    )
  }
}