# Low-Level Design (LLD)
## Daily AI Social Media Platform

### 1. Class Diagrams

#### 1.1 Authentication Module

```mermaid
classDiagram
    class AuthController {
        +register(dto: RegisterDto): Promise~RegisterResponse~
        +login(dto: LoginDto): Promise~LoginResponse~
        +logout(userId: string): Promise~void~
        +refreshToken(token: string): Promise~TokenResponse~
    }
    
    class AuthService {
        -userRepository: UserRepository
        -jwtService: JwtService
        -encryptionService: EncryptionService
        +register(dto: RegisterDto): Promise~User~
        +validateUser(email: string, password: string): Promise~User~
        +generateToken(user: User): string
        +validateToken(token: string): Promise~TokenPayload~
        -hashPassword(password: string): Promise~string~
        -comparePassword(plain: string, hashed: string): Promise~boolean~
    }
    
    class JwtService {
        -secret: string
        -expiresIn: string
        +sign(payload: object): string
        +verify(token: string): object
        +decode(token: string): object
    }
    
    class JwtGuard {
        -jwtService: JwtService
        +canActivate(context: ExecutionContext): Promise~boolean~
        -extractToken(request: Request): string
        -validateToken(token: string): Promise~boolean~
    }
    
    class User {
        +id: string
        +email: string
        +password: string
        +firstName: string
        +lastName: string
        +role: string
        +createdAt: Date
        +updatedAt: Date
    }
    
    AuthController --> AuthService
    AuthService --> JwtService
    AuthService --> User
    JwtGuard --> JwtService
```

#### 1.2 Content Management Module

```mermaid
classDiagram
    class ContentController {
        +getPosts(filters: PostFilters): Promise~Post[]~
        +getPost(id: string): Promise~Post~
        +createPost(dto: CreatePostDto): Promise~Post~
        +updatePost(id: string, dto: UpdatePostDto): Promise~Post~
        +deletePost(id: string): Promise~void~
    }
    
    class ContentService {
        -postRepository: PostRepository
        -templateRepository: TemplateRepository
        -aiService: AIService
        +findAll(userId: string, filters: PostFilters): Promise~Post[]~
        +findOne(id: string): Promise~Post~
        +create(userId: string, dto: CreatePostDto): Promise~Post~
        +update(id: string, dto: UpdatePostDto): Promise~Post~
        +delete(id: string): Promise~void~
        -validateContent(content: string): Promise~ValidationResult~
        -applyTemplate(templateId: string, data: object): string
    }
    
    class Post {
        +id: string
        +userId: string
        +content: string
        +platforms: string[]
        +mediaUrls: string[]
        +hashtags: string[]
        +status: PostStatus
        +aiMetadata: object
        +createdAt: Date
        +updatedAt: Date
    }
    
    class PostRepository {
        +find(criteria: FindCriteria): Promise~Post[]~
        +findOne(id: string): Promise~Post~
        +save(post: Post): Promise~Post~
        +update(id: string, data: Partial~Post~): Promise~Post~
        +delete(id: string): Promise~void~
    }
    
    class ContentTemplate {
        +id: string
        +userId: string
        +name: string
        +template: string
        +variables: string[]
        +platforms: string[]
        +usageCount: number
        +render(data: object): string
    }
    
    ContentController --> ContentService
    ContentService --> PostRepository
    ContentService --> ContentTemplate
    PostRepository --> Post
```

#### 1.3 AI Services Module

