# LinkedIn Real API Publishing - Complete Integration

## Overview

The Publisher service is now fully integrated with LinkedIn's real API through OAuth. When users have connected their LinkedIn account via OAuth, the system will automatically:

1. ✅ Retrieve the OAuth access token
2. ✅ Auto-refresh expired tokens
3. ✅ Get the LinkedIn person URN
4. ✅ Build proper UGC Post payload
5. ✅ Make authenticated API calls to LinkedIn
6. ✅ Handle errors gracefully with fallback to simulation

## Architecture

### Components

**PublisherService** (`publisher.service.ts`)
- Main orchestrator for multi-platform publishing
- Detects if OAuth is configured
- Calls LinkedInPublisherService for LinkedIn-specific logic
- Handles success/failure with proper logging

**LinkedInPublisherService** (`linkedin-publisher.service.ts`)
- NEW: Dedicated service for LinkedIn API operations
- Person URN management
- Payload building
- Response parsing
- Error handling

**LinkedInOAuthService** (`oauth/linkedin-oauth.service.ts`)
- OAuth token management
- Automatic token refresh
- Token encryption/decryption

## Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Publishing Flow                           │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
                   ┌────────────────┐
                   │ PublisherService│
                   │  publishToX()   │
                   └────────┬────────┘
                            │
              ┌─────────────┴──────────────┐
              │                            │
         [LinkedIn?]                  [X / Instagram]
              │                            │
              ▼                            ▼
    ┌──────────────────┐          (Similar pattern)
    │ Check OAuth      │
    │ Configuration    │
    └────────┬─────────┘
             │
      ┌──────┴──────┐
      │             │
  [Configured?]  [Not Configured]
      │             │
      ▼             ▼
┌─────────────┐  ┌──────────────┐
│ Real API    │  │ Simulation   │
│ Publishing  │  │ Mode         │
└─────────────┘  └──────────────┘
      │
      ▼
┌─────────────────────────────────┐
│ LinkedInOAuthService            │
│ .getAccessToken(userId)         │
│  - Retrieve token from DB       │
│  - Check expiry                 │
│  - Auto-refresh if needed       │
│  - Return decrypted token       │
└─────────────┬───────────────────┘
              │
              ▼
┌─────────────────────────────────┐
│ LinkedInPublisherService        │
│ .getPersonUrn(userId)           │
│  - Get stored URN from metadata │
│  - Format: urn:li:person:ID     │
└─────────────┬───────────────────┘
              │
              ▼
┌─────────────────────────────────┐
│ LinkedInPublisherService        │
│ .buildPostPayload()             │
│  - UGC Post format              │
│  - Add media if present         │
│  - Set visibility               │
└─────────────┬───────────────────┘
              │
              ▼
┌─────────────────────────────────┐
│ LinkedIn API POST               │
│ /v2/ugcPosts                    │
│  Headers:                       │
│    Authorization: Bearer TOKEN  │
│    X-Restli-Protocol: 2.0.0     │
└─────────────┬───────────────────┘
              │
       ┌──────┴──────┐
       │             │
   [Success]     [Error]
       │             │
       ▼             ▼
 ┌──────────┐  ┌──────────────┐
 │ Return   │  │ Parse Error  │
 │ Post ID  │  │ Fallback to  │
 │ + URL    │  │ Simulation   │
 └──────────┘  └──────────────┘
```

## LinkedIn Person URN Management

### What is a Person URN?

LinkedIn uses URNs (Uniform Resource Names) to identify entities. Format: `urn:li:person:{PERSON_ID}`

### How We Store It

When a user completes OAuth authorization:

1. LinkedIn returns profile data including `sub` field (person ID)
2. We store this in `connected_accounts.metadata.profileId`
3. When publishing, we reconstruct: `urn:li:person:{metadata.profileId}`

### Database Structure

```sql
-- connected_accounts table
SELECT 
  user_id,
  platform,
  metadata->>'profileId' as person_id,
  metadata->>'personUrn' as person_urn
