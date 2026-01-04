# System Flow Charts

## 1. User Authentication Flow

```mermaid
graph TD
    A[User Opens App] --> B{Has Token?}
    B -->|Yes| C[Validate Token]
    B -->|No| D[Show Login Page]
    C -->|Valid| E[Load Dashboard]
    C -->|Invalid| D
    D --> F[User Enters Credentials]
    F --> G[POST /auth/login]
    G -->|Success| H[Receive JWT Token]
    G -->|Failed| I[Show Error Message]
    H --> J[Store Token in localStorage]
    J --> E
    I --> D
    E --> K[Fetch User Data]
    K --> L[Load Connected Accounts]
    L --> M[Display Dashboard]
```

---

## 2. Content Publishing Flow

```mermaid
graph TD
    A[User Creates Content] --> B[AI Content Generator]
    B --> C[Generate Platform Variations]
    C --> D[Quality Analyzer]
    D --> E{Quality Pass?}
    E -->|No| F[Show Suggestions]
    F --> G[User Edits Content]
    G --> D
    E -->|Yes| H[Sentiment Analyzer]
    H --> I[Hashtag Intelligence]
    I --> J[Save to Database]
    J --> K{Publish Now?}
    K -->|Yes| L[Publisher Service]
    K -->|Schedule| M[Scheduler Service]
    M --> N[Add to Queue Bull/Redis]
    N --> O[Wait for Schedule Time]
    O --> L
    L --> P{Multi-Platform}
    P -->|LinkedIn| Q[LinkedIn API]
    P -->|X Twitter| R[X API]
    P -->|Instagram| S[Instagram API]
    P -->|Facebook| T[Facebook API]
    Q --> U[Update Status]
    R --> U
    S --> U
    T --> U
    U --> V[Collect Engagement Data]
    V --> W[Analytics Service]
    W --> X[Update Dashboard]
```

---

## 3. AI Content Generation Flow

```mermaid
graph TD
    A[User Provides Prompt] --> B[Select Platforms]
    B --> C[Choose Preferences]
    C --> D[LLM Router Service]
    D --> E{Best Provider?}
    E -->|Cost-Effective| F[OpenAI GPT-4]
    E -->|Quality| G[Anthropic Claude]
    E -->|Speed| H[Google Gemini]
    F --> I[Generate Content]
    G --> I
    H --> I
    I --> J[Quality Analyzer]
    J --> K[Calculate Quality Score]
    K --> L{Score > 70?}
    L -->|No| M[Regenerate]
    M --> D
    L -->|Yes| N[Sentiment Analysis]
    N --> O[Platform Adaptation]
    O --> P{Platform}
    P -->|LinkedIn| Q[Professional Format]
    P -->|X| R[Concise Format]
    P -->|Instagram| S[Visual Focus]
    Q --> T[Add Hashtags]
    R --> T
    S --> T
    T --> U[Return to User]
    U --> V[User Reviews]
    V --> W{Approve?}
    W -->|No| X[Edit Content]
    X --> V
    W -->|Yes| Y[Save/Publish]
```

---

## 4. Scheduler Daily Job Flow

```mermaid
graph TD
    A[Cron Job Triggers] --> B[Fetch Pending Posts]
    B --> C{Posts Found?}
    C -->|No| D[End Job]
    C -->|Yes| E[Check Schedule Time]
    E --> F{Time Match?}
    F -->|No| G[Skip Post]
    F -->|Yes| H[Load Post Content]
    H --> I[Load Account Credentials]
    I --> J[Publisher Service]
    J --> K[Call Platform API]
    K --> L{Success?}
    L -->|Yes| M[Update Status: Published]
    L -->|No| N{Retry Count < 3?}
    N -->|Yes| O[Increment Retry]
    O --> P[Re-queue Post]
    P --> Q[Wait 5 Minutes]
    Q --> K
    N -->|No| R[Update Status: Failed]
    R --> S[Send Error Notification]
    M --> T[Collect Initial Metrics]
    T --> U[Save Published Post]
    U --> V[Analytics Service]
    G --> W[Next Post]
    D --> W
    V --> W
    S --> W
    W --> E
```

