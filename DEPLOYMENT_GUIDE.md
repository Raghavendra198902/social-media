# 🚀 Production Deployment Guide

## Quick Start

```bash
# 1. Copy environment file
cp .env.production.example .env.production

# 2. Edit with your values
nano .env.production

# 3. Deploy
./deploy.sh production
```

---

## 📋 Pre-Deployment Checklist

### Required Services
- [ ] PostgreSQL 15+ database
- [ ] Redis 7+ cache
- [ ] Docker & Docker Compose installed
- [ ] Domain name configured (optional)
- [ ] SSL certificates (for HTTPS)

### Required Credentials
- [ ] OpenAI API key
- [ ] LinkedIn OAuth credentials
- [ ] X (Twitter) OAuth credentials  
- [ ] Instagram OAuth credentials
- [ ] Strong JWT secret (64 chars)
- [ ] Database password
- [ ] Redis password

---

## 🐳 Docker Deployment

### Option 1: Docker Compose (Recommended)

```bash
# Production deployment
docker-compose -f docker-compose.prod.yml up -d

# View logs
docker-compose -f docker-compose.prod.yml logs -f

# Stop services
docker-compose -f docker-compose.prod.yml down
```

### Option 2: Individual Containers

```bash
# Build backend
docker build -f Dockerfile.prod -t daily-ai-backend .

# Build frontend
docker build -f frontend/Dockerfile.prod -t daily-ai-frontend ./frontend

# Run with docker run (configure networking)
```

---

## ☁️ Cloud Deployment Options

### 1. **AWS (Recommended)**

#### ECS/Fargate
```bash
# Install AWS CLI
aws configure

# Push images to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_ECR_URL
docker tag daily-ai-backend:latest YOUR_ECR_URL/daily-ai-backend:latest
docker push YOUR_ECR_URL/daily-ai-backend:latest

# Deploy with ECS task definition
# See: infra/aws/ecs-task-definition.json
```

#### EC2
```bash
# SSH into EC2 instance
ssh -i your-key.pem ubuntu@your-ec2-ip

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Clone repo and deploy
git clone your-repo-url
cd your-repo
./deploy.sh
```

### 2. **DigitalOcean**

#### App Platform
- Connect GitHub repository
- Configure build settings
- Set environment variables
- Deploy with one click

#### Droplet
```bash
# Create Droplet (Ubuntu 22.04, 2GB RAM minimum)
# SSH and follow EC2 instructions above
```

### 3. **Heroku**

```bash
# Install Heroku CLI
heroku login

# Create apps
heroku create daily-ai-backend
heroku create daily-ai-frontend

# Add PostgreSQL and Redis
heroku addons:create heroku-postgresql:standard-0
heroku addons:create heroku-redis:premium-0

# Set environment variables
heroku config:set OPENAI_API_KEY=your-key

# Deploy
git push heroku main
```

### 4. **Vercel (Frontend Only)**

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy frontend
cd frontend
vercel --prod

# Configure environment variables in Vercel dashboard
```

### 5. **Railway**

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Create project
railway init

# Deploy
railway up
```

---

## 🔐 SSL/HTTPS Setup

### Let's Encrypt (Free)

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Auto-renewal
sudo certbot renew --dry-run
```

### Cloudflare (Recommended)

1. Add your domain to Cloudflare
2. Update nameservers
3. Enable "Full (strict)" SSL mode
4. Configure page rules for caching

---

## 📊 Monitoring Setup

### Health Checks

```bash
# Basic health
curl http://your-domain.com/health

# Detailed health
curl http://your-domain.com/health/detailed

# Kubernetes readiness
curl http://your-domain.com/health/ready

# Kubernetes liveness
curl http://your-domain.com/health/live
```

### Logging

```bash
# View all logs
docker-compose -f docker-compose.prod.yml logs -f

# Backend only
docker-compose -f docker-compose.prod.yml logs -f backend

# Frontend only
docker-compose -f docker-compose.prod.yml logs -f frontend

