import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConnectedAccount, PlatformType, AccountStatus } from '../accounts/connected-account.entity';

@Injectable()
export class LinkedInPublisherService {
  private readonly logger = new Logger(LinkedInPublisherService.name);

  constructor(
    @InjectRepository(ConnectedAccount)
    private readonly accountRepository: Repository<ConnectedAccount>,
  ) {}

  /**
   * Get LinkedIn person URN for a user
   * This should be stored when user connects their LinkedIn account
   */
  async getPersonUrn(userId: string): Promise<string> {
    const account = await this.accountRepository.findOne({
      where: {
        userId,
        platform: PlatformType.LINKEDIN,
        status: AccountStatus.ACTIVE,
      },
    });

    if (!account) {
      throw new Error('LinkedIn account not connected');
    }

    // Check if we stored the person URN in metadata
    const personUrn = account.metadata?.personUrn;
    if (personUrn) {
      return personUrn;
    }

    // If not stored, we'll need to fetch it or use a default format
    // LinkedIn's person URN format: urn:li:person:PERSON_ID
    // The PERSON_ID might be in the metadata.profileId
    const profileId = account.metadata?.profileId;
    if (profileId) {
      return `urn:li:person:${profileId}`;
    }

    throw new Error('LinkedIn person URN not available');
  }

  /**
   * Build LinkedIn UGC Post payload
   */
  buildPostPayload(content: {
    body: string;
    hashtags?: string[];
    media?: string[];
  }, personUrn: string) {
    const hashtags = content.hashtags || [];
    const text = hashtags.length > 0
      ? `${content.body}\n\n${hashtags.join(' ')}`
      : content.body;

    const payload: any = {
      author: personUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: {
            text,
          },
          shareMediaCategory: content.media?.length ? 'IMAGE' : 'NONE',
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
      },
    };

    // Add media if present
    if (content.media?.length) {
      payload.specificContent['com.linkedin.ugc.ShareContent'].media = content.media.map((url) => ({
        status: 'READY',
        description: {
          text: 'Image',
        },
        media: url,
        title: {
          text: 'Image',
        },
      }));
    }

    return payload;
  }

  /**
   * Parse LinkedIn API response
   */
  parseResponse(response: any): { postId: string; url?: string } {
    const postId = response.id || response.data?.id || 'unknown';
    
    // Try to construct the post URL
    // LinkedIn post URLs are typically: https://www.linkedin.com/feed/update/{postId}
    const url = postId !== 'unknown' ? `https://www.linkedin.com/feed/update/${postId}` : undefined;

    return { postId, url };
  }

  /**
   * Handle LinkedIn API errors
   */
  handleError(error: any): string {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;

      switch (status) {
        case 401:
          return 'Unauthorized: LinkedIn access token expired or invalid';
        case 403:
          return 'Forbidden: Insufficient permissions to post';
        case 429:
          return 'Rate limit exceeded: Too many requests to LinkedIn API';
        case 422:
          return `Invalid request: ${data.message || 'Check content format'}`;
        default:
          return `LinkedIn API error (${status}): ${data.message || error.message}`;
      }
    }

    return `Network error: ${error.message}`;
  }
}
