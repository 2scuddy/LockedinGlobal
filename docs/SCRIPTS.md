# NPM Scripts Reference

This document explains all the available npm scripts in the Community Goals project.

## 🚀 Development Scripts

### `npm run dev`
Starts the Next.js development server with hot reloading.
- **Port**: http://localhost:3000
- **Features**: Fast refresh, TypeScript compilation, automatic routing
- **Use**: Primary development command

### `npm run build`
Creates an optimized production build.
- **Output**: `.next` directory
- **Optimizations**: Code splitting, minification, image optimization
- **Use**: Before deployment or testing production builds

### `npm start`
Starts the production server (requires build first).
- **Prerequisites**: Must run `npm run build` first
- **Use**: Local production testing

## 🔍 Code Quality Scripts

### `npm run lint`
Runs ESLint to check code quality and style.
- **Config**: `.eslintrc.json`
- **Auto-fix**: `npm run lint -- --fix`
- **Use**: Pre-commit checks, CI/CD

### `npm run type-check`
Runs TypeScript compiler without emitting files.
- **Purpose**: Type checking only
- **Faster**: Than full build for type validation
- **Use**: Pre-commit hooks, CI/CD pipelines

## 🧪 Testing Scripts

### Unit & Integration Tests

#### `npm test`
Runs all Jest unit tests once.
- **Framework**: Jest + Testing Library
- **Coverage**: Basic test run
- **Use**: CI/CD, quick validation

#### `npm run test:watch`
Runs Jest in watch mode for development.
- **Features**: Auto-rerun on file changes
- **Interactive**: File filtering, test patterns
- **Use**: Active development

#### `npm run test:coverage`
Runs tests with coverage report.
- **Output**: `coverage/` directory
- **Reports**: HTML, LCOV, text
- **Threshold**: 80% coverage target

#### `npm run test:unit`
Runs only unit tests (files in `__tests__` directories).
- **Pattern**: `--testPathPattern=__tests__`
- **Fast**: Excludes integration tests
- **Use**: Quick unit test validation

#### `npm run test:integration`
Runs only integration tests.
- **Pattern**: `--testPathPattern=integration`
- **Slower**: Tests component interactions
- **Use**: API and component integration testing

### End-to-End Tests

#### `npm run test:e2e`
Runs Playwright E2E tests headlessly.
- **Browsers**: Chrome, Firefox, Safari
- **Parallel**: Multi-browser testing
- **Use**: CI/CD, automated testing

#### `npm run test:e2e:ui`
Runs E2E tests with Playwright UI.
- **Features**: Visual test runner, debugging
- **Interactive**: Step-through, screenshots
- **Use**: Test development and debugging

#### `npm run test:e2e:headed`
Runs E2E tests with visible browser windows.
- **Visual**: See tests running in real browsers
- **Debugging**: Watch interactions happen
- **Use**: Test debugging, demonstration

#### `npm run test:all`
Runs all tests (unit + E2E).
- **Complete**: Full test suite
- **Time**: Longest running command
- **Use**: Pre-release validation

## 🗄️ Database Scripts

### `npm run db:generate`
Generates database migration files from schema changes.
- **Input**: `src/lib/db/schema.ts`
- **Output**: `drizzle/` migration files
- **Use**: After schema modifications

### `npm run db:migrate`
Applies pending migrations to database.
- **Safe**: Only runs new migrations
- **Production**: Use for deployment
- **Use**: Database updates

### `npm run db:push`
Pushes schema changes directly to database.
- **Fast**: Skips migration generation
- **Development**: Perfect for rapid prototyping
- **Warning**: Use carefully in production

### `npm run db:studio`
Opens Drizzle Studio database GUI.
- **URL**: Usually http://localhost:4983
- **Features**: Visual database browser, query builder
- **Use**: Database inspection and debugging

### `npm run db:seed`
Populates database with sample data.
- **File**: `src/lib/db/seed.ts`
- **Safe**: Only adds data, doesn't delete
- **Use**: Local development setup

## 📋 Script Usage Examples

### Development Workflow
```bash
# Start development
npm run dev

# In another terminal - watch tests
npm run test:watch

# Check types
npm run type-check

# Lint code
npm run lint
```

### Pre-commit Checks
```bash
# Quick validation
npm run type-check && npm run lint && npm test
```

### Database Setup
```bash
# Fresh database setup
npm run db:push
npm run db:seed
npm run db:studio  # Verify data
```

### Production Build Test
```bash
# Test production build
npm run build
npm start

# Test E2E on production build
npm run test:e2e
```

### Testing Workflow
```bash
# Development testing
npm run test:watch

# Pre-commit testing
npm run test:coverage

# Full test suite
npm run test:all
```

## 🚀 CI/CD Scripts

### GitHub Actions
```yaml
# Example workflow steps
- run: npm ci
- run: npm run type-check
- run: npm run lint
- run: npm run test:coverage
- run: npm run build
- run: npm run test:e2e
```

### Pre-push Hook
```bash
#!/bin/sh
npm run type-check &&
npm run lint &&
npm run test &&
npm run build
```

## 🔧 Custom Script Development

### Adding New Scripts

1. **Add to package.json**:
```json
{
  "scripts": {
    "custom:script": "your-command-here"
  }
}
```

2. **Common Patterns**:
```json
{
  "clean": "rm -rf .next out coverage",
  "analyze": "ANALYZE=true npm run build",
  "docker:build": "docker build -t community-goals .",
  "docker:run": "docker run -p 3000:3000 community-goals"
}
```

### Script Composition
```json
{
  "pretest": "npm run lint",
  "test": "jest",
  "posttest": "npm run type-check"
}
```

## 📊 Performance Scripts

### Bundle Analysis
```bash
# Add to package.json
"analyze": "cross-env ANALYZE=true next build"

# Run analysis
npm run analyze
```

### Performance Testing
```bash
# Add Lighthouse CI
"perf:audit": "lhci autorun",
"perf:collect": "lhci collect --url=http://localhost:3000"
```

## 🐛 Debugging Scripts

### Debug Mode
```bash
# Debug Next.js
DEBUG=* npm run dev

# Debug specific modules
DEBUG=next:* npm run dev
```

### Verbose Output
```bash
# Verbose build
npm run build -- --debug

# Verbose tests
npm run test -- --verbose
```

## 💡 Tips & Best Practices

1. **Use `--` to pass arguments**:
   ```bash
   npm run test -- --watch
   npm run lint -- --fix
   ```

2. **Combine scripts with `&&`**:
   ```bash
   npm run lint && npm run test && npm run build
   ```

3. **Use `npx` for one-time commands**:
   ```bash
   npx next@latest codemod
   npx @next/bundle-analyzer
   ```

4. **Check script dependencies**:
   ```bash
   npm run build  # Before npm start
   npm run db:generate  # Before npm run db:migrate
   ```

5. **Use environment variables**:
   ```bash
   NODE_ENV=test npm run test
   ANALYZE=true npm run build
   ```

## 🔗 Related Documentation

- [Development Guide](./DEVELOPMENT.md)
- [Testing Guide](./TESTING.md)
- [Deployment Guide](./DEPLOYMENT.md)
- [Contributing Guidelines](../CONTRIBUTING.md)