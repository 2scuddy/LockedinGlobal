"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { 
  CheckSquare, 
  Calendar, 
  Target, 
  Edit3, 
  Trash2, 
  Plus,
  Sparkles,
  Clock,
  Flag
} from "lucide-react"
import { FrameworkTemplate } from "@/lib/goal-frameworks/templates"

interface AIBreakdownPreviewProps {
  breakdown: any
  onUpdate: (breakdown: any) => void
  framework: FrameworkTemplate | null
}

export function AIBreakdownPreview({ breakdown, onUpdate, framework }: AIBreakdownPreviewProps) {
  const [editingTask, setEditingTask] = useState<string | null>(null)
  const [editingMilestone, setEditingMilestone] = useState<string | null>(null)

  if (!breakdown) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Sparkles className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold text-lg mb-2">AI Breakdown Not Available</h3>
          <p className="text-muted-foreground mb-4">
            We couldn't generate an AI breakdown for your goal, but you can still create it manually.
          </p>
          <Button variant="outline">
            Skip AI Breakdown
          </Button>
        </CardContent>
      </Card>
    )
  }

  const handleTaskEdit = (taskIndex: number, field: string, value: string) => {
    const updatedBreakdown = { ...breakdown }
    updatedBreakdown.tasks[taskIndex][field] = value
    onUpdate(updatedBreakdown)
  }

  const handleMilestoneEdit = (milestoneIndex: number, field: string, value: string) => {
    const updatedBreakdown = { ...breakdown }
    updatedBreakdown.milestones[milestoneIndex][field] = value
    onUpdate(updatedBreakdown)
  }

  const handleTaskDelete = (taskIndex: number) => {
    const updatedBreakdown = { ...breakdown }
    updatedBreakdown.tasks = updatedBreakdown.tasks.filter((_: any, index: number) => index !== taskIndex)
    onUpdate(updatedBreakdown)
  }

  const handleMilestoneDelete = (milestoneIndex: number) => {
    const updatedBreakdown = { ...breakdown }
    updatedBreakdown.milestones = updatedBreakdown.milestones.filter((_: any, index: number) => index !== milestoneIndex)
    onUpdate(updatedBreakdown)
  }

  const addNewTask = () => {
    const updatedBreakdown = { ...breakdown }
    updatedBreakdown.tasks = updatedBreakdown.tasks || []
    updatedBreakdown.tasks.push({
      title: "New Task",
      description: "Add description...",
      estimatedTime: 30,
      priority: "MEDIUM",
      category: "execution"
    })
    onUpdate(updatedBreakdown)
  }

  const addNewMilestone = () => {
    const updatedBreakdown = { ...breakdown }
    updatedBreakdown.milestones = updatedBreakdown.milestones || []
    updatedBreakdown.milestones.push({
      title: "New Milestone",
      description: "Add description...",
      targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      criteria: ["Define success criteria"]
    })
    onUpdate(updatedBreakdown)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'bg-red-100 text-red-700'
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-700'
      case 'LOW': return 'bg-green-100 text-green-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2">
          <Sparkles className="h-6 w-6 text-primary" />
          <h2 className="text-xl font-semibold">AI-Generated Action Plan</h2>
        </div>
        <p className="text-muted-foreground">
          Review and customize your personalized breakdown. You can edit, add, or remove items.
        </p>
      </div>

      {/* Tasks Section */}
      {breakdown.tasks && breakdown.tasks.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5" />
                Tasks ({breakdown.tasks.length})
              </CardTitle>
              <Button variant="outline" size="sm" onClick={addNewTask}>
                <Plus className="h-4 w-4 mr-2" />
                Add Task
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {breakdown.tasks.map((task: any, index: number) => (
              <Card key={index} className="bg-muted/50">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 space-y-2">
                      {editingTask === `task-${index}` ? (
                        <Textarea
                          value={task.title}
                          onChange={(e) => handleTaskEdit(index, 'title', e.target.value)}
                          className="font-medium resize-none"
                          rows={1}
                        />
                      ) : (
                        <h4 className="font-medium">{task.title}</h4>
                      )}
                      
                      {editingTask === `task-${index}` ? (
                        <Textarea
                          value={task.description}
                          onChange={(e) => handleTaskEdit(index, 'description', e.target.value)}
                          className="text-sm resize-none"
                          rows={2}
                        />
                      ) : (
                        <p className="text-sm text-muted-foreground">{task.description}</p>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingTask(
                          editingTask === `task-${index}` ? null : `task-${index}`
                        )}
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleTaskDelete(index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 text-xs">
                    <Badge variant="outline" className={getPriorityColor(task.priority)}>
                      {task.priority}
                    </Badge>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {task.estimatedTime} min
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Target className="h-3 w-3" />
                      {task.category}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Milestones Section */}
      {breakdown.milestones && breakdown.milestones.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Flag className="h-5 w-5" />
                Milestones ({breakdown.milestones.length})
              </CardTitle>
              <Button variant="outline" size="sm" onClick={addNewMilestone}>
                <Plus className="h-4 w-4 mr-2" />
                Add Milestone
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {breakdown.milestones.map((milestone: any, index: number) => (
              <Card key={index} className="bg-muted/50">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 space-y-2">
                      {editingMilestone === `milestone-${index}` ? (
                        <Textarea
                          value={milestone.title}
                          onChange={(e) => handleMilestoneEdit(index, 'title', e.target.value)}
                          className="font-medium resize-none"
                          rows={1}
                        />
                      ) : (
                        <h4 className="font-medium">{milestone.title}</h4>
                      )}
                      
                      {editingMilestone === `milestone-${index}` ? (
                        <Textarea
                          value={milestone.description}
                          onChange={(e) => handleMilestoneEdit(index, 'description', e.target.value)}
                          className="text-sm resize-none"
                          rows={2}
                        />
                      ) : (
                        <p className="text-sm text-muted-foreground">{milestone.description}</p>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingMilestone(
                          editingMilestone === `milestone-${index}` ? null : `milestone-${index}`
                        )}
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleMilestoneDelete(index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 text-xs">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {new Date(milestone.targetDate).toLocaleDateString()}
                    </div>
                    {milestone.criteria && milestone.criteria.length > 0 && (
                      <Badge variant="outline">
                        {milestone.criteria.length} criteria
                      </Badge>
                    )}
                  </div>

                  {milestone.criteria && milestone.criteria.length > 0 && (
                    <div className="mt-2 pt-2 border-t">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Success Criteria:</p>
                      <ul className="text-xs text-muted-foreground space-y-1">
                        {milestone.criteria.slice(0, 2).map((criteria: string, cIndex: number) => (
                          <li key={cIndex} className="flex items-start gap-1">
                            <span className="text-primary">•</span>
                            <span>{criteria}</span>
                          </li>
                        ))}
                        {milestone.criteria.length > 2 && (
                          <li className="text-muted-foreground">
                            +{milestone.criteria.length - 2} more criteria
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Habits Section (for applicable frameworks) */}
      {breakdown.habits && breakdown.habits.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Daily Habits ({breakdown.habits.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {breakdown.habits.map((habit: any, index: number) => (
              <Card key={index} className="bg-muted/50">
                <CardContent className="p-4">
                  <h4 className="font-medium mb-2">{habit.title}</h4>
                  <div className="grid md:grid-cols-3 gap-2 text-sm">
                    <div>
                      <span className="font-medium text-muted-foreground">Cue:</span>
                      <p className="text-xs">{habit.cue}</p>
                    </div>
                    <div>
                      <span className="font-medium text-muted-foreground">Routine:</span>
                      <p className="text-xs">{habit.routine}</p>
                    </div>
                    <div>
                      <span className="font-medium text-muted-foreground">Reward:</span>
                      <p className="text-xs">{habit.reward}</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="mt-2">
                    {habit.frequency}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      )}

      {/* AI Insights */}
      {breakdown.insights && (
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              AI Insights & Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {breakdown.insights.recommendations && breakdown.insights.recommendations.length > 0 && (
              <div>
                <h4 className="font-medium text-sm mb-2">Recommendations:</h4>
                <ul className="space-y-1">
                  {breakdown.insights.recommendations.map((rec: string, index: number) => (
                    <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {breakdown.insights.potentialChallenges && breakdown.insights.potentialChallenges.length > 0 && (
              <div>
                <h4 className="font-medium text-sm mb-2">Potential Challenges:</h4>
                <ul className="space-y-1">
                  {breakdown.insights.potentialChallenges.map((challenge: string, index: number) => (
                    <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-amber-600">⚠</span>
                      <span>{challenge}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {breakdown.insights.successTips && breakdown.insights.successTips.length > 0 && (
              <div>
                <h4 className="font-medium text-sm mb-2">Success Tips:</h4>
                <ul className="space-y-1">
                  {breakdown.insights.successTips.map((tip: string, index: number) => (
                    <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-green-600">✓</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}