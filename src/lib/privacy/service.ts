import { db } from '@/lib/db'
import { 
  users, 
  userProfiles, 
  goals, 
  tasks, 
  milestones, 
  checkIns, 
  groupMembers,
  userBadges,
  notifications,
  featureRequestVotes,
  featureRequestComments,
  githubIntegration
} from '@/lib/db/schema'
import { eq, and, sql } from 'drizzle-orm'
import { createHash } from 'crypto'

export interface PrivacySettings {
  profileVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
  goalVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
  progressVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
  locationSharing: boolean
  discordIntegration: boolean
  analyticsOptOut: boolean
  marketingOptOut: boolean
  dataProcessingConsent: boolean
  minimumDataRetention: boolean
}

export interface UserDataExport {
  profile: {
    user: any
    profile: any
    privacySettings: PrivacySettings
    createdAt: string
    lastExported: string
  }
  goals: {
    goals: any[]
    tasks: any[]
    milestones: any[]
    totalGoals: number
    completedGoals: number
  }
  activity: {
    checkIns: any[]
    groupMemberships: any[]
    badgesEarned: any[]
    totalCheckIns: number
    currentStreak: number
  }
  community: {
    featureRequestVotes: any[]
    featureRequestComments: any[]
    communityContributions: number
  }
  integrations: {
    github: any
    discord: any
  }
  notifications: {
    settings: any
    history: any[]
  }
  exportMetadata: {
    exportedAt: string
    format: 'JSON' | 'CSV' | 'PDF'
    requestedBy: string
    includeDeleted: boolean
    dataVersion: string
  }
}

export interface DataDeletionRequest {
  userId: string
  requestType: 'ACCOUNT_DELETION' | 'DATA_ANONYMIZATION' | 'SPECIFIC_DATA'
  reason?: string
  dataTypes?: string[]
  scheduledFor?: Date
  confirmationToken: string
  status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'COMPLETED' | 'CANCELLED'
  requestedAt: Date
  confirmedAt?: Date
  completedAt?: Date
}

class PrivacyDataService {
  /**
   * Update user privacy settings
   */
  async updatePrivacySettings(userId: string, settings: Partial<PrivacySettings>): Promise<boolean> {
    try {
      // Get current privacy settings
      const currentProfile = await db
        .select({ privacySettings: userProfiles.privacySettings })
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId))
        .limit(1)

      if (!currentProfile.length) {
        throw new Error('User profile not found')
      }

      const currentSettings = currentProfile[0].privacySettings as PrivacySettings
      const updatedSettings = { ...currentSettings, ...settings }

      // Update privacy settings
      await db
        .update(userProfiles)
        .set({
          privacySettings: updatedSettings,
          updatedAt: new Date(),
        })
        .where(eq(userProfiles.userId, userId))

      // Log privacy settings change
      await this.logPrivacyChange(userId, 'SETTINGS_UPDATED', {
        previousSettings: currentSettings,
        newSettings: updatedSettings,
        changedFields: Object.keys(settings),
      })

