"use client"

import { useState, useEffect, Suspense } from "react"
import { useSession } from "next-auth/react"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProgressOverview } from "@/components/progress/progress-overview"
import { CheckInForm, QuickCheckIn } from "@/components/progress/check-in-form"
import { ProgressData } from "@/lib/progress/tracking"
import {
  Target,
  TrendingUp,
  Calendar,
  CheckCircle2,
  Plus,
  RefreshCw,
  BarChart3,
  Flame
} from "lucide-react"

interface Goal {
  id: string
  title: string
  framework: string
  category: string
  status: string
  targetDate: string
}

// Create a separate component for the content that uses useSearchParams
function ProgressContent() {
  const { data: session } = useSession()
  const searchParams = useSearchParams()
  const goalIdFromParams = searchParams?.get('goalId')
  
  const [goals, setGoals] = useState<Goal[]>([])
  const [selectedGoalId, setSelectedGoalId] = useState<string>('')
  const [progressData, setProgressData] = useState<ProgressData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    loadGoals()
  }, [])

  useEffect(() => {
    if (goalIdFromParams && goals.length > 0) {
      setSelectedGoalId(goalIdFromParams)
    } else if (goals.length > 0 && !selectedGoalId) {
      setSelectedGoalId(goals[0].id)
    }
  }, [goalIdFromParams, goals])

  useEffect(() => {
    if (selectedGoalId) {
      loadProgressData(selectedGoalId)
    }
  }, [selectedGoalId])

  const loadGoals = async () => {
    try {
      setLoading(true)
      
      // TODO: Replace with actual API call
      // Mock data for now
      const mockGoals: Goal[] = [
        {
          id: 'goal-1',
          title: 'Complete Marathon Training',
          framework: 'SMART',
          category: 'FITNESS_HEALTH',
          status: 'ACTIVE',
          targetDate: '2024-06-01'
        },
        {
          id: 'goal-2',
          title: 'Launch Online Course',
          framework: 'OKR',
          category: 'BUSINESS_CAREER',
          status: 'ACTIVE',
          targetDate: '2024-05-15'
        }
      ]
      
      setGoals(mockGoals)
    } catch (error) {
      console.error('Error loading goals:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadProgressData = async (goalId: string) => {
    try {
      setRefreshing(true)
      
      const response = await fetch(`/api/progress?goalId=${goalId}`)
      
      if (!response.ok) {
        throw new Error('Failed to load progress data')
      }
      
      const data = await response.json()
      setProgressData(data.progress)
    } catch (error) {
      console.error('Error loading progress data:', error)
      
      // Mock data for demonstration
      const mockProgressData: ProgressData = {
        goalId,
        currentProgress: 65,
        targetProgress: 100,
        progressPercentage: 65,
        streak: {
          current: 12,
          longest: 18,
          lastCheckIn: new Date(),
          streakBroken: false,
          streakDates: []
        },
        milestones: [
          {
            id: 'milestone-1',
            title: 'Complete First Month',
            description: 'Establish consistent training routine',
            targetDate: new Date('2024-02-01'),
            completedDate: new Date('2024-01-28'),
            status: 'COMPLETED',
            progress: 100
          },
          {
            id: 'milestone-2',
            title: 'Run First 10K',
            description: 'Complete 10K without stopping',
            targetDate: new Date('2024-03-15'),
            status: 'IN_PROGRESS',
            progress: 75
          }
        ],
        tasks: [
          {
            id: 'task-1',
            title: 'Morning Run - 5K',
            description: 'Complete daily 5K run',
            dueDate: new Date(),
            status: 'COMPLETED',
            priority: 'HIGH'
          },
          {
            id: 'task-2',
            title: 'Strength Training',
            description: 'Complete strength training session',
            dueDate: new Date(),
            status: 'IN_PROGRESS',
            priority: 'MEDIUM'
          }
        ],
        heatMapData: generateMockHeatMapData(),
        weeklyProgress: generateMockWeeklyProgress()
      }
      
      setProgressData(mockProgressData)
    } finally {
      setRefreshing(false)
    }
  }

  const generateMockHeatMapData = () => {
    // Generate mock heat map data for the last 90 days
    const data = []
    for (let i = 0; i < 90; i++) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
      data.push({
        date: date.toISOString().split('T')[0], // YYYY-MM-DD format
        count: Math.floor(Math.random() * 5),
        level: Math.floor(Math.random() * 5) as 0 | 1 | 2 | 3 | 4
      })
    }
    return data
  }

  const generateMockWeeklyProgress = () => {
    return [
      {
        weekStart: '2024-01-01',
        checkInsCount: 5,
        tasksCompleted: 8,
        milestonesCompleted: 1,
        progressPoints: 75
      },
      {
        weekStart: '2024-01-08',
        checkInsCount: 6,
        tasksCompleted: 9,
        milestonesCompleted: 0,
        progressPoints: 82
      },
      {
        weekStart: '2024-01-15',
        checkInsCount: 4,
        tasksCompleted: 6,
        milestonesCompleted: 1,
        progressPoints: 68
      },
      {
        weekStart: '2024-01-22',
        checkInsCount: 7,
        tasksCompleted: 11,
        milestonesCompleted: 2,
        progressPoints: 91
      }
    ]
  }

  const handleCheckInSubmitted = (checkInId: string) => {
    console.log('Check-in submitted:', checkInId)
    // Refresh progress data
    if (selectedGoalId) {
      loadProgressData(selectedGoalId)
    }
  }

  const selectedGoal = goals.find(g => g.id === selectedGoalId)

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      'FITNESS_HEALTH': 'Fitness & Health',
      'BUSINESS_CAREER': 'Business & Career',
      'RELATIONSHIPS': 'Relationships',
      'PERSONAL_DEVELOPMENT': 'Personal Development',
      'FINANCIAL': 'Financial',
      'EDUCATION': 'Education',
      'CREATIVE': 'Creative',
      'SPIRITUAL': 'Spiritual'
    }
    return labels[category] || category
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-primary/5">
        <div className="container py-8">
          <div className="space-y-8">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                <RefreshCw className="h-8 w-8 animate-spin text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Loading Your Progress</h2>
              <p className="text-muted-foreground text-lg">Gathering your latest achievements...</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="modern-card animate-pulse">
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <div className="h-6 bg-muted rounded w-3/4"></div>
                      <div className="h-4 bg-muted rounded w-1/2"></div>
                      <div className="h-20 bg-muted rounded"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }


  if (goals.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-12 text-center">
            <Target className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Goals Found</h3>
            <p className="text-muted-foreground mb-6">
              Create your first goal to start tracking progress and building accountability.
            </p>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Goal
            </Button>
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
          <div className="flex items-center justify-between">
            <div className="space-y-3">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center shadow-lg">
                  <BarChart3 className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl md:text-4xl font-bold gradient-text">
                    Progress Tracking
                  </h1>
                  <p className="text-muted-foreground text-lg">
                    Monitor your journey and celebrate every milestone 🏆
                  </p>
                </div>
              </div>
            </div>
            <Button 
              onClick={() => selectedGoalId && loadProgressData(selectedGoalId)}
              disabled={refreshing}
              className="shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-8">

      {/* Enhanced Goal Selector */}
      <Card className="modern-card border-0 shadow-lg overflow-hidden mb-8">
        <CardHeader className="pb-4 bg-gradient-to-r from-primary/10 to-blue-600/10">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Target className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold">Select Goal to Track</CardTitle>
              <p className="text-sm text-muted-foreground">Choose which goal you'd like to monitor</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {goals.map((goal) => (
              <button
                key={goal.id}
                onClick={() => setSelectedGoalId(goal.id)}
                className={`group p-6 rounded-xl border-2 text-left transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 ${
                  selectedGoalId === goal.id 
                    ? 'border-primary bg-primary/5 shadow-lg' 
                    : 'border-border/50 hover:border-primary/50 bg-gradient-to-br from-background to-muted/30'
                }`}
              >
                <div className="space-y-4">
                  <h3 className={`font-bold text-lg transition-colors ${
                    selectedGoalId === goal.id ? 'text-primary' : 'text-foreground group-hover:text-primary'
                  }`}>
                    {goal.title}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <Badge className={`${
                      selectedGoalId === goal.id 
                        ? 'bg-primary/20 text-primary border-primary/30' 
                        : 'bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary'
                    } transition-colors`}>
                      {goal.framework}
                    </Badge>
                    <Badge className={`${
                      selectedGoalId === goal.id 
                        ? 'bg-blue-100 text-blue-700 border-blue-200' 
                        : 'bg-muted text-muted-foreground group-hover:bg-blue-100 group-hover:text-blue-700'
                    } transition-colors`}>
                      {getCategoryLabel(goal.category)}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      Due: {new Date(goal.targetDate).toLocaleDateString()}
                    </p>
                    {selectedGoalId === goal.id && (
                      <div className="text-primary">
                        ✓ Selected
                      </div>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Enhanced Progress Content */}
      {selectedGoal && progressData ? (
        <Card className="modern-card border-0 shadow-lg overflow-hidden">
          <CardHeader className="pb-0 bg-gradient-to-r from-green-50 to-blue-50">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold">{selectedGoal.title}</CardTitle>
                <p className="text-sm text-muted-foreground">Track your progress and check-in regularly</p>
              </div>
            </div>
            
            {/* Enhanced Tab Navigation */}
            <div className="bg-background/80 backdrop-blur-sm border border-border/50 rounded-xl p-1 shadow-sm">
              <div className="grid grid-cols-3 gap-1">
                <button className="flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium transition-all duration-200 bg-primary text-primary-foreground shadow-sm">
                  <BarChart3 className="h-4 w-4" />
                  <span className="hidden sm:inline">Overview</span>
                  <span className="sm:hidden">Stats</span>
                </button>
                <button className="flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium transition-all duration-200 text-muted-foreground hover:text-foreground hover:bg-muted/50">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Check-in</span>
                  <span className="sm:hidden">Log</span>
                </button>
                <button className="flex items-center justify-center space-x-2 py-3 px-4 rounded-lg font-medium transition-all duration-200 text-muted-foreground hover:text-foreground hover:bg-muted/50">
                  <Flame className="h-4 w-4" />
                  <span className="hidden sm:inline">Activity</span>
                  <span className="sm:hidden">Feed</span>
                </button>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="pt-6">
            <Tabs defaultValue="overview" className="space-y-6">
              <TabsList className="hidden">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="checkin">Check-in</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
              </TabsList>

              <TabsContent value="overview">
                <ProgressOverview progressData={progressData} />
              </TabsContent>

              <TabsContent value="checkin" className="space-y-6">
                {/* Enhanced Quick Check-in */}
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      <span>Quick Check-in</span>
                    </h3>
                    <QuickCheckIn
                      goalId={selectedGoal.id}
                      goalTitle={selectedGoal.title}
                      onCheckInSubmitted={handleCheckInSubmitted}
                    />
                  </div>
                  
                  {/* Enhanced Detailed Check-in */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                      <Target className="h-5 w-5 text-blue-600" />
                      <span>Detailed Check-in</span>
                    </h3>
                    <CheckInForm
                      goalId={selectedGoal.id}
                      goalTitle={selectedGoal.title}
                      onCheckInSubmitted={handleCheckInSubmitted}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="activity">
                <div className="text-center py-16">
                  <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-6">
                    <Flame className="h-8 w-8 text-orange-600" />
                  </div>
                  <h3 className="text-xl font-bold mb-3">Activity Feed</h3>
                  <p className="text-muted-foreground text-lg max-w-md mx-auto">
                    Your recent progress updates and milestones will appear here.
                  </p>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      ) : (
        <Card className="modern-card border-0 shadow-lg overflow-hidden">
          <CardContent className="p-16 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <RefreshCw className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-2xl font-bold mb-3">Loading Progress Data</h3>
            <p className="text-muted-foreground text-lg max-w-md mx-auto">
              Please wait while we load your progress information...
            </p>
          </CardContent>
        </Card>
      )}
      </div>
    </div>
  )
}

// Create a loading component for the Suspense fallback
function ProgressLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary/5">
      <div className="container py-8">
        <div className="space-y-8">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <RefreshCw className="h-8 w-8 animate-spin text-primary" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Loading Your Progress</h2>
            <p className="text-muted-foreground text-lg">Gathering your latest achievements...</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="modern-card animate-pulse">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="h-6 bg-muted rounded w-3/4"></div>
                    <div className="h-4 bg-muted rounded w-1/2"></div>
                    <div className="h-20 bg-muted rounded"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ProgressPage() {
  return (
    <Suspense fallback={<ProgressLoading />}>
      <ProgressContent />
    </Suspense>
  )
}