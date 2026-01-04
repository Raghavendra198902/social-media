import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { ABTestingController } from './ab-testing.controller';
import { ABTestingService } from './ab-testing.service';
import { ABTest, ABTestResult } from './ab-test.entity';
import { PerformanceAnalyticsService } from './services/performance-analytics.service';
import { Content } from '../content/content.entity';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ABTest, ABTestResult, Content]),
    AiModule,
  ],
  controllers: [AnalyticsController, ABTestingController],
  providers: [AnalyticsService, ABTestingService, PerformanceAnalyticsService],
  exports: [AnalyticsService, ABTestingService, PerformanceAnalyticsService],
})
export class AnalyticsModule {}
