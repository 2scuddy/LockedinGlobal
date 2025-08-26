import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { 
  aiService, 
  moderateUserContent, 
  enhanceGoalWithAI,
  analyzeCheckInContent,
  generatePersonalizedMotivation
} from '@/lib/ai/moderation'
import { z } from 'zod'

const ModerateContentSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  type: z.enum(['check_in', 'comment', 'goal', 'profile']),
})

const AnalyzeGoalSchema = z.object({
  title: z.string().min(1, 'Goal title is required'),
  description: z.string().min(1, 'Goal description is required'),
  framework: z.string().min(1, 'Framework is required'),
  category: z.string().min(1, 'Category is required'),
  targetDate: z.string().min(1, 'Target date is required'),
})

const AnalyzeContentSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  type: z.enum(['check_in', 'comment', 'feedback']),
})

const GenerateMotivationSchema = z.object({
  userName: z.string().min(1, 'User name is required'),
  goalTitle: z.string().min(1, 'Goal title is required'),
  progressUpdate: z.string().min(1, 'Progress update is required'),
  mood: z.string().optional(),
})

const SuggestGoalsSchema = z.object({
  interests: z.array(z.string()),
  experience: z.string(),
  timeAvailable: z.string(),
  category: z.string(),
})

const AssessWellbeingSchema = z.object({
  content: z.string().min(1, 'Content is required'),
})

// POST /api/ai/moderation - Handle various AI moderation and analysis tasks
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

    switch (action) {
      case 'moderate_content': {
        const validatedData = ModerateContentSchema.parse(body)
        
        const result = await moderateUserContent(
          validatedData.content,
          validatedData.type
        )

        return NextResponse.json({
          result,
          message: 'Content moderation completed'
        })
      }

      case 'analyze_goal': {
        const validatedData = AnalyzeGoalSchema.parse(body)
        
        const analysis = await enhanceGoalWithAI({
          title: validatedData.title,
          description: validatedData.description,
          framework: validatedData.framework,
          category: validatedData.category,
          targetDate: validatedData.targetDate,
        })

        return NextResponse.json({
          analysis,
          message: 'Goal analysis completed'
        })
      }

      case 'analyze_content': {
        const validatedData = AnalyzeContentSchema.parse(body)
        
        const analysis = await analyzeCheckInContent(validatedData.content)

        return NextResponse.json({
          analysis,
          message: 'Content analysis completed'
        })
      }

      case 'generate_motivation': {
        const validatedData = GenerateMotivationSchema.parse(body)
        
        const motivation = await generatePersonalizedMotivation(
          validatedData.userName,
          validatedData.goalTitle,
          validatedData.progressUpdate,
          validatedData.mood
        )

        return NextResponse.json({
          motivation,
          message: 'Motivation generated successfully'
        })
      }

      case 'suggest_goals': {
        const validatedData = SuggestGoalsSchema.parse(body)
        
        const suggestions = await aiService.suggestGoals({
          interests: validatedData.interests,
          experience: validatedData.experience,
          timeAvailable: validatedData.timeAvailable,
          category: validatedData.category,
        })

        return NextResponse.json({
          suggestions,
          message: 'Goal suggestions generated'
        })
      }

      case 'assess_wellbeing': {
        const validatedData = AssessWellbeingSchema.parse(body)
        
        const assessment = await aiService.assessWellbeing(validatedData.content)

        return NextResponse.json({
          assessment,
          message: 'Wellbeing assessment completed'
        })
      }

      case 'full_content_analysis': {
        const { content, type } = body
        
        if (!content || !type) {
          return NextResponse.json(
            { error: 'Content and type are required' },
            { status: 400 }
          )
        }

        // Run multiple analyses in parallel
        const [moderation, contentAnalysis, wellbeingAssessment] = await Promise.all([
          moderateUserContent(content, type),
          analyzeCheckInContent(content),
          aiService.assessWellbeing(content)
        ])

        return NextResponse.json({
          moderation,
          contentAnalysis,
          wellbeingAssessment,
          message: 'Full content analysis completed'
        })
      }

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('AI moderation error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to process AI request' },
      { status: 500 }
    )
  }
}

// GET /api/ai/moderation - Get AI service status and capabilities
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const capabilities = {
      contentModeration: !!process.env.OPENROUTER_API_KEY,
      goalAnalysis: !!process.env.OPENROUTER_API_KEY,
      sentimentAnalysis: !!process.env.OPENROUTER_API_KEY,
      motivationGeneration: !!process.env.OPENROUTER_API_KEY,
      goalSuggestions: !!process.env.OPENROUTER_API_KEY,
      wellbeingAssessment: !!process.env.OPENROUTER_API_KEY,
    }

    const stats = {
      availableModels: ['anthropic/claude-3-haiku', 'openai/gpt-3.5-turbo', 'openai/gpt-4'],
      features: [
        'Real-time content moderation',
        'Goal quality analysis',
        'Sentiment and emotion detection',
        'Personalized motivation generation',
        'Smart goal suggestions',
        'Wellbeing monitoring'
      ]
    }

    return NextResponse.json({
      enabled: !!process.env.OPENROUTER_API_KEY,
      capabilities,
      stats,
      message: 'AI service status retrieved'
    })

  } catch (error) {
    console.error('Error getting AI service status:', error)
    return NextResponse.json(
      { error: 'Failed to get AI service status' },
      { status: 500 }
    )
  }
}

// PUT /api/ai/moderation - Batch process content for moderation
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
    const { contents } = body

    if (!Array.isArray(contents) || contents.length === 0) {
      return NextResponse.json(
        { error: 'Contents array is required' },
        { status: 400 }
      )
    }

    if (contents.length > 50) {
      return NextResponse.json(
        { error: 'Maximum 50 items per batch' },
        { status: 400 }
      )
    }

    // Process all content items
    const results = await Promise.all(
      contents.map(async (item: { content: string, type: string, id?: string }) => {
        try {
          const result = await moderateUserContent(item.content, item.type as any)
          return {
            id: item.id,
            content: item.content,
            ...result
          }
        } catch (error) {
          return {
            id: item.id,
            content: item.content,
            allowed: true,
            error: 'Moderation failed'
          }
        }
      })
    )

    const summary = {
      total: results.length,
      allowed: results.filter(r => r.allowed).length,
      blocked: results.filter(r => !r.allowed).length,
      errors: results.filter(r => r.error).length
    }

    return NextResponse.json({
      results,
      summary,
      message: 'Batch moderation completed'
    })

  } catch (error) {
    console.error('Batch moderation error:', error)
    return NextResponse.json(
      { error: 'Failed to process batch moderation' },
      { status: 500 }
    )
  }
}