// User and Authentication Types
export interface User {
  id: string
  email: string
  username: string
  displayName: string
  avatar?: string
  createdAt: Date
  updatedAt: Date
  profile: UserProfile
}

export interface UserProfile {
  id: string
  userId: string
  bio?: string
  location?: {
    city?: string
    country?: string
  }
  preferences: {
    theme: 'light' | 'dark' | 'system'
    notifications: NotificationPreferences
    privacy: PrivacySettings
  }
  stats: UserStats
}

export interface UserStats {
  totalPoints: number
  experiencePoints: number
  level: number
  currentStreak: number
  bestStreak: number
  longestStreak: number
  goalsCompleted: number
  tasksCompleted: number
  checkInsTotal: number
  challengesWon: number
  helpfulVotes: number
  badgesEarned: Badge[]
  joinDate: Date
}

// Goal Framework Types
export type GoalFramework = 'SMART' | 'OKR' | 'ATOMIC_HABITS' | 'SPRINT_90' | 'PROCESS_OUTCOME' | 'MILESTONE'

export interface Goal {
  id: string
  userId: string
  title: string
  description: string
  framework: GoalFramework
  category: GoalCategory
  status: GoalStatus
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  startDate: Date
  targetDate: Date
  progress: GoalProgress
  tasks: Task[]
  milestones: Milestone[]
  metrics: GoalMetrics
  createdAt: Date
  updatedAt: Date
}

export type GoalCategory = 
  | 'FITNESS_HEALTH'
  | 'BUSINESS_CAREER'
  | 'RELATIONSHIPS'
  | 'PERSONAL_DEVELOPMENT'
  | 'FINANCIAL'
  | 'EDUCATION'
  | 'CREATIVE'
  | 'SPIRITUAL'

export type GoalStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED' | 'OVERDUE'

export interface GoalProgress {
  current: number
  target: number
  unit: string
  percentage: number
  lastUpdated: Date
}

export interface Task {
  id: string
  goalId: string
  title: string
  description?: string
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  priority: 'LOW' | 'MEDIUM' | 'HIGH'
  dueDate?: Date
  estimatedTime?: number // in minutes
  actualTime?: number
  createdAt: Date
  completedAt?: Date
}

export interface Milestone {
  id: string
  goalId: string
  title: string
  description?: string
  targetDate: Date
  status: 'PENDING' | 'COMPLETED' | 'OVERDUE'
  reward?: string
  createdAt: Date
  completedAt?: Date
}

export interface MilestoneProgress {
  id: string
  title: string
  description?: string
  targetDate: Date
  completedDate?: Date
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE'
  progress: number
}

export interface TaskProgress {
  id: string
  title: string
  description?: string
  dueDate?: Date
  completedDate?: Date
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
}

// Group and Community Types
export interface Group {
  id: string
  name: string
  description: string
  category: GoalCategory
  size: number
  maxSize: number
  status: GroupStatus
  season: Season
  members: GroupMember[]
  leaderboard: GroupLeaderboard
  challenges: Challenge[]
  discordChannelId?: string
  createdAt: Date
  updatedAt: Date
}

export type GroupStatus = 'FORMING' | 'ACTIVE' | 'COMPLETED' | 'DISBANDED'

export interface GroupMember {
  id: string
  userId: string
  groupId: string
  role: 'MEMBER' | 'LEADER' | 'CO_LEADER'
  joinedAt: Date
  status: 'ACTIVE' | 'INACTIVE' | 'LEFT'
  stats: MemberStats
}

export interface MemberStats {
  points: number
  streak: number
  checkIns: number
  helpfulVotes: number
  goalsCompleted: number
}

export interface Season {
  id: string
  name: string
  startDate: Date
  endDate: Date
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED'
  description?: string
}