---

## 5. OAuth Connection Flow

```mermaid
graph TD
    A[User Clicks Connect Account] --> B[Select Platform]
    B --> C[GET /oauth/:platform/authorize]
    C --> D[Generate State Token]
    D --> E[Redirect to Platform OAuth]
    E --> F[User Authorizes on Platform]
    F --> G[Platform Redirects to Callback]
    G --> H[GET /oauth/:platform/callback]
    H --> I[Validate State Token]
    I --> J{Valid?}
    J -->|No| K[Show Error]
    J -->|Yes| L[Exchange Code for Tokens]
    L --> M[Encrypt Tokens]
    M --> N[Fetch Platform User Info]
    N --> O[Save Connected Account]
    O --> P[Update Database]
    P --> Q[Return Success to Frontend]
    Q --> R[Refresh Accounts List]
    R --> S[Show Success Message]
```

---

## 6. Analytics Collection Flow

```mermaid
graph TD
    A[Published Post] --> B[Platform Webhook]
    B --> C[POST /publisher/webhook/:platform]
    C --> D[Validate Webhook Signature]
    D --> E{Valid?}
    E -->|No| F[Reject Request]
    E -->|Yes| G[Parse Engagement Data]
    G --> H[Extract Metrics]
    H --> I[Find Published Post]
    I --> J{Post Found?}
    J -->|No| K[Log Warning]
    J -->|Yes| L[Update Engagement Stats]
    L --> M[Calculate Engagement Rate]
    M --> N[Update Database]
    N --> O[Check A/B Experiment]
    O --> P{Is Experiment?}
    P -->|Yes| Q[Update Experiment Stats]
    P -->|No| R[Analytics Service]
    Q --> R
    R --> S[Aggregate Platform Data]
    S --> T[Generate AI Insights]
    T --> U[Update Dashboard Cache]
    U --> V[Send Notification if Milestone]
```

---

## 7. Media Upload & Processing Flow

```mermaid
graph TD
    A[User Selects File] --> B[Validate File Type]
    B --> C{Valid?}
    C -->|No| D[Show Error]
    C -->|Yes| E[Check File Size]
    E --> F{Size OK?}
    F -->|No| G[Show Size Error]
    F -->|Yes| H[POST /media/upload]
    H --> I[Generate Unique Filename]
    I --> J[Save to Uploads Directory]
    J --> K{File Type?}
    K -->|Image| L[Image Processing]
    K -->|Video| M[Video Processing]
    L --> N[Generate Thumbnails]
    N --> O[Optimize for Web]
    O --> P[Save Metadata]
    M --> Q[Extract Video Info]
    Q --> R[Generate Video Thumbnail]
    R --> S[Transcode if Needed]
    S --> T[Create Preview]
    T --> P
    P --> U[Update Database]
    U --> V[Return Media URL]
    V --> W[Display in Media Library]
```

---

## 8. AI Image Generation Flow

```mermaid
graph TD
    A[User Provides Image Prompt] --> B[Select Image Style]
    B --> C[Choose Size & Platform]
    C --> D[POST /ai/image/generate]
    D --> E[Enhance Prompt with Context]
    E --> F{Platform?}
    F -->|Instagram| G[Square 1080x1080]
    F -->|LinkedIn| H[Landscape 1200x627]
    F -->|X| I[Landscape 1200x675]
    G --> J[DALL-E 3 API]
    H --> J
    I --> J
    J --> K[Generate Image]
    K --> L{Success?}
    L -->|No| M[Show Error]
    L -->|Yes| N[Download Image]
    N --> O[Save to Uploads]
    O --> P[Create Thumbnail]
    P --> Q[Save Metadata]
    Q --> R[Return Image URL]
    R --> S[Display to User]
    S --> T[Add to Media Library]
```

---

## 9. A/B Testing Flow

