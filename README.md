# Daily AI Social Media Platform v2.0 🚀

**AI-Powered Multi-Platform Content Generation, Publishing & Analytics**

> Enterprise-grade social media automation with Multi-LLM support, video generation, team collaboration, and advanced analytics.

[![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)](CHANGELOG.md)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-20+-brightgreen.svg)](package.json)
[![TypeScript](https://img.shields.io/badge/typescript-5.7+-blue.svg)](package.json)

---

## 🌟 What's New in v2.0

### 🤖 Multi-LLM Intelligence
- **4 AI Providers**: OpenAI GPT-4, Anthropic Claude, Google Gemini, Meta Llama
- **Smart Router**: Auto-selects best model based on cost, speed, and quality
- **Fallback System**: Never miss a beat with automatic provider switching

### 📹 Video Content Revolution  
- **Generate Videos**: Create from text scripts with AI voice-over
- **Multi-Platform**: TikTok, YouTube Shorts, Instagram Reels, Facebook Reels
- **Auto-Optimization**: Platform-specific formatting and compression

### 👥 Team Collaboration
- **Workspaces**: Organize teams with multi-user support
- **RBAC**: 5 roles (Owner, Admin, Editor, Contributor, Viewer)
- **Approval Workflows**: Multi-step content review and approval

### 📊 Advanced Analytics
- **Real-time Dashboard**: Live metrics via WebSocket
- **Trend Prediction**: ML-powered forecasting
- **Competitor Analysis**: Track and compare performance

---

## ✨ Features

### Content Generation
- ✅ AI-powered content (text, images, videos)
- ✅ Platform-specific optimization
- ✅ Hashtag intelligence
- ✅ Brand voice consistency
- ✅ Multi-language support

### Publishing
- ✅ **LinkedIn** - Posts, articles, images
- ✅ **X (Twitter)** - Tweets, threads, media
- ✅ **Instagram** - Posts, stories, reels
- ✅ **Facebook** - Posts, stories, reels
- ✅ **TikTok** - Video posts
- ✅ **YouTube** - Shorts

### Scheduling
- ✅ Daily automated posting
- ✅ Optimal time prediction
- ✅ Queue management
- ✅ Bulk scheduling
- ✅ Content calendar

### Analytics
- ✅ Real-time engagement tracking
- ✅ Cross-platform metrics
- ✅ Audience demographics
- ✅ Custom reports
- ✅ ROI calculator

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Docker (optional)

### Installation

```bash
# 1. Clone repository
git clone https://github.com/yourusername/daily-ai-social-media.git
cd daily-ai-social-media

# 2. Install dependencies
npm install
cd frontend && npm install && cd ..

# 3. Setup environment
cp .env.example .env
# Edit .env with your credentials

# 4. Start infrastructure (Docker)
docker-compose up -d

# 5. Run migrations
npm run migration:run

# 6. Start development servers
npm run start:dev &
cd frontend && npm run dev &
```

### Access Points

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000/api/v2
- **API Docs**: http://localhost:3000/api
- **Health Check**: http://localhost:3000/api/v2/health

### Default Credentials

```
Email: demo@example.com
Password: Demo123456!
```

---

## 📖 Documentation

- **[Low-Level Design](docs/LLD_v2.0.md)** - Complete technical architecture
- **[API Reference](API_QUICK_REFERENCE.md)** - API endpoints and examples
- **[Migration Guide](docs/MIGRATION_v1_to_v2.md)** - Upgrade from v1.x
- **[Changelog](CHANGELOG.md)** - Version history
- **[Deployment Guide](DEPLOYMENT_GUIDE.md)** - Production deployment

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Client Layer                           │
│         (Next.js 15 + React 18 + TypeScript)            │
└────────────────────┬────────────────────────────────────┘
                     │
         ┌───────────▼──────────┐
         │    API Gateway       │
         │   (Rate Limiting)    │
         └───────────┬──────────┘
                     │
    ┌────────────────┼────────────────┐
    │                │                │
┌───▼────┐    ┌─────▼─────┐   ┌─────▼─────┐
│  Core  │    │    AI     │   │Integration│
│Services│    │ Services  │   │ Services  │
└───┬────┘    └─────┬─────┘   └─────┬─────┘
    │               │               │
    └───────┬───────┴───────┬───────┘
            │               │
    ┌───────▼───────┐  ┌────▼─────┐
    │  PostgreSQL   │  │  Redis   │
    │  TimescaleDB  │  │  Cache   │
    └───────────────┘  └──────────┘
```

### Key Modules

- **Auth Module** - JWT authentication + RBAC
- **AI Module** - Multi-LLM router + content generation
- **Content Module** - Content management + templates
- **Scheduler Module** - Cron jobs + queue management
- **Publisher Module** - Multi-platform publishing
- **Analytics Module** - Real-time metrics + reporting
- **Team Module** - Workspaces + collaboration
- **Approval Module** - Workflow management

---

## 🛠️ Technology Stack

### Backend
- **Framework**: NestJS 10.x
- **Language**: TypeScript 5.7+
- **Database**: PostgreSQL 15 + TimescaleDB
- **Cache**: Redis 7
- **Queue**: Bull + Redis
- **ORM**: TypeORM

### Frontend
- **Framework**: Next.js 15 (App Router)
- **UI Library**: React 18
- **Styling**: TailwindCSS 4
- **State**: Context API + Hooks
- **HTTP**: Axios
- **Real-time**: Socket.io

### AI/ML
- **LLM**: OpenAI, Claude, Gemini, Llama
- **Image**: DALL-E 3, Stable Diffusion
- **Video**: FFmpeg + Remotion
- **Voice**: ElevenLabs, Azure TTS

### DevOps
- **Containers**: Docker + Docker Compose
- **Orchestration**: Kubernetes
- **CI/CD**: GitHub Actions
- **Monitoring**: Sentry + Prometheus + Winston
- **IaC**: Terraform

---

## 🔧 Configuration

### Environment Variables

```bash
# Application
NODE_ENV=production
PORT=3000

# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=user
DATABASE_PASSWORD=password
DATABASE_NAME=social_media_ai

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRATION=7d

# AI Providers
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_AI_API_KEY=...
LLAMA_API_ENDPOINT=...

# Social Media
LINKEDIN_CLIENT_ID=...
LINKEDIN_CLIENT_SECRET=...
X_API_KEY=...
X_API_SECRET=...
INSTAGRAM_CLIENT_ID=...
INSTAGRAM_CLIENT_SECRET=...
```

See [.env.example](.env.example) for complete configuration.

---

## 📊 API Examples

### Generate Content

```bash
curl -X POST http://localhost:3000/api/v2/ai/generate-content \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Write a post about AI in healthcare",
    "platform": "linkedin",
    "tone": "professional"
  }'
```

### Publish to Multiple Platforms

```bash
curl -X POST http://localhost:3000/api/v2/publisher/publish \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "contentId": "uuid",
    "platforms": ["linkedin", "x", "instagram"],
    "scheduledTime": "2026-01-03T09:00:00Z"
  }'
