import { FrameworkTemplate, getFrameworkById } from './templates'
import { GoalFramework } from '@/types'
import { enhanceGoalWithAI, aiService } from '@/lib/ai/moderation'

interface AIBreakdownRequest {
  framework: GoalFramework
  goalData: Record<string, any>
  category: string
  timeframe?: string
  userContext?: {
    experience: string
    constraints: string[]
    preferences: string[]
  }
}

interface AIBreakdownResponse {
  tasks: {
    title: string
    description: string
    estimatedTime: number
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
    dueDate?: string
    category: string
  }[]
  milestones: {
    title: string
    description: string
    targetDate: string
    criteria: string[]
    reward?: string
  }[]
  habits?: {
    title: string
    frequency: string
    cue: string
    routine: string
    reward: string
  }[]
  insights: {
    recommendations: string[]
    potentialChallenges: string[]
    successTips: string[]
  }
}

/**
 * Generate habit suggestions for a goal
 */
function generateHabits(goalTitle: string, category: string): {
  title: string
  frequency: string
  cue: string
  routine: string
  reward: string
}[] {
  const habitTemplates = {
    'FITNESS_HEALTH': [
      {
        title: 'Daily Progress Check',
        frequency: 'daily',
        cue: 'After morning coffee',
        routine: 'Log yesterday\'s progress and plan today\'s actions',
        reward: 'Feel organized and motivated'
      },
      {
        title: 'Weekly Goal Review',
        frequency: 'weekly',
        cue: 'Sunday evening',
        routine: 'Review progress and adjust next week\'s plan',
        reward: 'Treat yourself to something special'
      }
    ],
    'BUSINESS_CAREER': [
      {
        title: 'Daily Skill Practice',
        frequency: 'daily',
        cue: 'During lunch break',
        routine: 'Practice goal-related skills for 15 minutes',
        reward: 'Track progress visually'
      }
    ],
    'PERSONAL_DEVELOPMENT': [
      {
        title: 'Reflection Time',
        frequency: 'daily',
        cue: 'Before bedtime',
        routine: 'Reflect on the day\'s progress toward the goal',
        reward: 'Feel a sense of accomplishment'
      }
    ],
    'default': [
      {
        title: 'Progress Tracking',
        frequency: 'daily',
        cue: 'After completing main task',
        routine: 'Update progress and plan next step',
        reward: 'Visualize getting closer to goal'
      }
    ]
  }

  return habitTemplates[category as keyof typeof habitTemplates] || habitTemplates.default
}

export async function generateGoalBreakdown(
  request: {
    goalTitle: string
    framework: GoalFramework
    category: string
    description?: string
    targetDate: string
    frameworkData?: Record<string, any>
  }
): Promise<AIBreakdownResponse> {
  const framework = getFrameworkById(request.framework)
  if (!framework) {
    throw new Error(`Framework ${request.framework} not found`)
  }

  try {
    // Use enhanced AI service for goal analysis
    const analysis = await enhanceGoalWithAI({
      title: request.goalTitle,
      description: request.description || '',
      framework: request.framework,
      category: request.category,
      targetDate: request.targetDate
    })

    // Convert AI analysis to our breakdown format
    const breakdown: AIBreakdownResponse = {
      tasks: analysis.breakdown.tasks.map(task => ({
        title: task.title,
        description: task.description,
        estimatedTime: 60, // Default estimate
        priority: task.priority === 'CRITICAL' ? 'HIGH' : task.priority,
        dueDate: task.dueDate,
        category: 'execution'
      })),
      milestones: analysis.breakdown.milestones.map(milestone => ({
        title: milestone.title,
        description: milestone.description,
        targetDate: milestone.targetDate,
        criteria: [milestone.description], // Use description as criteria
        reward: '🎉 Celebrate this milestone achievement!'
      })),
      insights: {
        recommendations: analysis.suggestions,
        potentialChallenges: [
          'Time management and consistency',
          'Maintaining motivation during setbacks',
          'Balancing this goal with other priorities'
        ],
        successTips: [
          'Break large tasks into smaller, manageable steps',
          'Track progress regularly and adjust as needed',
          'Celebrate small wins along the way',
          'Find an accountability partner or group'
        ]
      }
    }

    // Add habits if framework supports them
    if (framework.breakdown.habits) {
      breakdown.habits = generateHabits(request.goalTitle, request.category)
    }

    return breakdown

  } catch (error) {
    console.error('Enhanced AI breakdown error:', error)
    // Fallback to template-based breakdown
    return generateTemplateBreakdown(framework, {
      framework: request.framework,
      goalData: { title: request.goalTitle, description: request.description },
      category: request.category,
      timeframe: request.targetDate
    })
  }
}

