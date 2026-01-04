# API Architecture Documentation

## Base URL
```
Development: https://localhost:3002/api/v1
Production:  https://192.168.1.9:3002/api/v1
```

## Authentication

### JWT Token Authentication
All protected endpoints require a Bearer token in the Authorization header:

```http
Authorization: Bearer <jwt_token>
```

### Token Structure
```json
{
  "sub": "user_id",
  "email": "user@example.com",
  "role": "user",
  "iat": 1704268800,
  "exp": 1704355200
}
```

### Token Lifecycle
- **Expiration**: 24 hours
- **Refresh**: Not yet implemented
- **Storage**: localStorage (frontend)

---

## API Modules

### 1. Authentication Module

#### POST `/auth/register`
Register a new user.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  },
  "token": "jwt_token_here"
}
```

#### POST `/auth/login`
Authenticate user and receive JWT token.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123"
}
```

**Response:**
```json
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  },
  "token": "jwt_token_here"
}
```

---

### 2. Analytics Module

#### GET `/analytics/dashboard`
Get dashboard overview statistics.

**Headers:** Authorization required

**Response:**
```json
{
  "totalPosts": 156,
  "publishedPosts": 134,
  "scheduledPosts": 22,
  "averageEngagement": 8.5,
  "totalReach": 45230,
  "engagementTrend": "+12.3%",
  "topPlatform": "linkedin"
}
```

#### GET `/analytics/engagement/trends`
Get engagement trends over time.

**Query Parameters:**
- `period`: "7d" | "30d" | "90d" (default: "30d")
- `platform`: "all" | "linkedin" | "x" | "instagram" | "facebook"

**Response:**
```json
{
  "period": "30d",
  "data": [
    {
      "date": "2026-01-01",
      "likes": 245,
      "comments": 89,
      "shares": 34,
      "views": 4560
    }
  ]
}
```

#### GET `/analytics/platforms/comparison`
Compare performance across platforms.

**Response:**
```json
{
  "platforms": [
    {
      "name": "linkedin",
      "posts": 45,
      "engagement": 12.5,
      "reach": 15000,
      "topPost": {
        "id": "uuid",
        "content": "...",
        "engagement": 45.2
      }
    }
  ]
}
```

#### GET `/analytics/posts/performance`
Get top performing posts.

**Query Parameters:**
- `limit`: number (default: 10)
- `platform`: platform filter
- `period`: time period

**Response:**
```json
{
  "posts": [
    {
      "id": "uuid",
      "content": "Post content...",
      "platform": "linkedin",
      "likes": 234,
      "comments": 45,
      "shares": 23,
      "engagementRate": 15.6,
      "publishedAt": "2026-01-01T10:00:00Z"
    }
  ]
}
```

#### GET `/analytics/ai/insights`
Get AI-generated insights.

**Response:**
```json
{
  "insights": [
    {
      "type": "performance",
      "title": "Best Posting Time",
      "description": "Your posts perform best at 10 AM on Tuesdays",
      "confidence": 0.85,
      "actionable": true
    }
  ],
  "recommendations": [
    {
      "title": "Increase Video Content",
      "reason": "Video posts have 45% higher engagement",
      "priority": "high"
    }
  ]
}
```

#### GET `/analytics/performance/audience`
Get audience demographics and data.

**Response:**
```json
{
  "demographics": {
    "ageGroups": {
      "18-24": 15,
      "25-34": 35,
      "35-44": 30,
      "45-54": 15,
      "55+": 5
    },
    "locations": {
      "United States": 45,
      "United Kingdom": 20,
      "Canada": 15,
      "Others": 20
    },
    "industries": [
      { "name": "Technology", "percentage": 40 },
      { "name": "Finance", "percentage": 25 }
    ]
  },
  "totalFollowers": 12450,
  "growthRate": "+5.2%"
}
```

---

### 3. AI Module

#### POST `/ai/generate`
Generate AI content.

**Request:**
```json
{
  "prompt": "Write a post about AI trends in 2026",
  "platforms": ["linkedin", "x"],
  "tone": "professional",
  "length": "medium",
  "includeHashtags": true,
  "includeEmojis": false
}
```

**Response:**
```json
{
  "content": {
    "linkedin": "Generated LinkedIn content...",
    "x": "Generated X content..."
  },
  "metadata": {
    "model": "gpt-4",
    "qualityScore": 85,
    "sentiment": "positive",
    "readabilityScore": 78
  },
  "hashtags": ["#AI", "#Tech2026", "#Innovation"],
  "suggestedMedia": ["tech-innovation.jpg"]
}
```

#### POST `/ai/generate-all`
Generate content for all connected platforms.

