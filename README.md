# Community Goals 🎯

> **Achieve your goals through community accountability and support**

[![Next.js](https://img.shields.io/badge/Next.js-15.5.1-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4+-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-black?style=for-the-badge&logo=vercel)](https://vercel.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

## 🌟 Overview

Community Goals is an open-source accountability platform that helps individuals achieve their personal goals through community support, gamification, and beautiful progress visualization. Built with modern web technologies, it offers a comprehensive suite of features for goal tracking, habit formation, and social accountability.

### ✨ Key Features

- 🎯 **Multiple Goal Frameworks**: SMART goals, OKRs, Atomic Habits, 90-day sprints
- 👥 **Accountability Groups**: Join small groups (3-10 members) with similar goals
- 🏆 **Gamification System**: Points, badges, leaderboards, and challenges
- 📊 **Progress Visualization**: GitHub-style heat maps, streak tracking, analytics
- 🔗 **Integrations**: Discord, GitHub, location-based matching
- 📱 **PWA Support**: Native app experience across all devices
- 🌐 **Community-Driven**: Open roadmap, user voting, contribution opportunities

## 🚀 Quick Start

### Prerequisites

- Node.js 18.17+ 
- npm/yarn/pnpm
- PostgreSQL database (we recommend [Neon](https://neon.tech/))

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/community-goals/community-goals.git
   cd community-goals
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local` with your configuration:
   ```env
   # Database
   DATABASE_URL="your_neon_database_url"
   
   # Authentication
   NEXTAUTH_SECRET="your_secret_key"
   NEXTAUTH_URL="http://localhost:3000"
   
   # Optional: Discord Integration
   DISCORD_CLIENT_ID="your_discord_client_id"
   DISCORD_CLIENT_SECRET="your_discord_client_secret"
   ```

4. **Set up the database**
   ```bash
   npm run db:push
   npm run db:seed
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🏗️ Tech Stack

### Core Technologies
- **Framework**: [Next.js 15](https://nextjs.org/) with App Router
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **UI Components**: [shadcn/ui](https://ui.shadcn.com/)
- **Database**: [PostgreSQL](https://www.postgresql.org/) with [Neon](https://neon.tech/)
- **ORM**: [Drizzle ORM](https://orm.drizzle.team/)

### Authentication & Integration
- **Auth**: [NextAuth.js](https://next-auth.js.org/)
- **Discord**: Bot integration for community features
- **AI**: [OpenRouter](https://openrouter.ai/) for goal insights

### Development & Deployment
- **Deployment**: [Vercel](https://vercel.com/)
- **Testing**: [Jest](https://jestjs.io/) + [Playwright](https://playwright.dev/)
- **Linting**: [ESLint](https://eslint.org/) + [Prettier](https://prettier.io/)

## 📁 Project Structure

```
community-goals/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── (auth)/            # Authentication routes
│   │   ├── dashboard/         # User dashboard
│   │   ├── goals/             # Goal management
│   │   ├── groups/            # Group features
│   │   ├── api/               # API routes
│   │   └── globals.css        # Global styles
│   ├── components/            # React components
│   │   ├── ui/                # shadcn/ui components
│   │   ├── auth/              # Authentication components
│   │   ├── dashboard/         # Dashboard components
│   │   ├── goals/             # Goal-related components
│   │   └── community/         # Community features
│   ├── lib/                   # Utility libraries
│   │   ├── db/                # Database schema & config
│   │   ├── auth/              # Authentication logic
│   │   ├── gamification/      # Points & achievements
│   │   └── matching/          # Group matching algorithm
│   └── types/                 # TypeScript type definitions
├── public/                    # Static assets
├── docs/                      # Documentation
├── playwright-tests/          # E2E tests
└── package.json
```

## 🧪 Testing

We use a comprehensive testing strategy:

### Unit Tests (Jest)
```bash
npm run test
npm run test:watch
npm run test:coverage
```

### End-to-End Tests (Playwright)
```bash
npm run test:e2e
npm run test:e2e:ui
```

### Type Checking
```bash
npm run type-check
```

## 🚀 Deployment

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on every push

### Manual Deployment
```bash
npm run build
npm start
```

### Docker
```bash
docker build -t community-goals .
docker run -p 3000:3000 community-goals
```

## 🤝 Contributing

We welcome contributions! See our [Contributing Guide](./CONTRIBUTING.md) for details.

### Quick Contribution Steps
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes
4. Add tests for new functionality
5. Run tests: `npm test`
6. Commit changes: `git commit -m 'Add amazing feature'`
7. Push to branch: `git push origin feature/amazing-feature`
8. Open a Pull Request

### Development Workflow
- 🐛 **Bug Reports**: Use GitHub Issues with bug template
- 💡 **Feature Requests**: Use GitHub Issues with feature template
- 🔧 **Code Style**: We use ESLint + Prettier (auto-formatted)
- ✅ **Testing**: Required for all new features
- 📝 **Documentation**: Update docs for user-facing changes

## 🎯 Roadmap

Check our [public roadmap](https://github.com/community-goals/community-goals/projects) for upcoming features:

- [ ] Mobile apps (React Native)
- [ ] Advanced analytics dashboard
- [ ] AI-powered goal recommendations
- [ ] Integration with fitness trackers
- [ ] Habit streak competitions
- [ ] Video progress updates
- [ ] Mentor matching system

## 🏆 Community

- 💬 **Discord**: [Join our community](https://discord.gg/community-goals)
- 🐦 **Twitter**: [@CommunityGoals](https://twitter.com/CommunityGoals)
- 📧 **Email**: hello@community-goals.org
- 🌐 **Website**: [community-goals.org](https://community-goals.org)

## 📊 Analytics & Metrics

- 👥 **1,200+ Active Users**
- 🎯 **2,500+ Goals Completed**
- 📈 **85% Success Rate**
- 🏆 **150+ Active Groups**

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with ❤️ by the open-source community
- Inspired by atomic habits and social accountability research
- Thanks to all our [contributors](https://github.com/community-goals/community-goals/graphs/contributors)

## 🔗 Links

- [Live Demo](https://community-goals.vercel.app)
- [Documentation](./docs/)
- [API Reference](./docs/api.md)
- [Contributing Guide](./CONTRIBUTING.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)

---

<div align="center">
  <p>Made with ❤️ by the Community Goals team</p>
  <p>⭐ Star us on GitHub if this project helped you!</p>
</div>