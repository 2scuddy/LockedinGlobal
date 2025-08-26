import { db } from '@/lib/db'
import { groups, groupMembers, userProfiles, users } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'

interface DiscordConfig {
  botToken: string
  clientId: string
  clientSecret: string
  guildId?: string // Optional guild for dedicated server
}

interface DiscordChannel {
  id: string
  name: string
  type: number
  guildId: string
}

interface DiscordMember {
  id: string
  username: string
  discriminator: string
  displayName?: string
}

interface DiscordWebhookMessage {
  content?: string
  embeds?: DiscordEmbed[]
  username?: string
  avatar_url?: string
}

interface DiscordEmbed {
  title?: string
  description?: string
  color?: number
  fields?: Array<{
    name: string
    value: string
    inline?: boolean
  }>
  thumbnail?: {
    url: string
  }
  footer?: {
    text: string
  }
  timestamp?: string
}

class DiscordService {
  private config: DiscordConfig
  private baseURL = 'https://discord.com/api/v10'

  constructor() {
    this.config = {
      botToken: process.env.DISCORD_BOT_TOKEN || '',
      clientId: process.env.DISCORD_CLIENT_ID || '',
      clientSecret: process.env.DISCORD_CLIENT_SECRET || '',
      guildId: process.env.DISCORD_GUILD_ID,
    }
  }