      return true
    } catch (error) {
      console.error('Error updating privacy settings:', error)
      throw new Error('Failed to update privacy settings')
    }
  }

  /**
   * Get user privacy settings
   */
  async getPrivacySettings(userId: string): Promise<PrivacySettings | null> {
    try {
      const profile = await db
        .select({ privacySettings: userProfiles.privacySettings })
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId))
        .limit(1)

      if (!profile.length) return null

      return profile[0].privacySettings as PrivacySettings
    } catch (error) {
      console.error('Error getting privacy settings:', error)
      return null
    }
  }

  /**
   * Export all user data
   */
  async exportUserData(
    userId: string, 
    format: 'JSON' | 'CSV' | 'PDF' = 'JSON',
    includeDeleted: boolean = false
  ): Promise<UserDataExport> {
    try {
      // Get user profile data
      const [userInfo] = await db
        .select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1)

      const [profileInfo] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId))
        .limit(1)

      if (!userInfo) {
        throw new Error('User not found')
      }

      // Get goals data
      const userGoals = await db
        .select()
        .from(goals)
        .where(eq(goals.userId, userId))

      const goalIds = userGoals.map(g => g.id)
      
      const [userTasks, userMilestones] = await Promise.all([
        goalIds.length > 0 ? db
          .select()
          .from(tasks)
          .where(sql`${tasks.goalId} IN (${goalIds.map(id => `'${id}'`).join(',')})`) : [],
        goalIds.length > 0 ? db
          .select()
          .from(milestones)
          .where(sql`${milestones.goalId} IN (${goalIds.map(id => `'${id}'`).join(',')})`) : []
      ])

      // Get activity data
      const [userCheckIns, userGroupMemberships, userBadgesData] = await Promise.all([
        db
          .select()
          .from(checkIns)
          .where(eq(checkIns.userId, userId)),
        db
          .select()
          .from(groupMembers)
          .where(eq(groupMembers.userId, userId)),
        db
          .select()
          .from(userBadges)
          .where(eq(userBadges.userId, userId))
      ])

      // Get community data
      const [userFeatureVotes, userFeatureComments] = await Promise.all([
        db
          .select()
          .from(featureRequestVotes)
          .where(eq(featureRequestVotes.userId, userId)),
        db
          .select()
          .from(featureRequestComments)
          .where(eq(featureRequestComments.userId, userId))
      ])

      // Get integrations data
      const githubData = await db
        .select()
        .from(githubIntegration)
        .where(eq(githubIntegration.userId, userId))
        .limit(1)

      // Get notifications
      const userNotifications = await db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(sql`${notifications.createdAt} DESC`)
        .limit(100) // Last 100 notifications

      // Compile export data
      const exportData: UserDataExport = {
        profile: {
          user: {
            ...userInfo,
            password: undefined, // Never export password
          },
          profile: profileInfo,
          privacySettings: profileInfo?.privacySettings as PrivacySettings,
          createdAt: userInfo.createdAt.toISOString(),
          lastExported: new Date().toISOString(),
        },
        goals: {
          goals: userGoals,
          tasks: userTasks,
          milestones: userMilestones,
          totalGoals: userGoals.length,
          completedGoals: userGoals.filter(g => g.status === 'COMPLETED').length,
        },
        activity: {
          checkIns: userCheckIns,
          groupMemberships: userGroupMemberships,
          badgesEarned: userBadgesData,
          totalCheckIns: userCheckIns.length,
          currentStreak: 0, // TODO: Get from userStats table
        },
        community: {
          featureRequestVotes: userFeatureVotes,
          featureRequestComments: userFeatureComments,
          communityContributions: userFeatureVotes.length + userFeatureComments.length,
        },
        integrations: {
          github: githubData.length > 0 ? {
            ...githubData[0],
            accessToken: undefined, // Never export tokens
            refreshToken: undefined,
          } : null,
          discord: null, // Would be similar to GitHub
        },
        notifications: {
          settings: profileInfo?.notificationPreferences,
          history: userNotifications.slice(0, 50), // Last 50 notifications
        },
        exportMetadata: {
          exportedAt: new Date().toISOString(),
          format,
          requestedBy: userId,
          includeDeleted,
          dataVersion: '1.0',
        },
      }

      // Log data export
      await this.logPrivacyChange(userId, 'DATA_EXPORTED', {
        format,
        includeDeleted,
        recordCount: {
          goals: userGoals.length,
          checkIns: userCheckIns.length,
          notifications: userNotifications.length,
        },
      })

      return exportData
    } catch (error) {
      console.error('Error exporting user data:', error)
      throw new Error('Failed to export user data')
    }
  }

  /**
   * Request account deletion
   */
  async requestAccountDeletion(
    userId: string, 
    reason?: string, 
    scheduledFor?: Date
  ): Promise<{ confirmationToken: string; scheduledFor: Date }> {
    try {
      // Generate confirmation token
      const confirmationToken = this.generateConfirmationToken(userId)
      
      // Default to 7 days from now if no date specified
      const deletionDate = scheduledFor || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

      // Store deletion request (would need a deletion_requests table)
      const deletionRequest: DataDeletionRequest = {
        userId,
        requestType: 'ACCOUNT_DELETION',
        reason,
        confirmationToken,
        status: 'PENDING',
        requestedAt: new Date(),
        scheduledFor: deletionDate,
      }

      // Log deletion request
      await this.logPrivacyChange(userId, 'DELETION_REQUESTED', {
        requestType: 'ACCOUNT_DELETION',
        reason,
        scheduledFor: deletionDate.toISOString(),
        confirmationToken: confirmationToken.substring(0, 8) + '...', // Partial token for logging
      })

      // Send confirmation email (would integrate with email service)
      await this.sendDeletionConfirmationEmail(userId, confirmationToken, deletionDate)

      return {
        confirmationToken,
        scheduledFor: deletionDate,
      }
    } catch (error) {
      console.error('Error requesting account deletion:', error)
      throw new Error('Failed to request account deletion')
    }
  }

  /**
   * Confirm account deletion
   */
  async confirmAccountDeletion(userId: string, confirmationToken: string): Promise<boolean> {
    try {
      // Verify confirmation token
      const expectedToken = this.generateConfirmationToken(userId)
      if (confirmationToken !== expectedToken) {
        throw new Error('Invalid confirmation token')
      }

      // Begin account deletion process
      await this.executeAccountDeletion(userId)

      // Log deletion completion
      await this.logPrivacyChange(userId, 'ACCOUNT_DELETED', {
        deletedAt: new Date().toISOString(),
        method: 'USER_REQUESTED',
      })

      return true
    } catch (error) {
      console.error('Error confirming account deletion:', error)
      throw new Error('Failed to confirm account deletion')
    }
  }

  /**
   * Execute account deletion (GDPR right to be forgotten)
   */
  private async executeAccountDeletion(userId: string): Promise<void> {
    try {
      // Delete in order to respect foreign key constraints
      
      // 1. Delete notifications
      await db.delete(notifications).where(eq(notifications.userId, userId))
      
      // 2. Delete user badges
      await db.delete(userBadges).where(eq(userBadges.userId, userId))
      
      // 3. Delete feature request votes and comments
      await db.delete(featureRequestVotes).where(eq(featureRequestVotes.userId, userId))
      await db.delete(featureRequestComments).where(eq(featureRequestComments.userId, userId))
      
      // 4. Delete GitHub integration
      await db.delete(githubIntegration).where(eq(githubIntegration.userId, userId))
      
      // 5. Delete check-ins
      await db.delete(checkIns).where(eq(checkIns.userId, userId))
      
      // 6. Delete group memberships
      await db.delete(groupMembers).where(eq(groupMembers.userId, userId))
      
      // 7. Delete tasks, milestones, and goals
      const userGoals = await db
        .select({ id: goals.id })
        .from(goals)
        .where(eq(goals.userId, userId))
      
      const goalIds = userGoals.map(g => g.id)
      
      if (goalIds.length > 0) {
        await db.delete(tasks).where(sql`${tasks.goalId} IN (${goalIds.map(id => `'${id}'`).join(',')})`)
        await db.delete(milestones).where(sql`${milestones.goalId} IN (${goalIds.map(id => `'${id}'`).join(',')})`)
        await db.delete(goals).where(eq(goals.userId, userId))
      }
      
      // 8. Delete user profile
      await db.delete(userProfiles).where(eq(userProfiles.userId, userId))
      
      // 9. Finally delete user account
      await db.delete(users).where(eq(users.id, userId))

    } catch (error) {
      console.error('Error executing account deletion:', error)
      throw new Error('Failed to execute account deletion')
    }
  }

  /**
   * Anonymize user data (alternative to deletion)
   */
  async anonymizeUserData(userId: string): Promise<boolean> {
    try {
      const anonymizedEmail = `deleted_${Date.now()}@anonymous.local`
      const anonymizedName = `Deleted User ${Date.now()}`

      // Update user record with anonymized data
      await db
        .update(users)
        .set({
          email: anonymizedEmail,
          username: `deleted_${Date.now()}`,
          displayName: anonymizedName,
          avatar: null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))

      // Update profile with anonymized data
      await db
        .update(userProfiles)
        .set({
          bio: null,
          locationCity: null,
          locationCountry: null,
          updatedAt: new Date(),
        })
        .where(eq(userProfiles.userId, userId))

      // Remove personal data from check-ins
      await db
        .update(checkIns)
        .set({
          content: '[Content removed for privacy]',
          progressNotes: null,
          photos: [],
        })
        .where(eq(checkIns.userId, userId))

      // Log anonymization
      await this.logPrivacyChange(userId, 'DATA_ANONYMIZED', {
        anonymizedAt: new Date().toISOString(),
        method: 'USER_REQUESTED',
      })

      return true
    } catch (error) {
      console.error('Error anonymizing user data:', error)
      throw new Error('Failed to anonymize user data')
    }
  }

  /**
   * Generate secure confirmation token
   */
  private generateConfirmationToken(userId: string): string {
    const timestamp = Date.now().toString()
    const secret = process.env.NEXTAUTH_SECRET || 'fallback-secret'
    const data = `${userId}:${timestamp}:${secret}`
    return createHash('sha256').update(data).digest('hex')
  }

  /**
   * Log privacy-related changes
   */
  private async logPrivacyChange(
    userId: string, 
    action: string, 
    metadata: Record<string, any>
  ): Promise<void> {
    try {
      // In a production app, this would log to a dedicated privacy audit table
      console.log('Privacy action logged:', {
        userId,
        action,
        timestamp: new Date().toISOString(),
        metadata,
      })
      
      // Could also create a notification for the user
      await db
        .insert(notifications)
        .values({
          userId,
          type: 'privacy_action',
          title: 'Privacy Action Completed',
          message: `Privacy action: ${action}`,
          data: { action, metadata },
          read: false,
        })
    } catch (error) {
      console.error('Error logging privacy change:', error)
      // Don't throw error for logging failures
    }
  }

  /**
   * Send deletion confirmation email
   */
  private async sendDeletionConfirmationEmail(
    userId: string, 
    confirmationToken: string, 
    scheduledFor: Date
  ): Promise<void> {
    try {
      // In a real app, this would integrate with an email service
      const confirmationUrl = `${process.env.NEXTAUTH_URL}/privacy/confirm-deletion?token=${confirmationToken}&user=${userId}`
      
      console.log('Deletion confirmation email would be sent:', {
        userId,
        confirmationUrl,
        scheduledFor: scheduledFor.toISOString(),
      })
      
      // Create notification as fallback
      await db
        .insert(notifications)
        .values({
          userId,
          type: 'account_deletion',
          title: 'Account Deletion Requested',
          message: `Your account is scheduled for deletion on ${scheduledFor.toLocaleDateString()}. Check your email for confirmation instructions.`,
          data: { confirmationToken, scheduledFor: scheduledFor.toISOString() },
          read: false,
        })
    } catch (error) {
      console.error('Error sending deletion confirmation email:', error)
      // Don't throw error for email failures
    }
  }

  /**
   * Get privacy compliance summary
   */
  async getPrivacyCompliance(userId: string): Promise<{
    dataRetentionDays: number
    lastDataExport?: string
    privacySettingsLastUpdated?: string
    consentStatus: {
      dataProcessing: boolean
      marketing: boolean
      analytics: boolean
    }
    rightsExercised: string[]
  }> {
    try {
      const profile = await db
        .select({
          privacySettings: userProfiles.privacySettings,
          updatedAt: userProfiles.updatedAt,
          createdAt: userProfiles.createdAt,
        })
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId))
        .limit(1)

      if (!profile.length) {
        throw new Error('User profile not found')
      }

      const settings = profile[0].privacySettings as PrivacySettings
      const daysSinceCreation = Math.floor(
        (Date.now() - profile[0].createdAt.getTime()) / (1000 * 60 * 60 * 24)
      )

      return {
        dataRetentionDays: daysSinceCreation,
        privacySettingsLastUpdated: profile[0].updatedAt.toISOString(),
        consentStatus: {
          dataProcessing: settings?.dataProcessingConsent || false,
          marketing: !settings?.marketingOptOut,
          analytics: !settings?.analyticsOptOut,
        },
        rightsExercised: [], // Would track from privacy logs
      }
    } catch (error) {
      console.error('Error getting privacy compliance:', error)
      throw new Error('Failed to get privacy compliance data')
    }
  }
}

export const privacyDataService = new PrivacyDataService()
export default PrivacyDataService






















