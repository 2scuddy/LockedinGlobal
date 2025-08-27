import { Octokit } from '@octokit/rest'

export interface GitHubIssue {
  id: number
  number: number
  title: string
  body: string | null
  state: 'open' | 'closed'
  labels: Array<{
    name: string
    color: string
    description: string | null
  }>
  user: {
    login: string
    avatar_url: string
  }
  assignees: Array<{
    login: string
    avatar_url: string
  }>
  created_at: string
  updated_at: string
  html_url: string
  comments: number
  reactions: {
    total_count: number
    '+1': number
    '-1': number
    laugh: number
    hooray: number
    confused: number
    heart: number
    rocket: number
    eyes: number
  }
}

export interface FeatureRequest {
  id: string
  title: string
  description: string
  category: 'feature' | 'enhancement' | 'bug' | 'documentation'
  priority: 'low' | 'medium' | 'high' | 'critical'
  status: 'submitted' | 'under_review' | 'accepted' | 'rejected' | 'implemented'
  votes: number
  userVotes: Array<{
    userId: string
    vote: 'up' | 'down'
    createdAt: Date
  }>
  submittedBy: string
  submittedAt: Date
  githubIssueNumber?: number
  githubUrl?: string
  implementedIn?: string
  estimatedEffort?: 'small' | 'medium' | 'large' | 'xl'
  tags: string[]
}

export interface ContributionActivity {
  id: string
  type: 'pull_request' | 'issue' | 'feature_request' | 'discussion'
  title: string
  description: string
  author: string
  authorAvatar: string
  status: string
  createdAt: Date
  updatedAt: Date
  githubUrl: string
  votes?: number
  comments?: number
}

class GitHubIntegrationService {
  private octokit: Octokit
  private owner: string
  private repo: string

  constructor() {
    this.octokit = new Octokit({
      auth: process.env.GITHUB_TOKEN,
    })
    this.owner = process.env.GITHUB_OWNER || 'community-goals'
    this.repo = process.env.GITHUB_REPO || 'community-goals'
  }

  /**
   * Get repository information
   */
  async getRepositoryInfo() {
    try {
      const { data } = await this.octokit.rest.repos.get({
        owner: this.owner,
        repo: this.repo,
      })

      return {
        name: data.name,
        description: data.description,
        stars: data.stargazers_count,
        forks: data.forks_count,
        openIssues: data.open_issues_count,
        language: data.language,
        topics: data.topics,
        lastUpdated: data.updated_at,
        htmlUrl: data.html_url,
      }
    } catch (error) {
      console.error('Error fetching repository info:', error)
      throw new Error('Failed to fetch repository information')
    }
  }

  /**
   * Get all issues from GitHub
   */
  async getIssues(options: {
    state?: 'open' | 'closed' | 'all'
    labels?: string[]
    sort?: 'created' | 'updated' | 'comments'
    direction?: 'asc' | 'desc'
    per_page?: number
    page?: number
  } = {}): Promise<GitHubIssue[]> {
    try {
      const { data } = await this.octokit.rest.issues.listForRepo({
        owner: this.owner,
        repo: this.repo,
        state: options.state || 'open',
        labels: options.labels?.join(','),
        sort: options.sort || 'created',
        direction: options.direction || 'desc',
        per_page: options.per_page || 30,
        page: options.page || 1,
      })

      return data.map(issue => ({
        id: issue.id,
        number: issue.number,
        title: issue.title,
        body: issue.body ?? null,
        state: issue.state as 'open' | 'closed',
        labels: issue.labels.map(label => ({
          name: typeof label === 'string' ? label : label.name || '',
          color: typeof label === 'string' ? '' : label.color || '',
          description: typeof label === 'string' ? null : label.description || null,
        })),
        user: {
          login: issue.user?.login || 'unknown',
          avatar_url: issue.user?.avatar_url || '',
        },
        assignees: issue.assignees?.map(assignee => ({
          login: assignee?.login || 'unknown',
          avatar_url: assignee?.avatar_url || '',
        })) || [],
        created_at: issue.created_at,
        updated_at: issue.updated_at,
        html_url: issue.html_url,
        comments: issue.comments,
        reactions: issue.reactions || {
          total_count: 0,
          '+1': 0,
          '-1': 0,
          laugh: 0,
          hooray: 0,
          confused: 0,
          heart: 0,
          rocket: 0,
          eyes: 0,
        },
      }))
    } catch (error) {
      console.error('Error fetching issues:', error)
      throw new Error('Failed to fetch issues')
    }
  }

