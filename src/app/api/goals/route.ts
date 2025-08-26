import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { db } from '@/lib/db'
import { goals, tasks, milestones } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'
import { z } from 'zod'

const CreateGoalSchema = z.object({
  title: z.string().min(1, 'Goal title is required'),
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
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  frameworkData: z.record(z.string(), z.any()).optional(),
  aiBreakdown: z.object({
    tasks: z.array(z.object({
      title: z.string(),
      description: z.string().optional(),
      dueDate: z.string().optional(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
    })).optional(),
    milestones: z.array(z.object({
      title: z.string(),
      description: z.string().optional(),
      targetDate: z.string(),
    })).optional(),
  }).optional(),
})

// GET /api/goals - Fetch user's goals
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const userGoals = await db
      .select()
      .from(goals)
      .where(eq(goals.userId, session.user.id))
      .orderBy(goals.createdAt)

    return NextResponse.json({ goals: userGoals })

  } catch (error) {
    console.error('Error fetching goals:', error)
    return NextResponse.json(
      { error: 'Failed to fetch goals' },
      { status: 500 }
    )
  }
}

// POST /api/goals - Create a new goal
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
    const validatedData = CreateGoalSchema.parse(body)

    // Create the goal
    const [newGoal] = await db
      .insert(goals)
      .values({
        userId: session.user.id,
        title: validatedData.title,
        framework: validatedData.framework,
        category: validatedData.category,
        description: validatedData.description,
        targetDate: new Date(validatedData.targetDate),
        priority: validatedData.priority,
        frameworkData: validatedData.frameworkData ? JSON.stringify(validatedData.frameworkData) : null,
        status: 'ACTIVE',
      })
      .returning()

    // Create associated tasks if provided
    if (validatedData.aiBreakdown?.tasks?.length) {
      const goalTasks = validatedData.aiBreakdown.tasks.map(task => ({
        goalId: newGoal.id,
        title: task.title,
        description: task.description,
        dueDate: task.dueDate ? new Date(task.dueDate) : null,
        priority: task.priority,
        status: 'PENDING' as const,
      }))

      await db.insert(tasks).values(goalTasks)
    }

    // Create associated milestones if provided
    if (validatedData.aiBreakdown?.milestones?.length) {
      const goalMilestones = validatedData.aiBreakdown.milestones.map(milestone => ({
        goalId: newGoal.id,
        title: milestone.title,
        description: milestone.description,
        targetDate: new Date(milestone.targetDate),
        status: 'PENDING' as const,
      }))

      await db.insert(milestones).values(goalMilestones)
    }

    return NextResponse.json({ 
      goal: newGoal,
      message: 'Goal created successfully' 
    })

  } catch (error) {
    console.error('Error creating goal:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create goal' },
      { status: 500 }
    )
  }
}

// PUT /api/goals - Update a goal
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
    const { goalId, ...updateData } = body

    if (!goalId) {
      return NextResponse.json(
        { error: 'Goal ID is required' },
        { status: 400 }
      )
    }

    // Verify goal ownership
    const existingGoal = await db
      .select()
      .from(goals)
      .where(and(eq(goals.id, goalId), eq(goals.userId, session.user.id)))
      .limit(1)

    if (!existingGoal.length) {
      return NextResponse.json(
        { error: 'Goal not found or access denied' },
        { status: 404 }
      )
    }

    // Update the goal
    const [updatedGoal] = await db
      .update(goals)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(goals.id, goalId))
      .returning()

    return NextResponse.json({ 
      goal: updatedGoal,
      message: 'Goal updated successfully' 
    })

  } catch (error) {
    console.error('Error updating goal:', error)
    return NextResponse.json(
      { error: 'Failed to update goal' },
      { status: 500 }
    )
  }
}

// DELETE /api/goals - Delete a goal
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const goalId = searchParams.get('goalId')

    if (!goalId) {
      return NextResponse.json(
        { error: 'Goal ID is required' },
        { status: 400 }
      )
    }

    // Verify goal ownership
    const existingGoal = await db
      .select()
      .from(goals)
      .where(and(eq(goals.id, goalId), eq(goals.userId, session.user.id)))
      .limit(1)

    if (!existingGoal.length) {
      return NextResponse.json(
        { error: 'Goal not found or access denied' },
        { status: 404 }
      )
    }

    // Delete the goal (cascade will handle related records)
    await db
      .delete(goals)
      .where(eq(goals.id, goalId))

    return NextResponse.json({ 
      message: 'Goal deleted successfully' 
    })

  } catch (error) {
    console.error('Error deleting goal:', error)
    return NextResponse.json(
      { error: 'Failed to delete goal' },
      { status: 500 }
    )
  }
}