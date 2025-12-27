import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { ConnectedAccount, PlatformType, AccountStatus } from '../accounts/connected-account.entity';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';

@Injectable()
export class InstagramPublisherService {
  private readonly logger = new Logger(InstagramPublisherService.name);

  constructor(
    @InjectRepository(ConnectedAccount)
    private readonly accountRepository: Repository<ConnectedAccount>,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Get Instagram Account ID for a user
   */
  async getIgAccountId(userId: string): Promise<string> {
    const account = await this.accountRepository.findOne({
      where: {
        userId,
        platform: PlatformType.INSTAGRAM,
        status: AccountStatus.ACTIVE,
      },
    });

    if (!account) {
      throw new Error('Instagram account not connected');
    }

    const igAccountId = account.metadata?.igAccountId;
    if (!igAccountId) {
      throw new Error('Instagram account ID not available');
    }

    return igAccountId;
  }

  /**
   * Build Instagram post caption
   * Instagram captions have 2200 character limit
   */
  buildCaption(content: {
    body: string;
    hashtags?: string[];
  }): string {
    const hashtags = content.hashtags || [];
    const caption = hashtags.length > 0
      ? `${content.body}\n\n${hashtags.join(' ')}`
      : content.body;

    // Instagram limit is 2200 characters
    if (caption.length > 2200) {
      this.logger.warn(`Caption exceeds 2200 characters: ${caption.length}`);
      return caption.substring(0, 2200);
    }

    return caption;
  }

  /**
   * Validate Instagram content
   */
  validateContent(content: { body: string; hashtags?: string[]; media?: string[] }): {
    valid: boolean; 
    errors: string[] 
  } {
    const errors: string[] = [];
    const hashtags = content.hashtags || [];
    const fullCaption = hashtags.length > 0
      ? `${content.body}\n\n${hashtags.join(' ')}`
      : content.body;

    // Check caption length
    if (fullCaption.length > 2200) {
      errors.push(`Caption exceeds 2200 characters (${fullCaption.length} characters)`);
    }

    // Instagram requires at least one media item
    if (!content.media || content.media.length === 0) {
      errors.push('Instagram posts require at least one image or video');
    }

    // Check if empty
    if (fullCaption.trim().length === 0) {
      errors.push('Caption cannot be empty');
    }

    // Instagram allows max 30 hashtags
    if (content.hashtags.length > 30) {
      errors.push(`Too many hashtags (${content.hashtags.length}). Maximum is 30.`);
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Parse Instagram API response
   */
  parseResponse(response: any): { postId: string; url?: string } {
    const postId = response.id || 'unknown';
    
    // Instagram post URL format
    // Note: We'd need the username to construct full URL
    // For now, just return the ID
    const url = postId !== 'unknown' 
      ? `https://www.instagram.com/p/${postId}/` 
      : undefined;

    return { postId, url };
  }

  /**
   * Handle Instagram API errors
   */
  handleError(error: any): string {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      const fbError = data.error;

      switch (status) {
        case 400:
          return `Bad request: ${fbError?.message || 'Invalid post format'}`;
        case 190:
        case 401:
          return 'Unauthorized: Instagram access token expired or invalid';
        case 403:
          return 'Forbidden: Insufficient permissions';
        case 429:
          return 'Rate limit exceeded: Too many posts in time window';
        default:
          return `Instagram API error (${status}): ${fbError?.message || error.message}`;
      }
    }

    return `Network error: ${error.message}`;
  }

  /**
   * Parse media upload response
   */
  parseMediaResponse(response: any): string {
    return response.id;
  }

  /**
   * Publish to Instagram via Facebook Graph API
   * Full workflow: Upload media → Create container → Publish container
   */
  async publish(userId: string, content: {
    body: string;
    hashtags?: string[];
    media?: string[];
  }): Promise<{ postId: string; url?: string }> {
    this.logger.log(`Publishing to Instagram for user ${userId}`);

    // Step 1: Validate content
    const validation = this.validateContent(content);
    if (!validation.valid) {
      throw new Error(`Content validation failed: ${validation.errors.join(', ')}`);
    }

    // Step 2: Get Instagram account and access token
    const account = await this.accountRepository.findOne({
      where: {
        userId,
        platform: PlatformType.INSTAGRAM,
        status: AccountStatus.ACTIVE,
      },
    });

    if (!account) {
      throw new Error('Instagram account not connected');
    }

    const accessToken = this.decryptToken(account.encryptedToken);
    const igAccountId = account.metadata?.igAccountId;

    if (!igAccountId) {
      throw new Error('Instagram Business Account ID not found');
    }

    try {
      // Step 3: Build caption
      const caption = this.buildCaption(content);

      let containerId: string;

      if (content.media.length === 1) {
        // Single image post
        containerId = await this.createSingleMediaContainer(
          igAccountId,
          content.media[0],
          caption,
          accessToken,
        );
      } else {
        // Carousel post (multiple images)
        containerId = await this.createCarouselContainer(
          igAccountId,
          content.media,
          caption,
          accessToken,
        );
      }

      // Step 4: Publish the container
      const postId = await this.publishContainer(igAccountId, containerId, accessToken);

      this.logger.log(`✅ Successfully published to Instagram: ${postId}`);

      return this.parseResponse({ id: postId });
    } catch (error) {
      this.logger.error(`Instagram publish failed: ${error.message}`);
      throw new Error(this.handleError(error));
    }
  }

  /**
   * Create a single media container
   */
  private async createSingleMediaContainer(
    igAccountId: string,
    mediaUrl: string,
    caption: string,
    accessToken: string,
  ): Promise<string> {
    this.logger.log('Creating single image container...');

    // Convert local path to full URL if needed
    const fullMediaUrl = this.getFullMediaUrl(mediaUrl);

    const response = await firstValueFrom(
      this.httpService.post(
        `https://graph.facebook.com/v18.0/${igAccountId}/media`,
        null,
        {
          params: {
            image_url: fullMediaUrl,
            caption: caption,
            access_token: accessToken,
          },
        },
      ),
    );

    const containerId = response.data.id;
    this.logger.log(`Created container: ${containerId}`);

    // Wait for container to be ready
    await this.waitForContainerReady(containerId, accessToken);

    return containerId;
  }

  /**
   * Create a carousel container with multiple images
   */
  private async createCarouselContainer(
    igAccountId: string,
    mediaUrls: string[],
    caption: string,
    accessToken: string,
  ): Promise<string> {
    this.logger.log(`Creating carousel with ${mediaUrls.length} images...`);

    // Step 1: Create individual media containers
    const childContainerIds: string[] = [];

    for (const mediaUrl of mediaUrls) {
      const fullMediaUrl = this.getFullMediaUrl(mediaUrl);

      const response = await firstValueFrom(
        this.httpService.post(
          `https://graph.facebook.com/v18.0/${igAccountId}/media`,
          null,
          {
            params: {
              image_url: fullMediaUrl,
              is_carousel_item: true,
              access_token: accessToken,
            },
          },
        ),
      );

      const childId = response.data.id;
      childContainerIds.push(childId);
      this.logger.log(`Created child container: ${childId}`);

      // Wait for each child to be ready
      await this.waitForContainerReady(childId, accessToken);
    }

    // Step 2: Create carousel container
    const carouselResponse = await firstValueFrom(
      this.httpService.post(
        `https://graph.facebook.com/v18.0/${igAccountId}/media`,
        null,
        {
          params: {
            media_type: 'CAROUSEL',
            children: childContainerIds.join(','),
            caption: caption,
            access_token: accessToken,
          },
        },
      ),
    );

    const carouselId = carouselResponse.data.id;
    this.logger.log(`Created carousel container: ${carouselId}`);

    // Wait for carousel to be ready
    await this.waitForContainerReady(carouselId, accessToken);

    return carouselId;
  }

  /**
   * Publish a media container
   */
  private async publishContainer(
    igAccountId: string,
    containerId: string,
    accessToken: string,
  ): Promise<string> {
    this.logger.log(`Publishing container ${containerId}...`);

    const response = await firstValueFrom(
      this.httpService.post(
        `https://graph.facebook.com/v18.0/${igAccountId}/media_publish`,
        null,
        {
          params: {
            creation_id: containerId,
            access_token: accessToken,
          },
        },
      ),
    );

    return response.data.id;
  }

  /**
   * Wait for container to be ready for publishing
   */
  private async waitForContainerReady(
    containerId: string,
    accessToken: string,
    maxAttempts: number = 10,
  ): Promise<void> {
    for (let i = 0; i < maxAttempts; i++) {
      const response = await firstValueFrom(
        this.httpService.get(
          `https://graph.facebook.com/v18.0/${containerId}`,
          {
            params: {
              fields: 'status_code',
              access_token: accessToken,
            },
          },
        ),
      );

      const statusCode = response.data.status_code;

      if (statusCode === 'FINISHED') {
        return;
      }

      if (statusCode === 'ERROR') {
        throw new Error('Media container processing failed');
      }

      // Wait 2 seconds before next check
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    throw new Error('Timeout waiting for media container to be ready');
  }

  /**
   * Convert local media path to full URL
   */
  private getFullMediaUrl(mediaPath: string): string {
    // If already a full URL, return as is
    if (mediaPath.startsWith('http://') || mediaPath.startsWith('https://')) {
      return mediaPath;
    }

    // Get base URL from config
    const baseUrl = this.configService.get<string>('APP_URL') || 'http://localhost:3000';

    // Remove leading slash if present
    const cleanPath = mediaPath.startsWith('/') ? mediaPath.substring(1) : mediaPath;

    return `${baseUrl}/${cleanPath}`;
  }

  /**
   * Decrypt access token
   */
  private decryptToken(encryptedToken: string): string {
    try {
      const encryptionKey = this.configService.get<string>('ENCRYPTION_KEY');
      if (!encryptionKey) {
        throw new Error('ENCRYPTION_KEY not configured');
      }

      const parts = encryptedToken.split(':');
      if (parts.length !== 2) {
        throw new Error('Invalid encrypted token format');
      }

      const [ivHex, encryptedHex] = parts;
      const iv = Buffer.from(ivHex, 'hex');
      const encrypted = Buffer.from(encryptedHex, 'hex');

      const key = crypto.scryptSync(encryptionKey, 'salt', 32);
      const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);

      let decrypted = decipher.update(encrypted);
      decrypted = Buffer.concat([decrypted, decipher.final()]);

      return decrypted.toString();
    } catch (error) {
      this.logger.error(`Token decryption failed: ${error.message}`);
      throw new Error('Failed to decrypt access token');
    }
  }
}
