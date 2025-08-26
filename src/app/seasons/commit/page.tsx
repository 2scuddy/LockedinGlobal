'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { 
  Calendar, 
  Clock, 
  Users, 
  Target, 
  CheckCircle, 
  Star,
  ArrowRight,
  Info,
  Heart,
  Trophy,
  Zap
} from 'lucide-react'

interface SeasonData {
  id: string
  name: string
  description: string | null
  startDate: string
  endDate: string
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED'
}

interface SeasonCommitment {
  goals: string[]
  commitmentsText: string
  expectedOutcomes: string
  timeCommitment: number
  accountabilityPreferences: {
    checkInFrequency: 'DAILY' | 'WEEKLY' | 'BI_WEEKLY'
    groupSize: 'SMALL' | 'MEDIUM' | 'LARGE'
    mentorshipRole: 'MENTOR' | 'MENTEE' | 'PEER'
  }
}

export default function SeasonCommitmentPage() {
  const { data: session } = useSession()
  const [season, setSeason] = useState<SeasonData | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [step, setStep] = useState(1)
  const [commitment, setCommitment] = useState<SeasonCommitment>({
    goals: [],
    commitmentsText: '',
    expectedOutcomes: '',
    timeCommitment: 5,
    accountabilityPreferences: {
      checkInFrequency: 'WEEKLY',
      groupSize: 'MEDIUM',
      mentorshipRole: 'PEER',
    },
  })

  const goalOptions = [
    'Lose weight and get fit',
    'Build muscle and strength',
    'Learn a new skill',
    'Start a business',
    'Read more books',
    'Improve relationships',
    'Advance career',
    'Save money',
    'Travel more',
    'Practice mindfulness',
    'Learn to cook',
    'Write a book',
    'Other (specify in commitments)',
  ]

  useEffect(() => {
    loadUpcomingSeason()
  }, [])

  const loadUpcomingSeason = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/seasons?type=upcoming')
      const data = await response.json()
      
      if (response.ok && data.data) {
        setSeason(data.data)
      }
    } catch (error) {
      console.error('Error loading upcoming season:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleGoalToggle = (goal: string) => {
    setCommitment(prev => ({
      ...prev,
      goals: prev.goals.includes(goal)
        ? prev.goals.filter(g => g !== goal)
        : [...prev.goals, goal]
    }))
  }

  const submitCommitment = async () => {
    if (!season || commitment.goals.length === 0) return

    try {
      setSubmitting(true)
      
      const response = await fetch('/api/seasons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'commit',
          seasonId: season.id,
          ...commitment,
        }),
      })

      if (response.ok) {
        alert('Your season commitment has been registered! You\'ll receive updates about group assignments.')
        setStep(4) // Success step
      } else {
        const error = await response.json()
        alert(`Error: ${error.error}`)
      }
    } catch (error) {
      console.error('Error submitting commitment:', error)
      alert('Failed to submit commitment. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getDaysUntilStart = (startDate: string) => {
    const start = new Date(startDate)
    const now = new Date()
    const diffTime = start.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return Math.max(0, diffDays)
  }

  if (!session) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-600 mb-4">Season Commitment</h1>
          <p className="text-gray-500">Please sign in to register for the upcoming season.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-full mb-4" />
              <Skeleton className="h-4 w-3/4 mb-4" />
              <Skeleton className="h-10 w-32" />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (!season) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Card>
          <CardContent className="p-8 text-center">
            <Calendar className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Upcoming Season</h2>
            <p className="text-gray-600">
              There's currently no upcoming season open for registration. 
              Check back soon for the next 90-day challenge!
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Star className="h-8 w-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-gray-900">Season Commitment</h1>
        </div>
        <p className="text-gray-600">
          Register for the upcoming 90-day transformation journey and commit to your goals.
        </p>
      </div>

      {/* Season Info */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-yellow-600" />
            {season.name}
          </CardTitle>
          {season.description && (
            <CardDescription>{season.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium">Start Date</p>
                <p className="text-sm text-gray-600">{formatDate(season.startDate)}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Clock className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium">Duration</p>
                <p className="text-sm text-gray-600">90 Days</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Zap className="h-5 w-5 text-purple-600" />
              <div>
                <p className="text-sm font-medium">Days Until Start</p>
                <p className="text-sm text-gray-600">{getDaysUntilStart(season.startDate)} days</p>
              </div>
            </div>
          </div>

          <Alert className="mt-6">
            <Info className="h-4 w-4" />
            <AlertDescription>
              <strong>Limited Time:</strong> Registration closes 3 days before the season starts. 
              Secure your spot and be part of a supportive community working toward similar goals.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {[1, 2, 3, 4].map((stepNum) => (
            <div key={stepNum} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step >= stepNum
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}>
                {step > stepNum ? <CheckCircle className="h-4 w-4" /> : stepNum}
              </div>
              {stepNum < 4 && (
                <div className={`h-0.5 w-20 ${
                  step > stepNum ? 'bg-blue-600' : 'bg-gray-200'
                }`} />
              )}
            </div>
          ))}
        </div>
        
        <div className="flex justify-between mt-2 text-xs text-gray-600">
          <span>Choose Goals</span>
          <span>Commitments</span>
          <span>Preferences</span>
          <span>Complete</span>
        </div>
      </div>

      {/* Step Content */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Choose Your Goals</CardTitle>
            <CardDescription>
              Select the goals you want to focus on during this 90-day season. Choose 1-3 goals for best results.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {goalOptions.map((goal) => (
                <div key={goal} className="flex items-center space-x-2">
                  <Checkbox
                    id={goal}
                    checked={commitment.goals.includes(goal)}
                    onCheckedChange={() => handleGoalToggle(goal)}
                  />
                  <Label htmlFor={goal} className="text-sm cursor-pointer">
                    {goal}
                  </Label>
                </div>
              ))}
            </div>

            {commitment.goals.length > 0 && (
              <div className="mt-6">
                <Label>Selected Goals ({commitment.goals.length})</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {commitment.goals.map((goal) => (
                    <Badge key={goal} variant="secondary">
                      {goal}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-between pt-6">
              <div /> {/* Spacer */}
              <Button 
                onClick={() => setStep(2)}
                disabled={commitment.goals.length === 0}
                className="flex items-center gap-2"
              >
                Next Step
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Your Commitments</CardTitle>
            <CardDescription>
              Describe what you're committing to and what you hope to achieve.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="commitments">Commitments & Action Plan</Label>
              <Textarea
                id="commitments"
                value={commitment.commitmentsText}
                onChange={(e) => setCommitment(prev => ({ ...prev, commitmentsText: e.target.value }))}
                placeholder="Describe what specific actions you'll take daily/weekly to achieve your goals. Be specific about your routine, habits, and milestones..."
                rows={4}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="outcomes">Expected Outcomes</Label>
              <Textarea
                id="outcomes"
                value={commitment.expectedOutcomes}
                onChange={(e) => setCommitment(prev => ({ ...prev, expectedOutcomes: e.target.value }))}
                placeholder="What specific results do you expect to achieve by the end of 90 days? How will you measure success?"
                rows={3}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="timeCommitment">Time Commitment (hours per week)</Label>
              <Input
                id="timeCommitment"
                type="number"
                min="1"
                max="40"
                value={commitment.timeCommitment}
                onChange={(e) => setCommitment(prev => ({ 
                  ...prev, 
                  timeCommitment: parseInt(e.target.value) || 5 
                }))}
                className="mt-1 w-32"
              />
              <p className="text-sm text-gray-600 mt-1">
                Realistic weekly time you can dedicate to your goals
              </p>
            </div>

            <div className="flex justify-between pt-6">
              <Button 
                variant="outline"
                onClick={() => setStep(1)}
              >
                Previous
              </Button>
              <Button 
                onClick={() => setStep(3)}
                disabled={!commitment.commitmentsText.trim() || !commitment.expectedOutcomes.trim()}
                className="flex items-center gap-2"
              >
                Next Step
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Accountability Preferences</CardTitle>
            <CardDescription>
              Set your preferences for group dynamics and check-in frequency.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label>Check-in Frequency</Label>
              <Select
                value={commitment.accountabilityPreferences.checkInFrequency}
                onValueChange={(value) => setCommitment(prev => ({
                  ...prev,
                  accountabilityPreferences: {
                    ...prev.accountabilityPreferences,
                    checkInFrequency: value as any
                  }
                }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DAILY">Daily - High accountability</SelectItem>
                  <SelectItem value="WEEKLY">Weekly - Balanced approach</SelectItem>
                  <SelectItem value="BI_WEEKLY">Bi-weekly - Flexible schedule</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Preferred Group Size</Label>
              <Select
                value={commitment.accountabilityPreferences.groupSize}
                onValueChange={(value) => setCommitment(prev => ({
                  ...prev,
                  accountabilityPreferences: {
                    ...prev.accountabilityPreferences,
                    groupSize: value as any
                  }
                }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SMALL">Small (4-6 people) - Intimate setting</SelectItem>
                  <SelectItem value="MEDIUM">Medium (6-10 people) - Balanced energy</SelectItem>
                  <SelectItem value="LARGE">Large (10+ people) - High energy</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Mentorship Role</Label>
              <Select
                value={commitment.accountabilityPreferences.mentorshipRole}
                onValueChange={(value) => setCommitment(prev => ({
                  ...prev,
                  accountabilityPreferences: {
                    ...prev.accountabilityPreferences,
                    mentorshipRole: value as any
                  }
                }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MENTOR">Mentor - Help guide others</SelectItem>
                  <SelectItem value="MENTEE">Mentee - Seek guidance</SelectItem>
                  <SelectItem value="PEER">Peer - Equal partnership</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-between pt-6">
              <Button 
                variant="outline"
                onClick={() => setStep(2)}
              >
                Previous
              </Button>
              <Button 
                onClick={submitCommitment}
                disabled={submitting}
                className="flex items-center gap-2"
              >
                {submitting ? 'Registering...' : 'Complete Registration'}
                <Heart className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 4 && (
        <Card>
          <CardContent className="p-8 text-center">
            <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-green-800 mb-2">Registration Complete!</h2>
            <p className="text-gray-600 mb-6">
              Your commitment for {season.name} has been registered. You'll receive notifications 
              about group assignments and season updates.
            </p>
            
            <div className="bg-blue-50 p-4 rounded-lg mb-6">
              <h3 className="font-semibold text-blue-800 mb-2">What happens next?</h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Group assignments will be made 1 week before season start</li>
                <li>• You'll meet your accountability partners</li>
                <li>• Season activities and challenges will be announced</li>
                <li>• Start working on your goals with community support</li>
              </ul>
            </div>

            <Button className="w-full">
              View Dashboard
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}