import { db } from '@/lib/db'
import { users, userProfiles, goals, groups, groupMembers } from '@/lib/db/schema'
import { eq, and, not, inArray } from 'drizzle-orm'

export interface MatchingPreferences {
  maxGroupSize: number
  preferredTimeZones: string[]
  languagePreferences: string[]
  experienceLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT'
  commitmentLevel: 'LOW' | 'MEDIUM' | 'HIGH'
  communicationStyle: 'STRUCTURED' | 'CASUAL' | 'MINIMAL'
  focusAreas: string[]
}

export interface UserMatchingProfile {
  userId: string
  email: string
  profile: {
    displayName: string
    location: string
    timeZone: string
    languages: string[]
    bio?: string
  }
  goals: Array<{
    id: string
    title: string
    framework: string
    category: string
    priority: string
    targetDate: string
  }>
  preferences: MatchingPreferences
  currentGroupIds: string[]
}

export interface MatchScore {
  userId: string
  totalScore: number
  scores: {
    goalCompatibility: number
    locationCompatibility: number
    timeZoneCompatibility: number
    languageCompatibility: number
    experienceCompatibility: number
    commitmentCompatibility: number
    communicationCompatibility: number
  }
  reasoning: string[]
}

export interface GroupRecommendation {
  groupId?: string // existing group
  groupName: string
  members: Array<{
    userId: string
    displayName: string
    matchScore: number
  }>
  averageCompatibility: number
  strengths: string[]
  potentialChallenges: string[]
  suggestedSize: number
}

/**
 * Calculate compatibility score between two users
 */
export function calculateUserCompatibility(
  userA: UserMatchingProfile,
  userB: UserMatchingProfile
): MatchScore {
  const scores = {
    goalCompatibility: calculateGoalCompatibility(userA.goals, userB.goals),
    locationCompatibility: calculateLocationCompatibility(userA.profile, userB.profile),
    timeZoneCompatibility: calculateTimeZoneCompatibility(userA.profile, userB.profile),
    languageCompatibility: calculateLanguageCompatibility(userA.profile, userB.profile),
    experienceCompatibility: calculateExperienceCompatibility(userA.preferences, userB.preferences),
    commitmentCompatibility: calculateCommitmentCompatibility(userA.preferences, userB.preferences),
    communicationCompatibility: calculateCommunicationCompatibility(userA.preferences, userB.preferences),
  }

  // Weighted total score
  const weights = {
    goalCompatibility: 0.3,
    locationCompatibility: 0.15,
    timeZoneCompatibility: 0.15,
    languageCompatibility: 0.1,
    experienceCompatibility: 0.1,
    commitmentCompatibility: 0.1,
    communicationCompatibility: 0.1,
  }

  const totalScore = Object.entries(scores).reduce((total, [key, score]) => {
    return total + (score * weights[key as keyof typeof weights])
  }, 0)

  const reasoning = generateCompatibilityReasoning(scores, userA, userB)

  return {
    userId: userB.userId,
    totalScore: Math.round(totalScore * 100) / 100,
    scores,
    reasoning,
  }
}

/**
 * Find optimal groups for a user
 */
export async function findOptimalGroups(
  userId: string,
  seasonId: string,
  maxRecommendations: number = 5
): Promise<GroupRecommendation[]> {
  // Get user's matching profile
  const userProfile = await getUserMatchingProfile(userId)
  if (!userProfile) {
    throw new Error('User profile not found')
  }

  // Get potential matches (users not in groups with this user)
  const potentialMatches = await getPotentialMatches(userId, seasonId)

  // Calculate compatibility scores with all potential matches
  const matchScores = potentialMatches.map(match => 
    calculateUserCompatibility(userProfile, match)
  ).sort((a, b) => b.totalScore - a.totalScore)

  // Generate group recommendations
  const recommendations: GroupRecommendation[] = []

  // Strategy 1: Find existing groups with high compatibility
  const existingGroupRecommendations = await findCompatibleExistingGroups(
    userProfile,
    matchScores,
    seasonId
  )
  recommendations.push(...existingGroupRecommendations)

  // Strategy 2: Create optimal new groups
  const newGroupRecommendations = generateOptimalNewGroups(
    userProfile,
    matchScores.slice(0, 20), // Top 20 matches
    Math.min(3, maxRecommendations - recommendations.length)
  )
  recommendations.push(...newGroupRecommendations)

  return recommendations
    .sort((a, b) => b.averageCompatibility - a.averageCompatibility)
    .slice(0, maxRecommendations)
}

/**
 * Calculate goal compatibility between two users
 */
