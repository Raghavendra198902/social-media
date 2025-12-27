# API Quick Reference

**Daily AI Social Media Platform**  
Quick reference for all API endpoints and common operations.

---

## Base URL

```
Local: http://localhost:3000/api/v1
Production: https://yourdomain.com/api/v1
```

---

## Authentication

### Register New User
```bash
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "name": "John Doe"
}

# Response
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "userId": "uuid",
  "email": "user@example.com"
}
```

### Login
```bash
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}

# Response
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "userId": "uuid"
}
```

### Get Profile
```bash
GET /auth/profile
Authorization: Bearer {token}

# Response
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "John Doe"
}
```

---

## AI Content Generation

### Generate for Single Platform
```bash
POST /ai/generate
Authorization: Bearer {token}
Content-Type: application/json

{
  "platform": "instagram",  # or "linkedin", "x"
  "userId": "uuid"
}

# Response
{
  "topic": "AI Innovation",
  "platform": "instagram",
  "body": "Content text...",
  "hashtags": ["#AI", "#Tech"],
  "media": ["/uploads/media/image.png"],
  "metadata": {
    "generatedAt": "2025-12-26T10:00:00Z",
    "model": "gpt-4-turbo-preview",
    "hasMedia": true
  }
}
```

### Generate for All Platforms
```bash
POST /ai/generate-all
Authorization: Bearer {token}
Content-Type: application/json

{
  "userId": "uuid"
}

# Response
[
  { /* LinkedIn content */ },
  { /* X content */ },
  { /* Instagram content */ }
]
```

---

## Media Generation

### Generate Single Image
```bash
POST /media/generate
Authorization: Bearer {token}
Content-Type: application/json

{
  "contentId": "uuid",
  "prompt": "A professional image about AI",
  "size": "1024x1024",        # or "1792x1024", "1024x1792"
  "quality": "standard",       # or "hd"
  "style": "vivid"            # or "natural"
}

# Response
{
  "success": true,
  "mediaAssetId": "uuid",
  "fileUrl": "/uploads/media/image.png",
  "metadata": {
    "source": "dalle-3",
    "prompt": "...",
    "revised_prompt": "..."
  }
}
```

### Generate Carousel
```bash
POST /media/carousel
Authorization: Bearer {token}
Content-Type: application/json

{
  "contentId": "uuid",
  "prompts": [
    "First image about AI",
    "Second image about tech",
    "Third image about innovation"
  ]
}

# Response
[
  { "success": true, "fileUrl": "..." },
  { "success": true, "fileUrl": "..." },
  { "success": true, "fileUrl": "..." }
]
```

### Get Media for Content
```bash
GET /media/content/{contentId}
Authorization: Bearer {token}

# Response
[
  {
    "id": "uuid",
    "contentId": "uuid",
    "mediaType": "image",
    "fileUrl": "/uploads/media/image.png",
    "createdAt": "2025-12-26T10:00:00Z"
  }
]
```

### Delete Media
```bash
DELETE /media/{mediaAssetId}
Authorization: Bearer {token}

# Response
{
  "message": "Media deleted successfully"
}
```

### Get Media Statistics
```bash
GET /media/stats
Authorization: Bearer {token}

# Response
{
  "totalAssets": 42,
  "bySource": {
    "dalle-3": 30,
    "placeholder": 12
  },
  "totalSizeEstimate": "~50.40 MB"
}
```

### Check Configuration
```bash
GET /media/config
Authorization: Bearer {token}

# Response
{
  "openAIConfigured": true,
  "supportedModels": ["dall-e-3"],
  "supportedSizes": ["1024x1024", "1792x1024", "1024x1792"],
  "supportedQualities": ["standard", "hd"],
  "supportedStyles": ["natural", "vivid"]
}
```

---

## Publishing