```mermaid
graph TD
    A[Create A/B Experiment] --> B[Define Variant A]
    B --> C[Define Variant B]
    C --> D[Set Distribution 50/50]
    D --> E[Save Experiment]
    E --> F[Start Experiment]
    F --> G{User Visits}
    G --> H[Random Assignment]
    H --> I{Variant?}
    I -->|A| J[Show Variant A]
    I -->|B| K[Show Variant B]
    J --> L[Track Impressions]
    K --> L
    L --> M[User Engagement]
    M --> N[Track Engagement]
    N --> O[Update Experiment Stats]
    O --> P[Calculate Conversion Rate]
    P --> Q{Sample Size > 100?}
    Q -->|No| R[Continue Experiment]
    R --> G
    Q -->|Yes| S[Statistical Analysis]
    S --> T[Calculate Confidence]
    T --> U{Confidence > 95%?}
    U -->|No| R
    U -->|Yes| V[Declare Winner]
    V --> W[Stop Experiment]
    W --> X[Apply Winner to All Users]
```

---

## 10. Error Handling & Retry Flow

```mermaid
graph TD
    A[API Request] --> B[Try Execute]
    B --> C{Success?}
    C -->|Yes| D[Return Response]
    C -->|No| E[Catch Error]
    E --> F{Error Type?}
    F -->|Network| G[Retry Logic]
    F -->|Auth| H[Refresh Token]
    F -->|Validation| I[Return Error]
    F -->|Server| J[Log Error]
    G --> K{Retry Count < 3?}
    K -->|Yes| L[Wait Exponential]
    L --> M[Increment Counter]
    M --> B
    K -->|No| N[Return Failure]
    H --> O[Get New Token]
    O --> P{Success?}
    P -->|Yes| Q[Update Credentials]
    Q --> B
    P -->|No| R[Force Logout]
    J --> S[Send to Sentry]
    S --> T[Alert Admin]
    T --> N
    I --> U[Show User Error]
```

---

## 11. Dashboard Data Loading Flow

```mermaid
graph TD
    A[User Loads Dashboard] --> B[Check Auth Token]
    B --> C{Valid Token?}
    C -->|No| D[Redirect to Login]
    C -->|Yes| E[Parallel API Calls]
    E --> F[GET /analytics/dashboard]
    E --> G[GET /accounts]
    E --> H[GET /analytics/posts/performance]
    E --> I[GET /scheduler/pending]
    F --> J[Dashboard Stats]
    G --> K[Connected Accounts]
    H --> L[Top Posts]
    I --> M[Scheduled Posts]
    J --> N{Cached?}
    N -->|Yes| O[Return from Redis]
    N -->|No| P[Query Database]
    P --> Q[Calculate Stats]
    Q --> R[Cache in Redis]
    R --> O
    O --> S[Merge All Data]
    K --> S
    L --> S
    M --> S
    S --> T[Update UI State]
    T --> U[Render Dashboard]
    U --> V[Display Charts]
    V --> W[Show Live Stats]
```

---

## 12. Real-time Engagement Update Flow

```mermaid
graph TD
    A[Platform Webhook Event] --> B[Validate Signature]
    B --> C{Valid?}
    C -->|No| D[Reject & Log]
    C -->|Yes| E[Parse Event Data]
    E --> F{Event Type?}
    F -->|Like| G[Increment Likes]
    F -->|Comment| H[Increment Comments]
    F -->|Share| I[Increment Shares]
    F -->|View| J[Increment Views]
    G --> K[Update Database]
    H --> K
    I --> K
    J --> K
    K --> L[Recalculate Engagement Rate]
    L --> M[Update Published Post]
    M --> N[Invalidate Cache]
    N --> O[Update Analytics Aggregate]
    O --> P[Check Milestones]
    P --> Q{Milestone Reached?}
    Q -->|Yes| R[Send Notification]
    Q -->|No| S[End]
    R --> T[Email User]
    T --> U[Push Notification]
    U --> S
```

---

## 13. Queue Processing Flow (Bull/Redis)

