"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge as BadgeType, BADGE_DEFINITIONS } from "@/lib/gamification/engine"
import {
  Award,
  Lock,
  Star,
  Trophy,
  Users,
  Target,
  Flame,
  Crown,
  RefreshCw,
  Info
} from "lucide-react"

interface UserBadge extends BadgeType {
  isEarned: boolean
  earnedAt?: Date
  progress?: number
  nextMilestone?: number
}

interface BadgeCollectionProps {
  userId?: string
  className?: string
}

export function BadgeCollection({ userId, className }: BadgeCollectionProps) {
  const { data: session } = useSession()
  const [badges, setBadges] = useState<UserBadge[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  const targetUserId = userId || session?.user?.id

  useEffect(() => {
    if (targetUserId) {
      loadBadges()
    }
  }, [targetUserId])

  const loadBadges = async () => {
    try {
      setLoading(true)
      
      const response = await fetch(`/api/gamification/badges?userId=${targetUserId}`)
      if (response.ok) {
        const data = await response.json()
        setBadges(data.badges)
      } else {
        // Mock data for demonstration
        const mockBadges = Object.values(BADGE_DEFINITIONS).flat().map((badge, index) => ({
          ...badge,
          requirements: [{ type: badge.criteria.type, value: badge.criteria.threshold }], // Convert criteria to requirements format
          isEarned: index < 5, // First 5 badges are earned
          earnedAt: index < 5 ? new Date(Date.now() - (index * 7 * 24 * 60 * 60 * 1000)) : undefined,
          progress: index < 5 ? 100 : Math.random() * 80,
          nextMilestone: index >= 5 ? badge.criteria.threshold : undefined
        }))
        
        setBadges(mockBadges as UserBadge[])
      }
    } catch (error) {
      console.error('Error loading badges:', error)
    } finally {
      setLoading(false)
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'STREAK': return <Flame className="h-4 w-4" />
      case 'GOALS': return <Target className="h-4 w-4" />
      case 'COMMUNITY': return <Users className="h-4 w-4" />
      case 'MILESTONE': return <Trophy className="h-4 w-4" />
      case 'SPECIAL': return <Crown className="h-4 w-4" />
      default: return <Award className="h-4 w-4" />
    }
  }

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'COMMON': return 'border-gray-300 bg-gray-50'
      case 'UNCOMMON': return 'border-green-300 bg-green-50'
      case 'RARE': return 'border-blue-300 bg-blue-50'
      case 'EPIC': return 'border-purple-300 bg-purple-50'
      case 'LEGENDARY': return 'border-yellow-300 bg-yellow-50'
      default: return 'border-gray-300 bg-gray-50'
    }
  }

  const getRarityTextColor = (rarity: string) => {
    switch (rarity) {
      case 'COMMON': return 'text-gray-700'
      case 'UNCOMMON': return 'text-green-700'
      case 'RARE': return 'text-blue-700'
      case 'EPIC': return 'text-purple-700'
      case 'LEGENDARY': return 'text-yellow-700'
      default: return 'text-gray-700'
    }
  }

  const categories = ['all', ...Array.from(new Set(Object.values(BADGE_DEFINITIONS).flat().map(b => b.category)))]
  const filteredBadges = selectedCategory === 'all' 
    ? badges 
    : badges.filter(b => b.category === selectedCategory)

  const earnedBadges = filteredBadges.filter(b => b.isEarned)
  const availableBadges = filteredBadges.filter(b => !b.isEarned)

  const totalEarned = badges.filter(b => b.isEarned).length
  const totalAvailable = badges.length

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-5 w-5" />
            Badge Collection
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="w-full aspect-square bg-gray-200 rounded-lg mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4 mx-auto"></div>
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
            <Award className="h-5 w-5" />
            Badge Collection
          </CardTitle>
          <div className="text-sm text-muted-foreground">
            {totalEarned}/{totalAvailable} earned
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Collection Progress</span>
            <span>{Math.round((totalEarned / totalAvailable) * 100)}%</span>
          </div>
          <Progress value={(totalEarned / totalAvailable) * 100} className="h-2" />
        </div>
      </CardHeader>
      
      <CardContent>
        <Tabs defaultValue="earned" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="earned">
              Earned ({earnedBadges.length})
            </TabsTrigger>
            <TabsTrigger value="available">
              Available ({availableBadges.length})
            </TabsTrigger>
          </TabsList>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className="flex items-center gap-1"
              >
                {category !== 'all' && getCategoryIcon(category)}
                {category === 'all' ? 'All' : category.toLowerCase().replace('_', ' ')}
              </Button>
            ))}
          </div>

          <TabsContent value="earned" className="space-y-4">
            {earnedBadges.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {earnedBadges.map((badge) => (
                  <div
                    key={badge.id}
                    className={`relative p-4 rounded-lg border-2 ${getRarityColor(badge.rarity)} hover:shadow-md transition-all cursor-pointer group`}
                  >
                    {/* Badge Icon */}
                    <div className="text-center mb-3">
                      <div className="text-4xl mb-2">{badge.icon}</div>
                      <h3 className="font-semibold text-sm">{badge.name}</h3>
                      <Badge variant="outline" className={`text-xs ${getRarityTextColor(badge.rarity)}`}>
                        {badge.rarity}
                      </Badge>
                    </div>

                    {/* Points */}
                    <div className="text-center">
                      <div className="text-xs text-muted-foreground mb-1">
                        +{badge.points} points
                      </div>
                      {badge.earnedAt && (
                        <div className="text-xs text-green-600">
                          Earned {badge.earnedAt.toLocaleDateString()}
                        </div>
                      )}
                    </div>

                    {/* Hover Tooltip */}
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 whitespace-nowrap">
                      {badge.description}
                    </div>

                    {/* Earned Indicator */}
                    <div className="absolute top-2 right-2">
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                        <Award className="h-3 w-3 text-white" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Award className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Badges Earned Yet</h3>
                <p className="text-muted-foreground">
                  Complete your first check-in or task to start earning badges!
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="available" className="space-y-4">
            {availableBadges.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {availableBadges.map((badge) => (
                  <div
                    key={badge.id}
                    className={`relative p-4 rounded-lg border-2 ${getRarityColor(badge.rarity)} opacity-75 hover:opacity-90 hover:shadow-md transition-all cursor-pointer group`}
                  >
                    {/* Badge Icon (Grayed out) */}
                    <div className="text-center mb-3 filter grayscale">
                      <div className="text-4xl mb-2">{badge.icon}</div>
                      <h3 className="font-semibold text-sm">{badge.name}</h3>
                      <Badge variant="outline" className={`text-xs ${getRarityTextColor(badge.rarity)}`}>
                        {badge.rarity}
                      </Badge>
                    </div>

                    {/* Progress */}
                    {badge.progress !== undefined && badge.nextMilestone && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span>Progress</span>
                          <span>{Math.round(badge.progress)}%</span>
                        </div>
                        <Progress value={badge.progress} className="h-1" />
                        <div className="text-xs text-muted-foreground text-center">
                          {badge.nextMilestone - Math.round((badge.progress / 100) * badge.nextMilestone)} more to go
                        </div>
                      </div>
                    )}

                    {/* Points */}
                    <div className="text-center mt-2">
                      <div className="text-xs text-muted-foreground">
                        +{badge.points} points
                      </div>
                    </div>

                    {/* Hover Tooltip */}
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 max-w-48 text-center">
                      <div className="font-semibold mb-1">{badge.description}</div>
                      {badge.requirements.map((req, idx) => (
                        <div key={idx} className="text-gray-300">
                          {req.type.replace('_', ' ')}: {req.value}
                        </div>
                      ))}
                    </div>

                    {/* Lock Indicator */}
                    <div className="absolute top-2 right-2">
                      <div className="w-6 h-6 bg-gray-400 rounded-full flex items-center justify-center">
                        <Lock className="h-3 w-3 text-white" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Trophy className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">All Badges Earned!</h3>
                <p className="text-muted-foreground">
                  Congratulations! You've collected all available badges in this category.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Statistics */}
        <div className="mt-6 p-4 bg-muted rounded-lg">
          <h4 className="font-semibold mb-3 flex items-center gap-2">
            <Info className="h-4 w-4" />
            Collection Stats
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="text-center">
              <div className="text-lg font-bold text-blue-600">
                {badges.filter(b => b.rarity === 'LEGENDARY' && b.isEarned).length}
              </div>
              <div className="text-xs text-muted-foreground">Legendary</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-purple-600">
                {badges.filter(b => b.rarity === 'EPIC' && b.isEarned).length}
              </div>
              <div className="text-xs text-muted-foreground">Epic</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-green-600">
                {badges.filter(b => b.isEarned).reduce((sum, b) => sum + b.points, 0)}
              </div>
              <div className="text-xs text-muted-foreground">Badge Points</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-orange-600">
                {new Set(badges.filter(b => b.isEarned).map(b => b.category)).size}
              </div>
              <div className="text-xs text-muted-foreground">Categories</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}