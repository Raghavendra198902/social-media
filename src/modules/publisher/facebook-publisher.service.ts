import { Injectable, Logger } from '@nestjs/common';

export interface FacebookPublishResult {
  success: boolean;
  postId?: string;
  error?: string;
}

@Injectable()
export class FacebookPublisherService {
  private readonly logger = new Logger(FacebookPublisherService.name);

  async publishPost(
    accessToken: string,
    content: string,
    mediaUrls?: string[],
  ): Promise<FacebookPublishResult> {
    this.logger.log('Facebook publishing not yet implemented');
    
    // Return mock success for now
    return {
      success: false,
      error: 'Facebook publishing not yet implemented',
    };
  }

  async validateConnection(accessToken: string): Promise<boolean> {
    return false;
  }
}
