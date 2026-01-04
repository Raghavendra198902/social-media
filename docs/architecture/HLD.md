# High-Level Design (HLD)
## Daily AI Social Media Platform

### 1. System Architecture Overview

```mermaid
graph TB
    subgraph "Client Layer"
        A[Web Browser]
        B[Mobile Browser]
    end
    
    subgraph "Frontend Layer - Port 3001"
        C[Next.js 16 App]
        D[React Components]
        E[API Client]
        F[State Management]
    end
    
    subgraph "API Gateway Layer - Port 3002"
        G[NestJS Application]
        H[JWT Authentication]
        I[Rate Limiting]
        J[Request Validation]
    end
    
    subgraph "Business Logic Layer"
        K[Auth Service]
        L[Content Service]
        M[AI Service]
        N[Publisher Service]
        O[Analytics Service]
        P[Scheduler Service]
    end
    
    subgraph "Data Layer"
        Q[(PostgreSQL)]
        R[(Redis Cache)]
        S[Bull Queue]
    end
    
    subgraph "External Services"
        T[OpenAI API]
        U[LinkedIn API]
        V[X API]
        W[Instagram API]
    end
    
    A --> C
    B --> C
    C --> D
    D --> E
    E --> G
    G --> H
    H --> I
    I --> J
    J --> K
    J --> L
    J --> M
    J --> N
    J --> O
    J --> P
    K --> Q
    L --> Q
    M --> Q
    N --> Q
    O --> Q
    P --> Q
    K --> R
    L --> R
    O --> R
    P --> S
    N --> S
    M --> T
    N --> U
    N --> V
    N --> W
```

---

### 2. Component Architecture

#### 2.1 Frontend Architecture (Next.js)

```mermaid
graph LR
    subgraph "Next.js App Router"
        A[app/]
        B[dashboard/]
        C[login/]
        D[oauth/]
    end
    
    subgraph "Shared Components"
        E[components/]
        F[Layout]
        G[Forms]
        H[Charts]
    end
    
    subgraph "Business Logic"
        I[hooks/]
        J[contexts/]
        K[lib/]
    end
    
    subgraph "API Communication"
        L[api.ts]
        M[useApiData]
        N[useAuth]
    end
    
    A --> B
    A --> C
    A --> D
    B --> E
    B --> I
    I --> M
    I --> N
    M --> L
    N --> L
    J --> F
```

#### 2.2 Backend Architecture (NestJS)

```mermaid
graph TB
    subgraph "Entry Point"
        A[main.ts]
        B[app.module.ts]
    end
    
    subgraph "Core Modules"
        C[Auth Module]
        D[Users Module]
        E[Content Module]
        F[AI Module]
        G[Publisher Module]
        H[Analytics Module]
    end
    
    subgraph "Common Services"
        I[Database Service]
        J[Cache Service]
        K[Queue Service]
        L[Logger Service]
    end
    
    subgraph "Guards & Interceptors"
        M[JWT Guard]
        N[Logging Interceptor]
        O[Metrics Interceptor]
    end
    
    A --> B
    B --> C
    B --> D
    B --> E
    B --> F
    B --> G
    B --> H
    C --> I
    D --> I
    E --> I
    F --> I
    G --> I
    H --> I
    C --> J
    E --> J
    H --> J
    F --> K
    G --> K
    M --> C
    N --> B
    O --> B
```

---

### 3. Data Flow Architecture

#### 3.1 Request-Response Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API Gateway
    participant S as Service Layer
    participant D as Database
    participant C as Cache
    participant E as External API
    
    U->>F: User Action
    F->>F: Validate Input
    F->>A: HTTPS Request + JWT
    A->>A: Authenticate
    A->>A: Rate Limit Check
    A->>S: Route to Service
    
    alt Cache Available
        S->>C: Check Cache
        C-->>S: Return Cached Data
    else No Cache
        S->>D: Query Database
        D-->>S: Return Data
        S->>C: Update Cache
    end
    
    opt External API Needed
        S->>E: API Request
        E-->>S: API Response
    end
    
    S-->>A: Process Response
    A-->>F: JSON Response
    F-->>U: Update UI
