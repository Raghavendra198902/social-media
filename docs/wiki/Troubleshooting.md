# Troubleshooting Guide

Common issues and solutions for the Daily AI Social Media Platform.

## Table of Contents

1. [Installation Issues](#installation-issues)
2. [Database Issues](#database-issues)
3. [Redis Issues](#redis-issues)
4. [Authentication Issues](#authentication-issues)
5. [AI Service Issues](#ai-service-issues)
6. [OAuth Issues](#oauth-issues)
7. [Publishing Issues](#publishing-issues)
8. [Performance Issues](#performance-issues)
9. [Docker Issues](#docker-issues)

---

## Installation Issues

### Problem: npm install fails

**Symptoms:**
```bash
npm ERR! code ERESOLVE
npm ERR! ERESOLVE unable to resolve dependency tree
```

**Solutions:**

1. **Clear npm cache:**
```bash
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

2. **Use correct Node version:**
```bash
node --version  # Should be 20+
nvm install 20
nvm use 20
npm install
```

3. **Use legacy peer deps:**
```bash
npm install --legacy-peer-deps
```

### Problem: Port already in use

**Symptoms:**
```bash
Error: listen EADDRINUSE: address already in use :::3002
```

**Solutions:**

1. **Find and kill process:**
```bash
# Find process using port
sudo lsof -i :3002
sudo lsof -i :3001

# Kill process
sudo kill -9 <PID>

# Or kill all node processes
pkill -9 node
```

2. **Change port:**
```env
# Edit .env
BACKEND_PORT=3003
FRONTEND_PORT=3004
```

### Problem: Permission denied

**Symptoms:**
```bash
EACCES: permission denied, mkdir '/uploads'
```

**Solutions:**

```bash
# Fix permissions
sudo chown -R $USER:$USER .
chmod -R 755 uploads

# Or run with sudo (not recommended for production)
sudo npm start
```

---

## Database Issues

### Problem: Cannot connect to PostgreSQL

**Symptoms:**
```bash
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solutions:**

1. **Check PostgreSQL status:**
```bash
sudo systemctl status postgresql
sudo systemctl start postgresql
```

2. **Check if PostgreSQL is listening:**
```bash
sudo netstat -plnt | grep 5432
```

3. **Check PostgreSQL logs:**
```bash
sudo tail -f /var/log/postgresql/postgresql-15-main.log
```

4. **Verify credentials:**
```bash
# Test connection
psql -h localhost -U social_media_user -d social_media_db

# If password authentication fails, check pg_hba.conf
sudo nano /etc/postgresql/15/main/pg_hba.conf

# Add or modify line:
host    all             all             127.0.0.1/32            md5
```

5. **Restart PostgreSQL:**
```bash
sudo systemctl restart postgresql
```

### Problem: Migration fails

**Symptoms:**
```bash
QueryFailedError: relation "users" already exists
```

**Solutions:**

1. **Revert migrations:**
```bash
npm run migration:revert
```

2. **Drop and recreate database:**
```bash
# WARNING: This deletes all data!
sudo -u postgres psql
DROP DATABASE social_media_db;
CREATE DATABASE social_media_db;
GRANT ALL PRIVILEGES ON DATABASE social_media_db TO social_media_user;
\q

# Run migrations again
npm run migration:run
```

3. **Generate new migration:**
```bash
npm run migration:create -- src/migrations/FixSchema
```

### Problem: Database connection pool exhausted

**Symptoms:**
```bash
TimeoutError: Timeout acquiring a connection. The pool is probably full.
```

**Solutions:**

1. **Increase pool size:**
```env
DATABASE_POOL_SIZE=20
```

2. **Find long-running queries:**
```sql
SELECT pid, now() - pg_stat_activity.query_start AS duration, query
FROM pg_stat_activity
WHERE (now() - pg_stat_activity.query_start) > interval '5 minutes';

-- Kill long-running query
SELECT pg_terminate_backend(pid);
```

3. **Check for connection leaks:**
```bash
# Monitor active connections
psql -d social_media_db -c "SELECT count(*) FROM pg_stat_activity WHERE datname = 'social_media_db';"
```

---

## Redis Issues

### Problem: Cannot connect to Redis

**Symptoms:**
```bash
Error: Redis connection to localhost:6379 failed - connect ECONNREFUSED
```

**Solutions:**

1. **Check Redis status:**
```bash
sudo systemctl status redis-server
sudo systemctl start redis-server
```

2. **Test Redis connection:**
```bash
redis-cli ping
# Should return: PONG
```

3. **Check Redis logs:**
```bash
sudo tail -f /var/log/redis/redis-server.log
```

4. **Verify Redis configuration:**
```bash
# Edit redis.conf
sudo nano /etc/redis/redis.conf

# Ensure:
bind 127.0.0.1 ::1
protected-mode no  # Or configure password
```

### Problem: Redis memory limit reached

**Symptoms:**
```bash
Error: OOM command not allowed when used memory > 'maxmemory'
```

**Solutions:**

1. **Increase memory limit:**
```bash
redis-cli CONFIG SET maxmemory 1gb
redis-cli CONFIG SET maxmemory-policy allkeys-lru
```

2. **Clear cache:**
```bash
redis-cli FLUSHDB
```

3. **Monitor memory usage:**
```bash
redis-cli INFO memory
```

---

## Authentication Issues

### Problem: JWT token invalid or expired

**Symptoms:**
```json
{
  "statusCode": 401,
  "message": "Invalid or expired token"
}
```

**Solutions:**

1. **Get new token:**
```bash
curl -X POST https://localhost:3002/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"your@email.com","password":"yourpassword"}'
```

2. **Check token expiration:**
```env
# Increase token lifetime
JWT_EXPIRES_IN=24h
```

3. **Verify JWT secret:**
```env
# Ensure JWT_SECRET is set and hasn't changed
JWT_SECRET=your_super_secret_key_min_32_characters
```

### Problem: Password reset not working

**Solutions:**

1. **Use CLI to reset:**
```bash
npm run reset-password user@example.com
```

2. **Manually update in database:**
```bash
# Generate bcrypt hash
node -e "const bcrypt = require('bcrypt'); bcrypt.hash('newpassword', 12, (err, hash) => console.log(hash));"

# Update database
psql -d social_media_db -c "UPDATE users SET password = 'bcrypt_hash_here' WHERE email = 'user@example.com';"
```

---

## AI Service Issues

### Problem: OpenAI API key invalid

**Symptoms:**
```bash
Error: Invalid API key provided
```

**Solutions:**

1. **Verify API key:**
```bash
# Test OpenAI API key
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

2. **Check API key format:**
```env
# Should start with sk-
OPENAI_API_KEY=sk-proj-...
```

3. **Check billing:**
- Go to https://platform.openai.com/account/billing
- Ensure you have credit available

### Problem: AI generation timeout

**Symptoms:**
```bash
Error: Request timeout after 30000ms
```

**Solutions:**

1. **Increase timeout:**
```env
OPENAI_TIMEOUT=60000
ANTHROPIC_TIMEOUT=60000
```

2. **Reduce max tokens:**
```env
OPENAI_MAX_TOKENS=300
```

3. **Enable fallback:**
```env
LLM_FALLBACK_ENABLED=true
```

### Problem: Rate limit exceeded

**Symptoms:**
```json
{
  "error": {
    "message": "Rate limit reached",
    "type": "rate_limit_error"
  }
}
```

**Solutions:**

1. **Wait and retry:**
```typescript
// Automatic retry with exponential backoff
const delay = Math.min(1000 * Math.pow(2, attempt), 32000);
await new Promise(resolve => setTimeout(resolve, delay));
```

2. **Upgrade API tier:**
- OpenAI: https://platform.openai.com/account/limits
- Anthropic: Contact support

3. **Use different provider:**
```env
LLM_PROVIDER_PRIORITY=anthropic,google,openai
```

---

## OAuth Issues

### Problem: OAuth callback fails

**Symptoms:**
```bash
Error: redirect_uri_mismatch
```

**Solutions:**

1. **Verify redirect URI:**
```env
# Must match exactly in platform settings
LINKEDIN_REDIRECT_URI=https://yourdomain.com/api/v1/oauth/linkedin/callback
```

2. **Check platform configuration:**
- LinkedIn: https://www.linkedin.com/developers/apps
- X: https://developer.twitter.com/en/portal/dashboard
- Ensure redirect URI is added to app settings

3. **Use correct protocol:**
```bash
# Development: http://localhost:3001
# Production: https://yourdomain.com
```

### Problem: Access token expired

**Symptoms:**
```bash
Error: The access token expired
```

**Solutions:**

1. **Reconnect account:**
- Go to Dashboard → Accounts
- Disconnect account
- Reconnect with fresh authorization

2. **Implement token refresh:**
```typescript
// Automatic token refresh before expiration
if (tokenExpiresAt < Date.now() + 300000) { // 5 min before expiry
  await refreshToken(accountId);
}
```

---

## Publishing Issues

### Problem: Publishing fails

**Symptoms:**
```bash
Error: Failed to publish to linkedin: 401 Unauthorized
```

**Solutions:**

1. **Check account connection:**
```bash
curl -k https://localhost:3002/api/v1/accounts \
  -H "Authorization: Bearer $TOKEN"
```

2. **Reconnect account:**
- Dashboard → Accounts → Reconnect

3. **Check platform status:**
- LinkedIn: https://www.linkedin-apistatus.com/
- X: https://api.twitterstat.us/

4. **View detailed logs:**
```bash
tail -f logs/combined.log | grep -i publish
```

### Problem: Rate limit on platform

**Symptoms:**
```json
{
  "error": "Too many requests",
  "retryAfter": 3600
}
```

**Solutions:**

1. **Wait for rate limit reset:**
```bash
# Check rate limit status
curl -k https://localhost:3002/api/v1/publisher/rate-limit
```

2. **Adjust posting frequency:**
```env
# Reduce rate limits
LINKEDIN_RATE_LIMIT=50
X_RATE_LIMIT=100
```

3. **Spread posts across time:**
```typescript
// Schedule with delays
const delay = 60000; // 1 minute between posts
for (let i = 0; i < posts.length; i++) {
  await schedulePost(posts[i], Date.now() + (i * delay));
}
```

---

## Performance Issues

### Problem: Slow API response

**Symptoms:**
- API requests taking >2 seconds
- Dashboard loading slowly

**Solutions:**

1. **Enable caching:**
```env
REDIS_TTL=300
```

2. **Add database indexes:**
```sql
CREATE INDEX CONCURRENTLY idx_post_user_id ON posts(user_id);
CREATE INDEX CONCURRENTLY idx_post_created_at ON posts(created_at DESC);
```

3. **Monitor query performance:**
```bash
# Enable slow query log
psql -d social_media_db -c "ALTER SYSTEM SET log_min_duration_statement = 1000;"
sudo systemctl reload postgresql

# Check slow queries
tail -f /var/log/postgresql/postgresql-15-main.log | grep "duration:"
```

4. **Optimize queries:**
```typescript
// Use pagination
const posts = await postRepository.find({
  skip: (page - 1) * limit,
  take: limit,
  order: { createdAt: 'DESC' },
});

// Use select to limit fields
const users = await userRepository.find({
  select: ['id', 'email', 'firstName', 'lastName'],
});
```

### Problem: High memory usage

**Symptoms:**
```bash
FATAL ERROR: Reached heap limit Allocation failed
```

**Solutions:**

1. **Increase Node.js memory:**
```env
NODE_OPTIONS=--max-old-space-size=4096
```

2. **Check for memory leaks:**
```bash
# Monitor memory usage
node --expose-gc --trace-gc dist/main.js
```

3. **Optimize code:**
```typescript
// Don't load all data at once
const posts = await postRepository.createQueryBuilder('post')
  .stream();

// Clear cache periodically
setInterval(() => {
  cacheManager.reset();
}, 3600000); // Every hour
```

---

## Docker Issues

### Problem: Docker build fails

**Symptoms:**
```bash
ERROR [stage-1 6/8] RUN npm run build
```

**Solutions:**

1. **Clear Docker cache:**
```bash
docker-compose down -v
docker system prune -a
docker-compose build --no-cache
```

2. **Check Dockerfile syntax:**
```dockerfile
# Ensure proper layer order
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
```

### Problem: Container cannot connect to database

**Symptoms:**
```bash
Error: connect ECONNREFUSED 172.18.0.2:5432
```

**Solutions:**

1. **Use correct host:**
```env
# In docker-compose, use service name
DATABASE_HOST=postgres

# On host machine
DATABASE_HOST=localhost
```

2. **Check network:**
```bash
docker-compose exec backend ping postgres
docker network inspect social-media-platform_default
```

3. **Wait for database:**
```dockerfile
# Add healthcheck
HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
  CMD pg_isready -U social_media_user
```

---

## Still Need Help?

### Collect Debug Information

```bash
# System info
node --version
npm --version
docker --version
psql --version
redis-cli --version

# Service status
sudo systemctl status postgresql
sudo systemctl status redis-server

# Logs
tail -100 logs/combined.log > debug-logs.txt
docker-compose logs > docker-logs.txt

# Database connections
psql -d social_media_db -c "SELECT * FROM pg_stat_activity;"

# Redis info
redis-cli INFO > redis-info.txt
```

### Get Support

1. **Check Documentation:**
   - [Installation Guide](./Installation-Guide.md)
   - [Configuration Guide](./Configuration.md)
   - [FAQ](./FAQ.md)

2. **Search Issues:**
   - GitHub: https://github.com/yourusername/repo/issues

3. **Create Issue:**
   Include:
   - OS and versions
   - Error messages
   - Steps to reproduce
   - Debug logs
   - Configuration (remove secrets!)

---

**Last Updated:** January 3, 2026