**Request:**
```json
{
  "prompt": "Announce our new product launch",
  "tone": "excited",
  "length": "short"
}
```

**Response:**
```json
{
  "content": {
    "linkedin": "...",
    "x": "...",
    "instagram": "...",
    "facebook": "..."
  },
  "metadata": { /* ... */ }
}
```

#### POST `/ai/quality/analyze`
Analyze content quality.

**Request:**
```json
{
  "content": "Post content to analyze...",
  "platform": "linkedin"
}
```

**Response:**
```json
{
  "overallScore": 85,
  "scores": {
    "clarity": 88,
    "engagement": 82,
    "readability": 85,
    "professionalism": 90
  },
  "suggestions": [
    "Add a call-to-action",
    "Consider using bullet points"
  ],
  "sentiment": {
    "overall": "positive",
    "score": 0.78
  }
}
```

#### POST `/ai/sentiment/analyze`
Analyze content sentiment.

**Request:**
```json
{
  "content": "Content to analyze..."
}
```

**Response:**
```json
{
  "sentiment": "positive",
  "score": 0.85,
  "emotions": {
    "joy": 0.7,
    "trust": 0.8,
    "anticipation": 0.6
  },
  "subjectivity": 0.5
}
```

#### POST `/ai/image/generate`
Generate AI images.

**Request:**
```json
{
  "prompt": "Modern tech startup office",
  "style": "photographic",
  "size": "1024x1024",
  "platform": "instagram"
}
```

**Response:**
```json
{
  "imageUrl": "https://example.com/generated-image.jpg",
  "metadata": {
    "model": "dall-e-3",
    "prompt": "Enhanced prompt...",
    "size": "1024x1024"
  }
}
```

---

### 4. Content Module

#### GET `/content/posts`
Get user's posts with filtering.

**Query Parameters:**
- `status`: "all" | "draft" | "scheduled" | "published"
- `platform`: platform filter
- `page`: number (default: 1)
- `limit`: number (default: 20)

**Response:**
```json
{
  "posts": [
    {
      "id": "uuid",
      "content": "Post content...",
      "platforms": ["linkedin", "x"],
      "status": "published",
      "mediaUrls": [],
      "hashtags": ["#tech"],
      "createdAt": "2026-01-01T10:00:00Z"
    }
  ],
  "pagination": {
    "total": 156,
    "page": 1,
    "limit": 20,
    "totalPages": 8
  }
}
```

#### GET `/content/templates`
Get content templates.

**Response:**
```json
{
  "templates": [
    {
      "id": "uuid",
      "name": "Product Launch",
      "template": "Excited to announce {{product_name}}!...",
      "platforms": ["linkedin", "x"],
      "variables": ["product_name", "launch_date"],
      "usageCount": 15
    }
  ]
}
```

#### POST `/content/templates`
Create new content template.

**Request:**
```json
{
  "name": "Weekly Update",
  "template": "This week: {{updates}}",
  "platforms": ["linkedin"],
  "variables": ["updates"]
}
```

---

### 5. Scheduler Module

#### GET `/scheduler/pending`
Get all scheduled posts.

**Response:**
```json
{
  "scheduled": [
    {
      "id": "uuid",
      "postId": "uuid",
      "platforms": ["linkedin"],
      "scheduledFor": "2026-01-05T10:00:00Z",
      "status": "pending",
      "content": "..."
    }
  ]
}
```

#### GET `/scheduler/stats`
Get scheduler statistics.

**Response:**
```json
{
  "totalScheduled": 22,
  "thisWeek": 8,
  "thisMonth": 22,
  "byPlatform": {
    "linkedin": 10,
    "x": 8,
    "instagram": 4
  },
  "nextPost": {
    "scheduledFor": "2026-01-04T09:00:00Z",
    "platform": "linkedin"
  }
}
```

#### POST `/scheduler/generate/:userId`
Schedule a post for publishing.

**Request:**
```json
{
  "postId": "uuid",
  "platforms": ["linkedin", "x"],
  "scheduledFor": "2026-01-10T10:00:00Z",
  "options": {
    "autoRetry": true,
    "notifyOnPublish": true
  }
}
```

#### DELETE `/scheduler/:id/cancel`
Cancel a scheduled post.

---

### 6. Media Module

#### GET `/media/list`
Get user's media library.

**Query Parameters:**
- `type`: "all" | "image" | "video"
- `page`: number
- `limit`: number

**Response:**
```json
{
  "media": [
    {
      "id": "uuid",
      "filename": "image.jpg",
      "url": "https://...",
      "type": "image",
      "size": 245680,
      "dimensions": "1920x1080",
      "uploadedAt": "2026-01-01T10:00:00Z"
    }
  ]
}
```

