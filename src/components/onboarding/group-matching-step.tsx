"use client"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Slider } from "@/components/ui/slider"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { 
  Users, 
  MapPin, 
  Calendar, 
  MessageCircle, 
  Target,
  Clock
} from "lucide-react"

interface GroupMatchingStepProps {
  data: {
    groupPreferences?: {
      maxSize?: number
      ageRange?: { min: number; max: number }
      locationImportance: 'LOW' | 'MEDIUM' | 'HIGH'
    }
  }
  onUpdate: (data: any) => void
  userPreferences?: {
    categories: string[]
    activityLevel: 'LOW' | 'MEDIUM' | 'HIGH'
    communicationStyle: 'SUPPORTIVE' | 'DIRECT' | 'MOTIVATIONAL'
  }
}

export function GroupMatchingStep({ data, onUpdate, userPreferences }: GroupMatchingStepProps) {
  const [preferences, setPreferences] = useState({
    maxSize: data.groupPreferences?.maxSize || 8,
    ageRange: data.groupPreferences?.ageRange || { min: 18, max: 65 },
    locationImportance: data.groupPreferences?.locationImportance || 'MEDIUM'
  })

  useEffect(() => {
    onUpdate({
      groupPreferences: preferences
    })
  }, [preferences, onUpdate])

  const handleMaxSizeChange = (value: number[]) => {
    setPreferences(prev => ({ ...prev, maxSize: value[0] }))
  }

  const handleAgeRangeChange = (field: 'min' | 'max', value: number[]) => {
    setPreferences(prev => ({
      ...prev,
      ageRange: {
        ...prev.ageRange,
        [field]: value[0]
      }
    }))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <p className="text-muted-foreground">
          Help us find the perfect accountability group for you based on your preferences.
        </p>
      </div>

      {/* Your Preferences Summary */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="p-4">
          <div className="space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Target className="h-4 w-4" />
              Your Profile Summary
            </h4>
            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Interested Categories:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {userPreferences?.categories.map(category => (
                    <Badge key={category} variant="secondary" className="text-xs">
                      {category.replace('_', ' ')}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <span className="font-medium">Activity Level:</span>
                <Badge variant="outline" className="ml-2">
                  {userPreferences?.activityLevel}
                </Badge>
              </div>
              <div>
                <span className="font-medium">Communication Style:</span>
                <Badge variant="outline" className="ml-2">
                  {userPreferences?.communicationStyle}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Group Size Preference */}
      <div className="space-y-4">
        <Label className="text-base font-semibold flex items-center gap-2">
          <Users className="h-4 w-4" />
          Preferred Group Size
        </Label>
        <div className="space-y-3">
          <div className="px-3">
            <Slider
              value={[preferences.maxSize]}
              onValueChange={handleMaxSizeChange}
              max={10}
              min={3}
              step={1}
              className="w-full"
            />
          </div>
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>3 members (intimate)</span>
            <span className="font-medium text-foreground">
              {preferences.maxSize} members
            </span>
            <span>10 members (diverse)</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Smaller groups offer more personal attention, while larger groups provide diverse perspectives.
          </p>
        </div>
      </div>

      {/* Age Range Preference */}
      <div className="space-y-4">
        <Label className="text-base font-semibold flex items-center gap-2">
          <Calendar className="h-4 w-4" />
          Age Range Preference
        </Label>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-sm">Minimum Age</Label>
            <div className="px-3">
              <Slider
                value={[preferences.ageRange.min]}
                onValueChange={(value) => handleAgeRangeChange('min', value)}
                max={65}
                min={18}
                step={1}
                className="w-full"
              />
            </div>
            <div className="text-center text-sm font-medium">
              {preferences.ageRange.min} years
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-sm">Maximum Age</Label>
            <div className="px-3">
              <Slider
                value={[preferences.ageRange.max]}
                onValueChange={(value) => handleAgeRangeChange('max', value)}
                max={75}
                min={preferences.ageRange.min}
                step={1}
                className="w-full"
              />
            </div>
            <div className="text-center text-sm font-medium">
              {preferences.ageRange.max} years
            </div>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Connect with people in a similar life stage who understand your challenges and goals.
        </p>
      </div>

      {/* Location Importance */}
      <div className="space-y-3">
        <Label className="text-base font-semibold flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          Location Importance
        </Label>
        <Select
          value={preferences.locationImportance}
          onValueChange={(value: 'LOW' | 'MEDIUM' | 'HIGH') => 
            setPreferences(prev => ({ ...prev, locationImportance: value }))
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="LOW">
              <div className="text-left">
                <div className="font-medium">Low Priority</div>
                <div className="text-sm text-muted-foreground">
                  Location doesn't matter, focus on goal compatibility
                </div>
              </div>
            </SelectItem>
            <SelectItem value="MEDIUM">
              <div className="text-left">
                <div className="font-medium">Medium Priority</div>
                <div className="text-sm text-muted-foreground">
                  Prefer similar time zones for better coordination
                </div>
              </div>
            </SelectItem>
            <SelectItem value="HIGH">
              <div className="text-left">
                <div className="font-medium">High Priority</div>
                <div className="text-sm text-muted-foreground">
                  Want local partners for potential in-person meetups
                </div>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Matching Algorithm Info */}
      <Card className="bg-muted/50">
        <CardContent className="p-4">
          <div className="space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              How We Match You
            </h4>
            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0"></div>
                <span>Goal categories and frameworks compatibility</span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0"></div>
                <span>Activity level and communication style alignment</span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0"></div>
                <span>Age range and location preferences</span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0"></div>
                <span>Group size and season participation timing</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Season Info */}
      <Card className="border-amber-200 bg-amber-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-amber-600 mt-0.5" />
            <div className="space-y-1">
              <h4 className="font-semibold text-amber-800">90-Day Season Commitment</h4>
              <p className="text-sm text-amber-700">
                You'll be matched to a group for a full 90-day season. This ensures group stability 
                and allows time to build meaningful accountability relationships.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}