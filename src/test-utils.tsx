import { render, RenderOptions } from '@testing-library/react'
import { SessionProvider } from 'next-auth/react'
import { ReactElement } from 'react'

// Mock session for testing
export const mockSession = {
  user: {
    id: 'test-user-id',
    email: 'test@example.com',
    name: 'Test User',
    image: 'https://example.com/avatar.jpg',
    username: 'testuser'
  },
  expires: '2024-12-31T23:59:59.999Z'
}

// Custom render function that includes providers
interface CustomRenderOptions extends RenderOptions {
  session?: typeof mockSession | null
}

export function renderWithProviders(
  ui: ReactElement,
  { session = mockSession, ...renderOptions }: CustomRenderOptions = {}
) {
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <SessionProvider session={session}>
        {children}
      </SessionProvider>
    )
  }

  return render(ui, { wrapper: Wrapper, ...renderOptions })
}

// Mock data generators
export const createMockGoal = (overrides = {}) => ({
  id: 'goal-1',
  title: 'Test Goal',
  description: 'A test goal for testing',
  category: 'FITNESS_HEALTH',
  framework: 'SMART',
  status: 'ACTIVE',
  progress: 50,
  userId: 'test-user-id',
  startDate: new Date('2024-01-01'),
  targetDate: new Date('2024-03-31'),
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-15'),
  ...overrides
})

export const createMockTask = (overrides = {}) => ({
  id: 'task-1',
  title: 'Test Task',
  description: 'A test task for testing',
  goalId: 'goal-1',
  priority: 'MEDIUM',
  status: 'PENDING',
  dueDate: new Date('2024-01-20'),
  estimatedTime: 30,
  completed: false,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-15'),
  ...overrides
})

export const createMockUser = (overrides = {}) => ({
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  image: 'https://example.com/avatar.jpg',
  emailVerified: new Date('2024-01-01'),
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-15'),
  ...overrides
})

export const createMockUserProfile = (overrides = {}) => ({
  userId: 'user-1',
  displayName: 'Test User',
  bio: 'A test user profile',
  location: 'Test City',
  timezone: 'UTC',
  experienceLevel: 'INTERMEDIATE',
  goals: ['fitness', 'education'],
  level: 5,
  totalPoints: 1250,
  currentStreak: 7,
  longestStreak: 21,
  lastActiveAt: new Date('2024-01-15'),
  dailyReminders: true,
  weeklyDigest: true,
  groupNotifications: true,
  achievementNotifications: true,
  reminderTime: '09:00',
  ...overrides
})

export const createMockGroup = (overrides = {}) => ({
  id: 'group-1',
  name: 'Test Group',
  description: 'A test group for testing',
  category: 'FITNESS_HEALTH',
  maxMembers: 8,
  isPrivate: false,
  status: 'ACTIVE',
  seasonId: 'season-1',
  discordChannelId: 'discord-123',
  createdBy: 'user-1',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-15'),
  ...overrides
})

export const createMockCheckIn = (overrides = {}) => ({
  id: 'checkin-1',
  userId: 'user-1',
  goalId: 'goal-1',
  groupId: 'group-1',
  content: 'Making great progress on my fitness goals!',
  mood: 4,
  progressNotes: 'Completed 30-minute workout',
  createdAt: new Date('2024-01-15'),
  ...overrides
})

export const createMockAnalytics = (overrides: {
  users?: Record<string, any>;
  goals?: Record<string, any>;
  engagement?: Record<string, any>;
  groups?: Record<string, any>;
  challenges?: Record<string, any>;
  notifications?: Record<string, any>;
} = {}) => ({
  users: {
    total: 100,
    newThisWeek: 15,
    newThisMonth: 45,
    activeToday: 25,
    activeThisWeek: 65,
    retentionRate: 75,
    ...overrides.users
  },
  goals: {
    total: 250,
    active: 180,
    completed: 70,
    completionRate: 28,
    averageCompletionTime: 45,
    byCategory: [
      { category: 'FITNESS_HEALTH', count: 80 },
      { category: 'EDUCATION', count: 60 }
    ],
    byFramework: [
      { framework: 'SMART', count: 120 },
      { framework: 'OKR', count: 80 }
    ],
    ...overrides.goals
  },
  engagement: {
    checkInsToday: 45,
    checkInsThisWeek: 280,
    checkInsThisMonth: 1200,
    averageCheckInsPerUser: 4.2,
    streakDistribution: [
      { range: '1-3 days', count: 150 },
      { range: '4-7 days', count: 80 }
    ],
    topPerformers: [
      { userId: 'user1', name: 'Alice', streak: 30, points: 2500 }
    ],
    ...overrides.engagement
  },
  groups: {
    total: 15,
    active: 12,
    averageSize: 6.5,
    totalMembers: 98,
    activeGroups: 12,
    groupCompletionRates: [
      { groupId: 'group1', name: 'Fitness Warriors', completionRate: 85 }
    ],
    ...overrides.groups
  },
  challenges: {
    total: 25,
    active: 8,
    completed: 17,
    participationRate: 68,
    averageParticipants: 5.2,
    ...overrides.challenges
  },
  notifications: {
    sentToday: 120,
    sentThisWeek: 680,
    openRate: 72,
    clickRate: 28,
    ...overrides.notifications
  }
})

