import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { PublisherService, PublishRequest } from './publisher.service';

@Controller('publisher')
export class PublisherController {
  constructor(private readonly publisherService: PublisherService) {}

  @Get('stats')
  async getStatistics() {
    return this.publisherService.getStatistics();
  }

  @Get('published')
  async getPublishedPosts(@Query('userId') userId?: string, @Query('limit') limit = '20') {
    return this.publisherService.getPublishedPosts(userId, parseInt(limit));
  }

  @Post('publish')
  async publishPost(@Body() request: PublishRequest) {
    // Queue for background processing
    await this.publisherService.queuePost(request);
    
    return {
      message: 'Post queued for publishing',
      platform: request.platform,
      contentId: request.contentId,
    };
  }

  @Post('publish-immediate')
  async publishImmediate(@Body() request: PublishRequest) {
    // Publish immediately (not recommended for production)
    const result = await this.publisherService.publishToPlatform(request);
    
    return {
      message: result.success ? 'Published successfully' : 'Publishing failed',
      result,
    };
  }

  @Post('retry/:postId')
  async retryPublication(@Param('postId') postId: string) {
    const result = await this.publisherService.retryPublication(postId);
    
    return {
      message: result.success ? 'Retry successful' : 'Retry failed',
      result,
    };
  }

  @Get('rate-limit/:platform/:userId')
  async checkRateLimit(
    @Param('platform') platform: string,
    @Param('userId') userId: string,
  ) {
    const allowed = await this.publisherService.checkRateLimit(platform, userId);
    
    return {
      platform,
      userId,
      allowed,
      message: allowed ? 'Within rate limits' : 'Rate limit exceeded',
    };
  }
}
