'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import Link from 'next/link'
import { 
  Calendar, 
  Clock, 
  Users, 
  Target, 
  Trophy,
  TrendingUp,
  Flame,
  CheckCircle,
  Star,
  Award,
  Timer,
  BarChart3,
  Crown,
  Medal,
  Zap
} from 'lucide-react'

interface SeasonData {
  id: string
  name: string
  description: string | null
  startDate: string
  endDate: string
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED'
}

interface SeasonStats {
  totalParticipants: number
  totalGroups: number
  activeGoals: number
  completedGoals: number
  totalCheckIns: number
  averageEngagement: number
  retentionRate: number
  topPerformers: Array<{
    userId: string
    name: string
    avatar?: string
    points: number
    streak: number
    goalsCompleted: number
  }>
}

interface UserProgress {
  goalsSet: number
  goalsCompleted: number
  checkInsTotal: number
  streakCurrent: number
  streakBest: number
  groupRank: number
  groupSize: number
  seasonRank: number
  totalParticipants: number
}

export default function SeasonDashboard() {
  const { data: session } = useSession()
  const [seasons, setSeasons] = useState<{ current: SeasonData | null; upcoming: SeasonData | null }>({
    current: null,
    upcoming: null
  })
  const [stats, setStats] = useState<SeasonStats | null>(null)
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    loadSeasonData()
  }, [])

  const loadSeasonData = async () => {
    try {
      setLoading(true)
      
      // Load current and upcoming seasons
      const seasonsResponse = await fetch('/api/seasons')
      const seasonsData = await seasonsResponse.json()
      
      if (seasonsResponse.ok) {
        setSeasons(seasonsData.data)
        
        // Load stats and progress for current season
        if (seasonsData.data.current) {
          const [statsResponse, progressResponse] = await Promise.all([
            fetch(`/api/seasons?action=stats&seasonId=${seasonsData.data.current.id}`),
            fetch(`/api/seasons?action=progress&seasonId=${seasonsData.data.current.id}`)
          ])
          
          if (statsResponse.ok) {
            const statsData = await statsResponse.json()
            setStats(statsData.data)
          }
          
          if (progressResponse.ok) {
            const progressData = await progressResponse.json()
            setUserProgress(progressData.data)
          }
        }
      }
    } catch (error) {
      console.error('Error loading season data:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getDaysRemaining = (endDate: string) => {
    const end = new Date(endDate)
    const now = new Date()
    const diffTime = end.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return Math.max(0, diffDays)
  }

  const getSeasonProgress = (startDate: string, endDate: string) => {
    const start = new Date(startDate).getTime()
    const end = new Date(endDate).getTime()
    const now = Date.now()
    
    if (now < start) return 0
    if (now > end) return 100
    
    return Math.round(((now - start) / (end - start)) * 100)
  }

  const getRankBadge = (rank: number, total: number) => {
    const percentile = (rank / total) * 100
    
    if (percentile <= 10) return { icon: Crown, color: 'text-yellow-600', label: 'Top 10%' }
    if (percentile <= 25) return { icon: Medal, color: 'text-gray-600', label: 'Top 25%' }
    if (percentile <= 50) return { icon: Award, color: 'text-orange-600', label: 'Top 50%' }
    return { icon: Target, color: 'text-blue-600', label: 'Participant' }
  }

  if (!session) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-600 mb-4">Season Dashboard</h1>
          <p className="text-gray-500">Please sign in to view your season progress.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-full mb-4" />
                  <Skeleton className="h-8 w-24" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const currentSeason = seasons.current
  const upcomingSeason = seasons.upcoming

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary/5">
      {/* Enhanced Header */}
      <div className="nav-modern border-b bg-background/80 backdrop-blur-xl">
        <div className="container py-6">
          <div className="space-y-3">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center shadow-lg">
                <Calendar className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold gradient-text">
                  Season Dashboard
                </h1>
                <p className="text-muted-foreground text-lg">
                  Track your progress through 90-day seasons and compete with others 🏁
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-8 max-w-6xl">

      {/* Enhanced Current Season Overview */}
      {currentSeason && (
        <Card className="modern-card border-0 shadow-lg overflow-hidden mb-8">
          <CardHeader className="pb-4 bg-gradient-to-r from-yellow-50 to-orange-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center">
                  <Trophy className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <CardTitle className="text-xl font-bold">{currentSeason.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Current Season • Active until {formatDate(currentSeason.endDate)}
                  </p>
                </div>
              </div>
              <Badge className="bg-green-100 text-green-700 border-green-200 px-3 py-1 font-medium">
                <Zap className="h-3 w-3 mr-1" />
                Active
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {/* Enhanced Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200/50 hover:shadow-md transition-all duration-300 group">
                <div className="text-2xl font-bold text-blue-600 group-hover:scale-105 transition-transform">
                  {getDaysRemaining(currentSeason.endDate)}
                </div>
                <div className="text-sm font-medium text-blue-700">Days Remaining</div>
              </div>
              
              <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-xl border border-green-200/50 hover:shadow-md transition-all duration-300 group">
                <div className="text-2xl font-bold text-green-600 group-hover:scale-105 transition-transform">
                  {getSeasonProgress(currentSeason.startDate, currentSeason.endDate)}%
                </div>
                <div className="text-sm font-medium text-green-700">Season Progress</div>
              </div>
              
              {stats && (
                <>
                  <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl border border-purple-200/50 hover:shadow-md transition-all duration-300 group">
                    <div className="text-2xl font-bold text-purple-600 group-hover:scale-105 transition-transform">
                      {stats.totalParticipants.toLocaleString()}
                    </div>
                    <div className="text-sm font-medium text-purple-700">Total Participants</div>
                  </div>
                  
                  <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl border border-orange-200/50 hover:shadow-md transition-all duration-300 group">
                    <div className="text-2xl font-bold text-orange-600 group-hover:scale-105 transition-transform">
                      {stats.totalGroups}
                    </div>
                    <div className="text-sm font-medium text-orange-700">Active Groups</div>
                  </div>
                </>
              )}
            </div>

            {/* Enhanced Season Progress Bar */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">Season Progress</span>
                <span className="font-bold text-primary">
                  {getSeasonProgress(currentSeason.startDate, currentSeason.endDate)}%
                </span>
              </div>
              <div className="progress-modern">
                <div 
                  className="progress-bar" 
                  style={{ width: `${getSeasonProgress(currentSeason.startDate, currentSeason.endDate)}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* No Active Season */}
      {!currentSeason && !upcomingSeason && (
        <Card className="mb-8">
          <CardContent className="p-8 text-center">
            <Clock className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Active Season</h2>
            <p className="text-gray-600 mb-4">
              There's currently no active season. Check back soon for the next 90-day challenge!
            </p>
          </CardContent>
        </Card>
      )}

      {/* Upcoming Season CTA */}
      {upcomingSeason && (
        <Card className="mb-8 border-blue-200 bg-blue-50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-blue-800 mb-1">{upcomingSeason.name}</h3>
                <p className="text-blue-600 text-sm">Starts {formatDate(upcomingSeason.startDate)}</p>
              </div>
              <Link href="/seasons/commit">
                <Button className="bg-blue-600 hover:bg-blue-700">
                  Register Now
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dashboard Tabs */}
      {currentSeason && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Your Progress</TabsTrigger>
            <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
            <TabsTrigger value="community">Community Stats</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {userProgress && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Goals Progress</p>
                        <p className="text-2xl font-bold">
                          {userProgress.goalsCompleted}/{userProgress.goalsSet}
                        </p>
                      </div>
                      <Target className="h-8 w-8 text-blue-600" />
                    </div>
                    <Progress 
                      value={userProgress.goalsSet > 0 ? (userProgress.goalsCompleted / userProgress.goalsSet) * 100 : 0} 
                      className="mt-3" 
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Current Streak</p>
                        <p className="text-2xl font-bold text-orange-600">{userProgress.streakCurrent}</p>
                      </div>
                      <Flame className="h-8 w-8 text-orange-600" />
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Best: {userProgress.streakBest} days
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Group Rank</p>
                        <p className="text-2xl font-bold text-green-600">
                          #{userProgress.groupRank}
                        </p>
                      </div>
                      <Users className="h-8 w-8 text-green-600" />
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      of {userProgress.groupSize} members
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Season Rank</p>
                        <div className="flex items-center gap-2">
                          <p className="text-2xl font-bold text-purple-600">
                            #{userProgress.seasonRank}
                          </p>
                          {(() => {
                            const rankInfo = getRankBadge(userProgress.seasonRank, userProgress.totalParticipants)
                            const RankIcon = rankInfo.icon
                            return <RankIcon className={`h-5 w-5 ${rankInfo.color}`} />
                          })()}
                        </div>
                      </div>
                      <Trophy className="h-8 w-8 text-purple-600" />
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      {getRankBadge(userProgress.seasonRank, userProgress.totalParticipants).label}
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Season Activity</CardTitle>
                <CardDescription>Your progress and milestones this season</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-medium text-green-800">Season Started</p>
                      <p className="text-sm text-green-600">You joined {currentSeason?.name}</p>
                    </div>
                  </div>
                  
                  {userProgress && userProgress.goalsCompleted > 0 && (
                    <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                      <Trophy className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium text-blue-800">Goals Completed</p>
                        <p className="text-sm text-blue-600">
                          {userProgress.goalsCompleted} goal{userProgress.goalsCompleted > 1 ? 's' : ''} achieved
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {userProgress && userProgress.streakCurrent >= 7 && (
                    <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg">
                      <Flame className="h-5 w-5 text-orange-600" />
                      <div>
                        <p className="font-medium text-orange-800">Streak Milestone</p>
                        <p className="text-sm text-orange-600">
                          {userProgress.streakCurrent} day streak maintained
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="leaderboard" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Top Performers This Season</CardTitle>
                <CardDescription>Community leaders making the most progress</CardDescription>
              </CardHeader>
              <CardContent>
                {stats?.topPerformers && stats.topPerformers.length > 0 ? (
                  <div className="space-y-4">
                    {stats.topPerformers.map((performer, index) => (
                      <div key={performer.userId} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                        <div className="text-center">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                            index === 0 ? 'bg-yellow-100 text-yellow-800' :
                            index === 1 ? 'bg-gray-100 text-gray-800' :
                            index === 2 ? 'bg-orange-100 text-orange-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {index + 1}
                          </div>
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{performer.name}</p>
                            {index < 3 && (
                              <Crown className={`h-4 w-4 ${
                                index === 0 ? 'text-yellow-600' :
                                index === 1 ? 'text-gray-600' :
                                'text-orange-600'
                              }`} />
                            )}
                          </div>
                          <div className="flex gap-4 text-sm text-gray-600">
                            <span>{performer.points} points</span>
                            <span>{performer.streak} day streak</span>
                            <span>{performer.goalsCompleted} goals completed</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">
                    Leaderboard will be available once the season is active.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="community" className="space-y-6">
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Active Goals</p>
                        <p className="text-2xl font-bold text-blue-600">{stats.activeGoals}</p>
                      </div>
                      <Target className="h-8 w-8 text-blue-600" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Completed Goals</p>
                        <p className="text-2xl font-bold text-green-600">{stats.completedGoals}</p>
                      </div>
                      <CheckCircle className="h-8 w-8 text-green-600" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total Check-ins</p>
                        <p className="text-2xl font-bold text-purple-600">{stats.totalCheckIns}</p>
                      </div>
                      <TrendingUp className="h-8 w-8 text-purple-600" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Retention Rate</p>
                        <p className="text-2xl font-bold text-orange-600">
                          {Math.round(stats.retentionRate * 100)}%
                        </p>
                      </div>
                      <BarChart3 className="h-8 w-8 text-orange-600" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Community Engagement</CardTitle>
                <CardDescription>How the community is performing this season</CardDescription>
              </CardHeader>
              <CardContent>
                {stats && (
                  <div className="space-y-6">
                    <div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span>Goal Completion Rate</span>
                        <span>{Math.round((stats.completedGoals / stats.activeGoals) * 100)}%</span>
                      </div>
                      <Progress value={(stats.completedGoals / stats.activeGoals) * 100} />
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span>Average Engagement</span>
                        <span>{stats.averageEngagement} check-ins per user</span>
                      </div>
                      <Progress value={Math.min(stats.averageEngagement * 10, 100)} />
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-6">
                      <div className="text-center p-4 bg-blue-50 rounded-lg">
                        <p className="text-2xl font-bold text-blue-600">{stats.totalGroups}</p>
                        <p className="text-sm text-blue-800">Active Groups</p>
                      </div>
                      <div className="text-center p-4 bg-green-50 rounded-lg">
                        <p className="text-2xl font-bold text-green-600">{stats.totalParticipants}</p>
                        <p className="text-sm text-green-800">Participants</p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
      </div>
    </div>
  )
}