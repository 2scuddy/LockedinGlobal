interface OpenRouterConfig {
  apiKey: string
  baseURL: string
  defaultModel: string
}

interface ModerationResult {
  isAppropriate: boolean
  flagged: boolean
  categories: {
    harassment: boolean
    hateSpeech: boolean
    violence: boolean
    selfHarm: boolean
    sexual: boolean
    spam: boolean
    profanity: boolean
  }
  confidence: number
  suggestion?: string
  filteredContent?: string
}

interface GoalAnalysisResult {
  clarity: number // 0-100
  specificity: number // 0-100
  achievability: number // 0-100
  relevance: number // 0-100
  timebound: number // 0-100
  overallScore: number // 0-100
  suggestions: string[]
  improvedGoal?: string
  breakdown: {
    milestones: Array<{
      title: string
      description: string
      targetDate: string
      priority: 'LOW' | 'MEDIUM' | 'HIGH'
    }>
    tasks: Array<{
      title: string
      description: string
      dueDate?: string
      priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
    }>
  }
}

interface ContentAnalysisResult {
  sentiment: 'positive' | 'neutral' | 'negative'
  emotionalTone: string[]
  supportLevel: number // 0-100
  constructiveness: number // 0-100
  encouragementLevel: number // 0-100
  keywords: string[]
  summary?: string
}

class AIService {
  private config: OpenRouterConfig

  constructor() {
    this.config = {
      apiKey: process.env.OPENROUTER_API_KEY || '',
      baseURL: 'https://openrouter.ai/api/v1',
      defaultModel: 'anthropic/claude-3-haiku'
    }
  }

  /**
   * Moderate content for appropriateness and safety
   */
  async moderateContent(content: string, context?: string): Promise<ModerationResult> {
    try {
      const prompt = `
You are a content moderator for a goal accountability platform. Analyze the following content for appropriateness and safety.

Context: ${context || 'General community content'}
Content: "${content}"

Please evaluate the content and respond with a JSON object containing:
- isAppropriate: boolean (true if content is appropriate for the platform)
- flagged: boolean (true if content needs review)
- categories: object with boolean flags for harassment, hateSpeech, violence, selfHarm, sexual, spam, profanity
- confidence: number 0-100 (confidence in the assessment)
- suggestion: string (optional suggestion for improvement if flagged)
- filteredContent: string (optional cleaned version if minor issues)

Focus on:
1. Constructive and supportive communication
2. Goal-oriented and motivational content
3. Respectful community interaction
4. No harmful, offensive, or inappropriate material
5. Spam detection

Be lenient with minor profanity in motivational contexts but strict with harassment or harmful content.
`

      const response = await this.makeAIRequest(prompt)
      
      try {
        const result = JSON.parse(response)
        return {
          isAppropriate: result.isAppropriate || false,
          flagged: result.flagged || false,
          categories: {
            harassment: result.categories?.harassment || false,
            hateSpeech: result.categories?.hateSpeech || false,
            violence: result.categories?.violence || false,
            selfHarm: result.categories?.selfHarm || false,
            sexual: result.categories?.sexual || false,
            spam: result.categories?.spam || false,
            profanity: result.categories?.profanity || false,
          },
          confidence: result.confidence || 0,
          suggestion: result.suggestion,
          filteredContent: result.filteredContent,
        }
      } catch (parseError) {
        console.error('Error parsing moderation response:', parseError)
        return this.getDefaultModerationResult(content)
      }
    } catch (error) {
      console.error('Error moderating content:', error)
      return this.getDefaultModerationResult(content)
    }
  }

  /**
   * Analyze and enhance goal quality with AI assistance
   */
  async analyzeGoal(
    goalTitle: string, 
    goalDescription: string,
    framework: string,
    category: string,
    targetDate: string
  ): Promise<GoalAnalysisResult> {
    try {
      const prompt = `
You are a goal-setting expert and coach. Analyze the following goal and provide comprehensive feedback.

Goal Title: "${goalTitle}"
Description: "${goalDescription}"
Framework: ${framework}
Category: ${category}
Target Date: ${targetDate}

Please evaluate the goal using the SMART criteria and provide a JSON response with:

1. Scores (0-100):
   - clarity: How clear and understandable is the goal?
   - specificity: How specific and detailed is the goal?
   - achievability: How realistic and achievable is the goal?
   - relevance: How relevant is the goal to the category?
   - timebound: How well-defined is the timeline?
   - overallScore: Overall goal quality score

2. suggestions: Array of specific improvement suggestions

3. improvedGoal: Optional rewritten version of the goal if significant improvements needed

4. breakdown: Detailed breakdown with:
   - milestones: 3-5 key milestones with titles, descriptions, target dates, and priorities
   - tasks: 5-10 actionable tasks with titles, descriptions, due dates, and priorities

Make suggestions constructive and actionable. Focus on the specific framework (${framework}) requirements.
For milestones and tasks, ensure they align with the ${targetDate} timeline.
`

      const response = await this.makeAIRequest(prompt)
      
      try {
        const result = JSON.parse(response)
        return {
          clarity: Math.min(100, Math.max(0, result.clarity || 50)),
          specificity: Math.min(100, Math.max(0, result.specificity || 50)),
          achievability: Math.min(100, Math.max(0, result.achievability || 50)),
          relevance: Math.min(100, Math.max(0, result.relevance || 50)),
          timebound: Math.min(100, Math.max(0, result.timebound || 50)),
          overallScore: Math.min(100, Math.max(0, result.overallScore || 50)),
          suggestions: Array.isArray(result.suggestions) ? result.suggestions : [],
          improvedGoal: result.improvedGoal,
          breakdown: {
            milestones: Array.isArray(result.breakdown?.milestones) ? result.breakdown.milestones : [],
            tasks: Array.isArray(result.breakdown?.tasks) ? result.breakdown.tasks : []
          }
        }
      } catch (parseError) {
        console.error('Error parsing goal analysis response:', parseError)
        return this.getDefaultGoalAnalysis()
      }
    } catch (error) {
      console.error('Error analyzing goal:', error)
      return this.getDefaultGoalAnalysis()
    }
  }

