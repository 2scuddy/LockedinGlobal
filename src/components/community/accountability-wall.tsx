"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { AccountabilityPost, PostReaction } from "@/lib/community/service"
import {
  Heart,
  ThumbsUp,
  PartyPopper,
  HandHeart,
  Zap,
  MessageCircle,
  Share,
  Clock,
  Target,
  Send,
  MoreHorizontal,
  Smile
} from "lucide-react"

interface AccountabilityWallProps {
  groupId: string
  className?: string
}

const reactionEmojis = {
  'LIKE': { icon: ThumbsUp, emoji: '👍', label: 'Like' },
  'LOVE': { icon: Heart, emoji: '❤️', label: 'Love' },
  'CELEBRATE': { icon: PartyPopper, emoji: '🎉', label: 'Celebrate' },
  'SUPPORT': { icon: HandHeart, emoji: '🤝', label: 'Support' },
  'FIRE': { icon: Zap, emoji: '🔥', label: 'Fire' },
}

export function AccountabilityWall({ groupId, className }: AccountabilityWallProps) {
  const { data: session } = useSession()
  const [posts, setPosts] = useState<AccountabilityPost[]>([])
  const [loading, setLoading] = useState(true)
  const [newComments, setNewComments] = useState<{ [key: string]: string }>({})
  const [showReactions, setShowReactions] = useState<{ [key: string]: boolean }>({})

  useEffect(() => {
    loadPosts()
  }, [groupId])

  const loadPosts = async () => {
    try {
      setLoading(true)
      
      const response = await fetch(`/api/community/accountability?groupId=${groupId}`)
      if (response.ok) {
        const data = await response.json()
        setPosts(data.posts)
      } else {
        // Mock data for demonstration
        const mockPosts: AccountabilityPost[] = [
          {
            id: 'post-1',
            userId: 'user-1',
            userName: 'Sarah Johnson',
            groupId,
            goalId: 'goal-1',
            goalTitle: 'Complete Marathon Training',
            content: 'Completed my 10K run this morning! Feeling stronger every day. The weather was perfect and I managed to beat my personal record by 2 minutes. Ready to tackle the longer distances next week! 🏃‍♀️',
            mood: 5,
            progressNotes: 'Distance: 10K, Time: 52:30, Average pace: 5:15/km',
            createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
            reactions: [
              { id: '1', userId: 'user-2', userName: 'Mike Chen', type: 'CELEBRATE', createdAt: new Date() },
              { id: '2', userId: 'user-3', userName: 'Emma Davis', type: 'FIRE', createdAt: new Date() }
            ],
            comments: [
              {
                id: 'comment-1',
                userId: 'user-2',
                userName: 'Mike Chen',
                content: 'Amazing progress Sarah! That\'s a fantastic PR. Keep it up! 💪',
                createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
                replies: []
              }
            ],
            reactionCounts: { 'CELEBRATE': 1, 'FIRE': 1 }
          },
          {
            id: 'post-2',
            userId: 'user-3',
            userName: 'Emma Davis',
            groupId,
            goalId: 'goal-2',
            goalTitle: 'Launch Online Course',
            content: 'Recorded 3 more video lessons today. It\'s challenging to stay consistent with the recording schedule, but seeing the course come together is incredibly motivating!',
            mood: 4,
            createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
            reactions: [
              { id: '3', userId: 'user-1', userName: 'Sarah Johnson', type: 'SUPPORT', createdAt: new Date() }
            ],
            comments: [],
            reactionCounts: { 'SUPPORT': 1 }
          }
        ]
        setPosts(mockPosts)
      }
    } catch (error) {
      console.error('Error loading posts:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleReaction = async (postId: string, reactionType: keyof typeof reactionEmojis) => {
    try {
      const response = await fetch('/api/community/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checkInId: postId,
          reactionType
        })
      })

      if (response.ok) {
        // Update local state
        setPosts(prev => prev.map(post => {
          if (post.id === postId) {
            // Remove existing user reaction
            const filteredReactions = post.reactions.filter(r => r.userId !== session?.user?.id)
            
            // Add new reaction
            const newReaction: PostReaction = {
              id: `new-${Date.now()}`,
              userId: session?.user?.id || '',
              userName: session?.user?.email || 'You',
              type: reactionType,
              createdAt: new Date()
            }

            const updatedReactions = [...filteredReactions, newReaction]
            
            // Recalculate counts
            const reactionCounts = updatedReactions.reduce((acc, reaction) => {
              acc[reaction.type] = (acc[reaction.type] || 0) + 1
              return acc
            }, {} as { [key: string]: number })

            return {
              ...post,
              reactions: updatedReactions,
              reactionCounts,
              userReaction: reactionType
            }
          }
          return post
        }))
      }
    } catch (error) {
      console.error('Error adding reaction:', error)
    }
  }

  const handleComment = async (postId: string) => {
    const content = newComments[postId]?.trim()
    if (!content) return

    try {
      const response = await fetch('/api/community/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checkInId: postId,
          content
        })
      })

      if (response.ok) {
        // Update local state
        setPosts(prev => prev.map(post => {
          if (post.id === postId) {
            const newComment = {
              id: `new-comment-${Date.now()}`,
              userId: session?.user?.id || '',
              userName: session?.user?.email || 'You',
              content,
              createdAt: new Date(),
              replies: []
            }

            return {
              ...post,
              comments: [...post.comments, newComment]
            }
          }
          return post
        }))

        // Clear comment input
        setNewComments(prev => ({ ...prev, [postId]: '' }))
      }
    } catch (error) {
      console.error('Error adding comment:', error)
    }
  }

  const getMoodColor = (mood?: number | null) => {
    switch (mood) {
      case 5: return 'bg-green-100 text-green-700'
      case 4: return 'bg-blue-100 text-blue-700'
      case 3: return 'bg-yellow-100 text-yellow-700'
      case 2: return 'bg-orange-100 text-orange-700'
      case 1: return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getMoodEmoji = (mood?: number | null) => {
    switch (mood) {
      case 5: return '🤩'
      case 4: return '😊'
      case 3: return '😐'
      case 2: return '😔'
      case 1: return '😫'
      default: return '😊'
    }
  }

  const getMoodLabel = (mood?: number | null) => {
    switch (mood) {
      case 5: return 'excellent'
      case 4: return 'good'
      case 3: return 'okay'
      case 2: return 'struggling'
      case 1: return 'difficult'
      default: return 'good'
    }
  }

  const formatTimeAgo = (date: Date) => {
    const now = new Date()
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))
    
    if (diffInHours < 1) return 'Just now'
    if (diffInHours < 24) return `${diffInHours}h ago`
    const diffInDays = Math.floor(diffInHours / 24)
    if (diffInDays < 7) return `${diffInDays}d ago`
    return date.toLocaleDateString()
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Accountability Wall</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-full"></div>
                    <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                  </div>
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
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          Accountability Wall
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          See what your group members are working on and cheer them on!
        </p>
      </CardHeader>
      <CardContent>
        {posts.length > 0 ? (
          <div className="space-y-6">
            {posts.map((post) => (
              <div key={post.id} className="border rounded-lg p-4 space-y-4">
                {/* Post Header */}
                <div className="flex items-start gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white">
                      {post.userName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-sm">{post.userName}</h4>
                      {post.mood && (
                        <Badge variant="outline" className={`${getMoodColor(post.mood)} text-xs`}>
                          {getMoodEmoji(post.mood)} {getMoodLabel(post.mood)}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTimeAgo(post.createdAt)}
                      </span>
                    </div>
                    
                    {post.goalTitle && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                        <Target className="h-3 w-3" />
                        {post.goalTitle}
                      </div>
                    )}
                  </div>
                  
                  <Button variant="ghost" size="sm">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </div>

                {/* Post Content */}
                <div className="space-y-3">
                  <p className="text-sm leading-relaxed">{post.content}</p>
                  
                  {post.progressNotes && (
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-xs text-muted-foreground mb-1">Progress Notes:</p>
                      <p className="text-sm">{post.progressNotes}</p>
                    </div>
                  )}
                </div>

                {/* Reactions Bar */}
                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="flex items-center gap-1">
                    {Object.entries(post.reactionCounts).map(([type, count]) => {
                      const reaction = reactionEmojis[type as keyof typeof reactionEmojis]
                      return count > 0 ? (
                        <Button
                          key={type}
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-xs"
                          onClick={() => handleReaction(post.id, type as keyof typeof reactionEmojis)}
                        >
                          <span className="mr-1">{reaction.emoji}</span>
                          {count}
                        </Button>
                      ) : null
                    })}
                  </div>
                  
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {post.comments.length > 0 && (
                      <span>{post.comments.length} comment{post.comments.length > 1 ? 's' : ''}</span>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="flex items-center gap-2">
                    {/* Reaction Buttons */}
                    <div className="flex items-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowReactions(prev => ({ ...prev, [post.id]: !prev[post.id] }))}
                        className="text-xs"
                      >
                        <Smile className="h-4 w-4 mr-1" />
                        React
                      </Button>
                      
                      {showReactions[post.id] && (
                        <div className="flex gap-1 ml-2">
                          {Object.entries(reactionEmojis).map(([type, reaction]) => (
                            <Button
                              key={type}
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => {
                                handleReaction(post.id, type as keyof typeof reactionEmojis)
                                setShowReactions(prev => ({ ...prev, [post.id]: false }))
                              }}
                              title={reaction.label}
                            >
                              {reaction.emoji}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    <Button variant="ghost" size="sm" className="text-xs">
                      <MessageCircle className="h-4 w-4 mr-1" />
                      Comment
                    </Button>
                    
                    <Button variant="ghost" size="sm" className="text-xs">
                      <Share className="h-4 w-4 mr-1" />
                      Share
                    </Button>
                  </div>
                </div>

                {/* Comments */}
                {post.comments.length > 0 && (
                  <div className="space-y-3 pt-3 border-t">
                    {post.comments.map((comment) => (
                      <div key={comment.id} className="flex gap-3">
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="bg-gradient-to-br from-gray-400 to-gray-600 text-white text-xs">
                            {comment.userName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="bg-muted rounded-lg p-3">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-xs">{comment.userName}</span>
                              <span className="text-xs text-muted-foreground">
                                {formatTimeAgo(comment.createdAt)}
                              </span>
                            </div>
                            <p className="text-sm">{comment.content}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Comment */}
                <div className="flex gap-3 pt-3 border-t">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white text-xs">
                      {session?.user?.email?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 flex gap-2">
                    <Textarea
                      placeholder="Write a supportive comment..."
                      value={newComments[post.id] || ''}
                      onChange={(e) => setNewComments(prev => ({ ...prev, [post.id]: e.target.value }))}
                      className="min-h-[60px] text-sm"
                    />
                    <Button
                      onClick={() => handleComment(post.id)}
                      disabled={!newComments[post.id]?.trim()}
                      size="sm"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Target className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Posts Yet</h3>
            <p className="text-muted-foreground">
              Be the first to share your progress with the group!
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}