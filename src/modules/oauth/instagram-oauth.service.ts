import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import * as crypto from 'crypto';
import { ConnectedAccount, PlatformType, AccountStatus } from '../accounts/connected-account.entity';

@Injectable()
export class InstagramOAuthService {
  private readonly logger = new Logger(InstagramOAuthService.name);

  constructor(
    @InjectRepository(ConnectedAccount)
    private readonly accountRepository: Repository<ConnectedAccount>,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Check if Instagram OAuth is configured
   * Instagram uses Facebook Login and Graph API
   */
  isConfigured(): boolean {
    return !!(
      this.configService.get<string>('FACEBOOK_APP_ID') &&
      this.configService.get<string>('FACEBOOK_APP_SECRET')
    );
  }

  /**
   * Generate state parameter for CSRF protection
   */
  private generateState(userId: string): string {
    const timestamp = Date.now();
    const random = crypto.randomBytes(16).toString('hex');
    const data = `${userId}:${timestamp}:${random}`;
    return Buffer.from(data).toString('base64url');
  }

  /**
   * Validate state parameter
   */
  validateState(state: string): { userId: string; valid: boolean } {
    try {
      const decoded = Buffer.from(state, 'base64url').toString('utf-8');
      const [userId, timestamp] = decoded.split(':');

      // State valid for 10 minutes
      const isValid = Date.now() - parseInt(timestamp) < 10 * 60 * 1000;

      return { userId, valid: isValid };
    } catch (error) {
      this.logger.error(`Invalid state parameter: ${error.message}`);
      return { userId: null, valid: false };
    }
  }

  /**
   * Get authorization URL for Instagram OAuth
   * Instagram uses Facebook Login
   */
  async getAuthorizationUrl(userId: string): Promise<string> {
    const appId = this.configService.get<string>('FACEBOOK_APP_ID');
    const redirectUri = this.configService.get<string>('INSTAGRAM_REDIRECT_URI');

    if (!appId || !redirectUri) {
      throw new Error('Instagram OAuth not configured');
    }

    const state = this.generateState(userId);

    // Instagram OAuth scopes via Facebook
    // Note: Requires Instagram Business Account linked to Facebook Page
    const scopes = [
      'instagram_basic',
      'instagram_content_publish',
      'pages_read_engagement',
      'pages_show_list',
    ].join(',');

    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      scope: scopes,
      response_type: 'code',
      state,
    });