  /**
   * Create a Discord channel for a group
   */
  async createGroupChannel(groupId: string, groupName: string): Promise<string | null> {
    try {
      if (!this.config.guildId) {
        console.warn('No Discord guild configured for group channels')
        return null
      }

      const channelName = this.sanitizeChannelName(groupName)
      
      const response = await fetch(`${this.baseURL}/guilds/${this.config.guildId}/channels`, {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${this.config.botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: channelName,
          type: 0, // Text channel
          topic: `Accountability group: ${groupName}`,
          permission_overwrites: [], // TODO: Add group member permissions
        }),
      })

      if (!response.ok) {
        console.error('Failed to create Discord channel:', await response.text())
        return null
      }

      const channel: DiscordChannel = await response.json()
      return channel.id
    } catch (error) {
      console.error('Error creating Discord channel:', error)
      return null
    }
  }

  /**
   * Send check-in notification to group channel
   */
  async sendCheckInNotification(
    channelId: string,
    userName: string,
    goalTitle: string,
    content: string,
    mood?: string
  ): Promise<boolean> {
    try {
      const embed: DiscordEmbed = {
        title: `📅 ${userName} checked in!`,
        description: content,
        color: this.getMoodColor(mood),
        fields: [
          {
            name: 'Goal',
            value: goalTitle,
            inline: true
          }
        ],
        timestamp: new Date().toISOString(),
      }

      if (mood) {
        embed.fields?.push({
          name: 'Mood',
          value: this.getMoodEmoji(mood) + ' ' + mood,
          inline: true
        })
      }

      return await this.sendMessage(channelId, {
        embeds: [embed]
      })
    } catch (error) {
      console.error('Error sending check-in notification:', error)
      return false
    }
  }

  /**
   * Send milestone achievement notification
   */
  async sendMilestoneNotification(
    channelId: string,
    userName: string,
    goalTitle: string,
    milestoneName: string
  ): Promise<boolean> {
    try {
      const embed: DiscordEmbed = {
        title: `🎉 Milestone Achieved!`,
        description: `**${userName}** just completed the milestone: **${milestoneName}**`,
        color: 0x00ff00, // Green
        fields: [
          {
            name: 'Goal',
            value: goalTitle,
            inline: true
          },
          {
            name: 'Milestone',
            value: milestoneName,
            inline: true
          }
        ],
        timestamp: new Date().toISOString(),
      }

      return await this.sendMessage(channelId, {
        content: `🎊 Congratulations ${userName}! 🎊`,
        embeds: [embed]
      })
    } catch (error) {
      console.error('Error sending milestone notification:', error)
      return false
    }
  }

  /**
   * Send challenge update notification
   */
  async sendChallengeUpdate(
    channelId: string,
    challengeTitle: string,
    updateType: 'created' | 'joined' | 'completed',
    userName: string,
    details?: string
  ): Promise<boolean> {
    try {
      let title: string
      let color: number
      let emoji: string

      switch (updateType) {
        case 'created':
          title = 'New Challenge Created!'
          color = 0x0099ff // Blue
          emoji = '🏆'
          break
        case 'joined':
          title = 'Challenge Participant Joined!'
          color = 0xff9900 // Orange
          emoji = '🔥'
          break
        case 'completed':
          title = 'Challenge Completed!'
          color = 0x00ff00 // Green
          emoji = '🎉'
          break
      }

      const embed: DiscordEmbed = {
        title: `${emoji} ${title}`,
        description: details || `**${userName}** ${updateType} the challenge: **${challengeTitle}**`,
        color,
        fields: [
          {
            name: 'Challenge',
            value: challengeTitle,
            inline: true
          },
          {
            name: 'User',
            value: userName,
            inline: true
          }
        ],
        timestamp: new Date().toISOString(),
      }

      return await this.sendMessage(channelId, {
        embeds: [embed]
      })
    } catch (error) {
      console.error('Error sending challenge update:', error)
      return false
    }
  }

  /**
   * Send daily reminder to group
   */
  async sendDailyReminder(
    channelId: string,
    groupName: string,
    memberNames: string[]
  ): Promise<boolean> {
    try {
      const embed: DiscordEmbed = {
        title: '🌅 Daily Check-in Reminder',
        description: `Good morning, ${groupName}! Time for your daily check-in. Share your progress and keep each other motivated! 💪`,
        color: 0x4169E1, // Royal blue
        fields: [
          {
            name: 'Group Members',
            value: memberNames.join(', '),
            inline: false
          }
        ],
        footer: {
          text: 'Remember: Consistency is key to achieving your goals!'
        },
        timestamp: new Date().toISOString(),
      }

      return await this.sendMessage(channelId, {
        content: '@here',
        embeds: [embed]
      })
    } catch (error) {
      console.error('Error sending daily reminder:', error)
      return false
    }
  }

  /**
   * Send weekly summary to group
   */
  async sendWeeklySummary(
    channelId: string,
    groupName: string,
    stats: {
      totalCheckIns: number
      completedTasks: number
      milestonesAchieved: number
      activeChallenges: number
    }
  ): Promise<boolean> {
    try {
      const embed: DiscordEmbed = {
        title: '📊 Weekly Group Summary',
        description: `Here's how ${groupName} performed this week!`,
        color: 0x9932CC, // Dark orchid
        fields: [
          {
            name: '📝 Check-ins',
            value: stats.totalCheckIns.toString(),
            inline: true
          },
          {
            name: '✅ Tasks Completed',
            value: stats.completedTasks.toString(),
            inline: true
          },
          {
            name: '🎯 Milestones',
            value: stats.milestonesAchieved.toString(),
            inline: true
          },
          {
            name: '🏆 Active Challenges',
            value: stats.activeChallenges.toString(),
            inline: true
          }
        ],
        footer: {
          text: 'Keep up the great work team!'
        },
        timestamp: new Date().toISOString(),
      }

      return await this.sendMessage(channelId, {
        embeds: [embed]
      })
    } catch (error) {
      console.error('Error sending weekly summary:', error)
      return false
    }
  }

  /**
   * Get Discord user info from user ID
   */
  async getDiscordUser(discordUserId: string): Promise<DiscordMember | null> {
    try {
      const response = await fetch(`${this.baseURL}/users/${discordUserId}`, {
        headers: {
          'Authorization': `Bot ${this.config.botToken}`,
        },
      })

      if (!response.ok) return null

      return await response.json()
    } catch (error) {
      console.error('Error getting Discord user:', error)
      return null
    }
  }

  /**
   * Invite user to guild (if they're not already a member)
   */
  async createInviteLink(channelId: string, maxUses: number = 1): Promise<string | null> {
    try {
      const response = await fetch(`${this.baseURL}/channels/${channelId}/invites`, {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${this.config.botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          max_age: 86400, // 24 hours
          max_uses: maxUses,
          temporary: false,
          unique: true,
        }),
      })

      if (!response.ok) return null

      const invite = await response.json()
      return `https://discord.gg/${invite.code}`
    } catch (error) {
      console.error('Error creating invite link:', error)
      return null
    }
  }

  /**
   * Schedule a message (basic implementation - would need better scheduling in production)
   */
  async scheduleMessage(
    channelId: string,
    message: DiscordWebhookMessage,
    scheduledTime: Date
  ): Promise<boolean> {
    try {
      const delay = scheduledTime.getTime() - Date.now()
      
      if (delay <= 0) {
        return await this.sendMessage(channelId, message)
      }

      // In production, this should use a proper job queue
      setTimeout(async () => {
        await this.sendMessage(channelId, message)
      }, delay)

      return true
    } catch (error) {
      console.error('Error scheduling message:', error)
      return false
    }
  }

  /**
   * Private helper methods
   */
  private async sendMessage(channelId: string, message: DiscordWebhookMessage): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseURL}/channels/${channelId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${this.config.botToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(message),
      })

      return response.ok
    } catch (error) {
      console.error('Error sending Discord message:', error)
      return false
    }
  }

  private sanitizeChannelName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 100) // Discord channel name limit
  }

  private getMoodColor(mood?: string): number {
    switch (mood?.toUpperCase()) {
      case 'EXCELLENT': return 0x00ff00 // Green
      case 'GOOD': return 0x90EE90 // Light green
      case 'OKAY': return 0xFFFF00 // Yellow
      case 'STRUGGLING': return 0xFFA500 // Orange
      case 'DIFFICULT': return 0xFF0000 // Red
      default: return 0x36393F // Discord default dark
    }
  }

  private getMoodEmoji(mood?: string): string {
    switch (mood?.toUpperCase()) {
      case 'EXCELLENT': return '🤩'
      case 'GOOD': return '😊'
      case 'OKAY': return '😐'
      case 'STRUGGLING': return '😕'
      case 'DIFFICULT': return '😞'
      default: return '📝'
    }
  }
}

