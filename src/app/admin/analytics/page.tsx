'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import {
  Users,
  Target,
  TrendingUp,
  Award,
  MessageSquare,
  Bell,
  Activity,
  Calendar,
  RefreshCw
} from 'lucide-react'
import { PlatformMetrics } from '@/lib/analytics/service'

interface AnalyticsData {
  success: boolean
  data: PlatformMetrics
  type: string
}

export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState<PlatformMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchAnalytics = async () => {
    try {
      setRefreshing(true)
      const response = await fetch('/api/analytics?type=platform')
      const result: AnalyticsData = await response.json()
      
      if (!response.ok) {
        throw new Error(result.data?.toString() || 'Failed to fetch analytics')
      }

      setAnalytics(result.data)
      setError(null)
    } catch (err) {
      console.error('Analytics fetch error:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchAnalytics()
  }, [])

  if (loading) {
    return <AnalyticsLoadingSkeleton />
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Error Loading Analytics</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={fetchAnalytics} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-600 mb-4">No Analytics Data</h1>
          <Button onClick={fetchAnalytics} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Platform Analytics</h1>
          <p className="text-gray-600">Community Goals performance metrics and insights</p>
        </div>
        <Button 
          onClick={fetchAnalytics} 
          variant="outline" 
          disabled={refreshing}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
          <TabsTrigger value="community">Community</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Key Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <MetricCard
              title="Total Users"
              value={analytics.users.total}
              subtitle={`+${analytics.users.newThisWeek} this week`}
              icon={<Users className="h-5 w-5" />}
              trend={analytics.users.newThisWeek > 0 ? 'up' : 'neutral'}
            />
            <MetricCard
              title="Active Goals"
              value={analytics.goals.active}
              subtitle={`${analytics.goals.completionRate.toFixed(1)}% completion rate`}
              icon={<Target className="h-5 w-5" />}
              trend="up"
            />
            <MetricCard
              title="Today's Check-ins"
              value={analytics.engagement.checkInsToday}
              subtitle={`${analytics.engagement.averageCheckInsPerUser.toFixed(1)} avg per user`}
              icon={<Activity className="h-5 w-5" />}
              trend="up"
            />
            <MetricCard
              title="Active Groups"
              value={analytics.groups.activeGroups}
              subtitle={`${analytics.groups.averageSize.toFixed(1)} avg members`}
              icon={<Users className="h-5 w-5" />}
              trend="stable"
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* User Engagement */}
            <Card>
              <CardHeader>
                <CardTitle>User Engagement</CardTitle>
                <CardDescription>Active users and retention metrics</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Retention Rate</span>
                    <span>{analytics.users.retentionRate.toFixed(1)}%</span>
                  </div>
                  <Progress value={analytics.users.retentionRate} className="h-2" />
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Daily Active</p>
                    <p className="text-xl font-semibold">{analytics.users.activeToday}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Weekly Active</p>
                    <p className="text-xl font-semibold">{analytics.users.activeThisWeek}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Goal Categories */}
            <Card>
              <CardHeader>
                <CardTitle>Goal Categories</CardTitle>
                <CardDescription>Distribution of goal types</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics.goals.byCategory.slice(0, 5).map((category, index) => (
                    <div key={category.category} className="flex items-center justify-between">
                      <span className="text-sm font-medium">{category.category}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600">{category.count}</span>
                        <div className="w-16 h-2 bg-gray-200 rounded-full">
                          <div 
                            className="h-2 bg-blue-600 rounded-full" 
                            style={{ 
                              width: `${(category.count / analytics.goals.total) * 100}%` 
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Performers */}
          <Card>
            <CardHeader>
              <CardTitle>Top Performers</CardTitle>
              <CardDescription>Most active community members</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics.engagement.topPerformers.slice(0, 10).map((performer, index) => (
                  <div key={performer.userId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-sm font-semibold text-blue-600">
                        #{index + 1}
                      </div>
                      <span className="font-medium">{performer.name}</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span>{performer.streak} day streak</span>
                      <Badge variant="secondary">{performer.points} pts</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>User Growth</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-2xl font-bold">{analytics.users.total}</p>
                    <p className="text-sm text-gray-600">Total Users</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-green-600">+{analytics.users.newThisWeek}</p>
                    <p className="text-sm text-gray-600">New this week</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-blue-600">+{analytics.users.newThisMonth}</p>
                    <p className="text-sm text-gray-600">New this month</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Activity Levels</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-2xl font-bold">{analytics.users.activeToday}</p>
                    <p className="text-sm text-gray-600">Active Today</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold">{analytics.users.activeThisWeek}</p>
                    <p className="text-sm text-gray-600">Active This Week</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold">{analytics.users.retentionRate.toFixed(1)}%</p>
                    <p className="text-sm text-gray-600">Retention Rate</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Streak Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics.engagement.streakDistribution.map((streak) => (
                    <div key={streak.range} className="flex justify-between items-center">
                      <span className="text-sm">{streak.range}</span>
                      <span className="font-semibold">{streak.count}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="goals" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Total Goals</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analytics.goals.total}</p>
                <p className="text-sm text-gray-600">All time</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Active Goals</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-blue-600">{analytics.goals.active}</p>
                <p className="text-sm text-gray-600">Currently in progress</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Completed Goals</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-green-600">{analytics.goals.completed}</p>
                <p className="text-sm text-gray-600">Successfully achieved</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Completion Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-purple-600">{analytics.goals.completionRate.toFixed(1)}%</p>
                <p className="text-sm text-gray-600">Overall success rate</p>
              </CardContent>
            </Card>
          </div>

          {/* Framework Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Goal Frameworks</CardTitle>
              <CardDescription>Most popular goal-setting methodologies</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {analytics.goals.byFramework.map((framework) => (
                  <div key={framework.framework} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span className="font-medium">{framework.framework}</span>
                    <Badge variant="outline">{framework.count} goals</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="engagement" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Check-ins Today
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analytics.engagement.checkInsToday}</p>
                <p className="text-sm text-gray-600">+{analytics.engagement.checkInsThisWeek - analytics.engagement.checkInsToday} this week</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Weekly Check-ins
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analytics.engagement.checkInsThisWeek}</p>
                <p className="text-sm text-gray-600">Avg {analytics.engagement.averageCheckInsPerUser.toFixed(1)} per user</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Monthly Total
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analytics.engagement.checkInsThisMonth}</p>
                <p className="text-sm text-gray-600">Community engagement</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="community" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Total Groups</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analytics.groups.total}</p>
                <p className="text-sm text-gray-600">{analytics.groups.active} active</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Group Members</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analytics.groups.totalMembers}</p>
                <p className="text-sm text-gray-600">Avg {analytics.groups.averageSize} per group</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Active Challenges</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analytics.challenges.active}</p>
                <p className="text-sm text-gray-600">{analytics.challenges.total} total</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Notifications</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{analytics.notifications.sentToday}</p>
                <p className="text-sm text-gray-600">Sent today</p>
              </CardContent>
            </Card>
          </div>

          {/* Group Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Groups</CardTitle>
              <CardDescription>Groups with highest completion rates</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics.groups.groupCompletionRates.map((group, index) => (
                  <div key={group.groupId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-sm font-semibold text-green-600">
                        #{index + 1}
                      </div>
                      <span className="font-medium">{group.name}</span>
                    </div>
                    <Badge variant="secondary">{group.completionRate}%</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function MetricCard({ 
  title, 
  value, 
  subtitle, 
  icon, 
  trend 
}: { 
  title: string
  value: number
  subtitle: string
  icon: React.ReactNode
  trend: 'up' | 'down' | 'stable' | 'neutral'
}) {
  const trendColors = {
    up: 'text-green-600',
    down: 'text-red-600',
    stable: 'text-blue-600',
    neutral: 'text-gray-600'
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-2xl font-bold">{value.toLocaleString()}</p>
          </div>
          <div className="p-2 bg-blue-100 rounded-lg">
            {icon}
          </div>
        </div>
        <p className={`text-sm mt-2 ${trendColors[trend]}`}>
          {subtitle}
        </p>
      </CardContent>
    </Card>
  )
}

function AnalyticsLoadingSkeleton() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <Skeleton className="h-8 w-64 mb-2" />
        <Skeleton className="h-4 w-96" />
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-8 w-16 mb-2" />
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(2)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-4 w-48" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}