"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  Target, 
  Trophy, 
  Zap, 
  Calendar, 
  Milestone,
  CheckCircle2,
  Info
} from "lucide-react"
import { FrameworkTemplate, getFrameworksByCategory } from "@/lib/goal-frameworks/templates"
import { GoalCategory } from "@/types"

interface FrameworkSelectorProps {
  selectedFramework: FrameworkTemplate | null
  onFrameworkSelect: (framework: FrameworkTemplate) => void
  preferredCategory?: GoalCategory
}

const frameworkIcons = {
  'SMART': Target,
  'OKR': Trophy,
  'ATOMIC_HABITS': Zap,
  'SPRINT_90': Calendar,
  'MILESTONE': Milestone,
  'PROCESS_OUTCOME': CheckCircle2
}

export function FrameworkSelector({ 
  selectedFramework, 
  onFrameworkSelect, 
  preferredCategory 
}: FrameworkSelectorProps) {
  const frameworks = preferredCategory 
    ? getFrameworksByCategory(preferredCategory)
    : getFrameworksByCategory('PERSONAL_DEVELOPMENT')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold">Choose Your Goal Framework</h2>
        <p className="text-muted-foreground">
          Different approaches work better for different types of goals. 
          Pick the one that resonates with your style.
        </p>
      </div>

      {/* Framework Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        {frameworks.map((framework) => {
          const Icon = frameworkIcons[framework.id] || Target
          const isSelected = selectedFramework?.id === framework.id
          
          return (
            <Card
              key={framework.id}
              className={`cursor-pointer transition-all hover:shadow-md ${
                isSelected 
                  ? 'ring-2 ring-primary bg-primary/5' 
                  : 'hover:bg-accent'
              }`}
              onClick={() => onFrameworkSelect(framework)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${framework.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{framework.name}</CardTitle>
                      {isSelected && (
                        <CheckCircle2 className="h-4 w-4 text-primary mt-1" />
                      )}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-muted-foreground mb-4">
                  {framework.description}
                </p>
                
                {/* Framework Features */}
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1">
                    {framework.breakdown.tasks && (
                      <Badge variant="outline" className="text-xs">Tasks</Badge>
                    )}
                    {framework.breakdown.milestones && (
                      <Badge variant="outline" className="text-xs">Milestones</Badge>
                    )}
                    {framework.breakdown.habits && (
                      <Badge variant="outline" className="text-xs">Habits</Badge>
                    )}
                    {framework.breakdown.metrics && (
                      <Badge variant="outline" className="text-xs">Metrics</Badge>
                    )}
                  </div>
                </div>

                {/* Example Preview */}
                {framework.examples.length > 0 && (
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-xs font-medium text-muted-foreground mb-1">
                      Example:
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {framework.examples[0].title}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Selected Framework Details */}
      {selectedFramework && (
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5 text-primary" />
              {selectedFramework.name} Framework
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {selectedFramework.description}
            </p>

            {/* Framework Fields Preview */}
            <div>
              <h4 className="font-medium text-sm mb-2">You'll be asked to define:</h4>
              <div className="grid md:grid-cols-2 gap-2">
                {selectedFramework.fields.slice(0, 4).map((field) => (
                  <div key={field.id} className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0" />
                    <span className="text-muted-foreground">{field.label}</span>
                    {field.required && (
                      <span className="text-red-500">*</span>
                    )}
                  </div>
                ))}
                {selectedFramework.fields.length > 4 && (
                  <div className="text-xs text-muted-foreground">
                    +{selectedFramework.fields.length - 4} more fields
                  </div>
                )}
              </div>
            </div>

            {/* Example */}
            {selectedFramework.examples.length > 0 && (
              <div>
                <h4 className="font-medium text-sm mb-2">Example Goal:</h4>
                <div className="bg-background rounded-md p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="text-xs">
                      {selectedFramework.examples[0].category.replace('_', ' ')}
                    </Badge>
                  </div>
                  <h5 className="font-medium text-sm">
                    {selectedFramework.examples[0].title}
                  </h5>
                  <p className="text-xs text-muted-foreground mt-1">
                    {selectedFramework.examples[0].description}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Help Text */}
      <div className="text-center">
        <p className="text-sm text-muted-foreground">
          Not sure which framework to choose? You can always change it later or create multiple goals with different approaches.
        </p>
      </div>
    </div>
  )
}