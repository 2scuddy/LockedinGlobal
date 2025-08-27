import { db } from '@/lib/db'
import { 
  users, 
  userProfiles, 
  goals, 
  groups, 
  groupMembers, 
  seasons 
} from '@/lib/db/schema'
import { eq, and, not, inArray, sql } from 'drizzle-orm'
import { 
  UserMatchingProfile, 
  MatchingPreferences, 
  GroupRecommendation,
  findOptimalGroups,
  calculateUserCompatibility
} from './algorithm'

/**
 * Get user's complete matching profile
 */
export async function getUserMatchingProfile(userId: string): Promise<UserMatchingProfile | null> {
  try {
    // Get user basic info and profile
    const userResult = await db
      .select({
        userId: users.id,
        email: users.email,
        displayName: userProfiles.displayName,
        locationCity: userProfiles.locationCity,
        locationCountry: userProfiles.locationCountry,
        timeZone: userProfiles.timeZone,
        languages: userProfiles.languages,
        matchingPreferences: userProfiles.matchingPreferences,
      })
      .from(users)
      .leftJoin(userProfiles, eq(users.id, userProfiles.userId))
      .where(eq(users.id, userId))
      .limit(1)

    if (!userResult.length) return null

    const user = userResult[0]

    // Get user's active goals
    const userGoals = await db
      .select({
        id: goals.id,
        title: goals.title,
        framework: goals.framework,
        category: goals.category,
        priority: goals.priority,
        targetDate: goals.targetDate,
      })
      .from(goals)
      .where(and(
        eq(goals.userId, userId),
        eq(goals.status, 'ACTIVE')
      ))

    // Get current group memberships
    const currentGroups = await db
      .select({ groupId: groupMembers.groupId })
      .from(groupMembers)
      .where(eq(groupMembers.userId, userId))

    // Parse matching preferences
    const preferences: MatchingPreferences = user.matchingPreferences 
      ? user.matchingPreferences
      : getDefaultMatchingPreferences()

    return {
      userId: user.userId,
      email: user.email,
      profile: {
        displayName: user.displayName || 'Anonymous User',
        location: (user.locationCity || '') + (user.locationCountry ? ', ' + user.locationCountry : ''),
        timeZone: user.timeZone || 'UTC',
        languages: user.languages || ['en'],
      },
      goals: userGoals.map(goal => ({
        id: goal.id,
        title: goal.title,
        framework: goal.framework,
        category: goal.category,
        priority: goal.priority,
        targetDate: goal.targetDate.toISOString(),
      })),
      preferences: {
        maxGroupSize: 10,
        preferredTimeZones: [],
        languagePreferences: [],
        experienceLevel: 'INTERMEDIATE',
        commitmentLevel: 'MEDIUM',
        communicationStyle: 'CASUAL',
        focusAreas: [],
      },
      currentGroupIds: currentGroups.map(g => g.groupId),
    }
  } catch (error) {
    console.error('Error getting user matching profile:', error)
    return null
  }
}

/**
 * Get potential matches for a user in a season
 */
export async function getPotentialMatches(
  userId: string, 
  seasonId: string
): Promise<UserMatchingProfile[]> {
  try {
    // Get current season's existing group members to filter out
    const existingGroupMates = await db
      .select({ userId: groupMembers.userId })
      .from(groupMembers)
      .innerJoin(groups, eq(groupMembers.groupId, groups.id))
      .where(and(
        eq(groups.seasonId, seasonId),
        inArray(groups.id, 
          db.select({ groupId: groupMembers.groupId })
            .from(groupMembers)
            .where(eq(groupMembers.userId, userId))
        )
      ))

    const excludeUserIds = [userId, ...existingGroupMates.map(g => g.userId)]

    // Get all users with profiles and active goals who aren't excluded
    const potentialUsers = await db
      .select({
        userId: users.id,
        email: users.email,
        displayName: userProfiles.displayName,
        locationCity: userProfiles.locationCity,
        locationCountry: userProfiles.locationCountry,
        timeZone: userProfiles.timeZone,
        languages: userProfiles.languages,
        matchingPreferences: userProfiles.matchingPreferences,
      })
      .from(users)
      .innerJoin(userProfiles, eq(users.id, userProfiles.userId))
      .where(and(
        not(inArray(users.id, excludeUserIds))
      ))

    // For each potential user, get their goals and build profile
    const profiles: UserMatchingProfile[] = []

    for (const user of potentialUsers) {
      const userGoals = await db
        .select({
          id: goals.id,
          title: goals.title,
          framework: goals.framework,
          category: goals.category,
          priority: goals.priority,
          targetDate: goals.targetDate,
        })
        .from(goals)
        .where(and(
          eq(goals.userId, user.userId),
          eq(goals.status, 'ACTIVE')
        ))

      // Only include users with active goals
      if (userGoals.length > 0) {
        const preferences: MatchingPreferences = user.matchingPreferences 
          ? user.matchingPreferences
          : getDefaultMatchingPreferences()

        profiles.push({
          userId: user.userId,
          email: user.email,
          profile: {
            displayName: user.displayName || 'Anonymous User',
            location: (user.locationCity || '') + (user.locationCountry ? ', ' + user.locationCountry : ''),
            timeZone: user.timeZone || 'UTC',
            languages: user.languages || ['en'],
          },
          goals: userGoals.map(goal => ({
            id: goal.id,
            title: goal.title,
            framework: goal.framework,
            category: goal.category,
            priority: goal.priority,
            targetDate: goal.targetDate.toISOString(),
          })),
          preferences: {
            maxGroupSize: 10,
            preferredTimeZones: [],
            languagePreferences: [],
            experienceLevel: 'INTERMEDIATE',
            commitmentLevel: 'MEDIUM',
            communicationStyle: 'CASUAL',
            focusAreas: [],
          },
          currentGroupIds: [], // Will be populated if needed
        })
      }
    }

    return profiles
  } catch (error) {
    console.error('Error getting potential matches:', error)
    return []
  }
}

