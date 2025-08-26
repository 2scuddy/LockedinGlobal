import { GoalFramework, GoalCategory } from '@/types'

export interface FrameworkTemplate {
  id: GoalFramework
  name: string
  description: string
  icon: string
  color: string
  fields: FrameworkField[]
  examples: FrameworkExample[]
  breakdown: {
    tasks: boolean
    milestones: boolean
    habits: boolean
    metrics: boolean
  }
  aiPrompts: {
    breakdown: string
    taskGeneration: string
    milestoneCreation: string
  }
}

export interface FrameworkField {
  id: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'multiselect'
  required: boolean
  placeholder?: string
  options?: { value: string; label: string }[]
  validation?: {
    min?: number
    max?: number
    pattern?: string
  }
  helpText?: string
}

export interface FrameworkExample {
  title: string
  category: GoalCategory
  description: string
  data: Record<string, any>
}

// SMART Goals Framework
export const smartGoalsTemplate: FrameworkTemplate = {
  id: 'SMART',
  name: 'SMART Goals',
  description: 'Specific, Measurable, Achievable, Relevant, Time-bound goals',
  icon: 'target',
  color: 'bg-blue-100 text-blue-700',
  fields: [
    {
      id: 'specific',
      label: 'Specific',
      type: 'textarea',
      required: true,
      placeholder: 'What exactly do you want to accomplish? Be specific and clear.',
      helpText: 'Define your goal with clarity. Avoid vague statements.'
    },
    {
      id: 'measurable',
      label: 'Measurable',
      type: 'textarea',
      required: true,
      placeholder: 'How will you measure progress and success?',
      helpText: 'Include numbers, percentages, or other quantifiable metrics.'
    },
    {
      id: 'achievable',
      label: 'Achievable',
      type: 'textarea',
      required: true,
      placeholder: 'Is this goal realistic? What resources do you need?',
      helpText: 'Consider your current situation, resources, and constraints.'
    },
    {
      id: 'relevant',
      label: 'Relevant',
      type: 'textarea',
      required: true,
      placeholder: 'Why is this goal important to you? How does it align with your values?',
      helpText: 'Connect this goal to your broader life objectives and values.'
    },
    {
      id: 'timebound',
      label: 'Time-bound',
      type: 'textarea',
      required: true,
      placeholder: 'What is your deadline? Include intermediate deadlines.',
      helpText: 'Set a clear deadline and consider milestone dates.'
    }
  ],
  examples: [
    {
      title: 'Run a Half Marathon',
      category: 'FITNESS_HEALTH',
      description: 'Complete a 13.1-mile race in under 2 hours',
      data: {
        specific: 'Complete a half marathon (13.1 miles) race',
        measurable: 'Finish time under 2 hours, train 4 times per week, increase weekly mileage by 10%',
        achievable: 'Currently run 3 miles regularly, have 6 months to train, access to running routes',
        relevant: 'Improve cardiovascular health, build mental resilience, personal challenge',
        timebound: 'Register for race in 6 months, build base in month 1-2, speed work months 3-4, taper month 5-6'
      }
    },
    {
      title: 'Learn Spanish Fluency',
      category: 'EDUCATION',
      description: 'Achieve conversational Spanish fluency for travel and career',
      data: {
        specific: 'Achieve B2 level conversational Spanish fluency',
        measurable: 'Pass DELE B2 exam, have 30-minute conversations with native speakers, understand 80% of Spanish movies',
        achievable: 'Study 1 hour daily, take weekly conversation classes, use language apps',
        relevant: 'Career advancement, travel goals, personal enrichment',
        timebound: '12 months total - A1 level in 3 months, A2 in 6 months, B1 in 9 months, B2 in 12 months'
      }
    }
  ],
  breakdown: {
    tasks: true,
    milestones: true,
    habits: false,
    metrics: true
  },
  aiPrompts: {
    breakdown: 'Break down this SMART goal into actionable weekly tasks and monthly milestones. Focus on specific, measurable actions that support each SMART criteria.',
    taskGeneration: 'Generate specific weekly tasks that help achieve this SMART goal. Include preparation, execution, and review tasks.',
    milestoneCreation: 'Create monthly milestones for this SMART goal that are measurable and align with the time-bound criteria.'
  }
}

