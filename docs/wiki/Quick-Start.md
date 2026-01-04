# Quick Start Guide

Get the Daily AI Social Media Platform up and running in just 5 minutes!

## 🚀 Fastest Way to Start

### Using Docker (Recommended)

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/social-media-platform.git
cd social-media-platform

# 2. Start everything with one command
docker-compose up -d

# 3. Wait for services to be ready (30-60 seconds)
docker-compose logs -f

# 4. Access the platform
# Frontend: https://localhost:3001
# Backend: https://localhost:3002
```

That's it! 🎉

---

## 📝 First Steps

### 1. Create Your Account

Open https://localhost:3001 in your browser and register:

```
Email: your@email.com
Password: SecurePassword123
First Name: John
Last Name: Doe
```

Or use the demo account:
```
Email: demo@example.com
Password: Demo123456
```

### 2. Connect Social Media Accounts

1. Go to **Dashboard → Accounts**
2. Click **Connect Account**
3. Select platform (LinkedIn, X, Instagram, or Facebook)
4. Authorize the connection
5. Return to dashboard

### 3. Generate Your First AI Content

1. Navigate to **AI Generator**
2. Enter a prompt:
   ```
   Write a professional post about the future of AI in 2026
   ```
3. Select platforms (LinkedIn, X)
4. Choose tone: **Professional**
5. Click **Generate Content**
6. Review and edit the generated content
7. Click **Save Draft** or **Publish Now**

### 4. Schedule a Post

1. Go to **Scheduler**
2. Click **New Schedule**
3. Select or create content
4. Choose date and time
5. Select platforms
6. Click **Schedule Post**

### 5. View Analytics

1. Navigate to **Analytics**
2. See real-time metrics:
   - Total posts
   - Engagement rate
   - Platform performance
   - Audience insights
3. Export reports if needed

---

## 🎯 Common Use Cases

### Use Case 1: Daily Automated Posting

**Goal:** Automatically post AI-generated content every day at 9 AM

```bash
# 1. Create content template
curl -X POST https://localhost:3002/api/v1/content/templates \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Daily Tech Update",
    "template": "Share insights about {{topic}} in {{industry}}",
    "platforms": ["linkedin", "x"]
  }'

# 2. Enable daily scheduler
# The platform automatically generates and posts content based on:
# - Your preferences
# - Trending topics
# - Previous post performance
```

**Dashboard Steps:**
1. Go to **Settings → AI Preferences**
2. Enable **Daily Auto-Post**
3. Set time: **09:00 AM**
4. Select platforms
5. Choose tone and style
6. Save settings

### Use Case 2: Multi-Platform Campaign

**Goal:** Publish the same campaign across all platforms

```bash
# Use the AI Generator to create platform-specific variations
curl -X POST https://localhost:3002/api/v1/ai/generate-all \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Announce our new product launch",
    "tone": "excited",
    "length": "medium"
  }'

# Returns optimized content for each platform:
# - LinkedIn: Professional, detailed
# - X: Concise, engaging
# - Instagram: Visual-focused with hashtags
# - Facebook: Conversational
```

### Use Case 3: A/B Testing

**Goal:** Test two versions of content to see which performs better

1. Go to **Dashboard → Reports**
2. Click **New A/B Test**
3. Create **Variant A** and **Variant B**
4. Set audience split: **50/50**
5. Set duration: **7 days**
6. Launch test
7. Monitor results in real-time
8. System automatically applies winner

---

## 📱 Quick API Usage

### Get Authentication Token

```bash
# Login to get JWT token
curl -X POST https://localhost:3002/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "demo@example.com",
    "password": "Demo123456"
  }'

# Response:
# {
#   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "user": { ... }
# }

# Save token for subsequent requests
export TOKEN="your_token_here"
```

### Generate AI Content

```bash
curl -X POST https://localhost:3002/api/v1/ai/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Write about AI trends in 2026",
    "platforms": ["linkedin"],
    "tone": "professional",
    "length": "medium"
  }'
```

### Publish Immediately

```bash
curl -X POST https://localhost:3002/api/v1/publisher/publish \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Your post content here",
    "platforms": ["linkedin", "x"],
    "mediaUrls": []
  }'
```

### Schedule Post

```bash
curl -X POST https://localhost:3002/api/v1/scheduler/generate/USER_ID \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "postId": "post_uuid",
    "platforms": ["linkedin"],
    "scheduledFor": "2026-01-10T09:00:00Z"
  }'
