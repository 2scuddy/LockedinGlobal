import { db } from '@/lib/db'
import { 
  challenges, 
  challengeParticipants, 
  checkIns, 
  reactions, 
  comments, 
  groupMembers,
  users,
  userProfiles,
  goals
} from '@/lib/db/schema'
import { eq, and, desc, sql, inArray, gte, lte } from 'drizzle-orm'

export interface GroupChallenge {
  id: string
  groupId: string
  title: string
  description: string
  type: 'STREAK' | 'GOAL_COMPLETION' | 'CHECK_IN_COUNT' | 'CUSTOM'
  targetValue: number
  startDate: Date
  endDate: Date
  prize?: string
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED'
  createdBy: string
  creatorName: string
  participants: ChallengeParticipant[]
  winner?: string
  winnerName?: string
}

export interface ChallengeParticipant {
  userId: string
  userName: string
  joinedAt: Date
  currentProgress: number
  isCompleted: boolean
  rank?: number
}

export interface AccountabilityPost {
  id: string
  userId: string
  userName: string
  avatar?: string
  groupId: string
  goalId?: string
  goalTitle?: string
  content: string
  mood?: string
  progressNotes?: string
  imageUrl?: string
  createdAt: Date
  reactions: PostReaction[]
  comments: PostComment[]
  reactionCounts: { [key: string]: number }
  userReaction?: string
}

export interface PostReaction {
  id: string
  userId: string
  userName: string
  type: 'LIKE' | 'LOVE' | 'CELEBRATE' | 'SUPPORT' | 'MOTIVATE'
  createdAt: Date
}

export interface PostComment {
  id: string
  userId: string
  userName: string
  avatar?: string
  content: string
  createdAt: Date
  parentId?: string
  replies?: PostComment[]
}

export interface PeerFeedback {
  id: string
  fromUserId: string
  fromUserName: string
  toUserId: string
  toUserName: string
  content: string
  type: 'ENCOURAGEMENT' | 'ADVICE' | 'QUESTION' | 'CELEBRATION'
  goalId?: string
  checkInId?: string
  isPrivate: boolean
  createdAt: Date
}

export interface CommunityVote {
  id: string
  title: string
  description: string
  type: 'FEATURE_REQUEST' | 'IMPROVEMENT' | 'POLICY' | 'EVENT'
  options: VoteOption[]
  groupId?: string // null for global votes
  createdBy: string
  createdAt: Date
  endDate: Date
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED'
  totalVotes: number
}

export interface VoteOption {
  id: string
  text: string
  votes: number
  percentage: number
}

/**
 * Create a new group challenge
 */
export async function createGroupChallenge(
  groupId: string,
  createdBy: string,
  challengeData: {
    title: string
    description: string
    type: 'STREAK' | 'GOAL_COMPLETION' | 'CHECK_IN_COUNT' | 'CUSTOM'
    targetValue: number
    startDate: Date
    endDate: Date
    prize?: string
  }
): Promise<string> {
  try {
    const [challenge] = await db
      .insert(challenges)
      .values({
        groupId,
        title: challengeData.title,
        description: challengeData.description,
        type: challengeData.type,
        targetValue: challengeData.targetValue,
        startDate: challengeData.startDate,
        endDate: challengeData.endDate,
        prize: challengeData.prize,
        status: 'ACTIVE',
        createdBy,
      })
      .returning()

    return challenge.id
  } catch (error) {
    console.error('Error creating group challenge:', error)
    throw new Error('Failed to create challenge')
  }
}

/**
 * Join a challenge
 */
export async function joinChallenge(challengeId: string, userId: string): Promise<boolean> {
  try {
    // Check if user is already participating
    const existing = await db
      .select()
      .from(challengeParticipants)
      .where(and(
        eq(challengeParticipants.challengeId, challengeId),
        eq(challengeParticipants.userId, userId)
      ))
      .limit(1)

    if (existing.length > 0) {
      return false // Already participating
    }

    await db
      .insert(challengeParticipants)
      .values({
        challengeId,
        userId,
        joinedAt: new Date(),
        currentProgress: 0,
        isCompleted: false,
      })

    return true
  } catch (error) {
    console.error('Error joining challenge:', error)
    return false
  }
}