// OKRs Framework
export const okrsTemplate: FrameworkTemplate = {
  id: 'OKR',
  name: 'OKRs (Objectives & Key Results)',
  description: 'Ambitious objectives with measurable key results',
  icon: 'trophy',
  color: 'bg-purple-100 text-purple-700',
  fields: [
    {
      id: 'objective',
      label: 'Objective',
      type: 'textarea',
      required: true,
      placeholder: 'What do you want to achieve? Make it inspirational and qualitative.',
      helpText: 'Objectives should be ambitious, qualitative, and time-bound.'
    },
    {
      id: 'keyResult1',
      label: 'Key Result 1',
      type: 'textarea',
      required: true,
      placeholder: 'Specific, measurable outcome that indicates progress toward the objective.',
      helpText: 'Key results should be specific, measurable, and achievable.'
    },
    {
      id: 'keyResult2',
      label: 'Key Result 2',
      type: 'textarea',
      required: false,
      placeholder: 'Second measurable outcome (optional).',
      helpText: 'Most objectives have 2-4 key results.'
    },
    {
      id: 'keyResult3',
      label: 'Key Result 3',
      type: 'textarea',
      required: false,
      placeholder: 'Third measurable outcome (optional).',
      helpText: 'Keep key results focused and achievable.'
    },
    {
      id: 'confidence',
      label: 'Confidence Level',
      type: 'select',
      required: true,
      options: [
        { value: '50', label: '50% - Stretch goal' },
        { value: '70', label: '70% - Challenging but achievable' },
        { value: '90', label: '90% - Conservative estimate' }
      ],
      helpText: 'How confident are you in achieving this OKR?'
    }
  ],
  examples: [
    {
      title: 'Build a Successful Side Business',
      category: 'BUSINESS_CAREER',
      description: 'Launch and grow a profitable online business',
      data: {
        objective: 'Build a thriving online business that provides financial freedom and creative fulfillment',
        keyResult1: 'Generate $5,000 in monthly recurring revenue',
        keyResult2: 'Acquire 500 paying customers',
        keyResult3: 'Achieve 4.8+ star rating with 100+ reviews',
        confidence: '70'
      }
    }
  ],
  breakdown: {
    tasks: true,
    milestones: true,
    habits: false,
    metrics: true
  },
  aiPrompts: {
    breakdown: 'Break down this OKR into weekly initiatives and monthly check-ins. Focus on measurable progress toward each key result.',
    taskGeneration: 'Generate specific weekly tasks that drive progress toward each key result in this OKR.',
    milestoneCreation: 'Create quarterly milestones for this OKR with specific progress metrics for each key result.'
  }
}

// Atomic Habits Framework
export const atomicHabitsTemplate: FrameworkTemplate = {
  id: 'ATOMIC_HABITS',
  name: 'Atomic Habits',
  description: '1% daily improvements through habit formation and stacking',
  icon: 'zap',
  color: 'bg-green-100 text-green-700',
  fields: [
    {
      id: 'habit',
      label: 'Core Habit',
      type: 'text',
      required: true,
      placeholder: 'What is the specific habit you want to build?',
      helpText: 'Keep it simple and specific. Start with a 2-minute version.'
    },
    {
      id: 'cue',
      label: 'Cue (Trigger)',
      type: 'text',
      required: true,
      placeholder: 'What will trigger this habit?',
      helpText: 'Time, location, preceding event, emotional state, or other people.'
    },
    {
      id: 'routine',
      label: 'Routine (Behavior)',
      type: 'textarea',
      required: true,
      placeholder: 'Describe the exact behavior you will perform.',
      helpText: 'Make it so easy you can\'t say no. Start with 2 minutes or less.'
    },
    {
      id: 'reward',
      label: 'Reward (Benefit)',
      type: 'textarea',
      required: true,
      placeholder: 'What reward will you get immediately after?',
      helpText: 'How will you celebrate? What immediate satisfaction will you get?'
    },
    {
      id: 'habitStack',
      label: 'Habit Stack',
      type: 'text',
      required: false,
      placeholder: 'After I [existing habit], I will [new habit].',
      helpText: 'Link your new habit to an existing strong habit.'
    },
    {
      id: 'environment',
      label: 'Environment Design',
      type: 'textarea',
      required: false,
      placeholder: 'How will you design your environment to support this habit?',
      helpText: 'Make good habits obvious and bad habits invisible.'
    }
  ],
  examples: [
    {
      title: 'Daily Reading Habit',
      category: 'PERSONAL_DEVELOPMENT',
      description: 'Build a consistent daily reading habit',
      data: {
        habit: 'Read for 10 minutes every morning',
        cue: 'After I pour my morning coffee',
        routine: 'I will read one page of a non-fiction book while drinking coffee',
        reward: 'I will check off the day on my reading tracker and feel accomplished',
        habitStack: 'After I pour my morning coffee, I will read for 10 minutes',
        environment: 'Keep book next to coffee maker, remove phone from bedroom'
      }
    }
  ],
  breakdown: {
    tasks: false,
    milestones: true,
    habits: true,
    metrics: true
  },
  aiPrompts: {
    breakdown: 'Break down this atomic habit into a 30-day habit formation plan with weekly habit stacking opportunities.',
    taskGeneration: 'Generate daily habit tracking tasks and weekly environment optimization tasks for this atomic habit.',
    milestoneCreation: 'Create weekly milestones for habit formation: Week 1 (establishing), Week 2-3 (reinforcing), Week 4+ (optimizing).'
  }
}

