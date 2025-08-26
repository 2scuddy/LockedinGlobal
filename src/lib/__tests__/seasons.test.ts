import { seasonManagementService } from '../seasons/service'
import { db } from '../db'

// Mock database
jest.mock('../db', () => ({
  db: {
    select: jest.fn(),
    from: jest.fn(),
    where: jest.fn(),
    insert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    limit: jest.fn(),
    orderBy: jest.fn(),
  },
}))

describe('SeasonManagementService', () => {
  const mockSeasonId = 'season-123'
  const mockUserId = 'user-123'

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('createSeason', () => {
    it('should create a new season with valid duration', async () => {
      const startDate = new Date('2024-03-01')
      const endDate = new Date('2024-05-30') // 90 days
      
      const mockSeason = {
        id: mockSeasonId,
        name: 'Spring 2024',
        description: 'Spring season',
        startDate,
        endDate,
        status: 'UPCOMING',
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      // Mock no overlapping seasons
      const mockDb = {
        where: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue([])
        })
      }
      
      jest.spyOn(db, 'select').mockReturnValue({
        from: jest.fn().mockReturnValue(mockDb)
      } as any)

      // Mock insert
      jest.spyOn(db, 'insert').mockReturnValue({
        values: jest.fn().mockReturnValue({
          returning: jest.fn().mockResolvedValue([mockSeason])
        })
      } as any)

      const result = await seasonManagementService.createSeason({
        name: 'Spring 2024',
        description: 'Spring season',
        startDate,
        endDate,
      })

      expect(result).toEqual(mockSeason)
      expect(db.insert).toHaveBeenCalled()
    })

    it('should reject seasons with invalid duration', async () => {
      const startDate = new Date('2024-03-01')
      const endDate = new Date('2024-03-15') // Only 14 days
      
      await expect(seasonManagementService.createSeason({
        name: 'Invalid Season',
        startDate,
        endDate,
      })).rejects.toThrow('Season duration should be between 75-105 days')
    })

    it('should prevent overlapping active seasons', async () => {
      const startDate = new Date('2024-03-01')
      const endDate = new Date('2024-05-30')
      
      // Mock existing overlapping season
      const mockDb = {
        where: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue([{ id: 'existing-season' }])
        })
      }
      
      jest.spyOn(db, 'select').mockReturnValue({
        from: jest.fn().mockReturnValue(mockDb)
      } as any)

      await expect(seasonManagementService.createSeason({
        name: 'Overlapping Season',
        startDate,
        endDate,
      })).rejects.toThrow('Cannot create overlapping active seasons')
    })
  })

  describe('getCurrentSeason', () => {
    it('should return current active season', async () => {
      const mockSeason = {
        id: mockSeasonId,
        name: 'Current Season',
        status: 'ACTIVE',
        startDate: new Date(),
        endDate: new Date(),
      }

      const mockDb = {
        where: jest.fn().mockReturnValue({
          orderBy: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([mockSeason])
          })
        })
      }
      
      jest.spyOn(db, 'select').mockReturnValue({
        from: jest.fn().mockReturnValue(mockDb)
      } as any)

      const result = await seasonManagementService.getCurrentSeason()

      expect(result).toEqual(mockSeason)
    })

    it('should return null if no active season', async () => {
      const mockDb = {
        where: jest.fn().mockReturnValue({
          orderBy: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([])
          })
        })
      }
      
      jest.spyOn(db, 'select').mockReturnValue({
        from: jest.fn().mockReturnValue(mockDb)
      } as any)

      const result = await seasonManagementService.getCurrentSeason()

      expect(result).toBeNull()
    })
  })

  describe('getSeasonStats', () => {
    it('should calculate season statistics correctly', async () => {
      const mockGroups = [{ id: 'group-1' }, { id: 'group-2' }]
      const mockParticipants = [{ count: 20 }]
      const mockGoalStats = [{ total: 50, completed: 30 }]
      const mockCheckInStats = [{ count: 100 }]
      const mockTopPerformers = [
        {
          userId: 'user-1',
          points: 1000,
          streak: 15,
          goalsCompleted: 5,
          name: 'John Doe',
          avatar: null,
        }
      ]

      // Mock database queries in sequence
      let queryCount = 0
      jest.spyOn(db, 'select').mockImplementation(() => {
        queryCount++
        switch (queryCount) {
          case 1: // Groups query
            return {
              from: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue(mockGroups)
              })
            } as any
          case 2: // Participants query
            return {
              from: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue(mockParticipants)
              })
            } as any
          case 3: // User IDs query
            return {
              from: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue([{ userId: 'user-1' }, { userId: 'user-2' }])
              })
            } as any
          case 4: // Goal stats query
            return {
              from: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue(mockGoalStats)
              })
            } as any
          case 5: // Check-in stats query
            return {
              from: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue(mockCheckInStats)
              })
            } as any
          case 6: // Top performers query
            return {
              from: jest.fn().mockReturnValue({
                leftJoin: jest.fn().mockReturnValue({
                  leftJoin: jest.fn().mockReturnValue({
                    where: jest.fn().mockReturnValue({
                      orderBy: jest.fn().mockReturnValue({
                        limit: jest.fn().mockResolvedValue(mockTopPerformers)
                      })
                    })
                  })
                })
              })
            } as any
          default:
            return {
              from: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue([])
              })
            } as any
        }
      })

      const result = await seasonManagementService.getSeasonStats(mockSeasonId)

      expect(result).toEqual({
        totalParticipants: 20,
        totalGroups: 2,
        activeGoals: 50,
        completedGoals: 30,
        totalCheckIns: 100,
        averageEngagement: 5, // 100 check-ins / 20 participants
        retentionRate: 0.85,
        topPerformers: [
          {
            userId: 'user-1',
            name: 'John Doe',
            avatar: undefined,
            points: 1000,
            streak: 15,
            goalsCompleted: 5,
          }
        ]
      })
    })

    it('should handle empty season data', async () => {
      // Mock empty responses for all queries
      jest.spyOn(db, 'select').mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue([]),
          leftJoin: jest.fn().mockReturnValue({
            leftJoin: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnValue({
                orderBy: jest.fn().mockReturnValue({
                  limit: jest.fn().mockResolvedValue([])
                })
              })
            })
          })
        })
      } as any)

      const result = await seasonManagementService.getSeasonStats(mockSeasonId)

      expect(result.totalParticipants).toBe(0)
      expect(result.totalGroups).toBe(0)
      expect(result.topPerformers).toEqual([])
    })
  })

  describe('registerSeasonCommitment', () => {
    it('should register commitment for upcoming season', async () => {
      const mockSeason = {
        id: mockSeasonId,
        name: 'Upcoming Season',
        status: 'UPCOMING',
      }

      const commitment = {
        goals: ['fitness', 'learning'],
        commitmentsText: 'I will exercise daily',
        expectedOutcomes: 'Lose 10kg',
        timeCommitment: 10,
        accountabilityPreferences: {
          checkInFrequency: 'DAILY' as const,
          groupSize: 'MEDIUM' as const,
          mentorshipRole: 'PEER' as const,
        },
      }

      // Mock season lookup
      jest.spyOn(db, 'select').mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([mockSeason])
          })
        })
      } as any)

      // Mock profile update
      jest.spyOn(db, 'update').mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue({ affectedRows: 1 })
        })
      } as any)

      // Mock notification insert
      jest.spyOn(db, 'insert').mockReturnValue({
        values: jest.fn().mockResolvedValue({ affectedRows: 1 })
      } as any)

      const result = await seasonManagementService.registerSeasonCommitment(
        mockUserId,
        mockSeasonId,
        commitment
      )

      expect(result).toBe(true)
      expect(db.update).toHaveBeenCalled()
      expect(db.insert).toHaveBeenCalled()
    })

    it('should reject commitment for non-upcoming season', async () => {
      // Mock no season found
      jest.spyOn(db, 'select').mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([])
          })
        })
      } as any)

      const commitment = {
        goals: ['fitness'],
        commitmentsText: 'Test',
        expectedOutcomes: 'Test',
        timeCommitment: 5,
        accountabilityPreferences: {
          checkInFrequency: 'WEEKLY' as const,
          groupSize: 'SMALL' as const,
          mentorshipRole: 'PEER' as const,
        },
      }

      await expect(seasonManagementService.registerSeasonCommitment(
        mockUserId,
        mockSeasonId,
        commitment
      )).rejects.toThrow('Season not found or not open for registration')
    })
  })

  describe('startSeason', () => {
    it('should start season and reshuffle groups', async () => {
      const mockSeason = {
        id: mockSeasonId,
        name: 'Test Season',
        status: 'UPCOMING',
      }

      // Mock season lookup
      jest.spyOn(db, 'select').mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([mockSeason])
          })
        })
      } as any)

      // Mock season update
      jest.spyOn(db, 'update').mockReturnValue({
        set: jest.fn().mockReturnValue({
          where: jest.fn().mockResolvedValue({ affectedRows: 1 })
        })
      } as any)

      // Mock the reshuffleGroups method
      const reshuffleGroupsSpy = jest.spyOn(seasonManagementService as any, 'reshuffleGroups')
        .mockResolvedValue(undefined)

      const result = await seasonManagementService.startSeason(mockSeasonId)

      expect(result).toBe(true)
      expect(db.update).toHaveBeenCalled()
      expect(reshuffleGroupsSpy).toHaveBeenCalled()
    })

    it('should reject starting already active season', async () => {
      // Mock no season found
      jest.spyOn(db, 'select').mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([])
          })
        })
      } as any)

      await expect(seasonManagementService.startSeason(mockSeasonId))
        .rejects.toThrow('Season not found or already started')
    })
  })

  describe('getUserSeasonProgress', () => {
    it('should return user progress for a season', async () => {
      const mockUserGroup = [{
        groupId: 'group-1',
        groupSize: 8,
      }]

      const mockSeason = [{
        id: mockSeasonId,
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-04-01'),
      }]

      const mockUserStats = [{
        checkInsTotal: 25,
        currentStreak: 7,
        bestStreak: 15,
      }]

      const mockUserGoals = [
        { id: 'goal-1', status: 'COMPLETED' },
        { id: 'goal-2', status: 'ACTIVE' },
        { id: 'goal-3', status: 'COMPLETED' },
      ]

      let queryCount = 0
      jest.spyOn(db, 'select').mockImplementation(() => {
        queryCount++
        switch (queryCount) {
          case 1: // User group query
            return {
              from: jest.fn().mockReturnValue({
                leftJoin: jest.fn().mockReturnValue({
                  where: jest.fn().mockReturnValue({
                    limit: jest.fn().mockResolvedValue(mockUserGroup)
                  })
                })
              })
            } as any
          case 2: // Season query
            return {
              from: jest.fn().mockReturnValue({
                where: jest.fn().mockReturnValue({
                  limit: jest.fn().mockResolvedValue(mockSeason)
                })
              })
            } as any
          case 3: // User stats query
            return {
              from: jest.fn().mockReturnValue({
                where: jest.fn().mockReturnValue({
                  limit: jest.fn().mockResolvedValue(mockUserStats)
                })
              })
            } as any
          case 4: // User goals query
            return {
              from: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue(mockUserGoals)
              })
            } as any
          default:
            return {
              from: jest.fn().mockReturnValue({
                where: jest.fn().mockResolvedValue([])
              })
            } as any
        }
      })

      const result = await seasonManagementService.getUserSeasonProgress(mockUserId, mockSeasonId)

      expect(result).toEqual({
        goalsSet: 3,
        goalsCompleted: 2,
        checkInsTotal: 25,
        streakCurrent: 7,
        streakBest: 15,
        groupRank: 1,
        groupSize: 8,
        seasonRank: 1,
        totalParticipants: 100,
      })
    })

    it('should handle missing season', async () => {
      // Mock empty season
      jest.spyOn(db, 'select').mockReturnValue({
        from: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([]),
          }),
          leftJoin: jest.fn().mockReturnValue({
            where: jest.fn().mockReturnValue({
              limit: jest.fn().mockResolvedValue([])
            })
          })
        })
      } as any)

      await expect(seasonManagementService.getUserSeasonProgress(mockUserId, mockSeasonId))
        .rejects.toThrow('Season not found')
    })
  })

  describe('Group Reshuffling', () => {
    it('should group users by performance strategy', async () => {
      const mockUsers = [
        { userId: 'user-1', points: 1000, name: 'High Performer' },
        { userId: 'user-2', points: 500, name: 'Medium Performer' },
        { userId: 'user-3', points: 100, name: 'New User' },
        { userId: 'user-4', points: 800, name: 'Good Performer' },
      ]

      const strategy = {
        strategy: 'PERFORMANCE' as const,
        preserveHighPerformers: true,
        mixExperienceLevels: true,
        respectPreferences: true,
        groupSizeTarget: 2,
        maxGroupSize: 3,
      }

      // Access private method for testing
      const groupUsersByStrategy = (seasonManagementService as any).groupUsersByStrategy
      const result = await groupUsersByStrategy(mockUsers, strategy)

      expect(result).toHaveLength(2) // Should create 2 groups
      expect(result[0]).toHaveLength(2) // First group has 2 users
      expect(result[1]).toHaveLength(2) // Second group has 2 users
      
      // High performer should be in first group (sorted by performance)
      expect(result[0][0].points).toBe(1000)
    })

    it('should handle random grouping strategy', async () => {
      const mockUsers = [
        { userId: 'user-1', points: 1000 },
        { userId: 'user-2', points: 500 },
        { userId: 'user-3', points: 100 },
        { userId: 'user-4', points: 800 },
      ]

      const strategy = {
        strategy: 'RANDOM' as const,
        preserveHighPerformers: false,
        mixExperienceLevels: false,
        respectPreferences: false,
        groupSizeTarget: 2,
        maxGroupSize: 3,
      }

      const groupUsersByStrategy = (seasonManagementService as any).groupUsersByStrategy
      const result = await groupUsersByStrategy(mockUsers, strategy)

      expect(result).toHaveLength(2)
      expect(result[0].length + result[1].length).toBe(4) // All users should be grouped
    })
  })

  describe('Utility Functions', () => {
    it('should shuffle array correctly', async () => {
      const originalArray = [1, 2, 3, 4, 5]
      const shuffleArray = (seasonManagementService as any).shuffleArray
      
      const shuffledArray = shuffleArray(originalArray)
      
      expect(shuffledArray).toHaveLength(originalArray.length)
      expect(shuffledArray.sort()).toEqual(originalArray.sort()) // Same elements, different order
    })
  })

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      jest.spyOn(db, 'select').mockImplementation(() => {
        throw new Error('Database connection failed')
      })

      const result = await seasonManagementService.getCurrentSeason()
      expect(result).toBeNull()
    })

    it('should handle season creation errors', async () => {
      jest.spyOn(db, 'select').mockImplementation(() => {
        throw new Error('Database error')
      })

      await expect(seasonManagementService.createSeason({
        name: 'Test Season',
        startDate: new Date(),
        endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      })).rejects.toThrow('Failed to create new season')
    })
  })
})