```mermaid
classDiagram
    class AIController {
        +generate(dto: GenerateDto): Promise~GeneratedContent~
        +generateAll(dto: GenerateAllDto): Promise~MultiPlatformContent~
        +analyzeQuality(content: string): Promise~QualityScore~
        +analyzeSentiment(content: string): Promise~SentimentAnalysis~
        +generateImage(dto: ImageGenDto): Promise~ImageResponse~
    }
    
    class AIService {
        -llmRouter: LLMRouter
        -qualityAnalyzer: QualityAnalyzer
        -sentimentAnalyzer: SentimentAnalyzer
        -imageGenerator: ImageGenerator
        +generateContent(prompt: string, options: GenOptions): Promise~string~
        +analyzeQuality(content: string): Promise~QualityScore~
        +analyzeSentiment(content: string): Promise~SentimentResult~
        +generateImage(prompt: string, style: string): Promise~string~
    }
    
    class LLMRouter {
        -providers: Map~string, LLMProvider~
        -metrics: MetricsService
        +selectProvider(requirements: Requirements): LLMProvider
        +routeRequest(prompt: string, options: Options): Promise~string~
        -evaluateCost(provider: string, tokens: number): number
        -evaluateQuality(provider: string): number
        -evaluateLatency(provider: string): number
    }
    
    class LLMProvider {
        <<interface>>
        +generate(prompt: string, options: Options): Promise~string~
        +getTokenCount(text: string): number
        +getCost(tokens: number): number
    }
    
    class OpenAIProvider {
        -apiKey: string
        -model: string
        +generate(prompt: string, options: Options): Promise~string~
        +getTokenCount(text: string): number
        +getCost(tokens: number): number
        -buildRequest(prompt: string, options: Options): APIRequest
    }
    
    class AnthropicProvider {
        -apiKey: string
        -model: string
        +generate(prompt: string, options: Options): Promise~string~
        +getTokenCount(text: string): number
        +getCost(tokens: number): number
    }
    
    class QualityAnalyzer {
        +analyze(content: string): Promise~QualityScore~
        -checkReadability(content: string): number
        -checkGrammar(content: string): number
        -checkClarity(content: string): number
        -checkEngagement(content: string): number
        +calculateOverallScore(scores: Scores): number
    }
    
    AIController --> AIService
    AIService --> LLMRouter
    AIService --> QualityAnalyzer
    LLMRouter --> LLMProvider
    LLMProvider <|.. OpenAIProvider
    LLMProvider <|.. AnthropicProvider
```

#### 1.4 Publisher Module

```mermaid
classDiagram
    class PublisherController {
        +publish(dto: PublishDto): Promise~PublishResult~
        +getPublished(filters: Filters): Promise~PublishedPost[]~
        +getStats(): Promise~PublisherStats~
        +retry(id: string): Promise~PublishResult~
    }
    
    class PublisherService {
        -platformAdapters: Map~string, PlatformAdapter~
        -rateLimiter: RateLimiter
        -retryHandler: RetryHandler
        +publish(post: Post, accounts: Account[]): Promise~Results~
        +retry(publishedPost: PublishedPost): Promise~Result~
        -selectAdapter(platform: string): PlatformAdapter
        -checkRateLimit(platform: string): Promise~boolean~
        -handleError(error: Error, post: Post): Promise~void~
    }
    
    class PlatformAdapter {
        <<interface>>
        +publish(content: Content, credentials: Creds): Promise~Result~
        +formatContent(content: Content): FormattedContent
        +validateCredentials(creds: Creds): Promise~boolean~
        +handleWebhook(payload: object): Promise~void~
    }
    
    class LinkedInAdapter {
        -apiUrl: string
        -apiVersion: string
        +publish(content: Content, credentials: Creds): Promise~Result~
        +formatContent(content: Content): FormattedContent
        -buildPostPayload(content: Content): object
        -uploadMedia(mediaUrls: string[]): Promise~string[]~
        -handleAPIError(error: Error): void
    }
    
    class XAdapter {
        -apiUrl: string
        +publish(content: Content, credentials: Creds): Promise~Result~
        +formatContent(content: Content): FormattedContent
        -truncateContent(content: string, maxLength: number): string
        -uploadMedia(mediaUrls: string[]): Promise~string[]~
    }
    
    class RateLimiter {
        -limits: Map~string, Limit~
        -cache: RedisCache
        +checkLimit(platform: string, userId: string): Promise~boolean~
        +increment(platform: string, userId: string): Promise~void~
        +reset(platform: string, userId: string): Promise~void~
        -calculateResetTime(limit: Limit): Date
    }
    
    class RetryHandler {
        -maxRetries: number
        -backoffStrategy: BackoffStrategy
        +shouldRetry(attempt: number, error: Error): boolean
        +getDelay(attempt: number): number
        +handleRetry(job: Job, error: Error): Promise~void~
    }
    
    PublisherController --> PublisherService
    PublisherService --> PlatformAdapter
    PublisherService --> RateLimiter
    PublisherService --> RetryHandler
    PlatformAdapter <|.. LinkedInAdapter
    PlatformAdapter <|.. XAdapter
```

---

### 2. Sequence Diagrams