/**
 * Get group challenges
 */
export async function getGroupChallenges(
  groupId: string,
  status?: 'ACTIVE' | 'COMPLETED' | 'CANCELLED'
): Promise<GroupChallenge[]> {
  try {
    const whereConditions = [eq(challenges.groupId, groupId)]
    if (status) {
      whereConditions.push(eq(challenges.status, status))
    }

    const challengeResults = await db
      .select({
        id: challenges.id,
        groupId: challenges.groupId,
        title: challenges.title,
        description: challenges.description,
        type: challenges.type,
        targetValue: challenges.targetValue,
        startDate: challenges.startDate,
        endDate: challenges.endDate,
        prize: challenges.prize,
        status: challenges.status,
        createdBy: challenges.createdBy,
        creatorName: sql<string>`creator.display_name`,
        winner: challenges.winner,
        winnerName: sql<string>`winner.display_name`,
      })
      .from(challenges)
      .leftJoin(sql`user_profiles creator`, eq(challenges.createdBy, sql`creator.user_id`))
      .leftJoin(sql`user_profiles winner`, eq(challenges.winner, sql`winner.user_id`))
      .where(and(...whereConditions))
      .orderBy(desc(challenges.createdAt))

    // Get participants for each challenge
    const challengesWithParticipants: GroupChallenge[] = []
    
    for (const challenge of challengeResults) {
      const participants = await db
        .select({
          userId: challengeParticipants.userId,
          userName: sql<string>`user_profiles.display_name`,
          joinedAt: challengeParticipants.joinedAt,
          currentProgress: challengeParticipants.currentProgress,
          isCompleted: challengeParticipants.isCompleted,
        })
        .from(challengeParticipants)
        .leftJoin(sql`user_profiles`, eq(challengeParticipants.userId, sql`user_profiles.user_id`))
        .where(eq(challengeParticipants.challengeId, challenge.id))
        .orderBy(desc(challengeParticipants.currentProgress))

      challengesWithParticipants.push({
        ...challenge,
        participants: participants.map((p, index) => ({
          ...p,
          rank: index + 1
        }))
      })
    }

    return challengesWithParticipants
  } catch (error) {
    console.error('Error getting group challenges:', error)
    return []
  }
}

/**
 * Get accountability wall posts for a group
 */
export async function getAccountabilityPosts(
  groupId: string,
  limit: number = 20,
  offset: number = 0
): Promise<AccountabilityPost[]> {
  try {
    const posts = await db
      .select({
        id: checkIns.id,
        userId: checkIns.userId,
        userName: sql<string>`user_profiles.display_name`,
        groupId: checkIns.groupId,
        goalId: checkIns.goalId,
        goalTitle: sql<string>`goals.title`,
        content: checkIns.content,
        mood: checkIns.mood,
        progressNotes: checkIns.progressNotes,
        createdAt: checkIns.createdAt,
      })
      .from(checkIns)
      .leftJoin(sql`user_profiles`, eq(checkIns.userId, sql`user_profiles.user_id`))
      .leftJoin(goals, eq(checkIns.goalId, goals.id))
      .where(eq(checkIns.groupId, groupId))
      .orderBy(desc(checkIns.createdAt))
      .limit(limit)
      .offset(offset)

    // Get reactions and comments for each post
    const postsWithInteractions: AccountabilityPost[] = []

    for (const post of posts) {
      const [postReactions, postComments] = await Promise.all([
        getPostReactions(post.id),
        getPostComments(post.id)
      ])

      const reactionCounts = postReactions.reduce((acc, reaction) => {
        acc[reaction.type] = (acc[reaction.type] || 0) + 1
        return acc
      }, {} as { [key: string]: number })

      postsWithInteractions.push({
        ...post,
        reactions: postReactions,
        comments: postComments,
        reactionCounts
      })
    }

    return postsWithInteractions
  } catch (error) {
    console.error('Error getting accountability posts:', error)
    return []
  }
}

/**
 * Add reaction to a post
 */
