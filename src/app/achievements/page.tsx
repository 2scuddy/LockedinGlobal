"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UserProfileCard } from "@/components/gamification/user-profile-card"
import { Leaderboard } from "@/components/gamification/leaderboard"
import { BadgeCollection } from "@/components/gamification/badge-collection"
import {
  Trophy,
  Star,
  Award,
  TrendingUp,
  Target,
  Flame,
  Users,
  Crown,
  Zap,
  Gift,
  RefreshCw
} from "lucide-react"

interface RecentActivity {
  id: string
  type: 'badge_earned' | 'level_up' | 'streak_milestone' | 'challenge_won'
  title: string
  description: string
  points: number
  timestamp: Date
  icon: string
}

interface Achievement {
  id: string
  name: string
  description: string
  icon: string
  points: number
  unlockedAt: Date
  rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY'
}

export default function GamificationPage() {
  const { data: session } = useSession()
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadGamificationData()
  }, [])

  const loadGamificationData = async () => {
    try {
      setLoading(true)
      
      // In a real implementation, these would be separate API calls
      // For now, using mock data
      
      const mockActivity: RecentActivity[] = [
        {
          id: '1',
          type: 'badge_earned',
          title: 'Month Master Badge Earned!',
          description: 'Maintained a 30-day streak',
          points: 500,
          timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          icon: '💪'
        },
        {
          id: '2',
          type: 'level_up',
          title: 'Level Up!',
          description: 'Reached Level 15',
          points: 1500,
          timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
          icon: '⭐'
        },
        {
          id: '3',
          type: 'streak_milestone',
          title: 'Streak Milestone',
          description: 'Reached 25-day streak',
          points: 250,
          timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          icon: '🔥'
        }
      ]
      
      const mockAchievements: Achievement[] = [
        {
          id: '1',
          name: 'Goal Crusher',
          description: 'Complete 10 goals',
          icon: '🏆',
          points: 2500,
          unlockedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          rarity: 'RARE'
        },
        {
          id: '2',
          name: 'Consistency King',
          description: 'Maintain a 30-day streak',
          icon: '👑',
          points: 500,
          unlockedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
          rarity: 'UNCOMMON'
        }
      ]
      
      setRecentActivity(mockActivity)
      setAchievements(mockAchievements)
      
    } catch (error) {
      console.error('Error loading gamification data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getActivityTypeColor = (type: string) => {
    switch (type) {
      case 'badge_earned': return 'text-purple-600'
      case 'level_up': return 'text-blue-600'
      case 'streak_milestone': return 'text-orange-600'
      case 'challenge_won': return 'text-green-600'
      default: return 'text-gray-600'
    }
  }

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'COMMON': return 'border-gray-300 bg-gray-50'
      case 'UNCOMMON': return 'border-green-300 bg-green-50'
      case 'RARE': return 'border-blue-300 bg-blue-50'
      case 'EPIC': return 'border-purple-300 bg-purple-50'
      case 'LEGENDARY': return 'border-yellow-300 bg-yellow-50'
      default: return 'border-gray-300 bg-gray-50'
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          <div className="text-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">Loading your achievements...</p>
          </div>
          
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-2 bg-gray-200 rounded w-full"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary/5">
      {/* Enhanced Header */}
      <div className="nav-modern border-b bg-background/80 backdrop-blur-xl">
        <div className="container py-6">
          <div className="flex items-center justify-between">
            <div className="space-y-3">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center shadow-lg">
                  <Trophy className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl md:text-4xl font-bold gradient-text">
                    Achievements & Rewards
                  </h1>
                  <p className="text-muted-foreground text-lg">
                    Track your progress, earn badges, and climb the leaderboards ✨
                  </p>
                </div>
              </div>
            </div>
            <Button onClick={loadGamificationData} className="shadow-lg hover:shadow-xl transition-all duration-300">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container py-8 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Enhanced Left Column - Profile and Activity */}
        <div className="space-y-8">
          {/* Enhanced User Profile Card */}
          <Card className="modern-card border-0 shadow-lg overflow-hidden">
            <CardHeader className="pb-4 bg-gradient-to-r from-primary/10 to-blue-600/10">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Star className="h-5 w-5 text-primary" />
                </div>
                <CardTitle className="text-xl font-bold">Your Profile</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <UserProfileCard />
            </CardContent>
          </Card>

          {/* Enhanced Recent Activity */}
          <Card className="modern-card border-0 shadow-lg overflow-hidden">
            <CardHeader className="pb-4 bg-gradient-to-r from-green-50 to-blue-50">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
                  <Zap className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <CardTitle className="text-xl font-bold">Recent Activity</CardTitle>
                  <p className="text-sm text-muted-foreground">Your latest achievements</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {recentActivity.length > 0 ? (
                <div className="space-y-4">
                  {recentActivity.map((activity) => (
                    <div key={activity.id} className="group p-4 rounded-xl border border-border/50 bg-gradient-to-r from-background to-muted/30 hover:shadow-md hover:border-primary/30 transition-all duration-300">
                      <div className="flex items-start space-x-4">
                        <div className="text-3xl">{activity.icon}</div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors mb-1">
                            {activity.title}
                          </h4>
                          <p className="text-sm text-muted-foreground mb-3">{activity.description}</p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <Badge className={`${getActivityTypeColor(activity.type)} bg-current/10 border-current/20 font-medium`}>
                                +{activity.points} pts
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {activity.timestamp.toLocaleDateString()}
                              </span>
                            </div>
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="ghost" size="sm" className="h-8 px-3 text-xs">
                                View →
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                    <Star className="h-8 w-8 text-green-600" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No Recent Activity</h3>
                  <p className="text-muted-foreground">Complete goals and challenges to see your achievements here!</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Enhanced Quick Stats */}
          <Card className="modern-card border-0 shadow-lg overflow-hidden">
            <CardHeader className="pb-4 bg-gradient-to-r from-yellow-50 to-orange-50">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center">
                  <Target className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <CardTitle className="text-xl font-bold">Quick Stats</CardTitle>
                  <p className="text-sm text-muted-foreground">Your progress overview</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200/50 hover:shadow-md transition-all duration-300 group">
                  <div className="text-2xl font-bold text-blue-600 group-hover:scale-105 transition-transform">12,540</div>
                  <div className="text-xs font-medium text-blue-700">Total Points</div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-xl border border-green-200/50 hover:shadow-md transition-all duration-300 group">
                  <div className="text-2xl font-bold text-green-600 group-hover:scale-105 transition-transform">23</div>
                  <div className="text-xs font-medium text-green-700">Day Streak</div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl border border-purple-200/50 hover:shadow-md transition-all duration-300 group">
                  <div className="text-2xl font-bold text-purple-600 group-hover:scale-105 transition-transform">14</div>
                  <div className="text-xs font-medium text-purple-700">Badges</div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl border border-orange-200/50 hover:shadow-md transition-all duration-300 group">
                  <div className="text-2xl font-bold text-orange-600 group-hover:scale-105 transition-transform">42</div>
                  <div className="text-xs font-medium text-orange-700">Rank</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Right Columns - Tabs Content */}
        <div className="lg:col-span-2">
          <Card className="modern-card border-0 shadow-lg overflow-hidden">
            <CardHeader className="pb-0 bg-gradient-to-r from-indigo-50 to-purple-50">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
                  <Trophy className="h-5 w-5 text-indigo-600" />
                </div>
                <div>
                  <CardTitle className="text-xl font-bold">Competition & Rewards</CardTitle>
                  <p className="text-sm text-muted-foreground">Leaderboards, badges, and achievements</p>
                </div>
              </div>
              
              {/* Enhanced Tab Navigation */}
              <div className="bg-background/80 backdrop-blur-sm border border-border/50 rounded-xl p-1 shadow-sm">
                <div className="grid grid-cols-3 gap-1">
                  <button className="flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium transition-all duration-200 bg-primary text-primary-foreground shadow-sm">
                    <TrendingUp className="h-4 w-4" />
                    <span className="hidden sm:inline">Leaderboard</span>
                    <span className="sm:hidden">Rank</span>
                  </button>
                  <button className="flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium transition-all duration-200 text-muted-foreground hover:text-foreground hover:bg-muted/50">
                    <Award className="h-4 w-4" />
                    <span className="hidden sm:inline">Badges</span>
                    <span className="sm:hidden">Badges</span>
                  </button>
                  <button className="flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium transition-all duration-200 text-muted-foreground hover:text-foreground hover:bg-muted/50">
                    <Crown className="h-4 w-4" />
                    <span className="hidden sm:inline">Achievements</span>
                    <span className="sm:hidden">Awards</span>
                  </button>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="pt-6">
              <Tabs defaultValue="leaderboard" className="space-y-6">
                <TabsList className="hidden">
                  <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
                  <TabsTrigger value="badges">Badges</TabsTrigger>
                  <TabsTrigger value="achievements">Achievements</TabsTrigger>
                </TabsList>

                <TabsContent value="leaderboard">
                  <Leaderboard />
                </TabsContent>

                <TabsContent value="badges">
                  <BadgeCollection />
                </TabsContent>

                <TabsContent value="achievements" className="space-y-6">
                  {/* Enhanced Recent Achievements */}
                  <div className="space-y-6">
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center space-x-2">
                        <Trophy className="h-5 w-5 text-yellow-600" />
                        <span>Recent Achievements</span>
                      </h3>
                      
                      {achievements.length > 0 ? (
                        <div className="space-y-4">
                          {achievements.map((achievement) => (
                            <div
                              key={achievement.id}
                              className={`group p-6 rounded-xl border-2 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 ${getRarityColor(achievement.rarity)}`}
                            >
                              <div className="flex items-center gap-6">
                                <div className="text-5xl group-hover:scale-110 transition-transform">{achievement.icon}</div>
                                <div className="flex-1">
                                  <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">{achievement.name}</h3>
                                  <p className="text-muted-foreground mb-4 leading-relaxed">
                                    {achievement.description}
                                  </p>
                                  <div className="flex items-center gap-3">
                                    <Badge className="bg-primary/10 text-primary border-primary/20 px-3 py-1 font-medium">
                                      +{achievement.points} points
                                    </Badge>
                                    <Badge variant="outline" className="capitalize px-3 py-1 font-medium">
                                      {achievement.rarity.toLowerCase()}
                                    </Badge>
                                    <span className="text-sm text-muted-foreground">
                                      {achievement.unlockedAt.toLocaleDateString()}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-16">
                          <div className="w-20 h-20 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-6">
                            <Crown className="h-10 w-10 text-yellow-600" />
                          </div>
                          <h3 className="text-2xl font-bold mb-3">No Achievements Yet</h3>
                          <p className="text-muted-foreground text-lg max-w-md mx-auto">
                            Complete goals and maintain streaks to unlock your first achievement!
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Enhanced Achievement Categories */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center space-x-2">
                        <Gift className="h-5 w-5 text-purple-600" />
                        <span>Achievement Categories</span>
                      </h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="group p-6 border border-border/50 rounded-xl bg-gradient-to-br from-orange-50 to-red-50 hover:shadow-lg hover:border-orange-300 transition-all duration-300">
                          <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Flame className="h-6 w-6 text-orange-600" />
                            </div>
                            <h3 className="text-lg font-bold group-hover:text-orange-700 transition-colors">Streak Master</h3>
                          </div>
                          <p className="text-muted-foreground mb-4 leading-relaxed">
                            Maintain consistent daily check-ins and build powerful habits
                          </p>
                          <div className="flex items-center justify-between">
                            <div className="text-sm">
                              <span className="text-green-600 font-semibold">2 unlocked</span> •{' '}
                              <span className="text-muted-foreground">3 remaining</span>
                            </div>
                            <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                              View →
                            </Button>
                          </div>
                        </div>

                        <div className="group p-6 border border-border/50 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 hover:shadow-lg hover:border-blue-300 transition-all duration-300">
                          <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Target className="h-6 w-6 text-blue-600" />
                            </div>
                            <h3 className="text-lg font-bold group-hover:text-blue-700 transition-colors">Goal Achiever</h3>
                          </div>
                          <p className="text-muted-foreground mb-4 leading-relaxed">
                            Complete goals and reach important milestones in your journey
                          </p>
                          <div className="flex items-center justify-between">
                            <div className="text-sm">
                              <span className="text-green-600 font-semibold">1 unlocked</span> •{' '}
                              <span className="text-muted-foreground">4 remaining</span>
                            </div>
                            <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                              View →
                            </Button>
                          </div>
                        </div>

                        <div className="group p-6 border border-border/50 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 hover:shadow-lg hover:border-purple-300 transition-all duration-300">
                          <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Users className="h-6 w-6 text-purple-600" />
                            </div>
                            <h3 className="text-lg font-bold group-hover:text-purple-700 transition-colors">Community Helper</h3>
                          </div>
                          <p className="text-muted-foreground mb-4 leading-relaxed">
                            Support and encourage others in their goal-achieving journey
                          </p>
                          <div className="flex items-center justify-between">
                            <div className="text-sm">
                              <span className="text-muted-foreground font-semibold">0 unlocked</span> •{' '}
                              <span className="text-muted-foreground">3 remaining</span>
                            </div>
                            <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                              View →
                            </Button>
                          </div>
                        </div>

                        <div className="group p-6 border border-border/50 rounded-xl bg-gradient-to-br from-yellow-50 to-orange-50 hover:shadow-lg hover:border-yellow-300 transition-all duration-300">
                          <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-xl bg-yellow-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <Crown className="h-6 w-6 text-yellow-600" />
                            </div>
                            <h3 className="text-lg font-bold group-hover:text-yellow-700 transition-colors">Special Events</h3>
                          </div>
                          <p className="text-muted-foreground mb-4 leading-relaxed">
                            Limited time and exclusive achievements for special occasions
                          </p>
                          <div className="flex items-center justify-between">
                            <div className="text-sm">
                              <span className="text-muted-foreground font-semibold">0 unlocked</span> •{' '}
                              <span className="text-muted-foreground">2 remaining</span>
                            </div>
                            <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                              View →
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
        
        {/* Enhanced Bottom CTA */}
        <Card className="modern-card border-0 shadow-lg overflow-hidden mt-8">
          <CardContent className="p-8 bg-gradient-to-r from-primary/5 to-blue-600/5">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                <Zap className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-2xl font-bold mb-3">Keep Building Momentum! 🚀</h3>
              <p className="text-muted-foreground text-lg mb-8 max-w-2xl mx-auto leading-relaxed">
                Every check-in, completed task, and goal brings you closer to new achievements.
                Your consistency today shapes your success tomorrow.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-4">
                <Button size="lg" className="shadow-lg hover:shadow-xl transition-all duration-300">
                  <Target className="h-5 w-5 mr-2" />
                  Check In Today
                </Button>
                <Button size="lg" variant="outline" className="border-2 hover:bg-primary/5">
                  <Award className="h-5 w-5 mr-2" />
                  View Progress
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  )
}