  /**
   * Create a new issue
   */
  async createIssue(issue: {
    title: string
    body: string
    labels?: string[]
    assignees?: string[]
  }): Promise<GitHubIssue> {
    try {
      const { data } = await this.octokit.rest.issues.create({
        owner: this.owner,
        repo: this.repo,
        title: issue.title,
        body: issue.body,
        labels: issue.labels,
        assignees: issue.assignees,
      })

      return {
        id: data.id,
        number: data.number,
        title: data.title,
        body: data.body ?? null,
        state: data.state as 'open' | 'closed',
        labels: data.labels.map(label => ({
          name: typeof label === 'string' ? label : label.name || '',
          color: typeof label === 'string' ? '' : label.color || '',
          description: typeof label === 'string' ? null : label.description || null,
        })),
        user: {
          login: data.user?.login || 'unknown',
          avatar_url: data.user?.avatar_url || '',
        },
        assignees: data.assignees?.map(assignee => ({
          login: assignee?.login || 'unknown',
          avatar_url: assignee?.avatar_url || '',
        })) || [],
        created_at: data.created_at,
        updated_at: data.updated_at,
        html_url: data.html_url,
        comments: data.comments,
        reactions: data.reactions || {
          total_count: 0,
          '+1': 0,
          '-1': 0,
          laugh: 0,
          hooray: 0,
          confused: 0,
          heart: 0,
          rocket: 0,
          eyes: 0,
        },
      }
    } catch (error) {
      console.error('Error creating issue:', error)
      throw new Error('Failed to create issue')
    }
  }

  /**
   * Add reaction to an issue
   */
  async addReactionToIssue(issueNumber: number, reaction: '+1' | '-1' | 'laugh' | 'hooray' | 'confused' | 'heart' | 'rocket' | 'eyes') {
    try {
      await this.octokit.rest.reactions.createForIssue({
        owner: this.owner,
        repo: this.repo,
        issue_number: issueNumber,
        content: reaction,
      })

      return true
    } catch (error) {
      console.error('Error adding reaction:', error)
      throw new Error('Failed to add reaction')
    }
  }

  /**
   * Get pull requests
   */
  async getPullRequests(options: {
    state?: 'open' | 'closed' | 'all'
    sort?: 'created' | 'updated' | 'popularity'
    direction?: 'asc' | 'desc'
    per_page?: number
    page?: number
  } = {}) {
    try {
      const { data } = await this.octokit.rest.pulls.list({
        owner: this.owner,
        repo: this.repo,
        state: options.state || 'open',
        sort: options.sort || 'created',
        direction: options.direction || 'desc',
        per_page: options.per_page || 30,
        page: options.page || 1,
      })

      return data.map(pr => ({
        id: pr.id,
        number: pr.number,
        title: pr.title,
        body: pr.body ?? null,
        state: pr.state,
        user: {
          login: pr.user?.login || 'unknown',
          avatar_url: pr.user?.avatar_url || '',
        },
        created_at: pr.created_at,
        updated_at: pr.updated_at,
        html_url: pr.html_url,
        mergeable: 'mergeable' in pr ? pr.mergeable : null,
        merged: 'merged' in pr ? pr.merged : false,
        comments: 'comments' in pr ? pr.comments : 0,
        commits: 'commits' in pr ? pr.commits : 0,
        additions: 'additions' in pr ? pr.additions : 0,
        deletions: 'deletions' in pr ? pr.deletions : 0,
        changed_files: 'changed_files' in pr ? pr.changed_files : 0,
      }))
    } catch (error) {
      console.error('Error fetching pull requests:', error)
      throw new Error('Failed to fetch pull requests')
    }
  }

