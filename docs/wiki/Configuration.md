# Configuration Guide

Complete configuration reference for the Daily AI Social Media Platform.

## Table of Contents

1. [Environment Variables](#environment-variables)
2. [Database Configuration](#database-configuration)
3. [Redis Configuration](#redis-configuration)
4. [AI Services Configuration](#ai-services-configuration)
5. [OAuth Configuration](#oauth-configuration)
6. [Security Configuration](#security-configuration)
7. [Performance Tuning](#performance-tuning)
8. [Logging Configuration](#logging-configuration)

---

## Environment Variables

### Core Settings

```env
# Application
NODE_ENV=production              # development | production | test
APP_NAME=Daily AI Social Platform
APP_VERSION=1.3.0
APP_PORT=3002                    # Backend port
FRONTEND_PORT=3001               # Frontend port

# URLs
BACKEND_URL=https://192.168.1.9:3002
FRONTEND_URL=https://192.168.1.9:3001
API_PREFIX=/api/v1

# Domain (for production)
DOMAIN=yourdomain.com
API_DOMAIN=api.yourdomain.com
```

### Database Configuration

```env
# PostgreSQL
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=social_media_user
DATABASE_PASSWORD=your_secure_password_here
DATABASE_NAME=social_media_db
DATABASE_LOGGING=false           # Enable SQL query logging
DATABASE_SYNC=false              # Auto sync schema (NEVER use in production)
DATABASE_SSL=true                # Enable SSL connection
DATABASE_POOL_SIZE=10            # Connection pool size
```

### Redis Configuration

```env
# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password
REDIS_DB=0                       # Database index
REDIS_TTL=3600                   # Default TTL in seconds
REDIS_MAX_RETRIES=3
```

### JWT Configuration

```env
# Authentication
JWT_SECRET=your_super_secret_key_min_32_characters_long
JWT_EXPIRES_IN=24h               # Token expiration (1h, 24h, 7d, 30d)
JWT_REFRESH_SECRET=your_refresh_token_secret
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_ROUNDS=12                 # Password hashing rounds (10-12 recommended)
```

### AI Services

```env
# OpenAI
OPENAI_API_KEY=sk-...
OPENAI_ORG_ID=org-...           # Optional
OPENAI_MODEL=gpt-4              # gpt-4, gpt-4-turbo, gpt-3.5-turbo
OPENAI_MAX_TOKENS=500
OPENAI_TEMPERATURE=0.7          # 0.0 to 2.0
OPENAI_TIMEOUT=30000            # Milliseconds

# Anthropic Claude
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-3-opus-20240229
ANTHROPIC_MAX_TOKENS=500
ANTHROPIC_TIMEOUT=30000

# Google AI
GOOGLE_API_KEY=AIza...
GOOGLE_MODEL=gemini-pro
GOOGLE_TIMEOUT=30000

# LLM Router Configuration
LLM_PROVIDER_PRIORITY=openai,anthropic,google
LLM_FALLBACK_ENABLED=true
LLM_COST_WEIGHT=0.4             # Cost importance (0-1)
LLM_QUALITY_WEIGHT=0.35         # Quality importance (0-1)
LLM_LATENCY_WEIGHT=0.25         # Speed importance (0-1)
```

### OAuth Platforms

```env
# LinkedIn
LINKEDIN_CLIENT_ID=your_client_id
LINKEDIN_CLIENT_SECRET=your_client_secret
LINKEDIN_REDIRECT_URI=https://yourdomain.com/api/v1/oauth/linkedin/callback
LINKEDIN_SCOPE=r_liteprofile,r_emailaddress,w_member_social

# X (Twitter)
X_CLIENT_ID=your_client_id
X_CLIENT_SECRET=your_client_secret
X_REDIRECT_URI=https://yourdomain.com/api/v1/oauth/x/callback
X_SCOPE=tweet.read,tweet.write,users.read,offline.access

# Instagram
INSTAGRAM_CLIENT_ID=your_client_id
INSTAGRAM_CLIENT_SECRET=your_client_secret
INSTAGRAM_REDIRECT_URI=https://yourdomain.com/api/v1/oauth/instagram/callback
INSTAGRAM_SCOPE=user_profile,user_media

# Facebook
FACEBOOK_APP_ID=your_app_id
FACEBOOK_APP_SECRET=your_app_secret
FACEBOOK_REDIRECT_URI=https://yourdomain.com/api/v1/oauth/facebook/callback
FACEBOOK_SCOPE=pages_manage_posts,pages_read_engagement
```

### Storage Configuration

```env
# File Storage
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760           # 10MB in bytes
ALLOWED_IMAGE_TYPES=jpg,jpeg,png,gif,webp
ALLOWED_VIDEO_TYPES=mp4,mov,avi,webm
STORAGE_PROVIDER=local           # local | s3 | azure | gcs

# AWS S3 (if using S3)
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-bucket-name
```

### Rate Limiting

```env
# Rate Limits
RATE_LIMIT_WINDOW=60000          # 1 minute in milliseconds
RATE_LIMIT_MAX_REQUESTS=100      # Max requests per window
RATE_LIMIT_ENABLED=true

# Platform-specific rate limits (requests per hour)
LINKEDIN_RATE_LIMIT=100
X_RATE_LIMIT=300
INSTAGRAM_RATE_LIMIT=200
FACEBOOK_RATE_LIMIT=200
```

### Email Configuration

```env
# SMTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false                # true for 465, false for other ports
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
EMAIL_FROM=noreply@yourdomain.com
```

### Monitoring & Logging

```env
# Logging
LOG_LEVEL=info                   # error | warn | info | debug | verbose
LOG_FORMAT=json                  # json | pretty
LOG_FILE=./logs/app.log
LOG_MAX_FILES=14                 # Keep logs for 14 days
LOG_MAX_SIZE=10m                 # Max log file size

# Sentry (Error Tracking)
SENTRY_DSN=https://...@sentry.io/...
SENTRY_ENVIRONMENT=production
SENTRY_SAMPLE_RATE=1.0

# Analytics
GOOGLE_ANALYTICS_ID=GA-...
```

### Queue Configuration

```env
# Bull Queue
QUEUE_REDIS_HOST=localhost
QUEUE_REDIS_PORT=6379
QUEUE_REDIS_PASSWORD=your_redis_password
QUEUE_CONCURRENCY=5              # Worker concurrency
QUEUE_MAX_JOBS=1000              # Max jobs in queue
QUEUE_JOB_ATTEMPTS=3             # Retry attempts
QUEUE_BACKOFF_DELAY=5000         # Delay between retries (ms)
```

---

## Database Configuration

### TypeORM Configuration

Edit `src/config/typeorm.config.ts`:

```typescript
export const typeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DATABASE_HOST,
  port: parseInt(process.env.DATABASE_PORT),
  username: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  entities: ['dist/**/*.entity{.ts,.js}'],
  migrations: ['dist/migrations/*{.ts,.js}'],
  synchronize: false,  // NEVER true in production
  logging: process.env.DATABASE_LOGGING === 'true',
  ssl: process.env.DATABASE_SSL === 'true' ? {
    rejectUnauthorized: false
  } : false,
  pool: {
    max: parseInt(process.env.DATABASE_POOL_SIZE) || 10,
    min: 2,
    idle: 10000,
  },
};
```

### Connection Pool Settings

```env
# Optimized for different loads

# Development
DATABASE_POOL_SIZE=5

# Production (Small - Single server)
DATABASE_POOL_SIZE=10

# Production (Medium - Load balanced)
DATABASE_POOL_SIZE=20

# Production (Large - High traffic)
DATABASE_POOL_SIZE=50
```

### Database Indexes

Create indexes for optimal performance:

```sql
-- User queries
CREATE INDEX idx_user_email ON users(email);
CREATE INDEX idx_user_role ON users(role);

-- Post queries
CREATE INDEX idx_post_user_id ON posts(user_id);
CREATE INDEX idx_post_status ON posts(status);
CREATE INDEX idx_post_created_at ON posts(created_at DESC);
CREATE INDEX idx_post_platforms ON posts USING gin(platforms);

-- Scheduled posts
CREATE INDEX idx_scheduled_post_user_id ON scheduled_posts(user_id);
CREATE INDEX idx_scheduled_post_scheduled_for ON scheduled_posts(scheduled_for);
CREATE INDEX idx_scheduled_post_status ON scheduled_posts(status);

-- Published posts
CREATE INDEX idx_published_post_platform ON published_posts(platform);
CREATE INDEX idx_published_post_published_at ON published_posts(published_at DESC);

-- Connected accounts
CREATE INDEX idx_account_user_id ON connected_accounts(user_id);
CREATE INDEX idx_account_platform ON connected_accounts(platform);
```

---

## Redis Configuration

### Cache Strategy

Edit `src/config/redis.config.ts`:

```typescript
export const redisConfig = {
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT),
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB) || 0,
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: 3,
};

// Cache TTL configurations
export const cacheTTL = {
  dashboard: 300,      // 5 minutes
  analytics: 600,      // 10 minutes
  posts: 180,          // 3 minutes
  userPreferences: 3600, // 1 hour
  oauthToken: 3000,    // 50 minutes (tokens valid 1 hour)
};
```

### Redis Key Patterns

```typescript
// Cache keys
const CACHE_KEYS = {
  dashboard: (userId: string) => `dashboard:${userId}`,
  analytics: (userId: string, period: string) => `analytics:${userId}:${period}`,
  posts: (userId: string, page: number) => `posts:${userId}:${page}`,
  userPrefs: (userId: string) => `prefs:${userId}`,
};

// Lock keys (for distributed locking)
const LOCK_KEYS = {
  publishing: (postId: string) => `lock:publish:${postId}`,
  scheduling: (userId: string) => `lock:schedule:${userId}`,
};
```

---

## AI Services Configuration

### LLM Provider Priority

Configure in `src/modules/ai/llm-router.service.ts`:

```typescript
const providerConfig = {
  openai: {
    priority: 1,
    costPerToken: 0.00003,  // GPT-4
    qualityScore: 0.95,
    avgLatency: 2.5,
    maxTokens: 8000,
  },
  anthropic: {
    priority: 2,
    costPerToken: 0.000015,  // Claude 3
    qualityScore: 0.92,
    avgLatency: 2.8,
    maxTokens: 100000,
  },
  google: {
    priority: 3,
    costPerToken: 0.000001,  // Gemini Pro
    qualityScore: 0.88,
    avgLatency: 3.2,
    maxTokens: 30000,
  },
};
```

### Quality Analyzer Settings

```typescript
const qualityWeights = {
  readability: 0.25,
  grammar: 0.20,
  clarity: 0.20,
  engagement: 0.20,
  professionalism: 0.15,
};

const qualityThresholds = {
  excellent: 85,
  good: 70,
  acceptable: 60,
  poor: 50,
};
```

---

## Security Configuration

### HTTPS/TLS Setup

#### Development (Self-Signed)

```bash
mkdir -p certs
openssl req -x509 -newkey rsa:4096 \
  -keyout certs/key.pem \
  -out certs/cert.pem \
  -days 365 -nodes \
  -subj "/C=US/ST=State/L=City/O=Org/CN=localhost"
```

#### Production (Let's Encrypt)

```bash
sudo certbot certonly --standalone \
  -d yourdomain.com \
  -d api.yourdomain.com

# Configure paths
SSL_CERT_PATH=/etc/letsencrypt/live/yourdomain.com/fullchain.pem
SSL_KEY_PATH=/etc/letsencrypt/live/yourdomain.com/privkey.pem
```

### CORS Configuration

Edit `src/main.ts`:

```typescript
app.enableCors({
  origin: [
    process.env.FRONTEND_URL,
    'https://yourdomain.com',
  ],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization'],
});
```

### Helmet Security Headers

```typescript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
}));
```

---

## Performance Tuning

### Node.js Settings

```env
# Node.js memory limits
NODE_OPTIONS=--max-old-space-size=4096

# Worker threads
WORKER_THREADS=4

# Event loop lag threshold
EVENT_LOOP_LAG_THRESHOLD=100
```

### PostgreSQL Tuning

Edit `postgresql.conf`:

```conf
# Memory
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 16MB
maintenance_work_mem = 128MB

# Connections
max_connections = 100

# Write performance
wal_buffers = 16MB
checkpoint_completion_target = 0.9
```

### Redis Tuning

Edit `redis.conf`:

```conf
# Memory
maxmemory 512mb
maxmemory-policy allkeys-lru

# Persistence
save 900 1
save 300 10
save 60 10000

# Performance
tcp-keepalive 60
timeout 0
```

---

## Logging Configuration

### Winston Logger Setup

```typescript
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  transports: [
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 10485760, // 10MB
      maxFiles: 14,
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 10485760,
      maxFiles: 14,
    }),
  ],
});
```

---

**Last Updated:** January 3, 2026
