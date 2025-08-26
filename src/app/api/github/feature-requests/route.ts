import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { db } from '@/lib/db'
import { featureRequests, featureRequestVotes, featureRequestComments, users, userProfiles } from '@/lib/db/schema'
import { eq, desc, sql, and, or } from 'drizzle-orm'
import { githubService } from '@/lib/github/service'
import { z } from 'zod'

const CreateFeatureRequestSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  category: z.enum(['FEATURE', 'ENHANCEMENT', 'BUG_FIX', 'DOCUMENTATION', 'PERFORMANCE', 'SECURITY', 'UI_UX']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional().default('MEDIUM'),
  tags: z.array(z.string()).optional().default([]),
  createGithubIssue: z.boolean().optional().default(false),
})

const QuerySchema = z.object({
  status: z.enum(['SUBMITTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'IN_DEVELOPMENT', 'COMPLETED', 'CANCELLED']).optional(),
  category: z.enum(['FEATURE', 'ENHANCEMENT', 'BUG_FIX', 'DOCUMENTATION', 'PERFORMANCE', 'SECURITY', 'UI_UX']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  sortBy: z.enum(['votes', 'recent', 'oldest', 'priority']).optional().default('votes'),
  page: z.coerce.number().min(1).optional().default(1),
  limit: z.coerce.number().min(1).max(50).optional().default(20),
  search: z.string().optional(),
})

// GET /api/github/feature-requests - Get feature requests with filters and sorting
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const url = new URL(request.url)
    const queryParams = Object.fromEntries(url.searchParams.entries())
    const query = QuerySchema.parse(queryParams)

    // Build where conditions
    const whereConditions = []
    
    if (query.status) {
      whereConditions.push(eq(featureRequests.status, query.status))
    }
    
    if (query.category) {
      whereConditions.push(eq(featureRequests.category, query.category))
    }
    
    if (query.priority) {
      whereConditions.push(eq(featureRequests.priority, query.priority))
    }

    if (query.search) {
      whereConditions.push(
        or(
          sql`${featureRequests.title} ILIKE ${`%${query.search}%`}`,
          sql`${featureRequests.description} ILIKE ${`%${query.search}%`}`
        )
      )
    }

    // Build order by clause
    let orderBy
    switch (query.sortBy) {
      case 'votes':
        orderBy = desc(featureRequests.votesCount)
        break
      case 'recent':
        orderBy = desc(featureRequests.submittedAt)
        break
      case 'oldest':
        orderBy = featureRequests.submittedAt
        break
      case 'priority':
        orderBy = [desc(featureRequests.priority), desc(featureRequests.votesCount)]
        break
      default:
        orderBy = desc(featureRequests.votesCount)
    }

    // Get feature requests with user information
    const offset = (query.page - 1) * query.limit
    
    const requests = await db
      .select({
        id: featureRequests.id,
        title: featureRequests.title,
        description: featureRequests.description,
        category: featureRequests.category,
        status: featureRequests.status,
        priority: featureRequests.priority,
        votesCount: featureRequests.votesCount,
        commentsCount: featureRequests.commentsCount,
        tags: featureRequests.tags,
        githubIssueNumber: featureRequests.githubIssueNumber,
        githubUrl: featureRequests.githubUrl,
        estimatedEffort: featureRequests.estimatedEffort,
        implementedIn: featureRequests.implementedIn,
        submittedAt: featureRequests.submittedAt,
        updatedAt: featureRequests.updatedAt,
        submitterName: users.displayName,
        submitterAvatar: users.avatar,
      })
      .from(featureRequests)
      .leftJoin(users, eq(featureRequests.submittedBy, users.id))
      .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
      .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
      .orderBy(...(Array.isArray(orderBy) ? orderBy : [orderBy]))
      .limit(query.limit)
      .offset(offset)

    // Get total count for pagination
    const totalCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(featureRequests)
      .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)

    // Get user's votes for these requests
    const userVotes = await db
      .select({
        featureRequestId: featureRequestVotes.featureRequestId,
        voteType: featureRequestVotes.voteType,
      })
      .from(featureRequestVotes)
      .where(
        and(
          eq(featureRequestVotes.userId, session.user.id),
          sql`${featureRequestVotes.featureRequestId} IN (${requests.map(r => `'${r.id}'`).join(',')})`
        )
      )

    const userVotesMap = new Map(
      userVotes.map(vote => [vote.featureRequestId, vote.voteType])
    )

    // Enhance requests with user vote information
    const enhancedRequests = requests.map(request => ({
      ...request,
      userVote: userVotesMap.get(request.id) || null,
    }))

    return NextResponse.json({
      success: true,
      data: enhancedRequests,
      meta: {
        total: totalCount[0]?.count || 0,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil((totalCount[0]?.count || 0) / query.limit),
        hasNext: offset + query.limit < (totalCount[0]?.count || 0),
        hasPrev: query.page > 1,
      }
    })

  } catch (error) {
    console.error('Feature requests GET error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid query parameters',
          details: error.issues
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to fetch feature requests' },
      { status: 500 }
    )
  }
}

// POST /api/github/feature-requests - Create a new feature request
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
    const validatedData = CreateFeatureRequestSchema.parse(body)

    // Create feature request in database
    const [newRequest] = await db
      .insert(featureRequests)
      .values({
        title: validatedData.title,
        description: validatedData.description,
        category: validatedData.category,
        priority: validatedData.priority,
        submittedBy: session.user.id,
        tags: validatedData.tags,
        votesCount: 1, // Creator automatically gets an upvote
        commentsCount: 0,
      })
      .returning()

    // Create initial upvote from creator
    await db
      .insert(featureRequestVotes)
      .values({
        featureRequestId: newRequest.id,
        userId: session.user.id,
        voteType: 'UP',
      })

    // Optionally create GitHub issue
    let githubIssue = null
    if (validatedData.createGithubIssue) {
      try {
        const issueLabels = [
          'feature-request',
          validatedData.category.toLowerCase(),
          validatedData.priority.toLowerCase()
        ]

        const issueBody = `${validatedData.description}

---

**Category:** ${validatedData.category}
**Priority:** ${validatedData.priority}
**Tags:** ${validatedData.tags.join(', ')}
**Submitted by:** ${session.user.name || session.user.email}

This feature request was created through the Community Goals platform.
View and vote on this request: [Feature Request #${newRequest.id}](${process.env.NEXTAUTH_URL}/community/features/${newRequest.id})`

        githubIssue = await githubService.createIssue({
          title: `[Feature Request] ${validatedData.title}`,
          body: issueBody,
          labels: issueLabels,
        })

        // Update feature request with GitHub information
        await db
          .update(featureRequests)
          .set({
            githubIssueNumber: githubIssue.number,
            githubUrl: githubIssue.html_url,
          })
          .where(eq(featureRequests.id, newRequest.id))

        newRequest.githubIssueNumber = githubIssue.number
        newRequest.githubUrl = githubIssue.html_url

      } catch (githubError) {
        console.error('Failed to create GitHub issue:', githubError)
        // Don't fail the request creation if GitHub fails
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        ...newRequest,
        userVote: 'UP',
        submitterName: session.user.name,
        submitterAvatar: session.user.image,
        githubIssue: githubIssue ? {
          number: githubIssue.number,
          url: githubIssue.html_url,
        } : null,
      },
      message: 'Feature request created successfully'
    }, { status: 201 })

  } catch (error) {
    console.error('Feature requests POST error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid request data',
          details: error.issues
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create feature request' },
      { status: 500 }
    )
  }
}