export async function addPostReaction(
  checkInId: string,
  userId: string,
  reactionType: 'LIKE' | 'LOVE' | 'CELEBRATE' | 'SUPPORT' | 'MOTIVATE'
): Promise<boolean> {
  try {
    // Remove existing reaction from this user
    await db
      .delete(reactions)
      .where(and(
        eq(reactions.checkInId, checkInId),
        eq(reactions.userId, userId)
      ))

    // Add new reaction
    await db
      .insert(reactions)
      .values({
        checkInId,
        userId,
        type: reactionType,
        createdAt: new Date(),
      })

    return true
  } catch (error) {
    console.error('Error adding post reaction:', error)
    return false
  }
}

/**
 * Add comment to a post
 */
export async function addPostComment(
  checkInId: string,
  userId: string,
  content: string,
  parentId?: string
): Promise<string | null> {
  try {
    const [comment] = await db
      .insert(comments)
      .values({
        checkInId,
        userId,
        content,
        parentId,
        createdAt: new Date(),
      })
      .returning()

    return comment.id
  } catch (error) {
    console.error('Error adding comment:', error)
    return null
  }
}

/**
 * Get post reactions
 */
async function getPostReactions(checkInId: string): Promise<PostReaction[]> {
  try {
    return await db
      .select({
        id: reactions.id,
        userId: reactions.userId,
        userName: sql<string>`user_profiles.display_name`,
        type: reactions.type,
        createdAt: reactions.createdAt,
      })
      .from(reactions)
      .leftJoin(sql`user_profiles`, eq(reactions.userId, sql`user_profiles.user_id`))
      .where(eq(reactions.checkInId, checkInId))
      .orderBy(desc(reactions.createdAt))
  } catch (error) {
    console.error('Error getting post reactions:', error)
    return []
  }
}

/**
 * Get post comments with replies
 */
async function getPostComments(checkInId: string): Promise<PostComment[]> {
  try {
    const allComments = await db
      .select({
        id: comments.id,
        userId: comments.userId,
        userName: sql<string>`user_profiles.display_name`,
        content: comments.content,
        createdAt: comments.createdAt,
        parentId: comments.parentId,
      })
      .from(comments)
      .leftJoin(sql`user_profiles`, eq(comments.userId, sql`user_profiles.user_id`))
      .where(eq(comments.checkInId, checkInId))
      .orderBy(comments.createdAt)

    // Organize comments with replies
    const topLevelComments: PostComment[] = []
    const commentMap = new Map<string, PostComment>()

    // First pass: create all comments
    allComments.forEach(comment => {
      const commentWithReplies: PostComment = {
        ...comment,
        replies: []
      }
      commentMap.set(comment.id, commentWithReplies)

      if (!comment.parentId) {
        topLevelComments.push(commentWithReplies)
      }
    })

    // Second pass: organize replies
    allComments.forEach(comment => {
      if (comment.parentId) {
        const parent = commentMap.get(comment.parentId)
        const child = commentMap.get(comment.id)
        if (parent && child) {
          parent.replies!.push(child)
        }
      }
    })

    return topLevelComments
  } catch (error) {
    console.error('Error getting post comments:', error)
    return []
  }
}

/**
 * Send peer feedback
 */
export async function sendPeerFeedback(
  fromUserId: string,
  toUserId: string,
  content: string,
  type: 'ENCOURAGEMENT' | 'ADVICE' | 'QUESTION' | 'CELEBRATION',
  goalId?: string,
  checkInId?: string,
  isPrivate: boolean = false
): Promise<string | null> {
  try {
    // In a real implementation, this would insert into a peer_feedback table
    // For now, we'll use the comments system
    
    if (checkInId) {
      return await addPostComment(checkInId, fromUserId, content)
    }

    // For direct peer feedback, we'd need a separate table
    // TODO: Implement peer_feedback table and logic
    return null
  } catch (error) {
    console.error('Error sending peer feedback:', error)
    return null
  }
}

/**
 * Update challenge progress
 */
export async function updateChallengeProgress(
  challengeId: string,
  userId: string,
  progress: number
): Promise<boolean> {
  try {
    await db
      .update(challengeParticipants)
      .set({
        currentProgress: progress,
        isCompleted: sql`${progress} >= (SELECT target_value FROM challenges WHERE id = ${challengeId})`,
        updatedAt: new Date(),
      })
      .where(and(
        eq(challengeParticipants.challengeId, challengeId),
        eq(challengeParticipants.userId, userId)
      ))

    return true
  } catch (error) {
    console.error('Error updating challenge progress:', error)
    return false
  }
}

