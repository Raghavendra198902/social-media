# Database Schema Documentation

## Overview
The platform uses PostgreSQL 15+ as the primary relational database with TypeORM as the ORM layer.

## Database Configuration
- **Host**: localhost (development) / internal network (production)
- **Port**: 5432
- **Database**: social_media_db
- **Schema**: public
- **Connection Pooling**: Enabled (max 10 connections)

## Entity Relationship Diagram

```
┌─────────────┐         ┌──────────────┐         ┌─────────────────┐
│    User     │────────>│ConnectedAccount│────────>│ PublishedPost  │
└──────┬──────┘         └──────────────┘         └─────────────────┘
       │                       │
       │                       │
       ▼                       ▼
┌──────────────┐         ┌─────────────┐
│UserPreference│         │ScheduledPost│
└──────────────┘         └─────────────┘
       │                       │
       │                       ▼
       │                 ┌─────────────┐
       └────────────────>│   Post      │
                         └──────┬──────┘
                                │
                     ┌──────────┼──────────┐
                     ▼          ▼          ▼
              ┌──────────┐ ┌────────┐ ┌────────┐
              │ABTestExpt│ │AuditLog│ │Template│
              └──────────┘ └────────┘ └────────┘
```

## Core Entities

### 1. User
Primary user entity for authentication and profile management.

```typescript
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;  // bcrypt hashed

  @Column({ nullable: true })
  firstName: string;

  @Column({ nullable: true })
  lastName: string;

  @Column({ nullable: true })
  profilePicture: string;

  @Column({ default: 'user' })
  role: string;  // 'user' | 'admin' | 'premium'

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => ConnectedAccount, account => account.user)
  connectedAccounts: ConnectedAccount[];

  @OneToOne(() => UserPreference, preference => preference.user)
  preferences: UserPreference;

  @OneToMany(() => Post, post => post.user)
  posts: Post[];

  @OneToMany(() => AuditLog, log => log.user)
  auditLogs: AuditLog[];
}
```

**Indexes:**
- `idx_users_email`: Unique index on email
- `idx_users_created_at`: Index on createdAt for sorting

---

### 2. UserPreference
User-specific settings and preferences.

```typescript
@Entity('user_preferences')
export class UserPreference {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User)
  @JoinColumn()
  user: User;

  @Column({ type: 'jsonb', default: {} })
  aiPreferences: object;  // AI model preferences, tone, style

  @Column({ type: 'jsonb', default: {} })
  notificationSettings: object;  // Email, push, webhook settings

  @Column({ default: 'UTC' })
  timezone: string;

  @Column({ type: 'jsonb', default: {} })
  publishingPreferences: object;  // Default platforms, times

  @Column({ default: 'en' })
  language: string;

  @Column({ default: 'dark' })
  theme: string;  // 'dark' | 'light'

  @UpdateDateColumn()
  updatedAt: Date;
}
```

---

### 3. ConnectedAccount
Social media platform account connections.

```typescript
@Entity('connected_accounts')
export class ConnectedAccount {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, user => user.connectedAccounts)
  user: User;

  @Column()
  platform: string;  // 'linkedin' | 'x' | 'instagram' | 'facebook'

  @Column({ unique: true })
  platformUserId: string;

  @Column()
  username: string;

  @Column({ nullable: true })
  displayName: string;

  @Column({ nullable: true })
  profileUrl: string;

  @Column({ nullable: true })
  avatar: string;

  @Column({ type: 'text' })
  accessToken: string;  // Encrypted

  @Column({ type: 'text', nullable: true })
  refreshToken: string;  // Encrypted

  @Column({ nullable: true })
  tokenExpiresAt: Date;

  @Column({ default: 'active' })
  status: string;  // 'active' | 'error' | 'expired' | 'disconnected'

  @Column({ type: 'jsonb', nullable: true })
  platformMetadata: object;  // Platform-specific data

  @Column({ nullable: true })
  lastSyncAt: Date;

  @CreateDateColumn()
  connectedAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => PublishedPost, post => post.account)
  publishedPosts: PublishedPost[];
}
```

**Indexes:**
- `idx_accounts_user_platform`: Composite index on (userId, platform)
- `idx_accounts_platform_user_id`: Unique index on (platform, platformUserId)
- `idx_accounts_status`: Index on status for filtering

