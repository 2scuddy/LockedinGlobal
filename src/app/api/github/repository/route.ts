import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { githubService } from '@/lib/github/service'
import { z } from 'zod'

const RepoQuerySchema = z.object({
  include: z.enum(['stats', 'issues', 'prs', 'contributors', 'all']).optional().default('stats'),
  state: z.enum(['open', 'closed', 'all']).optional().default('open'),
  labels: z.string().optional(),
  page: z.coerce.number().min(1).optional().default(1),
  per_page: z.coerce.number().min(1).max(100).optional().default(30),
})

// GET /api/github/repository - Get repository information and statistics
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
    const validatedQuery = RepoQuerySchema.parse(queryParams)

    const results: any = {}

    // Always include basic repository info
    results.repository = await githubService.getRepositoryInfo()

    // Include additional data based on 'include' parameter
    switch (validatedQuery.include) {
      case 'stats':
        results.stats = await githubService.getRepositoryStats()
        break

      case 'issues':
        results.issues = await githubService.getIssues({
          state: validatedQuery.state,
          labels: validatedQuery.labels?.split(','),
          page: validatedQuery.page,
          per_page: validatedQuery.per_page,
        })
        break

      case 'prs':
        results.pullRequests = await githubService.getPullRequests({
          state: validatedQuery.state,
          page: validatedQuery.page,
          per_page: validatedQuery.per_page,
        })
        break

      case 'contributors':
        results.contributors = await githubService.getContributors()
        break

      case 'all':
        const [stats, issues, pullRequests, contributors] = await Promise.all([
          githubService.getRepositoryStats(),
          githubService.getIssues({
            state: validatedQuery.state,
            page: validatedQuery.page,
            per_page: Math.min(validatedQuery.per_page, 10), // Limit for 'all' request
          }),
          githubService.getPullRequests({
            state: validatedQuery.state,
            page: validatedQuery.page,
            per_page: Math.min(validatedQuery.per_page, 10), // Limit for 'all' request
          }),
          githubService.getContributors(),
        ])
        
        results.stats = stats
        results.issues = issues
        results.pullRequests = pullRequests
        results.contributors = contributors.slice(0, 20) // Top 20 contributors
        break

      default:
        // Just repository info (already included above)
        break
    }

    return NextResponse.json({
      success: true,
      data: results,
      meta: {
        include: validatedQuery.include,
        page: validatedQuery.page,
        per_page: validatedQuery.per_page,
        timestamp: new Date().toISOString(),
      }
    })

  } catch (error) {
    console.error('GitHub repository API error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid query parameters',
          details: error.errors
        },
        { status: 400 }
      )
    }

    if (error instanceof Error && error.message.includes('rate limit')) {
      return NextResponse.json(
        { error: 'GitHub API rate limit exceeded. Please try again later.' },
        { status: 429 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to fetch repository information' },
      { status: 500 }
    )
  }
}