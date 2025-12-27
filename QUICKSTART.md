# Quick Start Guide

## 🚀 Get Started in 5 Minutes

### 1. Environment Setup

```bash
# Copy environment template
cp .env.example .env

# Edit .env and add your OpenAI API key
# OPENAI_API_KEY=sk-...
```

### 2. Start Infrastructure

```bash
# Start PostgreSQL, Redis, and Kafka
docker-compose up -d postgres redis kafka zookeeper
```

### 3. Run the Application

```bash
# Install dependencies (already done)
npm install

# Start development server
npm run start:dev
```

The API will be running at: **http://localhost:3000/api/v1**

### 4. Test the AI Content Generation

```bash
# Register a user
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","name":"Test User"}'

# Generate content (use the token from registration response)
curl -X POST http://localhost:3000/api/v1/ai/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"platform":"linkedin","userId":"USER_ID"}'
```

## 📚 Next Steps

1. **Configure Social Media Accounts**
   - Get LinkedIn API credentials
   - Set up X (Twitter) API access
   - Configure Instagram API

2. **Set Up Scheduling**
   - Configure daily post time in `.env`
   - Implement cron jobs for automated posting

3. **Customize AI Prompts**
   - Edit `src/modules/ai/services/prompt-builder.service.ts`
   - Adjust tone, style, and format per platform

4. **Add Media Generation**
   - Implement image generation in `MediaModule`
   - Add video generation capabilities

## 🔧 Development Commands

```bash
# Development mode with hot reload
npm run start:dev

# Build for production
npm run build

# Run production build
npm run start:prod

# Run tests
npm test

# Lint code
npm run lint
```

## 🐳 Docker Deployment

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop services
docker-compose down
```

## 📊 Project Structure

```
src/
├── modules/
│   ├── auth/              ✅ JWT authentication
│   ├── users/             ✅ User management  
│   ├── accounts/          ✅ Social account integration
│   ├── ai/                ✅ AI content generation
│   │   ├── services/
│   │   │   ├── ai-orchestrator.service.ts
│   │   │   ├── topic-selector.service.ts
│   │   │   ├── prompt-builder.service.ts
│   │   │   ├── llm-executor.service.ts
│   │   │   ├── quality-gate.service.ts
│   │   │   └── hashtag-intelligence.service.ts
│   ├── content/           ✅ Content repository
│   ├── media/             🚧 Media generation (stub)
│   ├── scheduler/         🚧 Job scheduling (stub)
│   ├── publisher/         🚧 Publishing workers (stub)
│   ├── analytics/         🚧 Analytics engine (stub)
│   └── learning/          🚧 Learning engine (stub)
├── config/                ✅ Configuration
├── app.module.ts          ✅ Root module
└── main.ts                ✅ Application entry
```

## ✅ What's Implemented

- ✅ Complete NestJS project structure
- ✅ Authentication & Authorization (JWT)
- ✅ User management
- ✅ Database schema with TypeORM
- ✅ AI Orchestration Engine (6 services)
- ✅ Topic selection
- ✅ Prompt building (platform-specific)
- ✅ LLM execution (OpenAI)
- ✅ Quality gate validation
- ✅ Hashtag intelligence
- ✅ Docker configuration
- ✅ Redis & Kafka setup

## 🚧 To Be Implemented

- 🚧 Social media OAuth flows
- 🚧 Media generation (images, carousels, videos)
- 🚧 Scheduler with cron jobs
- 🚧 Publishing workers
- 🚧 Analytics collection
- 🚧 Learning engine with feedback loop
- 🚧 Database migrations
- 🚧 Unit & E2E tests

## 📝 Important Notes

1. **OpenAI API Key Required**: Add your OpenAI API key to `.env` file
2. **Database**: PostgreSQL will be created automatically via Docker
3. **Redis**: Used for caching and Bull queue
4. **Kafka**: Set up for job queue processing
5. **TypeScript**: Project is fully typed with strict checks

## 🆘 Troubleshooting

**Build Errors:**
```bash
# Clean and rebuild
rm -rf dist node_modules
npm install
npm run build
```

**Database Connection:**
```bash
# Check if PostgreSQL is running
docker ps | grep postgres

# View database logs
docker logs social-media-ai-postgres
```

**OpenAI API Issues:**
```bash
# Verify API key in .env
cat .env | grep OPENAI_API_KEY
```

## 📖 Documentation

- [README.md](README.md) - Full documentation
- [.github/copilot-instructions.md](.github/copilot-instructions.md) - Project guidelines

Happy coding! 🎉