### Queue Post for Publishing
```bash
POST /publisher/publish
Authorization: Bearer {token}
Content-Type: application/json

{
  "platform": "instagram",
  "content": {
    "body": "Amazing AI breakthrough!",
    "hashtags": ["#AI", "#Tech", "#Innovation"],
    "media": ["http://localhost:3000/uploads/media/image.png"]
  }
}

# Response
{
  "message": "Post queued for publishing",
  "platform": "instagram"
}
```

### Publish Immediately (Bypass Queue)
```bash
POST /publisher/publish-immediate
Authorization: Bearer {token}
Content-Type: application/json

{
  "platform": "linkedin",
  "content": {
    "body": "Exploring AI innovation...",
    "hashtags": ["#AI", "#Tech"]
  }
}

# Response
{
  "success": true,
  "platformPostId": "urn:li:share:123456",
  "metadata": {
    "mode": "real_api",
    "publishedAt": "2025-12-26T10:00:00Z"
  }
}
```

### Retry Failed Post
```bash
POST /publisher/retry/{postId}
Authorization: Bearer {token}

# Response
{
  "message": "Post re-queued for publishing",
  "postId": "uuid"
}
```

### Get Publishing Statistics
```bash
GET /publisher/stats
Authorization: Bearer {token}

# Response
{
  "totalPublished": 150,
  "byPlatform": {
    "linkedin": 50,
    "x": 60,
    "instagram": 40
  },
  "successRate": 0.95,
  "last24Hours": 12
}
```

### Get Published Posts
```bash
GET /publisher/published?limit=10&offset=0
Authorization: Bearer {token}

# Response
{
  "posts": [
    {
      "id": "uuid",
      "platform": "linkedin",
      "status": "success",
      "platformPostId": "urn:li:share:123",
      "publishedAt": "2025-12-26T10:00:00Z"
    }
  ],
  "total": 150
}
```

### Check Rate Limit
```bash
GET /publisher/rate-limit/{platform}/{userId}
Authorization: Bearer {token}

# platform: linkedin, x, instagram

# Response
{
  "platform": "linkedin",
  "limit": 20,
  "remaining": 15,
  "resetAt": "2025-12-26T11:00:00Z"
}
```

---

## Scheduling

### Get Scheduling Statistics
```bash
GET /scheduler/stats
Authorization: Bearer {token}

# Response
{
  "totalScheduled": 45,
  "pending": 10,
  "processing": 2,
  "published": 30,
  "failed": 3,
  "nextScheduled": "2025-12-27T09:00:00Z"
}
```

### Manually Generate Content
```bash
POST /scheduler/generate/{userId}
Authorization: Bearer {token}

# Response
{
  "message": "Content generation triggered",
  "platforms": ["linkedin", "x", "instagram"]
}
```

### Cancel Scheduled Post
```bash
DELETE /scheduler/cancel/{postId}
Authorization: Bearer {token}

# Response
{
  "message": "Scheduled post cancelled",
  "postId": "uuid"
}
```

### Trigger Daily Generation (Manual)
```bash
POST /scheduler/trigger-daily
Authorization: Bearer {token}

# Response
{
  "message": "Daily content generation triggered",
  "affectedUsers": 5
}
```

### Process Pending Posts
```bash
POST /scheduler/process-pending
Authorization: Bearer {token}

# Response
{
  "message": "Processing pending posts",
  "count": 10
}
```

---

## OAuth - LinkedIn

### Start OAuth Flow
```bash
GET /oauth/linkedin/authorize?userId={uuid}

# Redirects to LinkedIn authorization page
```

### OAuth Callback
```bash
GET /oauth/linkedin/callback?code={auth_code}&state={state}

# Handled automatically by application
# Redirects to success/error page
```

### Check Connection Status
```bash
GET /oauth/linkedin/status/{userId}

# Response
{
  "connected": true,
  "platform": "linkedin",
  "expiresAt": "2025-12-26T10:00:00Z",
  "scopes": ["r_liteprofile", "w_member_social"]
}
```

### Disconnect Account
```bash
GET /oauth/linkedin/disconnect/{userId}

# Response
{
  "message": "LinkedIn account disconnected"
}
```

