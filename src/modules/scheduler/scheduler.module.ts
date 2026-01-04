import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { ScheduledPost } from './scheduled-post.entity';
import { DailySchedulerService } from './daily-scheduler.service';
import { SchedulerController } from './scheduler.controller';
import { AiModule } from '../ai/ai.module';
import { UsersModule } from '../users/users.module';
import { PublisherModule } from '../publisher/publisher.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ScheduledPost]),
    ScheduleModule.forRoot(),
    AiModule,
    UsersModule,
    PublisherModule,
  ],
  providers: [DailySchedulerService],
  controllers: [SchedulerController],
  exports: [DailySchedulerService],
})
export class SchedulerModule {}
