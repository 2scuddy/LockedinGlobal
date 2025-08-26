"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AccountabilityWall } from "@/components/community/accountability-wall"
import { GroupChallenges } from "@/components/community/group-challenges"
import { CommunityVoting } from "@/components/community/community-voting"
import { 
  Users, 
  Trophy, 
  Vote, 
  MessageSquare, 
  TrendingUp,
  Target,
  Calendar,
  Award
} from "lucide-react"

interface CommunityStats {
  totalMembers: number
  activeChallenges: number
  activeVotes: number
  todayCheckIns: number
  thisWeekCheckIns: number
  totalPoints: number
  userRank: number
  streakDays: number
}

interface UserGroup {
  id: string
  name: string
  memberCount: number
  maxSize: number
  status: string
}

export default function CommunityPage() {
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState("accountability")
  const [stats, setStats] = useState<CommunityStats | null>(null)
  const [userGroups, setUserGroups] = useState<UserGroup[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (session?.user) {
      loadCommunityStats()
      loadUserGroups()
    }
  }, [session])

  const loadCommunityStats = async () => {
    try {
      // TODO: Replace with actual API call to get community stats
      // For now, using mock data
      const mockStats: CommunityStats = {
        totalMembers: 1247,
        activeChallenges: 8,
        activeVotes: 3,
        todayCheckIns: 156,
        thisWeekCheckIns: 892,
        totalPoints: 2450,
        userRank: 23,
        streakDays: 12
      }
      
      setStats(mockStats)
    } catch (error) {
      console.error('Error loading community stats:', error)
    }
  }

  const loadUserGroups = async () => {
    try {
      // TODO: Replace with actual API call to get user's groups
      // For now, using mock data
      const mockGroups: UserGroup[] = [
        {
          id: '1',
          name: 'Fitness Warriors',
          memberCount: 4,
          maxSize: 5,
          status: 'ACTIVE'
        },
        {
          id: '2',
          name: 'Career Builders',
          memberCount: 3,
          maxSize: 4,
          status: 'ACTIVE'
        }
      ]
      
      setUserGroups(mockGroups)
    } catch (error) {
      console.error('Error loading user groups:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!session) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-12 text-center">
            <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Join the Community</h3>
            <p className="text-muted-foreground mb-6">
              Sign in to connect with others, participate in challenges, and share your journey.
            </p>
            <Button>Sign In</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary/5">
      {/* Enhanced Header */}
      <div className="nav-modern border-b bg-background/80 backdrop-blur-xl">
        <div className="container py-6">
          <div className="space-y-3">
            <h1 className="text-3xl md:text-4xl font-bold gradient-text">
              Community Hub
            </h1>
            <p className="text-muted-foreground text-lg">
              Connect with others, share your progress, and achieve goals together 🌟
            </p>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-8">
        {/* Enhanced Community Stats Overview */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            <Card className="modern-card border-0 shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xl font-bold text-blue-600">{stats.totalMembers.toLocaleString()}</div>
                    <div className="text-xs text-muted-foreground font-medium">Members</div>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                    <Users className="h-4 w-4 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="modern-card border-0 shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xl font-bold text-yellow-600">{stats.activeChallenges}</div>
                    <div className="text-xs text-muted-foreground font-medium">Challenges</div>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-yellow-100 flex items-center justify-center">
                    <Trophy className="h-4 w-4 text-yellow-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="modern-card border-0 shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xl font-bold text-purple-600">{stats.activeVotes}</div>
                    <div className="text-xs text-muted-foreground font-medium">Active Votes</div>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                    <Vote className="h-4 w-4 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="modern-card border-0 shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xl font-bold text-green-600">{stats.todayCheckIns}</div>
                    <div className="text-xs text-muted-foreground font-medium">Today's Check-ins</div>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                    <MessageSquare className="h-4 w-4 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="modern-card border-0 shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xl font-bold text-orange-600">{stats.thisWeekCheckIns}</div>
                    <div className="text-xs text-muted-foreground font-medium">This Week</div>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center">
                    <Calendar className="h-4 w-4 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="modern-card border-0 shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xl font-bold text-indigo-600">{stats.totalPoints.toLocaleString()}</div>
                    <div className="text-xs text-muted-foreground font-medium">Your Points</div>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                    <Award className="h-4 w-4 text-indigo-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="modern-card border-0 shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xl font-bold text-pink-600">#{stats.userRank}</div>
                    <div className="text-xs text-muted-foreground font-medium">Your Rank</div>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-pink-100 flex items-center justify-center">
                    <TrendingUp className="h-4 w-4 text-pink-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="modern-card border-0 shadow-md">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xl font-bold text-red-600">{stats.streakDays}</div>
                    <div className="text-xs text-muted-foreground font-medium">Day Streak</div>
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center">
                    <Target className="h-4 w-4 text-red-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Enhanced Tabs Navigation */}
        <div className="space-y-6">
          {/* Enhanced User's Groups Quick Access */}
          {userGroups.length > 0 && (
            <Card className="modern-card border-0 shadow-lg overflow-hidden mb-8">
              <CardHeader className="pb-4 bg-gradient-to-r from-indigo-50 to-purple-50">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
                    <Users className="h-5 w-5 text-indigo-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold">Your Groups</CardTitle>
                    <p className="text-sm text-muted-foreground">Your accountability communities</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {userGroups.map((group) => (
                    <div key={group.id} className="group p-4 rounded-xl border border-border/50 bg-gradient-to-br from-background to-muted/30 hover:shadow-lg hover:border-primary/30 transition-all duration-300 cursor-pointer">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">{group.name}</h3>
                        <Badge className="bg-green-100 text-green-700 border-green-200 hover:bg-green-200 transition-colors">
                          {group.status}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Users className="h-4 w-4 mr-2" />
                          {group.memberCount}/{group.maxSize} members
                        </div>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button size="sm" variant="ghost" className="h-8 px-3">
                            View →
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Enhanced Tabs Navigation */}
          <div className="bg-background/80 backdrop-blur-sm border border-border/50 rounded-2xl p-2 shadow-sm mb-8">
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setActiveTab('accountability')}
                className={`flex items-center justify-center space-x-2 py-3 px-4 rounded-xl font-medium transition-all duration-200 ${
                  activeTab === 'accountability'
                    ? 'bg-primary text-primary-foreground shadow-lg scale-[0.98]'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                <MessageSquare className="h-4 w-4" />
                <span className="hidden sm:inline">Accountability</span>
                <span className="sm:hidden">Wall</span>
              </button>
              <button
                onClick={() => setActiveTab('challenges')}
                className={`flex items-center justify-center space-x-2 py-3 px-4 rounded-xl font-medium transition-all duration-200 ${
                  activeTab === 'challenges'
                    ? 'bg-primary text-primary-foreground shadow-lg scale-[0.98]'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                <Trophy className="h-4 w-4" />
                <span className="hidden sm:inline">Challenges</span>
                <span className="sm:hidden">Compete</span>
              </button>
              <button
                onClick={() => setActiveTab('voting')}
                className={`flex items-center justify-center space-x-2 py-3 px-4 rounded-xl font-medium transition-all duration-200 ${
                  activeTab === 'voting'
                    ? 'bg-primary text-primary-foreground shadow-lg scale-[0.98]'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                <Vote className="h-4 w-4" />
                <span className="hidden sm:inline">Voting</span>
                <span className="sm:hidden">Vote</span>
              </button>
            </div>
          </div>

          {/* Enhanced Tab Content */}
          <div className="space-y-6">
            {activeTab === 'accountability' && (
              <div className="space-y-6">
                {userGroups.length > 0 ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {userGroups.map((group) => (
                      <Card key={group.id} className="modern-card border-0 shadow-lg overflow-hidden">
                        <CardHeader className="pb-4 bg-gradient-to-r from-blue-50 to-indigo-50">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                              <MessageSquare className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                              <CardTitle className="text-lg font-bold">{group.name}</CardTitle>
                              <p className="text-sm text-muted-foreground">Accountability updates</p>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <AccountabilityWall groupId={group.id} />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="modern-card border-0 shadow-lg overflow-hidden">
                    <CardContent className="p-16 text-center">
                      <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-6">
                        <MessageSquare className="h-10 w-10 text-blue-600" />
                      </div>
                      <h3 className="text-2xl font-bold mb-3">Join a Group</h3>
                      <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
                        Join an accountability group to see the community wall and connect with others on their journey.
                      </p>
                      <Button size="lg" className="shadow-lg hover:shadow-xl transition-all duration-300">
                        Find Groups
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {activeTab === 'challenges' && (
              <div className="space-y-6">
                {userGroups.length > 0 ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {userGroups.map((group) => (
                      <Card key={group.id} className="modern-card border-0 shadow-lg overflow-hidden">
                        <CardHeader className="pb-4 bg-gradient-to-r from-yellow-50 to-orange-50">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center">
                              <Trophy className="h-5 w-5 text-yellow-600" />
                            </div>
                            <div>
                              <CardTitle className="text-lg font-bold">{group.name} Challenges</CardTitle>
                              <p className="text-sm text-muted-foreground">Compete and grow together</p>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <GroupChallenges groupId={group.id} />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="modern-card border-0 shadow-lg overflow-hidden">
                    <CardContent className="p-16 text-center">
                      <div className="w-20 h-20 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-6">
                        <Trophy className="h-10 w-10 text-yellow-600" />
                      </div>
                      <h3 className="text-2xl font-bold mb-3">Join a Group</h3>
                      <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
                        Join an accountability group to participate in challenges and compete with others.
                      </p>
                      <Button size="lg" className="shadow-lg hover:shadow-xl transition-all duration-300">
                        Find Groups
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {activeTab === 'voting' && (
              <Card className="modern-card border-0 shadow-lg overflow-hidden">
                <CardHeader className="pb-4 bg-gradient-to-r from-purple-50 to-pink-50">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
                      <Vote className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold">Community Voting</CardTitle>
                      <p className="text-sm text-muted-foreground">Shape the future of our community</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <CommunityVoting />
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}