// 90-Day Sprint Framework
export const sprint90Template: FrameworkTemplate = {
  id: 'SPRINT_90',
  name: '90-Day Sprint',
  description: 'Intensive quarterly focus periods for rapid progress',
  icon: 'calendar',
  color: 'bg-orange-100 text-orange-700',
  fields: [
    {
      id: 'vision',
      label: 'Sprint Vision',
      type: 'textarea',
      required: true,
      placeholder: 'What transformation do you want to see in 90 days?',
      helpText: 'Paint a picture of where you\'ll be at the end of this sprint.'
    },
    {
      id: 'keyFocus',
      label: 'Primary Focus Area',
      type: 'text',
      required: true,
      placeholder: 'What is your #1 focus for these 90 days?',
      helpText: 'Choose one main area to avoid spreading yourself too thin.'
    },
    {
      id: 'week30Goal',
      label: '30-Day Goal',
      type: 'textarea',
      required: true,
      placeholder: 'What will you accomplish in the first 30 days?',
      helpText: 'Foundation-building phase. What groundwork needs to be laid?'
    },
    {
      id: 'week60Goal',
      label: '60-Day Goal',
      type: 'textarea',
      required: true,
      placeholder: 'What will you accomplish by day 60?',
      helpText: 'Momentum-building phase. How will you accelerate progress?'
    },
    {
      id: 'week90Goal',
      label: '90-Day Goal',
      type: 'textarea',
      required: true,
      placeholder: 'What will you accomplish by day 90?',
      helpText: 'Achievement phase. What will you have completed?'
    },
    {
      id: 'dailyCommitment',
      label: 'Daily Commitment',
      type: 'text',
      required: true,
      placeholder: 'What will you do every single day?',
      helpText: 'One small daily action that compounds over 90 days.'
    }
  ],
  examples: [
    {
      title: 'Launch Online Course',
      category: 'BUSINESS_CAREER',
      description: 'Create and launch a profitable online course in 90 days',
      data: {
        vision: 'Have a launched online course generating $2000 in revenue with 50+ students enrolled',
        keyFocus: 'Course creation and marketing',
        week30Goal: 'Complete course outline, record 50% of content, validate idea with 10 potential customers',
        week60Goal: 'Finish all course content, build landing page, collect 100 email signups',
        week90Goal: 'Launch course, complete marketing campaign, achieve $2000 in sales',
        dailyCommitment: 'Work on course content for 2 hours every morning'
      }
    }
  ],
  breakdown: {
    tasks: true,
    milestones: true,
    habits: true,
    metrics: true
  },
  aiPrompts: {
    breakdown: 'Break down this 90-day sprint into weekly themes and daily actions. Focus on progressive building toward the final goal.',
    taskGeneration: 'Generate weekly task lists for this 90-day sprint, with each week building on the previous.',
    milestoneCreation: 'Create weekly milestones for this 90-day sprint with clear metrics and deliverables.'
  }
}

