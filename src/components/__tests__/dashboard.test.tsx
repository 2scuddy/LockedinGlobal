import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SessionProvider } from 'next-auth/react'
import MobileDashboard from '../../app/dashboard/page'
import '@testing-library/jest-dom'

// Mock fetch
global.fetch = jest.fn()

// Mock the dashboard components
jest.mock('../../components/notifications/notification-center', () => ({
  NotificationCenter: () => <div data-testid="notification-center">Notifications</div>
}))

jest.mock('../../components/dashboard/quick-check-in', () => ({
  QuickCheckIn: ({ goals, onCheckIn }: any) => (
    <div data-testid="quick-check-in">
      <button onClick={onCheckIn}>Quick Check-In</button>
      <span>{goals.length} goals</span>
    </div>
  )
}))

const mockSession = {
  user: {
    id: 'test-user-id',
    email: 'test@example.com',
    name: 'Test User',
    username: 'testuser',
    image: 'https://example.com/avatar.jpg'
  },
  expires: '2024-12-31T23:59:59.999Z'
}

const mockDashboardData = {
  user: {
    name: 'Test User',
    level: 5,
    points: 1250,
    streak: 7,
    avatar: 'https://example.com/avatar.jpg'
  },
  todaysTasks: [
    {
      id: '1',
      title: 'Morning workout',
      goalTitle: 'Get Fit',
      priority: 'HIGH' as const,
      dueTime: '07:00',
      completed: false
    },
    {
      id: '2',
      title: 'Read chapter 3',
      goalTitle: 'Learn React',
      priority: 'MEDIUM' as const,
      completed: true
    }
  ],
  activeGoals: [
    {
      id: '1',
      title: 'Get Fit in 90 Days',
      progress: 65,
      category: 'FITNESS_HEALTH',
      nextMilestone: 'Lose 5kg',
      daysLeft: 23
    }
  ],
  groupUpdates: [
    {
      id: '1',
      groupName: 'Fitness Warriors',
      memberName: 'Sarah',
      action: 'completed milestone',
      content: 'Just hit my 10kg weight loss goal! 🎉',
      timestamp: '2 hours ago'
    }
  ],
  recentAchievements: [
    {
      id: '1',
      type: 'streak' as const,
      title: 'Week Warrior',
      description: '7-day check-in streak',
      earnedAt: 'Today',
      icon: '🔥'
    }
  ],
  quickStats: {
    completedToday: 3,
    weeklyProgress: 85,
    groupsActive: 2,
    upcomingDeadlines: 5
  }
}

