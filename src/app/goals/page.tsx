"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { GoalCreationWizard } from "@/components/goals/goal-creation-wizard"
import { 
  Plus, 
  Target, 
  Calendar, 
  Trophy, 
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  BarChart3,
  Zap,
  Star
} from "lucide-react"

interface Goal {
  id: string
  title: string
  framework: string
  category: string
  status: string
  progress: number
  targetDate: string
  createdAt: string
}

export default function GoalsPage() {
  const { data: session } = useSession()
  const [goals, setGoals] = useState<Goal[]>([])
  const [showCreateWizard, setShowCreateWizard] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // TODO: Replace with actual API call to fetch user goals
    // For now, using mock data
    const mockGoals: Goal[] = [
      {
        id: '1',
        title: 'Complete Marathon Training',
        framework: 'SMART',
        category: 'FITNESS_HEALTH',
        status: 'ACTIVE',
        progress: 65,
        targetDate: '2024-06-01',
        createdAt: '2024-01-15'
      },
      {
        id: '2',
        title: 'Launch Online Course',
        framework: 'OKR',
        category: 'BUSINESS_CAREER',
        status: 'ACTIVE',
        progress: 30,
        targetDate: '2024-05-15',
        createdAt: '2024-02-01'
      },
      {
        id: '3',
        title: 'Read 24 Books This Year',
        framework: 'ATOMIC_HABITS',
        category: 'EDUCATION',
        status: 'ACTIVE',
        progress: 80,
        targetDate: '2024-12-31',
        createdAt: '2024-01-01'
      }
    ]
    
    setTimeout(() => {
      setGoals(mockGoals)
      setLoading(false)
    }, 1000)
  }, [])

  const handleGoalCreated = (newGoal: any) => {
    // TODO: Add the new goal to the goals list
    console.log('New goal created:', newGoal)
    setShowCreateWizard(false)
    
    // Mock adding the goal
    const goal: Goal = {
      id: Math.random().toString(36).substr(2, 9),
      title: newGoal.title,
      framework: newGoal.framework,
      category: newGoal.category,
      status: 'ACTIVE',
      progress: 0,
      targetDate: newGoal.targetDate,
      createdAt: new Date().toISOString()
    }
    
    setGoals(prev => [...prev, goal])
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'status-active'
      case 'PAUSED': return 'status-paused'
      case 'COMPLETED': return 'status-completed'
      case 'CANCELLED': return 'bg-gray-100 text-gray-700 dark:bg-gray-800/30 dark:text-gray-400'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, { label: string; emoji: string }> = {
      'FITNESS_HEALTH': { label: 'Fitness & Health', emoji: '💪' },
      'BUSINESS_CAREER': { label: 'Business & Career', emoji: '💼' },
      'RELATIONSHIPS': { label: 'Relationships', emoji: '❤️' },
      'PERSONAL_DEVELOPMENT': { label: 'Personal Development', emoji: '🌱' },
      'FINANCIAL': { label: 'Financial', emoji: '💰' },
      'EDUCATION': { label: 'Education', emoji: '📚' },
      'CREATIVE': { label: 'Creative', emoji: '🎨' },
      'SPIRITUAL': { label: 'Spiritual', emoji: '🧘' }
    }
    return labels[category] || { label: category, emoji: '🎯' }
  }

  const getProgressColor = (progress: number) => {
    if (progress >= 75) return 'from-green-500 to-emerald-500'
    if (progress >= 50) return 'from-blue-500 to-cyan-500'
    if (progress >= 25) return 'from-yellow-500 to-orange-500'
    return 'from-gray-400 to-gray-500'
  }

  const getFrameworkColor = (framework: string) => {
    switch (framework) {
      case 'SMART': return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'OKR': return 'bg-purple-100 text-purple-700 border-purple-200'
      case 'ATOMIC_HABITS': return 'bg-green-100 text-green-700 border-green-200'
      case 'MILESTONE': return 'bg-orange-100 text-orange-700 border-orange-200'
      default: return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  if (showCreateWizard) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-primary/5 p-4">
        <GoalCreationWizard
          onComplete={handleGoalCreated}
          onCancel={() => setShowCreateWizard(false)}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary/5">
      {/* Enhanced Header */}
      <div className="nav-modern border-b bg-background/80 backdrop-blur-xl">
        <div className="container py-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <h1 className="text-3xl md:text-4xl font-bold gradient-text">
                My Goals
              </h1>
              <p className="text-muted-foreground text-lg">
                Track your progress and stay accountable to your commitments
              </p>
            </div>
            <Button 
              onClick={() => setShowCreateWizard(true)}
              className="shadow-lg hover:shadow-xl transition-all duration-300 group"
            >
              <Plus className="h-4 w-4 mr-2 group-hover:rotate-90 transition-transform" />
              Create Goal
            </Button>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-8">
        {/* Enhanced Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="modern-card border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-blue-600 mb-1">
                    {goals.filter(g => g.status === 'ACTIVE').length}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Active Goals</div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center">
                  <Target className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="modern-card border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-green-600 mb-1">
                    {goals.filter(g => g.status === 'COMPLETED').length}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Completed</div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="modern-card border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-purple-600 mb-1">
                    {goals.length > 0 ? Math.round(goals.reduce((acc, g) => acc + g.progress, 0) / goals.length) : 0}%
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Avg Progress</div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-purple-100 flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="modern-card border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-orange-600 mb-1">
                    {goals.filter(g => {
                      const daysLeft = Math.ceil((new Date(g.targetDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24))
                      return daysLeft <= 30 && daysLeft > 0
                    }).length}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Due Soon</div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-orange-100 flex items-center justify-center">
                  <Clock className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Goals Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                    <div className="h-2 bg-muted rounded"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : goals.length === 0 ? (
          <Card className="modern-card border-0 shadow-lg">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
                <Target className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-2xl font-bold mb-4">Ready to achieve something amazing?</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Create your first goal and start your journey towards success. Choose from multiple frameworks to find what works best for you.
              </p>
              <Button 
                onClick={() => setShowCreateWizard(true)}
                className="shadow-lg hover:shadow-xl transition-all"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Goal
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {goals.map((goal) => {
              const category = getCategoryLabel(goal.category)
              const daysLeft = Math.ceil((new Date(goal.targetDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24))
              
              return (
                <Card key={goal.id} className="group modern-card border-0 shadow-lg hover:shadow-2xl transition-all duration-300">
                  <CardHeader className="pb-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="text-2xl">{category.emoji}</div>
                        <div className="flex-1">
                          <h3 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors">
                            {goal.title}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-1">
                            {category.label}
                          </p>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="opacity-0 group-hover:opacity-100 transition-all p-2 hover:bg-primary/10"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Badge className={getFrameworkColor(goal.framework)} variant="outline">
                        {goal.framework}
                      </Badge>
                      <Badge className={getStatusColor(goal.status)}>
                        {goal.status.toLowerCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="pt-0">
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between text-sm mb-2">
                          <span className="font-medium">Progress</span>
                          <span className="font-bold text-lg">{goal.progress}%</span>
                        </div>
                        <div className="progress-modern">
                          <div 
                            className={`progress-bar bg-gradient-to-r ${getProgressColor(goal.progress)}`}
                            style={{ width: `${goal.progress}%` }}
                          />
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center text-muted-foreground">
                          <Calendar className="h-4 w-4 mr-1" />
                          <span>
                            {daysLeft > 0 ? `${daysLeft} days left` : 
                             daysLeft === 0 ? 'Due today' : 
                             `${Math.abs(daysLeft)} days overdue`}
                          </span>
                        </div>
                        
                        {goal.progress >= 75 && (
                          <div className="flex items-center text-green-600">
                            <Star className="h-4 w-4 mr-1" />
                            <span className="text-xs font-medium">Almost there!</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}