# Last 100 lines
docker-compose -f docker-compose.prod.yml logs --tail=100
```

### Monitoring Tools

**Application Monitoring:**
- Sentry (Error tracking)
- New Relic (APM)
- Datadog (Full stack)

**Infrastructure:**
- Prometheus + Grafana
- CloudWatch (AWS)
- Heroku Metrics

---

## 🔄 CI/CD Pipeline

### GitHub Actions (Included)

Automatic deployment on push to `main`:

1. **Tests Run**: Unit tests, linting
2. **Build**: Docker images created
3. **Push**: Images pushed to Docker Hub
4. **Deploy**: Optional deployment to Vercel

#### Required GitHub Secrets:
```
DOCKER_USERNAME
DOCKER_PASSWORD
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_PROJECT_ID
```

### Manual Deployment

```bash
# Build
npm run build

# Test
npm test

# Deploy
./deploy.sh production
```

---

## 🔧 Environment Variables

### Critical Variables

```env
# MUST CHANGE
JWT_SECRET=your-64-character-random-string
DATABASE_PASSWORD=strong-password
REDIS_PASSWORD=strong-password
OPENAI_API_KEY=sk-proj-...

# RECOMMENDED
FRONTEND_URL=https://your-domain.com
SENTRY_DSN=https://...
```

### Generate Strong Secrets

```bash
# JWT Secret (64 chars)
openssl rand -hex 32

# Encryption Key (32 chars)
openssl rand -hex 16

# Strong Password
openssl rand -base64 32
```

---

## 🚨 Troubleshooting

### Container Won't Start

```bash
# Check logs
docker-compose -f docker-compose.prod.yml logs backend

# Check health
docker-compose -f docker-compose.prod.yml ps

# Restart service
docker-compose -f docker-compose.prod.yml restart backend
```

### Database Connection Issues

```bash
# Test PostgreSQL connection
docker exec -it daily-ai-postgres-prod psql -U postgres -d daily_ai_prod

# Check environment variables
docker exec daily-ai-backend-prod printenv | grep DATABASE
```

### Redis Connection Issues

```bash
# Test Redis connection
docker exec -it daily-ai-redis-prod redis-cli ping

# Check password
docker exec -it daily-ai-redis-prod redis-cli -a YOUR_PASSWORD ping
```

### High Memory Usage

```bash
# Check resource usage
docker stats

# Increase memory limits in docker-compose.prod.yml
```

---

## 📈 Scaling

### Horizontal Scaling

```yaml
# docker-compose.prod.yml
services:
  backend:
    deploy:
      replicas: 3
    # ... rest of config
```

### Load Balancing

- Nginx (included)
- AWS ALB
- Cloudflare Load Balancer
- DigitalOcean Load Balancer

### Database Scaling

- Read replicas for PostgreSQL
- Redis Cluster for caching
- Connection pooling (PgBouncer)

---

## 🔒 Security Checklist

- [ ] Change all default passwords
- [ ] Use environment variables (never commit secrets)
- [ ] Enable HTTPS/SSL
- [ ] Configure firewall rules
- [ ] Enable rate limiting
- [ ] Set up automated backups
- [ ] Keep dependencies updated
- [ ] Use secrets management (AWS Secrets Manager, Vault)
- [ ] Enable audit logging
- [ ] Configure CORS properly

---

## 💾 Backup Strategy

### Database Backups

```bash
# Manual backup
docker exec daily-ai-postgres-prod pg_dump -U postgres daily_ai_prod > backup.sql

# Restore
docker exec -i daily-ai-postgres-prod psql -U postgres daily_ai_prod < backup.sql

# Automated daily backups (cron)
0 2 * * * /path/to/backup-script.sh
```

### Redis Backups

```bash
# Redis automatically persists to /data with AOF
# Backups are in the redis_data_prod volume
```

---

## 📞 Support

- **Documentation**: See /docs folder
- **Issues**: GitHub Issues
- **Email**: support@your-domain.com

---

## ✅ Post-Deployment Verification

```bash
# 1. Check health
curl https://your-domain.com/health

# 2. Test authentication
curl -X POST https://your-domain.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123","name":"Test"}'

# 3. Test AI generation
curl -X POST https://your-domain.com/api/v1/ai/generate \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"platform":"linkedin","userId":"user-id"}'

# 4. Check logs
docker-compose -f docker-compose.prod.yml logs --tail=50
```

---

**Deployment Status**: ✅ Ready for Production
