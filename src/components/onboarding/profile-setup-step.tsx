"use client"

import { useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { 
  MapPin, 
  User, 
  Heart, 
  Briefcase, 
  Dumbbell, 
  GraduationCap,
  DollarSign,
  Palette,
  Book
} from "lucide-react"

const goalCategories = [
  { id: 'FITNESS_HEALTH', label: 'Fitness & Health', icon: Dumbbell, color: 'bg-green-100 text-green-700' },
  { id: 'BUSINESS_CAREER', label: 'Business & Career', icon: Briefcase, color: 'bg-blue-100 text-blue-700' },
  { id: 'RELATIONSHIPS', label: 'Relationships', icon: Heart, color: 'bg-pink-100 text-pink-700' },
  { id: 'PERSONAL_DEVELOPMENT', label: 'Personal Development', icon: User, color: 'bg-purple-100 text-purple-700' },
  { id: 'FINANCIAL', label: 'Financial', icon: DollarSign, color: 'bg-yellow-100 text-yellow-700' },
  { id: 'EDUCATION', label: 'Education', icon: GraduationCap, color: 'bg-indigo-100 text-indigo-700' },
  { id: 'CREATIVE', label: 'Creative', icon: Palette, color: 'bg-orange-100 text-orange-700' },
  { id: 'SPIRITUAL', label: 'Spiritual', icon: Book, color: 'bg-teal-100 text-teal-700' },
]

interface ProfileSetupStepProps {
  data: {
    bio?: string
    location?: {
      city?: string
      country?: string
    }
    preferences?: {
      categories: string[]
      activityLevel: 'LOW' | 'MEDIUM' | 'HIGH'
      communicationStyle: 'SUPPORTIVE' | 'DIRECT' | 'MOTIVATIONAL'
    }
  }
  onUpdate: (data: any) => void
}

export function ProfileSetupStep({ data, onUpdate }: ProfileSetupStepProps) {
  const [formData, setFormData] = useState({
    bio: data.bio || '',
    city: data.location?.city || '',
    country: data.location?.country || '',
    categories: data.preferences?.categories || [],
    activityLevel: data.preferences?.activityLevel || 'MEDIUM',
    communicationStyle: data.preferences?.communicationStyle || 'SUPPORTIVE'
  })

  useEffect(() => {
    onUpdate({
      bio: formData.bio,
      location: {
        city: formData.city,
        country: formData.country
      },
      preferences: {
        categories: formData.categories,
        activityLevel: formData.activityLevel,
        communicationStyle: formData.communicationStyle
      }
    })
  }, [formData, onUpdate])

  const toggleCategory = (categoryId: string) => {
    setFormData(prev => ({
      ...prev,
      categories: prev.categories.includes(categoryId)
        ? prev.categories.filter(id => id !== categoryId)
        : [...prev.categories, categoryId]
    }))
  }

  return (
    <div className="space-y-6">
      {/* Bio Section */}
      <div className="space-y-3">
        <Label htmlFor="bio" className="text-base font-semibold">
          Tell us about yourself
        </Label>
        <Textarea
          id="bio"
          placeholder="Share a bit about yourself, your interests, and what motivates you..."
          value={formData.bio}
          onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
          className="min-h-[100px]"
        />
        <p className="text-sm text-muted-foreground">
          This helps others understand your background and connect with you better.
        </p>
      </div>

      {/* Location Section */}
      <div className="space-y-3">
        <Label className="text-base font-semibold flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          Location (Optional)
        </Label>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="city">City</Label>
            <Input
              id="city"
              placeholder="e.g., San Francisco"
              value={formData.city}
              onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
            />
          </div>
          <div>
            <Label htmlFor="country">Country</Label>
            <Input
              id="country"
              placeholder="e.g., United States"
              value={formData.country}
              onChange={(e) => setFormData(prev => ({ ...prev, country: e.target.value }))}
            />
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Help us find accountability partners near you for potential meetups.
        </p>
      </div>

      {/* Interest Categories */}
      <div className="space-y-3">
        <Label className="text-base font-semibold">
          What areas are you interested in? *
        </Label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {goalCategories.map((category) => {
            const Icon = category.icon
            const isSelected = formData.categories.includes(category.id)
            
            return (
              <Card
                key={category.id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  isSelected 
                    ? 'ring-2 ring-primary bg-primary/5' 
                    : 'hover:bg-accent'
                }`}
                onClick={() => toggleCategory(category.id)}
              >
                <CardContent className="p-4 text-center">
                  <Icon className={`h-6 w-6 mx-auto mb-2 ${
                    isSelected ? 'text-primary' : 'text-muted-foreground'
                  }`} />
                  <p className={`text-sm font-medium ${
                    isSelected ? 'text-primary' : 'text-foreground'
                  }`}>
                    {category.label}
                  </p>
                </CardContent>
              </Card>
            )
          })}
        </div>
        <p className="text-sm text-muted-foreground">
          Select at least one area you'd like to focus on. You can always add more later.
        </p>
        {formData.categories.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {formData.categories.map(categoryId => {
              const category = goalCategories.find(c => c.id === categoryId)
              return category ? (
                <Badge key={categoryId} variant="secondary">
                  {category.label}
                </Badge>
              ) : null
            })}
          </div>
        )}
      </div>

      {/* Activity Level */}
      <div className="space-y-3">
        <Label className="text-base font-semibold">
          How active do you want to be?
        </Label>
        <Select
          value={formData.activityLevel}
          onValueChange={(value: 'LOW' | 'MEDIUM' | 'HIGH') => 
            setFormData(prev => ({ ...prev, activityLevel: value }))
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="LOW">
              <div className="text-left">
                <div className="font-medium">Casual (Low)</div>
                <div className="text-sm text-muted-foreground">
                  Check in a few times per week, relaxed pace
                </div>
              </div>
            </SelectItem>
            <SelectItem value="MEDIUM">
              <div className="text-left">
                <div className="font-medium">Regular (Medium)</div>
                <div className="text-sm text-muted-foreground">
                  Daily check-ins, steady progress focus
                </div>
              </div>
            </SelectItem>
            <SelectItem value="HIGH">
              <div className="text-left">
                <div className="font-medium">Intense (High)</div>
                <div className="text-sm text-muted-foreground">
                  Daily engagement, high accountability
                </div>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Communication Style */}
      <div className="space-y-3">
        <Label className="text-base font-semibold">
          What communication style works best for you?
        </Label>
        <Select
          value={formData.communicationStyle}
          onValueChange={(value: 'SUPPORTIVE' | 'DIRECT' | 'MOTIVATIONAL') => 
            setFormData(prev => ({ ...prev, communicationStyle: value }))
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="SUPPORTIVE">
              <div className="text-left">
                <div className="font-medium">Supportive & Encouraging</div>
                <div className="text-sm text-muted-foreground">
                  Gentle nudges, positive reinforcement
                </div>
              </div>
            </SelectItem>
            <SelectItem value="DIRECT">
              <div className="text-left">
                <div className="font-medium">Direct & Honest</div>
                <div className="text-sm text-muted-foreground">
                  Straightforward feedback, no sugar-coating
                </div>
              </div>
            </SelectItem>
            <SelectItem value="MOTIVATIONAL">
              <div className="text-left">
                <div className="font-medium">High-Energy & Motivational</div>
                <div className="text-sm text-muted-foreground">
                  Enthusiastic support, challenge-focused
                </div>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}