FROM connected_accounts 
WHERE platform = 'linkedin';
```

Example metadata:
```json
{
  "profileId": "ABC123xyz",
  "personUrn": "urn:li:person:ABC123xyz",
  "name": "John Doe",
  "email": "john@example.com",
  "expiresAt": "2024-12-27T10:00:00Z"
}
```

## API Integration Details

### Endpoint
```
POST https://api.linkedin.com/v2/ugcPosts
```

### Headers
```
Authorization: Bearer {ACCESS_TOKEN}
Content-Type: application/json
X-Restli-Protocol-Version: 2.0.0
```

### Payload Structure

**Text-only Post:**
```json
{
  "author": "urn:li:person:ABC123",
  "lifecycleState": "PUBLISHED",
  "specificContent": {
    "com.linkedin.ugc.ShareContent": {
      "shareCommentary": {
        "text": "Your post content with #hashtags"
      },
      "shareMediaCategory": "NONE"
    }
  },
  "visibility": {
    "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"
  }
}
```

**Post with Image:**
```json
{
  "author": "urn:li:person:ABC123",
  "lifecycleState": "PUBLISHED",
  "specificContent": {
    "com.linkedin.ugc.ShareContent": {
      "shareCommentary": {
        "text": "Your post content"
      },
      "shareMediaCategory": "IMAGE",
      "media": [
        {
          "status": "READY",
          "media": "urn:li:digitalmediaAsset:D4D10AQHxxx",
          "title": {
            "text": "Image title"
          }
        }
      ]
    }
  },
  "visibility": {
    "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC"
  }
}
```

### Response
```json
{
  "id": "urn:li:share:6875123456789",
  "activity": "urn:li:activity:6875123456789",
  "created": {
    "actor": "urn:li:person:ABC123",
    "time": 1640000000000
  }
}
```

## Error Handling

### Types of Errors

**1. Authentication Errors (401/403)**
- **Cause**: Token expired, invalid, or insufficient permissions
- **Action**: Automatically falls back to simulation mode
- **User Impact**: Post still recorded, but not actually published
- **Fix**: User needs to re-authorize LinkedIn connection

**2. Rate Limit Errors (429)**
- **Cause**: Too many API requests
- **Action**: Error thrown, Bull queue will retry with backoff
- **User Impact**: Post delayed until retry succeeds
- **Prevention**: Publisher service has built-in rate limiting (20 posts/hour)

**3. Invalid Content Errors (422)**
- **Cause**: Post format doesn't meet LinkedIn requirements
- **Action**: Error thrown with specific message
- **User Impact**: Post marked as failed
- **Fix**: Review content and try again

**4. Network Errors**
- **Cause**: Connection issues, timeout
- **Action**: Error thrown, Bull queue retries
- **User Impact**: Temporary delay
- **Resolution**: Usually resolves on retry

### Error Response Examples

```typescript
// 401 Unauthorized
{
  serviceErrorCode: 401,
  message: "Unauthorized",
  status: 401
}

// 429 Rate Limit
{
  serviceErrorCode: 100,
  message: "Throttle limit has been reached",
  status: 429
}

// 422 Invalid Request
{
  serviceErrorCode: 100,
  message: "Invalid request: Text content too long",
  status: 422
}
```

## Testing Real API

### Prerequisites

1. ✅ LinkedIn Developer App created
2. ✅ OAuth credentials in `.env`
3. ✅ User has authorized LinkedIn connection
4. ✅ Person URN stored in database

### Test Script

```bash
#!/bin/bash

# 1. Login and get JWT token
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"password"}' \
  | jq -r '.token')

echo "Token: $TOKEN"

# 2. Check LinkedIn connection status
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/linkedin/status | jq '.'

# Should show: "connected": true

# 3. Manually queue a test post
curl -s -X POST http://localhost:3000/api/v1/publisher/publish \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "contentId": "test-content-123",
    "platform": "linkedin",
    "scheduledFor": "2024-12-26T12:00:00Z",
    "content": {
      "title": "Test Post from API",
      "body": "This is a real LinkedIn post via API! 🚀",
      "hashtags": ["#Testing", "#API", "#LinkedIn"]
    }
  }' | jq '.'

