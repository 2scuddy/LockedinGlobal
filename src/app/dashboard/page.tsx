"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"

import { NotificationCenter } from "@/components/notifications/notification-center"
import { QuickCheckIn } from "@/components/dashboard/quick-check-in"
import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { 
  Plus, 
  Target, 
  CheckCircle, 
  Users, 
  TrendingUp,
  Calendar,
  Flame,
  Trophy,
  MessageSquare,
  ArrowRight,
  Clock,
  MoreHorizontal,
  Settings,
  BarChart3,
  GitBranch,
  Shield,
  Star
} from "lucide-react"

interface DashboardData {
  user: {
    name: string
    level: number
    points: number
    streak: number
    avatar?: string
  }
  todaysTasks: Array<{
    id: string
    title: string
    goalTitle: string
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
    dueTime?: string
    completed: boolean
  }>
  activeGoals: Array<{
    id: string
    title: string
    progress: number
    category: string
    nextMilestone?: string
    daysLeft: number
  }>
  groupUpdates: Array<{
    id: string
    groupName: string
    memberName: string
    action: string
    content: string
    timestamp: string
    avatar?: string
  }>
  recentAchievements: Array<{
    id: string
    type: 'milestone' | 'badge' | 'streak'
    title: string
    description: string
    earnedAt: string
    icon: string
  }>
  quickStats: {
    completedToday: number
    weeklyProgress: number
    groupsActive: number
    upcomingDeadlines: number
  }
}