#### 2.1 User Registration Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant AC as AuthController
    participant AS as AuthService
    participant UR as UserRepository
    participant ES as EncryptionService
    participant JS as JwtService
    participant DB as Database
    
    C->>AC: POST /auth/register
    AC->>AC: Validate DTO
    AC->>AS: register(dto)
    AS->>UR: findByEmail(email)
    UR->>DB: SELECT * FROM users WHERE email = ?
    DB-->>UR: null
    UR-->>AS: null
    AS->>ES: hashPassword(password)
    ES-->>AS: hashedPassword
    AS->>UR: save(user)
    UR->>DB: INSERT INTO users...
    DB-->>UR: user
    UR-->>AS: user
    AS->>JS: sign({ sub: user.id, email: user.email })
    JS-->>AS: token
    AS-->>AC: { user, token }
    AC-->>C: 201 Created { user, token }
```

#### 2.2 AI Content Generation Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant AIC as AIController
    participant AIS as AIService
    participant LR as LLMRouter
    participant OP as OpenAIProvider
    participant QA as QualityAnalyzer
    participant SA as SentimentAnalyzer
    
    C->>AIC: POST /ai/generate
    AIC->>AIS: generateContent(prompt, options)
    AIS->>LR: selectProvider(requirements)
    LR->>LR: evaluateCost()
    LR->>LR: evaluateQuality()
    LR-->>AIS: OpenAIProvider
    AIS->>OP: generate(prompt, options)
    OP->>OP: buildRequest()
    OP->>OP: call OpenAI API
    OP-->>AIS: generatedContent
    AIS->>QA: analyze(generatedContent)
    QA->>QA: checkReadability()
    QA->>QA: checkGrammar()
    QA->>QA: checkClarity()
    QA-->>AIS: qualityScore
    AIS->>SA: analyze(generatedContent)
    SA->>SA: detectEmotions()
    SA->>SA: analyzeTone()
    SA-->>AIS: sentimentResult
    AIS-->>AIC: { content, quality, sentiment }
    AIC-->>C: 200 OK { content, metadata }
```

#### 2.3 Scheduled Post Publishing Flow

```mermaid
sequenceDiagram
    participant S as Scheduler
    participant Q as Queue
    participant W as Worker
    participant PS as PublisherService
    participant PA as PlatformAdapter
    participant API as Platform API
    participant DB as Database
    
    S->>S: Cron job triggers
    S->>DB: Get pending scheduled posts
    DB-->>S: scheduledPosts[]
    loop For each post
        S->>Q: addJob(publishPost, post)
    end
    
    Q->>W: Job available
    W->>PS: publish(post, accounts)
    PS->>PS: checkRateLimit(platform)
    PS->>PA: publish(content, credentials)
    PA->>PA: formatContent()
    PA->>API: POST /publish
    API-->>PA: { id, url }
    PA-->>PS: { success: true, platformId }
    PS->>DB: UPDATE published_posts
    DB-->>PS: OK
    PS->>DB: UPDATE scheduled_posts status='completed'
    PS-->>W: { success: true }
    W->>Q: completeJob()
```

#### 2.4 OAuth Connection Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant OC as OAuthController
    participant OS as OAuthService
    participant P as Platform
    participant AS as AccountService
    participant ES as EncryptionService
    participant DB as Database
    
    U->>F: Click "Connect LinkedIn"
    F->>OC: GET /oauth/linkedin/authorize
    OC->>OS: generateAuthUrl(userId)
    OS->>OS: generateState(userId)
    OS->>OS: buildAuthUrl()
    OS-->>OC: authUrl
    OC-->>F: { url: authUrl }
    F->>P: Redirect to authUrl
    U->>P: Authorize app
    P->>OC: GET /oauth/linkedin/callback?code=xxx&state=yyy
    OC->>OS: handleCallback(code, state)
    OS->>OS: validateState(state)
    OS->>P: POST /token (exchange code)
    P-->>OS: { access_token, refresh_token }
    OS->>ES: encrypt(access_token)
    ES-->>OS: encryptedToken
    OS->>P: GET /userinfo
    P-->>OS: { id, name, email }
    OS->>AS: saveAccount(accountData)
    AS->>DB: INSERT INTO connected_accounts
    DB-->>AS: account
    AS-->>OS: account
    OS-->>OC: { success: true, account }
    OC-->>F: Redirect to /dashboard/accounts
    F-->>U: Show success message
