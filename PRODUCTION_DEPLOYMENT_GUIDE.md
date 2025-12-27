# Production Deployment Guide

**Daily AI Social Media Platform**  
Version 1.0.0 | December 26, 2025

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Prerequisites](#prerequisites)
3. [Environment Configuration](#environment-configuration)
4. [Database Setup](#database-setup)
5. [Redis & Queue Configuration](#redis--queue-configuration)
6. [OAuth Setup (All Platforms)](#oauth-setup-all-platforms)
7. [AI Services Configuration](#ai-services-configuration)
8. [Docker Deployment](#docker-deployment)
9. [Kubernetes Deployment](#kubernetes-deployment)
10. [Monitoring & Logging](#monitoring--logging)
11. [Security Best Practices](#security-best-practices)
12. [Performance Optimization](#performance-optimization)
13. [Backup & Disaster Recovery](#backup--disaster-recovery)
14. [Troubleshooting](#troubleshooting)

---

## System Overview

### Architecture

```
┌─────────────────────────────────────────────────────┐
│                  Load Balancer                      │
│                  (nginx/ALB)                        │
└─────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────┐
│              NestJS Application                     │
│  ┌──────────┬──────────┬──────────┬──────────┐    │
│  │   Auth   │    AI    │Scheduler │Publisher │    │
│  │  Module  │  Module  │  Module  │  Module  │    │
│  └──────────┴──────────┴──────────┴──────────┘    │
└─────────────────────────────────────────────────────┘
         ↓              ↓              ↓
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│  PostgreSQL  │ │    Redis     │ │   OpenAI     │
│   Database   │ │   Cache      │ │     API      │
└──────────────┘ └──────────────┘ └──────────────┘
         ↓              ↓              ↓
┌─────────────────────────────────────────────────────┐
│           Social Media Platforms                    │
│    LinkedIn      X (Twitter)      Instagram        │
└─────────────────────────────────────────────────────┘
```

### Key Features

✅ **AI Content Generation** - GPT-4 + DALL-E 3  
✅ **Multi-Platform Publishing** - LinkedIn, X, Instagram  
✅ **OAuth 2.0 Integration** - All 3 platforms  
✅ **Media Generation** - AI-powered images  
✅ **Scheduled Publishing** - Cron-based automation  
✅ **Queue System** - Bull + Redis  
✅ **Rate Limiting** - Platform-specific limits  
✅ **Token Encryption** - AES-256-CBC  

---

## Prerequisites

### Required Services

- **Node.js**: 20.x LTS
- **PostgreSQL**: 15.x
- **Redis**: 7.x
- **Docker**: 24.x (optional)
- **Kubernetes**: 1.28+ (optional)

### Required Accounts

1. **OpenAI Account**
   - API key with access to GPT-4 and DALL-E 3
   - Billing enabled

2. **LinkedIn Developer**
   - LinkedIn App created
   - OAuth 2.0 credentials

3. **X (Twitter) Developer**
   - Developer account (Elevated access)
   - OAuth 2.0 app with PKCE

4. **Facebook/Instagram Developer**
   - Facebook App
   - Instagram Business Account
   - Facebook Page linked to Instagram

### Domain & SSL

- Public domain name
- SSL/TLS certificate (Let's Encrypt recommended)
- DNS configured

---

## Environment Configuration

### Required Environment Variables

Create `.env` file in project root:

```env
#==========================================
# Application Configuration
#==========================================
NODE_ENV=production
PORT=3000
API_PREFIX=api/v1
APP_URL=https://yourdomain.com

#==========================================
# Database Configuration
#==========================================
DB_HOST=your-postgres-host.com
DB_PORT=5432
DB_USERNAME=your_db_user
DB_PASSWORD=your_secure_db_password
DB_DATABASE=social_media_ai
DB_SSL=true

#==========================================
# Redis Configuration
#==========================================
REDIS_HOST=your-redis-host.com
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password
REDIS_TLS=true

#==========================================
# JWT Configuration
#==========================================
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_EXPIRATION=7d

#==========================================
# Encryption Configuration
#==========================================
ENCRYPTION_KEY=your-32-character-encryption-key

#==========================================
# OpenAI Configuration
#==========================================
OPENAI_API_KEY=sk-proj-your-openai-api-key-here
OPENAI_MODEL=gpt-4-turbo-preview
OPENAI_MAX_TOKENS=500

#==========================================
# LinkedIn OAuth
#==========================================
LINKEDIN_CLIENT_ID=your_linkedin_client_id
LINKEDIN_CLIENT_SECRET=your_linkedin_client_secret
LINKEDIN_REDIRECT_URI=https://yourdomain.com/api/v1/oauth/linkedin/callback

#==========================================
# X (Twitter) OAuth
#==========================================
X_CLIENT_ID=your_x_client_id
X_CLIENT_SECRET=your_x_client_secret
X_REDIRECT_URI=https://yourdomain.com/api/v1/oauth/x/callback

#==========================================
# Facebook/Instagram OAuth
#==========================================
FACEBOOK_APP_ID=your_facebook_app_id
FACEBOOK_APP_SECRET=your_facebook_app_secret
FACEBOOK_REDIRECT_URI=https://yourdomain.com/api/v1/oauth/instagram/callback

#==========================================
# Rate Limiting
#==========================================
LINKEDIN_RATE_LIMIT_PER_HOUR=20
X_RATE_LIMIT_PER_HOUR=50
INSTAGRAM_RATE_LIMIT_PER_HOUR=25

#==========================================
# Cron Schedules
#==========================================
DAILY_GENERATION_CRON=0 9 * * *
PROCESS_QUEUE_CRON=*/5 * * * *

#==========================================
# Monitoring (Optional)
#==========================================
SENTRY_DSN=your_sentry_dsn
NEW_RELIC_LICENSE_KEY=your_new_relic_key
```

### Generating Secure Keys

```bash
# Generate JWT secret (32+ characters)
openssl rand -base64 32

# Generate encryption key (32 characters exactly)
openssl rand -base64 24

# Or use Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Database Setup

### 1. Create Database

```sql
-- Connect to PostgreSQL
psql -h your-host -U postgres

-- Create database
CREATE DATABASE social_media_ai;

-- Create user
CREATE USER social_media_user WITH ENCRYPTED PASSWORD 'your_secure_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE social_media_ai TO social_media_user;

-- Connect to database
\c social_media_ai

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO social_media_user;
```

### 2. Run Migrations

The application uses TypeORM with automatic synchronization in development. For production:

```bash
# Disable synchronize in production
# src/app.module.ts - TypeOrmModule.forRoot({ synchronize: false })

# Generate migration
npm run migration:generate -- -n InitialSchema

# Run migrations
npm run migration:run
```

### 3. Database Schema

**Tables Created:**
- `users` - User accounts
- `connected_accounts` - OAuth connections
- `content_master` - Generated content
- `scheduled_posts` - Scheduling queue
- `published_posts` - Publication history
- `hashtag_performance` - Analytics data
- `media_assets` - Generated media files

### 4. Database Indexes

```sql
-- Performance indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_connected_accounts_user_platform ON connected_accounts(userId, platform);
CREATE INDEX idx_scheduled_posts_status ON scheduled_posts(status);
CREATE INDEX idx_published_posts_platform_user ON published_posts(platform, userId);
CREATE INDEX idx_media_assets_content ON media_assets(contentId);
```

### 5. Database Backup

```bash
# Daily backup script
pg_dump -h your-host -U social_media_user -d social_media_ai \
  -F c -b -v -f backup_$(date +%Y%m%d).dump

# Restore from backup
pg_restore -h your-host -U social_media_user -d social_media_ai \
  -v backup_20251226.dump
```

---

## Redis & Queue Configuration

### Redis Setup

```bash
# Install Redis (Ubuntu/Debian)
sudo apt update
sudo apt install redis-server

# Configure Redis
sudo nano /etc/redis/redis.conf

# Key settings:
# bind 0.0.0.0  # Allow external connections
# requirepass your_secure_password
# maxmemory 2gb
# maxmemory-policy allkeys-lru

# Restart Redis
sudo systemctl restart redis
```

### Queue Configuration

The application uses Bull for job queues:

```typescript
// Queue settings in publisher.module.ts
BullModule.registerQueue({
  name: 'publisher',
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: false,
  },
})
```

### Monitor Queues

```bash
# Install Bull Board (optional dashboard)
npm install @bull-board/express

# Access at: http://localhost:3000/admin/queues
```

---

## OAuth Setup (All Platforms)

### LinkedIn OAuth Setup

1. **Create LinkedIn App**
   - Go to https://www.linkedin.com/developers/apps
   - Click "Create app"
   - Fill in app details
   - Add redirect URI: `https://yourdomain.com/api/v1/oauth/linkedin/callback`

2. **Required Scopes**
   ```
   r_liteprofile
   r_emailaddress
   w_member_social
   ```

3. **Verification**
   - Submit app for verification
   - Wait for approval (can take 2-3 weeks)

4. **Get Credentials**
   - Copy Client ID
   - Copy Client Secret
   - Add to `.env` file

### X (Twitter) OAuth Setup

1. **Create X Developer App**
   - Go to https://developer.twitter.com/
   - Create project and app
   - Enable OAuth 2.0
   - Set Type: "Web App"
   - Add callback: `https://yourdomain.com/api/v1/oauth/x/callback`

2. **Required Scopes**
   ```
   tweet.read
   tweet.write
   users.read
   offline.access
   ```

3. **OAuth 2.0 Settings**
   - Enable PKCE
   - Generate Client ID and Secret
   - Add to `.env`

### Instagram OAuth Setup

1. **Create Facebook App**
   - Go to https://developers.facebook.com/
   - Create new app
   - Add Instagram Basic Display
   - Add Instagram Graph API

2. **Configure App**
   - Add redirect URI: `https://yourdomain.com/api/v1/oauth/instagram/callback`
   - Add platform: Website
   - URL: `https://yourdomain.com`

3. **Required Permissions**
   ```
   instagram_basic
   instagram_content_publish
   pages_read_engagement
   pages_show_list
   ```

4. **Instagram Business Account**
   - Convert Instagram account to Business
   - Link to Facebook Page
   - Get Instagram Business Account ID

5. **App Review**
   - Submit for review
   - Provide screencast
   - Wait for approval

---

## AI Services Configuration

### OpenAI Setup

1. **Create Account**
   - Go to https://platform.openai.com/
   - Add payment method
   - Set spending limits

2. **Generate API Key**
   - Navigate to API Keys
   - Create new secret key
   - Copy and save (shown once)
   - Add to `.env` as `OPENAI_API_KEY`

3. **Enable Models**
   - GPT-4 Turbo Preview (text generation)
   - DALL-E 3 (image generation)

4. **Rate Limits**
   - Default: 3 requests/minute (GPT-4)
   - Default: 5 images/minute (DALL-E 3)
   - Request limit increase if needed

5. **Cost Monitoring**
   ```
   GPT-4 Turbo: ~$0.01-0.03 per request
   DALL-E 3: ~$0.04-0.08 per image (1024x1024)
   
   Estimated monthly cost (3 posts/day):
   - Text: ~$3-5/month
   - Images: ~$10-15/month
   Total: ~$15-20/month
   ```

---

## Docker Deployment

### Dockerfile

```dockerfile
# Production Dockerfile (already exists)
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

FROM node:20-alpine

WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

RUN mkdir -p uploads/media

EXPOSE 3000
CMD ["node", "dist/main"]
```

### Docker Compose (Production)

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
    env_file:
      - .env
    depends_on:
      - postgres
      - redis
    restart: unless-stopped
    volumes:
      - ./uploads:/app/uploads
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api/v1/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: social_media_ai
      POSTGRES_USER: ${DB_USERNAME}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${DB_USERNAME}"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - app
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

### Deploy with Docker

```bash
# Build image
docker build -t social-media-ai:latest .

# Run with docker-compose
docker-compose -f docker-compose.prod.yml up -d

# View logs
docker-compose logs -f app

# Stop services
docker-compose down
```

---

## Kubernetes Deployment

### Deployment Manifests

**app-deployment.yaml:**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: social-media-ai
  labels:
    app: social-media-ai
spec:
  replicas: 3
  selector:
    matchLabels:
      app: social-media-ai
  template:
    metadata:
      labels:
        app: social-media-ai
    spec:
      containers:
      - name: app
        image: your-registry/social-media-ai:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        envFrom:
        - secretRef:
            name: app-secrets
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /api/v1/health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /api/v1/health
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 5
        volumeMounts:
        - name: media-storage
          mountPath: /app/uploads
      volumes:
      - name: media-storage
        persistentVolumeClaim:
          claimName: media-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: social-media-ai-service
spec:
  selector:
    app: social-media-ai
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
  type: LoadBalancer
```

**secrets.yaml:**
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: app-secrets
type: Opaque
stringData:
  DB_PASSWORD: your_db_password
  JWT_SECRET: your_jwt_secret
  ENCRYPTION_KEY: your_encryption_key
  OPENAI_API_KEY: your_openai_key
  # ... other secrets
```

**persistent-volume.yaml:**
```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: media-pvc
spec:
  accessModes:
  - ReadWriteMany
  resources:
    requests:
      storage: 10Gi
  storageClassName: standard
```

### Deploy to Kubernetes

```bash
# Create namespace
kubectl create namespace social-media-ai

# Apply secrets
kubectl apply -f secrets.yaml -n social-media-ai

# Apply PVC
kubectl apply -f persistent-volume.yaml -n social-media-ai

# Apply deployment
kubectl apply -f app-deployment.yaml -n social-media-ai

# Check status
kubectl get pods -n social-media-ai
kubectl get svc -n social-media-ai

# View logs
kubectl logs -f deployment/social-media-ai -n social-media-ai
```

---

## Monitoring & Logging

### Application Monitoring

**1. Health Check Endpoint**
```typescript
// Add to app.controller.ts
@Get('health')
healthCheck() {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  };
}
```

**2. Prometheus Metrics**
```bash
npm install @willsoto/nestjs-prometheus prom-client

# Configure in app.module.ts
PrometheusModule.register()
```

**3. Sentry Error Tracking**
```bash
npm install @sentry/node

# In main.ts
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});
```

**4. New Relic APM**
```bash
npm install newrelic

# Create newrelic.js config
# Import at top of main.ts
require('newrelic');
```

### Logging Strategy

**Winston Logger Configuration:**
```typescript
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';

WinstonModule.createLogger({
  transports: [
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
    }),
  ],
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json(),
  ),
})
```

### Log Aggregation

**ELK Stack (Elasticsearch, Logstash, Kibana):**
```yaml
# docker-compose.yml addition
  elasticsearch:
    image: elasticsearch:8.11.0
    environment:
      - discovery.type=single-node
    ports:
      - "9200:9200"

  kibana:
    image: kibana:8.11.0
    ports:
      - "5601:5601"
    depends_on:
      - elasticsearch
```

---

## Security Best Practices

### 1. Environment Variables

```bash
# Never commit .env to git
echo ".env" >> .gitignore

# Use secrets management in production
# AWS Secrets Manager, HashiCorp Vault, etc.
```

### 2. Rate Limiting

```typescript
// Add to main.ts
import rateLimit from 'express-rate-limit';

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
  }),
);
```

### 3. Helmet Security Headers

```bash
npm install helmet

# In main.ts
import helmet from 'helmet';
app.use(helmet());
```

### 4. CSRF Protection

```bash
npm install csurf

# Add middleware
app.use(csurf());
```

### 5. Input Validation

Already implemented with `class-validator` and `ValidationPipe`.

### 6. SQL Injection Prevention

Using TypeORM with parameterized queries (already secure).

### 7. Token Encryption

OAuth tokens encrypted with AES-256-CBC (already implemented).

### 8. HTTPS Only

```typescript
// Redirect HTTP to HTTPS
app.use((req, res, next) => {
  if (req.header('x-forwarded-proto') !== 'https' && process.env.NODE_ENV === 'production') {
    res.redirect(`https://${req.header('host')}${req.url}`);
  } else {
    next();
  }
});
```

---

## Performance Optimization

### 1. Caching Strategy

```typescript
// Add Redis caching
import { CacheModule } from '@nestjs/cache-manager';
import * as redisStore from 'cache-manager-redis-store';

CacheModule.register({
  store: redisStore,
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  ttl: 300, // 5 minutes
})
```

### 2. Database Connection Pooling

```typescript
// In TypeORM config
TypeOrmModule.forRoot({
  // ... other config
  extra: {
    max: 20, // maximum pool size
    min: 5,  // minimum pool size
    idleTimeoutMillis: 30000,
  },
})
```

### 3. Compression

```bash
npm install compression

# In main.ts
import compression from 'compression';
app.use(compression());
```

### 4. CDN for Media Files

```typescript
// Use CloudFront, Cloudflare, or similar
const mediaUrl = process.env.CDN_URL 
  ? `${process.env.CDN_URL}/${filename}`
  : `${process.env.APP_URL}/uploads/${filename}`;
```

### 5. Horizontal Scaling

- Run multiple instances behind load balancer
- Use Redis for shared session state
- Stateless application design (already implemented)

---

## Backup & Disaster Recovery

### Backup Strategy

**1. Database Backups**
```bash
# Automated daily backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/postgres"

pg_dump -h $DB_HOST -U $DB_USER -d $DB_NAME \
  -F c -b -v -f "$BACKUP_DIR/backup_$DATE.dump"

# Upload to S3
aws s3 cp "$BACKUP_DIR/backup_$DATE.dump" \
  s3://your-bucket/backups/postgres/

# Keep last 30 days
find $BACKUP_DIR -mtime +30 -delete
```

**2. Media Files Backup**
```bash
# Sync uploads to S3
aws s3 sync ./uploads s3://your-bucket/uploads --delete
```

**3. Configuration Backup**
```bash
# Backup environment and configs
tar -czf config_backup_$(date +%Y%m%d).tar.gz \
  .env docker-compose.yml nginx.conf
```

### Disaster Recovery Plan

**RTO (Recovery Time Objective): 4 hours**  
**RPO (Recovery Point Objective): 1 hour**

**Recovery Steps:**
1. Provision new infrastructure
2. Restore database from latest backup
3. Restore media files from S3
4. Deploy application from Docker image
5. Verify OAuth connections
6. Test publishing flow

---

## Troubleshooting

### Common Issues

**1. Server Won't Start**
```bash
# Check logs
tail -f server.log

# Common causes:
# - Port already in use
lsof -ti:3000 | xargs kill -9

# - Database connection failed
# Check DB_HOST, DB_PASSWORD in .env

# - Missing environment variables
# Verify all required vars in .env
```

**2. OAuth Errors**
```bash
# LinkedIn: "invalid_grant"
# - Token expired, user needs to re-authenticate
# - Check redirect URI matches exactly

# X: "invalid_request"
# - Verify PKCE code verifier
# - Check OAuth 2.0 settings in X Developer Portal

# Instagram: "OAuthException"
# - Verify Facebook App is live
# - Check Instagram Business Account is connected
```

**3. OpenAI Errors**
```bash
# 401 Unauthorized
# - Invalid API key
# - Key not activated (billing issue)

# 429 Rate Limit
# - Increase rate limits
# - Add retry logic (already implemented)

# 500 Server Error
# - OpenAI service down
# - Falls back to placeholder images (already implemented)
```

**4. Publishing Failures**
```bash
# Check Bull queue
# View failed jobs in Redis

# Retry manually
curl -X POST http://localhost:3000/api/v1/publisher/retry/:postId \
  -H "Authorization: Bearer $TOKEN"
```

**5. Database Performance**
```sql
-- Check slow queries
SELECT query, mean_exec_time, calls 
FROM pg_stat_statements 
ORDER BY mean_exec_time DESC 
LIMIT 10;

-- Add missing indexes
CREATE INDEX idx_published_posts_created 
ON published_posts(createdAt DESC);
```

---

## Production Checklist

### Pre-Deployment

- [ ] All environment variables configured
- [ ] Database migrations applied
- [ ] Redis connected and tested
- [ ] OAuth apps approved (LinkedIn, X, Facebook)
- [ ] OpenAI API key with billing enabled
- [ ] SSL certificate installed
- [ ] Domain DNS configured
- [ ] Firewall rules configured
- [ ] Backup strategy implemented
- [ ] Monitoring tools setup

### Post-Deployment

- [ ] Health check endpoint responding
- [ ] User registration working
- [ ] OAuth flows tested (all platforms)
- [ ] AI content generation working
- [ ] Media generation working
- [ ] Publishing to all platforms tested
- [ ] Scheduled jobs running
- [ ] Logs being collected
- [ ] Metrics being tracked
- [ ] Alerts configured

### Security Audit

- [ ] HTTPS enforced
- [ ] Rate limiting active
- [ ] Input validation enabled
- [ ] Tokens encrypted
- [ ] Secrets in secure storage
- [ ] Database backups verified
- [ ] Security headers configured
- [ ] CORS properly configured
- [ ] No sensitive data in logs
- [ ] Dependencies updated

---

## Support & Maintenance

### Monitoring Dashboards

- Application: http://yourdomain.com/admin
- Bull Queue: http://yourdomain.com/admin/queues
- Metrics: Prometheus + Grafana
- Logs: Kibana

### Regular Maintenance

**Daily:**
- Check error logs
- Monitor API usage
- Verify scheduled jobs

**Weekly:**
- Review published content
- Check rate limit usage
- Analyze performance metrics

**Monthly:**
- Update dependencies
- Review security advisories
- Optimize database
- Review backup integrity

### Scaling Guidelines

**When to scale:**
- CPU usage consistently > 70%
- Response time > 500ms
- Queue backlog growing
- Database connections exhausted

**How to scale:**
1. Horizontal: Add more app instances
2. Vertical: Increase instance resources
3. Database: Read replicas
4. Redis: Redis Cluster
5. Media: Move to S3 + CloudFront

---

## Contact & Resources

**Documentation:**
- API Docs: `/docs/api/`
- Architecture: `/docs/architecture/`
- Features: `/docs/features/`

**External APIs:**
- LinkedIn: https://docs.microsoft.com/linkedin
- X API: https://developer.twitter.com/en/docs
- Instagram: https://developers.facebook.com/docs/instagram-api
- OpenAI: https://platform.openai.com/docs

**Support:**
- GitHub Issues: [repository-url]/issues
- Email: support@yourdomain.com

---

**Last Updated**: December 26, 2025  
**Version**: 1.0.0  
**Status**: Production Ready ✅
