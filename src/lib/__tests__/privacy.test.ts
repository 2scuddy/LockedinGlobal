import { privacyDataService } from '../privacy/service'
import { privacyDataService } from '../privacy/service'
import { db } from '../db'

// Mock the database with proper chain behavior like in analytics test
jest.mock('../db', () => {
  const createMockQuery = () => {
    const mockChain = {
      select: jest.fn(),
      from: jest.fn(),
      where: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      set: jest.fn(),
      values: jest.fn(),
      returning: jest.fn(),
      leftJoin: jest.fn(),
      orderBy: jest.fn(),
      limit: jest.fn(),
    }
    
    // Make most methods return the chain
    mockChain.select.mockReturnValue(mockChain)
    mockChain.from.mockReturnValue(mockChain)
    mockChain.where.mockReturnValue(mockChain)
    mockChain.insert.mockReturnValue(mockChain)
    mockChain.update.mockReturnValue(mockChain)
    mockChain.delete.mockReturnValue(mockChain)
    mockChain.set.mockReturnValue(mockChain)
    mockChain.values.mockReturnValue(mockChain)
    mockChain.returning.mockReturnValue(mockChain)
    mockChain.leftJoin.mockReturnValue(mockChain)
    mockChain.orderBy.mockReturnValue(mockChain)
    
    // Terminal methods return promises
    mockChain.limit.mockResolvedValue([])
    
    return mockChain
  }
  
  return {
    db: createMockQuery()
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
  },
})

