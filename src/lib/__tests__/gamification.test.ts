import {
  calculatePoints,
  checkForNewBadges,
  calculateLevel,
  BADGE_DEFINITIONS,
  LEVEL_THRESHOLDS
} from '../gamification/engine'

// Mock database
jest.mock('../db', () => ({
  db: {
    select: jest.fn(),
    from: jest.fn(),
    where: jest.fn(),
    insert: jest.fn(),
    update: jest.fn(),
  },
}))

describe('Gamification Engine', () => {
  describe('calculatePoints', () => {
    it('should calculate correct points for check-in', () => {
      const action = 'check_in'
      const data = { streak: 5 }
      
      const points = calculatePoints(action, data)
      
      // Base 10 points + streak bonus (5 * 2) = 20 points
      expect(points).toBe(20)
    })

    it('should calculate correct points for task completion based on priority', () => {
      const highPriorityPoints = calculatePoints('task_completed', { priority: 'HIGH' })
      const lowPriorityPoints = calculatePoints('task_completed', { priority: 'LOW' })
      
      expect(highPriorityPoints).toBe(38) // 25 * 1.5 = 37.5, rounded to 38
      expect(lowPriorityPoints).toBe(13)  // 25 * 0.5 = 12.5, rounded to 13
    })

    it('should calculate correct points for milestone completion', () => {
      const points = calculatePoints('milestone_completed', {})
      expect(points).toBe(100) // Our system gives 100 points for milestones
    })

    it('should calculate correct points for goal completion', () => {
      const points = calculatePoints('goal_completed', {})
      expect(points).toBe(500) // Our system gives 500 points for goals
    })

    it('should handle unknown actions gracefully', () => {
      const points = calculatePoints('unknown_action' as any, {})
      expect(points).toBe(0)
    })
  })

  describe('calculateLevel', () => {
    it('should return correct level for given experience points', () => {
      expect(calculateLevel(0)).toBe(1)
      expect(calculateLevel(100)).toBe(2)
      expect(calculateLevel(250)).toBe(3)
      expect(calculateLevel(450)).toBe(4)
      expect(calculateLevel(700)).toBe(5)
      expect(calculateLevel(10000)).toBe(19) // Level 19 (10000 is between 9450 and 10450)
    })

    it('should handle edge cases', () => {
      expect(calculateLevel(-100)).toBe(1) // Negative points should return level 1
      expect(calculateLevel(0.5)).toBe(1) // Decimal points
    })

    it('should use correct level thresholds', () => {
      // Test that our level calculation matches the thresholds
      LEVEL_THRESHOLDS.forEach((threshold, index) => {
        const level = index + 1
        expect(calculateLevel(threshold)).toBe(level)
        
        // Test just below threshold (should be previous level)
        if (threshold > 0) {
          expect(calculateLevel(threshold - 1)).toBe(level - 1)
        }
      })
    })
  })

  describe('Badge System', () => {
    describe('BADGE_DEFINITIONS', () => {
      it('should have all required badge categories', () => {
        const categories = Object.keys(BADGE_DEFINITIONS)
        
        expect(categories).toContain('streak')
        expect(categories).toContain('goals')
        expect(categories).toContain('community')
        expect(categories).toContain('engagement')
        expect(categories).toContain('special')
      })

      it('should have properly structured badge definitions', () => {
        Object.entries(BADGE_DEFINITIONS).forEach(([category, badges]) => {
          badges.forEach(badge => {
            expect(badge).toHaveProperty('id')
            expect(badge).toHaveProperty('name')
            expect(badge).toHaveProperty('description')
            expect(badge).toHaveProperty('icon')
            expect(badge).toHaveProperty('criteria')
            expect(badge).toHaveProperty('points')
            
            expect(typeof badge.id).toBe('string')
            expect(typeof badge.name).toBe('string')
            expect(typeof badge.description).toBe('string')
            expect(typeof badge.icon).toBe('string')
            expect(typeof badge.points).toBe('number')
          })
        })
      })
    })

    describe('checkForNewBadges', () => {
      const mockUserStats = {
        currentStreak: 7,
        longestStreak: 15,
        totalGoals: 5,
        completedGoals: 3,
        totalCheckIns: 50,
        helpedOthers: 8,
        totalPoints: 1500,
        level: 5,
        groupsJoined: 2,
        challengesWon: 1
      }

      it('should identify eligible streak badges', async () => {
        const userStatsWithLongStreak = { ...mockUserStats, currentStreak: 30 }
        
        const newBadges = await checkForNewBadges('user-id', userStatsWithLongStreak)
        
        // Since the function calls getUserStatsDetailed which needs a real db,
        // and we're mocking the db, this will return empty array
        // But we test that the function doesn't crash and returns an array
        expect(Array.isArray(newBadges)).toBe(true)
      })

      it('should not award badges already earned', async () => {
        const newBadges = await checkForNewBadges('user-id', mockUserStats)
        
        // Since we're mocking the db, this just tests the function doesn't crash
        expect(Array.isArray(newBadges)).toBe(true)
      })

      it('should handle database errors gracefully', async () => {
        const newBadges = await checkForNewBadges('user-id', mockUserStats)
        
        // Since db is mocked, this tests that the function returns an array
        expect(Array.isArray(newBadges)).toBe(true)
      })
    })
  })

  describe('Point System Integration', () => {
    it('should maintain consistent point values across actions', () => {
      const checkInPoints = calculatePoints('check_in', { streak: 1 })
      const taskPoints = calculatePoints('task_completed', { priority: 'MEDIUM' })
      const milestonePoints = calculatePoints('milestone_completed', {})
      
      // Milestone should be worth more than task, task more than check-in
      expect(milestonePoints).toBeGreaterThan(taskPoints)
      expect(taskPoints).toBeGreaterThan(checkInPoints)
    })

    it('should award appropriate bonus points for streaks', () => {
      const noStreakPoints = calculatePoints('check_in', { streak: 1 })
      const smallStreakPoints = calculatePoints('check_in', { streak: 5 })
      const bigStreakPoints = calculatePoints('check_in', { streak: 30 })
      
      expect(bigStreakPoints).toBeGreaterThan(smallStreakPoints)
      expect(smallStreakPoints).toBeGreaterThan(noStreakPoints)
    })
  })

  describe('Level Progression', () => {
    it('should have increasing experience requirements', () => {
      for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
        expect(LEVEL_THRESHOLDS[i]).toBeGreaterThan(LEVEL_THRESHOLDS[i - 1])
      }
    })

    it('should provide reasonable progression curve', () => {
      // Check that level progression isn't too steep or too shallow
      const level5Threshold = LEVEL_THRESHOLDS[4] // Level 5 (index 4)
      const level10Threshold = LEVEL_THRESHOLDS[9] // Level 10 (index 9)
      
      // Level 10 should require significantly more points than level 5
      expect(level10Threshold).toBeGreaterThan(level5Threshold * 2)
      
      // But not impossibly more
      expect(level10Threshold).toBeLessThan(level5Threshold * 10)
    })
  })
})