"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import {
  CheckCircle2,
  Calendar,
  Heart,
  MessageCircle,
  Target,
  TrendingUp,
  Clock,
  Star
} from "lucide-react"

interface CheckInFormProps {
  goalId: string
  goalTitle: string
  onCheckInSubmitted?: (checkInId: string) => void
  className?: string
}

interface MoodOption {
  value: string
  label: string
  emoji: string
  color: string
}

const moodOptions: MoodOption[] = [
  { value: 'EXCELLENT', label: 'Excellent', emoji: '🤩', color: 'bg-green-100 text-green-700' },
  { value: 'GOOD', label: 'Good', emoji: '😊', color: 'bg-blue-100 text-blue-700' },
  { value: 'OKAY', label: 'Okay', emoji: '😐', color: 'bg-yellow-100 text-yellow-700' },
  { value: 'STRUGGLING', label: 'Struggling', emoji: '😔', color: 'bg-orange-100 text-orange-700' },
  { value: 'DIFFICULT', label: 'Difficult', emoji: '😫', color: 'bg-red-100 text-red-700' },
]

export function CheckInForm({ goalId, goalTitle, onCheckInSubmitted, className }: CheckInFormProps) {
  const [content, setContent] = useState('')
  const [mood, setMood] = useState('')
  const [progressNotes, setProgressNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!content.trim()) return

    try {
      setIsSubmitting(true)

      const response = await fetch('/api/progress/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goalId,
          content: content.trim(),
          mood: mood || undefined,
          progressNotes: progressNotes.trim() || undefined,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to submit check-in')
      }

      const data = await response.json()
      
      setIsSubmitted(true)
      onCheckInSubmitted?.(data.checkInId)
      
      // Reset form after a delay
      setTimeout(() => {
        setContent('')
        setMood('')
        setProgressNotes('')
        setIsSubmitted(false)
      }, 2000)

    } catch (error) {
      console.error('Error submitting check-in:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectedMood = moodOptions.find(option => option.value === mood)

  if (isSubmitted) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-green-700">Check-in Recorded!</h3>
              <p className="text-muted-foreground">Great job staying accountable to your goal.</p>
            </div>
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Daily Check-in
        </CardTitle>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="outline">{goalTitle}</Badge>
          <span>•</span>
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            {new Date().toLocaleDateString()}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Main Check-in Content */}
          <div className="space-y-2">
            <Label htmlFor="content">How did you progress on your goal today? *</Label>
            <Textarea
              id="content"
              placeholder="Share your progress, challenges, wins, or reflections..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[100px]"
              required
            />
            <p className="text-xs text-muted-foreground">
              Be specific about what you accomplished, what you learned, or what you plan to do next.
            </p>
          </div>

          {/* Mood Selector */}
          <div className="space-y-3">
            <Label>How are you feeling about your progress?</Label>
            <div className="grid grid-cols-5 gap-2">
              {moodOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setMood(mood === option.value ? '' : option.value)}
                  className={`p-3 rounded-lg border text-center transition-all hover:shadow-md ${
                    mood === option.value 
                      ? `${option.color} border-current` 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-2xl mb-1">{option.emoji}</div>
                  <div className="text-xs font-medium">{option.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Progress Notes */}
          <div className="space-y-2">
            <Label htmlFor="progressNotes">
              Additional Notes (Optional)
            </Label>
            <Textarea
              id="progressNotes"
              placeholder="Any specific metrics, insights, or details you want to track..."
              value={progressNotes}
              onChange={(e) => setProgressNotes(e.target.value)}
              className="min-h-[80px]"
            />
          </div>

          {/* Submit Button */}
          <div className="flex gap-3">
            <Button 
              type="submit" 
              disabled={!content.trim() || isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? (
                <>
                  <Clock className="h-4 w-4 mr-2 animate-spin" />
                  Recording...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Record Check-in
                </>
              )}
            </Button>
          </div>

          {/* Encouragement */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-start gap-3">
              <div className="p-1 bg-blue-100 rounded">
                <Star className="h-4 w-4 text-blue-600" />
              </div>
              <div className="text-sm">
                <p className="font-medium text-blue-900">Stay Consistent!</p>
                <p className="text-blue-700">
                  Daily check-ins help build accountability and track your journey. 
                  Even small progress is worth celebrating.
                </p>
              </div>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

// Quick Check-in component for simple daily tracking
interface QuickCheckInProps {
  goalId: string
  goalTitle: string
  onCheckInSubmitted?: (checkInId: string) => void
  className?: string
}

export function QuickCheckIn({ goalId, goalTitle, onCheckInSubmitted, className }: QuickCheckInProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleQuickCheckIn = async (mood: string, message: string) => {
    try {
      setIsSubmitting(true)

      const response = await fetch('/api/progress/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goalId,
          content: message,
          mood,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to submit check-in')
      }

      const data = await response.json()
      
      setIsSubmitted(true)
      onCheckInSubmitted?.(data.checkInId)
      
      // Reset after delay
      setTimeout(() => {
        setIsSubmitted(false)
      }, 2000)

    } catch (error) {
      console.error('Error submitting quick check-in:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isSubmitted) {
    return (
      <Card className={className}>
        <CardContent className="p-4">
          <div className="text-center">
            <CheckCircle2 className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-green-700">Check-in recorded!</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">Quick Check-in: {goalTitle}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">How did today go?</p>
        
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleQuickCheckIn('GOOD', 'Had a good day working on my goal! 💪')}
            disabled={isSubmitting}
            className="text-green-700 border-green-200 hover:bg-green-50"
          >
            <span className="mr-1">😊</span>
            Good Day
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleQuickCheckIn('STRUGGLING', 'Challenging day, but still pushing forward.')}
            disabled={isSubmitting}
            className="text-orange-700 border-orange-200 hover:bg-orange-50"
          >
            <span className="mr-1">😔</span>
            Tough Day
          </Button>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => handleQuickCheckIn('EXCELLENT', 'Crushing it today! Made significant progress! 🚀')}
          disabled={isSubmitting}
          className="w-full text-blue-700 border-blue-200 hover:bg-blue-50"
        >
          <span className="mr-1">🤩</span>
          Amazing Day
        </Button>
      </CardContent>
    </Card>
  )
}