"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { HeatMapData } from "@/lib/progress/tracking"

interface ActivityHeatMapProps {
  data: HeatMapData[]
  title?: string
  showLegend?: boolean
  className?: string
}

interface WeekData {
  weekStart: Date
  days: HeatMapData[]
}

export function ActivityHeatMap({ 
  data, 
  title = "Activity Heat Map", 
  showLegend = true, 
  className 
}: ActivityHeatMapProps) {
  const { weeks, monthLabels, stats } = useMemo(() => {
    if (!data.length) {
      return { weeks: [], monthLabels: [], stats: { total: 0, streak: 0, avg: 0 } }
    }

    // Group data by weeks
    const weeksMap = new Map<string, HeatMapData[]>()
    const months = new Set<string>()

    data.forEach(item => {
      const date = new Date(item.date)
      const weekStart = new Date(date)
      weekStart.setDate(date.getDate() - date.getDay()) // Start of week (Sunday)
      
      const weekKey = weekStart.toISOString().split('T')[0]
      
      if (!weeksMap.has(weekKey)) {
        weeksMap.set(weekKey, Array(7).fill(null))
      }
      
      const dayOfWeek = date.getDay()
      const weekData = weeksMap.get(weekKey)!
      weekData[dayOfWeek] = item

      // Track months for labels
      months.add(date.toLocaleDateString('en-US', { month: 'short' }))
    })

    // Convert to array and sort by week
    const weeks: WeekData[] = Array.from(weeksMap.entries())
      .map(([weekStart, days]) => ({
        weekStart: new Date(weekStart),
        days: days.map(day => day || { date: '', count: 0, level: 0 as const })
      }))
      .sort((a, b) => a.weekStart.getTime() - b.weekStart.getTime())

    // Generate month labels positioned above the weeks
    const monthLabels: Array<{ month: string; position: number }> = []
    let currentMonth = ''
    let monthStartWeek = 0

    weeks.forEach((week, weekIndex) => {
      const month = week.weekStart.toLocaleDateString('en-US', { month: 'short' })
      if (month !== currentMonth) {
        if (currentMonth) {
          monthLabels.push({
            month: currentMonth,
            position: monthStartWeek + Math.floor((weekIndex - monthStartWeek) / 2)
          })
        }
        currentMonth = month
        monthStartWeek = weekIndex
      }
    })

    // Add the last month
    if (currentMonth) {
      monthLabels.push({
        month: currentMonth,
        position: monthStartWeek + Math.floor((weeks.length - monthStartWeek) / 2)
      })
    }

    // Calculate stats
    const totalCheckIns = data.reduce((sum, item) => sum + item.count, 0)
    const activeDays = data.filter(item => item.count > 0).length
    const avgCheckIns = activeDays > 0 ? totalCheckIns / activeDays : 0

    // Calculate current streak
    const sortedData = [...data].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    let currentStreak = 0
    const today = new Date().toISOString().split('T')[0]
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    
    // Start from today or yesterday if no activity today
    let startIndex = sortedData.findIndex(item => item.date === today)
    if (startIndex === -1) {
      startIndex = sortedData.findIndex(item => item.date === yesterday)
    }
    
    if (startIndex !== -1) {
      for (let i = startIndex; i < sortedData.length; i++) {
        if (sortedData[i].count > 0) {
          currentStreak++
        } else {
          break
        }
      }
    }

    return {
      weeks,
      monthLabels,
      stats: {
        total: totalCheckIns,
        streak: currentStreak,
        avg: Math.round(avgCheckIns * 10) / 10
      }
    }
  }, [data])

  const getLevelColor = (level: number) => {
    switch (level) {
      case 0: return 'bg-gray-100 dark:bg-gray-800'
      case 1: return 'bg-green-200 dark:bg-green-900'
      case 2: return 'bg-green-300 dark:bg-green-700'
      case 3: return 'bg-green-400 dark:bg-green-600'
      case 4: return 'bg-green-500 dark:bg-green-500'
      default: return 'bg-gray-100 dark:bg-gray-800'
    }
  }

  const getDayLabel = (dayIndex: number) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    return days[dayIndex]
  }

  if (!data.length) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground">No activity data available</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{title}</CardTitle>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span>Total: {stats.total}</span>
            <span>Streak: {stats.streak} days</span>
            <span>Avg: {stats.avg} per active day</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Heat Map Grid */}
          <div className="overflow-x-auto">
            <div className="flex flex-col gap-1 min-w-max">
              {/* Month labels */}
              <div className="flex gap-1 mb-2 ml-8">
                {monthLabels.map(({ month, position }) => (
                  <div
                    key={month}
                    className="text-xs text-muted-foreground"
                    style={{
                      marginLeft: `${position * 12}px`,
                      width: '60px',
                      textAlign: 'center'
                    }}
                  >
                    {month}
                  </div>
                ))}
              </div>

              {/* Day labels and heat map */}
              <div className="flex">
                {/* Day labels column */}
                <div className="flex flex-col gap-1 mr-2 justify-between py-1">
                  {[1, 3, 5].map(dayIndex => (
                    <div key={dayIndex} className="h-3 text-xs text-muted-foreground flex items-center">
                      {getDayLabel(dayIndex)}
                    </div>
                  ))}
                </div>

                {/* Heat map grid */}
                <div className="grid grid-flow-col gap-1" style={{ gridTemplateRows: 'repeat(7, 1fr)' }}>
                  {weeks.map((week, weekIndex) =>
                    week.days.map((day, dayIndex) => (
                      <div
                        key={`${weekIndex}-${dayIndex}`}
                        className={`w-3 h-3 rounded-sm ${getLevelColor(day.level)} border border-gray-200 dark:border-gray-700`}
                        title={
                          day.date
                            ? `${new Date(day.date).toLocaleDateString()}: ${day.count} check-ins`
                            : 'No data'
                        }
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Legend */}
          {showLegend && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Less</span>
              <div className="flex gap-1">
                {[0, 1, 2, 3, 4].map(level => (
                  <div
                    key={level}
                    className={`w-3 h-3 rounded-sm ${getLevelColor(level)} border border-gray-200 dark:border-gray-700`}
                  />
                ))}
              </div>
              <span>More</span>
            </div>
          )}

          {/* Summary stats */}
          <div className="flex gap-4 pt-2 border-t">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{stats.total}</div>
              <div className="text-xs text-muted-foreground">Total Check-ins</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{stats.streak}</div>
              <div className="text-xs text-muted-foreground">Current Streak</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{data.filter(d => d.count > 0).length}</div>
              <div className="text-xs text-muted-foreground">Active Days</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{stats.avg}</div>
              <div className="text-xs text-muted-foreground">Daily Average</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}