```

---

### 3. State Machines

#### 3.1 Post Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> Draft: Create Post
    Draft --> Draft: Edit Content
    Draft --> Scheduled: Schedule
    Draft --> Published: Publish Now
    Draft --> Deleted: Delete
    
    Scheduled --> Draft: Unschedule
    Scheduled --> Publishing: Time Reached
    Scheduled --> Deleted: Cancel
    
    Publishing --> Published: Success
    Publishing --> Failed: Error
    Publishing --> Retrying: Retry
    
    Retrying --> Published: Success
    Retrying --> Failed: Max Retries
    
    Failed --> Retrying: Manual Retry
    Failed --> Draft: Edit & Retry
    Failed --> Deleted: Give Up
    
    Published --> [*]
    Deleted --> [*]
```

#### 3.2 OAuth Token State Machine

```mermaid
stateDiagram-v2
    [*] --> NotConnected: Initial
    NotConnected --> Connecting: User Initiates
    
    Connecting --> Active: Auth Success
    Connecting --> Error: Auth Failed
    
    Active --> Active: Token Valid
    Active --> Refreshing: Token Expiring
    Active --> Expired: Token Expired
    Active --> Disconnected: User Disconnects
    
    Refreshing --> Active: Refresh Success
    Refreshing --> Error: Refresh Failed
    
    Expired --> Refreshing: Auto Refresh
    Expired --> Error: Refresh Failed
    
    Error --> NotConnected: Clear Error
    Error --> Connecting: Retry
    
    Disconnected --> [*]
    Error --> [*]: Give Up
```

---

### 4. Algorithm Details

#### 4.1 LLM Provider Selection Algorithm

```typescript
class LLMRouter {
    selectProvider(requirements: Requirements): LLMProvider {
        const providers = this.getAvailableProviders();
        const scores = new Map<string, number>();
        
        for (const provider of providers) {
            let score = 0;
            
            // Cost evaluation (40% weight)
            const cost = this.evaluateCost(provider, requirements.estimatedTokens);
            score += (1 - cost / MAX_COST) * 0.4;
            
            // Quality evaluation (35% weight)
            const quality = this.evaluateQuality(provider, requirements.taskType);
            score += quality * 0.35;
            
            // Latency evaluation (25% weight)
            const latency = this.evaluateLatency(provider);
            score += (1 - latency / MAX_LATENCY) * 0.25;
            
            scores.set(provider.name, score);
        }
        
        // Select provider with highest score
        const bestProvider = Array.from(scores.entries())
            .sort((a, b) => b[1] - a[1])[0][0];
        
        return this.providers.get(bestProvider);
    }
    
    private evaluateCost(provider: string, tokens: number): number {
        const rates = {
            'openai': 0.002,      // $ per 1K tokens
            'anthropic': 0.0015,
            'google': 0.001
        };
        return rates[provider] * (tokens / 1000);
    }
    
    private evaluateQuality(provider: string, taskType: string): number {
        const qualityMatrix = {
            'creative': { openai: 0.95, anthropic: 0.90, google: 0.85 },
            'analytical': { openai: 0.90, anthropic: 0.95, google: 0.88 },
            'conversational': { openai: 0.92, anthropic: 0.93, google: 0.90 }
        };
        return qualityMatrix[taskType][provider];
    }
    
    private evaluateLatency(provider: string): number {
        // Get average response time from metrics
        return this.metrics.getAverageLatency(provider);
    }
}
```

#### 4.2 Rate Limiting Algorithm (Token Bucket)

```typescript
class RateLimiter {
    async checkLimit(platform: string, userId: string): Promise<boolean> {
        const key = `ratelimit:${platform}:${userId}`;
        const limit = this.getPlatformLimit(platform);
        
        const current = await this.cache.get(key);
        
        if (!current) {
            // Initialize bucket
            await this.cache.set(key, {
                tokens: limit.maxTokens - 1,
                lastRefill: Date.now()
            }, limit.window);
            return true;
        }
        
        // Calculate token refill
        const now = Date.now();
        const timePassed = now - current.lastRefill;
        const refillAmount = Math.floor(
            (timePassed / 1000) * limit.refillRate
        );
        
        const availableTokens = Math.min(
            current.tokens + refillAmount,
            limit.maxTokens
        );
        
        if (availableTokens < 1) {
            return false; // Rate limit exceeded
        }
        
        // Consume token
        await this.cache.set(key, {
            tokens: availableTokens - 1,
            lastRefill: now
        }, limit.window);
        
        return true;
    }
    
    private getPlatformLimit(platform: string): RateLimit {
        const limits = {
            'linkedin': { maxTokens: 100, refillRate: 1.67, window: 3600 },
            'x': { maxTokens: 300, refillRate: 5, window: 3600 },
            'instagram': { maxTokens: 200, refillRate: 3.33, window: 3600 }
        };
        return limits[platform];
    }
}
```

