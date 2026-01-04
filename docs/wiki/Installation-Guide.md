# Installation Guide

## Prerequisites

Before installing the Daily AI Social Media Platform, ensure you have the following software installed on your system.

### Required Software

#### 1. Node.js (v20+)
```bash
# Check Node.js version
node --version

# Install Node.js 20 (Ubuntu/Debian)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version
npm --version
```

#### 2. PostgreSQL (v15+)
```bash
# Install PostgreSQL (Ubuntu/Debian)
sudo apt update
sudo apt install postgresql postgresql-contrib

# Start PostgreSQL service
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Verify installation
psql --version
```

#### 3. Redis (v7+)
```bash
# Install Redis (Ubuntu/Debian)
sudo apt update
sudo apt install redis-server

# Start Redis service
sudo systemctl start redis-server
sudo systemctl enable redis-server

# Verify installation
redis-cli --version
redis-cli ping  # Should return PONG
```

#### 4. Docker & Docker Compose (Optional but Recommended)
```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker --version
docker-compose --version
```

---

## Installation Methods

### Method 1: Docker Installation (Recommended)

#### Step 1: Clone Repository
```bash
git clone https://github.com/yourusername/social-media-platform.git
cd social-media-platform
```

#### Step 2: Configure Environment
```bash
# Copy environment template
cp .env.example .env

# Edit environment variables
nano .env
```

#### Step 3: Start Services
```bash
# Start all services with Docker Compose
docker-compose up -d

# Check service status
docker-compose ps

# View logs
docker-compose logs -f
```

#### Step 4: Run Database Migrations
```bash
# Run migrations
docker-compose exec backend npm run migration:run

# Seed demo data (optional)
docker-compose exec backend npm run seed
```

#### Step 5: Access Application
- **Frontend:** https://localhost:3001
- **Backend API:** https://localhost:3002/api/v1
- **API Health:** https://localhost:3002/api/health

---

### Method 2: Manual Installation

#### Step 1: Clone Repository
```bash
git clone https://github.com/yourusername/social-media-platform.git
cd social-media-platform
```

#### Step 2: Setup Database
```bash
# Create PostgreSQL database
sudo -u postgres psql

# Inside PostgreSQL shell
CREATE DATABASE social_media_db;
CREATE USER social_media_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE social_media_db TO social_media_user;
\q
```

#### Step 3: Configure Environment
```bash
# Copy environment template
cp .env.example .env

# Edit environment variables
nano .env
```

**Required Environment Variables:**
```env
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=social_media_user
DATABASE_PASSWORD=your_password
DATABASE_NAME=social_media_db

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=24h

# AI Services
OPENAI_API_KEY=your_openai_api_key
ANTHROPIC_API_KEY=your_anthropic_api_key
GOOGLE_API_KEY=your_google_api_key

# OAuth Credentials
LINKEDIN_CLIENT_ID=your_linkedin_client_id
LINKEDIN_CLIENT_SECRET=your_linkedin_client_secret
X_CLIENT_ID=your_x_client_id
X_CLIENT_SECRET=your_x_client_secret
```

#### Step 4: Install Backend Dependencies
```bash
# Install dependencies
npm install

# Build application
npm run build

# Run database migrations
npm run migration:run
```

#### Step 5: Install Frontend Dependencies
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Build application
npm run build

# Return to root
cd ..
```

#### Step 6: Start Services

**Option A: Production Mode**
```bash
# Start backend
npm run start:prod

# In another terminal, start frontend
cd frontend
npm run start
```

**Option B: Development Mode**
```bash
# Start backend in watch mode
npm run start:dev

# In another terminal, start frontend
cd frontend
npm run dev
```

#### Step 7: Verify Installation
```bash
# Check backend health
curl https://localhost:3002/api/health

# Check frontend
curl https://localhost:3001
```

---

### Method 3: HTTPS Setup with SSL Certificates

#### Step 1: Generate SSL Certificates
```bash
# Create certificates directory
mkdir -p certs

# Generate self-signed certificates (development)
openssl req -x509 -newkey rsa:4096 -keyout certs/key.pem -out certs/cert.pem -days 365 -nodes

# Or use production certificates from Let's Encrypt
# (See Deployment Guide for production SSL setup)
```

#### Step 2: Start HTTPS Services
```bash
# Start backend with HTTPS
npm run start:prod

# Start frontend with HTTPS
cd frontend
npm run start
```

#### Step 3: Access via HTTPS
- **Frontend:** https://192.168.1.9:3001
- **Backend:** https://192.168.1.9:3002

---

## Post-Installation Setup

### 1. Create Admin User
```bash
# Using CLI
npm run create-admin

# Or via API
curl -X POST https://localhost:3002/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "SecurePassword123",
    "firstName": "Admin",
    "lastName": "User"
  }'