# 4. Check publisher queue stats
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/publisher/stats | jq '.'

# 5. Check published posts
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/publisher/posts?limit=5 | jq '.'

# 6. Verify on LinkedIn
echo "Check your LinkedIn profile for the new post!"
```

### Expected Logs

```
[PublisherService] Publishing to LinkedIn...
[LinkedInOAuthService] Retrieved access token for user: abc-123
[LinkedInPublisherService] Person URN: urn:li:person:XYZ789
[PublisherService] ✅ Published to LinkedIn (REAL API): urn:li:share:6875123456789
[PublisherProcessor] ✅ Job completed: publish-linkedin-xyz
```

### Simulation Mode Logs (No OAuth)

```
[PublisherService] Publishing to LinkedIn...
[PublisherService] OAuth not configured
[PublisherService] Publishing to LinkedIn in SIMULATION mode
[PublisherService] ✅ Published to LinkedIn: li_sim_1640000000_abc123
```

## Code Examples

### Manual Publishing Test

```typescript
import { PublisherService } from './modules/publisher/publisher.service';

// In your test or controller
async testLinkedInPublish() {
  const request = {
    userId: 'user-uuid-here',
    contentId: 'content-uuid-here',
    platform: 'linkedin' as const,
    content: {
      title: 'My Test Post',
      body: 'This is a test of real LinkedIn publishing! 🎉',
      hashtags: ['#NestJS', '#LinkedIn', '#API'],
    },
    scheduledFor: new Date(),
  };

  const result = await this.publisherService.queuePublishRequest(request);
  console.log('Queued:', result);
}
```

### Check Publication Status

```typescript
// Get published posts for a user
async getMyPosts(userId: string) {
  const posts = await this.publisherService.getPublishedPosts({
    userId,
    platform: 'linkedin',
    limit: 10,
  });
  
  posts.forEach(post => {
    console.log(`Post ID: ${post.platformPostId}`);
    console.log(`Status: ${post.status}`);
    console.log(`Mode: ${post.metadata?.mode}`); // 'real_api' or 'simulation'
    console.log(`URL: ${post.metadata?.postUrl}`);
  });
}
```

## Database Queries

### Check OAuth Connections

```sql
-- See all LinkedIn connections
SELECT 
  ca.user_id,
  u.email,
  ca.status,
  ca.metadata->>'personUrn' as person_urn,
  ca.created_at,
  ca.updated_at
FROM connected_accounts ca
JOIN users u ON ca.user_id = u.id
WHERE ca.platform = 'linkedin';
```

### Check Published Posts

```sql
-- Recent LinkedIn posts
SELECT 
  pp.id,
  u.email,
  pp.platform_post_id,
  pp.status,
  pp.metadata->>'mode' as publish_mode,
  pp.metadata->>'postUrl' as post_url,
  pp.published_at
FROM published_posts pp
JOIN users u ON pp.user_id = u.id
WHERE pp.platform = 'linkedin'
ORDER BY pp.published_at DESC
LIMIT 10;
```

### Posts in Real API Mode

```sql
-- Only posts published via real API
SELECT 
  pp.*,
  pp.metadata->>'mode' as mode
FROM published_posts pp
WHERE pp.platform = 'linkedin'
  AND pp.metadata->>'mode' = 'real_api'
ORDER BY pp.published_at DESC;
```

## Environment Configuration

```env
# OAuth Credentials
LINKEDIN_CLIENT_ID=your-client-id-here
LINKEDIN_CLIENT_SECRET=your-client-secret-here
LINKEDIN_REDIRECT_URI=http://localhost:3000/api/v1/oauth/linkedin/callback

# JWT for token encryption
JWT_SECRET=your-secure-secret-key-here