/**
 * Complete challenge and determine winner
 */
export async function completeChallenge(challengeId: string): Promise<string | null> {
  try {
    // Get the participant with highest progress
    const winner = await db
      .select({
        userId: challengeParticipants.userId,
        progress: challengeParticipants.currentProgress,
      })
      .from(challengeParticipants)
      .where(eq(challengeParticipants.challengeId, challengeId))
      .orderBy(desc(challengeParticipants.currentProgress))
      .limit(1)

    if (winner.length === 0) return null

    // Update challenge status and winner
    await db
      .update(challenges)
      .set({
        status: 'COMPLETED',
        winner: winner[0].userId,
        updatedAt: new Date(),
      })
      .where(eq(challenges.id, challengeId))

    return winner[0].userId
  } catch (error) {
    console.error('Error completing challenge:', error)
    return null
  }
}

/**
 * Get user's challenge statistics
 */
export async function getUserChallengeStats(userId: string): Promise<{
  participated: number
  won: number
  currentlyActive: number
  totalProgress: number
}> {
  try {
    const [participated, won, active] = await Promise.all([
      db
        .select({ count: sql<number>`cast(count(*) as integer)` })
        .from(challengeParticipants)
        .where(eq(challengeParticipants.userId, userId)),
      
      db
        .select({ count: sql<number>`cast(count(*) as integer)` })
        .from(challenges)
        .where(eq(challenges.winner, userId)),
      
      db
        .select({ count: sql<number>`cast(count(*) as integer)` })
        .from(challengeParticipants)
        .innerJoin(challenges, eq(challengeParticipants.challengeId, challenges.id))
        .where(and(
          eq(challengeParticipants.userId, userId),
          eq(challenges.status, 'ACTIVE')
        ))
    ])

    const totalProgress = await db
      .select({ 
        avgProgress: sql<number>`cast(avg(current_progress) as integer)` 
      })
      .from(challengeParticipants)
      .where(eq(challengeParticipants.userId, userId))

    return {
      participated: participated[0]?.count || 0,
      won: won[0]?.count || 0,
      currentlyActive: active[0]?.count || 0,
      totalProgress: totalProgress[0]?.avgProgress || 0
    }
  } catch (error) {
    console.error('Error getting user challenge stats:', error)
    return { participated: 0, won: 0, currentlyActive: 0, totalProgress: 0 }
  }
}

// Additional functions for API endpoints

/**
 * Add reaction (generic function for any reference type)
 */
export async function addReaction(
  userId: string,
  referenceId: string,
  referenceType: 'check_in' | 'comment' | 'challenge',
  reactionType: string
): Promise<string> {
  try {
    // Remove existing reaction from this user for the same reference
    await db
      .delete(reactions)
      .where(and(
        eq(reactions.userId, userId),
        sql`reference_id = ${referenceId}`,
        sql`reference_type = ${referenceType}`
      ))

    const [reaction] = await db
      .insert(reactions)
      .values({
        userId,
        checkInId: referenceType === 'check_in' ? referenceId : null,
        type: reactionType,
        createdAt: new Date(),
      })
      .returning()

    return reaction.id
  } catch (error) {
    console.error('Error adding reaction:', error)
    throw new Error('Failed to add reaction')
  }
}

/**
 * Remove reaction
 */
export async function removeReaction(reactionId: string, userId: string): Promise<boolean> {
  try {
    const result = await db
      .delete(reactions)
      .where(and(
        eq(reactions.id, reactionId),
        eq(reactions.userId, userId)
      ))

    return true
  } catch (error) {
    console.error('Error removing reaction:', error)
    return false
  }
}

/**
 * Get reactions for a reference
 */