/**
 * Find compatible existing groups for a user
 */
export async function findCompatibleExistingGroups(
  userProfile: UserMatchingProfile,
  seasonId: string
): Promise<GroupRecommendation[]> {
  try {
    // Get existing groups in the season that aren't full
    const existingGroups = await db
      .select({
        groupId: groups.id,
        groupName: groups.name,
        memberCount: sql<number>`cast(count(${groupMembers.userId}) as integer)`,
        maxSize: groups.maxSize,
      })
      .from(groups)
      .leftJoin(groupMembers, eq(groups.id, groupMembers.groupId))
      .where(and(
        eq(groups.seasonId, seasonId),
        eq(groups.status, 'ACTIVE')
      ))
      .groupBy(groups.id)
      .having(sql`count(${groupMembers.userId}) < ${groups.maxSize}`)

    const recommendations: GroupRecommendation[] = []

    for (const group of existingGroups) {
      // Get group members' profiles
      const memberProfiles = await getGroupMemberProfiles(group.groupId)
      
      if (memberProfiles.length === 0) continue

      // Calculate compatibility with each member
      const memberCompatibility = memberProfiles.map(member => ({
        ...member,
        matchScore: calculateUserCompatibility(userProfile, member).totalScore
      }))

      const averageCompatibility = memberCompatibility.reduce(
        (sum, member) => sum + member.matchScore, 0
      ) / memberCompatibility.length

      // Only recommend if average compatibility is reasonable
      if (averageCompatibility >= 0.4) {
        const strengths = analyzeGroupStrengths(memberProfiles, userProfile)
        const challenges = analyzeGroupChallenges(memberProfiles, userProfile)

        recommendations.push({
          groupId: group.groupId,
          groupName: group.groupName,
          members: memberCompatibility.map(member => ({
            userId: member.userId,
            displayName: member.profile.displayName,
            matchScore: member.matchScore
          })),
          averageCompatibility,
          strengths,
          potentialChallenges: challenges,
          suggestedSize: group.maxSize
        })
      }
    }

    return recommendations.sort((a, b) => b.averageCompatibility - a.averageCompatibility)
  } catch (error) {
    console.error('Error finding compatible existing groups:', error)
    return []
  }
}

/**
 * Create a new group with matched users
 */
export async function createMatchedGroup(
  creatorUserId: string,
  memberUserIds: string[],
  seasonId: string,
  groupName?: string
): Promise<string> {
  try {
    // Create the group
    const [newGroup] = await db
      .insert(groups)
      .values({
        seasonId,
        name: groupName || generateGroupName(),
        description: 'Matched group for accountability and support',
        category: 'PERSONAL_DEVELOPMENT', // Default category
        maxSize: memberUserIds.length + 1, // +1 for creator
        status: 'ACTIVE',
      })
      .returning()

    // Add all members including creator
    const allMemberIds = [creatorUserId, ...memberUserIds]
    const memberInserts = allMemberIds.map(userId => ({
      groupId: newGroup.id,
      userId,
      role: userId === creatorUserId ? 'LEADER' as const : 'MEMBER' as const,
      status: 'ACTIVE' as const,
    }))

    await db.insert(groupMembers).values(memberInserts)

    return newGroup.id
  } catch (error) {
    console.error('Error creating matched group:', error)
    throw new Error('Failed to create group')
  }
}