# Optional: LinkedIn API rate limits
LINKEDIN_RATE_LIMIT_PER_HOUR=20
```

## Monitoring & Metrics

### What to Monitor

1. **OAuth Token Refresh Rate**
   - How often tokens are being refreshed
   - Failed refresh attempts

2. **API Success Rate**
   - Successful vs failed LinkedIn API calls
   - Reasons for failures

3. **Publishing Queue**
   - Queue depth
   - Processing time
   - Failed jobs

4. **Rate Limit Usage**
   - Current usage vs limits
   - When hitting limits

### Metrics Queries

```typescript
// Get publishing statistics
const stats = await publisherService.getStatistics();
console.log(stats);
// {
//   totalPublished: 150,
//   byPlatform: {
//     linkedin: { total: 50, success: 48, failed: 2 },
//     x: { total: 50, success: 50, failed: 0 },
//     instagram: { total: 50, success: 45, failed: 5 }
//   },
//   lastHour: { linkedin: 5, x: 5, instagram: 5 },
//   queueDepth: { waiting: 3, active: 1, failed: 0 }
// }
```

## Troubleshooting

### Issue: "LinkedIn account not connected"

**Solution:**
1. User needs to authorize via `/oauth/linkedin/authorize`
2. Verify connection: `GET /oauth/linkedin/status`
3. Check database: `SELECT * FROM connected_accounts WHERE platform = 'linkedin'`

### Issue: "Person URN not available"

**Solution:**
1. Re-authorize LinkedIn connection
2. Ensure OAuth callback saves `sub` field to `metadata.profileId`
3. Manually update if needed:
   ```sql
   UPDATE connected_accounts 
   SET metadata = metadata || '{"personUrn": "urn:li:person:YOUR_ID"}'
   WHERE platform = 'linkedin' AND user_id = 'user-uuid';
   ```

### Issue: Posts show as "simulation" mode

**Causes:**
1. OAuth credentials not set in `.env`
2. OAuth token expired/invalid
3. LinkedIn account not connected

**Check:**
```bash
# Verify OAuth config
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/linkedin/status

# Check logs
tail -f /home/rrd/MYS/server.log | grep -E "(OAuth|LinkedIn|simulation)"
```

### Issue: 401 Unauthorized from LinkedIn

**Solution:**
1. Check if token expired (auto-refresh should handle this)
2. Verify scopes in LinkedIn app: `openid`, `profile`, `email`, `w_member_social`
3. Re-authorize connection
4. Check logs for refresh errors

### Issue: 422 Invalid Request

**Common Causes:**
- Post text exceeds 3000 characters
- Invalid media URN
- Missing required fields

**Fix:**
- Validate content length before publishing
- Ensure media is properly uploaded first
- Check payload structure

## Next Steps

### 1. Media Upload Support
Implement LinkedIn media upload for images/videos:
- Register media upload
- Upload binary data
- Get media URN
- Include in post payload

### 2. LinkedIn Analytics
Fetch post engagement metrics:
- Views, likes, comments, shares
- Store in `published_posts.metadata`
- Use for learning engine

### 3. Post Editing
LinkedIn allows editing posts within 10 minutes:
- Implement update endpoint
- Track edit history

### 4. Post Deletion
Add ability to delete published posts:
- DELETE /v2/ugcPosts/{postId}
- Update database status

### 5. Multi-Image Carousel
Support multiple images in one post:
- Upload multiple media assets
- Build carousel payload
- Test rendering

## Resources

- [LinkedIn UGC Post API](https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/ugc-post-api)
- [LinkedIn OAuth 2.0](https://learn.microsoft.com/en-us/linkedin/shared/authentication/authentication)
- [LinkedIn Media Upload](https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/vector-asset-api)
- [LinkedIn Rate Limits](https://learn.microsoft.com/en-us/linkedin/shared/api-guide/concepts/rate-limits)

---

**Status**: ✅ **REAL LINKEDIN API INTEGRATION COMPLETE**

**Requirements for Production:**
1. Add OAuth credentials to `.env`
2. Users authorize LinkedIn connections
3. Test with real LinkedIn account
4. Monitor API usage and errors

**Ready for**: End-to-end testing with real LinkedIn posts! 🚀