#### 4.3 Quality Score Calculation Algorithm

```typescript
class QualityAnalyzer {
    async analyze(content: string): Promise<QualityScore> {
        const scores = {
            readability: await this.checkReadability(content),
            grammar: await this.checkGrammar(content),
            clarity: await this.checkClarity(content),
            engagement: await this.checkEngagement(content),
            professionalism: await this.checkProfessionalism(content)
        };
        
        const weights = {
            readability: 0.25,
            grammar: 0.20,
            clarity: 0.20,
            engagement: 0.20,
            professionalism: 0.15
        };
        
        const overallScore = Object.entries(scores).reduce(
            (sum, [key, value]) => sum + value * weights[key],
            0
        );
        
        return {
            overall: Math.round(overallScore),
            breakdown: scores,
            suggestions: this.generateSuggestions(scores)
        };
    }
    
    private async checkReadability(content: string): Promise<number> {
        // Flesch Reading Ease Score
        const sentences = content.split(/[.!?]+/).length;
        const words = content.split(/\s+/).length;
        const syllables = this.countSyllables(content);
        
        const score = 206.835 
            - 1.015 * (words / sentences)
            - 84.6 * (syllables / words);
        
        // Normalize to 0-100
        return Math.max(0, Math.min(100, score));
    }
    
    private async checkGrammar(content: string): Promise<number> {
        // Integration with grammar checking API
        const errors = await this.grammarApi.check(content);
        const errorRate = errors.length / content.split(/\s+/).length;
        
        // Convert error rate to score (fewer errors = higher score)
        return Math.max(0, 100 - (errorRate * 1000));
    }
    
    private async checkEngagement(content: string): Promise<number> {
        let score = 100;
        
        // Check for questions
        if (!/\?/.test(content)) score -= 10;
        
        // Check for call-to-action
        const ctaWords = ['join', 'share', 'comment', 'click', 'learn'];
        if (!ctaWords.some(word => content.toLowerCase().includes(word))) {
            score -= 15;
        }
        
        // Check for emotional words
        const emotionalWords = ['excited', 'amazing', 'proud', 'thrilled'];
        if (!emotionalWords.some(word => content.toLowerCase().includes(word))) {
            score -= 10;
        }
        
        // Check length (optimal 100-250 words)
        const words = content.split(/\s+/).length;
        if (words < 100 || words > 250) score -= 15;
        
        return Math.max(0, score);
    }
}
```

#### 4.4 Exponential Backoff Retry Algorithm

```typescript
class RetryHandler {
    private maxRetries = 3;
    private baseDelay = 1000; // 1 second
    private maxDelay = 32000; // 32 seconds
    
    getDelay(attempt: number): number {
        // Exponential backoff: delay = baseDelay * 2^attempt
        const delay = this.baseDelay * Math.pow(2, attempt);
        
        // Add jitter to prevent thundering herd
        const jitter = Math.random() * delay * 0.1;
        
        // Cap at maxDelay
        return Math.min(delay + jitter, this.maxDelay);
    }
    
    shouldRetry(attempt: number, error: Error): boolean {
        if (attempt >= this.maxRetries) {
            return false;
        }
        
        // Don't retry on client errors (4xx)
        if (error instanceof HttpException) {
            const status = error.getStatus();
            if (status >= 400 && status < 500 && status !== 429) {
                return false;
            }
        }
        
        // Retry on network errors and 5xx errors
        const retryableErrors = [
            'ECONNRESET',
            'ETIMEDOUT',
            'ENOTFOUND',
            'ECONNREFUSED'
        ];
        
        return retryableErrors.some(code => 
            error.message.includes(code)
        ) || error instanceof ServerException;
    }
    
    async handleRetry(job: Job, error: Error): Promise<void> {
        const attempt = job.attemptsMade;
        
        if (!this.shouldRetry(attempt, error)) {
            throw error; // Don't retry
        }
        
        const delay = this.getDelay(attempt);
        
        await this.queue.add(job.name, job.data, {
            delay,
            attempts: this.maxRetries - attempt,
            backoff: {
                type: 'exponential',
                delay: this.baseDelay
            }
        });
    }
}
```

---

### 5. Data Access Layer Design

#### 5.1 Repository Pattern Implementation

