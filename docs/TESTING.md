# Testing Framework - Community Goals

This document outlines the comprehensive testing strategy for the Community Goals platform.

## 🧪 Testing Strategy

Our testing approach follows the testing pyramid with three levels:

### 1. Unit Tests (Jest + Testing Library)
- **Purpose**: Test individual functions, components, and services in isolation
- **Location**: `src/**/__tests__/*.test.ts|tsx`
- **Coverage**: Aim for 80%+ coverage on business logic

### 2. Integration Tests (Jest + Testing Library)
- **Purpose**: Test API endpoints, database interactions, and component integration
- **Location**: `src/**/__tests__/*.integration.test.ts`
- **Focus**: API routes, service interactions, data flow

### 3. End-to-End Tests (Playwright)
- **Purpose**: Test complete user workflows and critical paths
- **Location**: `playwright-tests/*.spec.ts`
- **Focus**: User journeys, cross-browser compatibility, mobile responsiveness

## 🚀 Running Tests

### All Tests
```bash
npm run test:all          # Run all tests (unit + integration + e2e)
```

### Unit Tests
```bash
npm run test              # Run all unit tests
npm run test:watch        # Run tests in watch mode
npm run test:coverage     # Run tests with coverage report
npm run test:unit         # Run only unit tests
```

### Integration Tests
```bash
npm run test:integration  # Run integration tests
```

### End-to-End Tests
```bash
npm run test:e2e          # Run E2E tests headless
npm run test:e2e:headed   # Run E2E tests with browser UI
npm run test:e2e:ui       # Run E2E tests with Playwright UI
```

## 📁 Test Structure

```
src/
├── __tests__/                    # Basic utility tests
├── lib/
│   ├── __tests__/               # Service/utility unit tests
│   │   ├── analytics.test.ts
│   │   ├── gamification.test.ts
│   │   └── auth.test.ts
├── components/
│   ├── __tests__/               # Component tests
│   │   ├── dashboard.test.tsx
│   │   └── goal-form.test.tsx
├── app/
│   └── api/
│       └── __tests__/           # API integration tests
│           └── analytics.test.ts
playwright-tests/                 # E2E tests
├── core-flows.spec.ts
├── auth.spec.ts
└── mobile.spec.ts
```

## 🎯 Test Coverage Goals