---

## OAuth - X (Twitter)

### Start OAuth Flow
```bash
GET /oauth/x/authorize?userId={uuid}

# Redirects to X authorization page
```

### OAuth Callback
```bash
GET /oauth/x/callback?code={auth_code}&state={state}

# Handled automatically
```

### Check Connection Status
```bash
GET /oauth/x/status/{userId}

# Response
{
  "connected": true,
  "platform": "x",
  "expiresAt": "2025-12-26T10:00:00Z",
  "scopes": ["tweet.read", "tweet.write", "users.read"]
}
```

### Disconnect Account
```bash
GET /oauth/x/disconnect/{userId}

# Response
{
  "message": "X account disconnected"
}
```

---

## OAuth - Instagram

### Start OAuth Flow
```bash
GET /oauth/instagram/authorize?userId={uuid}

# Redirects to Facebook authorization page
```

### OAuth Callback
```bash
GET /oauth/instagram/callback?code={auth_code}&state={state}

# Handled automatically
```

### Check Connection Status
```bash
GET /oauth/instagram/status/{userId}

# Response
{
  "connected": true,
  "platform": "instagram",
  "igAccountId": "123456789",
  "longLivedToken": true,
  "scopes": ["instagram_basic", "instagram_content_publish"]
}
```

### Disconnect Account
```bash
GET /oauth/instagram/disconnect/{userId}

# Response
{
  "message": "Instagram account disconnected"
}
```

---

## Common Workflows

### 1. Complete Setup Flow

```bash
# 1. Register user
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"Pass123!","name":"User"}'

# Save token from response
TOKEN="eyJhbGci..."

# 2. Connect LinkedIn
# Open in browser: http://localhost:3000/api/v1/oauth/linkedin/authorize?userId={userId}

# 3. Connect X
# Open in browser: http://localhost:3000/api/v1/oauth/x/authorize?userId={userId}

# 4. Connect Instagram
# Open in browser: http://localhost:3000/api/v1/oauth/instagram/authorize?userId={userId}

# 5. Verify connections
curl http://localhost:3000/api/v1/oauth/linkedin/status/{userId}
curl http://localhost:3000/api/v1/oauth/x/status/{userId}
curl http://localhost:3000/api/v1/oauth/instagram/status/{userId}
```

### 2. Generate and Publish Content

```bash
# Generate content with media
curl -X POST http://localhost:3000/api/v1/ai/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"platform":"instagram","userId":"uuid"}'

# Response includes media URLs
# Save the content

# Publish immediately
curl -X POST http://localhost:3000/api/v1/publisher/publish-immediate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "instagram",
    "content": {
      "body": "...",
      "hashtags": ["#AI"],
      "media": ["http://localhost:3000/uploads/media/image.png"]
    }
  }'
```

### 3. Check System Status

```bash
# Media configuration
curl http://localhost:3000/api/v1/media/config \
  -H "Authorization: Bearer $TOKEN"

# Publishing stats
curl http://localhost:3000/api/v1/publisher/stats \
  -H "Authorization: Bearer $TOKEN"

# Scheduling stats
curl http://localhost:3000/api/v1/scheduler/stats \
  -H "Authorization: Bearer $TOKEN"

# Media stats
curl http://localhost:3000/api/v1/media/stats \
  -H "Authorization: Bearer $TOKEN"
```

---

## Error Responses

### Standard Error Format
```json
{
  "statusCode": 400,
  "message": "Error description",
  "error": "Bad Request"
}
```

### Common Status Codes

- **200** - Success
- **201** - Created
- **400** - Bad Request (validation failed)
- **401** - Unauthorized (invalid/missing token)
- **403** - Forbidden (insufficient permissions)
- **404** - Not Found
- **429** - Rate Limit Exceeded
- **500** - Internal Server Error

### Error Examples

**Invalid Credentials**:
```json
{
  "statusCode": 401,
  "message": "Invalid credentials"
}
```

