"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
  Brain, 
  Shield, 
  TrendingUp, 
  Lightbulb,
  Heart,
  Target,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  MessageSquare
} from "lucide-react"

interface GoalAnalysis {
  clarity: number
  specificity: number
  achievability: number
  relevance: number
  timebound: number
  overallScore: number
  suggestions: string[]
  improvedGoal?: string
}

interface ContentAnalysis {
  sentiment: 'positive' | 'neutral' | 'negative'
  emotionalTone: string[]
  supportLevel: number
  constructiveness: number
  encouragementLevel: number
  keywords: string[]
  summary?: string
}

interface WellbeingAssessment {
  riskLevel: 'low' | 'medium' | 'high'
  concerns: string[]
  supportSuggestions: string[]
  requiresAttention: boolean
}

interface AIInsightsProps {
  goalId?: string
  content?: string
  type?: 'goal' | 'content' | 'check_in'
  showWellbeingMonitor?: boolean
}

export function AIInsights({ goalId, content, type = 'content', showWellbeingMonitor = true }: AIInsightsProps) {
  const { data: session } = useSession()
  const [analysis, setAnalysis] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [motivation, setMotivation] = useState<string>('')
  const [showAnalysis, setShowAnalysis] = useState(false)

  const runGoalAnalysis = async (goalData: {
    title: string
    description: string
    framework: string
    category: string
    targetDate: string
  }) => {
    setLoading(true)
    try {
      const response = await fetch('/api/ai/moderation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'analyze_goal',
          ...goalData,
        }),
      })

      const data = await response.json()
      if (response.ok) {
        setAnalysis(data.analysis)
        setShowAnalysis(true)
      }
    } catch (error) {
      console.error('Error analyzing goal:', error)
    } finally {
      setLoading(false)
    }
  }

  const runContentAnalysis = async (contentText: string) => {
    setLoading(true)
    try {
      const response = await fetch('/api/ai/moderation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'full_content_analysis',
          content: contentText,
          type: type,
        }),
      })

      const data = await response.json()
      if (response.ok) {
        setAnalysis(data)
        setShowAnalysis(true)
      }
    } catch (error) {
      console.error('Error analyzing content:', error)
    } finally {
      setLoading(false)
    }
  }

  const generateMotivation = async () => {
    if (!content) return

    setLoading(true)
    try {
      const response = await fetch('/api/ai/moderation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_motivation',
          userName: session?.user?.name || 'Friend',
          goalTitle: 'Your Goal',
          progressUpdate: content,
        }),
      })

      const data = await response.json()
      if (response.ok) {
        setMotivation(data.motivation)
      }
    } catch (error) {
      console.error('Error generating motivation:', error)
    } finally {
      setLoading(false)
    }
  }

  const GoalAnalysisDisplay = ({ analysis }: { analysis: GoalAnalysis }) => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600">{analysis.clarity}%</div>
          <div className="text-sm text-muted-foreground">Clarity</div>
          <Progress value={analysis.clarity} className="mt-1" />
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">{analysis.specificity}%</div>
          <div className="text-sm text-muted-foreground">Specificity</div>
          <Progress value={analysis.specificity} className="mt-1" />
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-orange-600">{analysis.achievability}%</div>
          <div className="text-sm text-muted-foreground">Achievability</div>
          <Progress value={analysis.achievability} className="mt-1" />
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-purple-600">{analysis.relevance}%</div>
          <div className="text-sm text-muted-foreground">Relevance</div>
          <Progress value={analysis.relevance} className="mt-1" />
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-red-600">{analysis.timebound}%</div>
          <div className="text-sm text-muted-foreground">Time-bound</div>
          <Progress value={analysis.timebound} className="mt-1" />
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-indigo-600">{analysis.overallScore}%</div>
          <div className="text-sm text-muted-foreground">Overall Score</div>
          <Progress value={analysis.overallScore} className="mt-1" />
        </div>
      </div>

      {analysis.suggestions.length > 0 && (
        <div>
          <h4 className="font-semibold mb-2 flex items-center gap-2">
            <Lightbulb className="h-4 w-4" />
            AI Suggestions
          </h4>
          <ul className="space-y-1">
            {analysis.suggestions.map((suggestion, index) => (
              <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                <CheckCircle className="h-3 w-3 mt-1 text-green-500 flex-shrink-0" />
                {suggestion}
              </li>
            ))}
          </ul>
        </div>
      )}

      {analysis.improvedGoal && (
        <Alert>
          <Sparkles className="h-4 w-4" />
          <AlertDescription>
            <strong>AI-Improved Version:</strong> {analysis.improvedGoal}
          </AlertDescription>
        </Alert>
      )}
    </div>
  )

  const ContentAnalysisDisplay = ({ analysis }: { analysis: any }) => (
    <div className="space-y-4">
      {/* Sentiment and Tone */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Heart className={`h-5 w-5 ${
            analysis.contentAnalysis.sentiment === 'positive' ? 'text-green-500' :
            analysis.contentAnalysis.sentiment === 'negative' ? 'text-red-500' : 'text-gray-500'
          }`} />
          <span className="capitalize">{analysis.contentAnalysis.sentiment}</span>
        </div>
        
        {analysis.contentAnalysis.emotionalTone.length > 0 && (
          <div className="flex gap-1">
            {analysis.contentAnalysis.emotionalTone.slice(0, 3).map((tone: string, index: number) => (
              <Badge key={index} variant="outline" className="text-xs">
                {tone}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Support Metrics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center">
          <div className="text-lg font-semibold text-blue-600">{analysis.contentAnalysis.supportLevel}%</div>
          <div className="text-xs text-muted-foreground">Support Level</div>
          <Progress value={analysis.contentAnalysis.supportLevel} className="mt-1 h-2" />
        </div>
        <div className="text-center">
          <div className="text-lg font-semibold text-green-600">{analysis.contentAnalysis.constructiveness}%</div>
          <div className="text-xs text-muted-foreground">Constructiveness</div>
          <Progress value={analysis.contentAnalysis.constructiveness} className="mt-1 h-2" />
        </div>
        <div className="text-center">
          <div className="text-lg font-semibold text-purple-600">{analysis.contentAnalysis.encouragementLevel}%</div>
          <div className="text-xs text-muted-foreground">Encouragement</div>
          <Progress value={analysis.contentAnalysis.encouragementLevel} className="mt-1 h-2" />
        </div>
      </div>

      {/* Moderation Status */}
      {analysis.moderation && (
        <Alert className={analysis.moderation.allowed ? 'border-green-200' : 'border-red-200'}>
          <Shield className="h-4 w-4" />
          <AlertDescription>
            <strong>Content Status:</strong> {analysis.moderation.allowed ? 'Approved' : 'Flagged'}
            {analysis.moderation.reason && ` - ${analysis.moderation.reason}`}
          </AlertDescription>
        </Alert>
      )}

      {/* Wellbeing Assessment */}
      {analysis.wellbeingAssessment && showWellbeingMonitor && (
        <div className="space-y-2">
          <h4 className="font-semibold flex items-center gap-2">
            <Heart className="h-4 w-4" />
            Wellbeing Check
          </h4>
          
          <div className="flex items-center gap-2">
            <Badge variant={
              analysis.wellbeingAssessment.riskLevel === 'low' ? 'default' :
              analysis.wellbeingAssessment.riskLevel === 'medium' ? 'secondary' : 'destructive'
            }>
              {analysis.wellbeingAssessment.riskLevel} risk
            </Badge>
            
            {analysis.wellbeingAssessment.requiresAttention && (
              <Badge variant="outline" className="text-orange-600">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Needs attention
              </Badge>
            )}
          </div>

          {analysis.wellbeingAssessment.supportSuggestions.length > 0 && (
            <div className="text-sm space-y-1">
              <strong>Support suggestions:</strong>
              <ul className="list-disc list-inside text-muted-foreground">
                {analysis.wellbeingAssessment.supportSuggestions.map((suggestion: string, index: number) => (
                  <li key={index}>{suggestion}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Keywords */}
      {analysis.contentAnalysis.keywords.length > 0 && (
        <div>
          <h4 className="font-semibold mb-2">Key Themes</h4>
          <div className="flex flex-wrap gap-1">
            {analysis.contentAnalysis.keywords.map((keyword: string, index: number) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {keyword}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  if (!session) {
    return null
  }

  return (
    <div className="space-y-4">
      {/* AI Analysis Button */}
      <div className="flex gap-2">
        {type === 'goal' && (
          <Dialog open={showAnalysis} onOpenChange={setShowAnalysis}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" disabled={loading}>
                <Brain className="h-4 w-4 mr-2" />
                {loading ? 'Analyzing...' : 'Analyze Goal'}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>AI Goal Analysis</DialogTitle>
                <DialogDescription>
                  Get AI-powered insights to improve your goal quality and success rate.
                </DialogDescription>
              </DialogHeader>
              {analysis && <GoalAnalysisDisplay analysis={analysis} />}
            </DialogContent>
          </Dialog>
        )}

        {content && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => runContentAnalysis(content)}
            disabled={loading}
          >
            <TrendingUp className="h-4 w-4 mr-2" />
            {loading ? 'Analyzing...' : 'Analyze Content'}
          </Button>
        )}

        {content && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={generateMotivation}
            disabled={loading}
          >
            <Sparkles className="h-4 w-4 mr-2" />
            {loading ? 'Generating...' : 'Get Motivation'}
          </Button>
        )}
      </div>

      {/* Content Analysis Results */}
      {analysis && showAnalysis && type !== 'goal' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5" />
              AI Analysis Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ContentAnalysisDisplay analysis={analysis} />
          </CardContent>
        </Card>
      )}

      {/* Motivation Message */}
      {motivation && (
        <Alert>
          <Sparkles className="h-4 w-4" />
          <AlertDescription>
            <strong>AI Motivation:</strong> {motivation}
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}