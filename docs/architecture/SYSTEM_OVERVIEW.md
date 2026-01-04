# System Architecture Overview

## Project: Daily AI Social Media Platform

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  Next.js 16 Frontend (React 19) - Port 3001 (HTTPS)        │
│  - Modern Dashboard UI with Glassmorphism Design            │
│  - Real-time Data Integration                               │
│  - Dark/Light Theme Support                                 │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTPS/REST API
┌────────────────────▼────────────────────────────────────────┐
│                    Application Layer                         │
│  NestJS Backend - Port 3002 (HTTPS)                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Controllers: Auth, Content, AI, Analytics, Media     │  │
│  │ Services: Business Logic & AI Processing             │  │
│  │ Guards: JWT Authentication & Authorization           │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────┬────────────────────────────────────────┘
                     │
          ┌──────────┼──────────┬──────────────┐
          │          │          │              │
┌─────────▼───┐ ┌───▼────┐ ┌──▼────────┐ ┌──▼──────────┐
│ PostgreSQL  │ │ Redis  │ │  Kafka    │ │  External   │
│  Database   │ │ Cache  │ │  Queue    │ │  APIs       │
│             │ │        │ │           │ │  (AI/OAuth) │
└─────────────┘ └────────┘ └───────────┘ └─────────────┘
```

## Technology Stack

### Frontend
- **Framework**: Next.js 16.1.1 with App Router
- **UI Library**: React 19.2.3
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4
- **Icons**: Lucide React
- **State Management**: React Hooks (useState, useEffect)
- **HTTP Client**: Fetch API
- **Theme**: Custom Dark/Light Mode

### Backend
- **Framework**: NestJS 10.x
- **Language**: TypeScript 5
- **Runtime**: Node.js 20+
- **API**: RESTful with JWT Authentication
- **Validation**: class-validator, class-transformer
- **ORM**: TypeORM

### Database
- **Primary Database**: PostgreSQL 15+
- **Cache Layer**: Redis 7+
- **Message Queue**: Apache Kafka
- **Queue Management**: Bull with Redis

### AI Services
- **LLM Providers**: 
  - OpenAI GPT-4
  - Anthropic Claude
  - Google Gemini
- **Image Generation**: DALL-E 3, Stable Diffusion
- **Video Processing**: FFmpeg
- **Content Analysis**: Custom AI Services

### Infrastructure
- **Containerization**: Docker & Docker Compose
- **Reverse Proxy**: Nginx
- **SSL/TLS**: Self-signed certificates (HTTPS)
- **CI/CD**: GitHub Actions
- **Monitoring**: Custom metrics & logging

## Core Modules

### 1. Authentication & Authorization
- JWT-based authentication
- Role-based access control (RBAC)
- OAuth 2.0 integration (LinkedIn, X, Instagram, Facebook)
- Session management with Redis

### 2. Content Management
- Post creation and scheduling
- Content templates
- Multi-platform content adaptation
- Draft management
- A/B testing for content variations

### 3. AI Services
- **Content Generation**: Multi-platform AI content creation
- **LLM Router**: Intelligent routing to best AI provider
- **Sentiment Analysis**: Real-time content sentiment scoring
- **Quality Analyzer**: Content quality assessment
- **Image Generation**: AI-powered image creation
- **Hashtag Intelligence**: Smart hashtag recommendations
- **Topic Selector**: Trend-based topic suggestions

### 4. Scheduler
- Daily automated posting
- Calendar-based scheduling
- Timezone-aware scheduling
- Queue management with Bull
- Retry mechanisms for failed posts

### 5. Publisher
- Multi-platform publishing (LinkedIn, X, Instagram, Facebook)
- Rate limiting per platform
- Publishing status tracking
- Webhook support for platform callbacks
- Error handling and retry logic

### 6. Media Management
- Image upload and storage
- Video processing and transcoding
- Media optimization
- Carousel/gallery support
- Storage quota management

### 7. Analytics
- Engagement metrics tracking
- Platform comparison analytics
- Post performance analysis
- Audience demographics
- AI-powered insights
- A/B testing results
- Performance forecasting

### 8. Account Management
- Social platform connections
- OAuth credential management
- Account health monitoring
- Token refresh automation
- Multi-account support per platform

### 9. User Management
- User profiles and preferences
- Notification settings
- Billing integration ready
- Security settings (2FA ready)
- Audit logging

## Security Features

### Authentication
- JWT tokens with expiration
- Secure password hashing (bcrypt)
- Token refresh mechanism
- OAuth 2.0 secure flows

### Data Protection
- Environment variable encryption
- Secure credential storage
- HTTPS enforcement
- SQL injection prevention (TypeORM)
- XSS protection

### Access Control
- JWT guards on protected routes
- Role-based permissions
- API rate limiting
- CORS configuration

### Monitoring
- Audit logs for sensitive operations
- Error tracking with Sentry (ready)
- Metrics collection
- Security event logging

## Data Flow

### Content Publishing Flow
```
1. User creates content via Dashboard
2. AI analyzes and optimizes content
3. Content saved to PostgreSQL
4. Scheduler adds to queue (Bull + Redis)
5. Publisher retrieves from queue
6. Multi-platform API calls
7. Status update and analytics collection
8. Webhook notifications (if configured)
```

### AI Content Generation Flow
```
1. User provides prompt and preferences
2. LLM Router selects optimal AI provider
3. Content generated via AI API
4. Quality Analyzer validates content
5. Sentiment Analyzer scores content
6. Hashtag Intelligence adds tags
7. Content returned to user
8. User can edit and publish
```

### Analytics Collection Flow
```
1. Published posts tracked in database
2. Platform webhooks receive engagement data
3. Analytics service processes metrics
4. Performance data aggregated
5. AI Insights generated
6. Dashboard displays real-time analytics
```

## Scalability Considerations

### Horizontal Scaling
- Stateless NestJS backend (can run multiple instances)
- Redis for distributed caching
- Kafka for message queue distribution
- Load balancer ready (Nginx)

### Vertical Scaling
- Database connection pooling
- Redis caching for frequent queries
- Lazy loading on frontend
- Image optimization and CDN ready

### Performance Optimization
- Database indexes on frequent queries
- Redis caching (dashboard stats, user data)
- Pagination for large datasets
- Background job processing (queue)
- API response compression

## Deployment Architecture

### Development Environment
```
Local Docker Compose:
- Backend: localhost:3002
- Frontend: localhost:3001
- PostgreSQL: localhost:5432
- Redis: localhost:6379
- Kafka: localhost:9092
```

### Production Environment
```
HTTPS Deployment:
- Backend: https://192.168.1.9:3002
- Frontend: https://192.168.1.9:3001
- PostgreSQL: Internal network
- Redis: Internal network
- Kafka: Internal network
- Nginx: Reverse proxy
```

### Docker Services
- `postgres`: Database container
- `redis`: Cache and queue backend
- `kafka`, `zookeeper`: Message queue
- `backend`: NestJS application
- `frontend`: Next.js application (optional)
- `nginx`: Reverse proxy (optional)

## API Architecture

### RESTful Endpoints
- **Base URL**: `https://192.168.1.9:3002/api/v1`
- **Authentication**: Bearer Token in Authorization header
- **Response Format**: JSON
- **Error Handling**: Standardized error responses