**Validation Error**:
```json
{
  "statusCode": 400,
  "message": ["email must be an email", "password is too short"],
  "error": "Bad Request"
}
```

**Rate Limit**:
```json
{
  "statusCode": 429,
  "message": "Rate limit exceeded for platform: linkedin"
}
```

---

## Rate Limits

### Default Limits (Per Hour)

- **LinkedIn**: 20 posts/hour
- **X (Twitter)**: 50 posts/hour  
- **Instagram**: 25 posts/hour

### OpenAI Limits

- **GPT-4**: 3 requests/minute (default)
- **DALL-E 3**: 5 images/minute (default)

---

## Media URLs

### Accessing Static Files

Media files are served publicly:

```
http://localhost:3000/uploads/media/{filename}
```

Production:
```
https://yourdomain.com/uploads/media/{filename}
```

### Media Requirements

**Instagram**:
- Required: At least 1 image
- Format: JPG, PNG
- Size: 1024x1024 (square), 1792x1024 (landscape)
- Max: 10 images for carousel

**LinkedIn/X**:
- Optional: Images enhance engagement
- Format: JPG, PNG
- Size: Any (1792x1024 recommended)

---

## Testing Endpoints

### Using curl

```bash
# Set token
export TOKEN="your-jwt-token-here"

# Test authentication
curl http://localhost:3000/api/v1/auth/profile \
  -H "Authorization: Bearer $TOKEN"

# Test content generation
curl -X POST http://localhost:3000/api/v1/ai/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"platform":"linkedin","userId":"your-user-id"}'
```

### Using Postman

1. Import collection (create from endpoints above)
2. Set environment variable: `token`
3. Add header: `Authorization: Bearer {{token}}`
4. Test all endpoints

### Using Test Scripts

```bash
# Run complete test suite
./test-media-generation.sh

# Test specific functionality
./test-api.sh
./test-scheduler.sh
./test-publisher.sh
```

---

## Environment Variables

### Required

```env
# Application
NODE_ENV=production
PORT=3000
APP_URL=https://yourdomain.com

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=user
DB_PASSWORD=password
DB_DATABASE=social_media_ai

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Security
JWT_SECRET=your-secret-key
ENCRYPTION_KEY=your-32-char-key

# OpenAI
OPENAI_API_KEY=sk-proj-...

# OAuth
LINKEDIN_CLIENT_ID=...
LINKEDIN_CLIENT_SECRET=...
X_CLIENT_ID=...
X_CLIENT_SECRET=...
FACEBOOK_APP_ID=...
FACEBOOK_APP_SECRET=...
```

---

## Quick Troubleshooting

**"Unauthorized" errors**:
- Check token is valid
- Token might be expired
- Verify Authorization header format

**"OpenAI API error"**:
- Check OPENAI_API_KEY is set
- Verify billing is active
- System will use placeholders if key invalid

**"Instagram requires media"**:
- Instagram posts must have at least 1 image
- Generate media first with `/media/generate`
- Include full URL in media array

**"Rate limit exceeded"**:
- Check rate limit status with `/publisher/rate-limit`
- Wait for reset time
- Posts are queued automatically

**"OAuth connection expired"**:
- Re-authenticate via `/oauth/{platform}/authorize`
- Tokens auto-refresh for LinkedIn and X
- Instagram long-lived tokens last 60 days

---

## Support

**Documentation**:
- [Production Deployment Guide](PRODUCTION_DEPLOYMENT_GUIDE.md)
- [Project Completion Report](PROJECT_COMPLETION_REPORT.md)
- [Quick Start Guide](QUICKSTART.md)

**Test Scripts**:
- `test-media-generation.sh` - Complete E2E test
- `test-api.sh` - API endpoints test
- `test-scheduler.sh` - Scheduler test
- `test-publisher.sh` - Publisher test

---

**Last Updated**: December 26, 2025  
**Version**: 1.0.0  
**API Version**: v1
