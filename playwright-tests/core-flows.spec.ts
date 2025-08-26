import { test, expect } from '@playwright/test'

test.describe('Community Goals - Core User Flows', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('/')
  })

  test.describe('Authentication Flow', () => {
    test('should display landing page for unauthenticated users', async ({ page }) => {
      // Should see sign-in prompt
      await expect(page.getByText('Welcome to Community Goals')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible()
    })

    test('should navigate to sign-in page', async ({ page }) => {
      await page.getByRole('button', { name: 'Sign In' }).click()
      
      // Should navigate to auth page
      await expect(page).toHaveURL(/\/auth\/signin/)
    })

    test('should handle sign-in form', async ({ page }) => {
      await page.goto('/auth/signin')
      
      // Fill in credentials (this would be actual form in real app)
      await page.getByLabel('Email').fill('test@example.com')
      await page.getByLabel('Password').fill('password123')
      
      // Submit form
      await page.getByRole('button', { name: 'Sign In' }).click()
      
      // Should redirect to dashboard on success
      await expect(page).toHaveURL('/dashboard')
    })
  })

  test.describe('Dashboard Functionality', () => {
    test.beforeEach(async ({ page }) => {
      // Mock authentication state
      await page.goto('/dashboard')
      
      // Wait for dashboard to load
      await expect(page.getByText(/Good morning/)).toBeVisible()
    })

    test('should display user dashboard with key elements', async ({ page }) => {
      // Check header elements
      await expect(page.getByText(/Good morning/)).toBeVisible()
      await expect(page.getByText(/day streak/)).toBeVisible()
      await expect(page.getByText(/Level/)).toBeVisible()
      
      // Check quick stats
      await expect(page.getByText('Completed')).toBeVisible()
      await expect(page.getByText('Week Progress')).toBeVisible()
      await expect(page.getByText('Active Groups')).toBeVisible()
      await expect(page.getByText('Due Soon')).toBeVisible()
      
      // Check tab navigation
      await expect(page.getByText('Today')).toBeVisible()
      await expect(page.getByText('Goals')).toBeVisible()
      await expect(page.getByText('Community')).toBeVisible()
    })

    test('should switch between dashboard tabs', async ({ page }) => {
      // Start on Today tab
      await expect(page.getByText('Today\'s Tasks')).toBeVisible()
      
      // Switch to Goals tab
      await page.getByText('Goals').click()
      await expect(page.getByText('Active Goals')).toBeVisible()
      
      // Switch to Community tab
      await page.getByText('Community').click()
      await expect(page.getByText('Group Updates')).toBeVisible()
    })

    test('should allow task completion toggle', async ({ page }) => {
      // Find an incomplete task
      const taskCheckbox = page.locator('[data-testid="task-checkbox"]').first()
      await expect(taskCheckbox).toBeVisible()
      
      // Click to complete task
      await taskCheckbox.click()
      
      // Task should be marked as completed (implementation would need to add visual feedback)
      // This would check for visual changes like strikethrough text
    })

    test('should open admin analytics from settings menu', async ({ page }) => {
      // Click settings dropdown
      await page.getByRole('button', { name: 'Settings' }).click()
      
      // Click admin analytics option
      await page.getByText('Admin Analytics').click()
      
      // Should navigate to admin analytics
      await expect(page).toHaveURL('/admin/analytics')
      await expect(page.getByText('Platform Analytics')).toBeVisible()
    })
  })

  test.describe('Goal Creation Flow', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dashboard')
      await expect(page.getByText(/Good morning/)).toBeVisible()
    })

    test('should navigate to goal creation', async ({ page }) => {
      // Click "New Goal" button
      await page.getByRole('button', { name: 'New Goal' }).click()
      
      // Should navigate to goal creation flow
      await expect(page).toHaveURL(/\/onboarding\/goals/)
    })

    test('should complete goal creation wizard', async ({ page }) => {
      await page.goto('/onboarding/goals')
      
      // Step 1: Goal Framework Selection
      await page.getByText('SMART Goals').click()
      await page.getByRole('button', { name: 'Continue' }).click()
      
      // Step 2: Goal Details
      await page.getByLabel('Goal Title').fill('Get Fit in 90 Days')
      await page.getByLabel('Description').fill('I want to lose weight and build muscle')
      await page.getByRole('combobox', { name: 'Category' }).selectOption('FITNESS_HEALTH')
      await page.getByRole('button', { name: 'Continue' }).click()
      
      // Step 3: SMART Criteria
      await page.getByLabel('Specific').fill('Lose 10kg and gain muscle')
      await page.getByLabel('Measurable').fill('Track weight weekly')
      await page.getByLabel('Achievable').fill('Exercise 4x per week')
      await page.getByLabel('Relevant').fill('Improve overall health')
      await page.getByLabel('Time-bound').fill('90 days from today')
      await page.getByRole('button', { name: 'Continue' }).click()
      
      // Step 4: Task Breakdown
      await page.getByRole('button', { name: 'Generate with AI' }).click()
      await expect(page.getByText('AI is breaking down your goal')).toBeVisible()
      
      // Wait for AI completion
      await expect(page.getByRole('button', { name: 'Create Goal' })).toBeVisible()
      await page.getByRole('button', { name: 'Create Goal' }).click()
      
      // Should redirect to dashboard
      await expect(page).toHaveURL('/dashboard')
      await expect(page.getByText('Goal created successfully')).toBeVisible()
    })
  })

  test.describe('Admin Analytics', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/admin/analytics')
    })

    test('should display analytics dashboard', async ({ page }) => {
      await expect(page.getByText('Platform Analytics')).toBeVisible()
      await expect(page.getByText('Community Goals performance metrics')).toBeVisible()
      
      // Check for key metric cards
      await expect(page.getByText('Total Users')).toBeVisible()
      await expect(page.getByText('Active Goals')).toBeVisible()
      await expect(page.getByText('Today\'s Check-ins')).toBeVisible()
      await expect(page.getByText('Active Groups')).toBeVisible()
    })

    test('should switch between analytics tabs', async ({ page }) => {
      // Overview tab should be active by default
      await expect(page.getByText('Overview')).toBeVisible()
      
      // Switch to Users tab
      await page.getByText('Users').click()
      await expect(page.getByText('User Growth')).toBeVisible()
      
      // Switch to Goals tab
      await page.getByText('Goals').click()
      await expect(page.getByText('Goal Frameworks')).toBeVisible()
      
      // Switch to Engagement tab
      await page.getByText('Engagement').click()
      await expect(page.getByText('Check-ins Today')).toBeVisible()
      
      // Switch to Community tab
      await page.getByText('Community').click()
      await expect(page.getByText('Top Performing Groups')).toBeVisible()
    })

    test('should refresh analytics data', async ({ page }) => {
      // Click refresh button
      await page.getByRole('button', { name: 'Refresh' }).click()
      
      // Should show loading state
      await expect(page.locator('.animate-spin')).toBeVisible()
      
      // Should complete refresh
      await expect(page.locator('.animate-spin')).not.toBeVisible()
    })
  })

  test.describe('Group Interaction', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/dashboard')
      await page.getByText('Community').click()
    })

    test('should display group updates', async ({ page }) => {
      await expect(page.getByText('Group Updates')).toBeVisible()
      
      // Should show member activities
      await expect(page.locator('[data-testid="group-update"]').first()).toBeVisible()
    })

    test('should allow reacting to group posts', async ({ page }) => {
      // Find first group update
      const firstUpdate = page.locator('[data-testid="group-update"]').first()
      
      // Click reaction button
      await firstUpdate.getByRole('button', { name: 'Like' }).click()
      
      // Should show reaction feedback
      await expect(firstUpdate.getByText('Liked')).toBeVisible()
    })

    test('should navigate to group details', async ({ page }) => {
      // Click on group name
      await page.getByText('Fitness Warriors').click()
      
      // Should navigate to group page
      await expect(page).toHaveURL(/\/groups\/.*/)
      await expect(page.getByText('Fitness Warriors')).toBeVisible()
    })
  })

  test.describe('Mobile Responsiveness', () => {
    test('should work on mobile viewport', async ({ page }) => {
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 812 })
      
      await page.goto('/dashboard')
      
      // Check that mobile layout is working
      await expect(page.getByText(/Good morning/)).toBeVisible()
      
      // Tabs should be horizontally scrollable on mobile
      const tabContainer = page.locator('[data-testid="tab-navigation"]')
      await expect(tabContainer).toBeVisible()
      
      // Quick stats should be in grid format
      const statsContainer = page.locator('[data-testid="quick-stats"]')
      await expect(statsContainer).toBeVisible()
    })

    test('should maintain functionality on tablet viewport', async ({ page }) => {
      // Set tablet viewport
      await page.setViewportSize({ width: 768, height: 1024 })
      
      await page.goto('/dashboard')
      
      // All functionality should work the same
      await expect(page.getByText(/Good morning/)).toBeVisible()
      
      // Switch tabs
      await page.getByText('Goals').click()
      await expect(page.getByText('Active Goals')).toBeVisible()
    })
  })

  test.describe('Performance', () => {
    test('should load dashboard within acceptable time', async ({ page }) => {
      const startTime = Date.now()
      
      await page.goto('/dashboard')
      await expect(page.getByText(/Good morning/)).toBeVisible()
      
      const loadTime = Date.now() - startTime
      
      // Should load within 3 seconds
      expect(loadTime).toBeLessThan(3000)
    })

    test('should handle network interruptions gracefully', async ({ page }) => {
      await page.goto('/dashboard')
      
      // Simulate network going offline
      await page.context().setOffline(true)
      
      // Try to refresh or interact
      await page.reload()
      
      // Should show appropriate error message
      await expect(page.getByText(/Failed to load/)).toBeVisible()
      
      // Restore network
      await page.context().setOffline(false)
      
      // Retry should work
      await page.getByRole('button', { name: 'Retry' }).click()
      await expect(page.getByText(/Good morning/)).toBeVisible()
    })
  })
})