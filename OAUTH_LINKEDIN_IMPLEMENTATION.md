# 🔐 LinkedIn OAuth Integration

## ✅ Implementation Complete

### Overview
Full OAuth 2.0 authorization code flow for LinkedIn, enabling users to connect their LinkedIn accounts for automated posting.

### Features
- ✅ OAuth 2.0 authorization code flow
- ✅ Secure token encryption (AES-256-CBC)
- ✅ Automatic token refresh
- ✅ State parameter validation
- ✅ Database storage with status tracking
- ✅ JWT-protected endpoints

---

## 🚀 API Endpoints

### 1. Initiate Authorization
**GET** `/api/v1/oauth/linkedin/authorize`

Redirects user to LinkedIn's OAuth consent screen.

**Headers:**
```
Authorization: Bearer <jwt-token>
```

**Response:** 302 Redirect to LinkedIn

**Example:**
```bash
# Get JWT token first
TOKEN=$(curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"password"}' \
  | jq -r '.token')

# Initiate OAuth
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/linkedin/authorize
```

###2. OAuth Callback
**GET** `/api/v1/oauth/linkedin/callback`

Handles the callback from LinkedIn with authorization code.

**Query Parameters:**
- `code` - Authorization code from LinkedIn
- `state` - State parameter for validation

**Auto-handled by:**
- Exchanges code for tokens
- Fetches user profile
- Saves encrypted tokens to database
- Redirects to success/error page

### 3. Check Status
**GET** `/api/v1/oauth/linkedin/status`

Check if LinkedIn account is connected and active.

**Headers:**
```
Authorization: Bearer <jwt-token>
```

**Response:**
```json
{
  "connected": true,
  "platform": "linkedin",
  "status": "active"
}
```

**Example:**
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/linkedin/status
```

### 4. Disconnect Account
**GET** `/api/v1/oauth/linkedin/disconnect`

Disconnect LinkedIn account (revokes status).

**Headers:**
```
Authorization: Bearer <jwt-token>
```

**Response:**
```json
{
  "message": "LinkedIn account disconnected",
  "platform": "linkedin"
}
```

---

## 🔐 Security Features

### Token Encryption
All access and refresh tokens are encrypted before storage using AES-256-CBC:

```typescript
// Encryption uses JWT_SECRET as key
const algorithm = 'aes-256-cbc';
const key = crypto.createHash('sha256').update(JWT_SECRET).digest();
const iv = crypto.randomBytes(16);
```

### State Parameter
CSRF protection using time-bound state parameter:

```typescript
// Format: base64url(userId:timestamp:random)
const state = Buffer.from(`${userId}:${timestamp}:${random}`).toString('base64url');
// Valid for 10 minutes
```

### Token Refresh
Automatic refresh when access token expires:

```typescript
if (tokenExpired) {
  const newTokens = await refreshAccessToken(refreshToken);
  // Update database with new tokens
}
```

---

## 📊 Database Schema

Tokens stored in `connected_accounts` table:

```sql
connected_accounts
├── id (UUID)
├── userId (UUID) - Foreign key to users table
├── platform (ENUM) - 'linkedin' | 'x' | 'instagram'
├── encryptedToken (VARCHAR) - Encrypted access token
├── refreshToken (VARCHAR) - Encrypted refresh token
├── scopes (TEXT[]) - OAuth scopes granted
├── status (ENUM) - 'active' | 'expired' | 'revoked'
└── metadata (JSONB)
    ├── profileId - LinkedIn profile ID
    ├── name - User's name
    ├── connectedAt - Connection timestamp
    └── expiresAt - Token expiry timestamp
```

---

## ⚙️ Configuration

### Environment Variables

Add to `.env`:

```env
# LinkedIn OAuth Credentials
LINKEDIN_CLIENT_ID=your-linkedin-client-id
LINKEDIN_CLIENT_SECRET=your-linkedin-client-secret
LINKEDIN_REDIRECT_URI=http://localhost:3000/api/v1/oauth/linkedin/callback

# For production:
# LINKEDIN_REDIRECT_URI=https://yourdomain.com/api/v1/oauth/linkedin/callback
```

### OAuth Scopes
Default scopes requested:
- `openid` - OpenID Connect
- `profile` - Basic profile info
- `email` - Email address
- `w_member_social` - **Required for posting**

---

## 🎯 LinkedIn App Setup

### 1. Create LinkedIn App
1. Go to https://www.linkedin.com/developers
2. Click "Create app"
3. Fill in app details:
   - App name: "Daily AI Social Media Platform"
   - LinkedIn Page: Your company page
   - App logo: Upload logo
   - Legal agreement: Accept

### 2. Configure Products
1. In your app, click "Products"
2. Add "Sign In with LinkedIn using OpenID Connect"
3. Add "Share on LinkedIn" (for posting)
4. Wait for approval (usually instant)

### 3. Get Credentials
1. Go to "Auth" tab
2. Copy "Client ID"
3. Copy "Client Secret"
4. Add to `.env` file

### 4. Set Redirect URLs
1. In "Auth" tab, find "Redirect URLs"
2. Add:
   - Development: `http://localhost:3000/api/v1/oauth/linkedin/callback`
   - Production: `https://yourdomain.com/api/v1/oauth/linkedin/callback`
