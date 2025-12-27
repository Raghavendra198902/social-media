import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class FacebookOAuthService {
  private readonly logger = new Logger(FacebookOAuthService.name);

  isConfigured(): boolean {
    // Facebook OAuth not yet configured
    return false;
  }

  getAuthorizationUrl(userId: string): string {
    this.logger.warn('Facebook OAuth not implemented');
    return '/oauth/error?message=Facebook OAuth not yet implemented';
  }

  validateState(state: string): { userId: string; valid: boolean } {
    return { userId: '', valid: false };
  }

  async exchangeCodeForToken(code: string): Promise<any> {
    throw new Error('Facebook OAuth not implemented');
  }
}
