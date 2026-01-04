import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PublishedPost } from './published-post.entity';
import { ConfigService } from '@nestjs/config';
import { LinkedInOAuthService } from '../oauth/linkedin-oauth.service';
import { LinkedInPublisherService } from './linkedin-publisher.service';
import { XOAuthService } from '../oauth/x-oauth.service';
import { XPublisherService } from './x-publisher.service';
import { InstagramOAuthService } from '../oauth/instagram-oauth.service';
import { InstagramPublisherService } from './instagram-publisher.service';

export interface PublishRequest {
  contentId?: string;
  platform: 'linkedin' | 'x' | 'instagram' | 'facebook';
  userId: string;
  content: {
    body: string;
    hashtags?: string[];
    media?: string[];
    mediaUrls?: string[];
  };
  scheduledFor?: string;
  scheduledPostId?: string;
  retryAttempt?: number;
}

export interface PublishResult {
  success: boolean;
  platformPostId?: string;
  error?: string;
  metadata?: any;
  message?: string;
  retryAttempt?: number;
}

@Injectable()
export class PublisherService {
  private readonly logger = new Logger(PublisherService.name);

  constructor(
    @InjectRepository(PublishedPost)
    private readonly publishedPostRepository: Repository<PublishedPost>,
    @InjectQueue('publisher')
    private readonly publishQueue: Queue,
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
    private readonly linkedInOAuthService: LinkedInOAuthService,
    private readonly linkedInPublisher: LinkedInPublisherService,
    private readonly xOAuthService: XOAuthService,
    private readonly xPublisher: XPublisherService,
    private readonly instagramOAuthService: InstagramOAuthService,
    private readonly instagramPublisher: InstagramPublisherService,
  ) {}

