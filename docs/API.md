# API Documentation

## Overview

The Community Goals API provides RESTful endpoints for managing users, goals, groups, and community features. All endpoints return JSON responses and follow standard HTTP status codes.

## Base URL

```
Production: https://community-goals.vercel.app/api
Development: http://localhost:3000/api
```

## Authentication

Most endpoints require authentication using NextAuth.js sessions. Include the session cookie in your requests.

```typescript
// Client-side authentication check
import { useSession } from 'next-auth/react'

const { data: session, status } = useSession()
```

## Endpoints

### Authentication

#### POST `/api/auth/register`
Register a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### Goals

#### GET `/api/goals`
Retrieve user's goals.

**Query Parameters:**
- `status` (optional): `active`, `completed`, `paused`
- `framework` (optional): `smart`, `okr`, `atomic`, `sprint`
- `limit` (optional): Number of goals to return (default: 20)

**Response:**
```json
{
  "goals": [
    {
      "id": "uuid",
      "title": "Learn TypeScript",
      "description": "Master TypeScript fundamentals",
      "framework": "smart",
      "status": "active",
      "progress": 65,
      "createdAt": "2024-01-01T00:00:00Z",
      "targetDate": "2024-12-31T00:00:00Z"
    }
  ],
  "total": 5,
  "page": 1
}
```

#### POST `/api/goals`
Create a new goal.

**Request Body:**
```json
{
  "title": "Learn Next.js",
  "description": "Build a full-stack application",
  "framework": "smart",
  "targetDate": "2024-12-31",
  "isPublic": true,
  "tags": ["development", "learning"]
}
```

#### PUT `/api/goals/[id]`
Update an existing goal.

#### DELETE `/api/goals/[id]`
Delete a goal.

### Groups

#### GET `/api/groups`
Get user's accountability groups.

**Response:**
```json
{
  "groups": [
    {
      "id": "uuid",
      "name": "Fitness Goals 2024",
      "description": "Supporting each other's fitness journey",
      "memberCount": 8,
      "maxMembers": 10,
      "isPublic": false,
      "joinedAt": "2024-01-15T00:00:00Z"
    }
  ]
}
```

#### POST `/api/groups`
Create a new accountability group.

#### POST `/api/groups/[id]/join`
Join an existing group.

#### POST `/api/groups/[id]/leave`
Leave a group.

### Progress

#### POST `/api/progress`
Log progress for a goal.

**Request Body:**
```json
{
  "goalId": "uuid",
  "type": "checkin",
  "value": 1,
  "notes": "Completed 30-minute workout"
}
```

#### GET `/api/progress/[goalId]`
Get progress history for a goal.

### Gamification

#### GET `/api/gamification/points`
Get user's points and achievements.

**Response:**
```json
{
  "totalPoints": 1250,
  "level": 5,
  "achievements": [
    {
      "id": "first_goal",
      "name": "Goal Setter",
      "description": "Created your first goal",
      "earnedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "weeklyPoints": 150
}
```

#### GET `/api/gamification/leaderboard`
Get community leaderboard.

### Community

#### GET `/api/community/feed`
Get community activity feed.

#### POST `/api/community/reactions`
React to community posts.

## Error Handling

The API uses standard HTTP status codes:

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

**Error Response Format:**
```json
{
  "error": "Invalid request data",
  "code": "VALIDATION_ERROR",
  "details": {
    "field": "email",
    "message": "Email is required"
  }
}
```

## Rate Limiting

- **General endpoints**: 100 requests per minute
- **Authentication**: 5 requests per minute
- **Progress logging**: 30 requests per minute

## Webhooks

Subscribe to real-time events:

- `goal.created`
- `goal.completed`
- `group.joined`
- `achievement.earned`

## SDK Examples

### JavaScript/TypeScript
```typescript
import { GoalsAPI } from '@community-goals/sdk'

const api = new GoalsAPI({
  baseURL: 'https://community-goals.vercel.app/api',
  apiKey: 'your-api-key'
})

// Create a goal
const goal = await api.goals.create({
  title: 'Learn React',
  framework: 'smart'
})

// Log progress
await api.progress.log(goal.id, {
  type: 'checkin',
  value: 1
})
```

## Support

For API support:
- 📧 Email: api@community-goals.org
- 💬 Discord: #api-support channel
- 📚 Docs: https://docs.community-goals.org