# X (Twitter) OAuth 2.0 Integration - Complete Guide

## Overview

Complete X (formerly Twitter) OAuth 2.0 implementation with **PKCE (Proof Key for Code Exchange)** for secure authentication. This integration enables automated tweet posting through the Twitter API v2.

## Key Features

✅ **OAuth 2.0 with PKCE** - Secure authorization flow required by X  
✅ **Token Encryption** - AES-256-CBC encryption for stored tokens  
✅ **Auto-Refresh** - Automatic token refresh before expiry  
✅ **State Validation** - CSRF protection with timestamp validation  
✅ **Character Limit** - Automatic validation and truncation for 280-char limit  
✅ **Real API Integration** - Posts directly to X via Twitter API v2  
✅ **Fallback Mode** - Graceful degradation to simulation when OAuth unavailable  

## Architecture

### Components

**XOAuthService** ([x-oauth.service.ts](src/modules/oauth/x-oauth.service.ts))
- OAuth 2.0 authorization flow with PKCE
- Token management and encryption
- Automatic token refresh
- State generation and validation

**XOAuthController** ([x-oauth.controller.ts](src/modules/oauth/x-oauth.controller.ts))
- REST API endpoints for OAuth flow
- Session management for code verifier
- JWT-protected routes

**XPublisherService** ([x-publisher.service.ts](src/modules/publisher/x-publisher.service.ts))
- Tweet payload builder
- Content validation (280-char limit)
- Response parsing
- Error handling

## OAuth 2.0 with PKCE Flow

```
┌──────────┐                                         ┌──────────┐
│  User    │                                         │    X     │
│  Client  │                                         │  OAuth   │
└────┬─────┘                                         └────┬─────┘
     │                                                    │
     │ 1. GET /oauth/x/authorize                          │
     ├──────────────────────────►                         │
     │                                                    │
     │ 2. Generate PKCE parameters                        │
     │    - code_verifier (random 32 bytes)               │
     │    - code_challenge = SHA256(code_verifier)        │
     │                                                    │
     │ 3. Redirect to X with code_challenge               │
     ├────────────────────────────────────────────────────►
     │                                                    │
     │ 4. User authorizes app                             │
     │◄───────────────────────────────────────────────────┤
     │                                                    │
     │ 5. Callback with code + state                      │
     ◄────────────────────────────────────────────────────┤
     │                                                    │
     │ 6. POST /oauth2/token with code + code_verifier    │
     ├────────────────────────────────────────────────────►
     │                                                    │
     │ 7. Access token + refresh token                    │
     │◄───────────────────────────────────────────────────┤
     │                                                    │
     │ 8. Encrypt & save tokens to DB                     │
     │                                                    │
```

### What is PKCE?

**PKCE (Proof Key for Code Exchange)** enhances OAuth 2.0 security by preventing authorization code interception attacks.

**Flow:**
1. **Generate Code Verifier**: Random 43-128 character string
2. **Create Code Challenge**: SHA256 hash of code verifier
3. **Authorization Request**: Send code_challenge to X
4. **Token Exchange**: Send original code_verifier to prove you're the same client

**Security Benefit**: Even if authorization code is intercepted, attacker cannot exchange it without the original code_verifier.

## API Endpoints

### 1. Initiate Authorization

**Endpoint**: `GET /api/v1/oauth/x/authorize`  
**Auth**: JWT Bearer token required  
**Purpose**: Start X OAuth flow

**Request:**
```bash
curl -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  http://localhost:3000/api/v1/oauth/x/authorize
```

**Response:** Redirects to X authorization page

**X OAuth URL Format:**
```
https://twitter.com/i/oauth2/authorize?
  response_type=code
  &client_id=YOUR_CLIENT_ID
  &redirect_uri=http://localhost:3000/api/v1/oauth/x/callback
  &scope=tweet.read+tweet.write+users.read+offline.access
  &state=BASE64_ENCODED_STATE
  &code_challenge=SHA256_HASH
  &code_challenge_method=S256
```

### 2. OAuth Callback

**Endpoint**: `GET /api/v1/oauth/x/callback`  
**Auth**: None (public endpoint)  
**Purpose**: Handle X OAuth callback

**Query Parameters:**
- `code` - Authorization code from X
- `state` - State parameter for validation
- `error` - Error code if authorization failed

