# Daily AI Social Media Platform

Production-grade Daily AI-driven Social Media Analyzer and Auto Posting Platform built with NestJS.

## Features

✨ **Core Capabilities**
- 🤖 **Daily Automated Content Generation** - AI-powered content creation using OpenAI
- ⏰ **Smart Scheduling** - Cron-based daily generation (9 AM) + 5-min processing
- 📱 **Multi-Platform Support** - LinkedIn, X/Twitter, Instagram ready
- 🎯 **Smart Hashtag Intelligence** - Performance-based hashtag optimization
- 🔄 **Retry Mechanism** - Automatic retry for failed posts (up to 3 attempts)
- 📊 **Real-time Statistics** - Track pending, processing, published, and failed posts
- ⚡ **Background Processing** - Non-blocking queue-based publishing

✅ **Recently Implemented**
- ✅ Daily Scheduler Service with cron jobs
- ✅ Automated content generation workflow
- ✅ Retry logic with error tracking
- ✅ Manual trigger endpoints for testing

## Architecture

### Modules

- **Auth Module** - JWT-based authentication
- **Users Module** - User management
- **Accounts Module** - Social media account integration
- **AI Module** - Core AI orchestration engine
  - Topic Selector
  - Prompt Builder
  - LLM Executor
  - Quality Gate
  - Hashtag Intelligence
- **Media Module** - AI media generation
- **Content Module** - Content repository
- **Scheduler Module** - Daily job scheduling
- **Publisher Module** - Multi-platform publishing
- **Analytics Module** - Metrics collection
- **Learning Module** - Engagement-based optimization

## Technology Stack

- **Backend**: NestJS + TypeScript
- **Database**: PostgreSQL + TypeORM
- **Cache**: Redis
- **Queue**: Kafka + Bull
- **AI**: OpenAI API
- **Infrastructure**: Docker + Docker Compose

## Getting Started

### Prerequisites

- Node.js 18+
- Docker & Docker Compose
- PostgreSQL (or use Docker)
- Redis (or use Docker)

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd social-media-ai-platform
```

2. Install dependencies
```bash
npm install
```

3. Configure environment variables
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Start infrastructure services
```bash
docker-compose up -d postgres redis kafka
```

5. Run database migrations
```bash
npm run migration:run
```

6. Start the development server
```bash
npm run start:dev
```

The API will be available at `http://localhost:3000/api/v1`

## Docker Deployment

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop all services
docker-compose down
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login

### Users
- `GET /api/v1/users/me` - Get current user profile

### Accounts
- `GET /api/v1/accounts` - Get connected social accounts
- `POST /api/v1/accounts/connect` - Connect social account

### AI Content Generation
- `POST /api/v1/ai/generate` - Generate content for single platform
- `POST /api/v1/ai/generate-all` - Generate content for all platforms

### Scheduler (NEW)
- `GET /api/v1/scheduler/stats` - Get scheduler statistics
- `GET /api/v1/scheduler/pending` - List pending posts
- `POST /api/v1/scheduler/generate/:userId` - Generate content for user
- `POST /api/v1/scheduler/trigger-daily` - Manually trigger daily job
- `POST /api/v1/scheduler/process-pending` - Process pending posts
- `DELETE /api/v1/scheduler/cancel/:postId` - Cancel scheduled post

### Publisher (NEW)
- `GET /api/v1/publisher/stats` - Get publishing statistics
- `GET /api/v1/publisher/published` - List published posts
- `POST /api/v1/publisher/publish` - Queue post for publishing
- `POST /api/v1/publisher/publish-immediate` - Publish immediately (testing)
- `POST /api/v1/publisher/retry/:postId` - Retry failed publication
- `GET /api/v1/publisher/rate-limit/:platform/:userId` - Check rate limits

### OAuth (NEW)
**LinkedIn:**
- `GET /api/v1/oauth/linkedin/authorize` - Initiate LinkedIn OAuth
- `GET /api/v1/oauth/linkedin/callback` - OAuth callback handler
- `GET /api/v1/oauth/linkedin/status` - Check connection status
- `GET /api/v1/oauth/linkedin/disconnect` - Disconnect account

**X (Twitter):**
- `GET /api/v1/oauth/x/authorize` - Initiate X OAuth
- `GET /api/v1/oauth/x/callback` - OAuth callback handler
- `GET /api/v1/oauth/x/status` - Check connection status
- `GET /api/v1/oauth/x/disconnect` - Disconnect account

**Instagram:**
- `GET /api/v1/oauth/instagram/authorize` - Initiate Instagram OAuth
- `GET /api/v1/oauth/instagram/callback` - OAuth callback handler
- `GET /api/v1/oauth/instagram/status` - Check connection status
- `GET /api/v1/oauth/instagram/disconnect` - Disconnect account

### Cron Jobs (Automatic)
- **Daily Generation**: Every day at 9:00 AM - Generates content for all users
- **Process Pending**: Every 5 minutes - Publishes scheduled posts

## Configuration

Key environment variables:

```env
# Application
NODE_ENV=development
PORT=3000

# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=social_media_ai

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# OpenAI
OPENAI_API_KEY=your-api-key
OPENAI_MODEL=gpt-4-turbo-preview

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRATION=7d
```

## Database Schema

### Core Tables
- `users` - User accounts
- `connected_accounts` - Linked social media accounts
- `content_master` - Generated content
- `media_assets` - Generated media files
- `scheduled_posts` - Scheduled publications
- `published_posts` - Published content tracking
- `hashtag_performance` - Hashtag analytics

## Development

```bash
# Development mode with hot reload
npm run start:dev

# Build for production
npm run build

# Run tests
npm test

# Run tests with coverage
npm run test:cov

# Lint code
npm run lint

# Format code
npm run format
```

## Testing

```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## Project Structure

```
src/
├── modules/          # Feature modules
│   ├── auth/         # Authentication
│   ├── users/        # User management
│   ├── accounts/     # Social accounts
│   ├── ai/           # AI orchestration
│   ├── content/      # Content management
│   ├── media/        # Media generation
│   ├── scheduler/    # Job scheduling
│   ├── publisher/    # Publishing workers
│   ├── analytics/    # Analytics engine
│   └── learning/     # Learning engine
├── config/           # Configuration
├── common/           # Shared utilities
├── app.module.ts     # Root module
└── main.ts           # Application entry
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
