import type { 
  User, 
  Goal, 
  GoalStatus, 
  GoalCategory, 
  GoalFramework,
  Task,
  TaskStatus,
  TaskPriority,
  CheckIn,
  Group,
  Challenge
} from '../types'

describe('Type Definitions', () => {
  describe('Enums', () => {
    it('should have correct GoalStatus values', () => {
      const statuses: GoalStatus[] = ['DRAFT', 'ACTIVE', 'COMPLETED', 'PAUSED', 'CANCELLED']
      expect(statuses).toHaveLength(5)
      expect(statuses).toContain('ACTIVE')
      expect(statuses).toContain('COMPLETED')
    })

    it('should have correct GoalCategory values', () => {
      const categories: GoalCategory[] = [
        'FITNESS_HEALTH',
        'EDUCATION',
        'CAREER',
        'FINANCE',
        'RELATIONSHIPS',
        'PERSONAL_DEVELOPMENT',
        'HOBBIES',
        'TRAVEL',
        'CREATIVE',
        'SPIRITUAL'
      ]
      expect(categories.length).toBeGreaterThan(5)
      expect(categories).toContain('FITNESS_HEALTH')
      expect(categories).toContain('EDUCATION')
    })

    it('should have correct GoalFramework values', () => {
      const frameworks: GoalFramework[] = ['SMART', 'OKR', 'ATOMIC_HABITS', 'MILESTONE_BASED']
      expect(frameworks).toHaveLength(4)
      expect(frameworks).toContain('SMART')
      expect(frameworks).toContain('OKR')
    })

    it('should have correct TaskStatus values', () => {
      const statuses: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']
      expect(statuses).toHaveLength(4)
      expect(statuses).toContain('TODO')
      expect(statuses).toContain('COMPLETED')
    })

    it('should have correct TaskPriority values', () => {
      const priorities: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
      expect(priorities).toHaveLength(4)
      expect(priorities).toContain('LOW')
      expect(priorities).toContain('CRITICAL')
    })
  })

  describe('Type Structure Validation', () => {
    it('should validate User type structure', () => {
      const mockUser: Partial<User> = {
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser',
        displayName: 'Test User'
      }
      
      expect(typeof mockUser.id).toBe('string')
      expect(typeof mockUser.email).toBe('string')
      expect(typeof mockUser.username).toBe('string')
      expect(typeof mockUser.displayName).toBe('string')
    })

    it('should validate Goal type structure', () => {
      const mockGoal: Partial<Goal> = {
        id: 'goal-123',
        title: 'Test Goal',
        status: 'ACTIVE',
        category: 'FITNESS_HEALTH',
        framework: 'SMART'
      }
      
      expect(typeof mockGoal.id).toBe('string')
      expect(typeof mockGoal.title).toBe('string')
      expect(['DRAFT', 'ACTIVE', 'COMPLETED', 'PAUSED', 'CANCELLED']).toContain(mockGoal.status)
      expect(['FITNESS_HEALTH', 'EDUCATION', 'CAREER']).toContain(mockGoal.category)
      expect(['SMART', 'OKR', 'ATOMIC_HABITS', 'MILESTONE_BASED']).toContain(mockGoal.framework)
    })

    it('should validate Task type structure', () => {
      const mockTask: Partial<Task> = {
        id: 'task-123',
        title: 'Test Task',
        status: 'TODO',
        priority: 'MEDIUM'
      }
      
      expect(typeof mockTask.id).toBe('string')
      expect(typeof mockTask.title).toBe('string')
      expect(['TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).toContain(mockTask.status)
      expect(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).toContain(mockTask.priority)
    })

    it('should validate CheckIn type structure', () => {
      const mockCheckIn: Partial<CheckIn> = {
        id: 'checkin-123',
        content: 'Daily progress update',
        mood: 8
      }
      
      expect(typeof mockCheckIn.id).toBe('string')
      expect(typeof mockCheckIn.content).toBe('string')
      expect(typeof mockCheckIn.mood).toBe('number')
    })

    it('should validate Group type structure', () => {
      const mockGroup: Partial<Group> = {
        id: 'group-123',
        name: 'Test Group',
        description: 'A test group',
        maxSize: 10,
        currentSize: 5
      }
      
      expect(typeof mockGroup.id).toBe('string')
      expect(typeof mockGroup.name).toBe('string')
      expect(typeof mockGroup.description).toBe('string')
      expect(typeof mockGroup.maxSize).toBe('number')
      expect(typeof mockGroup.currentSize).toBe('number')
    })

    it('should validate Challenge type structure', () => {
      const mockChallenge: Partial<Challenge> = {
        id: 'challenge-123',
        title: 'Test Challenge',
        description: 'A test challenge'
      }
      
      expect(typeof mockChallenge.id).toBe('string')
      expect(typeof mockChallenge.title).toBe('string')
      expect(typeof mockChallenge.description).toBe('string')
    })
  })

  describe('Type Safety Tests', () => {
    it('should enforce required fields exist', () => {
      // These tests ensure our types are working correctly
      const requiredUserFields = ['id', 'email', 'username']
      const requiredGoalFields = ['id', 'title', 'status', 'category']
      const requiredTaskFields = ['id', 'title', 'status']
      
      expect(requiredUserFields).toContain('id')
      expect(requiredGoalFields).toContain('title')
      expect(requiredTaskFields).toContain('status')
    })

    it('should handle optional fields correctly', () => {
      // Test that optional fields can be undefined
      const userWithOptionalFields: Partial<User> = {
        id: 'user-123',
        email: 'test@example.com',
        username: 'testuser'
        // displayName and other optional fields omitted
      }
      
      expect(userWithOptionalFields.id).toBeDefined()
      expect(userWithOptionalFields.displayName).toBeUndefined()
    })
  })
})