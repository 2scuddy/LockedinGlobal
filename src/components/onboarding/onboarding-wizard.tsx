"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Target, ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react"
import { ProfileSetupStep } from "./profile-setup-step"
import { GoalSelectionStep } from "./goal-selection-step"
import { GroupMatchingStep } from "./group-matching-step"
import { WelcomeStep } from "./welcome-step"

export type OnboardingStep = 'profile' | 'goals' | 'matching' | 'welcome'

interface OnboardingData {
  profile: {
    bio?: string
    location?: {
      city?: string
      country?: string
    }
    preferences?: {
      categories: string[]
      activityLevel: 'LOW' | 'MEDIUM' | 'HIGH'
      communicationStyle: 'SUPPORTIVE' | 'DIRECT' | 'MOTIVATIONAL'
    }
  }
  goals: {
    selectedGoals: {
      id: string
      title: string
      framework: string
      category: string
      priority: string
      targetDate: string
      description?: string
    }[]
  }
  matching: {
    groupPreferences?: {
      maxSize?: number
      ageRange?: { min: number; max: number }
      locationImportance: 'LOW' | 'MEDIUM' | 'HIGH'
    }
  }
  welcome?: any
}

const steps: { key: OnboardingStep; title: string; description: string }[] = [
  {
    key: 'profile',
    title: 'Profile Setup',
    description: 'Tell us about yourself'
  },
  {
    key: 'goals',
    title: 'Goal Selection',
    description: 'What do you want to achieve?'
  },
  {
    key: 'matching',
    title: 'Group Preferences',
    description: 'Find your accountability partners'
  },
  {
    key: 'welcome',
    title: 'Welcome!',
    description: 'You\'re all set to start'
  }
]

export function OnboardingWizard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('profile')
  const [onboardingData, setOnboardingData] = useState<OnboardingData>({
    profile: {},
    goals: { selectedGoals: [] },
    matching: {},
    welcome: {}
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    }
  }, [status, router])

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  const currentStepIndex = steps.findIndex(step => step.key === currentStep)
  const progress = ((currentStepIndex + 1) / steps.length) * 100

  const handleNext = () => {
    const nextIndex = currentStepIndex + 1
    if (nextIndex < steps.length) {
      setCurrentStep(steps[nextIndex].key)
    }
  }

  const handlePrevious = () => {
    const prevIndex = currentStepIndex - 1
    if (prevIndex >= 0) {
      setCurrentStep(steps[prevIndex].key)
    }
  }

  const handleStepData = (stepKey: OnboardingStep, data: any) => {
    setOnboardingData(prev => ({
      ...prev,
      [stepKey]: { ...prev[stepKey], ...data }
    }))
  }

  const handleFinish = async () => {
    setIsSubmitting(true)
    
    try {
      // Save onboarding data to backend
      const response = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(onboardingData)
      })

      if (response.ok) {
        // Redirect to dashboard
        router.push('/dashboard')
      } else {
        console.error('Failed to save onboarding data')
      }
    } catch (error) {
      console.error('Error during onboarding completion:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const canProceed = () => {
    switch (currentStep) {
      case 'profile':
        return onboardingData.profile.preferences?.categories && onboardingData.profile.preferences.categories.length > 0
      case 'goals':
        return onboardingData.goals.selectedGoals.length > 0
      case 'matching':
        return true // Matching step is optional configuration
      case 'welcome':
        return true
      default:
        return false
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center">
          <div className="flex items-center space-x-2">
            <Target className="h-8 w-8 text-primary" />
            <span className="text-2xl font-heading font-bold gradient-text">
              Community Goals
            </span>
          </div>
          <div className="ml-auto">
            <Badge variant="secondary">
              Step {currentStepIndex + 1} of {steps.length}
            </Badge>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="border-b bg-background/50">
        <div className="container py-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">{steps[currentStepIndex].title}</span>
              <span className="text-muted-foreground">{Math.round(progress)}% complete</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container py-8">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">{steps[currentStepIndex].title}</CardTitle>
              <p className="text-muted-foreground">{steps[currentStepIndex].description}</p>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Step Content */}
              {currentStep === 'profile' && (
                <ProfileSetupStep
                  data={onboardingData.profile}
                  onUpdate={(data) => handleStepData('profile', data)}
                />
              )}
              
              {currentStep === 'goals' && (
                <GoalSelectionStep
                  data={onboardingData.goals}
                  onUpdate={(data) => handleStepData('goals', data)}
                />
              )}
              
              {currentStep === 'matching' && (
                <GroupMatchingStep
                  data={onboardingData.matching}
                  onUpdate={(data) => handleStepData('matching', data)}
                  userPreferences={onboardingData.profile.preferences}
                />
              )}
              
              {currentStep === 'welcome' && (
                <WelcomeStep
                  onboardingData={onboardingData}
                  user={session.user}
                />
              )}

              {/* Navigation */}
              <div className="flex justify-between pt-6 border-t">
                <Button
                  variant="outline"
                  onClick={handlePrevious}
                  disabled={currentStepIndex === 0}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Previous
                </Button>

                {currentStep === 'welcome' ? (
                  <Button
                    onClick={handleFinish}
                    disabled={isSubmitting}
                    className="min-w-[140px]"
                  >
                    {isSubmitting ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    ) : (
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                    )}
                    {isSubmitting ? 'Finishing...' : 'Get Started!'}
                  </Button>
                ) : (
                  <Button
                    onClick={handleNext}
                    disabled={!canProceed()}
                  >
                    Next
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}