  /**
   * Analyze community content for sentiment and supportiveness
   */
  async analyzeContent(content: string, type: 'check_in' | 'comment' | 'feedback'): Promise<ContentAnalysisResult> {
    try {
      const prompt = `
You are analyzing community content for a goal accountability platform. Analyze the following ${type} content:

Content: "${content}"

Provide a JSON response with:
- sentiment: 'positive', 'neutral', or 'negative'
- emotionalTone: array of emotion descriptors (e.g., ['encouraging', 'supportive', 'frustrated'])
- supportLevel: 0-100 (how supportive/helpful the content is)
- constructiveness: 0-100 (how constructive and actionable the content is)
- encouragementLevel: 0-100 (how encouraging and motivating the content is)
- keywords: array of key topics/themes mentioned
- summary: brief one-sentence summary (optional)

Focus on the community context where people are sharing goals, progress, and supporting each other.
`

      const response = await this.makeAIRequest(prompt)
      
      try {
        const result = JSON.parse(response)
        return {
          sentiment: ['positive', 'neutral', 'negative'].includes(result.sentiment) 
            ? result.sentiment : 'neutral',
          emotionalTone: Array.isArray(result.emotionalTone) ? result.emotionalTone : [],
          supportLevel: Math.min(100, Math.max(0, result.supportLevel || 50)),
          constructiveness: Math.min(100, Math.max(0, result.constructiveness || 50)),
          encouragementLevel: Math.min(100, Math.max(0, result.encouragementLevel || 50)),
          keywords: Array.isArray(result.keywords) ? result.keywords : [],
          summary: result.summary
        }
      } catch (parseError) {
        console.error('Error parsing content analysis response:', parseError)
        return this.getDefaultContentAnalysis()
      }
    } catch (error) {
      console.error('Error analyzing content:', error)
      return this.getDefaultContentAnalysis()
    }
  }

  /**
   * Generate personalized motivational message
   */
  async generateMotivation(
    userName: string,
    goalTitle: string,
    recentProgress: string,
    mood?: string
  ): Promise<string> {
    try {
      const prompt = `
You are a supportive goal coach. Generate a personalized, encouraging message for a user.

User: ${userName}
Goal: ${goalTitle}
Recent Progress: ${recentProgress}
Current Mood: ${mood || 'not specified'}

Create a motivational message that:
1. Acknowledges their progress
2. Provides encouragement
3. Offers a specific, actionable next step
4. Matches their current mood/energy level
5. Is personal and authentic (not generic)
6. Is 2-3 sentences maximum

Keep it upbeat, supportive, and actionable.
`

      const response = await this.makeAIRequest(prompt)
      return response.trim()
    } catch (error) {
      console.error('Error generating motivation:', error)
      return `Great work on your progress with "${goalTitle}", ${userName}! Every step forward counts. Keep building that momentum! 🚀`
    }
  }

  /**
   * Generate smart goal suggestions based on user interests
   */
  async suggestGoals(
    userProfile: {
      interests: string[]
      experience: string
      timeAvailable: string
      category: string
    }
  ): Promise<Array<{title: string, description: string, framework: string}>> {
    try {
      const prompt = `
You are a goal-setting expert. Based on the user profile, suggest 3-5 relevant goals.

User Profile:
- Interests: ${userProfile.interests.join(', ')}
- Experience Level: ${userProfile.experience}
- Time Available: ${userProfile.timeAvailable}
- Preferred Category: ${userProfile.category}

For each goal, provide:
- title: Clear, specific goal title
- description: 2-3 sentence description
- framework: Best framework (SMART, OKR, ATOMIC_HABITS, SPRINT_90, or MILESTONE)

Respond with a JSON array of goal objects.
Make goals realistic, specific, and aligned with their interests and time availability.
`

      const response = await this.makeAIRequest(prompt)
      
      try {
        const suggestions = JSON.parse(response)
        return Array.isArray(suggestions) ? suggestions : []
      } catch (parseError) {
        console.error('Error parsing goal suggestions:', parseError)
        return []
      }
    } catch (error) {
      console.error('Error generating goal suggestions:', error)
      return []
    }
  }

