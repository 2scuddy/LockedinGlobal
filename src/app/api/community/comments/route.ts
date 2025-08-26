import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { addComment, getComments, updateComment, deleteComment } from '@/lib/community/service'
import { z } from 'zod'

const AddCommentSchema = z.object({
  referenceId: z.string().min(1, 'Reference ID is required'),
  referenceType: z.enum(['check_in', 'challenge']),
  content: z.string().min(1, 'Comment content is required').max(500, 'Comment too long'),
  parentCommentId: z.string().optional(), // For nested replies
})

const UpdateCommentSchema = z.object({
  commentId: z.string().min(1, 'Comment ID is required'),
  content: z.string().min(1, 'Comment content is required').max(500, 'Comment too long'),
})

const DeleteCommentSchema = z.object({
  commentId: z.string().min(1, 'Comment ID is required'),
})

// GET /api/community/comments - Get comments for a reference
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const referenceId = searchParams.get('referenceId')
    const referenceType = searchParams.get('referenceType')
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    if (!referenceId || !referenceType) {
      return NextResponse.json(
        { error: 'Reference ID and type are required' },
        { status: 400 }
      )
    }

    const comments = await getComments(
      referenceId, 
      referenceType as any,
      limit,
      offset
    )

    return NextResponse.json({
      comments,
      message: 'Comments retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting comments:', error)
    return NextResponse.json(
      { error: 'Failed to get comments' },
      { status: 500 }
    )
  }
}

// POST /api/community/comments - Add a comment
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
    const validatedData = AddCommentSchema.parse(body)

    const commentId = await addComment(
      session.user.id,
      validatedData.referenceId,
      validatedData.referenceType,
      validatedData.content,
      validatedData.parentCommentId
    )

    return NextResponse.json({
      commentId,
      message: 'Comment added successfully'
    })

  } catch (error) {
    console.error('Error adding comment:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to add comment' },
      { status: 500 }
    )
  }
}

// PUT /api/community/comments - Update a comment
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
    const validatedData = UpdateCommentSchema.parse(body)

    const success = await updateComment(
      validatedData.commentId,
      validatedData.content,
      session.user.id
    )

    if (!success) {
      return NextResponse.json(
        { error: 'Comment not found or access denied' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      message: 'Comment updated successfully'
    })

  } catch (error) {
    console.error('Error updating comment:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to update comment' },
      { status: 500 }
    )
  }
}

// DELETE /api/community/comments - Delete a comment
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const validatedData = DeleteCommentSchema.parse(body)

    const success = await deleteComment(validatedData.commentId, session.user.id)

    if (!success) {
      return NextResponse.json(
        { error: 'Comment not found or access denied' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      message: 'Comment deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting comment:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to delete comment' },
      { status: 500 }
    )
  }
}