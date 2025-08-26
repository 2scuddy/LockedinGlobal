import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { generateGoalBreakdown } from '@/lib/goal-frameworks/ai-breakdown'
import { z } from 'zod'

const AIBreakdownRequestSchema = z.object({
  goalTitle: z.string().min(1, 'Goal title is required'),
  framework: z.enum(['SMART', 'OKR', 'ATOMIC_HABITS', 'SPRINT_90', 'MILESTONE']),
  category: z.enum([
    'FITNESS_HEALTH',
    'BUSINESS_CAREER', 
    'RELATIONSHIPS',
    'PERSONAL_DEVELOPMENT',
    'FINANCIAL',
    'EDUCATION',
    'CREATIVE',
    'SPIRITUAL'
  ]),
  description: z.string().optional(),
  targetDate: z.string().min(1, 'Target date is required'),
  frameworkData: z.record(z.string(), z.any()).optional(),
})

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Parse and validate request body
    const body = await request.json()
    const validatedData = AIBreakdownRequestSchema.parse(body)

    // Generate AI breakdown
    const breakdown = await generateGoalBreakdown({
      goalTitle: validatedData.goalTitle,
      framework: validatedData.framework,
      category: validatedData.category,
      description: validatedData.description,
      targetDate: validatedData.targetDate,
      frameworkData: validatedData.frameworkData,
    })

    return NextResponse.json(breakdown)

  } catch (error) {
    console.error('AI breakdown error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to generate goal breakdown' },
      { status: 500 }
    )
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  )
}