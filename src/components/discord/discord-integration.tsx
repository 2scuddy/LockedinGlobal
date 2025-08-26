"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { 
  MessageSquare, 
  Plus, 
  Settings, 
  Copy, 
  ExternalLink,
  Bot,
  Users,
  Bell,
  CheckCircle,
  XCircle,
  AlertCircle
} from "lucide-react"

interface DiscordConfig {
  discordEnabled: boolean
  features: {
    groupChannels: boolean
    notifications: boolean
    invites: boolean
  }
}

interface GroupDiscordInfo {
  group: {
    id: string
    name: string
    discordChannelId: string | null
  }
  discordEnabled: boolean
}

interface DiscordSettings {
  autoNotifications: boolean
  dailyReminders: boolean
  milestoneNotifications: boolean
  challengeUpdates: boolean
  checkInNotifications: boolean
}

interface DiscordIntegrationProps {
  groupId: string
  isAdmin?: boolean
  onChannelSetup?: (channelId: string) => void
}

export function DiscordIntegration({ groupId, isAdmin = false, onChannelSetup }: DiscordIntegrationProps) {
  const { data: session } = useSession()
  const [config, setConfig] = useState<DiscordConfig | null>(null)
  const [groupInfo, setGroupInfo] = useState<GroupDiscordInfo | null>(null)
  const [settings, setSettings] = useState<DiscordSettings>({
    autoNotifications: true,
    dailyReminders: false,
    milestoneNotifications: true,
    challengeUpdates: true,
    checkInNotifications: true,
  })
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [inviteLink, setInviteLink] = useState<string>('')
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => {
    loadDiscordConfig()
    loadGroupInfo()
  }, [groupId])

  const loadDiscordConfig = async () => {
    try {
      const response = await fetch('/api/discord')
      const data = await response.json()
      
      if (response.ok) {
        setConfig(data)
      }
    } catch (error) {
      console.error('Error loading Discord config:', error)
    }
  }

  const loadGroupInfo = async () => {
    try {
      const response = await fetch(`/api/discord?groupId=${groupId}`)
      const data = await response.json()
      
      if (response.ok) {
        setGroupInfo(data)
      }
    } catch (error) {
      console.error('Error loading group Discord info:', error)
    } finally {
      setLoading(false)
    }
  }

  const setupDiscordChannel = async () => {
    if (!isAdmin) return

    setActionLoading(true)
    try {
      const response = await fetch('/api/discord', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'setup_channel',
          groupId,
        }),
      })

      if (response.ok) {
        await loadGroupInfo() // Refresh group info
        onChannelSetup?.('channel-created')
      } else {
        const error = await response.json()
        console.error('Failed to setup Discord channel:', error)
      }
    } catch (error) {
      console.error('Error setting up Discord channel:', error)
    } finally {
      setActionLoading(false)
    }
  }

  const createInviteLink = async (maxUses: number = 1) => {
    setActionLoading(true)
    try {
      const response = await fetch('/api/discord', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_invite',
          groupId,
          maxUses,
        }),
      })

      const data = await response.json()
      
      if (response.ok) {
        setInviteLink(data.inviteLink)
      } else {
        console.error('Failed to create invite link:', data.error)
      }
    } catch (error) {
      console.error('Error creating invite link:', error)
    } finally {
      setActionLoading(false)
    }
  }

  const updateSettings = async () => {
    if (!isAdmin) return

    setActionLoading(true)
    try {
      const response = await fetch('/api/discord', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupId,
          settings,
        }),
      })

      if (response.ok) {
        setShowSettings(false)
      }
    } catch (error) {
      console.error('Error updating Discord settings:', error)
    } finally {
      setActionLoading(false)
    }
  }

  const disconnectDiscord = async () => {
    if (!isAdmin) return

    setActionLoading(true)
    try {
      const response = await fetch(`/api/discord?groupId=${groupId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        await loadGroupInfo()
      }
    } catch (error) {
      console.error('Error disconnecting Discord:', error)
    } finally {
      setActionLoading(false)
    }
  }

  const copyInviteLink = () => {
    navigator.clipboard.writeText(inviteLink)
  }

  const openDiscordChannel = () => {
    if (groupInfo?.group.discordChannelId) {
      window.open(`https://discord.com/channels/${process.env.NEXT_PUBLIC_DISCORD_GUILD_ID}/${groupInfo.group.discordChannelId}`, '_blank')
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-10 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!config?.discordEnabled) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <Bot className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Discord Integration Unavailable</h3>
            <p className="text-muted-foreground">
              Discord integration is not configured for this application.
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const isChannelSetup = groupInfo?.discordEnabled && groupInfo?.group.discordChannelId

  return (
    <div className="space-y-6">
      {/* Status Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <CardTitle>Discord Integration</CardTitle>
            </div>
            
            <Badge variant={isChannelSetup ? "default" : "secondary"}>
              {isChannelSetup ? (
                <>
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Connected
                </>
              ) : (
                <>
                  <XCircle className="h-3 w-3 mr-1" />
                  Not Connected
                </>
              )}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {!isChannelSetup ? (
            <div className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Set up a Discord channel for your group to enable real-time communication, 
                  automatic notifications, and enhanced collaboration.
                </AlertDescription>
              </Alert>

              {isAdmin ? (
                <Button 
                  onClick={setupDiscordChannel}
                  disabled={actionLoading}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {actionLoading ? 'Setting up...' : 'Setup Discord Channel'}
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground text-center">
                  Ask a group admin to set up Discord integration
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                <div>
                  <h4 className="font-semibold text-green-800">Discord Channel Active</h4>
                  <p className="text-sm text-green-600">
                    #{groupInfo?.group.name?.toLowerCase().replace(/\s+/g, '-')}
                  </p>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={openDiscordChannel}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open
                </Button>
              </div>

              {/* Features List */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2 text-sm">
                  <Bell className="h-4 w-4 text-blue-500" />
                  Check-in notifications
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Users className="h-4 w-4 text-green-500" />
                  Group communication
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <MessageSquare className="h-4 w-4 text-purple-500" />
                  Milestone celebrations
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-orange-500" />
                  Challenge updates
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => createInviteLink(5)}
                  disabled={actionLoading}
                  className="flex-1"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Create Invite
                </Button>

                {isAdmin && (
                  <Dialog open={showSettings} onOpenChange={setShowSettings}>
                    <DialogTrigger asChild>
                      <Button variant="outline">
                        <Settings className="h-4 w-4 mr-2" />
                        Settings
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Discord Settings</DialogTitle>
                        <DialogDescription>
                          Configure Discord notifications and features for your group.
                        </DialogDescription>
                      </DialogHeader>

                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Auto Notifications</Label>
                            <p className="text-sm text-muted-foreground">
                              Automatically send notifications to Discord
                            </p>
                          </div>
                          <Switch
                            checked={settings.autoNotifications}
                            onCheckedChange={(checked) => 
                              setSettings({ ...settings, autoNotifications: checked })
                            }
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Daily Reminders</Label>
                            <p className="text-sm text-muted-foreground">
                              Send daily check-in reminders
                            </p>
                          </div>
                          <Switch
                            checked={settings.dailyReminders}
                            onCheckedChange={(checked) => 
                              setSettings({ ...settings, dailyReminders: checked })
                            }
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Milestone Notifications</Label>
                            <p className="text-sm text-muted-foreground">
                              Notify when members achieve milestones
                            </p>
                          </div>
                          <Switch
                            checked={settings.milestoneNotifications}
                            onCheckedChange={(checked) => 
                              setSettings({ ...settings, milestoneNotifications: checked })
                            }
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Challenge Updates</Label>
                            <p className="text-sm text-muted-foreground">
                              Send updates about group challenges
                            </p>
                          </div>
                          <Switch
                            checked={settings.challengeUpdates}
                            onCheckedChange={(checked) => 
                              setSettings({ ...settings, challengeUpdates: checked })
                            }
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <Label>Check-in Notifications</Label>
                            <p className="text-sm text-muted-foreground">
                              Notify when members check in
                            </p>
                          </div>
                          <Switch
                            checked={settings.checkInNotifications}
                            onCheckedChange={(checked) => 
                              setSettings({ ...settings, checkInNotifications: checked })
                            }
                          />
                        </div>

                        <div className="flex gap-2 pt-4">
                          <Button 
                            onClick={updateSettings} 
                            disabled={actionLoading}
                            className="flex-1"
                          >
                            {actionLoading ? 'Saving...' : 'Save Settings'}
                          </Button>
                          <Button 
                            variant="outline" 
                            onClick={() => setShowSettings(false)}
                          >
                            Cancel
                          </Button>
                        </div>

                        {isAdmin && (
                          <div className="border-t pt-4">
                            <Button 
                              variant="destructive" 
                              onClick={disconnectDiscord}
                              disabled={actionLoading}
                              className="w-full"
                            >
                              Disconnect Discord
                            </Button>
                          </div>
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invite Link Modal */}
      {inviteLink && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Copy className="h-5 w-5" />
              Discord Invite Link
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input 
                value={inviteLink} 
                readOnly 
                className="flex-1"
              />
              <Button onClick={copyInviteLink} variant="outline">
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Share this link with group members to invite them to the Discord channel. 
              This link expires in 24 hours and can be used 5 times.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}