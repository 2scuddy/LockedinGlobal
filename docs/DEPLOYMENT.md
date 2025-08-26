# Deployment Guide

## Overview

Community Goals can be deployed to various platforms. This guide covers the most common deployment options.

## Vercel (Recommended)

Vercel is the recommended deployment platform for Next.js applications.

### Prerequisites
- GitHub account
- Vercel account
- Neon PostgreSQL database

### Step-by-Step Deployment

1. **Push to GitHub**
   ```bash
   git push origin main
   ```

2. **Connect to Vercel**
   - Visit [vercel.com](https://vercel.com)
   - Click "Import Project"
   - Select your GitHub repository

3. **Configure Environment Variables**
   Add these in Vercel Dashboard → Settings → Environment Variables:
   ```env
   DATABASE_URL=your_neon_database_url
   NEXTAUTH_SECRET=your_nextauth_secret
   NEXTAUTH_URL=https://your-app.vercel.app
   DISCORD_CLIENT_ID=your_discord_client_id
   DISCORD_CLIENT_SECRET=your_discord_client_secret
   OPENROUTER_API_KEY=your_openrouter_api_key
   ```

4. **Deploy**
   - Click "Deploy"
   - Vercel will automatically build and deploy your app

### Automatic Deployments
- **Production**: Deploys from `main` branch
- **Preview**: Deploys from feature branches
- **Environment**: Each deployment gets a unique URL

## Docker Deployment

### Dockerfile
```dockerfile
FROM node:18-alpine AS base
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Build application
COPY . .
RUN npm run build

# Production image
FROM node:18-alpine AS runner
WORKDIR /app

ENV NODE_ENV production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=base /app/public ./public
COPY --from=base --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=base --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT 3000

CMD ["node", "server.js"]
```

### Build and Run
```bash
# Build image
docker build -t community-goals .

# Run container
docker run -p 3000:3000 --env-file .env.local community-goals
```

### Docker Compose
```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
      - NEXTAUTH_URL=${NEXTAUTH_URL}
    depends_on:
      - postgres

  postgres:
    image: postgres:15
    environment:
      - POSTGRES_DB=community_goals
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

volumes:
  postgres_data:
```

## Railway

### Deploy to Railway
1. **Install Railway CLI**
   ```bash
   npm install -g @railway/cli
   ```

2. **Login and Initialize**
   ```bash
   railway login
   railway init
   ```

3. **Add Environment Variables**
   ```bash
   railway variables set DATABASE_URL=your_database_url
   railway variables set NEXTAUTH_SECRET=your_secret
   ```

4. **Deploy**
   ```bash
   railway up
   ```

## Netlify

### Build Settings
- **Build Command**: `npm run build`
- **Publish Directory**: `out`
- **Node Version**: 18

### Next.js Configuration
```javascript
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true
  }
}

module.exports = nextConfig
```

## AWS (EC2/ECS)

### EC2 Deployment
1. **Launch EC2 Instance**
   - Choose Ubuntu 22.04 LTS
   - Configure security groups (ports 22, 80, 443)

2. **Install Dependencies**
   ```bash
   # Update system
   sudo apt update && sudo apt upgrade -y

   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs

   # Install PM2
   sudo npm install -g pm2
   ```

3. **Deploy Application**
   ```bash
   # Clone repository
   git clone https://github.com/your-username/community-goals.git
   cd community-goals

   # Install dependencies
   npm install

   # Build application
   npm run build

   # Start with PM2
   pm2 start npm --name "community-goals" -- start
   pm2 startup
   pm2 save
   ```

4. **Configure Nginx**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

## Environment Variables

### Required Variables
```env
# Database
DATABASE_URL="postgresql://username:password@host:port/database"

# Authentication
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="https://your-domain.com"

# Optional: Discord Integration
DISCORD_CLIENT_ID="your_discord_client_id"
DISCORD_CLIENT_SECRET="your_discord_client_secret"
DISCORD_BOT_TOKEN="your_discord_bot_token"

# Optional: AI Features
OPENROUTER_API_KEY="your_openrouter_api_key"

# Optional: Analytics
NEXT_PUBLIC_ANALYTICS_ID="your_analytics_id"
```

### Environment-Specific Variables
```env
# Production
NODE_ENV=production
NEXT_TELEMETRY_DISABLED=1

# Development
NODE_ENV=development
NEXT_TELEMETRY_DISABLED=1
```

## Database Setup

### Neon (Recommended)
1. Create account at [neon.tech](https://neon.tech)
2. Create new project
3. Copy connection string
4. Run migrations:
   ```bash
   npm run db:push
   npm run db:seed
   ```

### Self-Hosted PostgreSQL
```bash
# Install PostgreSQL
sudo apt install postgresql postgresql-contrib

# Create database
sudo -u postgres createdb community_goals

# Create user
sudo -u postgres createuser --interactive
```

## Domain & SSL

### Custom Domain
1. **Add Domain to Platform**
   - Vercel: Project Settings → Domains
   - Railway: Project → Settings → Domains

2. **Configure DNS**
   ```
   Type: CNAME
   Name: @
   Value: your-platform-domain
   ```

### SSL Certificate
Most platforms provide automatic SSL:
- **Vercel**: Automatic with Let's Encrypt
- **Railway**: Automatic SSL
- **Self-hosted**: Use Certbot

## Performance Optimization

### Build Optimizations
```javascript
// next.config.js
const nextConfig = {
  experimental: {
    optimizeCss: true,
    scrollRestoration: true
  },
  images: {
    formats: ['image/webp', 'image/avif']
  },
  compress: true
}
```

### CDN Configuration
- Enable gzip compression
- Set appropriate cache headers
- Use image optimization
- Minify CSS/JS

## Monitoring

### Application Monitoring
- **Vercel**: Built-in analytics
- **Sentry**: Error tracking
- **LogRocket**: Session replay

### Database Monitoring
- Connection pooling
- Query optimization
- Index monitoring

## Troubleshooting

### Common Issues

**Build Failures**
```bash
# Clear Next.js cache
npm run clean
rm -rf .next

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

**Database Connection**
```bash
# Test connection
npm run db:studio

# Check environment variables
echo $DATABASE_URL
```

**Environment Variables**
- Ensure all required variables are set
- Check for typos in variable names
- Verify variable values are correct

### Support
- 📧 Email: deploy@community-goals.org
- 💬 Discord: #deployment-help
- 📚 Docs: Full deployment guides