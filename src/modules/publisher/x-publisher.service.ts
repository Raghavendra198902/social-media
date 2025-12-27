import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConnectedAccount, PlatformType, AccountStatus } from '../accounts/connected-account.entity';

@Injectable()
export class XPublisherService {
  private readonly logger = new Logger(XPublisherService.name);

  constructor(
    @InjectRepository(ConnectedAccount)
    private readonly accountRepository: Repository<ConnectedAccount>,
  ) {}

  /**
   * Get X user ID for a user
   */
  async getXUserId(userId: string): Promise<string> {
    const account = await this.accountRepository.findOne({
      where: {
        userId,
        platform: PlatformType.X,
        status: AccountStatus.ACTIVE,
      },
    });

    if (!account) {
      throw new Error('X account not connected');
    }

    const xId = account.metadata?.xId;
    if (!xId) {
      throw new Error('X user ID not available');
    }

    return xId;
  }

  /**
   * Build X tweet payload
   * Twitter API v2 format
   */
  buildTweetPayload(content: {
    body: string;
    hashtags?: string[];
    media?: string[];
  }) {
    const hashtags = content.hashtags || [];
    const text = hashtags.length > 0
      ? `${content.body}\n\n${hashtags.join(' ')}`
      : content.body;

    // Twitter has 280 character limit
    if (text.length > 280) {
      this.logger.warn(`Tweet text exceeds 280 characters: ${text.length}`);
    }

    const payload: any = {
      text: text.substring(0, 280), // Enforce limit
    };

    // Add media if present
    if (content.media?.length) {
      payload.media = {
        media_ids: content.media, // These should be media IDs from upload
      };
    }

    return payload;
  }

  /**
   * Parse X API response
   */
  parseResponse(response: any): { tweetId: string; url?: string } {
    const tweetId = response.data?.id || 'unknown';
    
    // Get username from edit_history_tweet_ids if available
    const url = tweetId !== 'unknown' 
      ? `https://twitter.com/i/web/status/${tweetId}` 
      : undefined;

    return { tweetId, url };
  }

  /**
   * Handle X API errors
   */
  handleError(error: any): string {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;

      switch (status) {
        case 401:
          return 'Unauthorized: X access token expired or invalid';
        case 403:
          return 'Forbidden: Account suspended or insufficient permissions';
        case 429:
          return 'Rate limit exceeded: Too many tweets in time window';
        case 400:
          return `Bad request: ${data.detail || 'Invalid tweet format'}`;
        case 422:
          return `Duplicate tweet: This tweet has already been posted`;
        default:
          return `X API error (${status}): ${data.detail || error.message}`;
      }
    }

    return `Network error: ${error.message}`;
  }

  /**
   * Validate tweet content
   */
  validateContent(content: { body: string; hashtags?: string[] }): {
    valid: boolean; 
    errors: string[] 
  } {
    const errors: string[] = [];
    const fullText = `${content.body}\n\n${content.hashtags.join(' ')}`;

    // Check character limit
    if (fullText.length > 280) {
      errors.push(`Tweet exceeds 280 characters (${fullText.length} characters)`);
    }

    // Check if empty
    if (fullText.trim().length === 0) {
      errors.push('Tweet cannot be empty');
    }

    // Check for duplicate hashtags
    const uniqueHashtags = new Set(content.hashtags);
    if (uniqueHashtags.size !== content.hashtags.length) {
      errors.push('Duplicate hashtags detected');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