/**
 * Get comprehensive matching recommendations for a user
 */
export async function getMatchingRecommendations(
  userId: string,
  seasonId: string
): Promise<{
  existingGroups: GroupRecommendation[]
  newGroups: GroupRecommendation[]
  topMatches: Array<{ userId: string; displayName: string; compatibilityScore: number }>
}> {
  try {
    const userProfile = await getUserMatchingProfile(userId)
    if (!userProfile) {
      throw new Error('User profile not found')
    }

    // Get potential matches
    const potentialMatches = await getPotentialMatches(userId, seasonId)
    
    // Calculate compatibility scores
    const matchScores = potentialMatches
      .map(match => ({
        userId: match.userId,
        displayName: match.profile.displayName,
        compatibilityScore: calculateUserCompatibility(userProfile, match).totalScore
      }))
      .sort((a, b) => b.compatibilityScore - a.compatibilityScore)
      .slice(0, 10) // Top 10 matches

    // Find existing group recommendations
    const existingGroups = await findCompatibleExistingGroups(userProfile, seasonId)

    // Generate new group recommendations
    const newGroups = await findOptimalGroups(userId, seasonId, 3)

    return {
      existingGroups,
      newGroups,
      topMatches: matchScores
    }
  } catch (error) {
    console.error('Error getting matching recommendations:', error)
    return {
      existingGroups: [],
      newGroups: [],
      topMatches: []
    }
  }
}

/**
 * Helper function to get group member profiles
 */
async function getGroupMemberProfiles(groupId: string): Promise<UserMatchingProfile[]> {
  const memberIds = await db
    .select({ userId: groupMembers.userId })
    .from(groupMembers)
    .where(eq(groupMembers.groupId, groupId))

  const profiles: UserMatchingProfile[] = []
  
  for (const member of memberIds) {
    const profile = await getUserMatchingProfile(member.userId)
    if (profile) {
      profiles.push(profile)
    }
  }

  return profiles
}

/**
 * Analyze group strengths
 */
function analyzeGroupStrengths(
  members: UserMatchingProfile[],
  newMember: UserMatchingProfile
): string[] {
  const strengths: string[] = []
  
  // Goal diversity
  const allCategories = new Set([
    ...members.flatMap(m => m.goals.map(g => g.category)),
    ...newMember.goals.map(g => g.category)
  ])
  if (allCategories.size >= 2) {
    strengths.push('Diverse goal categories for varied perspectives')
  }

  // Framework alignment
  const frameworks = new Set([
    ...members.flatMap(m => m.goals.map(g => g.framework)),
    ...newMember.goals.map(g => g.framework)
  ])
  if (frameworks.size <= 2) {
    strengths.push('Aligned goal frameworks for consistent approach')
  }

  // Language compatibility
  const languages = new Set([
    ...members.flatMap(m => m.profile.languages),
    ...newMember.profile.languages
  ])
  if (languages.size <= 3) {
    strengths.push('Good language compatibility')
  }

  return strengths
}

/**
 * Analyze potential group challenges
 */
function analyzeGroupChallenges(
  members: UserMatchingProfile[],
  newMember: UserMatchingProfile
): string[] {
  const challenges: string[] = []
  
  // Timezone spread
  const timezones = new Set([
    ...members.map(m => m.profile.timeZone),
    newMember.profile.timeZone
  ])
  if (timezones.size >= 4) {
    challenges.push('Wide timezone spread may require asynchronous communication')
  }

  // Experience level gaps
  const experienceLevels = [
    ...members.map(m => m.preferences.experienceLevel),
    newMember.preferences.experienceLevel
  ]
  const uniqueLevels = new Set(experienceLevels)
  if (uniqueLevels.size >= 3) {
    challenges.push('Varied experience levels may need balanced support')
  }

  return challenges
}

/**
 * Generate a friendly group name
 */
function generateGroupName(): string {
  const adjectives = ['Ambitious', 'Determined', 'Focused', 'Motivated', 'Driven', 'Committed']
  const nouns = ['Achievers', 'Warriors', 'Champions', 'Builders', 'Creators', 'Innovators']
  
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)]
  const noun = nouns[Math.floor(Math.random() * nouns.length)]
  
  return `${adjective} ${noun}`
}

/**
 * Get default matching preferences
 */
function getDefaultMatchingPreferences(): MatchingPreferences {
  return {
    maxGroupSize: 5,
    preferredTimeZones: ['UTC'],
    languagePreferences: ['en'],
    experienceLevel: 'INTERMEDIATE',
    commitmentLevel: 'MEDIUM',
    communicationStyle: 'CASUAL',
    focusAreas: []
  }
}