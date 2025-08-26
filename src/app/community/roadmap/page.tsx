'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { 
  ThumbsUp, 
  ThumbsDown, 
  Plus, 
  GitBranch, 
  Star, 
  Users, 
  MessageSquare, 
  ExternalLink,
  Filter,
  Search,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Lightbulb,
  Github
} from 'lucide-react'

interface FeatureRequest {
  id: string
  title: string
  description: string
  category: string
  status: string
  priority: string
  votesCount: number
  commentsCount: number
  tags: string[]
  githubIssueNumber?: number
  githubUrl?: string
  submittedAt: string
  submitterName: string
  submitterAvatar?: string
  userVote?: 'UP' | 'DOWN' | null
}

interface GitHubStats {
  repository: {
    name: string
    description: string
    stars: number
    forks: number
    openIssues: number
  }
  contributors: {
    total: number
    active: number
  }
  issues: {
    open: number
    closed: number
  }
  pullRequests: {
    open: number
    closed: number
  }
}

export default function CommunityRoadmapPage() {
  const { data: session } = useSession()
  const [featureRequests, setFeatureRequests] = useState<FeatureRequest[]>([])
  const [githubStats, setGithubStats] = useState<GitHubStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    priority: '',
    search: '',
    sortBy: 'votes'
  })

  // New feature request form state
  const [newRequest, setNewRequest] = useState({
    title: '',
    description: '',
    category: 'FEATURE',
    priority: 'MEDIUM',
    tags: '',
    createGithubIssue: false
  })

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    try {
      setLoading(true)
      
      // Load feature requests and GitHub stats in parallel
      const [requestsResponse, statsResponse] = await Promise.all([
        fetch(`/api/github/feature-requests?${new URLSearchParams({
          ...filters,
          page: '1',
          limit: '50'
        })}`),
        fetch('/api/github/repository?include=stats')
      ])

      if (requestsResponse.ok) {
        const requestsData = await requestsResponse.json()
        setFeatureRequests(requestsData.data || [])
      }

      if (statsResponse.ok) {
        const statsData = await statsResponse.json()
        setGithubStats(statsData.data.stats || null)
      }
    } catch (error) {
      console.error('Error loading roadmap data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleVote = async (featureRequestId: string, voteType: 'UP' | 'DOWN') => {
    if (!session) return

    try {
      const response = await fetch('/api/github/feature-requests/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featureRequestId, voteType })
      })

      if (response.ok) {
        const result = await response.json()
        
        // Update the feature request in state
        setFeatureRequests(prev => prev.map(request => 
          request.id === featureRequestId
            ? {
                ...request,
                votesCount: result.data.voteStats.netVotes,
                userVote: result.data.userVote
              }
            : request
        ))
      }
    } catch (error) {
      console.error('Error voting:', error)
    }
  }

  const handleSubmitRequest = async () => {
    if (!session || !newRequest.title || !newRequest.description) return

    try {
      setSubmitting(true)
      
      const response = await fetch('/api/github/feature-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newRequest,
          tags: newRequest.tags.split(',').map(tag => tag.trim()).filter(Boolean)
        })
      })

      if (response.ok) {
        const result = await response.json()
        setFeatureRequests(prev => [result.data, ...prev])
        
        // Reset form
        setNewRequest({
          title: '',
          description: '',
          category: 'FEATURE',
          priority: 'MEDIUM',
          tags: '',
          createGithubIssue: false
        })
      }
    } catch (error) {
      console.error('Error submitting feature request:', error)
    } finally {
      setSubmitting(false)
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return 'bg-red-100 text-red-800 border-red-200'
      case 'HIGH': return 'bg-orange-100 text-orange-800 border-orange-200'
      case 'MEDIUM': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'LOW': return 'bg-gray-100 text-gray-800 border-gray-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-800'
      case 'IN_DEVELOPMENT': return 'bg-purple-100 text-purple-800'
      case 'ACCEPTED': return 'bg-blue-100 text-blue-800'
      case 'UNDER_REVIEW': return 'bg-yellow-100 text-yellow-800'
      case 'REJECTED': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'FEATURE': return <Lightbulb className="h-4 w-4" />
      case 'ENHANCEMENT': return <TrendingUp className="h-4 w-4" />
      case 'BUG_FIX': return <AlertCircle className="h-4 w-4" />
      case 'DOCUMENTATION': return <MessageSquare className="h-4 w-4" />
      default: return <Lightbulb className="h-4 w-4" />
    }
  }

  if (!session) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-600 mb-4">Community Roadmap</h1>
          <p className="text-gray-500">Please sign in to view and contribute to the community roadmap.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Community Roadmap</h1>
            <p className="text-gray-600">Shape the future of Community Goals through collaboration</p>
          </div>
          
          <Dialog>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Submit Request
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[525px]">
              <DialogHeader>
                <DialogTitle>Submit Feature Request</DialogTitle>
                <DialogDescription>
                  Share your ideas to help improve Community Goals for everyone.
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={newRequest.title}
                    onChange={(e) => setNewRequest(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Brief description of your request"
                  />
                </div>
                
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={newRequest.description}
                    onChange={(e) => setNewRequest(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Detailed explanation of what you'd like to see..."
                    rows={4}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={newRequest.category}
                      onValueChange={(value) => setNewRequest(prev => ({ ...prev, category: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="FEATURE">New Feature</SelectItem>
                        <SelectItem value="ENHANCEMENT">Enhancement</SelectItem>
                        <SelectItem value="BUG_FIX">Bug Fix</SelectItem>
                        <SelectItem value="DOCUMENTATION">Documentation</SelectItem>
                        <SelectItem value="UI_UX">UI/UX Improvement</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="priority">Priority</Label>
                    <Select
                      value={newRequest.priority}
                      onValueChange={(value) => setNewRequest(prev => ({ ...prev, priority: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="LOW">Low</SelectItem>
                        <SelectItem value="MEDIUM">Medium</SelectItem>
                        <SelectItem value="HIGH">High</SelectItem>
                        <SelectItem value="CRITICAL">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="tags">Tags (comma-separated)</Label>
                  <Input
                    id="tags"
                    value={newRequest.tags}
                    onChange={(e) => setNewRequest(prev => ({ ...prev, tags: e.target.value }))}
                    placeholder="mobile, analytics, gamification"
                  />
                </div>
                
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="createGithubIssue"
                    checked={newRequest.createGithubIssue}
                    onChange={(e) => setNewRequest(prev => ({ ...prev, createGithubIssue: e.target.checked }))}
                    className="rounded border-gray-300"
                  />
                  <Label htmlFor="createGithubIssue" className="text-sm">
                    Create GitHub issue for technical tracking
                  </Label>
                </div>
                
                <div className="flex justify-end space-x-2 pt-4">
                  <DialogTrigger asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogTrigger>
                  <Button 
                    onClick={handleSubmitRequest}
                    disabled={submitting || !newRequest.title || !newRequest.description}
                  >
                    {submitting ? 'Submitting...' : 'Submit Request'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="requests" className="space-y-6">
        <TabsList>
          <TabsTrigger value="requests">Feature Requests</TabsTrigger>
          <TabsTrigger value="roadmap">Development Roadmap</TabsTrigger>
          <TabsTrigger value="stats">GitHub Stats</TabsTrigger>
        </TabsList>

        <TabsContent value="requests" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search requests..."
                    value={filters.search}
                    onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                    className="pl-10"
                  />
                </div>
                
                <Select
                  value={filters.status}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Status</SelectItem>
                    <SelectItem value="SUBMITTED">Submitted</SelectItem>
                    <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                    <SelectItem value="ACCEPTED">Accepted</SelectItem>
                    <SelectItem value="IN_DEVELOPMENT">In Development</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select
                  value={filters.category}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Categories</SelectItem>
                    <SelectItem value="FEATURE">Feature</SelectItem>
                    <SelectItem value="ENHANCEMENT">Enhancement</SelectItem>
                    <SelectItem value="BUG_FIX">Bug Fix</SelectItem>
                    <SelectItem value="DOCUMENTATION">Documentation</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select
                  value={filters.priority}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, priority: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All Priorities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Priorities</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="CRITICAL">Critical</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select
                  value={filters.sortBy}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, sortBy: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="votes">Most Voted</SelectItem>
                    <SelectItem value="recent">Most Recent</SelectItem>
                    <SelectItem value="oldest">Oldest First</SelectItem>
                    <SelectItem value="priority">By Priority</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Feature Requests List */}
          <div className="space-y-4">
            {loading ? (
              [...Array(5)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-6 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-full mb-4" />
                    <div className="flex space-x-2">
                      <Skeleton className="h-6 w-16" />
                      <Skeleton className="h-6 w-20" />
                      <Skeleton className="h-6 w-14" />
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              featureRequests.map((request) => (
                <Card key={request.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {getCategoryIcon(request.category)}
                          <h3 className="text-lg font-semibold">{request.title}</h3>
                          {request.githubIssueNumber && (
                            <Badge variant="outline" className="flex items-center gap-1">
                              <Github className="h-3 w-3" />
                              #{request.githubIssueNumber}
                            </Badge>
                          )}
                        </div>
                        
                        <p className="text-gray-600 mb-4 line-clamp-2">{request.description}</p>
                        
                        <div className="flex items-center gap-2 mb-4">
                          <Badge className={getStatusColor(request.status)}>
                            {request.status.replace('_', ' ')}
                          </Badge>
                          <Badge variant="outline" className={getPriorityColor(request.priority)}>
                            {request.priority}
                          </Badge>
                          <Badge variant="outline">
                            {request.category.replace('_', ' ')}
                          </Badge>
                          {request.tags.map(tag => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                        
                        <div className="flex items-center justify-between text-sm text-gray-500">
                          <div className="flex items-center gap-4">
                            <span>By {request.submitterName}</span>
                            <span>{new Date(request.submittedAt).toLocaleDateString()}</span>
                            <div className="flex items-center gap-1">
                              <MessageSquare className="h-4 w-4" />
                              {request.commentsCount}
                            </div>
                          </div>
                          
                          {request.githubUrl && (
                            <a
                              href={request.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 text-blue-600 hover:text-blue-800"
                            >
                              <ExternalLink className="h-4 w-4" />
                              View on GitHub
                            </a>
                          )}
                        </div>
                      </div>
                      
                      {/* Voting Section */}
                      <div className="flex flex-col items-center gap-2 ml-6">
                        <Button
                          variant={request.userVote === 'UP' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => handleVote(request.id, 'UP')}
                          className="p-2"
                        >
                          <ThumbsUp className="h-4 w-4" />
                        </Button>
                        
                        <span className="font-semibold text-lg">{request.votesCount}</span>
                        
                        <Button
                          variant={request.userVote === 'DOWN' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => handleVote(request.id, 'DOWN')}
                          className="p-2"
                        >
                          <ThumbsDown className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="roadmap" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Development Roadmap</CardTitle>
              <CardDescription>
                Our planned development timeline based on community feedback and technical priorities.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold text-green-600 mb-2">🚀 Recently Completed</h4>
                  <ul className="space-y-2 text-sm">
                    <li>✅ Admin Analytics Dashboard</li>
                    <li>✅ Comprehensive Testing Framework</li>
                    <li>✅ GitHub Integration & Community Voting</li>
                  </ul>
                </div>
                
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold text-blue-600 mb-2">🔄 In Progress (Current Quarter)</h4>
                  <ul className="space-y-2 text-sm">
                    <li>🔄 Privacy Controls & Data Management</li>
                    <li>🔄 Season Management System</li>
                    <li>🔄 Performance Optimization & PWA</li>
                  </ul>
                </div>
                
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold text-orange-600 mb-2">📋 Planned (Next Quarter)</h4>
                  <ul className="space-y-2 text-sm">
                    <li>📋 Advanced AI Goal Coaching</li>
                    <li>📋 Social Media Integration</li>
                    <li>📋 Advanced Analytics & Insights</li>
                    <li>📋 Marketplace for Goal Templates</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stats" className="space-y-6">
          {githubStats ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">GitHub Stars</p>
                      <p className="text-2xl font-bold">{githubStats.repository.stars.toLocaleString()}</p>
                    </div>
                    <Star className="h-8 w-8 text-yellow-500" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Contributors</p>
                      <p className="text-2xl font-bold">{githubStats.contributors.total}</p>
                    </div>
                    <Users className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Open Issues</p>
                      <p className="text-2xl font-bold">{githubStats.issues.open}</p>
                    </div>
                    <AlertCircle className="h-8 w-8 text-orange-500" />
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Pull Requests</p>
                      <p className="text-2xl font-bold">{githubStats.pullRequests.open}</p>
                    </div>
                    <GitBranch className="h-8 w-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="pt-6">
                    <Skeleton className="h-16 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}