### API Versioning
- Version in URL path (`/api/v1`)
- Backward compatibility maintained
- Deprecation warnings in headers

### Rate Limiting
- Per-user rate limits
- Platform-specific rate limits
- Graceful degradation on limit reach

## Integration Points

### External APIs
- **OpenAI**: GPT-4, DALL-E 3
- **Anthropic**: Claude 3
- **Google**: Gemini
- **LinkedIn API**: OAuth & Publishing
- **X (Twitter) API**: OAuth & Publishing
- **Instagram API**: OAuth & Publishing
- **Facebook API**: OAuth & Publishing

### Webhooks
- Platform engagement updates
- Publishing status notifications
- Error notifications
- Custom webhook support

## Monitoring & Observability

### Logging
- Structured logging with Winston
- Log levels: error, warn, info, debug
- Request/response logging
- Error stack traces

### Metrics
- API response times
- Queue processing times
- Database query performance
- AI API latency
- Publishing success rates

### Health Checks
- `/api/health`: Basic health
- `/api/health/db`: Database connectivity
- `/api/health/redis`: Cache connectivity
- `/api/health/queue`: Queue health

## Future Enhancements

### Planned Features
- Real-time WebSocket updates
- Advanced analytics dashboard
- Multi-language support (i18n)
- Mobile applications (React Native)
- Advanced A/B testing
- Content calendar collaboration
- Team management features
- White-label solutions

### Scalability Roadmap
- Kubernetes deployment
- Microservices architecture
- GraphQL API option
- CDN integration
- Advanced caching strategies
- Database sharding

## Documentation Structure

```
docs/
├── architecture/
│   ├── SYSTEM_OVERVIEW.md (this file)
│   ├── DATABASE_SCHEMA.md
│   ├── API_ARCHITECTURE.md
│   ├── FLOW_CHARTS.md (15+ detailed flow diagrams)
│   ├── FRONTEND_ARCHITECTURE.md
│   ├── BACKEND_ARCHITECTURE.md
│   ├── DEPLOYMENT_ARCHITECTURE.md
│   └── SECURITY_ARCHITECTURE.md
├── api/
│   └── API_REFERENCE.md
└── guides/
    ├── GETTING_STARTED.md
    ├── DEPLOYMENT_GUIDE.md
    └── DEVELOPMENT_GUIDE.md
```

## Visual Flow Diagrams

For detailed visual representations of system processes, see [FLOW_CHARTS.md](./FLOW_CHARTS.md):

1. **User Authentication Flow** - Login/logout process with JWT
2. **Content Publishing Flow** - End-to-end content creation and publishing
3. **AI Content Generation Flow** - LLM routing and content optimization
4. **Scheduler Daily Job Flow** - Automated post scheduling and execution
5. **OAuth Connection Flow** - Social platform account connection
6. **Analytics Collection Flow** - Real-time engagement tracking
7. **Media Upload & Processing Flow** - Image/video upload and optimization
8. **AI Image Generation Flow** - AI-powered image creation
9. **A/B Testing Flow** - Experiment execution and winner selection
10. **Error Handling & Retry Flow** - Resilient error recovery
11. **Dashboard Data Loading Flow** - Efficient data fetching with caching
12. **Real-time Engagement Update Flow** - Webhook processing
13. **Queue Processing Flow** - Bull/Redis job execution
14. **Frontend-Backend Integration Flow** - API communication pattern
15. **Cache Strategy Flow** - Redis caching optimization
