"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  Target, 
  Users, 
  Calendar, 
  Trophy, 
  MessageCircle,
  Zap,
  CheckCircle2,
  ArrowRight
} from "lucide-react"

interface WelcomeStepProps {
  onboardingData: {
    profile: any
    goals: any
    matching: any
  }
  user: {
    name: string
    email: string
  }
}

export function WelcomeStep({ onboardingData, user }: WelcomeStepProps) {
  const { profile, goals, matching } = onboardingData

  return (
    <div className="space-y-6">
      {/* Welcome Message */}
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
          <Trophy className="h-8 w-8 text-primary" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Welcome to Community Goals, {user.name?.split(' ')[0]}! 🎉</h2>
          <p className="text-muted-foreground mt-2">
            You're all set up and ready to start your goal achievement journey with community support.
          </p>
        </div>
      </div>

      {/* Setup Summary */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Profile Summary */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Your Profile</h3>
            </div>
            <div className="space-y-2 text-sm">
              <div>
                <span className="font-medium">Interests:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {profile.preferences?.categories.map((category: string) => (
                    <Badge key={category} variant="secondary" className="text-xs">
                      {category.replace('_', ' ')}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <span className="font-medium">Activity Level:</span>
                <Badge variant="outline" className="ml-2">
                  {profile.preferences?.activityLevel}
                </Badge>
              </div>
              <div>
                <span className="font-medium">Communication:</span>
                <Badge variant="outline" className="ml-2">
                  {profile.preferences?.communicationStyle}
                </Badge>
              </div>
              {(profile.location?.city || profile.location?.country) && (
                <div>
                  <span className="font-medium">Location:</span>
                  <span className="ml-2 text-muted-foreground">
                    {[profile.location.city, profile.location.country]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Goals Summary */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Your Goals</h3>
            </div>
            <div className="space-y-2">
              {goals.selectedGoals.slice(0, 2).map((goal: any, index: number) => (
                <div key={index} className="text-sm">
                  <div className="font-medium">{goal.title}</div>
                  <div className="text-muted-foreground text-xs">
                    {goal.framework} • {goal.category.replace('_', ' ')} • {goal.priority}
                  </div>
                </div>
              ))}
              {goals.selectedGoals.length > 2 && (
                <div className="text-xs text-muted-foreground">
                  +{goals.selectedGoals.length - 2} more goals
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* What's Next */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="p-6">
          <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            What happens next?
          </h3>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold text-primary">1</span>
              </div>
              <div>
                <h4 className="font-medium">Group Matching</h4>
                <p className="text-sm text-muted-foreground">
                  Our algorithm will find you the perfect accountability group based on your preferences and goals.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold text-primary">2</span>
              </div>
              <div>
                <h4 className="font-medium">Discord Channel</h4>
                <p className="text-sm text-muted-foreground">
                  You'll get access to your group's private Discord channel for daily check-ins and support.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold text-primary">3</span>
              </div>
              <div>
                <h4 className="font-medium">Start Your Journey</h4>
                <p className="text-sm text-muted-foreground">
                  Begin your daily check-ins, track progress, and achieve your goals together!
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Community Features Preview */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card className="text-center">
          <CardContent className="p-4">
            <CheckCircle2 className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <h4 className="font-semibold text-sm">Daily Check-ins</h4>
            <p className="text-xs text-muted-foreground">
              Track your progress and stay accountable
            </p>
          </CardContent>
        </Card>
        
        <Card className="text-center">
          <CardContent className="p-4">
            <MessageCircle className="h-8 w-8 text-blue-600 mx-auto mb-2" />
            <h4 className="font-semibold text-sm">Group Support</h4>
            <p className="text-xs text-muted-foreground">
              Get motivation from your accountability partners
            </p>
          </CardContent>
        </Card>
        
        <Card className="text-center">
          <CardContent className="p-4">
            <Trophy className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
            <h4 className="font-semibold text-sm">Earn Badges</h4>
            <p className="text-xs text-muted-foreground">
              Unlock achievements as you progress
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Final Message */}
      <Card className="bg-gradient-to-r from-primary/10 to-blue-600/10 border-primary/20">
        <CardContent className="p-6 text-center">
          <div className="space-y-3">
            <Calendar className="h-8 w-8 text-primary mx-auto" />
            <div>
              <h3 className="font-semibold">Ready for your 90-day transformation?</h3>
              <p className="text-sm text-muted-foreground">
                You're about to join a community of goal-achievers who will support you every step of the way.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 text-sm font-medium text-primary">
              <span>Let's make it happen</span>
              <ArrowRight className="h-4 w-4" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}