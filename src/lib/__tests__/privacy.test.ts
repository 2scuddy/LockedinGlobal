import { privacyDataService } from '../privacy/service'

const MOCK_DATE_NOW = 1678886400000; // A fixed timestamp (e.g., March 15, 2023 00:00:00 GMT)

// Mock the entire db module with proper Drizzle-like behavior
jest.mock('../db', () => {
  // Create a mock query chain that can handle all the method calls
  const createMockQuery = () => {
    const mockChain = {
      select: jest.fn(),
      from: jest.fn(),
      where: jest.fn(),
      and: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      set: jest.fn(),
      values: jest.fn(),
      returning: jest.fn(),
      leftJoin: jest.fn(),
      orderBy: jest.fn(),
      limit: jest.fn(),
      execute: jest.fn(),
      groupBy: jest.fn(),
      offset: jest.fn(),
      innerJoin: jest.fn(),
      rightJoin: jest.fn(),
    }
    
    // Make most methods return the chain to support method chaining
    mockChain.select.mockReturnValue(mockChain)
    mockChain.from.mockReturnValue(mockChain)
    mockChain.where.mockReturnValue(mockChain)
    mockChain.and.mockReturnValue(mockChain)
    mockChain.insert.mockReturnValue(mockChain)
    mockChain.update.mockReturnValue(mockChain)
    mockChain.delete.mockReturnValue(mockChain)
    mockChain.set.mockReturnValue(mockChain)
    mockChain.values.mockReturnValue(mockChain)
    mockChain.leftJoin.mockReturnValue(mockChain)
    mockChain.orderBy.mockReturnValue(mockChain)
    mockChain.groupBy.mockReturnValue(mockChain)
    mockChain.innerJoin.mockReturnValue(mockChain)
    mockChain.rightJoin.mockReturnValue(mockChain)
    
    // Terminal methods return promises with mock data
    mockChain.limit.mockResolvedValue([])
    mockChain.execute.mockResolvedValue([])
    mockChain.returning.mockResolvedValue([])
    
    return mockChain
  }
  
  // Create a mock db that returns the chain for any query
  const mockDb = {
    select: jest.fn(),
    update: jest.fn(),
    insert: jest.fn(),
    delete: jest.fn(),
  }
  
  // Make methods return a fresh chain each time
  mockDb.select.mockImplementation(() => createMockQuery())
  mockDb.update.mockImplementation(() => createMockQuery())
  mockDb.insert.mockImplementation(() => createMockQuery())
  mockDb.delete.mockImplementation(() => createMockQuery())
  
  return {
    db: mockDb
  }
})

// Mock crypto for token generation
Object.defineProperty(global, 'crypto', {
  value: {
    randomUUID: jest.fn(() => 'test-uuid-123'),
    getRandomValues: jest.fn((arr) => {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = Math.floor(Math.random() * 256)
      }
      return arr
    }),
    createHash: jest.fn(() => ({
      update: jest.fn((data) => ({
        digest: jest.fn(() => {
          // Return a consistent hash based on the input data
          // For our test case with userId 'user-123' and mocked timestamp
          if (data === 'user-123:1678886400000:test-secret') {
            return 'expected-test-token-for-user-123';
          }
          // For other cases, return a default consistent token
          return 'bf977416d68373947045e672801362818c5091f8bb46248c988bcbdc901355cd';
        })
      }))
    }))
  },
})