function calculateGoalCompatibility(
  goalsA: UserMatchingProfile['goals'],
  goalsB: UserMatchingProfile['goals']
): number {
  if (goalsA.length === 0 || goalsB.length === 0) return 0

  let totalScore = 0
  let comparisons = 0

  for (const goalA of goalsA) {
    for (const goalB of goalsB) {
      let score = 0

      // Same category bonus
      if (goalA.category === goalB.category) score += 0.4

      // Same framework bonus
      if (goalA.framework === goalB.framework) score += 0.3

      // Similar priority bonus
      const priorityScore = calculatePriorityCompatibility(goalA.priority, goalB.priority)
      score += priorityScore * 0.2

      // Similar timeline bonus
      const timelineScore = calculateTimelineCompatibility(goalA.targetDate, goalB.targetDate)
      score += timelineScore * 0.1

      totalScore += score
      comparisons++
    }
  }

  return comparisons > 0 ? totalScore / comparisons : 0
}

/**
 * Calculate location compatibility
 */
function calculateLocationCompatibility(
  profileA: UserMatchingProfile['profile'],
  profileB: UserMatchingProfile['profile']
): number {
  if (!profileA.location || !profileB.location) return 0.5

  // Simple string matching for now - could be enhanced with geocoding
  const locationA = profileA.location.toLowerCase()
  const locationB = profileB.location.toLowerCase()

  if (locationA === locationB) return 1.0
  if (locationA.includes(locationB) || locationB.includes(locationA)) return 0.8
  
  // Check for same country/state
  const partsA = locationA.split(',').map(p => p.trim())
  const partsB = locationB.split(',').map(p => p.trim())
  
  const commonParts = partsA.filter(part => partsB.includes(part))
  return commonParts.length > 0 ? 0.6 : 0.2
}

/**
 * Calculate timezone compatibility
 */
function calculateTimeZoneCompatibility(
  profileA: UserMatchingProfile['profile'],
  profileB: UserMatchingProfile['profile']
): number {
  if (!profileA.timeZone || !profileB.timeZone) return 0.5

  try {
    const dateA = new Date().toLocaleString('en-US', { timeZone: profileA.timeZone })
    const dateB = new Date().toLocaleString('en-US', { timeZone: profileB.timeZone })
    
    const hourA = new Date(dateA).getHours()
    const hourB = new Date(dateB).getHours()
    
    const hourDiff = Math.abs(hourA - hourB)
    
    // Same timezone
    if (hourDiff === 0) return 1.0
    // 1-3 hour difference
    if (hourDiff <= 3) return 0.8
    // 4-6 hour difference
    if (hourDiff <= 6) return 0.6
    // 7-9 hour difference
    if (hourDiff <= 9) return 0.4
    // 10+ hour difference
    return 0.2
  } catch {
    return 0.5
  }
}

/**
 * Calculate language compatibility
 */
function calculateLanguageCompatibility(
  profileA: UserMatchingProfile['profile'],
  profileB: UserMatchingProfile['profile']
): number {
  const languagesA = profileA.languages || []
  const languagesB = profileB.languages || []

  if (languagesA.length === 0 || languagesB.length === 0) return 0.5

  const commonLanguages = languagesA.filter(lang => languagesB.includes(lang))
  const totalLanguages = new Set([...languagesA, ...languagesB]).size

  return commonLanguages.length / Math.min(languagesA.length, languagesB.length)
}

/**
 * Calculate experience level compatibility
 */
function calculateExperienceCompatibility(
  preferencesA: MatchingPreferences,
  preferencesB: MatchingPreferences
): number {
  const experienceLevels = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']
  const indexA = experienceLevels.indexOf(preferencesA.experienceLevel)
  const indexB = experienceLevels.indexOf(preferencesB.experienceLevel)

  const difference = Math.abs(indexA - indexB)
  
  // Same level
  if (difference === 0) return 1.0
  // One level apart
  if (difference === 1) return 0.8
  // Two levels apart
  if (difference === 2) return 0.5
  // Three levels apart
  return 0.2
}

/**
 * Calculate commitment level compatibility
 */
function calculateCommitmentCompatibility(
  preferencesA: MatchingPreferences,
  preferencesB: MatchingPreferences
): number {
  const commitmentLevels = ['LOW', 'MEDIUM', 'HIGH']
  const indexA = commitmentLevels.indexOf(preferencesA.commitmentLevel)
  const indexB = commitmentLevels.indexOf(preferencesB.commitmentLevel)

  const difference = Math.abs(indexA - indexB)
  
  // Same level
  if (difference === 0) return 1.0
  // One level apart
  if (difference === 1) return 0.7
  // Two levels apart
  return 0.4
}

/**
 * Calculate communication style compatibility
 */
