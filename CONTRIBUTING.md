# Contributing to Community Goals 🤝

Thank you for your interest in contributing to Community Goals! This guide will help you get started with contributing to our open-source accountability platform.

## 📋 Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [How to Contribute](#how-to-contribute)
- [Coding Standards](#coding-standards)
- [Testing Requirements](#testing-requirements)
- [Pull Request Process](#pull-request-process)
- [Issue Guidelines](#issue-guidelines)
- [Community Guidelines](#community-guidelines)

## 📜 Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](./CODE_OF_CONDUCT.md). Please read it before contributing.

## 🚀 Getting Started

### Prerequisites

- Node.js 18.17+
- npm, yarn, or pnpm
- Git
- PostgreSQL (or Neon account)
- Basic knowledge of Next.js, TypeScript, and React

### Development Setup

1. **Fork the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/community-goals.git
   cd community-goals
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

4. **Run database migrations**
   ```bash
   npm run db:push
   npm run db:seed
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

## 🛠️ How to Contribute

### Types of Contributions We Welcome

- 🐛 **Bug fixes**
- ✨ **New features**
- 📝 **Documentation improvements**
- 🎨 **UI/UX enhancements**
- 🧪 **Test coverage improvements**
- 🔧 **Performance optimizations**
- 🌐 **Translations**
- 📊 **Analytics and insights**

### Contribution Workflow

1. **Check existing issues** - Look for existing issues or create a new one
2. **Discuss your idea** - Comment on the issue to discuss your approach
3. **Create a branch** - Use descriptive branch names
4. **Make changes** - Follow our coding standards
5. **Add tests** - Ensure your changes are tested
6. **Update docs** - Update documentation if needed
7. **Submit PR** - Create a pull request with a clear description

## 📝 Coding Standards

### TypeScript Guidelines

- Use TypeScript for all new code
- Files with JSX must use `.tsx` extension
- Provide proper type definitions
- Use interfaces over types when possible
- Avoid `any` type - use specific types or `unknown`

```typescript
// ✅ Good
interface UserProfile {
  id: string
  name: string
  email: string
  goals: Goal[]
}

// ❌ Avoid
const user: any = getUserData()
```

### React Component Guidelines

- Use functional components with hooks
- Follow naming conventions: PascalCase for components
- Use proper TypeScript props interfaces
- Implement proper error boundaries
- Follow the single responsibility principle

```tsx
// ✅ Good
interface ButtonProps {
  children: React.ReactNode
  variant?: 'primary' | 'secondary'
  onClick: () => void
  disabled?: boolean
}

export function Button({ children, variant = 'primary', onClick, disabled }: ButtonProps) {
  return (
    <button 
      className={`btn btn-${variant}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}
```

### Next.js App Router Guidelines

- Use App Router conventions
- Separate metadata and viewport exports (Next.js 15)
- Use Server Components by default
- Add 'use client' only when necessary
- Follow file-based routing conventions

```tsx
// ✅ Good - layout.tsx
import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'Community Goals',
  description: 'Achieve your goals together'
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1
}
```

### Styling Guidelines

- Use Tailwind CSS for styling
- Follow shadcn/ui patterns for components
- Use CSS variables for theming
- Ensure responsive design
- Follow accessibility best practices

```tsx
// ✅ Good
<div className="flex items-center justify-between p-4 bg-card rounded-lg border">
  <h2 className="text-lg font-semibold text-foreground">Goal Title</h2>
  <Button variant="outline">Edit</Button>
</div>
```

### Database Guidelines

- Use Drizzle ORM for database operations
- Define proper schema types
- Use transactions for complex operations
- Implement proper error handling
- Follow security best practices

```typescript
// ✅ Good
export const goals = pgTable('goals', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  userId: uuid('user_id').references(() => users.id).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})
```

## 🧪 Testing Requirements

### Unit Tests (Jest)

- Write tests for all new functions and components
- Use descriptive test names
- Follow AAA pattern (Arrange, Act, Assert)
- Mock external dependencies
- Aim for 80%+ code coverage

```typescript
// ✅ Good test example
describe('calculateGoalProgress', () => {
  it('should return 0% when no tasks are completed', () => {
    // Arrange
    const goal = createMockGoal({ totalTasks: 10, completedTasks: 0 })
    
    // Act
    const progress = calculateGoalProgress(goal)
    
    // Assert
    expect(progress).toBe(0)
  })
})
```

### E2E Tests (Playwright)

- Write E2E tests for critical user flows
- Test authentication flows
- Test goal creation and management
- Test group functionality
- Use Page Object Model pattern

```typescript
// ✅ Good E2E test
test('user can create a new goal', async ({ page }) => {
  await page.goto('/dashboard')
  await page.click('[data-testid="create-goal-button"]')
  await page.fill('[data-testid="goal-title"]', 'Learn TypeScript')
  await page.click('[data-testid="save-goal"]')
  
  await expect(page.locator('[data-testid="goal-card"]')).toContainText('Learn TypeScript')
})
```

## 🔄 Pull Request Process

### Before Submitting

1. **Rebase your branch** on the latest main
2. **Run all tests** - `npm test` and `npm run test:e2e`
3. **Check linting** - `npm run lint`
4. **Type check** - `npm run type-check`
5. **Build check** - `npm run build`

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Performance improvement

## Testing
- [ ] Unit tests added/updated
- [ ] E2E tests added/updated
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] Tests pass
```

### Review Process

1. **Automated checks** must pass
2. **Two approvals** required from maintainers
3. **Address feedback** promptly and professionally
4. **Squash commits** before merging (if requested)

## 🐛 Issue Guidelines

### Bug Reports

Use the bug report template and include:

- **Clear description** of the issue
- **Steps to reproduce** the bug
- **Expected vs actual behavior**
- **Environment details** (OS, browser, version)
- **Screenshots/videos** if applicable
- **Console errors** if any

### Feature Requests

Use the feature request template and include:

- **Problem statement** - What problem does this solve?
- **Proposed solution** - How should it work?
- **Alternatives considered** - Other approaches
- **Additional context** - Mockups, examples, etc.

### Issue Labels

- `bug` - Something isn't working
- `enhancement` - New feature or request
- `documentation` - Documentation related
- `good first issue` - Good for newcomers
- `help wanted` - Extra attention needed
- `priority: high` - Critical issues
- `status: in progress` - Currently being worked on

## 🌍 Community Guidelines

### Communication

- **Be respectful** and inclusive
- **Use clear** and concise language
- **Provide context** in discussions
- **Be patient** with new contributors
- **Help others** learn and grow

### Getting Help

- 💬 **Discord**: Real-time chat and support
- 🐛 **GitHub Issues**: Bug reports and feature requests
- 📧 **Email**: Maintainer contact for sensitive issues
- 📚 **Docs**: Check documentation first

### Recognition

We recognize contributors through:

- GitHub contributor list
- Discord contributor role
- Quarterly contributor highlights
- Annual contributor awards

## 🎯 Development Focus Areas

We're especially looking for help with:

- **Mobile responsiveness** improvements
- **Accessibility** enhancements
- **Performance** optimizations
- **Internationalization** (i18n)
- **API documentation**
- **Testing coverage**
- **UI/UX** improvements

## 📚 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [shadcn/ui Components](https://ui.shadcn.com/)
- [Drizzle ORM Docs](https://orm.drizzle.team/)

## 🙏 Thank You

Every contribution, no matter how small, helps make Community Goals better for everyone. We appreciate your time and effort in making this project successful!

---

<div align="center">
  <p>Questions? Reach out on Discord or create an issue!</p>
  <p>Happy coding! 🚀</p>
</div>