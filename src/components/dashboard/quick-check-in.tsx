"use client"

import { useState } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { 
  CheckCircle, 
  MessageSquare, 
  Smile,
  Frown,
  Meh,
  Sparkles,
  Target
} from "lucide-react"

interface Goal {
  id: string
  title: string
  category: string
}

interface QuickCheckInProps {
  goals?: Goal[]
  onCheckIn?: (checkInData: any) => void
}

export function QuickCheckIn({ goals = [], onCheckIn }: QuickCheckInProps) {
  const { data: session } = useSession()
  const [isOpen, setIsOpen] = useState(false)
  const [selectedGoal, setSelectedGoal] = useState<string>('')
  const [content, setContent] = useState('')
  const [mood, setMood] = useState<'EXCELLENT' | 'GOOD' | 'OKAY' | 'STRUGGLING' | 'DIFFICULT' | ''>('')
  const [loading, setLoading] = useState(false)

  const moodOptions = [
    { value: 'EXCELLENT', label: 'Excellent', icon: '🤩', color: 'text-green-600' },
    { value: 'GOOD', label: 'Good', icon: '😊', color: 'text-blue-600' },
    { value: 'OKAY', label: 'Okay', icon: '😐', color: 'text-yellow-600' },
    { value: 'STRUGGLING', label: 'Struggling', icon: '😕', color: 'text-orange-600' },
    { value: 'DIFFICULT', label: 'Difficult', icon: '😞', color: 'text-red-600' },
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedGoal || !content.trim()) return

    setLoading(true)
    try {
      const response = await fetch('/api/progress/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goalId: selectedGoal,
          content: content.trim(),
          mood: mood || undefined,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        onCheckIn?.(data)
        
        // Reset form
        setContent('')
        setMood('')
        setSelectedGoal('')
        setIsOpen(false)
        
        // Show success feedback
        // TODO: Add toast notification
        console.log('Check-in successful!')
      } else {
        console.error('Check-in failed')
      }
    } catch (error) {
      console.error('Error submitting check-in:', error)
    } finally {
      setLoading(false)
    }
  }

  const getQuickPrompts = () => [
    "Made good progress on...",
    "Completed my task to...",
    "Learned something new about...",
    "Overcame a challenge with...",
    "Feeling motivated because...",
    "Had a breakthrough with...",
  ]

  const insertPrompt = (prompt: string) => {
    setContent(prompt)
  }

  if (!session) {
    return null
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="w-full mb-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
          <CheckCircle className="h-4 w-4 mr-2" />
          Quick Check-In
        </Button>
      </DialogTrigger>
      
      <DialogContent className="w-[95vw] max-w-md mx-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Daily Check-In
          </DialogTitle>
          <DialogDescription>
            Share your progress and keep the momentum going!
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Goal Selection */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              Which goal are you checking in on?
            </label>
            <Select value={selectedGoal} onValueChange={setSelectedGoal}>
              <SelectTrigger>
                <SelectValue placeholder="Select a goal..." />
              </SelectTrigger>
              <SelectContent>
                {goals.map((goal) => (
                  <SelectItem key={goal.id} value={goal.id}>
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      {goal.title}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Mood Selection */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              How are you feeling today?
            </label>
            <div className="grid grid-cols-5 gap-2">
              {moodOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setMood(option.value as any)}
                  className={`p-2 rounded-lg border transition-all text-center ${
                    mood === option.value 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-xl mb-1">{option.icon}</div>
                  <div className={`text-xs ${option.color}`}>
                    {option.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              What's your update?
            </label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share your progress, challenges, or wins..."
              className="min-h-[100px] resize-none"
              maxLength={500}
            />
            <div className="text-xs text-gray-500 mt-1">
              {content.length}/500 characters
            </div>
          </div>

          {/* Quick Prompts */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              Need inspiration? Try these prompts:
            </label>
            <div className="flex flex-wrap gap-1">
              {getQuickPrompts().slice(0, 3).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => insertPrompt(prompt)}
                  className="text-xs px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsOpen(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={!selectedGoal || !content.trim() || loading}
              className="flex-1"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Sharing...
                </div>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Share Update
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Recent Check-ins Preview */}
        <div className="border-t pt-4 mt-4">
          <h4 className="text-sm font-medium mb-2">Your recent check-ins:</h4>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {/* Mock recent check-ins */}
            <div className="text-xs p-2 bg-gray-50 rounded">
              <div className="font-medium">Yesterday - Get Fit Goal</div>
              <div className="text-gray-600">Completed 30-min workout, feeling great! 💪</div>
            </div>
            <div className="text-xs p-2 bg-gray-50 rounded">
              <div className="font-medium">2 days ago - Learn React</div>
              <div className="text-gray-600">Built my first component, still learning but making progress</div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}