**Success Flow:**
1. Validates state parameter
2. Retrieves code_verifier from session
3. Exchanges code for tokens
4. Fetches user profile
5. Encrypts and saves tokens
6. Redirects to `/oauth/success?platform=x`

**Error Flow:**
Redirects to `/oauth/error?message=ERROR_MESSAGE`

### 3. Check Connection Status

**Endpoint**: `GET /api/v1/oauth/x/status`  
**Auth**: JWT Bearer token required  

**Request:**
```bash
TOKEN="your-jwt-token"
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/x/status
```

**Response (Connected):**
```json
{
  "connected": true,
  "platform": "x",
  "status": "active",
  "hasValidToken": true
}
```

**Response (Not Connected):**
```json
{
  "connected": false,
  "platform": "x",
  "status": "not_connected",
  "message": "X account not connected"
}
```

### 4. Disconnect Account

**Endpoint**: `GET /api/v1/oauth/x/disconnect`  
**Auth**: JWT Bearer token required  

**Request:**
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/x/disconnect
```

**Response:**
```json
{
  "success": true,
  "message": "X account disconnected successfully"
}
```

## X Developer App Setup

### Prerequisites

1. **X Developer Account**: Apply at https://developer.twitter.com/
2. **Approved Project**: Create project with "Read and Write" permissions
3. **OAuth 2.0 App**: Enable OAuth 2.0 in app settings

### Step-by-Step Setup

#### 1. Create X Developer Project

1. Go to https://developer.twitter.com/en/portal/dashboard
2. Click "Create Project"
3. Fill in project details:
   - **Project Name**: "Daily AI Social Media Platform"
   - **Use Case**: "Helping people create and schedule social content"
   - **Description**: "Automated social media content generation and scheduling"

#### 2. Create App

1. Within your project, click "Create App"
2. **App Name**: "Daily AI Social Platform" (must be unique)
3. Click "Complete"

#### 3. Configure OAuth 2.0

1. Go to app settings → "User authentication settings"
2. Click "Set up"
3. **App permissions**: 
   - ✅ Read and write (for posting tweets)
4. **Type of App**: Web App
5. **App info**:
   - **Callback URI**: `http://localhost:3000/api/v1/oauth/x/callback`
   - **Website URL**: `http://localhost:3000` (or your production domain)
6. Save settings

#### 4. Get OAuth 2.0 Credentials

1. Go to "Keys and tokens" tab
2. Copy **OAuth 2.0 Client ID**
3. Copy **OAuth 2.0 Client Secret** (shown only once!)

#### 5. Configure Environment Variables

Add to your `.env` file:

```env
# X (Twitter) OAuth 2.0
X_CLIENT_ID=your-client-id-here
X_CLIENT_SECRET=your-client-secret-here
X_REDIRECT_URI=http://localhost:3000/api/v1/oauth/x/callback

# For production
# X_REDIRECT_URI=https://yourdomain.com/api/v1/oauth/x/callback
```

## Twitter API v2 Integration

### Tweet Endpoint

**URL**: `POST https://api.twitter.com/2/tweets`  
**Auth**: OAuth 2.0 Bearer token  

### Request Format

**Headers:**
```
Authorization: Bearer {ACCESS_TOKEN}
Content-Type: application/json
```

**Payload (Text Only):**
```json
{
  "text": "Your tweet content here with #hashtags"
}
```

**Payload (With Media):**
```json
{
  "text": "Tweet with images",
  "media": {
    "media_ids": ["1234567890", "0987654321"]
  }
}
```

### Response Format

**Success (201 Created):**
```json
{
  "data": {
    "id": "1598767890123456789",
    "text": "Your tweet content here with #hashtags",
    "edit_history_tweet_ids": ["1598767890123456789"]
  }
}
```

### Character Limits

- **Maximum**: 280 characters
- **Validation**: Automatic truncation in XPublisherService
- **Error**: Returns validation error if empty

### Content Validation

The `XPublisherService` validates:
1. ✅ Character count (≤280)
2. ✅ Non-empty content
3. ✅ No duplicate hashtags
4. ✅ Proper encoding

## Publishing Flow

### From Content to Tweet

