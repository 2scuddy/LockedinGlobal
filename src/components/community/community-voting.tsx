"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { 
  Vote, 
  Users, 
  Clock, 
  CheckCircle, 
  XCircle,
  MessageSquare,
  TrendingUp,
  Plus
} from "lucide-react"

interface VoteOption {
  id: string
  text: string
  voteCount: number
  percentage: number
}

interface CommunityVote {
  id: string
  title: string
  description: string
  type: 'FEATURE_REQUEST' | 'GROUP_DECISION' | 'COMMUNITY_POLL' | 'GOAL_SUGGESTION'
  status: 'ACTIVE' | 'CLOSED' | 'IMPLEMENTED' | 'REJECTED'
  options: VoteOption[]
  createdBy: {
    id: string
    displayName: string
  }
  createdAt: string
  endDate: string
  totalVotes: number
  allowMultipleChoices: boolean
  requireComment: boolean
  userVote?: {
    selectedOptions: string[]
    comment?: string
  }
  resolution?: string
}

interface CommunityVotingProps {
  groupId?: string
  type?: 'FEATURE_REQUEST' | 'GROUP_DECISION' | 'COMMUNITY_POLL' | 'GOAL_SUGGESTION'
  onVoteCreate?: (voteId: string) => void
}

export function CommunityVoting({ groupId, type, onVoteCreate }: CommunityVotingProps) {
  const { data: session } = useSession()
  const [votes, setVotes] = useState<CommunityVote[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)

  useEffect(() => {
    loadVotes()
  }, [groupId, type])

  const loadVotes = async () => {
    try {
      const params = new URLSearchParams()
      if (groupId) params.append('groupId', groupId)
      if (type) params.append('type', type)
      params.append('status', 'ACTIVE')

      const response = await fetch(`/api/community/votes?${params}`)
      const data = await response.json()

      if (response.ok) {
        setVotes(data.votes)
      }
    } catch (error) {
      console.error('Error loading votes:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleVote = async (voteId: string, selectedOptions: string[], comment?: string) => {
    try {
      const response = await fetch('/api/community/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cast',
          voteId,
          selectedOptions,
          comment,
        }),
      })

      if (response.ok) {
        // Refresh votes to show updated results
        loadVotes()
      }
    } catch (error) {
      console.error('Error casting vote:', error)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-700'
      case 'CLOSED': return 'bg-gray-100 text-gray-700'
      case 'IMPLEMENTED': return 'bg-blue-100 text-blue-700'
      case 'REJECTED': return 'bg-red-100 text-red-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'FEATURE_REQUEST': return <TrendingUp className="h-4 w-4" />
      case 'GROUP_DECISION': return <Users className="h-4 w-4" />
      case 'COMMUNITY_POLL': return <Vote className="h-4 w-4" />
      case 'GOAL_SUGGESTION': return <CheckCircle className="h-4 w-4" />
      default: return <Vote className="h-4 w-4" />
    }
  }

  const calculateDaysLeft = (endDate: string) => {
    const end = new Date(endDate)
    const now = new Date()
    const diffTime = end.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return Math.max(0, diffDays)
  }

  const VoteCard = ({ vote }: { vote: CommunityVote }) => {
    const [selectedOptions, setSelectedOptions] = useState<string[]>([])
    const [comment, setComment] = useState('')
    const [isVoting, setIsVoting] = useState(false)

    const hasVoted = !!vote.userVote
    const isExpired = new Date(vote.endDate) < new Date()
    const canVote = !hasVoted && !isExpired && vote.status === 'ACTIVE'

    const handleSubmitVote = async () => {
      if (selectedOptions.length === 0) return

      setIsVoting(true)
      await handleVote(vote.id, selectedOptions, comment || undefined)
      setIsVoting(false)
      setSelectedOptions([])
      setComment('')
    }

    return (
      <Card key={vote.id} className="mb-4">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                {getTypeIcon(vote.type)}
                <CardTitle className="text-lg">{vote.title}</CardTitle>
                <Badge variant="outline" className={getStatusColor(vote.status)}>
                  {vote.status}
                </Badge>
              </div>
              
              <p className="text-muted-foreground mb-3">{vote.description}</p>
              
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  {vote.totalVotes} votes
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {calculateDaysLeft(vote.endDate)} days left
                </div>
                <span>by {vote.createdBy.displayName}</span>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Vote Options */}
          <div className="space-y-3 mb-4">
            {vote.options.map((option) => (
              <div key={option.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {canVote ? (
                      vote.allowMultipleChoices ? (
                        <Checkbox
                          id={`option-${option.id}`}
                          checked={selectedOptions.includes(option.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedOptions([...selectedOptions, option.id])
                            } else {
                              setSelectedOptions(selectedOptions.filter(id => id !== option.id))
                            }
                          }}
                        />
                      ) : (
                        <RadioGroup
                          value={selectedOptions[0] || ''}
                          onValueChange={(value) => setSelectedOptions([value])}
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value={option.id} id={`option-${option.id}`} />
                          </div>
                        </RadioGroup>
                      )
                    ) : (
                      <div className="w-4 h-4" />
                    )}
                    
                    <Label 
                      htmlFor={`option-${option.id}`}
                      className={`flex-1 ${hasVoted && vote.userVote?.selectedOptions.includes(option.id) ? 'font-semibold text-blue-600' : ''}`}
                    >
                      {option.text}
                    </Label>
                  </div>
                  
                  <div className="text-sm text-muted-foreground">
                    {option.voteCount} ({option.percentage}%)
                  </div>
                </div>
                
                <Progress value={option.percentage} className="h-2" />
              </div>
            ))}
          </div>

          {/* Comment Section */}
          {canVote && vote.requireComment && (
            <div className="mb-4">
              <Label htmlFor={`comment-${vote.id}`} className="text-sm font-medium">
                Comment (required)
              </Label>
              <Textarea
                id={`comment-${vote.id}`}
                placeholder="Share your thoughts on this vote..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="mt-1"
              />
            </div>
          )}

          {/* User's Previous Vote */}
          {hasVoted && (
            <div className="bg-blue-50 p-3 rounded-lg mb-4">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-600">You voted</span>
              </div>
              <p className="text-sm text-blue-700">
                Selected: {vote.userVote?.selectedOptions.map(optionId => 
                  vote.options.find(o => o.id === optionId)?.text
                ).join(', ')}
              </p>
              {vote.userVote?.comment && (
                <p className="text-sm text-blue-700 mt-1">
                  Comment: "{vote.userVote.comment}"
                </p>
              )}
            </div>
          )}

          {/* Resolution */}
          {vote.resolution && (
            <div className="bg-gray-50 p-3 rounded-lg mb-4">
              <div className="flex items-center gap-2 mb-1">
                <MessageSquare className="h-4 w-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-600">Resolution</span>
              </div>
              <p className="text-sm text-gray-700">{vote.resolution}</p>
            </div>
          )}

          {/* Vote Button */}
          {canVote && (
            <Button 
              onClick={handleSubmitVote}
              disabled={selectedOptions.length === 0 || isVoting || (vote.requireComment && !comment.trim())}
              className="w-full"
            >
              {isVoting ? 'Submitting...' : 'Submit Vote'}
            </Button>
          )}

          {/* Status Messages */}
          {hasVoted && (
            <p className="text-sm text-green-600 text-center">
              ✓ Thank you for voting!
            </p>
          )}
          
          {isExpired && !hasVoted && (
            <p className="text-sm text-gray-500 text-center">
              This vote has expired
            </p>
          )}
        </CardContent>
      </Card>
    )
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                <div className="h-2 bg-gray-200 rounded w-full"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Community Voting</h2>
          <p className="text-muted-foreground">
            Participate in community decisions and feature requests
          </p>
        </div>
        
        {session && (
          <Button onClick={() => setShowCreateForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Vote
          </Button>
        )}
      </div>

      {/* Votes List */}
      {votes.length > 0 ? (
        <div className="space-y-4">
          {votes.map((vote) => (
            <VoteCard key={vote.id} vote={vote} />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <Vote className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Active Votes</h3>
            <p className="text-muted-foreground mb-6">
              There are no active votes at the moment. Create one to get the community involved!
            </p>
            {session && (
              <Button onClick={() => setShowCreateForm(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Vote
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}