describe('MobileDashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ dashboard: mockDashboardData })
    })
  })

  const renderWithSession = (session = mockSession) => {
    return render(
      <SessionProvider session={session}>
        <MobileDashboard />
      </SessionProvider>
    )
  }

  describe('Authentication', () => {
    it('should show sign-in prompt when not authenticated', () => {
      render(
        <SessionProvider session={null}>
          <MobileDashboard />
        </SessionProvider>
      )

      expect(screen.getByText('Welcome to Community Goals')).toBeInTheDocument()
      expect(screen.getByText('Sign In')).toBeInTheDocument()
    })

    it('should render dashboard when authenticated', async () => {
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('Good morning, Test!')).toBeInTheDocument()
      })
    })
  })

  describe('Dashboard Header', () => {
    it('should display user information correctly', async () => {
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('Good morning, Test!')).toBeInTheDocument()
        expect(screen.getByText('7 day streak')).toBeInTheDocument()
        expect(screen.getByText('Level 5')).toBeInTheDocument()
      })
    })

    it('should display user avatar initials', async () => {
      renderWithSession()

      await waitFor(() => {
        const avatar = screen.getByText('T') // First letter of "Test User"
        expect(avatar).toBeInTheDocument()
      })
    })
  })

  describe('Quick Stats', () => {
    it('should display all quick stats correctly', async () => {
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('3')).toBeInTheDocument() // completedToday
        expect(screen.getByText('85%')).toBeInTheDocument() // weeklyProgress
        expect(screen.getByText('2')).toBeInTheDocument() // groupsActive
        expect(screen.getByText('5')).toBeInTheDocument() // upcomingDeadlines
      })
    })

    it('should display quick stats labels', async () => {
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('Completed')).toBeInTheDocument()
        expect(screen.getByText('Week Progress')).toBeInTheDocument()
        expect(screen.getByText('Active Groups')).toBeInTheDocument()
        expect(screen.getByText('Due Soon')).toBeInTheDocument()
      })
    })
  })

  describe('Tab Navigation', () => {
    it('should render all tab options', async () => {
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('Today')).toBeInTheDocument()
        expect(screen.getByText('Goals')).toBeInTheDocument()
        expect(screen.getByText('Community')).toBeInTheDocument()
      })
    })

    it('should switch tabs when clicked', async () => {
      const user = userEvent.setup()
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('Today')).toBeInTheDocument()
      })

      // Click on Goals tab
      await user.click(screen.getByText('Goals'))
      
      // Should see goals content
      await waitFor(() => {
        expect(screen.getByText('Active Goals')).toBeInTheDocument()
      })
    })
  })

  describe('Tasks Tab', () => {
    it('should display today\'s tasks', async () => {
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('Today\'s Tasks')).toBeInTheDocument()
        expect(screen.getByText('Morning workout - 30 min cardio')).toBeInTheDocument()
        expect(screen.getByText('Read chapter 3 of "Atomic Habits"')).toBeInTheDocument()
      })
    })

    it('should show task completion status', async () => {
      renderWithSession()

      await waitFor(() => {
        const completedTask = screen.getByText('Read chapter 3 of "Atomic Habits"')
        expect(completedTask).toBeInTheDocument()
        
        // Check if completed task has line-through style (via className)
        const taskElement = completedTask.closest('h4')
        expect(taskElement).toHaveClass('line-through')
      })
    })

    it('should allow toggling task completion', async () => {
      const user = userEvent.setup()
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('Morning workout - 30 min cardio')).toBeInTheDocument()
      })

      // Find and click the checkbox for the incomplete task
      const checkboxes = screen.getAllByRole('button')
      const taskCheckbox = checkboxes.find(button => 
        button.closest('div')?.textContent?.includes('Morning workout - 30 min cardio')
      )
      
      if (taskCheckbox) {
        await user.click(taskCheckbox)
        
        // Task should now be marked as completed
        await waitFor(() => {
          const taskTitle = screen.getByText('Morning workout - 30 min cardio')
          const taskElement = taskTitle.closest('h4')
          expect(taskElement).toHaveClass('line-through')
        })
      }
    })

    it('should display task priorities correctly', async () => {
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('high')).toBeInTheDocument()
        expect(screen.getByText('medium')).toBeInTheDocument()
      })
    })

    it('should show recent achievements', async () => {
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('Recent Achievements')).toBeInTheDocument()
        expect(screen.getByText('Week Warrior')).toBeInTheDocument()
        expect(screen.getByText('7-day check-in streak')).toBeInTheDocument()
      })
    })
  })

  describe('Goals Tab', () => {
    it('should display active goals when goals tab is selected', async () => {
      const user = userEvent.setup()
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('Goals')).toBeInTheDocument()
      })

      await user.click(screen.getByText('Goals'))

      await waitFor(() => {
        expect(screen.getByText('Get Fit in 90 Days')).toBeInTheDocument()
        expect(screen.getByText('23 days left')).toBeInTheDocument()
      })
    })
  })

  describe('Community Tab', () => {
    it('should display group updates when community tab is selected', async () => {
      const user = userEvent.setup()
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByText('Community')).toBeInTheDocument()
      })

      await user.click(screen.getByText('Community'))

      await waitFor(() => {
        expect(screen.getByText('Group Updates')).toBeInTheDocument()
        expect(screen.getByText('Sarah')).toBeInTheDocument()
        expect(screen.getByText('Fitness Warriors')).toBeInTheDocument()
      })
    })
  })

  describe('Loading States', () => {
    it('should show loading skeleton while fetching data', () => {
      ;(fetch as jest.Mock).mockImplementation(() => new Promise(() => {})) // Never resolves
      
      renderWithSession()

      // Should show loading skeletons (check for animate-pulse class)
      const skeletons = document.querySelectorAll('.animate-pulse')
      expect(skeletons.length).toBeGreaterThan(0)
    })
  })

  describe('Error Handling', () => {
    it('should handle API errors gracefully by falling back to mock data', async () => {
      ;(fetch as jest.Mock).mockRejectedValue(new Error('API Error'))

      renderWithSession()

      // Should fall back to mock data and show dashboard
      await waitFor(() => {
        expect(screen.getByText('Good morning, Test!')).toBeInTheDocument()
      }, { timeout: 10000 })
      
      await waitFor(() => {
        expect(screen.getByText('Morning workout - 30 min cardio')).toBeInTheDocument()
      }, { timeout: 2000 })
    })

    it('should handle bad responses by falling back to mock data', async () => {
      ;(fetch as jest.Mock).mockResolvedValue({
        ok: false,
        json: async () => ({ error: 'API Error' })
      })

      renderWithSession()

      // Should fall back to mock data
      await waitFor(() => {
        expect(screen.getByText('Good morning, Test!')).toBeInTheDocument()
      }, { timeout: 10000 })
      
      await waitFor(() => {
        expect(screen.getByText('Morning workout - 30 min cardio')).toBeInTheDocument()
      }, { timeout: 2000 })
    })
  })

  describe('Quick Check-In Integration', () => {
    it('should render quick check-in component', async () => {
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByTestId('quick-check-in')).toBeInTheDocument()
        expect(screen.getByText('1 goals')).toBeInTheDocument() // Based on mock data
      })
    })

    it('should refresh dashboard after check-in', async () => {
      const user = userEvent.setup()
      renderWithSession()

      await waitFor(() => {
        expect(screen.getByTestId('quick-check-in')).toBeInTheDocument()
      })

      // Click quick check-in button
      await user.click(screen.getByText('Quick Check-In'))

      // Should trigger a refresh - allow for variable call count
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/dashboard')
      )
      expect((fetch as jest.Mock).mock.calls.length).toBeGreaterThanOrEqual(2)
    })
  })
})