| Type | Target Coverage | Current |
|------|----------------|---------|
| Unit Tests | 80%+ | ![Coverage](https://img.shields.io/badge/coverage-75%25-yellow) |
| Integration Tests | 70%+ | ![Coverage](https://img.shields.io/badge/coverage-60%25-orange) |
| E2E Tests | Critical Paths | ![Coverage](https://img.shields.io/badge/paths-90%25-green) |

## 🔧 Configuration Files

### Jest Configuration
- **File**: `jest.config.js`
- **Setup**: `jest.setup.js`
- **Features**: 
  - TypeScript support
  - Module path mapping (`@/`)
  - jsdom environment
  - Coverage reporting

### Playwright Configuration
- **File**: `playwright.config.ts`
- **Features**:
  - Multi-browser testing (Chrome, Firefox, Safari)
  - Mobile device testing
  - Screenshot on failure
  - Trace collection

## 📝 Writing Tests

### Unit Test Example

```typescript
// src/lib/__tests__/validation.test.ts
import { validateGoal } from '../validation'

describe('Goal Validation', () => {
  it('should validate correct goal data', () => {
    const validGoal = {
      title: 'Get Fit',
      category: 'FITNESS_HEALTH',
      progress: 50
    }
    
    expect(validateGoal(validGoal)).toBe(true)
  })
  
  it('should reject invalid goal data', () => {
    const invalidGoal = {
      title: '',
      category: 'FITNESS_HEALTH',
      progress: 150
    }
    
    expect(validateGoal(invalidGoal)).toBe(false)
  })
})
```

### Component Test Example

```typescript
// src/components/__tests__/goal-card.test.tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { GoalCard } from '../goal-card'

describe('GoalCard', () => {
  const mockGoal = {
    id: '1',
    title: 'Get Fit',
    progress: 65,
    category: 'FITNESS_HEALTH'
  }

  it('should display goal information', () => {
    render(<GoalCard goal={mockGoal} />)
    
    expect(screen.getByText('Get Fit')).toBeInTheDocument()
    expect(screen.getByText('65%')).toBeInTheDocument()
  })
  
  it('should handle click events', () => {
    const onGoalClick = jest.fn()
    render(<GoalCard goal={mockGoal} onGoalClick={onGoalClick} />)
    
    fireEvent.click(screen.getByText('Get Fit'))
    expect(onGoalClick).toHaveBeenCalledWith(mockGoal.id)
  })
})
```

### E2E Test Example

```typescript
// playwright-tests/goal-creation.spec.ts
import { test, expect } from '@playwright/test'

test('should create a new goal', async ({ page }) => {
  await page.goto('/dashboard')
  
  // Click "New Goal" button
  await page.getByRole('button', { name: 'New Goal' }).click()
  
  // Fill goal form
  await page.getByLabel('Goal Title').fill('Learn TypeScript')
  await page.getByLabel('Category').selectOption('EDUCATION')
  
  // Submit form
  await page.getByRole('button', { name: 'Create Goal' }).click()
  
  // Verify goal was created
  await expect(page.getByText('Goal created successfully')).toBeVisible()
  await expect(page.getByText('Learn TypeScript')).toBeVisible()
})
```

## 🔍 Test Best Practices

### Unit Tests
- ✅ Test pure functions with various inputs
- ✅ Mock external dependencies
- ✅ Use descriptive test names
- ✅ Follow AAA pattern (Arrange, Act, Assert)
- ❌ Don't test implementation details
- ❌ Don't test external libraries

### Component Tests
- ✅ Test user interactions
- ✅ Test component output for different props
- ✅ Test accessibility features
- ✅ Mock API calls and external dependencies
- ❌ Don't test CSS styles
- ❌ Don't test internal component state

### E2E Tests
- ✅ Test critical user workflows
- ✅ Test cross-browser compatibility
- ✅ Test mobile responsiveness
- ✅ Use Page Object Model for complex flows
- ❌ Don't test every edge case
- ❌ Don't duplicate unit test scenarios

## 🚨 Debugging Tests

### Failed Unit Tests
```bash
npm run test:watch        # Run tests in watch mode
npm run test -- --verbose # Run with detailed output
```

### Failed E2E Tests
```bash
npm run test:e2e:headed   # Run with browser UI
npm run test:e2e:ui       # Run with Playwright UI
```

### Coverage Analysis
```bash
npm run test:coverage     # Generate coverage report
# Open coverage/lcov-report/index.html in browser
```

## 🔄 Continuous Integration

Our CI pipeline runs on every push and pull request:

1. **Lint & Type Check** - Code quality validation
2. **Unit Tests** - Fast feedback on code changes
3. **Build** - Ensure application builds successfully
4. **E2E Tests** - Validate critical user flows
5. **Security Scan** - Check for vulnerabilities
6. **Deploy** - Automatic deployment on success

### Required Checks
All tests must pass before merging to main branch:
- ✅ Lint check
- ✅ Type check
- ✅ Unit tests (min 80% coverage)
- ✅ Integration tests
- ✅ E2E tests (critical paths)
- ✅ Build successful
- ✅ Security scan passed

## 📊 Test Metrics

We track several key metrics to ensure test quality:

- **Coverage Percentage**: Lines/branches covered by tests
- **Test Execution Time**: How long tests take to run
- **Flaky Test Rate**: Tests that intermittently fail
- **Test Maintenance Effort**: Time spent updating tests

## 🤝 Contributing Tests

When contributing new features:

1. **Add Unit Tests** for new functions/components
2. **Add Integration Tests** for new API endpoints
3. **Add E2E Tests** for new user workflows
4. **Update Existing Tests** when modifying behavior
5. **Maintain Coverage** above minimum thresholds

### Test Naming Convention
- Unit tests: `feature.test.ts`
- Component tests: `component-name.test.tsx`
- Integration tests: `feature.integration.test.ts`
- E2E tests: `feature-flow.spec.ts`

## 📚 Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Playwright Documentation](https://playwright.dev/docs/intro)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)

---

For questions about testing, create an issue or reach out to the development team.