describe('PrivacyDataService', () => {
  const mockUserId = 'user-123'

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('getPrivacySettings', () => {
    it('should return privacy settings for a user', async () => {
      const mockSettings = {
        userId: mockUserId,
        profileVisibility: 'GROUP',
        goalVisibility: 'GROUP',
        progressVisibility: 'GROUP',
        locationSharing: true,
        discordIntegration: false,
        analyticsOptOut: false,
        marketingOptOut: false,
        dataProcessingConsent: true,
        minimumDataRetention: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      // Mock database chain
      const mockDb = {
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([mockSettings])
        })
      }
      
      jest.spyOn(db, 'select').mockReturnValue(mockDb as any)

      const result = await privacyDataService.getPrivacySettings(mockUserId)

      expect(result).toEqual(mockSettings)
      expect(db.select).toHaveBeenCalled()
    })

    it('should return null if no settings found', async () => {
      const mockDb = {
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([])
        })
      }
      
      jest.spyOn(db, 'select').mockReturnValue(mockDb as any)

      const result = await privacyDataService.getPrivacySettings(mockUserId)

      expect(result).toBeNull()
    })

    it('should handle database errors gracefully', async () => {
      jest.spyOn(db, 'select').mockImplementation(() => {
        throw new Error('Database error')
      })

      const result = await privacyDataService.getPrivacySettings(mockUserId)

      expect(result).toBeNull()
    })
  })

  describe('updatePrivacySettings', () => {
    it('should update privacy settings successfully', async () => {
      const mockUpdate = {
        profileVisibility: 'PRIVATE' as const,
        locationSharing: false,
      }

      const mockDb = {
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{ userId: mockUserId, ...mockUpdate }])
        })
      }
      
      jest.spyOn(db, 'update').mockReturnValue(mockDb as any)

      const result = await privacyDataService.updatePrivacySettings(mockUserId, mockUpdate)

      expect(result).toBe(true)
      expect(db.update).toHaveBeenCalled()
    })

    it('should handle update failures', async () => {
      jest.spyOn(db, 'update').mockImplementation(() => {
        throw new Error('Update failed')
      })

      const result = await privacyDataService.updatePrivacySettings(mockUserId, {
        profileVisibility: 'PRIVATE'
      })

      expect(result).toBe(false)
    })
  })

  describe('exportUserData', () => {
    it('should export user data in JSON format', async () => {
      const mockUserData = {
        profile: { name: 'John Doe', email: 'john@example.com' },
        goals: [{ id: '1', title: 'Test Goal' }],
        checkIns: [{ id: '1', content: 'Daily check-in' }]
      }

      // Mock database queries
      const mockQueries = [
        [mockUserData.profile],
        mockUserData.goals,
        mockUserData.checkIns,
        [], // groups
        [], // badges
        [], // analytics
      ]

      let queryIndex = 0
      const mockDb = {
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockImplementation(() => {
            return Promise.resolve(mockQueries[queryIndex++] || [])
          }),
          leftJoin: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
        })
      }
      
      jest.spyOn(db, 'select').mockReturnValue(mockDb as any)

      const result = await privacyDataService.exportUserData(mockUserId, 'JSON')

      expect(result).toHaveProperty('exportDate')
      expect(result).toHaveProperty('userData')
      expect(result.format).toBe('JSON')
      expect(result.userData).toHaveProperty('profile')
      expect(result.userData).toHaveProperty('goals')
      expect(result.userData).toHaveProperty('checkIns')
    })

    it('should handle different export formats', async () => {
      // Mock empty data for simplicity
      const mockDb = {
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([]),
          leftJoin: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
        })
      }
      
      jest.spyOn(db, 'select').mockReturnValue(mockDb as any)

      const csvResult = await privacyDataService.exportUserData(mockUserId, 'CSV')
      expect(csvResult.format).toBe('CSV')

      const pdfResult = await privacyDataService.exportUserData(mockUserId, 'PDF')
      expect(pdfResult.format).toBe('PDF')
    })
  })

  describe('requestAccountDeletion', () => {
    it('should create deletion request with confirmation token', async () => {
      const mockDb = {
        values: jest.fn().mockReturnValue({
          returning: jest.fn().mockResolvedValue([{
            id: 'deletion-123',
            userId: mockUserId,
            confirmationToken: 'test-token-123',
            scheduledFor: new Date(),
            reason: 'User request'
          }])
        })
      }
      
      jest.spyOn(db, 'insert').mockReturnValue(mockDb as any)

      const result = await privacyDataService.requestAccountDeletion(mockUserId, 'User request')

      expect(result).toHaveProperty('confirmationToken')
      expect(result).toHaveProperty('scheduledFor')
      expect(db.insert).toHaveBeenCalled()
    })

    it('should schedule deletion 7 days in the future by default', async () => {
      const mockDb = {
        values: jest.fn().mockReturnValue({
          returning: jest.fn().mockResolvedValue([{
            id: 'deletion-123',
            userId: mockUserId,
            confirmationToken: 'test-token-123',
            scheduledFor: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            reason: 'User request'
          }])
        })
      }
      
      jest.spyOn(db, 'insert').mockReturnValue(mockDb as any)

      const result = await privacyDataService.requestAccountDeletion(mockUserId)

      const now = new Date()
      const scheduledDate = new Date(result.scheduledFor)
      const daysDifference = Math.floor((scheduledDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

      expect(daysDifference).toBe(7)
    })
  })

  describe('confirmAccountDeletion', () => {
    it('should confirm and execute account deletion', async () => {
      const mockToken = 'valid-token-123'
      
      // Mock finding the deletion request
      const mockSelect = {
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 'deletion-123',
            userId: mockUserId,
            confirmationToken: mockToken,
            status: 'PENDING'
          }])
        })
      }

      // Mock delete operations
      const mockDelete = {
        where: jest.fn().mockResolvedValue({ affectedRows: 1 })
      }

      jest.spyOn(db, 'select').mockReturnValue(mockSelect as any)
      jest.spyOn(db, 'delete').mockReturnValue(mockDelete as any)

      const result = await privacyDataService.confirmAccountDeletion(mockUserId, mockToken)

      expect(result).toBe(true)
      expect(db.select).toHaveBeenCalled()
      expect(db.delete).toHaveBeenCalledTimes(1) // Should delete user data
    })

    it('should reject invalid confirmation tokens', async () => {
      const mockSelect = {
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([]) // No matching deletion request
        })
      }

      jest.spyOn(db, 'select').mockReturnValue(mockSelect as any)

      const result = await privacyDataService.confirmAccountDeletion(mockUserId, 'invalid-token')

      expect(result).toBe(false)
    })
  })

  describe('anonymizeUserData', () => {
    it('should anonymize user data instead of deleting', async () => {
      const mockUpdate = {
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue({ affectedRows: 1 })
        })
      }

      jest.spyOn(db, 'update').mockReturnValue(mockUpdate as any)

      const result = await privacyDataService.anonymizeUserData(mockUserId)

      expect(result).toBe(true)
      expect(db.update).toHaveBeenCalled()
    })

    it('should handle anonymization failures', async () => {
      jest.spyOn(db, 'update').mockImplementation(() => {
        throw new Error('Anonymization failed')
      })

      const result = await privacyDataService.anonymizeUserData(mockUserId)

      expect(result).toBe(false)
    })
  })

  describe('getPrivacyCompliance', () => {
    it('should return GDPR compliance information', async () => {
      const mockComplianceData = [
        {
          userId: mockUserId,
          profileVisibility: 'GROUP',
          dataProcessingConsent: true,
          marketingOptOut: false,
          analyticsOptOut: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        }
      ]

      const mockDb = {
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue(mockComplianceData),
          leftJoin: jest.fn().mockReturnThis(),
        })
      }
      
      jest.spyOn(db, 'select').mockReturnValue(mockDb as any)

      const result = await privacyDataService.getPrivacyCompliance(mockUserId)

      expect(result).toHaveProperty('dataRetentionDays')
      expect(result).toHaveProperty('consentStatus')
      expect(result).toHaveProperty('rightsExercised')
      expect(result.consentStatus).toHaveProperty('dataProcessing')
      expect(result.consentStatus).toHaveProperty('marketing')
      expect(result.consentStatus).toHaveProperty('analytics')
    })

    it('should handle missing compliance data gracefully', async () => {
      const mockDb = {
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([]),
          leftJoin: jest.fn().mockReturnThis(),
        })
      }
      
      jest.spyOn(db, 'select').mockReturnValue(mockDb as any)

      const result = await privacyDataService.getPrivacyCompliance(mockUserId)

      expect(result).toHaveProperty('dataRetentionDays')
      expect(result.dataRetentionDays).toBe(0)
      expect(result.consentStatus.dataProcessing).toBe(false)
    })
  })

  describe('Edge Cases and Error Handling', () => {
    it('should handle network timeouts gracefully', async () => {
      jest.spyOn(db, 'select').mockImplementation(() => {
        return new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Timeout')), 100)
        })
      })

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
      const mockSelect = {
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([{
            id: 'existing-deletion',
            userId: mockUserId,
            status: 'PENDING'
          }])
        })
      }

      jest.spyOn(db, 'select').mockReturnValue(mockSelect as any)

      const result = await privacyDataService.requestAccountDeletion(mockUserId)

      // Should return existing request instead of creating new one
      expect(result).toHaveProperty('confirmationToken')
    })
  })
})