// Accountability and Progress Tracking
export interface CheckIn {
  id: string
  userId: string
  goalId: string
  groupId?: string
  type: 'DAILY' | 'WEEKLY' | 'MILESTONE'
  content: string
  mood: 1 | 2 | 3 | 4 | 5
  photos?: string[]
  progress?: {
    current: number
    notes?: string
  }
  visibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
  reactions: Reaction[]
  comments: Comment[]
  createdAt: Date
}

export interface Reaction {
  id: string
  userId: string
  type: 'LIKE' | 'LOVE' | 'CELEBRATE' | 'SUPPORT' | 'FIRE'
  createdAt: Date
}

export interface Comment {
  id: string
  userId: string
  content: string
  parentId?: string // for reply threads
  reactions: Reaction[]
  createdAt: Date
  updatedAt?: Date
}

export interface PostComment {
  id: string
  userId: string
  userName: string
  content: string
  createdAt: Date
  parentId?: string // for reply threads
  replies: PostComment[]
}

// Gamification Types
export interface Badge {
  id: string
  name: string
  description: string
  icon: string
  rarity: 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY'
  criteria: BadgeCriteria
  unlockedAt?: Date
}

export interface BadgeCriteria {
  type: 'STREAK' | 'GOALS_COMPLETED' | 'TASKS_COMPLETED' | 'CHECK_INS' | 'CHALLENGES_WON' | 'POINTS' | 'COMMUNITY_HELP' | 'SPECIAL'
  threshold: number
  category?: GoalCategory
}

export interface Challenge {
  id: string
  groupId?: string // null for global challenges
  title: string
  description: string
  type: 'INDIVIDUAL' | 'GROUP' | 'GLOBAL'
  category: GoalCategory
  startDate: Date
  endDate: Date
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED'
  participants: ChallengeParticipant[]
  prizes: Prize[]
  createdBy: string
  createdAt: Date
}

export interface ChallengeParticipant {
  id: string
  userId: string
  challengeId: string
  progress: number
  rank?: number
  joinedAt: Date
}

export interface Prize {
  id: string
  challengeId: string
  rank: number
  type: 'BADGE' | 'POINTS' | 'TITLE' | 'RECOGNITION'
  value: string | number
  description: string
}

export interface GroupLeaderboard {
  id: string
  groupId: string
  seasonId: string
  rankings: LeaderboardEntry[]
  lastUpdated: Date
}

export interface LeaderboardEntry {
  rank: number
  userId: string
  points: number
  streak: number
  goalsCompleted: number
  change: number // position change from last update
}

// Notification Types
export interface NotificationPreferences {
  daily_checkin: boolean
  group_updates: boolean
  milestone_reminders: boolean
  achievement_notifications: boolean
  group_challenges: boolean
  discord_integration: boolean
  email_digest: boolean
}

export interface PrivacySettings {
  profileVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
  goalVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
  progressVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
  locationSharing: boolean
  discordIntegration: boolean
}

// Analytics and Metrics
export interface GoalMetrics {
  completionRate: number
  averageTimeToComplete: number // in days
  difficultyRating: number
  categoryPerformance: Record<GoalCategory, number>
  streakData: StreakData[]
  progressHistory: ProgressSnapshot[]
}

export interface StreakData {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

export interface ProgressSnapshot {
  date: string
  value: number
  goalId: string
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  limit: number
  hasNext: boolean
  hasPrev: boolean
}

// Form and Validation Types
export interface CreateGoalForm {
  title: string
  description: string
  framework: GoalFramework
  category: GoalCategory
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  targetDate: string
  target: number
  unit: string
  tasks?: string[]
  milestones?: {
    title: string
    targetDate: string
    description?: string
  }[]
}

export interface JoinGroupPreferences {
  categories: GoalCategory[]
  ageRange?: {
    min: number
    max: number
  }
  location?: {
    city?: string
    country?: string
    maxDistance?: number
  }
  activityLevel: 'LOW' | 'MEDIUM' | 'HIGH'
  communicationStyle: 'SUPPORTIVE' | 'DIRECT' | 'MOTIVATIONAL'
}