export default function MobileDashboard() {
  const { data: session } = useSession()
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedTab, setSelectedTab] = useState<'tasks' | 'goals' | 'community'>('tasks')

  useEffect(() => {
    if (session?.user) {
      loadDashboardData()
    }
  }, [session])

  const loadDashboardData = async () => {
    try {
      const response = await fetch('/api/dashboard')
      const data = await response.json()
      
      if (response.ok) {
        setDashboardData(data.dashboard)
      } else {
        console.error('Failed to load dashboard data:', data.error)
        // Fallback to mock data
        loadMockData()
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error)
      // Fallback to mock data
      loadMockData()
    } finally {
      setLoading(false)
    }
  }

  const loadMockData = () => {
    // Mock data as fallback
    const mockData: DashboardData = {
        user: {
          name: session?.user?.name || "User",
          level: 12,
          points: 2450,
          streak: 7,
          avatar: session?.user?.image
        },
        todaysTasks: [
          {
            id: '1',
            title: 'Morning workout - 30 min cardio',
            goalTitle: 'Get Fit in 90 Days',
            priority: 'HIGH',
            dueTime: '07:00',
            completed: false
          },
          {
            id: '2',
            title: 'Read chapter 3 of "Atomic Habits"',
            goalTitle: 'Read 12 Books This Year',
            priority: 'MEDIUM',
            dueTime: '20:00',
            completed: true
          },
          {
            id: '3',
            title: 'Practice JavaScript for 1 hour',
            goalTitle: 'Master Web Development',
            priority: 'HIGH',
            completed: false
          }
        ],
        activeGoals: [
          {
            id: '1',
            title: 'Get Fit in 90 Days',
            progress: 65,
            category: 'FITNESS_HEALTH',
            nextMilestone: 'Lose 5kg',
            daysLeft: 23
          },
          {
            id: '2',
            title: 'Master Web Development',
            progress: 40,
            category: 'BUSINESS_CAREER',
            nextMilestone: 'Complete React course',
            daysLeft: 45
          }
        ],
        groupUpdates: [
          {
            id: '1',
            groupName: 'Fitness Warriors',
            memberName: 'Sarah',
            action: 'completed milestone',
            content: 'Just hit my 10kg weight loss goal! 🎉',
            timestamp: '2 hours ago'
          },
          {
            id: '2',
            groupName: 'Code Crushers',
            memberName: 'Mike',
            action: 'checked in',
            content: 'Finished building my first React component today',
            timestamp: '4 hours ago'
          }
        ],
        recentAchievements: [
          {
            id: '1',
            type: 'streak',
            title: 'Week Warrior',
            description: '7-day check-in streak',
            earnedAt: 'Today',
            icon: '🔥'
          },
          {
            id: '2',
            type: 'milestone',
            title: 'Milestone Master',
            description: 'Completed 5 milestones',
            earnedAt: 'Yesterday',
            icon: '🎯'
          }
        ],
        quickStats: {
          completedToday: 3,
          weeklyProgress: 85,
          groupsActive: 2,
          upcomingDeadlines: 5
        }
      }

    setDashboardData(mockData)
  }

  const toggleTaskComplete = async (taskId: string) => {
    if (!dashboardData) return

    setDashboardData(prev => ({
      ...prev!,
      todaysTasks: prev!.todaysTasks.map(task =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    }))

    // In production, this would call an API to update the task
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return 'text-red-600 border-red-200 bg-red-50'
      case 'HIGH': return 'text-orange-600 border-orange-200 bg-orange-50'
      case 'MEDIUM': return 'text-blue-600 border-blue-200 bg-blue-50'
      case 'LOW': return 'text-gray-600 border-gray-200 bg-gray-50'
      default: return 'text-gray-600 border-gray-200 bg-gray-50'
    }
  }

  const getCategoryEmoji = (category: string) => {
    const emojiMap = {
      'FITNESS_HEALTH': '💪',
      'BUSINESS_CAREER': '💼',
      'PERSONAL_DEVELOPMENT': '🌱',
      'EDUCATION': '📚',
      'CREATIVE': '🎨',
      'FINANCIAL': '💰'
    }
    return emojiMap[category as keyof typeof emojiMap] || '🎯'
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <Target className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Welcome to Community Goals</h2>
            <p className="text-gray-600 mb-6">Sign in to start tracking your goals and connect with others</p>
            <Button className="w-full">Sign In</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (!dashboardData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <p className="text-gray-600">Failed to load dashboard data</p>
            <Button onClick={loadDashboardData} className="mt-4">Retry</Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary/5">
      {/* Modern Header with Enhanced Design */}
      <div className="nav-modern sticky top-0 z-10">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-br from-primary to-blue-600 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg">
                  {dashboardData.user.name.charAt(0)}
                </div>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-background rounded-full" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  Good morning, {dashboardData.user.name.split(' ')[0]}! 👋
                </h1>
                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <div className="flex items-center space-x-1">
                    <Flame className="h-4 w-4 text-orange-500" />
                    <span className="font-medium">{dashboardData.user.streak} day streak</span>
                  </div>
                  <span>•</span>
                  <div className="flex items-center space-x-1">
                    <Trophy className="h-4 w-4 text-yellow-500" />
                    <span className="font-medium">Level {dashboardData.user.level}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <NotificationCenter />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="p-2 hover:bg-primary/10">
                    <Settings className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="flex items-center">
                      <Users className="h-4 w-4 mr-2" />
                      Profile Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/privacy/settings" className="flex items-center">
                      <Shield className="h-4 w-4 mr-2" />
                      Privacy Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/community/roadmap" className="flex items-center">
                      <GitBranch className="h-4 w-4 mr-2" />
                      Community Roadmap
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/seasons" className="flex items-center">
                      <Calendar className="h-4 w-4 mr-2" />
                      Season Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/admin/analytics" className="flex items-center">
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Admin Analytics
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/auth/signout" className="flex items-center text-red-600">
                      Sign Out
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Quick Stats with Modern Cards */}
      <div className="px-4 py-6 bg-gradient-to-r from-primary/5 to-blue-600/5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="modern-card border-0 shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-green-600">{dashboardData.quickStats.completedToday}</div>
                  <div className="text-sm text-muted-foreground">Completed Today</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="modern-card border-0 shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-blue-600">{dashboardData.quickStats.weeklyProgress}%</div>
                  <div className="text-sm text-muted-foreground">Week Progress</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="modern-card border-0 shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-purple-600">{dashboardData.quickStats.groupsActive}</div>
                  <div className="text-sm text-muted-foreground">Active Groups</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
                  <Users className="h-5 w-5 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="modern-card border-0 shadow-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-orange-600">{dashboardData.quickStats.upcomingDeadlines}</div>
                  <div className="text-sm text-muted-foreground">Due Soon</div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Enhanced Tab Navigation */}
      <div className="bg-background/80 backdrop-blur border-b border-border/50 px-4">
        <div className="flex space-x-1">
          {[
            { id: 'tasks', label: 'Today', icon: CheckCircle },
            { id: 'goals', label: 'Goals', icon: Target },
            { id: 'community', label: 'Community', icon: Users }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedTab(tab.id as any)}
              className={`flex items-center space-x-2 py-4 px-6 border-b-2 transition-all duration-200 ${
                selectedTab === tab.id 
                  ? 'border-primary text-primary bg-primary/5' 
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              <span className="font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Enhanced Content with Modern Design */}
      <div className="px-4 py-6 pb-24 space-y-6 bg-gradient-to-b from-background to-muted/30">
        {selectedTab === 'tasks' && (
          <>
            {/* Enhanced Quick Check-In */}
            <div className="space-y-4">
              <QuickCheckIn 
                goals={dashboardData.activeGoals.map(goal => ({
                  id: goal.id,
                  title: goal.title,
                  category: goal.category
                }))}
                onCheckIn={loadDashboardData}
              />
            </div>
            
            {/* Enhanced Today's Tasks */}
            <Card className="modern-card border-0 shadow-lg overflow-hidden">
              <CardHeader className="pb-4 bg-gradient-to-r from-primary/5 to-blue-600/5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <CheckCircle className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold">Today's Tasks</CardTitle>
                      <p className="text-sm text-muted-foreground">Keep the momentum going!</p>
                    </div>
                  </div>
                  <Button size="sm" className="shadow-md hover:shadow-lg transition-all">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Task
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0 space-y-4">
                {dashboardData.todaysTasks.map((task, index) => (
                  <div 
                    key={task.id}
                    className={`group p-4 rounded-xl border transition-all duration-200 hover:shadow-md ${
                      task.completed 
                        ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' 
                        : getPriorityColor(task.priority)
                    }`}
                  >
                    <div className="flex items-start space-x-4">
                      <button
                        onClick={() => toggleTaskComplete(task.id)}
                        className={`mt-1 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all duration-200 ${
                          task.completed 
                            ? 'bg-green-500 border-green-500 text-white shadow-lg' 
                            : 'border-border hover:border-primary hover:shadow-md'
                        }`}
                      >
                        {task.completed && <CheckCircle className="h-4 w-4" />}
                      </button>
                      
                      <div className="flex-1 min-w-0">
                        <h4 className={`font-semibold text-base mb-1 transition-all ${
                          task.completed ? 'line-through text-muted-foreground' : 'text-foreground'
                        }`}>
                          {task.title}
                        </h4>
                        <p className="text-sm text-muted-foreground mb-3">
                          🎯 {task.goalTitle}
                        </p>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <Badge 
                              variant="outline" 
                              className={`text-xs font-medium border-current ${
                                task.priority === 'HIGH' ? 'text-red-600 bg-red-50' :
                                task.priority === 'MEDIUM' ? 'text-yellow-600 bg-yellow-50' :
                                'text-blue-600 bg-blue-50'
                              }`}
                            >
                              {task.priority.toLowerCase()}
                            </Badge>
                            {task.dueTime && (
                              <div className="flex items-center text-xs text-muted-foreground">
                                <Clock className="h-3 w-3 mr-1" />
                                {task.dueTime}
                              </div>
                            )}
                          </div>
                          
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {dashboardData.todaysTasks.length === 0 && (
                  <div className="text-center py-12">
                    <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No tasks for today</h3>
                    <p className="text-muted-foreground mb-4">Create your first task to get started!</p>
                    <Button className="shadow-md">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Your First Task
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Enhanced Recent Achievements */}
            <Card className="modern-card border-0 shadow-lg overflow-hidden">
              <CardHeader className="pb-4 bg-gradient-to-r from-yellow-50 to-orange-50">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center">
                    <Trophy className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold">Recent Achievements</CardTitle>
                    <p className="text-sm text-muted-foreground">Celebrate your wins! 🎉</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0 space-y-4">
                {dashboardData.recentAchievements.map((achievement) => (
                  <div key={achievement.id} className="flex items-center space-x-4 p-4 rounded-xl bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 hover:shadow-md transition-all">
                    <div className="text-3xl">{achievement.icon}</div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-yellow-800">{achievement.title}</h4>
                      <p className="text-sm text-yellow-700">{achievement.description}</p>
                      <p className="text-xs text-yellow-600 mt-1">{achievement.earnedAt}</p>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-yellow-200 flex items-center justify-center">
                      <Star className="h-4 w-4 text-yellow-600" />
                    </div>
                  </div>
                ))}
                
                {dashboardData.recentAchievements.length === 0 && (
                  <div className="text-center py-8">
                    <Trophy className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-muted-foreground">Complete tasks to earn your first achievement!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {selectedTab === 'goals' && (
          <>
            {/* Active Goals */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Active Goals</CardTitle>
                  <Button size="sm" variant="outline">
                    <Plus className="h-4 w-4 mr-1" />
                    New Goal
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-4">
                  {dashboardData.activeGoals.map((goal) => (
                    <div key={goal.id} className="p-4 rounded-lg border border-gray-200 bg-white">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-start space-x-2">
                          <span className="text-lg">{getCategoryEmoji(goal.category)}</span>
                          <div>
                            <h4 className="font-medium">{goal.title}</h4>
                            <p className="text-sm text-gray-600">
                              {goal.daysLeft} days left
                            </p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm">
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span>Progress</span>
                          <span className="font-medium">{goal.progress}%</span>
                        </div>
                        <Progress value={goal.progress} className="h-2" />
                        
                        {goal.nextMilestone && (
                          <div className="flex items-center text-sm text-gray-600">
                            <Target className="h-3 w-3 mr-1" />
                            Next: {goal.nextMilestone}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {selectedTab === 'community' && (
          <>
            {/* Group Updates */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Group Updates</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-4">
                  {dashboardData.groupUpdates.map((update) => (
                    <div key={update.id} className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                        {update.memberName.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium text-sm">{update.memberName}</span>
                          <span className="text-xs text-gray-500">{update.action}</span>
                          <Badge variant="outline" className="text-xs">
                            {update.groupName}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-700 mt-1">{update.content}</p>
                        <p className="text-xs text-gray-500 mt-1">{update.timestamp}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2">
        <div className="flex items-center justify-around">
          <Button variant="ghost" size="sm" className="flex flex-col items-center space-y-1">
            <CheckCircle className="h-5 w-5" />
            <span className="text-xs">Check In</span>
          </Button>
          <Button variant="ghost" size="sm" className="flex flex-col items-center space-y-1">
            <Target className="h-5 w-5" />
            <span className="text-xs">Goals</span>
          </Button>
          <Button variant="ghost" size="sm" className="flex flex-col items-center space-y-1">
            <Users className="h-5 w-5" />
            <span className="text-xs">Groups</span>
          </Button>
          <Button variant="ghost" size="sm" className="flex flex-col items-center space-y-1">
            <TrendingUp className="h-5 w-5" />
            <span className="text-xs">Progress</span>
          </Button>
          <Button variant="ghost" size="sm" className="flex flex-col items-center space-y-1">
            <MoreHorizontal className="h-5 w-5" />
            <span className="text-xs">More</span>
          </Button>
        </div>
      </div>
    </div>
  )
}