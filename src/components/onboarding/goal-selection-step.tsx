"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { 
  Target,
  Plus,
  X,
  Zap,
  Trophy,
  Calendar,
  CheckSquare,
  Compass,
  Milestone
} from "lucide-react"

const goalFrameworks = [
  {
    id: 'SMART',
    name: 'SMART Goals',
    description: 'Specific, Measurable, Achievable, Relevant, Time-bound',
    icon: Target,
    color: 'bg-blue-100 text-blue-700'
  },
  {
    id: 'OKR',
    name: 'OKRs',
    description: 'Objectives & Key Results for ambitious goals',
    icon: Trophy,
    color: 'bg-purple-100 text-purple-700'
  },
  {
    id: 'ATOMIC_HABITS',
    name: 'Atomic Habits',
    description: '1% daily improvements and habit stacking',
    icon: Zap,
    color: 'bg-green-100 text-green-700'
  },
  {
    id: 'SPRINT_90',
    name: '90-Day Sprint',
    description: 'Intensive quarterly focus periods',
    icon: Calendar,
    color: 'bg-orange-100 text-orange-700'
  },
  {
    id: 'MILESTONE',
    name: 'Milestone-Based',
    description: 'Break down into checkpoint achievements',
    icon: Milestone,
    color: 'bg-teal-100 text-teal-700'
  }
]

const goalCategories = [
  { id: 'FITNESS_HEALTH', label: 'Fitness & Health' },
  { id: 'BUSINESS_CAREER', label: 'Business & Career' },
  { id: 'RELATIONSHIPS', label: 'Relationships' },
  { id: 'PERSONAL_DEVELOPMENT', label: 'Personal Development' },
  { id: 'FINANCIAL', label: 'Financial' },
  { id: 'EDUCATION', label: 'Education' },
  { id: 'CREATIVE', label: 'Creative' },
  { id: 'SPIRITUAL', label: 'Spiritual' }
]

interface Goal {
  id: string
  title: string
  framework: string
  category: string
  priority: string
  targetDate: string
  description?: string
}

interface GoalSelectionStepProps {
  data: {
    selectedGoals: Goal[]
  }
  onUpdate: (data: any) => void
}

export function GoalSelectionStep({ data, onUpdate }: GoalSelectionStepProps) {
  const [goals, setGoals] = useState<Goal[]>(data.selectedGoals || [])
  const [showAddForm, setShowAddForm] = useState(false)
  const [newGoal, setNewGoal] = useState<Partial<Goal>>({
    title: '',
    framework: '',
    category: '',
    priority: 'MEDIUM',
    targetDate: '',
    description: ''
  })

  useEffect(() => {
    onUpdate({ selectedGoals: goals })
  }, [goals, onUpdate])

  const handleAddGoal = () => {
    if (newGoal.title && newGoal.framework && newGoal.category && newGoal.targetDate) {
      const goal: Goal = {
        id: Math.random().toString(36).substring(7),
        title: newGoal.title!,
        framework: newGoal.framework!,
        category: newGoal.category!,
        priority: newGoal.priority!,
        targetDate: newGoal.targetDate!,
        description: newGoal.description
      }
      
      setGoals(prev => [...prev, goal])
      setNewGoal({
        title: '',
        framework: '',
        category: '',
        priority: 'MEDIUM',
        targetDate: '',
        description: ''
      })
      setShowAddForm(false)
    }
  }

  const handleRemoveGoal = (goalId: string) => {
    setGoals(prev => prev.filter(goal => goal.id !== goalId))
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'LOW': return 'bg-gray-100 text-gray-700'
      case 'MEDIUM': return 'bg-blue-100 text-blue-700'
      case 'HIGH': return 'bg-orange-100 text-orange-700'
      case 'CRITICAL': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getFrameworkInfo = (frameworkId: string) => {
    return goalFrameworks.find(f => f.id === frameworkId)
  }

  const getCategoryLabel = (categoryId: string) => {
    return goalCategories.find(c => c.id === categoryId)?.label || categoryId
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <p className="text-muted-foreground">
          Set up your initial goals to get started with Community Goals. 
          You can always add more later!
        </p>
      </div>

      {/* Framework Info */}
      <div className="space-y-3">
        <Label className="text-base font-semibold">Choose Your Goal Framework</Label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {goalFrameworks.map((framework) => {
            const Icon = framework.icon
            return (
              <Card key={framework.id} className="hover:shadow-md transition-all">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${framework.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-sm">{framework.name}</h4>
                      <p className="text-xs text-muted-foreground">{framework.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Current Goals */}
      {goals.length > 0 && (
        <div className="space-y-3">
          <Label className="text-base font-semibold">Your Goals</Label>
          <div className="space-y-3">
            {goals.map((goal) => {
              const framework = getFrameworkInfo(goal.framework)
              const FrameworkIcon = framework?.icon || Target
              
              return (
                <Card key={goal.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold">{goal.title}</h4>
                          <Badge variant="outline" className={getPriorityColor(goal.priority)}>
                            {goal.priority}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <FrameworkIcon className="h-3 w-3" />
                            {framework?.name}
                          </div>
                          <div className="flex items-center gap-1">
                            <Compass className="h-3 w-3" />
                            {getCategoryLabel(goal.category)}
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(goal.targetDate).toLocaleDateString()}
                          </div>
                        </div>
                        
                        {goal.description && (
                          <p className="text-sm text-muted-foreground">{goal.description}</p>
                        )}
                      </div>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveGoal(goal.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* Add Goal Form */}
      {showAddForm ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Add New Goal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="goalTitle">Goal Title *</Label>
              <Input
                id="goalTitle"
                placeholder="e.g., Run a marathon, Learn Spanish, Save $10,000"
                value={newGoal.title}
                onChange={(e) => setNewGoal(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="framework">Framework *</Label>
                <Select
                  value={newGoal.framework}
                  onValueChange={(value) => setNewGoal(prev => ({ ...prev, framework: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose framework" />
                  </SelectTrigger>
                  <SelectContent>
                    {goalFrameworks.map((framework) => (
                      <SelectItem key={framework.id} value={framework.id}>
                        {framework.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select
                  value={newGoal.category}
                  onValueChange={(value) => setNewGoal(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose category" />
                  </SelectTrigger>
                  <SelectContent>
                    {goalCategories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Select
                  value={newGoal.priority}
                  onValueChange={(value) => setNewGoal(prev => ({ ...prev, priority: value }))}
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

              <div className="space-y-2">
                <Label htmlFor="targetDate">Target Date *</Label>
                <Input
                  id="targetDate"
                  type="date"
                  value={newGoal.targetDate}
                  onChange={(e) => setNewGoal(prev => ({ ...prev, targetDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                placeholder="Add more details about your goal..."
                value={newGoal.description}
                onChange={(e) => setNewGoal(prev => ({ ...prev, description: e.target.value }))}
                className="min-h-[80px]"
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={handleAddGoal}>
                <CheckSquare className="h-4 w-4 mr-2" />
                Add Goal
              </Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Button
          variant="outline"
          onClick={() => setShowAddForm(true)}
          className="w-full"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Your First Goal
        </Button>
      )}

      {goals.length > 0 && (
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Great start! You have {goals.length} goal{goals.length > 1 ? 's' : ''} ready to go.
          </p>
        </div>
      )}
    </div>
  )
}