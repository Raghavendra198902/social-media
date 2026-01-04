import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';

@ApiTags('Queue Management')
@ApiBearerAuth('JWT-auth')
@Controller('queue')
@UseGuards(JwtAuthGuard)
export class QueueDashboardController {
  constructor(
    @InjectQueue('content-generation') private contentQueue: Queue,
    @InjectQueue('media-generation') private mediaQueue: Queue,
    @InjectQueue('publishing') private publishingQueue: Queue,
    @InjectQueue('analytics') private analyticsQueue: Queue,
  ) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get queue statistics' })
  async getQueueStats() {
    const [
      contentWaiting,
      contentActive,
      contentCompleted,
      contentFailed,
      mediaWaiting,
      mediaActive,
      mediaCompleted,
      mediaFailed,
      publishingWaiting,
      publishingActive,
      publishingCompleted,
      publishingFailed,
      analyticsWaiting,
      analyticsActive,
      analyticsCompleted,
      analyticsFailed,
    ] = await Promise.all([
      this.contentQueue.getWaitingCount(),
      this.contentQueue.getActiveCount(),
      this.contentQueue.getCompletedCount(),
      this.contentQueue.getFailedCount(),
      this.mediaQueue.getWaitingCount(),
      this.mediaQueue.getActiveCount(),
      this.mediaQueue.getCompletedCount(),
      this.mediaQueue.getFailedCount(),
      this.publishingQueue.getWaitingCount(),
      this.publishingQueue.getActiveCount(),
      this.publishingQueue.getCompletedCount(),
      this.publishingQueue.getFailedCount(),
      this.analyticsQueue.getWaitingCount(),
      this.analyticsQueue.getActiveCount(),
      this.analyticsQueue.getCompletedCount(),
      this.analyticsQueue.getFailedCount(),
    ]);

    return {
      contentGeneration: {
        waiting: contentWaiting,
        active: contentActive,
        completed: contentCompleted,
        failed: contentFailed,
      },
      mediaGeneration: {
        waiting: mediaWaiting,
        active: mediaActive,
        completed: mediaCompleted,
        failed: mediaFailed,
      },
      publishing: {
        waiting: publishingWaiting,
        active: publishingActive,
        completed: publishingCompleted,
        failed: publishingFailed,
      },
      analytics: {
        waiting: analyticsWaiting,
        active: analyticsActive,
        completed: analyticsCompleted,
        failed: analyticsFailed,
      },
      total: {
        waiting: contentWaiting + mediaWaiting + publishingWaiting + analyticsWaiting,
        active: contentActive + mediaActive + publishingActive + analyticsActive,
        completed: contentCompleted + mediaCompleted + publishingCompleted + analyticsCompleted,
        failed: contentFailed + mediaFailed + publishingFailed + analyticsFailed,
      },
    };
  }

  @Get('health')
  @ApiOperation({ summary: 'Check queue health' })
  async checkQueueHealth() {
    const queues = [
      { name: 'content-generation', queue: this.contentQueue },
      { name: 'media-generation', queue: this.mediaQueue },
      { name: 'publishing', queue: this.publishingQueue },
      { name: 'analytics', queue: this.analyticsQueue },
    ];

    const health = await Promise.all(
      queues.map(async ({ name, queue }) => {
        const [waiting, active, failed] = await Promise.all([
          queue.getWaitingCount(),
          queue.getActiveCount(),
          queue.getFailedCount(),
        ]);

        const isHealthy = failed < 10 && waiting < 100;

        return {
          name,
          status: isHealthy ? 'healthy' : 'degraded',
          waiting,
          active,
          failed,
        };
      }),
    );

    const overallHealthy = health.every((q) => q.status === 'healthy');

    return {
      status: overallHealthy ? 'healthy' : 'degraded',
      queues: health,
      timestamp: new Date().toISOString(),
    };
  }
}