  /**
   * Queue a post for publishing
   */
  async queuePost(request: PublishRequest): Promise<void> {
    this.logger.log(`Queuing post for ${request.platform}: ${request.contentId}`);

    await this.publishQueue.add('publish', request, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 2000,
      },
      removeOnComplete: 100, // Keep last 100 completed jobs
      removeOnFail: false, // Keep failed jobs for debugging
    });
  }

  /**
   * Publish content to a specific platform
   */
  async publishToPlatform(request: PublishRequest): Promise<PublishResult> {
    this.logger.log(`Publishing to ${request.platform} for user ${request.userId}`);

    try {
      // Generate contentId if not provided (for immediate publishing)
      if (!request.contentId) {
        request.contentId = `content_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        this.logger.log(`Generated contentId: ${request.contentId}`);
      }

      // Route to platform-specific publisher
      let result: PublishResult;

      switch (request.platform) {
        case 'linkedin':
          result = await this.publishToLinkedIn(request);
          break;
        case 'x':
          result = await this.publishToX(request);
          break;
        case 'instagram':
          result = await this.publishToInstagram(request);
          break;
        default:
          throw new Error(`Unsupported platform: ${request.platform}`);
      }

      // Save published post record
      if (result.success && result.platformPostId) {
        await this.savePublishedPost(request, result);
      }

      return result;
    } catch (error) {
      this.logger.error(`Publishing failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Publish to LinkedIn
   */
  private async publishToLinkedIn(request: PublishRequest): Promise<PublishResult> {
    this.logger.log('Publishing to LinkedIn...');

    try {
      const hashtags = request.content.hashtags || [];
      const fullContent = hashtags.length > 0 
        ? `${request.content.body}\n\n${hashtags.join(' ')}`
        : request.content.body;
      
      // Check if OAuth is configured
      const isOAuthConfigured = this.linkedInOAuthService.isConfigured();
      
      if (isOAuthConfigured) {
        try {
          // Get access token (will auto-refresh if expired)
          const accessToken = await this.linkedInOAuthService.getAccessToken(request.userId);
          
          // Get LinkedIn person URN
          const personUrn = await this.linkedInPublisher.getPersonUrn(request.userId);
          
          // Build post payload
          const payload = this.linkedInPublisher.buildPostPayload(request.content, personUrn);

          // Make actual API call to LinkedIn
          const response = await firstValueFrom(
            this.httpService.post(
              'https://api.linkedin.com/v2/ugcPosts',
              payload,
              {
                headers: {
                  'Authorization': `Bearer ${accessToken}`,
                  'Content-Type': 'application/json',
                  'X-Restli-Protocol-Version': '2.0.0',
                },
              },
            ),
          );

          const { postId, url } = this.linkedInPublisher.parseResponse(response);
          this.logger.log(`✅ Published to LinkedIn (REAL API): ${postId}`);

          return {
            success: true,
            platformPostId: postId,
            metadata: {
              contentLength: fullContent.length,
              hashtagCount: (request.content.hashtags || []).length,
              publishedAt: new Date().toISOString(),
              mode: 'real_api',
              postUrl: url,
            },
          };
        } catch (apiError) {
          const errorMessage = this.linkedInPublisher.handleError(apiError);
          this.logger.error(`LinkedIn API call failed: ${errorMessage}`);
          
          // If it's an auth error, fall back to simulation
          if (apiError.response?.status === 401 || apiError.response?.status === 403) {
            this.logger.warn('OAuth token issue, falling back to simulation mode');
          } else {
            throw new Error(errorMessage)
            throw apiError;
          }
        }
      }
      
      // Fallback to simulation mode
      this.logger.warn('Publishing to LinkedIn in SIMULATION mode');
      await this.simulateApiCall(1000);

      const mockPostId = `li_sim_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      return {
        success: true,
        platformPostId: mockPostId,
        metadata: {
          contentLength: fullContent.length,
          hashtagCount: (request.content.hashtags || []).length,
          publishedAt: new Date().toISOString(),
          mode: 'simulation',
        },
      };
    } catch (error) {
      return {
        success: false,
        error: `LinkedIn publishing failed: ${error.message}`,
      };
    }
  }

  /**
   * Publish to X (Twitter)
   */
  private async publishToX(request: PublishRequest): Promise<PublishResult> {
    this.logger.log('Publishing to X (Twitter)...');

    try {
      const hashtags = request.content.hashtags || [];
      const fullContent = hashtags.length > 0
        ? `${request.content.body}\n\n${hashtags.join(' ')}`
        : request.content.body;
      
      // Validate content first
      const validation = this.xPublisher.validateContent(request.content);
      if (!validation.valid) {
        throw new Error(`Invalid tweet: ${validation.errors.join(', ')}`);
      }

      // Check if OAuth is configured
      const isOAuthConfigured = this.xOAuthService.isConfigured();
      
      if (isOAuthConfigured) {
        try {
          // Get access token (will auto-refresh if expired)
          const accessToken = await this.xOAuthService.getAccessToken(request.userId);
          
          // Build tweet payload
          const payload = this.xPublisher.buildTweetPayload(request.content);

          // Make actual API call to X
          const response = await firstValueFrom(
            this.httpService.post(
              'https://api.twitter.com/2/tweets',
              payload,
              {
                headers: {
                  'Authorization': `Bearer ${accessToken}`,
                  'Content-Type': 'application/json',
                },
              },
            ),
          );

          const { tweetId, url } = this.xPublisher.parseResponse(response);
          this.logger.log(`✅ Published to X (REAL API): ${tweetId}`);

          return {
            success: true,
            platformPostId: tweetId,
            metadata: {
              contentLength: fullContent.length,
              hashtagCount: request.content.hashtags.length,
              publishedAt: new Date().toISOString(),
              mode: 'real_api',
              postUrl: url,
            },
          };
        } catch (apiError) {
          const errorMessage = this.xPublisher.handleError(apiError);
          this.logger.error(`X API call failed: ${errorMessage}`);
          
          // If it's an auth error, fall back to simulation
          if (apiError.response?.status === 401 || apiError.response?.status === 403) {
            this.logger.warn('OAuth token issue, falling back to simulation mode');
          } else {
            throw new Error(errorMessage);
          }
        }
      }
      
      // Fallback to simulation mode
      this.logger.warn('Publishing to X in SIMULATION mode');
      await this.simulateApiCall(800);

      const mockTweetId = `x_sim_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      return {
        success: true,
        platformPostId: mockTweetId,
        metadata: {
          contentLength: fullContent.length,
          hashtagCount: request.content.hashtags.length,
          publishedAt: new Date().toISOString(),
          mode: 'simulation',
        },
      };
    } catch (error) {
      return {
        success: false,
        error: `X publishing failed: ${error.message}`,
      };
    }
  }

  /**
   * Publish to Instagram
   */
  private async publishToInstagram(request: PublishRequest): Promise<PublishResult> {
    this.logger.log('Publishing to Instagram...');

    try {
      const hashtags = request.content.hashtags || [];
      const caption = hashtags.length > 0
        ? `${request.content.body}\n.\n.\n.\n${hashtags.join(' ')}`
        : request.content.body;
      
      // Validate content first
      const validation = this.instagramPublisher.validateContent(request.content);
      if (!validation.valid) {
        throw new Error(`Invalid Instagram post: ${validation.errors.join(', ')}`);
      }

      // Check if OAuth is configured
      const isOAuthConfigured = this.instagramOAuthService.isConfigured();
      
      if (isOAuthConfigured) {
        try {
          // Use the complete Instagram publish flow with media upload
          const result = await this.instagramPublisher.publish(request.userId, request.content);
          
          this.logger.log(`✅ Published to Instagram (REAL API): ${result.postId}`);

          return {
            success: true,
            platformPostId: result.postId,
            metadata: {
              contentLength: caption.length,
              hashtagCount: request.content.hashtags.length,
              mediaCount: request.content.media?.length || 0,
              publishedAt: new Date().toISOString(),
              mode: 'real_api',
              postUrl: result.url,
            },
          };
        } catch (apiError) {
          const errorMessage = this.instagramPublisher.handleError(apiError);
          this.logger.error(`Instagram API call failed: ${errorMessage}`);
          
          // Fall back to simulation
          if (apiError.message?.includes('401') || apiError.message?.includes('Unauthorized')) {
            this.logger.warn('OAuth token issue, falling back to simulation mode');
          } else if (apiError.message?.includes('media')) {
            this.logger.warn('Media upload issue, falling back to simulation');
          } else {
            throw new Error(errorMessage);
          }
        }
      }
      
      // Fallback to simulation mode
      this.logger.warn('Publishing to Instagram in SIMULATION mode');
      
      // Instagram requires media
      if (!request.content.media || request.content.media.length === 0) {
        this.logger.warn('Instagram post queued without media - will need media generation');
      }

      await this.simulateApiCall(1200);

      const mockPostId = `ig_sim_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      return {
        success: true,
        platformPostId: mockPostId,
        metadata: {
          captionLength: caption.length,
          hashtagCount: request.content.hashtags.length,
          mediaCount: request.content.media?.length || 0,
          publishedAt: new Date().toISOString(),
          mode: 'simulation',
          requiresMedia: true,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: `Instagram publishing failed: ${error.message}`,
      };
    }
  }

  /**
   * Save published post record
   */
  private async savePublishedPost(
    request: PublishRequest,
    result: PublishResult,
  ): Promise<PublishedPost> {
    const post = this.publishedPostRepository.create({
      contentId: request.contentId,
      platform: request.platform,
      platformPostId: result.platformPostId,
      publishedAt: new Date(),
      status: 'success',
      metadata: result.metadata,
    });

    return this.publishedPostRepository.save(post);
  }

  /**
   * Get published posts for a user
   */
  async getPublishedPosts(userId: string, limit = 20): Promise<PublishedPost[]> {
    // This would need a userId join through content
    return this.publishedPostRepository.find({
      order: { publishedAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * Get publishing statistics
   */
  async getStatistics() {
    const [total, linkedin, x, instagram, successful, failed] = await Promise.all([
      this.publishedPostRepository.count(),
      this.publishedPostRepository.count({ where: { platform: 'linkedin' } }),
      this.publishedPostRepository.count({ where: { platform: 'x' } }),
      this.publishedPostRepository.count({ where: { platform: 'instagram' } }),
      this.publishedPostRepository.count({ where: { status: 'success' } }),
      this.publishedPostRepository.count({ where: { status: 'failed' } }),
    ]);

    return {
      total,
      byPlatform: {
        linkedin,
        x,
        instagram,
      },
      byStatus: {
        successful,
        failed,
      },
      successRate: total > 0 ? ((successful / total) * 100).toFixed(2) : '0.00',
    };
  }

  /**
   * Retry failed publication
   */
  async retryPublication(publishedPostId: string): Promise<PublishResult> {
    const post = await this.publishedPostRepository.findOne({
      where: { id: publishedPostId },
      relations: ['user'],
    });

    if (!post) {
      throw new Error('Published post not found');
    }

    if (post.status !== 'failed') {
      throw new Error('Only failed posts can be retried');
    }

    this.logger.log(`Retrying publication for post ${publishedPostId}`);

    try {
      // Reconstruct the original request from stored data
      const publishRequest: PublishRequest = {
        userId: post.userId,
        platform: post.platform as 'linkedin' | 'x' | 'instagram' | 'facebook',
        content: {
          body: post.content,
          hashtags: post.hashtags || [],
          mediaUrls: post.mediaUrls || [],
        },
        retryAttempt: (post.retryCount || 0) + 1,
      };

      // Update retry count
      await this.publishedPostRepository.update(publishedPostId, {
        retryCount: publishRequest.retryAttempt,
        status: 'processing',
      });

      // Queue the post for retry
      await this.queuePost(publishRequest);

      return {
        success: true,
        message: `Post queued for retry (attempt ${publishRequest.retryAttempt})`,
        retryAttempt: publishRequest.retryAttempt,
      };
    } catch (error) {
      this.logger.error(`Retry failed: ${error.message}`);
      
      // Mark as failed again
      await this.publishedPostRepository.update(publishedPostId, {
        status: 'failed',
        errorMessage: `Retry failed: ${error.message}`,
      });

      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Simulate API call delay
   */
  private async simulateApiCall(delayMs: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  /**
   * Check rate limits for platform
   */
  async checkRateLimit(platform: string, userId: string): Promise<boolean> {
    // Check recent posts in last hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    const recentPosts = await this.publishedPostRepository.count({
      where: {
        platform,
        publishedAt: new Date(oneHourAgo.getTime()),
      },
    });

    // Platform-specific limits (conservative estimates)
    const limits = {
      linkedin: 20,  // ~20 posts per hour
      x: 50,         // ~50 tweets per hour
      instagram: 25, // ~25 posts per hour
    };

    const limit = limits[platform] || 10;
    const allowed = recentPosts < limit;

    if (!allowed) {
      this.logger.warn(`Rate limit reached for ${platform}: ${recentPosts}/${limit}`);
    }

    return allowed;
  }
}