```typescript
abstract class BaseRepository<T> {
    constructor(
        protected readonly repository: Repository<T>
    ) {}
    
    async findAll(options?: FindManyOptions<T>): Promise<T[]> {
        return this.repository.find(options);
    }
    
    async findOne(id: string): Promise<T | null> {
        return this.repository.findOne({ where: { id } as any });
    }
    
    async save(entity: T): Promise<T> {
        return this.repository.save(entity);
    }
    
    async update(id: string, data: Partial<T>): Promise<T> {
        await this.repository.update(id, data as any);
        return this.findOne(id);
    }
    
    async delete(id: string): Promise<void> {
        await this.repository.delete(id);
    }
}

class PostRepository extends BaseRepository<Post> {
    async findByUserId(
        userId: string,
        filters: PostFilters
    ): Promise<Post[]> {
        const query = this.repository
            .createQueryBuilder('post')
            .where('post.userId = :userId', { userId });
        
        if (filters.status) {
            query.andWhere('post.status = :status', { 
                status: filters.status 
            });
        }
        
        if (filters.platform) {
            query.andWhere(':platform = ANY(post.platforms)', { 
                platform: filters.platform 
            });
        }
        
        return query
            .orderBy('post.createdAt', 'DESC')
            .skip(filters.page * filters.limit)
            .take(filters.limit)
            .getMany();
    }
    
    async getPublishedCount(userId: string): Promise<number> {
        return this.repository.count({
            where: { 
                userId, 
                status: PostStatus.PUBLISHED 
            }
        });
    }
}
```

---

### 6. Caching Strategy Implementation

```typescript
class CacheService {
    constructor(
        private readonly redis: Redis
    ) {}
    
    async get<T>(key: string): Promise<T | null> {
        const data = await this.redis.get(key);
        return data ? JSON.parse(data) : null;
    }
    
    async set(
        key: string, 
        value: any, 
        ttl: number
    ): Promise<void> {
        await this.redis.setex(
            key, 
            ttl, 
            JSON.stringify(value)
        );
    }
    
    async invalidate(pattern: string): Promise<void> {
        const keys = await this.redis.keys(pattern);
        if (keys.length > 0) {
            await this.redis.del(...keys);
        }
    }
    
    // Cache-aside pattern
    async getOrSet<T>(
        key: string,
        factory: () => Promise<T>,
        ttl: number
    ): Promise<T> {
        const cached = await this.get<T>(key);
        if (cached) return cached;
        
        const fresh = await factory();
        await this.set(key, fresh, ttl);
        return fresh;
    }
}

// Usage in service
class AnalyticsService {
    async getDashboardStats(userId: string): Promise<Stats> {
        const key = `dashboard:${userId}:stats`;
        
        return this.cache.getOrSet(
            key,
            () => this.calculateDashboardStats(userId),
            300 // 5 minutes TTL
        );
    }
    
    private async calculateDashboardStats(
        userId: string
    ): Promise<Stats> {
        // Expensive database queries
        const totalPosts = await this.postRepo.count({ userId });
        const publishedPosts = await this.postRepo.count({ 
            userId, 
            status: 'published' 
        });
        // ... more calculations
        
        return { totalPosts, publishedPosts, /* ... */ };
    }
}
```

---

### 7. Error Handling Implementation

```typescript
// Custom exceptions
class BusinessException extends Error {
    constructor(
        message: string,
        public readonly code: string
    ) {
        super(message);
        this.name = 'BusinessException';
    }
}

class ResourceNotFoundException extends BusinessException {
    constructor(resource: string, id: string) {
        super(
            `${resource} with id ${id} not found`,
            'RESOURCE_NOT_FOUND'
        );
    }
}

// Global exception filter
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
    constructor(
        private readonly logger: LoggerService
    ) {}
    
    catch(exception: Error, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const request = ctx.getRequest();
        
        let status = 500;
        let message = 'Internal server error';
        let code = 'INTERNAL_ERROR';
        
        if (exception instanceof HttpException) {
            status = exception.getStatus();
            message = exception.message;
        } else if (exception instanceof BusinessException) {
            status = 400;
            message = exception.message;
            code = exception.code;
        }
        
        this.logger.error(
            `${request.method} ${request.url}`,
            exception.stack
        );
        
        response.status(status).json({
            statusCode: status,
            message,
            code,
            timestamp: new Date().toISOString(),
            path: request.url
        });
    }
}
```

---

This Low-Level Design document provides detailed implementation specifics for the Daily AI Social Media Platform. It includes class diagrams, sequence diagrams, state machines, algorithms, and code examples for critical components.