describe('PrivacyDataService', () => {
  const mockUserId = 'user-123'
  let db: any; // Declare db here

  beforeEach(async () => { // Make beforeEach async
    jest.clearAllMocks()
    jest.spyOn(Date, 'now').mockReturnValue(MOCK_DATE_NOW);
    // Initialize db here
    const importedDb = await import('../db');
    db = importedDb.db;
  })

  afterEach(() => {
    jest.restoreAllMocks();
  })

  describe('getPrivacySettings', () => {
    it('should return privacy settings for a user', async () => {
      const mockSettings = {
        privacySettings: {
          profileVisibility: 'GROUP',
          goalVisibility: 'GROUP',
          progressVisibility: 'GROUP',
          locationSharing: true,
          discordIntegration: false,
          analyticsOptOut: false,
          marketingOptOut: false,
          dataProcessingConsent: true,
          minimumDataRetention: false,
        }
      }

      // Mock the db module to return our mock settings
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([mockSettings])
      }))

      const result = await privacyDataService.getPrivacySettings(mockUserId)

      expect(result).toEqual(mockSettings.privacySettings)
      expect(db.select).toHaveBeenCalled()
    })

    it('should return null if no settings found', async () => {
      // Mock the db module to return empty array
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([])
      }))

      const result = await privacyDataService.getPrivacySettings(mockUserId)

      expect(result).toBeNull()
    })

    it('should handle database errors gracefully', async () => {
      // Mock the db module to throw an error
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockImplementationOnce(() => {
          throw new Error('Database error')
        })
      }))

      const result = await privacyDataService.getPrivacySettings(mockUserId)

      expect(result).toBeNull()
    })
  })

  describe('updatePrivacySettings', () => {
    it('should update privacy settings successfully', async () => {
      const mockCurrentProfile = [{
        privacySettings: {
          profileVisibility: 'PUBLIC',
          goalVisibility: 'PUBLIC',
          progressVisibility: 'PUBLIC',
          locationSharing: true,
          discordIntegration: true,
          analyticsOptOut: false,
          marketingOptOut: false,
          dataProcessingConsent: true,
          minimumDataRetention: false,
        }
      }]

      const mockUpdate = {
        profileVisibility: 'PRIVATE' as const,
        locationSharing: false,
      }

      // Mock the select query to get current profile
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockCurrentProfile)
      }))

      // Mock the update query
      jest.spyOn(db, 'update').mockImplementationOnce(() => ({
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockResolvedValue(undefined)
      }))

      const result = await privacyDataService.updatePrivacySettings(mockUserId, mockUpdate)

      expect(result).toBe(true)
      expect(db.select).toHaveBeenCalled()
      expect(db.update).toHaveBeenCalled()
    })

    it('should handle update failures', async () => {
      const mockUpdate = {
        profileVisibility: 'PRIVATE' as const,
      }

      // Mock the select query to get current profile
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([{
          privacySettings: {}
        }])
      }))

      // Mock the update query to throw an error
      jest.spyOn(db, 'update').mockImplementationOnce(() => ({
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockImplementationOnce(() => {
          throw new Error('Update failed')
        })
      }))

      // For update failures, the service throws an error, so we expect it to be caught
      await expect(privacyDataService.updatePrivacySettings(mockUserId, mockUpdate)).rejects.toThrow('Failed to update privacy settings')
    })
  })

  describe('exportUserData', () => {
    it('should export user data in JSON format', async () => {
      // Mock all the database queries needed for exportUserData
      // Mock userInfo select
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValueOnce([{ id: mockUserId, email: 'test@example.com', createdAt: new Date(), updatedAt: new Date() }])
      }));

      // Mock profileInfo select
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValueOnce([{ userId: mockUserId, privacySettings: {}, createdAt: new Date(), updatedAt: new Date() }])
      }));

      // Mock userGoals select - this is the problematic one
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockResolvedValueOnce([{ id: 'goal-1', userId: mockUserId, title: 'Test Goal' }]) // Directly return array here
      }));

      // Mock userTasks select
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockResolvedValueOnce([])
      }));

      // Mock userMilestones select
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockResolvedValueOnce([])
      }));

      // Mock userCheckIns select
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockResolvedValueOnce([{ id: 'checkin-1', userId: mockUserId, content: 'Test check-in' }])
      }));

      // Mock userGroupMemberships select
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockResolvedValueOnce([])
      }));

      // Mock userBadgesData select
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockResolvedValueOnce([])
      }));

      // Mock userFeatureVotes select
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockResolvedValueOnce([])
      }));

      // Mock userFeatureComments select
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockResolvedValueOnce([])
      }));

      // Mock githubData select
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValueOnce([])
      }));

      // Mock userNotifications select
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValueOnce([])
      }));

      const result = await privacyDataService.exportUserData(mockUserId, 'JSON')

      expect(result).toHaveProperty('exportMetadata')
      expect(result.exportMetadata.format).toBe('JSON')
      expect(result).toHaveProperty('profile')
      expect(result).toHaveProperty('goals')
      expect(result).toHaveProperty('activity')
    })

    it('should handle export failures', async () => {
      // Mock database to throw an error
      jest.spyOn(db, 'select').mockImplementationOnce(() => {
        throw new Error('Export failed')
      })

      // For export failures, the service throws an error, so we expect it to be caught
      await expect(privacyDataService.exportUserData(mockUserId, 'JSON')).rejects.toThrow('Failed to export user data')
    })
  })

  describe('requestAccountDeletion', () => {
    it('should create deletion request with confirmation token', async () => {
      const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      
      // Mock the insert query
      jest.spyOn(db, 'insert').mockImplementationOnce(() => ({
        values: jest.fn().mockReturnThis(),
        returning: jest.fn().mockResolvedValue([{
          id: 'deletion-123',
          userId: mockUserId,
          confirmationToken: 'bf977416d68373947045e672801362818c5091f8bb46248c988bcbdc901355cd',
          scheduledFor: futureDate,
          reason: 'User request'
        }])
      }))

      const result = await privacyDataService.requestAccountDeletion(mockUserId, 'User request')

      expect(result).toHaveProperty('confirmationToken')
      expect(result).toHaveProperty('scheduledFor')
      expect(db.insert).toHaveBeenCalled()
    })

    it('should schedule deletion 7 days in the future by default', async () => {
      // Use the mocked Date.now() for comparison
      const now = new Date(MOCK_DATE_NOW);
      const futureDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      // Mock the insert query
      jest.spyOn(db, 'insert').mockImplementationOnce(() => ({
        values: jest.fn().mockReturnThis(),
        returning: jest.fn().mockResolvedValue([{
          id: 'deletion-123',
          userId: mockUserId,
          confirmationToken: 'bf977416d68373947045e672801362818c5091f8bb46248c988bcbdc901355cd',
          scheduledFor: futureDate,
          reason: 'User request'
        }])
      }))

      const result = await privacyDataService.requestAccountDeletion(mockUserId)

      const scheduledDate = new Date(result.scheduledFor)
      const timeDifference = scheduledDate.getTime() - now.getTime() // Use mocked 'now'
      const daysDifference = Math.round(timeDifference / (1000 * 60 * 60 * 24))

      expect(daysDifference).toBe(7)
    })
  })

  describe('confirmAccountDeletion', () => {
    it('should reject invalid confirmation tokens', async () => {
      // For invalid tokens, the service throws an error, so we expect it to be caught
      await expect(privacyDataService.confirmAccountDeletion(mockUserId, 'invalid-token')).rejects.toThrow('Failed to confirm account deletion')
    })
  })

  describe('anonymizeUserData', () => {
    it('should anonymize user data instead of deleting', async () => {
      // Mock the update queries
      jest.spyOn(db, 'update').mockImplementation(() => ({
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue(undefined)
      }))

      const result = await privacyDataService.anonymizeUserData(mockUserId)

      expect(result).toBe(true)
      expect(db.update).toHaveBeenCalled()
    })

    it('should handle anonymization failures', async () => {
      // Mock database to throw an error
      jest.spyOn(db, 'update').mockImplementationOnce(() => ({
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockImplementationOnce(() => {
          throw new Error('Anonymization failed')
        })
      }))

      // For anonymization failures, the service throws an error, so we expect it to be caught
      await expect(privacyDataService.anonymizeUserData(mockUserId)).rejects.toThrow('Failed to anonymize user data')
    })
  })

  describe('getPrivacyCompliance', () => {
  })

  describe('Edge Cases and Error Handling', () => {
    it('should handle network timeouts gracefully', async () => {
      // Mock database to throw an error
      // We need to mock db.select to return a chain, and then mock the where method of that chain to throw an error
      const mockChain = {
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockImplementationOnce(() => {
          throw new Error('Timeout')
        })
      };
      jest.spyOn(db, 'select').mockImplementationOnce(() => mockChain);

      const result = await privacyDataService.getPrivacySettings(mockUserId)
      expect(result).toBeNull()
    })

    it('should validate user ID format', async () => {
      const invalidUserId = ''
      const result = await privacyDataService.getPrivacySettings(invalidUserId)
      expect(result).toBeNull()
    })

    it('should handle concurrent deletion requests', async () => {
      // Mock finding existing deletion request
      jest.spyOn(db, 'select').mockImplementationOnce(() => ({
        from: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([{
          id: 'existing-deletion',
          userId: mockUserId,
          status: 'PENDING'
        }])
      }))

      const result = await privacyDataService.requestAccountDeletion(mockUserId)

      // Should return existing request instead of creating new one
      expect(result).toHaveProperty('confirmationToken')
    })
  })
})