  /**
   * Detect and flag potential mental health concerns
   */
  async assessWellbeing(content: string): Promise<{
    riskLevel: 'low' | 'medium' | 'high'
    concerns: string[]
    supportSuggestions: string[]
    requiresAttention: boolean
  }> {
    try {
      const prompt = `
You are analyzing user-generated content for potential wellbeing concerns in a goal accountability platform.

Content: "${content}"

Assess for signs of:
- Overwhelming stress or burnout
- Negative self-talk or self-deprecation
- Signs of depression or anxiety
- Unrealistic expectations or perfectionism
- Social isolation or withdrawal

Provide a JSON response with:
- riskLevel: 'low', 'medium', or 'high'
- concerns: array of specific concerns identified
- supportSuggestions: array of gentle, actionable suggestions
- requiresAttention: boolean (true if human moderator should review)

Be sensitive and supportive. Focus on encouragement and resources rather than diagnosis.
`

      const response = await this.makeAIRequest(prompt)
      
      try {
        const result = JSON.parse(response)
        return {
          riskLevel: ['low', 'medium', 'high'].includes(result.riskLevel) ? result.riskLevel : 'low',
          concerns: Array.isArray(result.concerns) ? result.concerns : [],
          supportSuggestions: Array.isArray(result.supportSuggestions) ? result.supportSuggestions : [],
          requiresAttention: result.requiresAttention || false
        }
      } catch (parseError) {
        console.error('Error parsing wellbeing assessment:', parseError)
        return {
          riskLevel: 'low',
          concerns: [],
          supportSuggestions: [],
          requiresAttention: false
        }
      }
    } catch (error) {
      console.error('Error assessing wellbeing:', error)
      return {
        riskLevel: 'low',
        concerns: [],
        supportSuggestions: [],
        requiresAttention: false
      }
    }
  }

  /**
   * Make request to OpenRouter API
   */
  private async makeAIRequest(prompt: string, model?: string): Promise<string> {
    const response = await fetch(`${this.config.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model || this.config.defaultModel,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    })

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status}`)
    }

    const data = await response.json()
    return data.choices[0]?.message?.content || ''
  }

  /**
   * Default fallback responses
   */
  private getDefaultModerationResult(content: string): ModerationResult {
    return {
      isAppropriate: true,
      flagged: false,
      categories: {
        harassment: false,
        hateSpeech: false,
        violence: false,
        selfHarm: false,
        sexual: false,
        spam: false,
        profanity: false,
      },
      confidence: 50,
    }
  }

  private getDefaultGoalAnalysis(): GoalAnalysisResult {
    return {
      clarity: 70,
      specificity: 60,
      achievability: 75,
      relevance: 80,
      timebound: 65,
      overallScore: 70,
      suggestions: ['Consider adding more specific metrics', 'Define clearer milestones'],
      breakdown: {
        milestones: [],
        tasks: []
      }
    }
  }

  private getDefaultContentAnalysis(): ContentAnalysisResult {
    return {
      sentiment: 'neutral',
      emotionalTone: [],
      supportLevel: 50,
      constructiveness: 50,
      encouragementLevel: 50,
      keywords: [],
    }
  }
}

// Export singleton instance
export const aiService = new AIService()

// Helper functions for common use cases

/**
 * Moderate user-generated content before saving
 */
export async function moderateUserContent(
  content: string, 
  type: 'check_in' | 'comment' | 'goal' | 'profile'
): Promise<{allowed: boolean, filteredContent?: string, reason?: string}> {
  try {
    const result = await aiService.moderateContent(content, type)
    
    if (!result.isAppropriate) {
      return {
        allowed: false,
        reason: result.suggestion || 'Content violates community guidelines'
      }
    }

    return {
      allowed: true,
      filteredContent: result.filteredContent || content
    }
  } catch (error) {
    console.error('Content moderation error:', error)
    // Fail open - allow content if moderation fails
    return { allowed: true }
  }
}

/**
 * Enhanced goal analysis with AI insights
 */
export async function enhanceGoalWithAI(goalData: {
  title: string
  description: string
  framework: string
  category: string
  targetDate: string
}): Promise<GoalAnalysisResult> {
  return await aiService.analyzeGoal(
    goalData.title,
    goalData.description,
    goalData.framework,
    goalData.category,
    goalData.targetDate
  )
}

/**
 * Analyze check-in content for insights
 */
export async function analyzeCheckInContent(content: string): Promise<ContentAnalysisResult> {
  return await aiService.analyzeContent(content, 'check_in')
}

/**
 * Generate contextual motivation
 */
export async function generatePersonalizedMotivation(
  userName: string,
  goalTitle: string,
  progressUpdate: string,
  mood?: string
): Promise<string> {
  return await aiService.generateMotivation(userName, goalTitle, progressUpdate, mood)
}

export default AIService