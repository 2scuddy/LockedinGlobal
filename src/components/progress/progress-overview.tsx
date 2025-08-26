"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { ActivityHeatMap } from "./activity-heat-map"
import { ProgressData, StreakData, WeeklyProgressData } from "@/lib/progress/tracking"
import {
  Target,
  TrendingUp,
  Calendar,
  CheckCircle2,
  Clock,
  Trophy,
  Flame,
  BarChart3,
  AlertTriangle
} from "lucide-react"

interface ProgressOverviewProps {
  progressData: ProgressData
  className?: string
}

export function ProgressOverview({ progressData, className }: ProgressOverviewProps) {
  const {
    currentProgress,
    progressPercentage,
    streak,
    milestones,
    tasks,
    heatMapData,
    weeklyProgress
  } = progressData

  const getStreakColor = (current: number) => {
    if (current >= 30) return 'text-red-500' // Fire emoji territory
    if (current >= 14) return 'text-orange-500'
    if (current >= 7) return 'text-green-500'
    if (current >= 3) return 'text-blue-500'
    return 'text-gray-500'
  }

  const getProgressColor = (percentage: number) => {
    if (percentage >= 80) return 'bg-green-500'
    if (percentage >= 60) return 'bg-blue-500'
    if (percentage >= 40) return 'bg-yellow-500'
    if (percentage >= 20) return 'bg-orange-500'
    return 'bg-red-500'
  }

  const getTaskStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-700'
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700'
      case 'OVERDUE': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getMilestoneStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-700'
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700'
      case 'OVERDUE': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length
  const overdueTasks = tasks.filter(t => t.status === 'OVERDUE').length
  const completedMilestones = milestones.filter(m => m.status === 'COMPLETED').length
  const overdueMilestones = milestones.filter(m => m.status === 'OVERDUE').length

  // Calculate recent progress trend
  const recentWeeks = weeklyProgress.slice(-4) // Last 4 weeks
  const currentWeekPoints = recentWeeks[recentWeeks.length - 1]?.progressPoints || 0
  const previousWeekPoints = recentWeeks[recentWeeks.length - 2]?.progressPoints || 0
  const trendPercentage = previousWeekPoints > 0 
    ? Math.round(((currentWeekPoints - previousWeekPoints) / previousWeekPoints) * 100)
    : 0

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Main Progress Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Overall Progress */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Target className="h-6 w-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Overall Progress</span>
                  <span className="text-2xl font-bold">{progressPercentage}%</span>
                </div>
                <Progress 
                  value={progressPercentage} 
                  className="h-2"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Current Streak */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Flame className={`h-6 w-6 ${getStreakColor(streak.current)}`} />
              </div>
              <div>
                <p className="text-2xl font-bold">{streak.current}</p>
                <p className="text-sm text-muted-foreground">
                  Day Streak
                  {streak.streakBroken && (
                    <span className="text-red-500 ml-1">⚠️</span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  Best: {streak.longest} days
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tasks Completed */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {completedTasks}/{tasks.length}
                </p>
                <p className="text-sm text-muted-foreground">Tasks Done</p>
                {overdueTasks > 0 && (
                  <p className="text-xs text-red-500">
                    {overdueTasks} overdue
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Weekly Trend */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-purple-100 rounded-lg">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {trendPercentage > 0 ? '+' : ''}{trendPercentage}%
                </p>
                <p className="text-sm text-muted-foreground">Weekly Trend</p>
                <p className="text-xs text-muted-foreground">
                  {currentWeekPoints} points this week
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Activity Heat Map */}
      <ActivityHeatMap 
        data={heatMapData}
        title="Check-in Activity"
        showLegend={true}
      />

      {/* Progress Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Milestones */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              Milestones ({completedMilestones}/{milestones.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {milestones.length > 0 ? (
              <div className="space-y-3">
                {milestones.map((milestone) => (
                  <div key={milestone.id} className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-sm">{milestone.title}</h4>
                        <Badge variant="outline" className={getMilestoneStatusColor(milestone.status)}>
                          {milestone.status}
                        </Badge>
                      </div>
                      {milestone.description && (
                        <p className="text-xs text-muted-foreground mb-2">{milestone.description}</p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(milestone.targetDate).toLocaleDateString()}
                        </span>
                        {milestone.completedDate && (
                          <span className="text-green-600">
                            ✓ {new Date(milestone.completedDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="ml-4">
                      <div className="w-12 h-12 rounded-full border-4 border-gray-200 flex items-center justify-center">
                        {milestone.status === 'COMPLETED' ? (
                          <CheckCircle2 className="h-6 w-6 text-green-600" />
                        ) : milestone.status === 'OVERDUE' ? (
                          <AlertTriangle className="h-6 w-6 text-red-600" />
                        ) : (
                          <Clock className="h-6 w-6 text-gray-400" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">No milestones set</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Tasks */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              Tasks ({completedTasks}/{tasks.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {tasks.length > 0 ? (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {tasks
                  .sort((a, b) => {
                    // Sort by status priority, then by due date
                    const statusPriority = { 'OVERDUE': 0, 'IN_PROGRESS': 1, 'PENDING': 2, 'COMPLETED': 3 }
                    if (statusPriority[a.status] !== statusPriority[b.status]) {
                      return statusPriority[a.status] - statusPriority[b.status]
                    }
                    if (a.dueDate && b.dueDate) {
                      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
                    }
                    return 0
                  })
                  .map((task) => (
                    <div key={task.id} className="flex items-center justify-between p-2 rounded border">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium">{task.title}</span>
                          <Badge variant="outline" className={getTaskStatusColor(task.status)}>
                            {task.status}
                          </Badge>
                          {task.priority !== 'MEDIUM' && (
                            <Badge variant="outline" size="sm">
                              {task.priority}
                            </Badge>
                          )}
                        </div>
                        {task.dueDate && (
                          <p className="text-xs text-muted-foreground">
                            Due: {new Date(task.dueDate).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <div className="ml-2">
                        {task.status === 'COMPLETED' ? (
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                        ) : task.status === 'OVERDUE' ? (
                          <AlertTriangle className="h-5 w-5 text-red-600" />
                        ) : (
                          <Clock className="h-5 w-5 text-gray-400" />
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <CheckCircle2 className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">No tasks created</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weekly Progress Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Weekly Progress Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Simple bar chart */}
            <div className="flex items-end gap-2 h-32">
              {weeklyProgress.map((week, index) => {
                const maxPoints = Math.max(...weeklyProgress.map(w => w.progressPoints), 1)
                const height = (week.progressPoints / maxPoints) * 100
                
                return (
                  <div key={week.weekStart} className="flex-1 flex flex-col items-center">
                    <div
                      className="w-full bg-blue-500 rounded-t transition-all hover:bg-blue-600"
                      style={{ height: `${height}%` }}
                      title={`Week ${index + 1}: ${week.progressPoints} points`}
                    />
                    <div className="text-xs text-muted-foreground mt-1 text-center">
                      {new Date(week.weekStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </div>
                  </div>
                )
              })}
            </div>
            
            {/* Legend */}
            <div className="grid grid-cols-4 gap-4 text-sm">
              <div className="text-center">
                <div className="text-lg font-bold text-blue-600">
                  {weeklyProgress.reduce((sum, w) => sum + w.checkInsCount, 0)}
                </div>
                <div className="text-xs text-muted-foreground">Total Check-ins</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-green-600">
                  {weeklyProgress.reduce((sum, w) => sum + w.tasksCompleted, 0)}
                </div>
                <div className="text-xs text-muted-foreground">Tasks Completed</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-purple-600">
                  {weeklyProgress.reduce((sum, w) => sum + w.milestonesCompleted, 0)}
                </div>
                <div className="text-xs text-muted-foreground">Milestones</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-orange-600">
                  {weeklyProgress.reduce((sum, w) => sum + w.progressPoints, 0)}
                </div>
                <div className="text-xs text-muted-foreground">Total Points</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}