```mermaid
graph TD
    A[Add Job to Queue] --> B[Redis Queue Storage]
    B --> C[Bull Worker Picks Job]
    C --> D[Job Processor]
    D --> E{Job Type?}
    E -->|Publish| F[Publisher Service]
    E -->|Generate| G[AI Service]
    E -->|Analytics| H[Analytics Service]
    F --> I[Execute Task]
    G --> I
    H --> I
    I --> J{Success?}
    J -->|Yes| K[Mark Complete]
    J -->|No| L[Job Failed]
    L --> M{Attempts < Max?}
    M -->|Yes| N[Retry with Backoff]
    N --> O[Re-queue Job]
    O --> B
    M -->|No| P[Move to Failed Queue]
    P --> Q[Log Error]
    Q --> R[Send Alert]
    K --> S[Remove from Queue]
    S --> T[Update Job Status]
    T --> U[Emit Event]
```

---

## 14. Frontend-Backend Integration Flow

```mermaid
graph TD
    A[User Action] --> B[React Component]
    B --> C[useApiData Hook]
    C --> D[Check Auth Token]
    D --> E{Token Exists?}
    E -->|No| F[Redirect to Login]
    E -->|Yes| G[API Client]
    G --> H[Prepare Request]
    H --> I[Add Authorization Header]
    I --> J[HTTPS Request]
    J --> K[Backend API]
    K --> L[JWT Guard]
    L --> M{Valid Token?}
    M -->|No| N[401 Unauthorized]
    M -->|Yes| O[Route to Controller]
    O --> P[Execute Business Logic]
    P --> Q[Database Query]
    Q --> R[Return Response]
    R --> S[Frontend Receives]
    S --> T[Update State]
    T --> U[Re-render Component]
    N --> V[Clear Token]
    V --> F
```

---

## 15. Cache Strategy Flow

```mermaid
graph TD
    A[API Request] --> B{Cache Available?}
    B -->|Yes| C[Check Cache Key]
    B -->|No| D[Execute Query]
    C --> E{Cache Hit?}
    E -->|Yes| F[Return Cached Data]
    E -->|No| D
    D --> G[Query Database]
    G --> H[Process Results]
    H --> I{Cacheable?}
    I -->|Yes| J[Store in Redis]
    I -->|No| K[Return Data]
    J --> L[Set TTL]
    L --> M{Data Type?}
    M -->|Dashboard Stats| N[TTL: 5 minutes]
    M -->|User Profile| O[TTL: 1 hour]
    M -->|Analytics| P[TTL: 15 minutes]
    N --> K
    O --> K
    P --> K
    F --> Q[Check Freshness]
    Q --> R{Stale?}
    R -->|Yes| S[Invalidate]
    S --> D
    R -->|No| K
```

---

## Component Interaction Map

```mermaid
graph LR
    A[Frontend Next.js] -->|HTTPS REST| B[NestJS Backend]
    B -->|TypeORM| C[(PostgreSQL)]
    B -->|Cache| D[(Redis)]
    B -->|Queue| E[Bull Queue]
    E -->|Storage| D
    B -->|Messages| F[Kafka]
    B -->|AI Requests| G[OpenAI API]
    B -->|AI Requests| H[Anthropic API]
    B -->|AI Requests| I[Google API]
    B -->|OAuth/Publish| J[LinkedIn API]
    B -->|OAuth/Publish| K[X Twitter API]
    B -->|OAuth/Publish| L[Instagram API]
    B -->|OAuth/Publish| M[Facebook API]
    B -->|Webhooks| N[Platform Webhooks]
    N -->|Events| B
    B -->|Logs| O[Winston Logger]
    O -->|Errors| P[Sentry]
    B -->|Files| Q[File System]
```

---

## Deployment Flow

```mermaid
graph TD
    A[Git Push to GitHub] --> B[GitHub Actions Triggered]
    B --> C[Run Tests]
    C --> D{Tests Pass?}
    D -->|No| E[Notify Developer]
    D -->|Yes| F[Build Backend]
    F --> G[Build Frontend]
    G --> H[Create Docker Images]
    H --> I[Push to Registry]
    I --> J[Deploy to Server]
    J --> K[Pull Docker Images]
    K --> L[Stop Old Containers]
    L --> M[Start New Containers]
    M --> N[Run Migrations]
    N --> O[Health Check]
    O --> P{Healthy?}
    P -->|No| Q[Rollback]
    Q --> R[Restart Old Containers]
    R --> S[Alert Team]
    P -->|Yes| T[Update Load Balancer]
    T --> U[Deployment Complete]
```