#### GET `/media/stats`
Get media storage statistics.

**Response:**
```json
{
  "totalFiles": 245,
  "totalSize": 1250000000,
  "usedStorageGB": 1.25,
  "availableStorageGB": 8.75,
  "byType": {
    "images": 200,
    "videos": 45
  }
}
```

#### POST `/media/generate`
Generate AI media (image).

#### POST `/media/upload`
Upload media file.

**Request:** multipart/form-data
- `file`: File

---

### 7. Publisher Module

#### GET `/publisher/stats`
Get publisher statistics.

**Response:**
```json
{
  "totalPublished": 134,
  "successRate": 98.5,
  "lastPublished": "2026-01-03T08:00:00Z",
  "byPlatform": {
    "linkedin": { "total": 56, "success": 56, "failed": 0 },
    "x": { "total": 45, "success": 44, "failed": 1 }
  }
}
```

#### GET `/publisher/published`
Get recently published posts.

**Query Parameters:**
- `limit`: number
- `platform`: platform filter

**Response:**
```json
{
  "posts": [
    {
      "id": "uuid",
      "platform": "linkedin",
      "platformUrl": "https://linkedin.com/post/...",
      "likes": 45,
      "comments": 12,
      "shares": 5,
      "publishedAt": "2026-01-03T08:00:00Z"
    }
  ]
}
```

#### POST `/publisher/publish`
Manually publish a post.

---

### 8. Accounts Module

#### GET `/accounts`
Get connected social accounts.

**Response:**
```json
{
  "accounts": [
    {
      "id": "uuid",
      "platform": "linkedin",
      "username": "johndoe",
      "displayName": "John Doe",
      "status": "active",
      "profileUrl": "https://linkedin.com/in/johndoe",
      "connectedAt": "2026-01-01T00:00:00Z"
    }
  ]
}
```

#### POST `/accounts/connect`
Connect a new social account.

#### DELETE `/accounts/:platform`
Disconnect a social account.

---

### 9. Users Module

#### GET `/users/me`
Get current user profile.

**Response:**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "profilePicture": "https://...",
  "role": "user",
  "createdAt": "2026-01-01T00:00:00Z"
}
```

#### GET `/users/preferences`
Get user preferences.

**Response:**
```json
{
  "aiPreferences": {
    "defaultTone": "professional",
    "defaultLength": "medium",
    "favoriteModel": "gpt-4"
  },
  "notificationSettings": {
    "email": true,
    "push": false
  },
  "timezone": "America/New_York",
  "theme": "dark"
}
```

#### PUT `/users/preferences`
Update user preferences.

---

### 10. OAuth Module

#### GET `/oauth/x/authorize`
Initiate X (Twitter) OAuth flow.

#### GET `/oauth/x/callback`
X OAuth callback handler.

#### GET `/oauth/linkedin/authorize`
Initiate LinkedIn OAuth flow.

#### GET `/oauth/linkedin/callback`
LinkedIn OAuth callback handler.

#### GET `/oauth/instagram/authorize`
Initiate Instagram OAuth flow.

#### GET `/oauth/instagram/callback`
Instagram OAuth callback handler.

---

## Error Handling

### Standard Error Response
```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request",
  "details": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

### HTTP Status Codes
- `200` OK - Success
- `201` Created - Resource created
- `400` Bad Request - Validation error
- `401` Unauthorized - Authentication required
- `403` Forbidden - Insufficient permissions
- `404` Not Found - Resource not found
- `429` Too Many Requests - Rate limit exceeded
- `500` Internal Server Error - Server error

---

## Rate Limiting

### Global Rate Limits
- **Authenticated Users**: 100 requests/minute
- **Unauthenticated**: 20 requests/minute

### Endpoint-Specific Limits
- **AI Generation**: 10 requests/minute
- **Media Upload**: 20 uploads/hour
- **Publishing**: 30 posts/hour

### Rate Limit Headers
```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1704268800
```

---

## Pagination

### Standard Pagination
```
GET /content/posts?page=1&limit=20
```

**Response:**
```json
{
  "data": [ /* ... */ ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 156,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

## Versioning

- Current version: `v1`
- Version in URL: `/api/v1`
- Deprecation notice: 6 months advance notice
- Backward compatibility: Maintained for 12 months

---

## CORS Configuration

```javascript
{
  origin: ['https://192.168.1.9:3001', 'http://localhost:3001'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  credentials: true
}
```

---

## API Client (Frontend)

Location: `/frontend/lib/api.ts`

Usage:
```typescript
import { api } from '@/lib/api';

// With authentication
const token = localStorage.getItem('token');
const stats = await api.getDashboardStats(token);
const posts = await api.getPosts(token, { status: 'published' });
```