// Milestone-Based Framework
export const milestoneTemplate: FrameworkTemplate = {
  id: 'MILESTONE',
  name: 'Milestone-Based Goals',
  description: 'Break down big goals into checkpoint achievements',
  icon: 'milestone',
  color: 'bg-teal-100 text-teal-700',
  fields: [
    {
      id: 'finalGoal',
      label: 'Final Goal',
      type: 'textarea',
      required: true,
      placeholder: 'What is your ultimate goal?',
      helpText: 'Describe the end state you want to achieve.'
    },
    {
      id: 'milestone1',
      label: 'Milestone 1',
      type: 'text',
      required: true,
      placeholder: 'First major checkpoint',
      helpText: 'What\'s the first significant achievement?'
    },
    {
      id: 'milestone2',
      label: 'Milestone 2',
      type: 'text',
      required: false,
      placeholder: 'Second major checkpoint',
      helpText: 'Next significant step toward your goal.'
    },
    {
      id: 'milestone3',
      label: 'Milestone 3',
      type: 'text',
      required: false,
      placeholder: 'Third major checkpoint',
      helpText: 'Continue building toward the final goal.'
    },
    {
      id: 'milestone4',
      label: 'Milestone 4',
      type: 'text',
      required: false,
      placeholder: 'Fourth major checkpoint',
      helpText: 'Almost there! What\'s the penultimate step?'
    },
    {
      id: 'rewards',
      label: 'Milestone Rewards',
      type: 'textarea',
      required: false,
      placeholder: 'How will you celebrate each milestone?',
      helpText: 'Plan rewards for each achievement to maintain motivation.'
    }
  ],
  examples: [
    {
      title: 'Write and Publish a Book',
      category: 'CREATIVE',
      description: 'Complete a full-length book from idea to publication',
      data: {
        finalGoal: 'Publish a 200-page non-fiction book on Amazon and sell 1000 copies',
        milestone1: 'Complete detailed outline and chapter summaries',
        milestone2: 'Write first draft (50,000 words)',
        milestone3: 'Complete editing and revisions',
        milestone4: 'Publish on Amazon and launch marketing campaign',
        rewards: 'Outline: dinner out, Draft: weekend getaway, Editing: new laptop, Publication: celebration party'
      }
    }
  ],
  breakdown: {
    tasks: true,
    milestones: true,
    habits: false,
    metrics: true
  },
  aiPrompts: {
    breakdown: 'Break down each milestone into specific tasks and sub-goals. Create a clear progression path.',
    taskGeneration: 'Generate specific tasks for each milestone in this goal, ensuring logical progression.',
    milestoneCreation: 'Optimize the milestone structure for this goal, ensuring each milestone is meaningful and measurable.'
  }
}

// Export all templates
export const goalFrameworks: FrameworkTemplate[] = [
  smartGoalsTemplate,
  okrsTemplate,
  atomicHabitsTemplate,
  sprint90Template,
  milestoneTemplate
]

export function getFrameworkById(id: GoalFramework): FrameworkTemplate | undefined {
  return goalFrameworks.find(framework => framework.id === id)
}

export function getFrameworksByCategory(category: GoalCategory): FrameworkTemplate[] {
  // Some frameworks work better for certain categories
  const categoryRecommendations: Record<GoalCategory, GoalFramework[]> = {
    'FITNESS_HEALTH': ['SMART', 'ATOMIC_HABITS', 'SPRINT_90'],
    'BUSINESS_CAREER': ['OKR', 'SMART', 'MILESTONE', 'SPRINT_90'],
    'RELATIONSHIPS': ['SMART', 'ATOMIC_HABITS'],
    'PERSONAL_DEVELOPMENT': ['ATOMIC_HABITS', 'SMART', 'MILESTONE'],
    'FINANCIAL': ['SMART', 'OKR', 'MILESTONE'],
    'EDUCATION': ['SMART', 'MILESTONE', 'SPRINT_90'],
    'CREATIVE': ['MILESTONE', 'SPRINT_90', 'SMART'],
    'SPIRITUAL': ['ATOMIC_HABITS', 'SMART']
  }

  const recommended = categoryRecommendations[category] || []
  return goalFrameworks.filter(framework => 
    recommended.includes(framework.id)
  ).concat(
    goalFrameworks.filter(framework => 
      !recommended.includes(framework.id)
    )
  )
}