// Export singleton instance
export const discordService = new DiscordService()

// Helper functions for common use cases

/**
 * Notify group of a new check-in
 */
export async function notifyGroupCheckIn(
  groupId: string,
  userName: string,
  goalTitle: string,
  content: string,
  mood?: string
): Promise<boolean> {
  try {
    // Get group's Discord channel
    const group = await db
      .select({ discordChannelId: groups.discordChannelId })
      .from(groups)
      .where(eq(groups.id, groupId))
      .limit(1)

    if (!group.length || !group[0].discordChannelId) {
      return false
    }

    return await discordService.sendCheckInNotification(
      group[0].discordChannelId,
      userName,
      goalTitle,
      content,
      mood
    )
  } catch (error) {
    console.error('Error notifying group check-in:', error)
    return false
  }
}

/**
 * Notify group of milestone achievement
 */
export async function notifyGroupMilestone(
  groupId: string,
  userName: string,
  goalTitle: string,
  milestoneName: string
): Promise<boolean> {
  try {
    const group = await db
      .select({ discordChannelId: groups.discordChannelId })
      .from(groups)
      .where(eq(groups.id, groupId))
      .limit(1)

    if (!group.length || !group[0].discordChannelId) {
      return false
    }

    return await discordService.sendMilestoneNotification(
      group[0].discordChannelId,
      userName,
      goalTitle,
      milestoneName
    )
  } catch (error) {
    console.error('Error notifying group milestone:', error)
    return false
  }
}

/**
 * Setup Discord channel for a new group
 */
export async function setupGroupDiscordChannel(
  groupId: string,
  groupName: string
): Promise<boolean> {
  try {
    const channelId = await discordService.createGroupChannel(groupId, groupName)
    
    if (!channelId) {
      return false
    }

    // Update group with Discord channel ID
    await db
      .update(groups)
      .set({ discordChannelId: channelId })
      .where(eq(groups.id, groupId))

    // Send welcome message
    const welcomeEmbed: DiscordEmbed = {
      title: '🎉 Welcome to your accountability group!',
      description: `This is the dedicated Discord channel for **${groupName}**. Use this space to share check-ins, celebrate milestones, and support each other!`,
      color: 0x7289DA, // Discord blurple
      fields: [
        {
          name: '📋 What to share here:',
          value: '• Daily check-ins and progress updates\n• Milestone celebrations\n• Questions and support requests\n• Challenge updates',
          inline: false
        },
        {
          name: '🤝 Community Guidelines:',
          value: '• Be supportive and encouraging\n• Respect each other\'s goals and journey\n• Share constructively and positively\n• Celebrate wins together!',
          inline: false
        }
      ],
      footer: {
        text: 'Happy goal crushing! 🚀'
      },
      timestamp: new Date().toISOString(),
    }

    await discordService.sendMessage(channelId, {
      embeds: [welcomeEmbed]
    })

    return true
  } catch (error) {
    console.error('Error setting up group Discord channel:', error)
    return false
  }
}

export default DiscordService