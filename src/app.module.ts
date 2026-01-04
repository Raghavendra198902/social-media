import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { typeOrmConfig } from './config/typeorm.config';
import { redisConfig } from './config/redis.config';
import { ThrottlerGuard } from './common/guards/throttler.guard';
import { MetricsInterceptor } from './common/interceptors/metrics.interceptor';

// Common services
import { MetricsService } from './common/services/metrics.service';
import { CacheService } from './common/services/cache.service';
import { AuditLogService } from './common/services/audit-log.service';
import { AuditLog } from './common/entities/audit-log.entity';

// Modules
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { AccountsModule } from './modules/accounts/accounts.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AiModule } from './modules/ai/ai.module';
import { MediaModule } from './modules/media/media.module';
import { ContentModule } from './modules/content/content.module';
import { SchedulerModule } from './modules/scheduler/scheduler.module';
import { PublisherModule } from './modules/publisher/publisher.module';
import { LearningModule } from './modules/learning/learning.module';
import { OAuthModule } from './modules/oauth/oauth.module';
import { DatabaseModule } from './modules/database/database.module';
import { HealthModule } from './modules/health/health.module';
import { QueueModule } from './modules/queue/queue.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // Scheduler
    ScheduleModule.forRoot(),

    // Prometheus Metrics
    PrometheusModule.register({
      path: '/metrics',
      defaultMetrics: {
        enabled: true,
      },
    }),

    // Rate Limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 60 seconds
        limit: 100, // 100 requests per minute
      },
    ]),

    // Database
    TypeOrmModule.forRoot(typeOrmConfig),
    TypeOrmModule.forFeature([AuditLog]),

    // Redis & Bull Queue
    BullModule.forRoot(redisConfig),

    // Feature Modules
    AuthModule,
    UsersModule,
    AccountsModule,
    AnalyticsModule,
    AiModule,
    MediaModule,
    ContentModule,
    SchedulerModule,
    PublisherModule,
    LearningModule,
    OAuthModule,
    DatabaseModule,
    HealthModule,
    QueueModule,
  ],
  providers: [
    // Global guards
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    
    // Global interceptors
    {
      provide: APP_INTERCEPTOR,
      useClass: MetricsInterceptor,
    },
    
    // Global services
    MetricsService,
    CacheService,
    AuditLogService,
  ],
  exports: [MetricsService, CacheService, AuditLogService],
})
export class AppModule {}