```

### Get Analytics

```bash
curl http://localhost:3000/api/v2/analytics/dashboard \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Coverage
npm run test:cov

# Load testing
k6 run test/load-test.js
```

---

## 🚢 Deployment

### Docker

```bash
# Build images
docker-compose -f docker-compose.prod.yml build

# Start services
docker-compose -f docker-compose.prod.yml up -d

# View logs
docker-compose -f docker-compose.prod.yml logs -f
```

### Kubernetes

```bash
# Apply manifests
kubectl apply -f k8s/

# Check status
kubectl get pods -l app=mysocial-api

# View logs
kubectl logs -f deployment/mysocial-api
```

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for detailed instructions.

---

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Workflow

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

## 📝 License

This project is licensed under the MIT License - see [LICENSE](LICENSE) file.

---

## 🙏 Acknowledgments

- [NestJS](https://nestjs.com/) - Progressive Node.js framework
- [Next.js](https://nextjs.org/) - React framework
- [OpenAI](https://openai.com/) - AI platform
- [TypeORM](https://typeorm.io/) - ORM
- [TimescaleDB](https://www.timescale.com/) - Time-series database

---

## 📞 Support

- 📚 **Documentation**: [docs/](docs/)
- 🐛 **Issues**: [GitHub Issues](https://github.com/yourusername/daily-ai-social-media/issues)
- 💬 **Discussions**: [GitHub Discussions](https://github.com/yourusername/daily-ai-social-media/discussions)
- 📧 **Email**: support@yourdomain.com

---

## 🗺️ Roadmap

See [CHANGELOG.md](CHANGELOG.md) for upcoming features.

### v2.1.0 (Q2 2026)
- [ ] Mobile app (React Native)
- [ ] Advanced A/B testing
- [ ] Content calendar redesign

### v2.2.0 (Q3 2026)
- [ ] WhatsApp Business integration
- [ ] Telegram integration
- [ ] SMS campaigns

### v3.0.0 (2026)
- [ ] AI Agent marketplace
- [ ] Custom model fine-tuning
- [ ] Multi-language support (20+ languages)

---

**Made with ❤️ by the Daily AI Social Media Team**