function calculateCommunicationCompatibility(
  preferencesA: MatchingPreferences,
  preferencesB: MatchingPreferences
): number {
  if (preferencesA.communicationStyle === preferencesB.communicationStyle) {
    return 1.0
  }

  // Structured + Casual = 0.7
  // Structured + Minimal = 0.4
  // Casual + Minimal = 0.6
  const compatibilityMatrix: Record<string, Record<string, number>> = {
    'STRUCTURED': { 'CASUAL': 0.7, 'MINIMAL': 0.4 },
    'CASUAL': { 'STRUCTURED': 0.7, 'MINIMAL': 0.6 },
    'MINIMAL': { 'STRUCTURED': 0.4, 'CASUAL': 0.6 },
  }

  return compatibilityMatrix[preferencesA.communicationStyle]?.[preferencesB.communicationStyle] || 0.5
}

/**
 * Helper function to calculate priority compatibility
 */
function calculatePriorityCompatibility(priorityA: string, priorityB: string): number {
  const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
  const indexA = priorities.indexOf(priorityA)
  const indexB = priorities.indexOf(priorityB)

  const difference = Math.abs(indexA - indexB)
  
  if (difference === 0) return 1.0
  if (difference === 1) return 0.7
  if (difference === 2) return 0.4
  return 0.2
}

/**
 * Helper function to calculate timeline compatibility
 */
function calculateTimelineCompatibility(dateA: string, dateB: string): number {
  const timeA = new Date(dateA).getTime()
  const timeB = new Date(dateB).getTime()
  
  const daysDiff = Math.abs(timeA - timeB) / (1000 * 60 * 60 * 24)
  
  // Same month
  if (daysDiff <= 30) return 1.0
  // Within 2 months
  if (daysDiff <= 60) return 0.8
  // Within 3 months
  if (daysDiff <= 90) return 0.6
  // Within 6 months
  if (daysDiff <= 180) return 0.4
  // More than 6 months
  return 0.2
}

/**
 * Generate compatibility reasoning
 */
function generateCompatibilityReasoning(
  scores: MatchScore['scores'],
  userA: UserMatchingProfile,
  userB: UserMatchingProfile
): string[] {
  const reasoning: string[] = []

  if (scores.goalCompatibility > 0.7) {
    reasoning.push('Strong goal alignment with similar categories and frameworks')
  } else if (scores.goalCompatibility > 0.4) {
    reasoning.push('Some goal overlap with potential for mutual support')
  }

  if (scores.timeZoneCompatibility > 0.8) {
    reasoning.push('Compatible time zones for real-time collaboration')
  } else if (scores.timeZoneCompatibility < 0.4) {
    reasoning.push('Different time zones may require asynchronous communication')
  }

  if (scores.experienceCompatibility > 0.8) {
    reasoning.push('Similar experience levels for balanced peer support')
  }

  if (scores.commitmentCompatibility > 0.8) {
    reasoning.push('Aligned commitment levels for consistent engagement')
  }

  if (scores.languageCompatibility > 0.8) {
    reasoning.push('Shared languages for clear communication')
  }

  return reasoning
}

/**
 * Get user's matching profile from database
 */
async function getUserMatchingProfile(userId: string): Promise<UserMatchingProfile | null> {
  // This would fetch from database - simplified for now
  // TODO: Implement actual database queries
  return null
}

/**
 * Get potential matches for a user
 */
async function getPotentialMatches(userId: string, seasonId: string): Promise<UserMatchingProfile[]> {
  // This would fetch potential matches from database - simplified for now
  // TODO: Implement actual database queries
  return []
}

/**
 * Find compatible existing groups
 */
async function findCompatibleExistingGroups(
  userProfile: UserMatchingProfile,
  matchScores: MatchScore[],
  seasonId: string
): Promise<GroupRecommendation[]> {
  // This would analyze existing groups - simplified for now
  // TODO: Implement actual group analysis
  return []
}

/**
 * Generate optimal new groups
 */
function generateOptimalNewGroups(
  userProfile: UserMatchingProfile,
  topMatches: MatchScore[],
  maxGroups: number
): GroupRecommendation[] {
  const recommendations: GroupRecommendation[] = []
  
  // Generate different group configurations
  const groupSizes = [3, 4, 5] // Optimal group sizes
  
  for (let i = 0; i < maxGroups && i < groupSizes.length; i++) {
    const size = groupSizes[i]
    const selectedMatches = topMatches.slice(0, size - 1) // -1 for the user themselves
    
    if (selectedMatches.length >= size - 1) {
      const averageCompatibility = selectedMatches.reduce((sum, match) => sum + match.totalScore, 0) / selectedMatches.length
      
      recommendations.push({
        groupName: `New Group (${size} members)`,
        members: [
          { userId: userProfile.userId, displayName: userProfile.profile.displayName, matchScore: 1.0 },
          ...selectedMatches.map(match => ({
            userId: match.userId,
            displayName: 'Member', // Would get from profile
            matchScore: match.totalScore
          }))
        ],
        averageCompatibility,
        strengths: ['Optimized compatibility', 'Fresh start', 'Balanced skill levels'],
        potentialChallenges: ['New group dynamics', 'Building trust'],
        suggestedSize: size
      })
    }
  }
  
  return recommendations
}