```

#### 3.2 Asynchronous Processing Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API
    participant Q as Queue
    participant W as Worker
    participant D as Database
    participant E as External API
    
    U->>F: Schedule Post
    F->>A: POST /scheduler/generate
    A->>D: Save Scheduled Post
    A->>Q: Add to Queue
    A-->>F: 202 Accepted
    F-->>U: Scheduled Successfully
    
    Note over Q,W: Background Processing
    
    Q->>W: Job Available
    W->>D: Get Post Details
    W->>E: Publish to Platform
    E-->>W: Success/Failure
    W->>D: Update Status
    W->>Q: Complete Job
```

---

### 4. Module Design

#### 4.1 Authentication & Authorization Module

```mermaid
graph TD
    A[Auth Controller] --> B[Auth Service]
    B --> C[User Repository]
    B --> D[JWT Service]
    B --> E[Encryption Service]
    C --> F[(Users Table)]
    D --> G[Token Generation]
    D --> H[Token Validation]
    E --> I[Password Hashing]
    E --> J[Token Encryption]
```

**Responsibilities:**
- User registration and login
- JWT token generation and validation
- Password hashing with bcrypt
- Session management via Redis
- OAuth integration coordination

#### 4.2 Content Management Module

```mermaid
graph TD
    A[Content Controller] --> B[Content Service]
    B --> C[Post Repository]
    B --> D[Template Repository]
    B --> E[AI Service Integration]
    C --> F[(Posts Table)]
    D --> G[(Templates Table)]
    E --> H[Content Generation]
    E --> I[Quality Analysis]
```

**Responsibilities:**
- CRUD operations for posts
- Template management
- Draft/publish workflow
- Content versioning
- Media attachment handling

#### 4.3 AI Services Module

```mermaid
graph TD
    A[AI Controller] --> B[AI Service]
    B --> C[LLM Router]
    B --> D[Quality Analyzer]
    B --> E[Sentiment Analyzer]
    B --> F[Image Generator]
    
    C --> G[OpenAI Provider]
    C --> H[Anthropic Provider]
    C --> I[Google Provider]
    
    D --> J[Readability Check]
    D --> K[Grammar Check]
    
    E --> L[Emotion Detection]
    E --> M[Tone Analysis]
    
    F --> N[DALL-E 3]
    F --> O[Stable Diffusion]
```

**Responsibilities:**
- Multi-provider LLM routing
- Content generation and optimization
- Quality scoring and analysis
- Sentiment analysis
- AI image generation
- Hashtag intelligence

#### 4.4 Publisher Module

```mermaid
graph TD
    A[Publisher Controller] --> B[Publisher Service]
    B --> C[Platform Adapters]
    B --> D[Rate Limiter]
    B --> E[Retry Handler]
    
    C --> F[LinkedIn Adapter]
    C --> G[X Adapter]
    C --> H[Instagram Adapter]
    C --> I[Facebook Adapter]
    
    D --> J[Platform Limits]
    E --> K[Exponential Backoff]
    
    B --> L[(Published Posts)]
    B --> M[Webhook Service]
```

**Responsibilities:**
- Multi-platform publishing
- Platform-specific formatting
- Rate limiting per platform
- Retry logic for failures
- Publishing status tracking
- Webhook handling

#### 4.5 Analytics Module

```mermaid
graph TD
    A[Analytics Controller] --> B[Analytics Service]
    B --> C[Performance Analytics]
    B --> D[Engagement Aggregator]
    B --> E[AI Insights Generator]
    
    C --> F[Post Performance]
    C --> G[Platform Comparison]
    
    D --> H[Real-time Updates]
    D --> I[Historical Trends]
    
    E --> J[Pattern Detection]
    E --> K[Recommendations]
    
    B --> L[(Analytics Cache)]
    B --> M[(Published Posts)]
```

