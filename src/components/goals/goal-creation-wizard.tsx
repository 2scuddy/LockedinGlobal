"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { 
  Target,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles
} from "lucide-react"
import { goalFrameworks, FrameworkTemplate } from "@/lib/goal-frameworks/templates"
import { GoalFramework, GoalCategory } from "@/types"
import { FrameworkSelector } from "./framework-selector"
import { GoalFormBuilder } from "./goal-form-builder"
import { AIBreakdownPreview } from "./ai-breakdown-preview"

export type GoalCreationStep = 'framework' | 'details' | 'breakdown' | 'review'

interface GoalCreationWizardProps {
  onComplete: (goalData: any) => void
  onCancel: () => void
  initialCategory?: GoalCategory
}

export function GoalCreationWizard({ 
  onComplete, 
  onCancel, 
  initialCategory 
}: GoalCreationWizardProps) {
  const [currentStep, setCurrentStep] = useState<GoalCreationStep>('framework')
  const [selectedFramework, setSelectedFramework] = useState<FrameworkTemplate | null>(null)
  const [goalData, setGoalData] = useState<Record<string, any>>({})
  const [aiBreakdown, setAiBreakdown] = useState<any>(null)
  const [isGeneratingBreakdown, setIsGeneratingBreakdown] = useState(false)

  const steps: { key: GoalCreationStep; title: string; description: string }[] = [
    {
      key: 'framework',
      title: 'Choose Framework',
      description: 'Select the goal methodology that fits your style'
    },
    {
      key: 'details',
      title: 'Goal Details',
      description: 'Fill in the specific details of your goal'
    },
    {
      key: 'breakdown',
      title: 'AI Breakdown',
      description: 'Get AI-generated tasks and milestones'
    },
    {
      key: 'review',
      title: 'Review & Create',
      description: 'Review everything and create your goal'
    }
  ]

  const currentStepIndex = steps.findIndex(step => step.key === currentStep)
  const progress = ((currentStepIndex + 1) / steps.length) * 100

  const handleNext = async () => {
    const nextIndex = currentStepIndex + 1
    if (nextIndex < steps.length) {
      const nextStep = steps[nextIndex].key
      
      // If moving to breakdown step, generate AI breakdown
      if (nextStep === 'breakdown' && selectedFramework) {
        setIsGeneratingBreakdown(true)
        try {
          const breakdown = await generateAIBreakdown()
          setAiBreakdown(breakdown)
        } catch (error) {
          console.error('Failed to generate AI breakdown:', error)
        } finally {
          setIsGeneratingBreakdown(false)
        }
      }
      
      setCurrentStep(nextStep)
    }
  }

  const handlePrevious = () => {
    const prevIndex = currentStepIndex - 1
    if (prevIndex >= 0) {
      setCurrentStep(steps[prevIndex].key)
    }
  }

  const generateAIBreakdown = async () => {
    if (!selectedFramework) return null

    try {
      const response = await fetch('/api/goals/ai-breakdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          framework: selectedFramework.id,
          goalData,
          category: initialCategory || 'PERSONAL_DEVELOPMENT'
        })
      })

      if (!response.ok) {
        throw new Error('Failed to generate breakdown')
      }

      return await response.json()
    } catch (error) {
      console.error('AI breakdown generation failed:', error)
      return null
    }
  }

  const handleComplete = () => {
    const completeGoalData = {
      framework: selectedFramework?.id,
      ...goalData,
      aiBreakdown,
      category: initialCategory || 'PERSONAL_DEVELOPMENT'
    }
    onComplete(completeGoalData)
  }

  const canProceed = () => {
    switch (currentStep) {
      case 'framework':
        return selectedFramework !== null
      case 'details':
        if (!selectedFramework) return false
        const requiredFields = selectedFramework.fields.filter(field => field.required)
        return requiredFields.every(field => goalData[field.id]?.trim())
      case 'breakdown':
        return true // AI breakdown is optional
      case 'review':
        return true
      default:
        return false
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Target className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-heading font-bold">Create New Goal</h1>
          </div>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        </div>

        {/* Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">{steps[currentStepIndex].title}</span>
            <span className="text-muted-foreground">{Math.round(progress)}% complete</span>
          </div>
          <Progress value={progress} className="h-2" />
          <p className="text-sm text-muted-foreground">
            {steps[currentStepIndex].description}
          </p>
        </div>
      </div>

      {/* Step Content */}
      <div className="space-y-6">
        {currentStep === 'framework' && (
          <FrameworkSelector
            selectedFramework={selectedFramework}
            onFrameworkSelect={setSelectedFramework}
            preferredCategory={initialCategory}
          />
        )}

        {currentStep === 'details' && selectedFramework && (
          <GoalFormBuilder
            framework={selectedFramework}
            data={goalData}
            onUpdate={setGoalData}
          />
        )}

        {currentStep === 'breakdown' && (
          <div className="space-y-6">
            {isGeneratingBreakdown ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <div className="space-y-4">
                    <Sparkles className="h-12 w-12 text-primary mx-auto animate-pulse" />
                    <div>
                      <h3 className="font-semibold text-lg">Generating Your Action Plan</h3>
                      <p className="text-muted-foreground">
                        AI is analyzing your goal and creating personalized tasks and milestones...
                      </p>
                    </div>
                    <div className="w-full max-w-xs mx-auto">
                      <Progress value={65} className="h-2" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <AIBreakdownPreview
                breakdown={aiBreakdown}
                onUpdate={setAiBreakdown}
                framework={selectedFramework}
              />
            )}
          </div>
        )}

        {currentStep === 'review' && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Goal Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <span className="font-medium">Framework:</span>
                  <Badge variant="secondary" className="ml-2">
                    {selectedFramework?.name}
                  </Badge>
                </div>
                
                {Object.entries(goalData).map(([key, value]) => {
                  const field = selectedFramework?.fields.find(f => f.id === key)
                  if (!field || !value) return null
                  
                  return (
                    <div key={key}>
                      <span className="font-medium">{field.label}:</span>
                      <p className="text-sm text-muted-foreground mt-1">
                        {String(value)}
                      </p>
                    </div>
                  )
                })}

                {aiBreakdown && (
                  <div>
                    <span className="font-medium">AI-Generated Plan:</span>
                    <div className="mt-2 space-y-2">
                      <div className="flex gap-4 text-sm">
                        <span>{aiBreakdown.tasks?.length || 0} tasks</span>
                        <span>{aiBreakdown.milestones?.length || 0} milestones</span>
                        {aiBreakdown.habits && (
                          <span>{aiBreakdown.habits.length} habits</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between pt-6">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStepIndex === 0}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>

          {currentStep === 'review' ? (
            <Button
              onClick={handleComplete}
              disabled={!canProceed()}
              className="min-w-[140px]"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Create Goal
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              disabled={!canProceed() || isGeneratingBreakdown}
            >
              {isGeneratingBreakdown ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Generating...
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}