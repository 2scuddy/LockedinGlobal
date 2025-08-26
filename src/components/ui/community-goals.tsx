"use client"

import * as React from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"

// Habit Heat Map Component (GitHub-style)
interface HeatMapData {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

interface HabitHeatMapProps {
  data: HeatMapData[]
  className?: string
  title?: string
}

export function HabitHeatMap({ data, className, title = "Activity" }: HabitHeatMapProps) {
  const weeks = React.useMemo(() => {
    const weeksArray: HeatMapData[][] = []
    let currentWeek: HeatMapData[] = []
    
    data.forEach((day, index) => {
      currentWeek.push(day)
      if (currentWeek.length === 7 || index === data.length - 1) {
        weeksArray.push(currentWeek)
        currentWeek = []
      }
    })
    
    return weeksArray
  }, [data])

  const totalContributions = data.reduce((sum, day) => sum + day.count, 0)
  const currentStreak = React.useMemo(() => {
    let streak = 0
    for (let i = data.length - 1; i >= 0; i--) {
      if (data[i].count > 0) {
        streak++
      } else {
        break
      }
    }
    return streak
  }, [data])

  return (
    <Card className={cn("w-full", className)}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{title}</CardTitle>
          <div className="flex gap-2">
            <Badge variant="secondary">{totalContributions} total</Badge>
            <Badge variant="streak">{currentStreak} day streak</Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="grid grid-cols-[repeat(53,1fr)] gap-1">
            {weeks.map((week, weekIndex) => (
              week.map((day, dayIndex) => (
                <div
                  key={`${weekIndex}-${dayIndex}`}
                  className={cn(
                    "habit-heat-map-cell",
                    `level-${day.level}`
                  )}
                  title={`${day.date}: ${day.count} contributions`}
                />
              ))
            ))}
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Less</span>
            <div className="flex gap-1">
              {[0, 1, 2, 3, 4].map((level) => (
                <div
                  key={level}
                  className={cn("habit-heat-map-cell", `level-${level}`)}
                />
              ))}
            </div>
            <span>More</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Goal Progress Ring Component
interface ProgressRingProps {
  progress: number
  size?: number
  strokeWidth?: number
  className?: string
}

export function ProgressRing({ 
  progress, 
  size = 120, 
  strokeWidth = 8, 
  className 
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const strokeDashoffset = circumference - (progress / 100) * circumference

  return (
    <div className={cn("relative", className)}>
      <svg
        className="progress-ring"
        width={size}
        height={size}
      >
        <circle
          className="text-muted stroke-current"
          strokeWidth={strokeWidth}
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <circle
          className="text-primary stroke-current"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-2xl font-bold">{Math.round(progress)}%</span>
      </div>
    </div>
  )
}

// Streak Counter Component
interface StreakCounterProps {
  currentStreak: number
  bestStreak: number
  className?: string
}

export function StreakCounter({ currentStreak, bestStreak, className }: StreakCounterProps) {
  return (
    <Card className={cn("text-center", className)}>
      <CardContent className="pt-6">
        <div className="space-y-2">
          <div className="text-3xl font-bold text-streak">{currentStreak}</div>
          <div className="text-sm text-muted-foreground">Current Streak</div>
          <div className="text-xs text-muted-foreground">
            Best: {bestStreak} days
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Goal Progress Card Component
interface GoalProgressCardProps {
  title: string
  description?: string
  progress: number
  target: number
  unit?: string
  dueDate?: string
  className?: string
}

export function GoalProgressCard({
  title,
  description,
  progress,
  target,
  unit = "",
  dueDate,
  className
}: GoalProgressCardProps) {
  const percentage = (progress / target) * 100

  return (
    <Card className={cn("", className)}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base">{title}</CardTitle>
            {description && (
              <p className="text-sm text-muted-foreground">{description}</p>
            )}
          </div>
          {dueDate && (
            <Badge variant="outline" className="text-xs">
              Due {dueDate}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>{progress} {unit}</span>
            <span className="text-muted-foreground">/ {target} {unit}</span>
          </div>
          <Progress value={percentage} className="h-2" />
          <div className="text-xs text-muted-foreground text-right">
            {Math.round(percentage)}% complete
          </div>
        </div>
      </CardContent>
    </Card>
  )
}