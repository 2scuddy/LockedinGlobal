import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { 
  getGoalProgress, 
  updateTaskProgress, 
  updateMilestoneProgress 
} from '@/lib/progress/tracking'
import { z } from 'zod'

const UpdateTaskSchema = z.object({
  taskId: z.string(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']),
  progressNotes: z.string().optional(),
})

const UpdateMilestoneSchema = z.object({
  milestoneId: z.string(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']),
  progressNotes: z.string().optional(),
})

// GET /api/progress - Get goal progress data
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
    const goalId = searchParams.get('goalId')

    if (!goalId) {
      return NextResponse.json(
        { error: 'Goal ID is required' },
        { status: 400 }
      )
    }

    const progressData = await getGoalProgress(goalId, session.user.id)

    if (!progressData) {
      return NextResponse.json(
        { error: 'Goal not found or access denied' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      progress: progressData,
      message: 'Progress data retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting progress data:', error)
    return NextResponse.json(
      { error: 'Failed to get progress data' },
      { status: 500 }
    )
  }
}

// PUT /api/progress - Update task or milestone progress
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
    const { type } = body

    if (type === 'task') {
      const validatedData = UpdateTaskSchema.parse(body)
      
      const success = await updateTaskProgress(
        validatedData.taskId,
        session.user.id,
        validatedData.status,
        validatedData.progressNotes
      )

      if (!success) {
        return NextResponse.json(
          { error: 'Task not found or access denied' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        message: 'Task progress updated successfully'
      })

    } else if (type === 'milestone') {
      const validatedData = UpdateMilestoneSchema.parse(body)
      
      const success = await updateMilestoneProgress(
        validatedData.milestoneId,
        session.user.id,
        validatedData.status,
        validatedData.progressNotes
      )

      if (!success) {
        return NextResponse.json(
          { error: 'Milestone not found or access denied' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        message: 'Milestone progress updated successfully'
      })

    } else {
      return NextResponse.json(
        { error: 'Invalid update type. Must be "task" or "milestone"' },
        { status: 400 }
      )
    }

  } catch (error) {
    console.error('Error updating progress:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to update progress' },
      { status: 500 }
    )
  }
}