```

### 2. Configure AI Services

#### OpenAI Setup
1. Go to https://platform.openai.com/api-keys
2. Create new API key
3. Add to `.env`: `OPENAI_API_KEY=sk-...`

#### Anthropic Setup
1. Go to https://console.anthropic.com/
2. Create API key
3. Add to `.env`: `ANTHROPIC_API_KEY=sk-ant-...`

#### Google AI Setup
1. Go to https://makersuite.google.com/app/apikey
2. Create API key
3. Add to `.env`: `GOOGLE_API_KEY=...`

### 3. Configure OAuth Applications

#### LinkedIn OAuth
1. Go to https://www.linkedin.com/developers/apps
2. Create new app
3. Add redirect URI: `https://your-domain.com/api/v1/oauth/linkedin/callback`
4. Copy Client ID and Secret to `.env`

#### X (Twitter) OAuth
1. Go to https://developer.twitter.com/en/portal/dashboard
2. Create new app
3. Enable OAuth 2.0
4. Add redirect URI: `https://your-domain.com/api/v1/oauth/x/callback`
5. Copy credentials to `.env`

#### Instagram OAuth
1. Go to https://developers.facebook.com/
2. Create Meta app
3. Add Instagram Basic Display
4. Configure OAuth redirect
5. Copy credentials to `.env`

### 4. Test Installation

#### Health Check
```bash
curl https://localhost:3002/api/health
```

Expected response:
```json
{
  "status": "ok",
  "database": "connected",
  "redis": "connected",
  "timestamp": "2026-01-03T14:00:00.000Z"
}
```

#### Test AI Generation
```bash
TOKEN=$(curl -sk https://localhost:3002/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"SecurePassword123"}' \
  | jq -r '.token')

curl -k https://localhost:3002/api/v1/ai/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Write a LinkedIn post about AI",
    "platforms": ["linkedin"],
    "tone": "professional"
  }'
```

---

## Troubleshooting

### Database Connection Issues

**Problem:** Cannot connect to PostgreSQL
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Check if PostgreSQL is listening
sudo netstat -plnt | grep 5432

# Check PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-15-main.log
```

**Solution:**
- Ensure PostgreSQL is running
- Verify credentials in `.env`
- Check `pg_hba.conf` for authentication settings

### Redis Connection Issues

**Problem:** Cannot connect to Redis
```bash
# Check Redis status
sudo systemctl status redis-server

# Test Redis connection
redis-cli ping
```

**Solution:**
- Ensure Redis is running
- Check Redis configuration in `/etc/redis/redis.conf`
- Verify Redis is not in protected mode

### Port Already in Use

**Problem:** Port 3002 or 3001 already in use
```bash
# Find process using port
sudo lsof -i :3002
sudo lsof -i :3001

# Kill process
sudo kill -9 <PID>

# Or use different ports
```

**Solution:**
- Change ports in `.env`:
  ```env
  BACKEND_PORT=3003
  FRONTEND_PORT=3004
  ```

### SSL Certificate Issues

**Problem:** Certificate verification failed
```bash
# For development, bypass SSL verification
NODE_TLS_REJECT_UNAUTHORIZED=0
```

**Solution:**
- Use proper certificates from Let's Encrypt for production
- Add self-signed certificate to trusted certificates

### Migration Errors

**Problem:** Migration fails to run
```bash
# Reset database
npm run migration:revert

# Run migrations again
npm run migration:run

# Or create new migration
npm run migration:create -- src/migrations/FixName
```

---

## Verification Checklist

- [ ] Node.js 20+ installed
- [ ] PostgreSQL 15+ installed and running
- [ ] Redis 7+ installed and running
- [ ] Database created and configured
- [ ] Environment variables set
- [ ] Backend dependencies installed
- [ ] Frontend dependencies installed
- [ ] Database migrations run
- [ ] Backend starts successfully
- [ ] Frontend starts successfully
- [ ] Health check passes
- [ ] Admin user created
- [ ] AI APIs configured
- [ ] OAuth apps configured (if needed)

---

## Next Steps

After successful installation:

1. **[Quick Start Guide](./Quick-Start.md)** - Learn basic usage
2. **[Configuration Guide](./Configuration.md)** - Advanced configuration
3. **[User Manual](./User-Manual.md)** - Complete feature guide
4. **[API Documentation](./API-Reference.md)** - API integration

---

## Getting Help

If you encounter issues:

1. Check [Troubleshooting Guide](./Troubleshooting.md)
2. Review [FAQ](./FAQ.md)
3. Search [GitHub Issues](https://github.com/yourusername/repo/issues)
4. Create new issue with:
   - OS and versions
   - Error messages
   - Steps to reproduce
   - Logs (`docker-compose logs` or `npm logs`)

---

**Last Updated:** January 3, 2026
