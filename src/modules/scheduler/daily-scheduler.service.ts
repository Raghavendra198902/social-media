import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { ScheduledPost } from './scheduled-post.entity';
import { AiOrchestratorService } from '../ai/services/ai-orchestrator.service';
import { UsersService } from '../users/users.service';
import { PublisherService } from '../publisher/publisher.service';

@Injectable()
export class DailySchedulerService {
  private readonly logger = new Logger(DailySchedulerService.name);

  constructor(
    @InjectRepository(ScheduledPost)
    private readonly scheduledPostRepository: Repository<ScheduledPost>,
    private readonly aiOrchestrator: AiOrchestratorService,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
    private readonly publisherService: PublisherService,
  ) {}

  /**
   * Daily job to generate content for all users and platforms
   * Runs every day at the configured time (default: 9:00 AM)
   */
  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async handleDailyContentGeneration() {
    this.logger.log('🚀 Starting daily content generation job...');

    try {
      // Get all active users (in production, you'd paginate this)
      const users = await this.getAllActiveUsers();
      this.logger.log(`Found ${users.length} active users`);

      let successCount = 0;
      let failureCount = 0;

      // Generate content for each user
      for (const user of users) {
        try {
          await this.generateAndScheduleForUser(user.id);
          successCount++;
        } catch (error) {
          this.logger.error(
            `Failed to generate content for user ${user.id}: ${error.message}`,
          );
          failureCount++;
        }
      }

      this.logger.log(
        `✅ Daily generation complete: ${successCount} succeeded, ${failureCount} failed`,
      );
    } catch (error) {
      this.logger.error(`❌ Daily generation job failed: ${error.message}`);
    }
  }

  /**
   * Generate content for all platforms for a specific user
   */
  async generateAndScheduleForUser(userId: string): Promise<ScheduledPost[]> {
    this.logger.log(`Generating content for user ${userId}...`);

    const platforms = ['linkedin', 'x', 'instagram', 'facebook'];
    const scheduledPosts: ScheduledPost[] = [];

    for (const platform of platforms) {
      try {
        // Generate AI content
        const content = await this.aiOrchestrator.generateDailyContent(
          platform,
          userId,
        );

        // Calculate schedule time (e.g., 2 hours from now)
        const scheduledTime = new Date();
        scheduledTime.setHours(scheduledTime.getHours() + 2);

        // Create scheduled post
        const scheduledPost = await this.schedulePost(
          content.topic,
          platform,
          scheduledTime,
          {
            body: content.body,
            hashtags: content.hashtags,
            metadata: content.metadata,
          },
        );

        scheduledPosts.push(scheduledPost);
        this.logger.log(`✓ Scheduled ${platform} post for ${scheduledTime}`);
      } catch (error) {
        this.logger.error(
          `Failed to generate ${platform} content: ${error.message}`,
        );
      }
    }

    return scheduledPosts;
  }

  /**
   * Schedule a post for publishing
   */
  async schedulePost(
    contentId: string,
    platform: string,
    scheduledTime: Date,
    contentData?: any,
  ): Promise<ScheduledPost> {
    const post = this.scheduledPostRepository.create({
      contentId,
      platform,
      scheduledTime,
      status: 'pending',
      retryCount: 0,
    });

    return this.scheduledPostRepository.save(post);
  }

  /**
   * Get all pending posts ready to be published
   */
  async getPendingPosts(): Promise<ScheduledPost[]> {
    const now = new Date();

    return this.scheduledPostRepository.find({
      where: {
        status: 'pending',
        // scheduledTime <= now (TypeORM doesn't support this directly in where)
      },
      order: {
        scheduledTime: 'ASC',
      },
      take: 50, // Process 50 posts at a time
    });
  }

