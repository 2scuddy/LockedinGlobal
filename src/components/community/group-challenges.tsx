"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { GroupChallenge } from "@/lib/community/service"
import {
  Trophy,
  Users,
  Clock,
  Target,
  Calendar,
  Medal,
  Crown,
  Plus,
  TrendingUp,
  Gift,
  Flame,
  Zap,
  CheckCircle2
} from "lucide-react"

interface GroupChallengesProps {
  groupId: string
  className?: string
}

export function GroupChallenges({ groupId, className }: GroupChallengesProps) {
  const { data: session } = useSession()
  const [challenges, setChallenges] = useState<GroupChallenge[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [activeTab, setActiveTab] = useState('active')
  const [newChallenge, setNewChallenge] = useState({
    title: '',
    description: '',
    type: 'STREAK' as const,
    targetValue: 7,
    duration: 7,
    prize: ''
  })

  useEffect(() => {
    loadChallenges()
  }, [groupId, activeTab])

  const loadChallenges = async () => {
    try {
      setLoading(true)
      
      const status = activeTab === 'active' ? 'ACTIVE' : activeTab === 'completed' ? 'COMPLETED' : undefined
      const response = await fetch(`/api/community/challenges?groupId=${groupId}&status=${status}`)
      
      if (response.ok) {
        const data = await response.json()
        setChallenges(data.challenges)
      } else {
        // Mock data for demonstration
        const mockChallenges: GroupChallenge[] = [
          {
            id: 'challenge-1',
            groupId,
            title: '30-Day Check-in Streak',
            description: 'Can you maintain a perfect check-in streak for 30 days? Let\'s see who has the most consistency!',
            type: 'STREAK',
            targetValue: 30,
            startDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
            endDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
            prize: 'Winner gets a $50 Amazon gift card!',
            status: 'ACTIVE',
            createdBy: 'user-1',
            creatorName: 'Sarah Johnson',
            participants: [
              { userId: 'user-1', userName: 'Sarah Johnson', joinedAt: new Date(), currentProgress: 25, isCompleted: false, rank: 1 },
              { userId: 'user-2', userName: 'Mike Chen', joinedAt: new Date(), currentProgress: 23, isCompleted: false, rank: 2 },
              { userId: 'user-3', userName: 'Emma Davis', joinedAt: new Date(), currentProgress: 20, isCompleted: false, rank: 3 }
            ]
          },
          {
            id: 'challenge-2',
            groupId,
            title: 'Goal Completion Sprint',
            description: 'Complete at least 2 goals within the next 14 days. Perfect for those looking to boost their productivity!',
            type: 'GOAL_COMPLETION',
            targetValue: 2,
            startDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
            endDate: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000),
            status: 'ACTIVE',
            createdBy: 'user-2',
            creatorName: 'Mike Chen',
            participants: [
              { userId: 'user-2', userName: 'Mike Chen', joinedAt: new Date(), currentProgress: 1, isCompleted: false, rank: 1 },
              { userId: 'user-1', userName: 'Sarah Johnson', joinedAt: new Date(), currentProgress: 1, isCompleted: false, rank: 1 },
              { userId: 'user-4', userName: 'Alex Wilson', joinedAt: new Date(), currentProgress: 0, isCompleted: false, rank: 3 }
            ]
          }
        ]
        
        if (activeTab === 'completed') {
          setChallenges([
            {
              id: 'challenge-3',
              groupId,
              title: 'Weekly Check-in Challenge',
              description: 'Complete 7 check-ins in one week.',
              type: 'CHECK_IN_COUNT',
              targetValue: 7,
              startDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
              endDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
              status: 'COMPLETED',
              createdBy: 'user-3',
              creatorName: 'Emma Davis',
              winner: 'user-1',
              winnerName: 'Sarah Johnson',
              participants: [
                { userId: 'user-1', userName: 'Sarah Johnson', joinedAt: new Date(), currentProgress: 7, isCompleted: true, rank: 1 },
                { userId: 'user-2', userName: 'Mike Chen', joinedAt: new Date(), currentProgress: 6, isCompleted: false, rank: 2 }
              ]
            }
          ])
        } else {
          setChallenges(mockChallenges)
        }
      }
    } catch (error) {
      console.error('Error loading challenges:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateChallenge = async () => {
    try {
      const endDate = new Date()
      endDate.setDate(endDate.getDate() + newChallenge.duration)

      const response = await fetch('/api/community/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupId,
          ...newChallenge,
          startDate: new Date(),
          endDate
        })
      })

      if (response.ok) {
        setShowCreateForm(false)
        setNewChallenge({
          title: '',
          description: '',
          type: 'STREAK',
          targetValue: 7,
          duration: 7,
          prize: ''
        })
        loadChallenges()
      }
    } catch (error) {
      console.error('Error creating challenge:', error)
    }
  }

  const handleJoinChallenge = async (challengeId: string) => {
    try {
      const response = await fetch('/api/community/challenges/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId })
      })

      if (response.ok) {
        loadChallenges()
      }
    } catch (error) {
      console.error('Error joining challenge:', error)
    }
  }

  const getChallengeTypeIcon = (type: string) => {
    switch (type) {
      case 'STREAK': return <Flame className="h-4 w-4" />
      case 'GOAL_COMPLETION': return <Target className="h-4 w-4" />
      case 'CHECK_IN_COUNT': return <CheckCircle2 className="h-4 w-4" />
      default: return <Trophy className="h-4 w-4" />
    }
  }

  const getChallengeTypeColor = (type: string) => {
    switch (type) {
      case 'STREAK': return 'bg-orange-100 text-orange-700'
      case 'GOAL_COMPLETION': return 'bg-blue-100 text-blue-700'
      case 'CHECK_IN_COUNT': return 'bg-green-100 text-green-700'
      default: return 'bg-purple-100 text-purple-700'
    }
  }

  const formatTimeRemaining = (endDate: Date) => {
    const now = new Date()
    const diffInHours = Math.floor((endDate.getTime() - now.getTime()) / (1000 * 60 * 60))
    
    if (diffInHours < 0) return 'Ended'
    if (diffInHours < 24) return `${diffInHours}h left`
    const diffInDays = Math.floor(diffInHours / 24)
    return `${diffInDays}d left`
  }

  const getUserProgress = (challenge: GroupChallenge) => {
    return challenge.participants.find(p => p.userId === session?.user?.id)
  }

  const isUserParticipating = (challenge: GroupChallenge) => {
    return challenge.participants.some(p => p.userId === session?.user?.id)
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Group Challenges</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse border rounded-lg p-4">
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-full"></div>
                  <div className="h-2 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Group Challenges
          </CardTitle>
          <Button 
            onClick={() => setShowCreateForm(true)}
            size="sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Challenge
          </Button>
        </div>
      </CardHeader>
      
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="active">
              Active ({challenges.filter(c => c.status === 'ACTIVE').length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completed
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {challenges.filter(c => c.status === 'ACTIVE').length > 0 ? (
              challenges.filter(c => c.status === 'ACTIVE').map((challenge) => {
                const userProgress = getUserProgress(challenge)
                const isParticipating = isUserParticipating(challenge)
                
                return (
                  <div key={challenge.id} className="border rounded-lg p-4 space-y-4">
                    {/* Challenge Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold">{challenge.title}</h3>
                          <Badge variant="outline" className={getChallengeTypeColor(challenge.type)}>
                            {getChallengeTypeIcon(challenge.type)}
                            {challenge.type.replace('_', ' ')}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{challenge.description}</p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {challenge.participants.length} participants
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatTimeRemaining(challenge.endDate)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Target className="h-3 w-3" />
                            Target: {challenge.targetValue}
                          </span>
                        </div>
                      </div>
                      
                      {!isParticipating && (
                        <Button 
                          onClick={() => handleJoinChallenge(challenge.id)}
                          size="sm"
                        >
                          Join Challenge
                        </Button>
                      )}
                    </div>

                    {/* Prize */}
                    {challenge.prize && (
                      <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <Gift className="h-4 w-4 text-yellow-600" />
                        <span className="text-sm text-yellow-800">{challenge.prize}</span>
                      </div>
                    )}

                    {/* User Progress */}
                    {userProgress && (
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">Your Progress</span>
                          <Badge variant="outline" className="text-blue-700">
                            Rank #{userProgress.rank}
                          </Badge>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>{userProgress.currentProgress}/{challenge.targetValue}</span>
                            <span>{Math.round((userProgress.currentProgress / challenge.targetValue) * 100)}%</span>
                          </div>
                          <Progress 
                            value={(userProgress.currentProgress / challenge.targetValue) * 100} 
                            className="h-2"
                          />
                        </div>
                      </div>
                    )}

                    {/* Leaderboard */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium">Leaderboard</h4>
                      <div className="space-y-2">
                        {challenge.participants.slice(0, 5).map((participant, index) => (
                          <div key={participant.userId} className="flex items-center justify-between p-2 rounded border">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center justify-center w-6 h-6">
                                {index === 0 && <Crown className="h-4 w-4 text-yellow-500" />}
                                {index === 1 && <Medal className="h-4 w-4 text-gray-400" />}
                                {index === 2 && <Medal className="h-4 w-4 text-orange-500" />}
                                {index > 2 && <span className="text-xs font-bold">#{index + 1}</span>}
                              </div>
                              <Avatar className="w-6 h-6">
                                <AvatarFallback className="text-xs">
                                  {participant.userName.charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-sm font-medium">{participant.userName}</span>
                              {participant.userId === session?.user?.id && (
                                <Badge variant="outline" className="text-xs">You</Badge>
                              )}
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-bold">{participant.currentProgress}</div>
                              <div className="text-xs text-muted-foreground">
                                {Math.round((participant.currentProgress / challenge.targetValue) * 100)}%
                              </div>
                            </div>
                          </div>
                        ))}
                        
                        {challenge.participants.length > 5 && (
                          <div className="text-center">
                            <Button variant="ghost" size="sm">
                              View All {challenge.participants.length} Participants
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="text-center py-12">
                <Trophy className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Active Challenges</h3>
                <p className="text-muted-foreground mb-4">
                  Create the first challenge to get your group motivated!
                </p>
                <Button onClick={() => setShowCreateForm(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Challenge
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {challenges.filter(c => c.status === 'COMPLETED').length > 0 ? (
              challenges.filter(c => c.status === 'COMPLETED').map((challenge) => (
                <div key={challenge.id} className="border rounded-lg p-4 space-y-4 opacity-75">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold">{challenge.title}</h3>
                        <Badge variant="outline" className="bg-green-100 text-green-700">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Completed
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{challenge.description}</p>
                      {challenge.winner && (
                        <div className="flex items-center gap-2 text-sm">
                          <Crown className="h-4 w-4 text-yellow-500" />
                          <span className="font-medium">Winner: {challenge.winnerName}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <Medal className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Completed Challenges</h3>
                <p className="text-muted-foreground">
                  Completed challenges will appear here.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Create Challenge Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h3 className="text-lg font-semibold mb-4">Create New Challenge</h3>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Challenge Title</Label>
                  <Input
                    id="title"
                    value={newChallenge.title}
                    onChange={(e) => setNewChallenge(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="30-Day Consistency Challenge"
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={newChallenge.description}
                    onChange={(e) => setNewChallenge(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe what participants need to do..."
                  />
                </div>

                <div>
                  <Label htmlFor="type">Challenge Type</Label>
                  <Select
                    value={newChallenge.type}
                    onValueChange={(value: any) => setNewChallenge(prev => ({ ...prev, type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="STREAK">Streak Challenge</SelectItem>
                      <SelectItem value="GOAL_COMPLETION">Goal Completion</SelectItem>
                      <SelectItem value="CHECK_IN_COUNT">Check-in Count</SelectItem>
                      <SelectItem value="CUSTOM">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="targetValue">Target Value</Label>
                    <Input
                      id="targetValue"
                      type="number"
                      value={newChallenge.targetValue}
                      onChange={(e) => setNewChallenge(prev => ({ ...prev, targetValue: parseInt(e.target.value) }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="duration">Duration (days)</Label>
                    <Input
                      id="duration"
                      type="number"
                      value={newChallenge.duration}
                      onChange={(e) => setNewChallenge(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="prize">Prize (Optional)</Label>
                  <Input
                    id="prize"
                    value={newChallenge.prize}
                    onChange={(e) => setNewChallenge(prev => ({ ...prev, prize: e.target.value }))}
                    placeholder="$50 gift card, special recognition, etc."
                  />
                </div>
              </div>

              <div className="flex gap-2 mt-6">
                <Button onClick={handleCreateChallenge} className="flex-1">
                  Create Challenge
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowCreateForm(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}