// Mock API responses
export const mockFetch = (response: any, options: { ok?: boolean; status?: number } = {}) => {
  const mockResponse = {
    ok: options.ok ?? true,
    status: options.status ?? 200,
    json: jest.fn().mockResolvedValue(response),
    text: jest.fn().mockResolvedValue(JSON.stringify(response)),
  }

  global.fetch = jest.fn().mockResolvedValue(mockResponse)
  return mockResponse
}

// Database mock helpers
export const createMockDatabase = () => {
  const createChainableMock = () => ({
    select: jest.fn().mockReturnThis(),
    from: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    and: jest.fn().mockReturnThis(),
    or: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    ne: jest.fn().mockReturnThis(),
    gt: jest.fn().mockReturnThis(),
    gte: jest.fn().mockReturnThis(),
    lt: jest.fn().mockReturnThis(),
    lte: jest.fn().mockReturnThis(),
    leftJoin: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    rightJoin: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    offset: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    values: jest.fn().mockReturnThis(),
    returning: jest.fn().mockReturnThis(),
    execute: jest.fn().mockResolvedValue([]),
  })

  return createChainableMock()
}

// Test assertion helpers
export const expectToBeCalledWithUrl = (mockFn: jest.Mock, expectedUrl: string) => {
  const calls = mockFn.mock.calls
  const urlCall = calls.find(call => call[0]?.includes?.(expectedUrl))
  expect(urlCall).toBeDefined()
}

export const expectToContainText = (element: HTMLElement, text: string) => {
  expect(element.textContent).toContain(text)
}

// Time travel helpers for testing
export const advanceTimers = (ms: number) => {
  jest.advanceTimersByTime(ms)
}

export const setSystemTime = (date: Date) => {
  jest.setSystemTime(date)
}

// Cleanup helpers
export const cleanupTimers = () => {
  jest.clearAllTimers()
  jest.useRealTimers()
}

export const cleanupMocks = () => {
  jest.clearAllMocks()
  jest.restoreAllMocks()
}

// Test data validation helpers
export const validateMockData = (data: any, schema: any): boolean => {
  // Simple validation helper
  // In a real app, you might use Zod or Joi here
  return Object.keys(schema).every(key => {
    return data.hasOwnProperty(key) && typeof data[key] === typeof schema[key]
  })
}

// Performance testing helpers
export const measureExecutionTime = async (fn: () => Promise<any>): Promise<number> => {
  const start = performance.now()
  await fn()
  const end = performance.now()
  return end - start
}

export const expectExecutionTimeToBeLessThan = async (
  fn: () => Promise<any>,
  maxTime: number
) => {
  const executionTime = await measureExecutionTime(fn)
  expect(executionTime).toBeLessThan(maxTime)
}

// Accessibility testing helpers
export const expectToBeAccessible = (element: HTMLElement) => {
  // Check for basic accessibility requirements
  expect(element).toBeInTheDocument()
  
  // Check for ARIA labels if it's an interactive element
  if (element.tagName === 'BUTTON' || element.getAttribute('role') === 'button') {
    expect(
      element.getAttribute('aria-label') || 
      element.textContent || 
      element.getAttribute('aria-labelledby')
    ).toBeTruthy()
  }
}

// Export all utilities as default
export default {
  renderWithProviders,
  mockSession,
  createMockGoal,
  createMockTask,
  createMockUser,
  createMockUserProfile,
  createMockGroup,
  createMockCheckIn,
  createMockAnalytics,
  mockFetch,
  createMockDatabase,
  expectToBeCalledWithUrl,
  expectToContainText,
  advanceTimers,
  setSystemTime,
  cleanupTimers,
  cleanupMocks,
  validateMockData,
  measureExecutionTime,
  expectExecutionTimeToBeLessThan,
  expectToBeAccessible
}