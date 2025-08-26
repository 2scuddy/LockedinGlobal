"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LeaderboardEntry } from "@/lib/gamification/engine"
import {
  Trophy,
  Medal,
  Award,
  TrendingUp,
  TrendingDown,
  Minus,
  Crown,
  Star,
  Flame,
  Target,
  Users,
  RefreshCw
} from "lucide-react"

interface LeaderboardProps {
  groupId?: string
  seasonId?: string
  className?: string
}

export function Leaderboard({ groupId, seasonId, className }: LeaderboardProps) {
  const { data: session } = useSession()
  const [globalLeaderboard, setGlobalLeaderboard] = useState<LeaderboardEntry[]>([])
  const [groupLeaderboard, setGroupLeaderboard] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState('global')

  useEffect(() => {
    loadLeaderboards()
  }, [groupId, seasonId])

  const loadLeaderboards = async () => {
    try {
      setLoading(true)
      
      // Load global leaderboard
      const globalResponse = await fetch('/api/gamification/leaderboard?type=global')
      if (globalResponse.ok) {
        const globalData = await globalResponse.json()
        setGlobalLeaderboard(globalData.leaderboard)
      }

      // Load group leaderboard if groupId provided
      if (groupId && seasonId) {
        const groupResponse = await fetch(`/api/gamification/leaderboard?type=group&groupId=${groupId}&seasonId=${seasonId}`)
        if (groupResponse.ok) {
          const groupData = await groupResponse.json()
          setGroupLeaderboard(groupData.leaderboard)
        }
      }
    } catch (error) {
      console.error('Error loading leaderboards:', error)
      
      // Mock data for demonstration
      const mockData: LeaderboardEntry[] = [
        {
          userId: 'user-1',
          displayName: 'Sarah Johnson',
          points: 15420,
          level: 12,
          rank: 1,
          streak: 45,
          badges: 18,
          change: 2
        },
        {
          userId: 'user-2',
          displayName: 'Mike Chen',
          points: 14850,
          level: 11,
          rank: 2,
          streak: 32,
          badges: 15,
          change: -1
        },
        {
          userId: 'user-3',
          displayName: 'Emma Davis',
          points: 13750,
          level: 11,
          rank: 3,
          streak: 28,
          badges: 12,
          change: 1
        },
        {
          userId: session?.user?.id || 'current-user',
          displayName: 'You',
          points: 8420,
          level: 8,
          rank: 12,
          streak: 15,
          badges: 8,
          change: 3
        }
      ]
      
      setGlobalLeaderboard(mockData)
      if (groupId) setGroupLeaderboard(mockData.slice(0, 3))
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadLeaderboards()
    setRefreshing(false)
  }

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Crown className="h-5 w-5 text-yellow-500" />
      case 2: return <Medal className="h-5 w-5 text-gray-400" />
      case 3: return <Award className="h-5 w-5 text-orange-500" />
      default: return <span className="text-sm font-bold text-muted-foreground">#{rank}</span>
    }
  }

  const getRankBadgeColor = (rank: number) => {
    switch (rank) {
      case 1: return 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-white'
      case 2: return 'bg-gradient-to-r from-gray-300 to-gray-500 text-white'
      case 3: return 'bg-gradient-to-r from-orange-400 to-orange-600 text-white'
      default: return 'bg-muted text-muted-foreground'
    }
  }

  const getChangeIcon = (change: number) => {
    if (change > 0) return <TrendingUp className="h-4 w-4 text-green-500" />
    if (change < 0) return <TrendingDown className="h-4 w-4 text-red-500" />
    return <Minus className="h-4 w-4 text-gray-400" />
  }

  const renderLeaderboardEntry = (entry: LeaderboardEntry, index: number, isCurrentUser: boolean = false) => (
    <div
      key={entry.userId}
      className={`flex items-center gap-4 p-4 rounded-lg border transition-all hover:shadow-md ${
        isCurrentUser ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'
      }`}
    >
      {/* Rank */}
      <div className="flex items-center justify-center w-12">
        {entry.rank <= 3 ? (
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${getRankBadgeColor(entry.rank)}`}>
            {getRankIcon(entry.rank)}
          </div>
        ) : (
          getRankIcon(entry.rank)
        )}
      </div>

      {/* Avatar */}
      <Avatar className="w-12 h-12">
        <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white font-semibold">
          {entry.displayName.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>

      {/* User Info */}
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold">{entry.displayName}</h3>
          {isCurrentUser && (
            <Badge variant="outline" className="text-xs">You</Badge>
          )}
          {entry.rank <= 3 && (
            <Badge className={getRankBadgeColor(entry.rank)}>
              Top {entry.rank}
            </Badge>
          )}
        </div>
        
        <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Star className="h-3 w-3" />
            Level {entry.level}
          </span>
          <span className="flex items-center gap-1">
            <Flame className="h-3 w-3" />
            {entry.streak} day streak
          </span>
          <span className="flex items-center gap-1">
            <Award className="h-3 w-3" />
            {entry.badges} badges
          </span>
        </div>
      </div>

      {/* Points & Change */}
      <div className="text-right">
        <div className="text-lg font-bold text-primary">
          {entry.points.toLocaleString()}
        </div>
        <div className="text-xs text-muted-foreground">points</div>
        
        {entry.change !== 0 && (
          <div className="flex items-center gap-1 mt-1 text-xs">
            {getChangeIcon(entry.change)}
            <span className={entry.change > 0 ? 'text-green-500' : 'text-red-500'}>
              {Math.abs(entry.change)}
            </span>
          </div>
        )}
      </div>
    </div>
  )

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Leaderboard</CardTitle>
            <RefreshCw className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse flex items-center gap-4 p-4">
                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
                <div className="w-16 h-8 bg-gray-200 rounded"></div>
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
            Leaderboard
          </CardTitle>
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="global" className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Global
            </TabsTrigger>
            <TabsTrigger value="group" className="flex items-center gap-2" disabled={!groupId}>
              <Users className="h-4 w-4" />
              Group
              {!groupId && <span className="text-xs">(Join a group)</span>}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="global" className="space-y-4 mt-6">
            {globalLeaderboard.length > 0 ? (
              <div className="space-y-2">
                {globalLeaderboard.map((entry, index) => 
                  renderLeaderboardEntry(
                    entry, 
                    index, 
                    entry.userId === session?.user?.id
                  )
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No leaderboard data available</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="group" className="space-y-4 mt-6">
            {groupLeaderboard.length > 0 ? (
              <div className="space-y-2">
                {groupLeaderboard.map((entry, index) => 
                  renderLeaderboardEntry(
                    entry, 
                    index, 
                    entry.userId === session?.user?.id
                  )
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  {groupId ? 'No group leaderboard data available' : 'Join a group to see group rankings'}
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Current User Summary */}
        {session?.user && (
          <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border">
            <h4 className="font-semibold mb-2">Your Performance</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center">
                <div className="text-lg font-bold text-blue-600">
                  #{globalLeaderboard.find(e => e.userId === session.user?.id)?.rank || '--'}
                </div>
                <div className="text-xs text-muted-foreground">Global Rank</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-green-600">
                  {globalLeaderboard.find(e => e.userId === session.user?.id)?.points.toLocaleString() || '0'}
                </div>
                <div className="text-xs text-muted-foreground">Points</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-purple-600">
                  {globalLeaderboard.find(e => e.userId === session.user?.id)?.level || '1'}
                </div>
                <div className="text-xs text-muted-foreground">Level</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-orange-600">
                  {globalLeaderboard.find(e => e.userId === session.user?.id)?.badges || '0'}
                </div>
                <div className="text-xs text-muted-foreground">Badges</div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}