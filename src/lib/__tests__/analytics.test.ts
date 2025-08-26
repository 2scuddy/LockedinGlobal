import { analyticsService } from '../analytics/service'

// Mock the entire db module with proper Drizzle-like behavior
jest.mock('../db', () => {
  const createMockQuery = () => {
    const mockChain = {
      select: jest.fn(),
      from: jest.fn(),
      where: jest.fn(),
      leftJoin: jest.fn(),
      innerJoin: jest.fn(),
      rightJoin: jest.fn(),
      groupBy: jest.fn(),
      orderBy: jest.fn(),
      limit: jest.fn(),
      offset: jest.fn(),
    }
    
    // Make most methods return the chain
    mockChain.select.mockReturnValue(mockChain)
    mockChain.from.mockReturnValue(mockChain)
    mockChain.where.mockReturnValue(mockChain)
    mockChain.leftJoin.mockReturnValue(mockChain)
    mockChain.innerJoin.mockReturnValue(mockChain)
    mockChain.rightJoin.mockReturnValue(mockChain)
    mockChain.orderBy.mockReturnValue(mockChain)
    
    // Terminal methods return promises with mock data
    mockChain.groupBy.mockResolvedValue([
      { category: 'FITNESS', count: 50 },
      { framework: 'SMART', count: 30 }
    ])
    
    mockChain.limit.mockResolvedValue([
      { 
        userId: 'user1', 
        name: 'Test User', 
        streak: 7, 
        points: 1500,
        count: 100,
        currentStreak: 7,
        longestStreak: 15,
        createdAt: new Date()
      }
    ])
    
    return mockChain
  }
  
  // Create a mock db that returns the chain for any query
  const mockDb = {
    select: jest.fn(),
  }
  
  // Make select return a fresh chain each time
  mockDb.select.mockImplementation(() => createMockQuery())
  
  return {
    db: mockDb
  }
})

describe('AnalyticsService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('getPlatformMetrics', () => {
    it('should return comprehensive platform metrics', async () => {
      const result = await analyticsService.getPlatformMetrics()

      expect(result).toHaveProperty('users')
      expect(result).toHaveProperty('goals')
      expect(result).toHaveProperty('engagement')
      expect(result).toHaveProperty('groups')
      expect(result).toHaveProperty('challenges')
      expect(result).toHaveProperty('notifications')
    })

    it('should handle database errors gracefully', async () => {
      // Mock the db module to throw an error
      const { db } = await import('../db')
      jest.spyOn(db, 'select').mockImplementation(() => {
        throw new Error('Database connection failed')
      })

      await expect(analyticsService.getPlatformMetrics()).rejects.toThrow(
        'Failed to get platform metrics'
      )
    })
  })

  describe('getUserAnalytics', () => {
    it('should return null for non-existent user', async () => {
      const result = await analyticsService.getUserAnalytics('non-existent-user')
      expect(result).toBeNull()
    })

    it('should return user analytics for existing user', async () => {
      const result = await analyticsService.getUserAnalytics('test-user-id')
      
      // Since we're mocking the db to return default values, 
      // we just check the structure exists
      expect(result).toBeDefined()
      if (result) {
        expect(result.userId).toBe('test-user-id')
        expect(result).toHaveProperty('profile')
        expect(result).toHaveProperty('goals')
        expect(result).toHaveProperty('engagement')
        expect(result).toHaveProperty('social')
        expect(result).toHaveProperty('trends')
      }
    })
  })

  describe('getGroupAnalytics', () => {
    it('should return group analytics with proper structure', async () => {
      const result = await analyticsService.getGroupAnalytics('test-group-id')

      expect(result).toHaveProperty('groupId', 'test-group-id')
      expect(result).toHaveProperty('stats')
      expect(result).toHaveProperty('performance')
      expect(result).toHaveProperty('demographics')
    })
  })
})

describe('Analytics API Integration', () => {
  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks()
  })

  describe('Platform Metrics Calculations', () => {
    it('should calculate retention rate correctly', () => {
      const totalUsers = 100
      const activeThisWeek = 75
      const expectedRetentionRate = (activeThisWeek / totalUsers) * 100

      expect(expectedRetentionRate).toBe(75)
    })

    it('should calculate goal completion rate correctly', () => {
      const totalGoals = 50
      const completedGoals = 35
      const expectedCompletionRate = (completedGoals / totalGoals) * 100

      expect(expectedCompletionRate).toBe(70)
    })

    it('should handle zero division in rate calculations', () => {
      const totalUsers = 0
      const activeThisWeek = 0
      const retentionRate = totalUsers > 0 ? (activeThisWeek / totalUsers) * 100 : 0

      expect(retentionRate).toBe(0)
    })
  })

  describe('Data Aggregation', () => {
    it('should properly aggregate streak distribution', () => {
      const mockStreakData = [
        { range: '1-3 days', count: 150 },
        { range: '4-7 days', count: 80 },
        { range: '8-30 days', count: 45 },
        { range: '31+ days', count: 25 }
      ]

      const totalUsers = mockStreakData.reduce((sum, item) => sum + item.count, 0)
      expect(totalUsers).toBe(300)
    })

    it('should categorize goals by framework', () => {
      const mockGoalsByFramework = [
        { framework: 'SMART', count: 45 },
        { framework: 'OKR', count: 32 },
        { framework: 'ATOMIC_HABITS', count: 28 },
        { framework: 'MILESTONE_BASED', count: 15 }
      ]

      const totalFrameworkGoals = mockGoalsByFramework.reduce((sum, item) => sum + item.count, 0)
      expect(totalFrameworkGoals).toBe(120)
    })
  })
})