```typescript
// 1. User has authorized X account via OAuth

// 2. AI generates content
const content = {
  body: "Just launched my new AI project! 🚀",
  hashtags: ["#AI", "#NestJS", "#Twitter"]
};

// 3. Publisher service processes
const request = {
  userId: "user-uuid",
  contentId: "content-uuid",
  platform: "x",
  content: content
};

// 4. XPublisherService validates (auto)
// ✅ 59 characters (under 280 limit)
// ✅ No duplicates
// ✅ Content not empty

// 5. XOAuthService gets token (auto-refresh if needed)
const accessToken = await xOAuthService.getAccessToken(userId);

// 6. Build tweet payload
const payload = {
  text: "Just launched my new AI project! 🚀\n\n#AI #NestJS #Twitter"
};

// 7. POST to X API
const response = await httpService.post(
  'https://api.twitter.com/2/tweets',
  payload,
  { headers: { Authorization: `Bearer ${accessToken}` } }
);

// 8. Save to database
const publishedPost = {
  platformPostId: response.data.id,
  status: 'published',
  metadata: {
    mode: 'real_api',
    postUrl: `https://twitter.com/i/web/status/${response.data.id}`
  }
};
```

## Error Handling

### Common Errors

#### 1. 401 Unauthorized
**Cause**: Token expired or invalid  
**Action**: Auto-refresh attempted, falls back to simulation  
**User Fix**: Re-authorize X connection

#### 2. 403 Forbidden
**Cause**: Insufficient permissions or suspended account  
**Action**: Falls back to simulation  
**User Fix**: Check X app permissions or account status

#### 3. 400 Bad Request
**Cause**: Invalid tweet format  
**Example**: Empty tweet, invalid media IDs  
**Action**: Returns error with details  
**User Fix**: Check content validation

#### 4. 422 Duplicate
**Cause**: Identical tweet posted recently  
**Action**: Returns duplicate error  
**User Fix**: Modify content or wait before reposting

#### 5. 429 Rate Limit
**Cause**: Too many tweets in time window  
**Rate Limits**:
  - User context: 300 tweets per 3-hour window
  - App context: 1,500 tweets per 24-hour window
**Action**: Bull queue retries with exponential backoff  
**User Fix**: Wait for rate limit window to reset

### Error Response Examples

```typescript
// 401 - Unauthorized
{
  "title": "Unauthorized",
  "detail": "Unauthorized",
  "type": "about:blank",
  "status": 401
}

// 429 - Rate Limit
{
  "title": "Too Many Requests",
  "detail": "Too Many Requests",
  "type": "about:blank",
  "status": 429
}

// 400 - Bad Request
{
  "errors": [
    {
      "message": "Tweet text is required",
      "parameters": {
        "text": []
      }
    }
  ]
}
```

## Testing Guide

### Prerequisites

1. ✅ X Developer App created
2. ✅ OAuth credentials in `.env`
3. ✅ User registered in system
4. ✅ Server running

### Complete Test Flow

```bash
#!/bin/bash

# 1. Login and get JWT
echo "=== Step 1: Login ==="
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"password"}' \
  | jq -r '.token')

echo "JWT Token: ${TOKEN:0:20}..."

# 2. Check X connection status (should be disconnected)
echo -e "\n=== Step 2: Check Status (Before) ==="
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/x/status | jq '.'

# 3. Get authorization URL
echo -e "\n=== Step 3: Get Authorization URL ==="
AUTH_URL=$(curl -s -H "Authorization: Bearer $TOKEN" \
  -I http://localhost:3000/api/v1/oauth/x/authorize \
  | grep -i location | cut -d' ' -f2)

echo "Open this URL in browser:"
echo "$AUTH_URL"
echo ""
echo "After authorizing, you'll be redirected back to the callback."
echo "Press Enter after completing authorization..."
read

# 4. Check status again (should be connected)
echo -e "\n=== Step 4: Check Status (After) ==="
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/x/status | jq '.'

# 5. Queue a test tweet
echo -e "\n=== Step 5: Queue Test Tweet ==="
curl -s -X POST http://localhost:3000/api/v1/publisher/publish \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "contentId": "test-x-'$(date +%s)'",
    "platform": "x",
    "content": {
      "body": "Testing X OAuth integration from Daily AI Platform! 🚀",
      "hashtags": ["#Testing", "#NestJS", "#TwitterAPI"]
    }
  }' | jq '.'

# 6. Check publisher stats
echo -e "\n=== Step 6: Publisher Stats ==="
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/publisher/stats | jq '.'

# 7. Check recent posts
echo -e "\n=== Step 7: Recent Posts ==="
curl -s -H "Authorization: Bearer $TOKEN" \
  'http://localhost:3000/api/v1/publisher/posts?limit=5' | jq '.'