  /**
   * Process pending posts - called by publisher worker
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async processPendingPosts() {
    this.logger.log('📤 Checking for pending posts to publish...');

    try {
      const posts = await this.getPendingPosts();
      const now = new Date();

      // Filter posts that are due
      const duePosts = posts.filter((post) => post.scheduledTime <= now);

      if (duePosts.length === 0) {
        this.logger.log('No posts ready to publish');
        return;
      }

      this.logger.log(`Found ${duePosts.length} posts ready to publish`);

      for (const post of duePosts) {
        try {
          // Mark as processing
          await this.updatePostStatus(post.id, 'processing');

          // Fetch content details
          const content = await this.getContentDetails(post.contentId);
          
          if (!content) {
            throw new Error('Content not found');
          }

          // Publish using PublisherService
          await this.publisherService.queuePost({
            userId: post.userId,
            platform: post.platform as 'linkedin' | 'x' | 'instagram' | 'facebook',
            content: {
              body: content.content,
              hashtags: content.hashtags || [],
              media: content.mediaUrls || [],
            },
            scheduledPostId: post.id,
          });

          // Mark as published
          await this.updatePostStatus(post.id, 'published');
          this.logger.log(
            `✓ Published post ${post.id} to ${post.platform}`,
          );
        } catch (error) {
          this.logger.error(
            `Failed to publish post ${post.id}: ${error.message}`,
          );
          await this.handlePublishingError(post, error.message);
        }
      }
    } catch (error) {
      this.logger.error(`Error processing pending posts: ${error.message}`);
    }
  }

  /**
   * Update post status
   */
  async updatePostStatus(postId: string, status: string): Promise<void> {
    await this.scheduledPostRepository.update(postId, { status });
  }

  /**
   * Handle publishing errors with retry logic
   */
  async handlePublishingError(
    post: ScheduledPost,
    errorMessage: string,
  ): Promise<void> {
    const maxRetries = 3;

    if (post.retryCount < maxRetries) {
      // Increment retry count and schedule for retry
      await this.scheduledPostRepository.update(post.id, {
        retryCount: post.retryCount + 1,
        status: 'pending',
        errorMessage,
      });
      this.logger.log(`Scheduled retry ${post.retryCount + 1} for post ${post.id}`);
    } else {
      // Max retries reached, mark as failed
      await this.scheduledPostRepository.update(post.id, {
        status: 'failed',
        errorMessage,
      });
      this.logger.error(`Post ${post.id} failed after ${maxRetries} retries`);
    }
  }

  /**
   * Get content details for publishing
   */
  private async getContentDetails(contentId: string): Promise<any> {
    // This would query the Content repository
    // For now, return a simplified structure
    const content = await this.scheduledPostRepository
      .createQueryBuilder('scheduled')
      .leftJoinAndSelect('content_master', 'content', 'content.id = scheduled.contentId')
      .where('scheduled.contentId = :contentId', { contentId })
      .select(['content.content', 'content.hashtags', 'content.mediaUrls'])
      .getRawOne();

    return content;
  }

  /**
   * Get all active users
   */
  private async getAllActiveUsers() {
    // This is a simplified version - in production, use pagination
    const query = this.usersService['userRepository']
      .createQueryBuilder('user')
      .where('user.isActive = :isActive', { isActive: true })
      .take(100); // Limit for now

    return query.getMany();
  }

  /**
   * Get scheduled posts for a specific user
   */
  async getUserScheduledPosts(userId: string): Promise<ScheduledPost[]> {
    // This would need a userId field in ScheduledPost or join through content
    return this.scheduledPostRepository.find({
      where: { status: 'pending' },
      order: { scheduledTime: 'ASC' },
    });
  }

  /**
   * Cancel a scheduled post
   */
  async cancelScheduledPost(postId: string): Promise<void> {
    await this.scheduledPostRepository.update(postId, {
      status: 'cancelled',
    });
  }

  /**
   * Get scheduler statistics
   */
  async getStatistics() {
    const [pending, processing, published, failed] = await Promise.all([
      this.scheduledPostRepository.count({ where: { status: 'pending' } }),
      this.scheduledPostRepository.count({ where: { status: 'processing' } }),
      this.scheduledPostRepository.count({ where: { status: 'published' } }),
      this.scheduledPostRepository.count({ where: { status: 'failed' } }),
    ]);

    return {
      pending,
      processing,
      published,
      failed,
      total: pending + processing + published + failed,
    };
  }
}
