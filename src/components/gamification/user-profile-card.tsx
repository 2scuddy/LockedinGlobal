"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { UserStats } from "@/lib/gamification/engine"
import {
  Star,
  Trophy,
  Target,
  Flame,
  Award,
  TrendingUp,
  Calendar,
  Users,
  Crown,
  Zap
} from "lucide-react"

interface UserProfileCardProps {
  userId?: string
  showActions?: boolean
  className?: string
}

export function UserProfileCard({ userId, showActions = true, className }: UserProfileCardProps) {
  const { data: session } = useSession()
  const [userStats, setUserStats] = useState<UserStats | null>(null)
  const [loading, setLoading] = useState(true)
  
  const targetUserId = userId || session?.user?.id
  const isOwnProfile = targetUserId === session?.user?.id

  useEffect(() => {
    if (targetUserId) {
      loadUserStats()
    }
  }, [targetUserId])

  const loadUserStats = async () => {
    try {
      setLoading(true)
      
      const response = await fetch(`/api/gamification/stats?userId=${targetUserId}`)
      if (response.ok) {
        const data = await response.json()
        setUserStats(data.stats)
      } else {
        // Mock data for demonstration
        const mockStats: UserStats = {
          userId: targetUserId!,
          totalPoints: 12540,
          level: 15,
          experiencePoints: 12540,
          experienceToNextLevel: 860,
          streak: 23,
          longestStreak: 45,
          goalsCompleted: 8,
          tasksCompleted: 156,
          milestonesCompleted: 12,
          checkInsCount: 89,
          badgesEarned: 14,
          challengesWon: 3,
          rank: 42
        }
        setUserStats(mockStats)
      }
    } catch (error) {
      console.error('Error loading user stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const getLevelTitle = (level: number) => {
    if (level >= 50) return "Legendary Master"
    if (level >= 40) return "Epic Champion"
    if (level >= 30) return "Master Achiever"
    if (level >= 20) return "Expert Performer"
    if (level >= 15) return "Advanced User"
    if (level >= 10) return "Experienced Member"
    if (level >= 5) return "Active Participant"
    return "Beginner"
  }

  const getLevelColor = (level: number) => {
    if (level >= 50) return "text-yellow-500"
    if (level >= 40) return "text-purple-500"
    if (level >= 30) return "text-blue-500"
    if (level >= 20) return "text-green-500"
    if (level >= 10) return "text-orange-500"
    return "text-gray-500"
  }

  const getStreakEmoji = (streak: number) => {
    if (streak >= 100) return "🏆"
    if (streak >= 50) return "🔥"
    if (streak >= 30) return "⚡"
    if (streak >= 14) return "💪"
    if (streak >= 7) return "🎯"
    if (streak >= 3) return "⭐"
    return "🌱"
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-gray-200 rounded-full"></div>
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-3 bg-gray-200 rounded w-full"></div>
              <div className="h-6 bg-gray-200 rounded w-full"></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="h-12 bg-gray-200 rounded"></div>
              <div className="h-12 bg-gray-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!userStats) {
    return (
      <Card className={className}>
        <CardContent className="p-6 text-center">
          <p className="text-muted-foreground">Unable to load user stats</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-4">
        <div className="flex items-start gap-4">
          {/* Avatar */}
          <div className="relative">
            <Avatar className="w-16 h-16">
              <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white text-lg font-bold">
                {session?.user?.email?.charAt(0).toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            
            {/* Level Badge */}
            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-white border-2 border-white rounded-full flex items-center justify-center shadow-lg">
              <span className={`text-sm font-bold ${getLevelColor(userStats.level)}`}>
                {userStats.level}
              </span>
            </div>
          </div>

          {/* User Info */}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-xl font-bold">
                {isOwnProfile ? 'Your Profile' : 'User Profile'}
              </h3>
              {userStats.rank <= 10 && (
                <Crown className="h-5 w-5 text-yellow-500" />
              )}
            </div>
            
            <Badge variant="outline" className={`mb-2 ${getLevelColor(userStats.level)}`}>
              {getLevelTitle(userStats.level)}
            </Badge>
            
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Trophy className="h-4 w-4" />
                Rank #{userStats.rank}
              </span>
              <span className="flex items-center gap-1">
                <Star className="h-4 w-4" />
                {userStats.totalPoints.toLocaleString()} pts
              </span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Level Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Level {userStats.level} Progress
            </span>
            <span className="text-muted-foreground">
              {userStats.experienceToNextLevel} XP to level {userStats.level + 1}
            </span>
          </div>
          <Progress 
            value={100 - (userStats.experienceToNextLevel / (userStats.experiencePoints + userStats.experienceToNextLevel)) * 100} 
            className="h-3"
          />
        </div>

        {/* Key Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          {/* Streak */}
          <div className="text-center p-3 bg-gradient-to-br from-orange-50 to-red-50 rounded-lg border border-orange-200">
            <div className="text-2xl mb-1">{getStreakEmoji(userStats.streak)}</div>
            <div className="text-2xl font-bold text-orange-600">{userStats.streak}</div>
            <div className="text-xs text-muted-foreground">Day Streak</div>
            <div className="text-xs text-orange-600 mt-1">
              Best: {userStats.longestStreak} days
            </div>
          </div>

          {/* Goals */}
          <div className="text-center p-3 bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg border border-green-200">
            <div className="text-2xl mb-1">🎯</div>
            <div className="text-2xl font-bold text-green-600">{userStats.goalsCompleted}</div>
            <div className="text-xs text-muted-foreground">Goals Done</div>
            <div className="text-xs text-green-600 mt-1">
              {userStats.tasksCompleted} tasks
            </div>
          </div>

          {/* Badges */}
          <div className="text-center p-3 bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg border border-purple-200">
            <div className="text-2xl mb-1">🏆</div>
            <div className="text-2xl font-bold text-purple-600">{userStats.badgesEarned}</div>
            <div className="text-xs text-muted-foreground">Badges</div>
            <div className="text-xs text-purple-600 mt-1">
              {userStats.challengesWon} challenges won
            </div>
          </div>

          {/* Check-ins */}
          <div className="text-center p-3 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg border border-blue-200">
            <div className="text-2xl mb-1">📅</div>
            <div className="text-2xl font-bold text-blue-600">{userStats.checkInsCount}</div>
            <div className="text-xs text-muted-foreground">Check-ins</div>
            <div className="text-xs text-blue-600 mt-1">
              {userStats.milestonesCompleted} milestones
            </div>
          </div>
        </div>

        {/* Achievement Highlights */}
        <div className="space-y-2">
          <h4 className="text-sm font-semibold flex items-center gap-2">
            <Award className="h-4 w-4" />
            Recent Achievements
          </h4>
          
          <div className="space-y-2">
            {userStats.streak >= 30 && (
              <div className="flex items-center gap-3 p-2 bg-orange-50 border border-orange-200 rounded-lg">
                <div className="text-xl">🔥</div>
                <div className="flex-1">
                  <div className="text-sm font-medium">Month Master</div>
                  <div className="text-xs text-muted-foreground">30+ day streak achieved!</div>
                </div>
                <Badge variant="outline" className="text-orange-700">+500 pts</Badge>
              </div>
            )}
            
            {userStats.goalsCompleted >= 5 && (
              <div className="flex items-center gap-3 p-2 bg-green-50 border border-green-200 rounded-lg">
                <div className="text-xl">⭐</div>
                <div className="flex-1">
                  <div className="text-sm font-medium">Achiever</div>
                  <div className="text-xs text-muted-foreground">Completed 5 goals</div>
                </div>
                <Badge variant="outline" className="text-green-700">+1000 pts</Badge>
              </div>
            )}
            
            {userStats.level >= 15 && (
              <div className="flex items-center gap-3 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="text-xl">💎</div>
                <div className="flex-1">
                  <div className="text-sm font-medium">Advanced User</div>
                  <div className="text-xs text-muted-foreground">Reached level 15</div>
                </div>
                <Badge variant="outline" className="text-blue-700">Level Up!</Badge>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        {showActions && isOwnProfile && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1">
              <Award className="h-4 w-4 mr-2" />
              View Badges
            </Button>
            <Button variant="outline" size="sm" className="flex-1">
              <TrendingUp className="h-4 w-4 mr-2" />
              Leaderboard
            </Button>
          </div>
        )}

        {/* Motivational Message */}
        <div className="text-center p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border">
          <div className="text-sm font-medium text-blue-900 mb-1">
            {userStats.streak >= 30 
              ? "You're on fire! Keep that streak alive! 🔥"
              : userStats.streak >= 7
              ? "Great consistency! You're building amazing habits! 💪"
              : "Every check-in counts! Keep building momentum! 🌟"
            }
          </div>
          <div className="text-xs text-blue-700">
            Next milestone: {userStats.experienceToNextLevel} XP to level {userStats.level + 1}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}