  /**
   * Get repository contributors
   */
  async getContributors() {
    try {
      const { data } = await this.octokit.rest.repos.listContributors({
        owner: this.owner,
        repo: this.repo,
        per_page: 100,
      })

      return data.map(contributor => ({
        id: contributor.id,
        login: contributor.login,
        avatar_url: contributor.avatar_url,
        html_url: contributor.html_url,
        contributions: contributor.contributions,
        type: contributor.type,
      }))
    } catch (error) {
      console.error('Error fetching contributors:', error)
      throw new Error('Failed to fetch contributors')
    }
  }

  /**
   * Get repository statistics
   */
  async getRepositoryStats() {
    try {
      const [repoInfo, contributors, issues, pullRequests] = await Promise.all([
        this.getRepositoryInfo(),
        this.getContributors(),
        this.getIssues({ state: 'all', per_page: 1 }),
        this.getPullRequests({ state: 'all', per_page: 1 }),
      ])

      return {
        repository: repoInfo,
        contributors: {
          total: contributors.length,
          active: contributors.filter(c => c.contributions > 5).length,
          topContributors: contributors.slice(0, 10),
        },
        issues: {
          total: repoInfo.openIssues,
          open: await this.getIssueCount('open'),
          closed: await this.getIssueCount('closed'),
        },
        pullRequests: {
          open: await this.getPRCount('open'),
          closed: await this.getPRCount('closed'),
          merged: await this.getPRCount('closed', true),
        },
      }
    } catch (error) {
      console.error('Error fetching repository stats:', error)
      throw new Error('Failed to fetch repository statistics')
    }
  }

  /**
   * Search repository content
   */
  async searchCode(query: string, options: {
    filename?: string
    extension?: string
    path?: string
    per_page?: number
    page?: number
  } = {}) {
    try {
      let searchQuery = `${query} repo:${this.owner}/${this.repo}`
      
      if (options.filename) searchQuery += ` filename:${options.filename}`
      if (options.extension) searchQuery += ` extension:${options.extension}`
      if (options.path) searchQuery += ` path:${options.path}`

      const { data } = await this.octokit.rest.search.code({
        q: searchQuery,
        per_page: options.per_page || 30,
        page: options.page || 1,
      })

      return {
        total_count: data.total_count,
        items: data.items.map(item => ({
          name: item.name,
          path: item.path,
          sha: item.sha,
          url: item.url,
          git_url: item.git_url,
          html_url: item.html_url,
          repository: {
            name: item.repository.name,
            full_name: item.repository.full_name,
          },
        })),
      }
    } catch (error) {
      console.error('Error searching code:', error)
      throw new Error('Failed to search repository code')
    }
  }

  // Helper methods
  private async getIssueCount(state: 'open' | 'closed'): Promise<number> {
    try {
      const { data } = await this.octokit.rest.search.issuesAndPullRequests({
        q: `repo:${this.owner}/${this.repo} type:issue state:${state}`,
        per_page: 1,
      })
      return data.total_count
    } catch (error) {
      console.error(`Error fetching ${state} issue count:`, error)
      return 0
    }
  }

  private async getPRCount(state: 'open' | 'closed', merged?: boolean): Promise<number> {
    try {
      let query = `repo:${this.owner}/${this.repo} type:pr state:${state}`
      if (merged) query += ' is:merged'
      
      const { data } = await this.octokit.rest.search.issuesAndPullRequests({
        q: query,
        per_page: 1,
      })
      return data.total_count
    } catch (error) {
      console.error(`Error fetching ${state} PR count:`, error)
      return 0
    }
  }
}

export const githubService = new GitHubIntegrationService()
export default GitHubIntegrationService