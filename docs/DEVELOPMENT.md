# Development Setup Guide

## 🚀 Quick Start

Get Community Goals running locally in under 5 minutes!

### Prerequisites

- **Node.js** 18.17+ ([Download](https://nodejs.org/))
- **Git** ([Download](https://git-scm.com/))
- **PostgreSQL** database (we recommend [Neon](https://neon.tech/))
- **Code Editor** (VS Code recommended)

### 1. Clone & Install

```bash
# Clone the repository
git clone https://github.com/community-goals/community-goals.git
cd community-goals

# Install dependencies
npm install
```

### 2. Environment Setup

```bash
# Copy environment template
cp .env.example .env.local

# Edit with your values
nano .env.local  # or use your preferred editor
```

**Required Environment Variables:**
```env
# Database (get from Neon or local PostgreSQL)
DATABASE_URL="postgresql://user:password@host:port/db"

# Authentication secret (generate random string)
NEXTAUTH_SECRET="your-random-secret-here"

# App URL
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Database Setup

```bash
# Push schema to database
npm run db:push

# Seed with sample data (optional)
npm run db:seed
```

### 4. Start Development

```bash
# Start development server
npm run dev

# Open in browser
open http://localhost:3000
```

🎉 **You're ready to go!** The app should be running locally.

## 🛠️ Development Tools

### Recommended VS Code Extensions

Install these extensions for the best development experience:

```json
{
  "recommendations": [
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode",
    "dbaeumer.vscode-eslint",
    "ms-vscode.vscode-typescript-next",
    "PKief.material-icon-theme",
    "GitHub.vscode-pull-request-github"
  ]
}
```

### VS Code Settings

Add to your `.vscode/settings.json`:

```json
{
  "typescript.preferences.importModuleSpecifier": "relative",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit"
  },
  "tailwindCSS.experimental.classRegex": [
    ["cva\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"],
    ["cx\\(([^)]*)\\)", "(?:'|\"|`)([^']*)(?:'|\"|`)"]
  ]
}
```

## 📂 Project Structure Deep Dive

```
community-goals/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/            # Auth route group
│   │   │   ├── login/         # Login page
│   │   │   └── register/      # Registration page
│   │   ├── dashboard/         # User dashboard
│   │   ├── goals/             # Goal management
│   │   ├── groups/            # Accountability groups
│   │   ├── api/               # API routes
│   │   │   ├── auth/          # Authentication endpoints
│   │   │   ├── goals/         # Goal CRUD operations
│   │   │   ├── groups/        # Group management
│   │   │   └── gamification/  # Points & achievements
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Home page
│   │   └── globals.css        # Global styles
│   ├── components/
│   │   ├── ui/                # shadcn/ui components
│   │   ├── auth/              # Authentication forms
│   │   ├── dashboard/         # Dashboard widgets
│   │   ├── goals/             # Goal components
│   │   │   ├── goal-card.tsx
│   │   │   ├── goal-form.tsx
│   │   │   └── progress-chart.tsx
│   │   ├── community/         # Community features
│   │   └── layouts/           # Layout components
│   ├── lib/
│   │   ├── db/                # Database layer
│   │   │   ├── schema.ts      # Drizzle schema
│   │   │   ├── index.ts       # DB connection
│   │   │   └── migrations/    # Schema migrations
│   │   ├── auth/              # NextAuth configuration
│   │   ├── utils.ts           # Utility functions
│   │   └── validations.ts     # Zod schemas
│   └── types/                 # TypeScript definitions
│       ├── index.ts           # Main types
│       └── next-auth.d.ts     # NextAuth types
├── public/                    # Static assets
│   ├── icons/                 # PWA icons
│   ├── images/               # Images
│   └── manifest.json         # PWA manifest
├── docs/                     # Documentation
└── tests/                    # Test files
```

## 🧪 Testing Setup

### Unit Tests (Jest)

```bash
# Run tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

### E2E Tests (Playwright)

```bash
# Install Playwright browsers
npx playwright install

# Run E2E tests
npm run test:e2e

# Run with UI
npm run test:e2e:ui
```

## 🎨 Styling Guide

### Tailwind CSS

We use Tailwind CSS with a custom design system:

```tsx
// Example component
export function GoalCard({ goal }: { goal: Goal }) {
  return (
    <div className="bg-card border border-border rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
      <h3 className="text-lg font-semibold text-foreground mb-2">
        {goal.title}
      </h3>
      <p className="text-muted-foreground text-sm">
        {goal.description}
      </p>
    </div>
  )
}
```

### Color System

```css
/* CSS Variables (defined in globals.css) */
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 221.2 83.2% 53.3%;
  --secondary: 210 40% 96%;
  --muted: 210 40% 96%;
  --border: 214.3 31.8% 91.4%;
}
```

### Component Patterns

```tsx
// Use shadcn/ui patterns
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

// Consistent spacing
className="space-y-4 p-6"

// Responsive design
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
```

## 🗄️ Database Development

### Schema Changes

```bash
# Make schema changes in src/lib/db/schema.ts
# Then push changes
npm run db:push

# Generate migrations (production)
npm run db:generate
npm run db:migrate
```

### Database Studio

```bash
# Open Drizzle Studio
npm run db:studio
```

### Sample Queries

```typescript
// Example database operations
import { db } from '@/lib/db'
import { goals, users } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

// Create a goal
const newGoal = await db.insert(goals).values({
  title: 'Learn TypeScript',
  userId: user.id,
  framework: 'smart'
}).returning()

// Get user's goals
const userGoals = await db
  .select()
  .from(goals)
  .where(eq(goals.userId, user.id))
```

## 🔐 Authentication Flow

### NextAuth.js Setup

```typescript
// src/lib/auth/config.ts
import NextAuth from 'next-auth'
import { DrizzleAdapter } from '@auth/drizzle-adapter'

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db),
  providers: [
    // Email/password, Discord, etc.
  ]
})
```

### Protected Routes

```tsx
// Using middleware.ts
import { auth } from '@/lib/auth/config'

export default auth((req) => {
  if (!req.auth && req.nextUrl.pathname.startsWith('/dashboard')) {
    return Response.redirect(new URL('/login', req.url))
  }
})
```

## 📱 PWA Development

### Service Worker

The app includes PWA functionality:

```json
// public/manifest.json
{
  "name": "Community Goals",
  "short_name": "Goals",
  "theme_color": "#3b82f6",
  "background_color": "#ffffff",
  "display": "standalone",
  "start_url": "/"
}
```

### Testing PWA

```bash
# Build for production
npm run build

# Serve locally
npm start

# Test PWA features in Chrome DevTools
```

## 🚀 Performance

### Bundle Analysis

```bash
# Analyze bundle size
npm run analyze
```

### Performance Monitoring

- **Core Web Vitals**: Built-in monitoring
- **Lighthouse**: Regular audits
- **Vercel Analytics**: Production insights

## 🔧 Troubleshooting

### Common Issues

**Module Resolution Errors**
```bash
# Clear Next.js cache
rm -rf .next
npm run dev
```

**Database Connection Issues**
```bash
# Test database connection
npm run db:studio
```

**TypeScript Errors**
```bash
# Check types
npm run type-check
```

### Environment Debug

```bash
# Check environment variables
node -e "console.log(process.env.DATABASE_URL)"

# Validate Next.js config
npm run build -- --debug
```

## 🤝 Getting Help

- 💬 **Discord**: #dev-help channel
- 📧 **Email**: dev@community-goals.org
- 📚 **Docs**: Check `/docs` folder
- 🐛 **Issues**: Create GitHub issue

## 🎯 Next Steps

1. **Explore the codebase** - Start with `src/app/page.tsx`
2. **Make a small change** - Try updating a component
3. **Run tests** - Ensure everything works
4. **Check the roadmap** - See what features need work
5. **Join Discord** - Connect with other contributors

Happy coding! 🚀