export async function getReactions(
  referenceId: string,
  referenceType: 'check_in' | 'comment' | 'challenge'
): Promise<PostReaction[]> {
  try {
    return await db
      .select({
        id: reactions.id,
        userId: reactions.userId,
        userName: sql<string>`user_profiles.display_name`,
        type: reactions.type,
        createdAt: reactions.createdAt,
      })
      .from(reactions)
      .leftJoin(sql`user_profiles`, eq(reactions.userId, sql`user_profiles.user_id`))
      .where(
        referenceType === 'check_in' 
          ? eq(reactions.checkInId, referenceId)
          : sql`false` // TODO: extend for other types
      )
      .orderBy(desc(reactions.createdAt))
  } catch (error) {
    console.error('Error getting reactions:', error)
    return []
  }
}

/**
 * Add comment (generic function)
 */
export async function addComment(
  userId: string,
  referenceId: string,
  referenceType: 'check_in' | 'challenge',
  content: string,
  parentCommentId?: string
): Promise<string> {
  try {
    const [comment] = await db
      .insert(comments)
      .values({
        userId,
        checkInId: referenceType === 'check_in' ? referenceId : null,
        content,
        parentId: parentCommentId,
        createdAt: new Date(),
      })
      .returning()

    return comment.id
  } catch (error) {
    console.error('Error adding comment:', error)
    throw new Error('Failed to add comment')
  }
}

/**
 * Get comments for a reference
 */
export async function getComments(
  referenceId: string,
  referenceType: 'check_in' | 'challenge',
  limit: number = 20,
  offset: number = 0
): Promise<PostComment[]> {
  try {
    const allComments = await db
      .select({
        id: comments.id,
        userId: comments.userId,
        userName: sql<string>`user_profiles.display_name`,
        content: comments.content,
        createdAt: comments.createdAt,
        parentId: comments.parentId,
      })
      .from(comments)
      .leftJoin(sql`user_profiles`, eq(comments.userId, sql`user_profiles.user_id`))
      .where(
        referenceType === 'check_in' 
          ? eq(comments.checkInId, referenceId)
          : sql`false` // TODO: extend for other types
      )
      .orderBy(comments.createdAt)
      .limit(limit)
      .offset(offset)

    // Organize comments with replies (simplified version)
    return allComments.map(comment => ({
      ...comment,
      replies: []
    }))
  } catch (error) {
    console.error('Error getting comments:', error)
    return []
  }
}

/**
 * Update comment
 */
export async function updateComment(
  commentId: string,
  content: string,
  userId: string
): Promise<boolean> {
  try {
    await db
      .update(comments)
      .set({ content, updatedAt: new Date() })
      .where(and(
        eq(comments.id, commentId),
        eq(comments.userId, userId)
      ))

    return true
  } catch (error) {
    console.error('Error updating comment:', error)
    return false
  }
}

/**
 * Delete comment
 */
export async function deleteComment(commentId: string, userId: string): Promise<boolean> {
  try {
    await db
      .delete(comments)
      .where(and(
        eq(comments.id, commentId),
        eq(comments.userId, userId)
      ))

    return true
  } catch (error) {
    console.error('Error deleting comment:', error)
    return false
  }
}

/**
 * Leave challenge
 */
export async function leaveChallenge(challengeId: string, userId: string): Promise<boolean> {
  try {
    await db
      .delete(challengeParticipants)
      .where(and(
        eq(challengeParticipants.challengeId, challengeId),
        eq(challengeParticipants.userId, userId)
      ))

    return true
  } catch (error) {
    console.error('Error leaving challenge:', error)
    return false
  }
}

/**
 * Get challenge details
 */