**Responsibilities:**
- Engagement metrics collection
- Performance trend analysis
- Platform comparison reports
- AI-powered insights
- Audience demographics
- ROI calculations

---

### 5. Database Design

#### 5.1 Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ POST : creates
    USER ||--o{ CONNECTED_ACCOUNT : owns
    USER ||--o{ USER_PREFERENCE : has
    USER ||--o{ AUDIT_LOG : generates
    
    CONNECTED_ACCOUNT ||--o{ PUBLISHED_POST : publishes
    
    POST ||--o{ SCHEDULED_POST : schedules
    POST ||--o{ PUBLISHED_POST : publishes
    POST ||--o{ AB_EXPERIMENT : tests
    
    CONTENT_TEMPLATE ||--o{ POST : uses
    
    USER {
        uuid id PK
        string email UK
        string password
        string firstName
        string lastName
        string role
        timestamp createdAt
    }
    
    CONNECTED_ACCOUNT {
        uuid id PK
        uuid userId FK
        string platform
        string platformUserId UK
        string accessToken
        string status
        timestamp connectedAt
    }
    
    POST {
        uuid id PK
        uuid userId FK
        text content
        string status
        jsonb aiMetadata
        timestamp createdAt
    }
    
    PUBLISHED_POST {
        uuid id PK
        uuid postId FK
        uuid accountId FK
        string platformPostId
        int likes
        int comments
        decimal engagementRate
        timestamp publishedAt
    }
```

#### 5.2 Database Sharding Strategy

```mermaid
graph TB
    A[Application Layer] --> B{Shard Router}
    B -->|User Hash % 4 = 0| C[Shard 1]
    B -->|User Hash % 4 = 1| D[Shard 2]
    B -->|User Hash % 4 = 2| E[Shard 3]
    B -->|User Hash % 4 = 3| F[Shard 4]
    
    C --> G[PostgreSQL Master 1]
    D --> H[PostgreSQL Master 2]
    E --> I[PostgreSQL Master 3]
    F --> J[PostgreSQL Master 4]
    
    G --> K[Replica 1A]
    G --> L[Replica 1B]
    H --> M[Replica 2A]
    H --> N[Replica 2B]
```

---

### 6. Caching Strategy

```mermaid
graph LR
    A[API Request] --> B{Cache Layer}
    B -->|Hit| C[Redis Cache]
    B -->|Miss| D[Database Query]
    D --> E[Update Cache]
    E --> C
    C --> F[Return Response]
    
    subgraph "Cache Keys"
        G[dashboard:userId:stats]
        H[user:userId:profile]
        I[posts:userId:published]
        J[analytics:userId:trends]
    end
    
    subgraph "TTL Strategy"
        K[Dashboard: 5 min]
        L[User Profile: 1 hour]
        M[Analytics: 15 min]
        N[Posts List: 10 min]
    end
```

**Cache Layers:**
1. **Application Cache**: In-memory for static data
2. **Redis Cache**: Shared cache for dynamic data
3. **CDN Cache**: Static assets and media
4. **Database Query Cache**: PostgreSQL query results

---

### 7. Queue System Architecture

```mermaid
graph TB
    subgraph "Job Producers"
        A[Scheduler Service]
        B[Publisher Service]
        C[Analytics Service]
    end
    
    subgraph "Queue Layer"
        D[Bull Queue Manager]
        E[Redis Storage]
    end
    
    subgraph "Job Types"
        F[Publishing Jobs]
        G[Analytics Jobs]
        H[Maintenance Jobs]
    end
    
    subgraph "Workers"
        I[Publisher Worker Pool]
        J[Analytics Worker Pool]
        K[Maintenance Worker]
    end
    
    A --> D
    B --> D
    C --> D
    D --> E
    E --> F
    E --> G
    E --> H
    F --> I
    G --> J
    H --> K
    
    I --> L[External APIs]
    J --> M[(Database)]
```

**Queue Configuration:**
- **Publishing Queue**: Priority queue, max 100 concurrent jobs
- **Analytics Queue**: FIFO queue, max 50 concurrent jobs
- **Maintenance Queue**: Low priority, max 10 concurrent jobs

---

### 8. Security Architecture

```mermaid
graph TB
    A[Client Request] --> B[HTTPS Layer]
    B --> C[Rate Limiting]
    C --> D[CORS Validation]
    D --> E[JWT Authentication]
    E --> F[Authorization Guard]
    F --> G[Input Validation]
    G --> H[SQL Injection Prevention]
    H --> I[XSS Protection]
    I --> J[Business Logic]
    J --> K[Audit Logging]
    K --> L[Response]
    L --> M[Data Encryption]
    M --> N[Send Response]
```

**Security Layers:**
1. **Transport Security**: TLS 1.3, HTTPS only
2. **Authentication**: JWT with RS256 algorithm
3. **Authorization**: Role-based access control
4. **Input Validation**: DTO validation with class-validator
5. **Data Protection**: Encryption at rest and in transit
6. **Audit Trail**: All sensitive operations logged

---

### 9. Monitoring & Observability

```mermaid
graph TB
    subgraph "Application Layer"
        A[NestJS App]
        B[Logging Interceptor]
        C[Metrics Interceptor]
    end
    
    subgraph "Collection Layer"
        D[Winston Logger]
        E[Prometheus Metrics]
        F[Custom Metrics Service]
    end
    
    subgraph "Storage Layer"
        G[Log Files]
        H[Sentry Error Tracking]
        I[Metrics Database]
    end
    
    subgraph "Visualization Layer"
        J[Grafana Dashboards]
        K[Alert Manager]
        L[Health Check Endpoint]
    end
    
    A --> B
    A --> C
    B --> D
    C --> E
    C --> F
    D --> G
    D --> H
    E --> I
    F --> I
    I --> J
    J --> K
    A --> L
```

**Monitoring Metrics:**
- API response times
- Database query performance
- Queue processing latency
- External API failures
- Error rates by endpoint
- User activity patterns

---

### 10. Deployment Architecture

```mermaid
graph TB
    subgraph "Development"
        A[Local Docker Compose]
        B[PostgreSQL Container]
        C[Redis Container]
        D[Backend Container]
        E[Frontend Container]
    end
    
    subgraph "Staging"
        F[Docker Swarm Cluster]
        G[Load Balancer]
        H[Backend Services x3]
        I[Database Replica Set]
    end
    
    subgraph "Production"
        J[Kubernetes Cluster]
        K[Ingress Controller]
        L[Backend Pods x10]
        M[Database Master-Slave]
        N[Redis Cluster]
        O[CDN]
    end
    
    A --> F
    F --> J
    G --> H
    H --> I
    K --> L
    L --> M
    L --> N
    O --> K
```

**Deployment Strategy:**
- **Development**: Docker Compose on localhost
- **Staging**: Docker Swarm with 3 replicas
- **Production**: Kubernetes with auto-scaling
- **Blue-Green Deployment**: Zero-downtime deployments
- **Rolling Updates**: Gradual rollout with health checks

---

### 11. Scalability Design

#### 11.1 Horizontal Scaling

```mermaid
graph LR
    A[Load Balancer] --> B[App Instance 1]
    A --> C[App Instance 2]
    A --> D[App Instance 3]
    A --> E[App Instance N]
    
    B --> F[Redis Cluster]
    C --> F
    D --> F
    E --> F
    
    B --> G[Database Master]
    C --> G
    D --> G
    E --> G
    
    G --> H[Read Replica 1]
    G --> I[Read Replica 2]
```

#### 11.2 Database Scaling

```mermaid
graph TB
    A[Application] --> B{Read/Write?}
    B -->|Write| C[Master Database]
    B -->|Read| D{Load Balancer}
    D --> E[Replica 1]
    D --> F[Replica 2]
    D --> G[Replica 3]
    
    C --> H[Async Replication]
    H --> E
    H --> F
    H --> G
```

---

### 12. Disaster Recovery

```mermaid
graph TB
    A[Primary Region] --> B[Continuous Backup]
    B --> C[Backup Storage]
    C --> D[Secondary Region]
    
    subgraph "Primary Region"
        E[Active Services]
        F[Primary Database]
        G[Redis Cache]
    end
    
    subgraph "Secondary Region"
        H[Standby Services]
        I[Standby Database]
        J[Replicated Cache]
    end
    
    E --> K[Replication Stream]
    K --> H
    F --> L[Database Replication]
    L --> I
    
    M[Health Monitor] --> N{Primary Healthy?}
    N -->|No| O[Failover to Secondary]
    N -->|Yes| P[Continue Normal Operation]
```

**Recovery Objectives:**
- **RTO** (Recovery Time Objective): 15 minutes
- **RPO** (Recovery Point Objective): 5 minutes
- **Backup Frequency**: Every 6 hours
- **Backup Retention**: 30 days

---

### 13. API Gateway Pattern

```mermaid
graph LR
    A[Client] --> B[API Gateway]
    B --> C[Authentication Service]
    B --> D[Rate Limiting Service]
    B --> E[Request Routing]
    
    E --> F[Content Service]
    E --> G[AI Service]
    E --> H[Analytics Service]
    E --> I[Publisher Service]
    
    B --> J[Response Aggregation]
    B --> K[Caching Layer]
    B --> L[Load Balancing]
```

---

### 14. Microservices Evolution Path

```mermaid
graph TB
    A[Current Monolith] --> B[Identify Boundaries]
    B --> C[Extract Services]
    
    subgraph "Phase 1 - Current"
        D[NestJS Monolith]
    end
    
    subgraph "Phase 2 - Modular Monolith"
        E[Auth Module]
        F[Content Module]
        G[AI Module]
        H[Publisher Module]
    end
    
    subgraph "Phase 3 - Microservices"
        I[Auth Service]
        J[Content Service]
        K[AI Service]
        L[Publisher Service]
        M[Analytics Service]
    end
    
    D --> E
    E --> I
    F --> J
    G --> K
    H --> L
```

---

### 15. Technology Stack Summary

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 16, React 19 | Server-side rendering, routing |
| **Backend** | NestJS 10, Node.js 20 | API server, business logic |
| **Database** | PostgreSQL 15 | Primary data store |
| **Cache** | Redis 7 | Session, cache, queue backend |
| **Queue** | Bull, Kafka | Async job processing |
| **AI** | OpenAI, Anthropic, Google | Content generation, analysis |
| **Auth** | JWT, OAuth 2.0 | Authentication, authorization |
| **Monitoring** | Winston, Sentry | Logging, error tracking |
| **Container** | Docker, Docker Compose | Containerization |
| **Proxy** | Nginx | Reverse proxy, load balancing |

---

### 16. Non-Functional Requirements

#### Performance
- API response time: < 200ms (p95)
- Database query time: < 100ms (p95)
- Page load time: < 2 seconds
- Concurrent users: 10,000+

#### Availability
- System uptime: 99.9%
- Planned maintenance: < 4 hours/month
- Unplanned downtime: < 1 hour/month

#### Scalability
- Horizontal scaling: Auto-scale based on CPU/Memory
- Database connections: 1000+ concurrent
- Queue throughput: 1000+ jobs/second

#### Security
- Data encryption: AES-256
- Password hashing: bcrypt (12 rounds)
- Token expiry: 24 hours
- Rate limiting: 100 requests/minute

---

This High-Level Design provides a comprehensive overview of the system architecture, component interactions, data flow, and technology decisions. For detailed implementation specifics, refer to the Low-Level Design (LLD) document.