```

### Get Analytics

```bash
# Dashboard stats
curl https://localhost:3002/api/v1/analytics/dashboard \
  -H "Authorization: Bearer $TOKEN"

# Engagement trends
curl https://localhost:3002/api/v1/analytics/engagement/trends?period=30d \
  -H "Authorization: Bearer $TOKEN"

# Top posts
curl https://localhost:3002/api/v1/analytics/posts/performance?limit=10 \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🛠️ Essential Commands

### Docker Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# Restart a service
docker-compose restart backend

# Check service status
docker-compose ps

# Access backend shell
docker-compose exec backend sh

# Run migrations
docker-compose exec backend npm run migration:run
```

### Development Commands

```bash
# Start backend (development mode)
npm run start:dev

# Start frontend (development mode)
cd frontend && npm run dev

# Build for production
npm run build

# Run tests
npm run test

# Run migrations
npm run migration:run

# Create new migration
npm run migration:create -- src/migrations/MyMigration

# Seed database
npm run seed
```

### Health Checks

```bash
# Check backend health
curl https://localhost:3002/api/health

# Check database connection
curl https://localhost:3002/api/health/db

# Check Redis connection
curl https://localhost:3002/api/health/redis

# Check queue health
curl https://localhost:3002/api/health/queue
```

---

## 🎨 Frontend Features Quick Tour

### Dashboard
- **Live Stats**: Total posts, engagement, reach
- **Platform Performance**: Compare LinkedIn, X, Instagram, Facebook
- **Recent Activity**: Latest posts and engagement
- **Quick Actions**: Generate, Schedule, Publish

### AI Generator
- **Multi-Provider**: OpenAI, Anthropic, Google
- **Platform Optimization**: Automatic content adaptation
- **Quality Scoring**: Real-time quality analysis
- **Hashtag Suggestions**: AI-powered hashtag intelligence

### Scheduler
- **Calendar View**: Visual scheduling interface
- **Bulk Operations**: Schedule multiple posts at once
- **Time Zone Support**: Automatic timezone conversion
- **Recurring Posts**: Set up recurring schedules

### Analytics
- **Engagement Metrics**: Likes, comments, shares, views
- **Performance Trends**: 7-day, 30-day, 90-day views
- **Platform Comparison**: Side-by-side performance
- **AI Insights**: Automated recommendations

### Media Library
- **Upload & Manage**: Images and videos
- **AI Image Generation**: DALL-E 3 integration
- **Storage Stats**: Track usage
- **Format Conversion**: Automatic optimization

---

## 🔐 Security Best Practices

### For Development

```bash
# Use self-signed certificates
openssl req -x509 -newkey rsa:4096 \
  -keyout certs/key.pem \
  -out certs/cert.pem \
  -days 365 -nodes
```

### For Production

```bash
# Use Let's Encrypt certificates
sudo certbot certonly --standalone \
  -d yourdomain.com \
  -d api.yourdomain.com

# Update .env with certificate paths
SSL_CERT_PATH=/etc/letsencrypt/live/yourdomain.com/fullchain.pem
SSL_KEY_PATH=/etc/letsencrypt/live/yourdomain.com/privkey.pem
```

### Environment Variables

```env
# CRITICAL: Change these in production!
JWT_SECRET=your_super_secret_key_here_min_32_chars
DATABASE_PASSWORD=strong_password_here
REDIS_PASSWORD=strong_redis_password

# API Keys - Never commit to git
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=AIza...
```

---

## 📚 Next Steps

Now that you're up and running:

1. **[Configuration Guide](./Configuration.md)** - Customize settings
2. **[API Documentation](./API-Reference.md)** - Integrate with API
3. **[User Manual](./User-Manual.md)** - Learn all features
4. **[Deployment Guide](./Deployment-Guide.md)** - Deploy to production

---

## 🆘 Need Help?

### Quick Solutions

**Problem:** Services won't start
```bash
# Check logs
docker-compose logs

# Restart services
docker-compose restart

# Rebuild images
docker-compose up -d --build
```

**Problem:** Can't login
```bash
# Reset admin password
docker-compose exec backend npm run reset-password admin@example.com
```

**Problem:** Database errors
```bash
# Reset database
docker-compose down -v
docker-compose up -d
docker-compose exec backend npm run migration:run
```

### Get Support

- 📖 [Full Documentation](./Home.md)
- ❓ [FAQ](./FAQ.md)
- 🐛 [Report Issues](https://github.com/yourusername/repo/issues)
- 💬 [Discussions](https://github.com/yourusername/repo/discussions)

---

**Happy posting! 🚀**

**Last Updated:** January 3, 2026
