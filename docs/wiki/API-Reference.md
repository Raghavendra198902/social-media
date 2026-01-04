# API Reference

Complete API documentation for the Daily AI Social Media Platform.

**Base URL:** `https://localhost:3002/api/v1`

**Authentication:** Bearer Token (JWT)

---

## Table of Contents

1. [Authentication](#authentication)
2. [Analytics](#analytics)
3. [AI Services](#ai-services)
4. [Content Management](#content-management)
5. [Scheduler](#scheduler)
6. [Media](#media)
7. [Publisher](#publisher)
8. [Accounts](#accounts)
9. [Users](#users)
10. [OAuth](#oauth)

---

## Authentication

### Register User

**POST** `/auth/register`

Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123",
  "firstName": "John",
  "lastName": "Doe"
}
```

**Response:** `201 Created`
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "user",
    "createdAt": "2026-01-03T14:00:00Z"
  }
}
```

### Login

**POST** `/auth/login`

Authenticate user and get JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Response:** `200 OK`
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid credentials
- `400 Bad Request`: Validation error

---

## Analytics

### Get Dashboard Stats

**GET** `/analytics/dashboard`

Get overview statistics for dashboard.

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Response:** `200 OK`
```json
{
  "totalPosts": 142,
  "publishedPosts": 138,
  "scheduledPosts": 4,
  "totalEngagement": 15420,
  "avgEngagementRate": 4.8,
  "topPlatform": "linkedin",
  "connectedAccounts": 3
}
```

### Get Engagement Trends

**GET** `/analytics/engagement/trends`

Get engagement metrics over time.

**Query Parameters:**
- `period` - Time period (7d, 30d, 90d, 1y)
- `platform` - Filter by platform (optional)

**Example:**
```bash
GET /analytics/engagement/trends?period=30d&platform=linkedin
```

**Response:** `200 OK`
```json
{
  "period": "30d",
  "platform": "linkedin",
  "data": [
    {
      "date": "2026-01-01",
      "likes": 245,
      "comments": 42,
      "shares": 18,
      "impressions": 3420
    },
    // ... more data points
  ],
  "summary": {
    "totalLikes": 7200,
    "totalComments": 980,
    "totalShares": 420,
    "avgEngagementRate": 5.2
  }
}
```

### Platform Comparison

**GET** `/analytics/platform/comparison`

Compare performance across platforms.

**Query Parameters:**
- `startDate` - Start date (ISO 8601)
- `endDate` - End date (ISO 8601)

**Response:** `200 OK`
```json
{
  "comparison": [
    {
      "platform": "linkedin",
      "totalPosts": 45,
      "totalEngagement": 8420,
      "avgEngagementRate": 6.8,
      "likes": 5200,
      "comments": 2100,
      "shares": 1120
    },
    // ... other platforms
  ]
}
```

### Get Top Posts

**GET** `/analytics/posts/performance`

Get top performing posts.

**Query Parameters:**
- `limit` - Number of posts (default: 10)
- `platform` - Filter by platform (optional)
- `sortBy` - Sort criteria (engagement, likes, comments, shares)

**Response:** `200 OK`
```json
{
  "posts": [
    {
      "id": "uuid",
      "content": "Post content...",
      "platforms": ["linkedin"],
      "publishedAt": "2026-01-01T10:00:00Z",
      "metrics": {
        "likes": 542,
        "comments": 89,
        "shares": 45,
        "impressions": 12400,
        "engagementRate": 5.5
      }
    }
    // ... more posts
  ]
}
```

### Get AI Insights

**GET** `/analytics/insights`

Get AI-generated insights and recommendations.

**Response:** `200 OK`
```json
{
  "insights": [
    {
      "type": "best_time",
      "platform": "linkedin",
      "recommendation": "Post between 9-11 AM for 40% higher engagement",
      "confidence": 0.89
    },
    {
      "type": "content_type",
      "recommendation": "Include images for 2.3x more engagement",
      "data": {
        "withImages": 8.4,
        "withoutImages": 3.6
      }
    }
    // ... more insights
  ]
}
```

---

## AI Services

### Generate Content

**POST** `/ai/generate`

Generate AI content for single platform.

**Request Body:**
```json
{
  "prompt": "Write about AI trends in 2026",
  "platforms": ["linkedin"],
  "tone": "professional",
  "length": "medium",
  "includeHashtags": true,
  "targetAudience": "tech professionals"
}
```

**Response:** `200 OK`
```json
{
  "content": "The AI landscape in 2026 shows remarkable transformation...",
  "hashtags": ["#AI", "#TechTrends", "#Innovation2026"],
  "quality": {
    "overallScore": 87,
    "readability": 92,
    "grammar": 98,
    "engagement": 82,
    "suggestions": ["Consider adding a question to boost engagement"]
  },
  "metadata": {
    "provider": "openai",
    "model": "gpt-4",
    "tokensUsed": 450,
    "cost": 0.0135
  }
}
```

### Generate for All Platforms

**POST** `/ai/generate-all`

Generate optimized content for all platforms simultaneously.

**Request Body:**
```json
{
  "prompt": "Announce our new product launch",
  "tone": "excited",
  "length": "medium"
}
```

**Response:** `200 OK`
```json
{
  "generated": {
    "linkedin": {
      "content": "Professional version...",
      "hashtags": ["#ProductLaunch", "#Innovation"]
    },
    "x": {
      "content": "Short, engaging tweet...",
      "hashtags": ["#NewProduct", "#TechLaunch"]
    },
    "instagram": {
      "content": "Visual-focused caption...",
      "hashtags": ["#Product", "#Launch", "#Tech"]
    },
    "facebook": {
      "content": "Conversational post...",
      "hashtags": ["#NewProduct"]
    }
  },
  "metadata": {
    "totalCost": 0.042,
    "generationTime": 3.2
  }
}
```

### Analyze Quality

**POST** `/ai/analyze/quality`

Analyze content quality and get improvement suggestions.

**Request Body:**
```json
{
  "content": "Your post content here",
  "platform": "linkedin"
}
```

**Response:** `200 OK`
```json
{
  "overallScore": 85,
  "breakdown": {
    "readability": {
      "score": 88,
      "fleschScore": 65.2,
      "gradeLevel": 8
    },
    "grammar": {
      "score": 95,
      "errors": 1,
      "suggestions": ["Consider using 'its' instead of 'it's'"]
    },
    "clarity": {
      "score": 82,
      "avgSentenceLength": 18,
      "complexWords": 12
    },
    "engagement": {
      "score": 78,
      "hasQuestion": false,
      "hasCTA": true,
      "emotionalWords": 5
    }
  },
  "suggestions": [
    "Add a question to boost engagement",
    "Consider breaking long sentences",
    "Include more emotional words"
  ]
}
```

### Analyze Sentiment

**POST** `/ai/analyze/sentiment`

Analyze sentiment and emotional tone of content.

**Request Body:**
```json
{
  "content": "Your post content here"
}
```

**Response:** `200 OK`
```json
{
  "sentiment": "positive",
  "score": 0.78,
  "emotions": {
    "joy": 0.65,
    "trust": 0.72,
    "anticipation": 0.58,
    "surprise": 0.12
  },
  "tone": {
    "analytical": 0.42,
    "confident": 0.68,
    "tentative": 0.15
  }
}
```

### Generate Image

**POST** `/ai/generate/image`

Generate AI image using DALL-E 3.

**Request Body:**
```json
{
  "prompt": "A futuristic city with AI technology",
  "size": "1024x1024",
  "quality": "hd",
  "style": "vivid"
}
```

**Response:** `200 OK`
```json
{
  "imageUrl": "https://storage.example.com/generated/uuid.png",
  "revisedPrompt": "Enhanced prompt used by DALL-E",
  "metadata": {
    "provider": "openai",
    "model": "dall-e-3",
    "size": "1024x1024",
    "cost": 0.08
  }
}
```

---

## Content Management

### Get Posts

**GET** `/content/posts`

Get user's posts with filtering and pagination.

**Query Parameters:**
- `status` - Filter by status (draft, scheduled, published, failed)
- `platform` - Filter by platform
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20)
- `sortBy` - Sort field (createdAt, publishedAt, engagement)
- `order` - Sort order (asc, desc)

**Example:**
```bash
GET /content/posts?status=published&platform=linkedin&page=1&limit=10
```

**Response:** `200 OK`
```json
{
  "posts": [
    {
      "id": "uuid",
      "content": "Post content...",
      "platforms": ["linkedin"],
      "status": "published",
      "hashtags": ["#AI", "#Tech"],
      "mediaUrls": ["https://..."],
      "publishedAt": "2026-01-01T10:00:00Z",
      "engagement": {
        "likes": 245,
        "comments": 42,
        "shares": 18
      }
    }
    // ... more posts
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalPages": 15,
    "totalItems": 142
  }
}
```

### Create Post

**POST** `/content/posts`

Create a new post (draft).

**Request Body:**
```json
{
  "content": "Your post content here",
  "platforms": ["linkedin", "x"],
  "hashtags": ["#AI", "#Tech"],
  "mediaUrls": ["https://..."],
  "aiMetadata": {
    "qualityScore": 87,
    "sentiment": "positive"
  }
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "content": "Your post content here",
  "status": "draft",
  "createdAt": "2026-01-03T14:00:00Z"
}
```

### Update Post

**PATCH** `/content/posts/:id`

Update existing post.

**Request Body:**
```json
{
  "content": "Updated content",
  "platforms": ["linkedin"],
  "status": "draft"
}
```

**Response:** `200 OK`

### Delete Post

**DELETE** `/content/posts/:id`

Delete a post.

**Response:** `204 No Content`

---

## Scheduler

### Schedule Post

**POST** `/scheduler/generate/:userId`

Schedule a post for future publishing.

**Path Parameters:**
- `userId` - User ID

**Request Body:**
```json
{
  "postId": "uuid",
  "platforms": ["linkedin"],
  "scheduledFor": "2026-01-10T09:00:00Z"
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "postId": "uuid",
  "platforms": ["linkedin"],
  "scheduledFor": "2026-01-10T09:00:00Z",
  "status": "pending",
  "createdAt": "2026-01-03T14:00:00Z"
}
```

### Get Scheduled Posts

**GET** `/scheduler/scheduled/:userId`

Get all scheduled posts for user.

**Query Parameters:**
- `status` - Filter by status (pending, processing, completed, failed)
- `platform` - Filter by platform

**Response:** `200 OK`
```json
{
  "scheduled": [
    {
      "id": "uuid",
      "post": {
        "id": "uuid",
        "content": "Post content...",
        "platforms": ["linkedin"]
      },
      "scheduledFor": "2026-01-10T09:00:00Z",
      "status": "pending",
      "createdAt": "2026-01-03T14:00:00Z"
    }
    // ... more scheduled posts
  ]
}
```

### Get Scheduler Stats

**GET** `/scheduler/stats/:userId`

Get scheduler statistics for user.

**Response:** `200 OK`
```json
{
  "totalScheduled": 15,
  "pending": 12,
  "processing": 1,
  "completed": 142,
  "failed": 2,
  "nextScheduled": "2026-01-04T09:00:00Z"
}
```

---

## Media

### Upload Media

**POST** `/media/upload`

Upload image or video.

**Headers:**
```
Content-Type: multipart/form-data
Authorization: Bearer YOUR_TOKEN
```

**Form Data:**
- `file` - Media file (image/video)
- `type` - Media type (image or video)

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "url": "https://storage.example.com/media/uuid.jpg",
  "type": "image",
  "size": 245680,
  "dimensions": {
    "width": 1920,
    "height": 1080
  },
  "createdAt": "2026-01-03T14:00:00Z"
}
```

### Get Media List

**GET** `/media`

Get user's media library.

**Query Parameters:**
- `type` - Filter by type (image, video)
- `page` - Page number
- `limit` - Items per page

**Response:** `200 OK`
```json
{
  "media": [
    {
      "id": "uuid",
      "url": "https://storage.example.com/media/uuid.jpg",
      "type": "image",
      "size": 245680,
      "dimensions": {
        "width": 1920,
        "height": 1080
      },
      "createdAt": "2026-01-03T14:00:00Z"
    }
    // ... more media
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "totalPages": 5,
    "totalItems": 87
  }
}
```

### Get Media Stats

**GET** `/media/stats`

Get media library statistics.

**Response:** `200 OK`
```json
{
  "totalMedia": 87,
  "totalImages": 72,
  "totalVideos": 15,
  "totalSize": 145678900,
  "storageUsed": "139 MB",
  "storageLimit": "1 GB"
}
```

---

## Publisher

### Publish Post

**POST** `/publisher/publish`

Publish post immediately to platforms.

**Request Body:**
```json
{
  "postId": "uuid",
  "platforms": ["linkedin", "x"],
  "content": "Post content...",
  "mediaUrls": ["https://..."],
  "hashtags": ["#AI"]
}
```

**Response:** `200 OK`
```json
{
  "results": [
    {
      "platform": "linkedin",
      "status": "success",
      "platformPostId": "external_id",
      "publishedAt": "2026-01-03T14:00:00Z"
    },
    {
      "platform": "x",
      "status": "success",
      "platformPostId": "external_id",
      "publishedAt": "2026-01-03T14:00:05Z"
    }
  ]
}
```

### Get Published Posts

**GET** `/publisher/published`

Get published posts.

**Query Parameters:**
- `platform` - Filter by platform
- `status` - Filter by status (success, failed)

**Response:** `200 OK`
```json
{
  "published": [
    {
      "id": "uuid",
      "postId": "uuid",
      "platform": "linkedin",
      "platformPostId": "external_id",
      "status": "success",
      "publishedAt": "2026-01-03T14:00:00Z",
      "engagement": {
        "likes": 45,
        "comments": 12,
        "shares": 5
      }
    }
    // ... more published posts
  ]
}
```

### Get Publisher Stats

**GET** `/publisher/stats`

Get publisher statistics.

**Response:** `200 OK`
```json
{
  "totalPublished": 142,
  "successful": 138,
  "failed": 4,
  "byPlatform": {
    "linkedin": 58,
    "x": 45,
    "instagram": 25,
    "facebook": 14
  },
  "lastPublished": "2026-01-03T10:00:00Z"
}
```

---

## Accounts

### Get Connected Accounts

**GET** `/accounts`

Get user's connected social media accounts.

**Response:** `200 OK`
```json
{
  "accounts": [
    {
      "id": "uuid",
      "platform": "linkedin",
      "platformUserId": "external_id",
      "platformUsername": "johndoe",
      "isActive": true,
      "connectedAt": "2026-01-01T10:00:00Z",
      "lastSync": "2026-01-03T14:00:00Z"
    }
    // ... more accounts
  ]
}
```

### Disconnect Account

**DELETE** `/accounts/:accountId`

Disconnect a social media account.

**Response:** `204 No Content`

---

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Invalid or expired token"
}
```

### 403 Forbidden
```json
{
  "statusCode": 403,
  "message": "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Resource not found"
}
```

### 429 Too Many Requests
```json
{
  "statusCode": 429,
  "message": "Rate limit exceeded",
  "retryAfter": 60
}
```

### 500 Internal Server Error
```json
{
  "statusCode": 500,
  "message": "Internal server error",
  "requestId": "uuid"
}
```

---

## Rate Limiting

API requests are rate limited:

- **Free tier:** 100 requests/hour
- **Pro tier:** 1000 requests/hour
- **Enterprise:** Custom limits

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 87
X-RateLimit-Reset: 1704290400
```

---

**Last Updated:** January 3, 2026