---

### 4. Post
Base content entity (can be draft, scheduled, or published).

```typescript
@Entity('posts')
export class Post {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, user => user.posts)
  user: User;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'text', nullable: true })
  originalPrompt: string;

  @Column({ type: 'simple-array', nullable: true })
  platforms: string[];  // ['linkedin', 'x', 'instagram']

  @Column({ type: 'simple-array', nullable: true })
  mediaUrls: string[];

  @Column({ type: 'simple-array', nullable: true })
  hashtags: string[];

  @Column({ default: 'draft' })
  status: string;  // 'draft' | 'scheduled' | 'published' | 'failed'

  @Column({ type: 'jsonb', nullable: true })
  aiMetadata: object;  // AI generation details, quality score, sentiment

  @Column({ nullable: true })
  templateId: string;

  @Column({ type: 'jsonb', nullable: true })
  platformVariations: object;  // Platform-specific content variations

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ nullable: true })
  publishedAt: Date;
}
```

**Indexes:**
- `idx_posts_user_status`: Composite index on (userId, status)
- `idx_posts_created_at`: Index on createdAt for sorting
- `idx_posts_status`: Index on status

---

### 5. ScheduledPost
Posts scheduled for future publishing.

```typescript
@Entity('scheduled_posts')
export class ScheduledPost {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'uuid' })
  postId: string;

  @Column({ type: 'simple-array' })
  platforms: string[];

  @Column({ type: 'timestamp' })
  scheduledFor: Date;

  @Column({ default: 'pending' })
  status: string;  // 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'

  @Column({ type: 'jsonb', nullable: true })
  publishingOptions: object;

  @Column({ default: 0 })
  retryCount: number;

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ nullable: true })
  processedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

**Indexes:**
- `idx_scheduled_posts_scheduled_for`: Index on scheduledFor
- `idx_scheduled_posts_status`: Index on status
- `idx_scheduled_posts_user_status`: Composite index on (userId, status)

---

### 6. PublishedPost
Successfully published posts with engagement metrics.

```typescript
@Entity('published_posts')
export class PublishedPost {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'uuid' })
  postId: string;

  @ManyToOne(() => ConnectedAccount, account => account.publishedPosts)
  account: ConnectedAccount;

  @Column()
  platform: string;

  @Column({ nullable: true })
  platformPostId: string;  // Platform's post ID

  @Column({ nullable: true })
  platformUrl: string;  // Direct link to post

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'simple-array', nullable: true })
  mediaUrls: string[];

  @Column({ type: 'int', default: 0 })
  likes: number;

  @Column({ type: 'int', default: 0 })
  comments: number;

  @Column({ type: 'int', default: 0 })
  shares: number;

  @Column({ type: 'int', default: 0 })
  views: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  engagementRate: number;

  @Column({ type: 'jsonb', nullable: true })
  platformMetrics: object;  // Platform-specific metrics

  @Column({ nullable: true })
  lastSyncedAt: Date;

  @Column({ type: 'timestamp' })
  publishedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

**Indexes:**
- `idx_published_posts_user_platform`: Composite index on (userId, platform)
- `idx_published_posts_published_at`: Index on publishedAt
- `idx_published_posts_engagement`: Index on engagementRate

---

### 7. ContentTemplate
Reusable content templates.

```typescript
@Entity('content_templates')
export class ContentTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column()
  name: string;

  @Column({ type: 'text' })
  template: string;

  @Column({ nullable: true })
  description: string;

  @Column({ type: 'simple-array', nullable: true })
  platforms: string[];

  @Column({ type: 'simple-array', nullable: true })
  variables: string[];  // Template variable names

  @Column({ type: 'jsonb', nullable: true })
  defaultValues: object;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'int', default: 0 })
  usageCount: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

---

### 8. ABExperiment
A/B testing experiments for content optimization.

```typescript
@Entity('ab_experiments')
export class ABExperiment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ type: 'jsonb' })
  variantA: object;  // Content variation A

  @Column({ type: 'jsonb' })
  variantB: object;  // Content variation B

  @Column({ default: 'running' })
  status: string;  // 'draft' | 'running' | 'completed' | 'paused'

  @Column({ type: 'int', default: 0 })
  variantAImpressions: number;

  @Column({ type: 'int', default: 0 })
  variantBImpressions: number;

  @Column({ type: 'int', default: 0 })
  variantAEngagements: number;

  @Column({ type: 'int', default: 0 })
  variantBEngagements: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  confidenceLevel: number;

  @Column({ nullable: true })
  winner: string;  // 'A' | 'B' | null

  @Column({ nullable: true })
  startedAt: Date;

  @Column({ nullable: true })
  completedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

