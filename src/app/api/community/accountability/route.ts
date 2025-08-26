import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { getAccountabilityPosts } from '@/lib/community/service'

// GET /api/community/accountability - Get accountability wall posts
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
    const groupId = searchParams.get('groupId')
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    if (!groupId) {
      return NextResponse.json(
        { error: 'Group ID is required' },
        { status: 400 }
      )
    }

    const posts = await getAccountabilityPosts(groupId, limit, offset)

    return NextResponse.json({
      posts,
      message: 'Accountability posts retrieved successfully'
    })

  } catch (error) {
    console.error('Error getting accountability posts:', error)
    return NextResponse.json(
      { error: 'Failed to get accountability posts' },
      { status: 500 }
    )
  }
}