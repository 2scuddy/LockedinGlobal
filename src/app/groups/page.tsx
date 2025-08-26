"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { GroupMatching } from "@/components/matching/group-matching"
import { 
  Users, 
  Plus, 
  Calendar,
  Target,
  TrendingUp,
  Settings,
  MessageCircle
} from "lucide-react"

interface Group {
  id: string
  name: string
  description: string
  memberCount: number
  maxSize: number
  status: string
  createdAt: string
  season: {
    id: string
    name: string
    startDate: string
    endDate: string
  }
}

export default function GroupsPage() {
  const { data: session } = useSession()
  const [userGroups, setUserGroups] = useState<Group[]>([])
  const [showMatching, setShowMatching] = useState(false)
  const [loading, setLoading] = useState(true)
  const [currentSeasonId, setCurrentSeasonId] = useState<string>('')

  useEffect(() => {
    loadUserGroups()
    loadCurrentSeason()
  }, [])

  const loadUserGroups = async () => {
    try {
      // TODO: Replace with actual API call
      // Mock data for now
      const mockGroups: Group[] = [
        {
          id: '1',
          name: 'Fitness Warriors',
          description: 'Dedicated to crushing our fitness goals together',
          memberCount: 4,
          maxSize: 5,
          status: 'ACTIVE',
          createdAt: '2024-01-15T00:00:00Z',
          season: {
            id: 'season-1',
            name: 'Winter 2024',
            startDate: '2024-01-01',
            endDate: '2024-03-31'
          }
        }
      ]
      
      setUserGroups(mockGroups)
    } catch (error) {
      console.error('Error loading user groups:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadCurrentSeason = async () => {
    try {
      // TODO: Replace with actual API call to get current season
      setCurrentSeasonId('season-1')
    } catch (error) {
      console.error('Error loading current season:', error)
    }
  }

  const handleGroupJoined = (groupId: string) => {
    console.log('Joined group:', groupId)
    setShowMatching(false)
    loadUserGroups() // Refresh the groups list
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-700'
      case 'PAUSED': return 'bg-yellow-100 text-yellow-700'
      case 'COMPLETED': return 'bg-blue-100 text-blue-700'
      case 'INACTIVE': return 'bg-gray-100 text-gray-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const calculateDaysLeft = (endDate: string) => {
    const end = new Date(endDate)
    const now = new Date()
    const diffTime = end.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return Math.max(0, diffDays)
  }

  if (showMatching) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button 
            variant="outline" 
            onClick={() => setShowMatching(false)}
            className="mb-4"
          >
            ← Back to My Groups
          </Button>
        </div>
        
        <GroupMatching 
          seasonId={currentSeasonId}
          onGroupJoined={handleGroupJoined}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary/5">
      {/* Enhanced Header */}
      <div className="nav-modern border-b bg-background/80 backdrop-blur-xl">
        <div className="container py-6">
          <div className="flex items-center justify-between">
            <div className="space-y-3">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center shadow-lg">
                  <Users className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl md:text-4xl font-bold gradient-text">
                    My Groups
                  </h1>
                  <p className="text-muted-foreground text-lg">
                    Your accountability groups and community connections 🤝
                  </p>
                </div>
              </div>
            </div>
            <Button 
              onClick={() => setShowMatching(true)}
              className="shadow-lg hover:shadow-xl transition-all duration-300 group"
            >
              <Plus className="h-4 w-4 mr-2 group-hover:rotate-90 transition-transform" />
              Find Groups
            </Button>
          </div>
        </div>
      </div>

      <div className="container py-8 space-y-8">
        {/* Enhanced Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="modern-card border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-blue-600 mb-1">
                    {userGroups.filter(g => g.status === 'ACTIVE').length}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Active Groups</div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="modern-card border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-green-600 mb-1">
                    {userGroups.reduce((sum, g) => sum + g.memberCount, 0)}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Total Members</div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-green-100 flex items-center justify-center">
                  <Target className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="modern-card border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-purple-600 mb-1">
                    {userGroups.length > 0 ? 
                      Math.min(...userGroups.map(g => calculateDaysLeft(g.season.endDate))) : 0}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Days Left</div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-purple-100 flex items-center justify-center">
                  <Calendar className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="modern-card border-0 shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-orange-600 mb-1">
                    {userGroups.filter(g => g.memberCount === g.maxSize).length}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Full Groups</div>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-orange-100 flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Groups List */}
        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="modern-card animate-pulse">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="h-6 bg-muted rounded w-3/4"></div>
                    <div className="h-4 bg-muted rounded w-1/2"></div>
                    <div className="h-3 bg-muted rounded w-full"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : userGroups.length > 0 ? (
          <div className="space-y-6">
            {userGroups.map((group) => (
              <Card key={group.id} className="modern-card border-0 shadow-lg overflow-hidden group hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
                <CardContent className="p-8">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-100 to-blue-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Users className="h-6 w-6 text-purple-600" />
                        </div>
                        <div>
                          <h3 className="text-2xl font-bold group-hover:text-primary transition-colors">{group.name}</h3>
                          <Badge className={`${getStatusColor(group.status)} px-3 py-1 font-medium`}>
                            {group.status}
                          </Badge>
                        </div>
                      </div>
                      
                      <p className="text-muted-foreground text-lg mb-6 leading-relaxed">{group.description}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl">
                          <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                            <Users className="h-4 w-4 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-blue-800">{group.memberCount}/{group.maxSize}</p>
                            <p className="text-sm text-blue-600">Members</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-green-50 rounded-xl">
                          <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                            <Calendar className="h-4 w-4 text-green-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-green-800">{group.season.name}</p>
                            <p className="text-sm text-green-600">Season</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-xl">
                          <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center">
                            <Target className="h-4 w-4 text-orange-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-orange-800">{calculateDaysLeft(group.season.endDate)}</p>
                            <p className="text-sm text-orange-600">Days Left</p>
                          </div>
                        </div>
                      </div>

                      {/* Enhanced Progress Bar for Group Capacity */}
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm font-medium">
                          <span>Group Capacity</span>
                          <span className="text-primary">{Math.round((group.memberCount / group.maxSize) * 100)}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
                          <div 
                            className="bg-gradient-to-r from-blue-500 to-purple-500 h-2.5 rounded-full transition-all duration-500"
                            style={{ width: `${(group.memberCount / group.maxSize) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-3 ml-6">
                      <Button className="shadow-lg hover:shadow-xl transition-all duration-300">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Chat
                      </Button>
                      <Button variant="outline" className="border-2 hover:bg-primary/5">
                        <Settings className="h-4 w-4 mr-2" />
                        Settings
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="modern-card border-0 shadow-lg overflow-hidden">
            <CardContent className="p-16 text-center">
              <div className="w-20 h-20 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-6">
                <Users className="h-10 w-10 text-purple-600" />
              </div>
              <h3 className="text-2xl font-bold mb-3">No Groups Yet</h3>
              <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto leading-relaxed">
                Join your first accountability group to start building meaningful connections and achieve your goals together.
              </p>
              <Button 
                onClick={() => setShowMatching(true)}
                size="lg"
                className="shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <Plus className="h-5 w-5 mr-2" />
                Find Your First Group
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}