---

### 9. AuditLog
Security and activity audit logging.

```typescript
@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, user => user.auditLogs)
  user: User;

  @Column()
  action: string;  // 'login', 'create_post', 'connect_account', etc.

  @Column()
  entityType: string;  // 'user', 'post', 'account', etc.

  @Column({ nullable: true })
  entityId: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: object;

  @Column({ nullable: true })
  ipAddress: string;

  @Column({ nullable: true })
  userAgent: string;

  @CreateDateColumn()
  createdAt: Date;
}
```

**Indexes:**
- `idx_audit_logs_user_created`: Composite index on (userId, createdAt)
- `idx_audit_logs_action`: Index on action

---

### 10. TopicHistory
AI-generated topic history for trend tracking.

```typescript
@Entity('topic_history')
export class TopicHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column()
  topic: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'simple-array', nullable: true })
  keywords: string[];

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  relevanceScore: number;

  @Column({ type: 'jsonb', nullable: true })
  trendData: object;

  @Column({ default: false })
  used: boolean;

  @CreateDateColumn()
  generatedAt: Date;
}
```

---

### 11. OAuthConfig
OAuth configuration per user per platform.

```typescript
@Entity('oauth_configs')
export class OAuthConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column()
  platform: string;

  @Column({ type: 'text' })
  clientId: string;

  @Column({ type: 'text' })
  clientSecret: string;  // Encrypted

  @Column({ type: 'text', nullable: true })
  redirectUri: string;

  @Column({ type: 'jsonb', nullable: true })
  scopes: object;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
```

---

## Database Migrations

Location: `src/migrations/`

### Migration 1: Performance Indexes
File: `1704268800000-AddPerformanceIndexes.ts`

Adds indexes for improved query performance:
- User email unique index
- Post status composite indexes
- Published post engagement indexes
- Scheduled post datetime indexes

### Migration 2: Audit Log Table
File: `1704268900000-CreateAuditLogTable.ts`

Creates audit logging infrastructure for security and compliance.

---

## Query Optimization

### Common Queries

1. **Get User Dashboard Stats**
```sql
SELECT 
  COUNT(*) as total_posts,
  COUNT(CASE WHEN status = 'published' THEN 1 END) as published_posts,
  COUNT(CASE WHEN status = 'scheduled' THEN 1 END) as scheduled_posts
FROM posts 
WHERE user_id = ?;
```

2. **Get Top Performing Posts**
```sql
SELECT * FROM published_posts 
WHERE user_id = ? 
ORDER BY engagement_rate DESC 
LIMIT 10;
```

3. **Get Scheduled Posts for Next 24 Hours**
```sql
SELECT * FROM scheduled_posts 
WHERE status = 'pending' 
  AND scheduled_for BETWEEN NOW() AND NOW() + INTERVAL '24 hours'
ORDER BY scheduled_for ASC;
```

---

## Backup Strategy

### Daily Backups
- Full database dump at 2 AM UTC
- Retention: 30 days
- Storage: Encrypted cloud storage

### Transaction Logs
- Point-in-time recovery enabled
- 7-day retention

---

## Data Retention Policy

- **Audit Logs**: 90 days
- **Topic History**: 30 days (if not used)
- **Failed Scheduled Posts**: 7 days
- **Published Posts**: Indefinite
- **User Data**: Until account deletion

---

## Security Considerations

1. **Encrypted Fields**
   - OAuth tokens (access_token, refresh_token)
   - OAuth client secrets
   - User passwords (bcrypt)

2. **Row-Level Security**
   - All queries filtered by userId
   - Admin bypass with explicit permission

3. **Audit Trail**
   - All data modifications logged
   - IP address and user agent tracked

4. **Data Privacy**
   - GDPR compliance ready
   - User data export functionality
   - Right to deletion implemented
