import { Controller, Get, Post, Delete, Param, Body } from '@nestjs/common';
import { DailySchedulerService } from './daily-scheduler.service';

@Controller('scheduler')
export class SchedulerController {
  constructor(private readonly schedulerService: DailySchedulerService) {}

  @Get('stats')
  async getStatistics() {
    return this.schedulerService.getStatistics();
  }

  @Get('pending')
  async getPendingPosts() {
    return this.schedulerService.getPendingPosts();
  }

  @Post('generate/:userId')
  async generateForUser(@Param('userId') userId: string) {
    const posts = await this.schedulerService.generateAndScheduleForUser(userId);
    return {
      message: `Generated ${posts.length} posts`,
      posts: posts.map(p => ({
        id: p.id,
        platform: p.platform,
        scheduledTime: p.scheduledTime,
        status: p.status,
      })),
    };
  }

  @Delete('cancel/:postId')
  async cancelPost(@Param('postId') postId: string) {
    await this.schedulerService.cancelScheduledPost(postId);
    return { message: 'Post cancelled successfully' };
  }

  @Post('trigger-daily')
  async triggerDailyGeneration() {
    // Manual trigger for testing
    await this.schedulerService.handleDailyContentGeneration();
    return { message: 'Daily generation triggered' };
  }

  @Post('process-pending')
  async processPending() {
    // Manual trigger for testing
    await this.schedulerService.processPendingPosts();
    return { message: 'Pending posts processed' };
  }
}