echo -e "\n=== Complete! Check your X profile for the new tweet! ==="
```

### Manual Testing Steps

1. **Check OAuth Configuration:**
```bash
# Verify environment variables are set
grep -E "^X_CLIENT" .env
```

2. **Test Authorization Flow:**
```bash
# Get your JWT token first
TOKEN="your-jwt-token-here"

# Get authorization URL (will redirect to X)
curl -I -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/x/authorize
```

3. **Authorize on X:**
- Click the URL from step 2
- Login to X if needed
- Click "Authorize app"
- Wait for redirect back to callback

4. **Verify Connection:**
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/x/status
```

5. **Post Test Tweet:**
```bash
curl -X POST http://localhost:3000/api/v1/publisher/publish-immediate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "contentId": "test-123",
    "platform": "x",
    "content": {
      "body": "Hello from the API! 🎉",
      "hashtags": ["#Test"]
    }
  }'
```

6. **Check X Profile:**
Go to https://twitter.com/YOUR_USERNAME and verify the tweet appears

## Database Schema

### Connected Accounts Table

```sql
-- View X connections
SELECT 
  ca.user_id,
  u.email,
  ca.status,
  ca.metadata->>'xId' as x_user_id,
  ca.metadata->>'username' as x_username,
  ca.metadata->>'name' as display_name,
  ca.metadata->>'expiresAt' as token_expires,
  ca.created_at,
  ca.updated_at
FROM connected_accounts ca
JOIN users u ON ca.user_id = u.id
WHERE ca.platform = 'x';
```

**Metadata Structure:**
```json
{
  "xId": "1234567890",
  "username": "johndoe",
  "name": "John Doe",
  "expiresAt": "2024-12-27T10:00:00Z"
}
```

### Published Posts

```sql
-- Recent X tweets
SELECT 
  pp.id,
  u.email,
  pp.platform_post_id as tweet_id,
  pp.status,
  pp.metadata->>'mode' as publish_mode,
  pp.metadata->>'postUrl' as tweet_url,
  pp.metadata->>'contentLength' as char_count,
  pp.published_at
FROM published_posts pp
JOIN users u ON pp.user_id = u.id
WHERE pp.platform = 'x'
ORDER BY pp.published_at DESC
LIMIT 10;
```

## Rate Limiting

### X API Rate Limits

**User Context** (per user per app):
- 300 tweets per 3-hour window
- 100 retweets per 3-hour window

**App Context** (total across all users):
- 1,500 tweets per 24-hour window

### Our Implementation

**Publisher Service** ([publisher.service.ts](src/modules/publisher/publisher.service.ts)):
- Rate limit: 50 posts per hour per platform
- Enforced in `checkRateLimit()` method
- Returns 429 if limit exceeded

**Bull Queue**:
- Automatic retry on rate limit
- Exponential backoff: 2s, 4s, 8s
- Max 3 attempts

## Monitoring

### Key Metrics to Track

1. **OAuth Success Rate**
   - Authorization completions
   - Token refresh success
   - Connection failures

2. **Tweet Success Rate**
   - Successful posts
   - Failed posts by error type
   - Fallback to simulation count

3. **API Usage**
   - Tweets per hour
   - Rate limit hits
   - Token refresh frequency

4. **Content Validation**
   - Character limit violations
   - Empty content rejections
   - Duplicate hashtag warnings

### Log Patterns

```bash
# Watch X OAuth logs
tail -f server.log | grep -E "(XOAuth|X OAuth)"

# Watch tweet publishing
tail -f server.log | grep -E "(Publishing to X|✅.*REAL API)"

# Watch errors
tail -f server.log | grep -E "(ERROR.*X|Failed.*X)"

# Watch rate limits
tail -f server.log | grep -i "rate limit"
```

## Troubleshooting

### Issue: "X OAuth not configured"

**Solution:**
1. Verify `.env` has `X_CLIENT_ID` and `X_CLIENT_SECRET`
2. Restart server to load new environment variables
3. Check values match X Developer Portal

### Issue: "X account not connected"

**Solution:**
1. User needs to authorize via `/oauth/x/authorize`
2. Check database: `SELECT * FROM connected_accounts WHERE platform = 'x'`
3. Verify callback completed successfully

### Issue: "Missing code verifier"

**Cause:** Session not persisting between authorize and callback

**Solution:**
1. Ensure session middleware configured in `main.ts`
2. Check session secret is set
3. Verify cookies enabled in browser

