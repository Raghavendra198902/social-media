import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { typeOrmConfig } from './config/typeorm.config';
import { redisConfig } from './config/redis.config';
import { ThrottlerGuard } from './common/guards/throttler.guard';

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

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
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
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