    const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?${params.toString()}`;

    this.logger.log(`Generated Instagram OAuth URL for user: ${userId}`);

    return authUrl;
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(
    code: string,
  ): Promise<{
    accessToken: string;
    expiresIn?: number;
  }> {
    const appId = this.configService.get<string>('FACEBOOK_APP_ID');
    const appSecret = this.configService.get<string>('FACEBOOK_APP_SECRET');
    const redirectUri = this.configService.get<string>('INSTAGRAM_REDIRECT_URI');

    const params = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: redirectUri,
      code,
    });

    try {
      // Exchange code for short-lived token
      const response = await firstValueFrom(
        this.httpService.get(
          `https://graph.facebook.com/v18.0/oauth/access_token?${params.toString()}`,
        ),
      );

      const { access_token, expires_in } = response.data;

      this.logger.log('Successfully exchanged code for Instagram access token');

      return {
        accessToken: access_token,
        expiresIn: expires_in,
      };
    } catch (error) {
      this.logger.error(`Failed to exchange code: ${error.message}`);
      throw new UnauthorizedException('Failed to authenticate with Instagram');
    }
  }

  /**
   * Exchange short-lived token for long-lived token
   * Instagram requires this extra step
   */
  async getLongLivedToken(shortLivedToken: string): Promise<{
    accessToken: string;
    expiresIn: number;
  }> {
    const appId = this.configService.get<string>('FACEBOOK_APP_ID');
    const appSecret = this.configService.get<string>('FACEBOOK_APP_SECRET');

    const params = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: appId,
      client_secret: appSecret,
      fb_exchange_token: shortLivedToken,
    });

    try {
      const response = await firstValueFrom(
        this.httpService.get(
          `https://graph.facebook.com/v18.0/oauth/access_token?${params.toString()}`,
        ),
      );

      const { access_token, expires_in } = response.data;

      this.logger.log('Successfully obtained long-lived Instagram token');

      return {
        accessToken: access_token,
        expiresIn: expires_in || 5184000, // Default 60 days
      };
    } catch (error) {
      this.logger.error(`Failed to get long-lived token: ${error.message}`);
      throw new Error('Failed to get long-lived Instagram token');
    }
  }

  /**
   * Get Facebook Pages associated with user
   * Required to find Instagram Business Account
   */
  async getPages(accessToken: string): Promise<any[]> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(
          `https://graph.facebook.com/v18.0/me/accounts`,
          {
            params: {
              access_token: accessToken,
            },
          },
        ),
      );

      return response.data.data || [];
    } catch (error) {
      this.logger.error(`Failed to fetch Facebook pages: ${error.message}`);
      throw new Error('Failed to fetch Facebook pages');
    }
  }

  /**
   * Get Instagram Business Account ID from Page
   */
  async getInstagramAccountId(pageId: string, pageAccessToken: string): Promise<string> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(
          `https://graph.facebook.com/v18.0/${pageId}`,
          {
            params: {
              fields: 'instagram_business_account',
              access_token: pageAccessToken,
            },
          },
        ),
      );

      const igAccountId = response.data.instagram_business_account?.id;

      if (!igAccountId) {
        throw new Error('No Instagram Business Account linked to this Facebook Page');
      }

      return igAccountId;
    } catch (error) {
      this.logger.error(`Failed to get Instagram account: ${error.message}`);
      throw new Error('Failed to get Instagram Business Account');
    }
  }

  /**
   * Get Instagram profile information
   */
  async getProfile(igAccountId: string, accessToken: string): Promise<{
    id: string;
    username: string;
    name?: string;
  }> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(
          `https://graph.facebook.com/v18.0/${igAccountId}`,
          {
            params: {
              fields: 'id,username,name',
              access_token: accessToken,
            },
          },
        ),
      );

      return {
        id: response.data.id,
        username: response.data.username,
        name: response.data.name,
      };
    } catch (error) {
      this.logger.error(`Failed to fetch Instagram profile: ${error.message}`);
      throw new Error('Failed to fetch Instagram profile');
    }
  }

  /**
   * Save Instagram connection to database
   */
  async saveConnection(
    userId: string,
    tokens: { accessToken: string; expiresIn: number },
    profile: { id: string; username: string; name?: string },
    pageId: string,
    pageAccessToken: string,
  ): Promise<void> {
    const encryptedToken = this.encryptToken(tokens.accessToken);
    const encryptedPageToken = this.encryptToken(pageAccessToken);
    const expiresAt = new Date(Date.now() + tokens.expiresIn * 1000);

    const existingAccount = await this.accountRepository.findOne({
      where: {
        userId,
        platform: PlatformType.INSTAGRAM,
      },
    });

    const metadata = {
      igAccountId: profile.id,
      username: profile.username,
      name: profile.name,
      pageId: pageId,
      expiresAt: expiresAt.toISOString(),
    };

    if (existingAccount) {
      existingAccount.encryptedToken = encryptedToken;
      existingAccount.refreshToken = encryptedPageToken; // Store page token in refreshToken field
      existingAccount.status = AccountStatus.ACTIVE;
      existingAccount.metadata = metadata;
      existingAccount.updatedAt = new Date();

      await this.accountRepository.save(existingAccount);
      this.logger.log(`Updated Instagram connection for user: ${userId}`);
    } else {
      const newAccount = this.accountRepository.create({
        userId,
        platform: PlatformType.INSTAGRAM,
        encryptedToken,
        refreshToken: encryptedPageToken,
        scopes: ['instagram_basic', 'instagram_content_publish', 'pages_read_engagement'],
        status: AccountStatus.ACTIVE,
        metadata,
      });

      await this.accountRepository.save(newAccount);
      this.logger.log(`Created Instagram connection for user: ${userId}`);
    }
  }

  /**
   * Get valid access token
   * Instagram tokens are long-lived (60 days) and don't auto-refresh
   */
  async getAccessToken(userId: string): Promise<{ 
    token: string; 
    igAccountId: string;
    pageAccessToken: string;
  }> {
    const account = await this.accountRepository.findOne({
      where: {
        userId,
        platform: PlatformType.INSTAGRAM,
        status: AccountStatus.ACTIVE,
      },
    });

    if (!account) {
      throw new UnauthorizedException('Instagram account not connected');
    }

    // Check if token is expired
    const expiresAt = account.metadata?.expiresAt 
      ? new Date(account.metadata.expiresAt) 
      : null;

    if (expiresAt && expiresAt < new Date()) {
      throw new UnauthorizedException('Instagram token expired - please reconnect');
    }

    const igAccountId = account.metadata?.igAccountId;
    if (!igAccountId) {
      throw new Error('Instagram account ID not found');
    }

    return {
      token: this.decryptToken(account.encryptedToken),
      igAccountId,
      pageAccessToken: this.decryptToken(account.refreshToken),
    };
  }

  /**
   * Disconnect Instagram account
   */
  async disconnect(userId: string): Promise<void> {
    const account = await this.accountRepository.findOne({
      where: {
        userId,
        platform: PlatformType.INSTAGRAM,
      },
    });

    if (account) {
      account.status = AccountStatus.REVOKED;
      account.updatedAt = new Date();
      await this.accountRepository.save(account);

      this.logger.log(`Disconnected Instagram account for user: ${userId}`);
    }
  }

  /**
   * Encrypt token using AES-256-CBC
   */
  private encryptToken(token: string): string {
    const secret = this.configService.get<string>('JWT_SECRET');
    const key = crypto.createHash('sha256').update(secret).digest();
    const iv = crypto.randomBytes(16);

    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    let encrypted = cipher.update(token, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    return `${iv.toString('hex')}:${encrypted}`;
  }

  /**
   * Decrypt token
   */
  private decryptToken(encryptedToken: string): string {
    const secret = this.configService.get<string>('JWT_SECRET');
    const key = crypto.createHash('sha256').update(secret).digest();

    const [ivHex, encrypted] = encryptedToken.split(':');
    const iv = Buffer.from(ivHex, 'hex');

    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }
}
