"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Users, 
  Plus, 
  Star, 
  MapPin, 
  Clock, 
  Target,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  RefreshCw
} from "lucide-react"

interface GroupRecommendation {
  groupId?: string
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

interface MatchingRecommendations {
  existingGroups: GroupRecommendation[]
  newGroups: GroupRecommendation[]
  topMatches: Array<{
    userId: string
    displayName: string
    compatibilityScore: number
  }>
}

interface GroupMatchingProps {
  seasonId: string
  onGroupJoined?: (groupId: string) => void
}

export function GroupMatching({ seasonId, onGroupJoined }: GroupMatchingProps) {
  const { data: session } = useSession()
  const [recommendations, setRecommendations] = useState<MatchingRecommendations | null>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])

  useEffect(() => {
    loadRecommendations()
  }, [seasonId])

  const loadRecommendations = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/matching?seasonId=${seasonId}`)
      
      if (!response.ok) {
        throw new Error('Failed to load recommendations')
      }

      const data = await response.json()
      setRecommendations(data.recommendations)
    } catch (error) {
      console.error('Error loading recommendations:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleJoinGroup = async (groupId: string) => {
    try {
      // TODO: Implement group joining API
      console.log('Joining group:', groupId)
      onGroupJoined?.(groupId)
    } catch (error) {
      console.error('Error joining group:', error)
    }
  }

  const handleCreateGroup = async (memberIds: string[], groupName?: string) => {
    try {
      setCreating(true)
      
      const response = await fetch('/api/matching', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberUserIds: memberIds,
          seasonId,
          groupName,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to create group')
      }

      const data = await response.json()
      onGroupJoined?.(data.groupId)
    } catch (error) {
      console.error('Error creating group:', error)
    } finally {
      setCreating(false)
    }
  }

  const getCompatibilityColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600'
    if (score >= 0.6) return 'text-blue-600'
    if (score >= 0.4) return 'text-yellow-600'
    return 'text-gray-600'
  }

  const getCompatibilityLabel = (score: number) => {
    if (score >= 0.8) return 'Excellent'
    if (score >= 0.6) return 'Good'
    if (score >= 0.4) return 'Fair'
    return 'Low'
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Finding your perfect accountability partners...</p>
        </div>
        
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                <div className="flex gap-2">
                  <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
                  <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
                  <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (!recommendations) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <AlertCircle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-xl font-semibold mb-2">Unable to Load Recommendations</h3>
          <p className="text-muted-foreground mb-6">
            We couldn't find matching recommendations at this time.
          </p>
          <Button onClick={loadRecommendations}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Find Your Accountability Group</h2>
        <p className="text-muted-foreground">
          We've analyzed your goals and preferences to find the perfect accountability partners
        </p>
      </div>

      <Tabs defaultValue="existing" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="existing">
            Join Existing Groups ({recommendations.existingGroups.length})
          </TabsTrigger>
          <TabsTrigger value="new">
            Create New Group ({recommendations.newGroups.length})
          </TabsTrigger>
          <TabsTrigger value="matches">
            Top Matches ({recommendations.topMatches.length})
          </TabsTrigger>
        </TabsList>

        {/* Existing Groups */}
        <TabsContent value="existing" className="space-y-4">
          {recommendations.existingGroups.length > 0 ? (
            recommendations.existingGroups.map((group, index) => (
              <Card key={index} className="hover:shadow-md transition-all">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      {group.groupName}
                    </CardTitle>
                    <Badge 
                      variant="outline" 
                      className={getCompatibilityColor(group.averageCompatibility)}
                    >
                      {Math.round(group.averageCompatibility * 100)}% Match
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Members */}
                  <div>
                    <p className="text-sm font-medium mb-2">Current Members</p>
                    <div className="flex -space-x-2">
                      {group.members.map((member, idx) => (
                        <Avatar key={idx} className="border-2 border-background">
                          <AvatarFallback>
                            {member.displayName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                      ))}
                    </div>
                  </div>

                  {/* Compatibility Progress */}
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Compatibility</span>
                      <span className={getCompatibilityColor(group.averageCompatibility)}>
                        {getCompatibilityLabel(group.averageCompatibility)}
                      </span>
                    </div>
                    <Progress value={group.averageCompatibility * 100} className="h-2" />
                  </div>

                  {/* Strengths */}
                  {group.strengths.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2 flex items-center gap-1">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                        Strengths
                      </p>
                      <div className="space-y-1">
                        {group.strengths.map((strength, idx) => (
                          <p key={idx} className="text-sm text-muted-foreground">
                            • {strength}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Challenges */}
                  {group.potentialChallenges.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2 flex items-center gap-1">
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                        Considerations
                      </p>
                      <div className="space-y-1">
                        {group.potentialChallenges.map((challenge, idx) => (
                          <p key={idx} className="text-sm text-muted-foreground">
                            • {challenge}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button 
                    onClick={() => group.groupId && handleJoinGroup(group.groupId)}
                    className="w-full"
                    disabled={!group.groupId}
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Request to Join Group
                  </Button>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Existing Groups Available</h3>
                <p className="text-muted-foreground">
                  No existing groups match your criteria. Try creating a new group instead.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* New Groups */}
        <TabsContent value="new" className="space-y-4">
          {recommendations.newGroups.length > 0 ? (
            recommendations.newGroups.map((group, index) => (
              <Card key={index} className="hover:shadow-md transition-all">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="h-5 w-5" />
                    {group.groupName}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Proposed Members */}
                  <div>
                    <p className="text-sm font-medium mb-2">Proposed Members</p>
                    <div className="space-y-2">
                      {group.members.map((member, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-xs">
                                {member.displayName.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm">{member.displayName}</span>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {Math.round(member.matchScore * 100)}%
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Average Compatibility */}
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Group Compatibility</span>
                      <span className={getCompatibilityColor(group.averageCompatibility)}>
                        {getCompatibilityLabel(group.averageCompatibility)}
                      </span>
                    </div>
                    <Progress value={group.averageCompatibility * 100} className="h-2" />
                  </div>

                  {/* Strengths */}
                  {group.strengths.length > 0 && (
                    <div>
                      <p className="text-sm font-medium mb-2 flex items-center gap-1">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                        Group Strengths
                      </p>
                      <div className="space-y-1">
                        {group.strengths.map((strength, idx) => (
                          <p key={idx} className="text-sm text-muted-foreground">
                            • {strength}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button 
                    onClick={() => handleCreateGroup(
                      group.members.filter(m => m.userId !== session?.user?.id).map(m => m.userId),
                      group.groupName
                    )}
                    className="w-full"
                    disabled={creating}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {creating ? 'Creating...' : 'Create This Group'}
                  </Button>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Plus className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Group Recommendations</h3>
                <p className="text-muted-foreground">
                  We couldn't find enough compatible users to suggest new groups at this time.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Top Matches */}
        <TabsContent value="matches" className="space-y-4">
          {recommendations.topMatches.length > 0 ? (
            <div className="grid gap-4">
              {recommendations.topMatches.map((match, index) => (
                <Card key={index} className="hover:shadow-md transition-all">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback>
                            {match.displayName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold">{match.displayName}</p>
                          <p className="text-sm text-muted-foreground">
                            Potential accountability partner
                          </p>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <Badge 
                          variant="outline" 
                          className={getCompatibilityColor(match.compatibilityScore)}
                        >
                          {Math.round(match.compatibilityScore * 100)}% Match
                        </Badge>
                        <div className="flex items-center gap-1 mt-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-3 w-3 ${
                                star <= match.compatibilityScore * 5
                                  ? 'fill-yellow-400 text-yellow-400'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Target className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Matches Found</h3>
                <p className="text-muted-foreground">
                  We couldn't find compatible users for individual matching at this time.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}