export async function getChallengeDetails(challengeId: string): Promise<GroupChallenge | null> {
  try {
    const challenge = await db
      .select({
        id: challenges.id,
        groupId: challenges.groupId,
        title: challenges.title,
        description: challenges.description,
        type: challenges.type,
        targetValue: challenges.targetValue,
        startDate: challenges.startDate,
        endDate: challenges.endDate,
        prize: challenges.prize,
        status: challenges.status,
        createdBy: challenges.createdBy,
        creatorName: sql<string>`creator.display_name`,
        winner: challenges.winner,
        winnerName: sql<string>`winner.display_name`,
      })
      .from(challenges)
      .leftJoin(sql`user_profiles creator`, eq(challenges.createdBy, sql`creator.user_id`))
      .leftJoin(sql`user_profiles winner`, eq(challenges.winner, sql`winner.user_id`))
      .where(eq(challenges.id, challengeId))
      .limit(1)

    if (!challenge.length) return null

    const participants = await db
      .select({
        userId: challengeParticipants.userId,
        userName: sql<string>`user_profiles.display_name`,
        joinedAt: challengeParticipants.joinedAt,
        currentProgress: challengeParticipants.currentProgress,
        isCompleted: challengeParticipants.isCompleted,
      })
      .from(challengeParticipants)
      .leftJoin(sql`user_profiles`, eq(challengeParticipants.userId, sql`user_profiles.user_id`))
      .where(eq(challengeParticipants.challengeId, challengeId))
      .orderBy(desc(challengeParticipants.currentProgress))

    return {
      ...challenge[0],
      participants: participants.map((p, index) => ({ ...p, rank: index + 1 }))
    }
  } catch (error) {
    console.error('Error getting challenge details:', error)
    return null
  }
}

/**
 * Get challenge leaderboard
 */
export async function getChallengeLeaderboard(challengeId: string): Promise<ChallengeParticipant[]> {
  try {
    const participants = await db
      .select({
        userId: challengeParticipants.userId,
        userName: sql<string>`user_profiles.display_name`,
        joinedAt: challengeParticipants.joinedAt,
        currentProgress: challengeParticipants.currentProgress,
        isCompleted: challengeParticipants.isCompleted,
      })
      .from(challengeParticipants)
      .leftJoin(sql`user_profiles`, eq(challengeParticipants.userId, sql`user_profiles.user_id`))
      .where(eq(challengeParticipants.challengeId, challengeId))
      .orderBy(desc(challengeParticipants.currentProgress))

    return participants.map((p, index) => ({ ...p, rank: index + 1 }))
  } catch (error) {
    console.error('Error getting challenge leaderboard:', error)
    return []
  }
}

// Community Voting Functions (Mock implementations - would need dedicated tables)

/**
 * Create community vote
 */
export async function createCommunityVote(
  createdBy: string,
  title: string,
  description: string,
  type: 'FEATURE_REQUEST' | 'GROUP_DECISION' | 'COMMUNITY_POLL' | 'GOAL_SUGGESTION',
  options: string[],
  endDate: Date,
  settings?: {
    groupId?: string
    category?: string
    allowMultipleChoices?: boolean
    requireComment?: boolean
  }
): Promise<string> {
  try {
    // TODO: Implement with dedicated voting tables
    // For now, return a mock ID
    return `vote_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  } catch (error) {
    console.error('Error creating community vote:', error)
    throw new Error('Failed to create vote')
  }
}

/**
 * Cast vote
 */
export async function castVote(
  voteId: string,
  userId: string,
  selectedOptions: string[],
  comment?: string
): Promise<boolean> {
  try {
    // TODO: Implement with dedicated voting tables
    return true
  } catch (error) {
    console.error('Error casting vote:', error)
    return false
  }
}

/**
 * Get community votes
 */
export async function getCommunityVotes(filters: {
  groupId?: string
  type?: string
  status?: string
  limit?: number
  offset?: number
}): Promise<any[]> {
  try {
    // TODO: Implement with dedicated voting tables
    return []
  } catch (error) {
    console.error('Error getting community votes:', error)
    return []
  }
}

/**
 * Get vote details
 */
export async function getVoteDetails(voteId: string): Promise<any | null> {
  try {
    // TODO: Implement with dedicated voting tables
    return null
  } catch (error) {
    console.error('Error getting vote details:', error)
    return null
  }
}

/**
 * Update vote status
 */
export async function updateVoteStatus(
  voteId: string,
  status: 'ACTIVE' | 'CLOSED' | 'IMPLEMENTED' | 'REJECTED',
  userId: string,
  resolution?: string
): Promise<boolean> {
  try {
    // TODO: Implement with dedicated voting tables
    return true
  } catch (error) {
    console.error('Error updating vote status:', error)
    return false
  }
}

/**
 * Get user vote history
 */
export async function getUserVoteHistory(userId: string): Promise<any[]> {
  try {
    // TODO: Implement with dedicated voting tables
    return []
  } catch (error) {
    console.error('Error getting user vote history:', error)
    return []
  }
}