### Issue: Tweets show as "simulation" mode

**Causes:**
1. OAuth credentials not configured
2. User hasn't authorized X connection
3. Token expired (should auto-refresh)

**Check:**
```bash
# Check OAuth config
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/x/status

# Check logs for OAuth errors
tail -f server.log | grep "X OAuth"
```

### Issue: 401 Unauthorized from X

**Solution:**
1. Token likely expired
2. Check auto-refresh worked: Look for "refreshing X token" in logs
3. If refresh failed, user needs to re-authorize
4. Verify app permissions in X Developer Portal

### Issue: 403 Forbidden from X

**Causes:**
- App doesn't have write permissions
- Account suspended
- App suspended by X

**Solution:**
1. Check X app permissions (should have "Read and write")
2. Check X account status
3. Review X Developer Portal for violations

### Issue: 429 Rate Limit

**Solution:**
1. Wait for rate limit window to reset (3 hours for user context)
2. Check rate limit headers in response
3. Reduce posting frequency
4. Consider app-level auth for higher limits

## Security Best Practices

### Token Storage

✅ **Encrypted**: AES-256-CBC encryption  
✅ **Unique IV**: Random initialization vector per token  
✅ **Secure Key**: Derived from JWT_SECRET using SHA-256  
✅ **Database Only**: Never logged or exposed in API responses  

### State Parameter

✅ **Random**: Crypto-secure randomness  
✅ **Time-Limited**: 10-minute validity window  
✅ **User-Bound**: Includes user ID in encoded state  
✅ **CSRF Protection**: Prevents cross-site request forgery  

### Code Verifier (PKCE)

✅ **Random**: 32 cryptographically random bytes  
✅ **Session Storage**: Stored in server-side session (not cookie)  
✅ **Single Use**: Cleared after token exchange  
✅ **Cannot be Guessed**: Prevents code interception attacks  

### Recommendations

1. **HTTPS Only**: Use HTTPS in production
2. **Secure Session**: Use secure session store (Redis)
3. **Token Rotation**: Implement refresh token rotation
4. **Audit Logging**: Log all OAuth events
5. **IP Restrictions**: Consider IP whitelist for OAuth callbacks

## Production Deployment

### Environment Variables

```env
# Required
X_CLIENT_ID=your-production-client-id
X_CLIENT_SECRET=your-production-client-secret
X_REDIRECT_URI=https://yourdomain.com/api/v1/oauth/x/callback

# Session (required for PKCE)
SESSION_SECRET=your-secure-session-secret
```

### X App Configuration

1. Update callback URL to production domain
2. Update website URL
3. Consider verified checkmark for higher rate limits
4. Enable essential access if available (higher limits)

### Monitoring Setup

1. **Track OAuth Metrics**:
   - Authorization success rate
   - Token refresh frequency
   - Connection failures

2. **Alert on**:
   - High failure rate (>5%)
   - Rate limit approached (>80% of limit)
   - Token refresh failures

3. **Log Retention**:
   - Keep OAuth logs for 90 days
   - Archive successful tweets for analytics

## Next Steps

### 1. Media Upload (Coming Soon)
- Upload images/videos to X
- Get media IDs
- Attach to tweets

### 2. Thread Support
- Multi-tweet threads
- Reply chains
- Quote tweets

### 3. Analytics
- Tweet engagement metrics
- Impressions, likes, retweets
- Use for learning engine

### 4. Advanced Features
- Poll creation
- Location tagging
- Scheduled tweets with optimal timing

## Resources

- [Twitter API v2 Documentation](https://developer.twitter.com/en/docs/twitter-api)
- [OAuth 2.0 with PKCE](https://developer.twitter.com/en/docs/authentication/oauth-2-0/user-access-token)
- [Tweet Management](https://developer.twitter.com/en/docs/twitter-api/tweets/manage-tweets/introduction)
- [Rate Limits](https://developer.twitter.com/en/docs/twitter-api/rate-limits)
- [PKCE RFC 7636](https://tools.ietf.org/html/rfc7636)

---

**Status**: ✅ **X (TWITTER) OAUTH INTEGRATION COMPLETE**

**Requirements:**
1. Create X Developer App
2. Add OAuth credentials to `.env`
3. Users authorize X connections
4. Test with real tweets

**Ready for**: Real-time tweet posting with OAuth 2.0! 🐦