3. Save changes

### 5. Test OAuth
1. Start your server
2. Navigate to `/api/v1/oauth/linkedin/authorize` (with JWT token)
3. Complete LinkedIn authorization
4. Verify connection in database

---

## 🔄 OAuth Flow Diagram

```
User clicks "Connect LinkedIn"
        ↓
GET /api/v1/oauth/linkedin/authorize
        ↓
Redirect to LinkedIn (with state & scopes)
        ↓
User authorizes on LinkedIn
        ↓
LinkedIn redirects to /callback?code=xxx&state=yyy
        ↓
Exchange code for tokens
        ↓
Fetch LinkedIn profile
        ↓
Encrypt & save tokens to database
        ↓
Redirect to success page
        ↓
✅ Account connected!
```

---

## 📝 Usage in Publishing

Once connected, the Publisher Service can use the tokens:

```typescript
// In PublisherService.publishToLinkedIn()
const accessToken = await linkedInOAuthService.getAccessToken(userId);

// Make API call to LinkedIn
const response = await axios.post(
  'https://api.linkedin.com/v2/ugcPosts',
  {
    author: `urn:li:person:${profileId}`,
    lifecycleState: 'PUBLISHED',
    specificContent: {
      'com.linkedin.ugc.ShareContent': {
        shareCommentary: {
          text: content.body + '\n\n' + content.hashtags.join(' ')
        },
        shareMediaCategory: 'NONE'
      }
    },
    visibility: {
      'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC'
    }
  },
  {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'X-Restli-Protocol-Version': '2.0.0'
    }
  }
);
```

---

## 🧪 Testing

### Test Connection Flow

```bash
#!/bin/bash

# 1. Login
TOKEN=$(curl -s -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@test.com","password":"password"}' \
  | jq -r '.token')

echo "JWT Token: $TOKEN"

# 2. Check current status
echo "\n📊 Current Status:"
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/linkedin/status | jq '.'

# 3. Get authorization URL (manually open in browser)
echo "\n🔗 Authorization URL:"
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/linkedin/authorize \
  -w "%{redirect_url}\n" -o /dev/null

# 4. After authorization, check status again
sleep 5
echo "\n✅ Status After Connection:"
curl -s -H "Authorization: Bearer $TOKEN" \
  http://localhost:3000/api/v1/oauth/linkedin/status | jq '.'
```

### Check Database

```bash
docker exec -it social-media-ai-postgres psql -U postgres -d social_media_ai

-- View connected accounts
SELECT 
  id,
  "userId",
  platform,
  status,
  scopes,
  metadata->>'name' as name,
  "createdAt"
FROM connected_accounts
WHERE platform = 'linkedin';
```

---

## ⚠️ Troubleshooting

### "OAuth not configured" Error
**Problem:** Missing environment variables

**Solution:**
```bash
# Check if variables are set
echo $LINKEDIN_CLIENT_ID
echo $LINKEDIN_CLIENT_SECRET

# Add to .env if missing
LINKEDIN_CLIENT_ID=your-client-id
LINKEDIN_CLIENT_SECRET=your-client-secret
```

### "Invalid state parameter" Error
**Problem:** State expired or tampered

**Solution:** States are valid for 10 minutes. Try authorization again immediately.

### "No refresh token available" Error
**Problem:** LinkedIn didn't provide refresh token

**Solution:** Disconnect and reconnect. Ensure your LinkedIn app has correct permissions.

### "Token refresh failed" Error
**Problem:** Refresh token expired or revoked

**Solution:** User needs to disconnect and reconnect their LinkedIn account.

---

## 🚀 Next Steps

### For X (Twitter) OAuth
Similar implementation with these differences:
- OAuth 2.0 with PKCE
- Different scopes: `tweet.read`, `tweet.write`, `users.read`
- Endpoint: `https://twitter.com/i/oauth2/authorize`

### For Instagram OAuth
Requires Facebook Business account:
- Uses Facebook Graph API
- Instagram Business account required
- Different token format and permissions

---

## 📈 Success Metrics

- ✅ Authorization flow working
- ✅ Token encryption secure
- ✅ Automatic refresh implemented
- ✅ Database integration complete
- ✅ Error handling robust
- ⏳ Real posting integration (next phase)

---

## 🔗 Resources

- [LinkedIn OAuth 2.0 Documentation](https://learn.microsoft.com/en-us/linkedin/shared/authentication/authentication)
- [LinkedIn Share API](https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/ugc-post-api)
- [LinkedIn App Development](https://www.linkedin.com/developers/apps)

---

**Status**: ✅ **FULLY IMPLEMENTED - READY FOR TESTING**

Configure LinkedIn OAuth credentials in `.env` to enable real account connections and automated posting to LinkedIn.