function buildAIPrompt(framework: FrameworkTemplate, request: AIBreakdownRequest): string {
  const goalDataString = Object.entries(request.goalData)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n')

  const contextString = request.userContext ? `
User Context:
- Experience: ${request.userContext.experience}
- Constraints: ${request.userContext.constraints.join(', ')}
- Preferences: ${request.userContext.preferences.join(', ')}
` : ''

  return `
Break down this ${framework.name} goal into actionable steps:

Goal Framework: ${framework.name}
Category: ${request.category}
Timeframe: ${request.timeframe || 'Not specified'}

Goal Details:
${goalDataString}

${contextString}

Please provide a breakdown in the following JSON format:
{
  "tasks": [
    {
      "title": "Task title",
      "description": "Detailed description",
      "estimatedTime": 60, // minutes
      "priority": "HIGH|MEDIUM|LOW",
      "dueDate": "YYYY-MM-DD", // optional
      "category": "preparation|execution|review"
    }
  ],
  "milestones": [
    {
      "title": "Milestone title", 
      "description": "What this milestone represents",
      "targetDate": "YYYY-MM-DD",
      "criteria": ["Specific criteria for completion"],
      "reward": "How to celebrate this milestone"
    }
  ],
  ${framework.breakdown.habits ? `"habits": [
    {
      "title": "Habit title",
      "frequency": "daily|weekly|etc",
      "cue": "Trigger for the habit",
      "routine": "Specific behavior",
      "reward": "Immediate reward"
    }
  ],` : ''}
  "insights": {
    "recommendations": ["Actionable recommendations"],
    "potentialChallenges": ["Likely obstacles and how to handle them"],
    "successTips": ["Tips for staying motivated and on track"]
  }
}

Make sure all tasks are specific, actionable, and appropriately sized. Create realistic timelines and meaningful milestones.
`
}

function parseAIResponse(response: string): AIBreakdownResponse {
  try {
    // Clean the response to extract just the JSON
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('No JSON found in AI response')
    }

    const parsed = JSON.parse(jsonMatch[0])
    
    // Validate the structure
    if (!parsed.tasks || !parsed.milestones || !parsed.insights) {
      throw new Error('Invalid response structure')
    }

    return parsed as AIBreakdownResponse

  } catch (error) {
    console.error('Failed to parse AI response:', error)
    throw new Error('Invalid AI response format')
  }
}

function generateTemplateBreakdown(
  framework: FrameworkTemplate, 
  request: AIBreakdownRequest
): AIBreakdownResponse {
  // Fallback template-based breakdown when AI fails
  const tasks: AIBreakdownResponse['tasks'] = []
  const milestones: AIBreakdownResponse['milestones'] = []

  // Generate basic tasks based on framework type
  switch (framework.id) {
    case 'SMART':
      tasks.push(
        {
          title: 'Define Success Metrics',
          description: 'Clearly define how you will measure progress and success',
          estimatedTime: 30,
          priority: 'HIGH',
          category: 'preparation'
        },
        {
          title: 'Weekly Progress Review',
          description: 'Review progress and adjust plan as needed',
          estimatedTime: 15,
          priority: 'MEDIUM',
          category: 'review'
        }
      )
      break

    case 'ATOMIC_HABITS':
      tasks.push(
        {
          title: 'Design Environment',
          description: 'Set up your environment to support the new habit',
          estimatedTime: 45,
          priority: 'HIGH',
          category: 'preparation'
        },
        {
          title: 'Track Daily Habit',
          description: 'Record whether you completed the habit each day',
          estimatedTime: 5,
          priority: 'HIGH',
          category: 'execution'
        }
      )
      break

    case 'SPRINT_90':
      tasks.push(
        {
          title: 'Daily Sprint Work',
          description: 'Dedicated time working on sprint goal',
          estimatedTime: 120,
          priority: 'HIGH',
          category: 'execution'
        },
        {
          title: 'Weekly Sprint Review',
          description: 'Assess progress and plan upcoming week',
          estimatedTime: 30,
          priority: 'MEDIUM',
          category: 'review'
        }
      )
      break

    default:
      tasks.push(
        {
          title: 'Plan Goal Approach',
          description: 'Create a detailed plan for achieving this goal',
          estimatedTime: 60,
          priority: 'HIGH',
          category: 'preparation'
        }
      )
  }

  // Generate basic milestones
  milestones.push(
    {
      title: '25% Progress Milestone',
      description: 'First quarter of progress completed',
      targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      criteria: ['Measurable progress toward goal'],
      reward: 'Small celebration of early progress'
    },
    {
      title: '50% Progress Milestone', 
      description: 'Halfway point reached',
      targetDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      criteria: ['Half of goal completed'],
      reward: 'Meaningful reward for sustained effort'
    }
  )

  return {
    tasks,
    milestones,
    insights: {
      recommendations: [
        'Break large tasks into smaller, manageable pieces',
        'Track your progress regularly',
        'Celebrate small wins along the way'
      ],
      potentialChallenges: [
        'Maintaining motivation over time',
        'Balancing this goal with other priorities',
        'Adjusting plan when obstacles arise'
      ],
      successTips: [
        'Start with small, consistent actions',
        'Find an accountability partner',
        'Review and adjust your approach regularly'
      ]
    }
  }
}

// Utility function to generate habit suggestions
export async function generateHabitSuggestions(
  goal: string,
  category: string,
  timeframe: string
): Promise<string[]> {
  const prompt = `
Generate 5 daily habits that would support this goal:
Goal: ${goal}
Category: ${category}
Timeframe: ${timeframe}

Focus on small, actionable daily habits that compound over time. Return as a simple array of strings.
`

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'openai/gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.8,
        max_tokens: 300
      })
    })

    const data = await response.json()
    const suggestions = data.choices[0]?.message?.content

    if (suggestions) {
      // Parse the response to extract habits
      const habits = suggestions
        .split('\n')
        .filter((line: string) => line.trim().length > 0)
        .map((line: string) => line.replace(/^\d+\.\s*/, '').trim())
        .slice(0, 5)

      return habits
    }
  } catch (error) {
    console.error('Failed to generate habit suggestions:', error)
  }

  // Fallback habits
  return [
    'Review your goal every morning',
    'Track daily progress',
    'Spend 15 minutes on goal-related activities',
    'Reflect on challenges and wins each evening',
    'Plan tomorrow\'s goal-related actions'
  ]
}