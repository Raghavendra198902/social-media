import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { ConnectedAccount, PlatformType, AccountStatus } from '../accounts/connected-account.entity';
import * as crypto from 'crypto';

export interface OAuthTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
  token_type: string;
}

export interface LinkedInProfile {
  id: string;
  localizedFirstName: string;
  localizedLastName: string;
  profilePicture?: {
    displayImage: string;
  };
}

@Injectable()
export class LinkedInOAuthService {
  private readonly logger = new Logger(LinkedInOAuthService.name);
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;
  private readonly scopes = ['openid', 'profile', 'email', 'w_member_social'];

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
    @InjectRepository(ConnectedAccount)
    private readonly accountRepository: Repository<ConnectedAccount>,
  ) {
    this.clientId = this.configService.get<string>('LINKEDIN_CLIENT_ID', '');
    this.clientSecret = this.configService.get<string>('LINKEDIN_CLIENT_SECRET', '');
    this.redirectUri = this.configService.get<string>(
      'LINKEDIN_REDIRECT_URI',
      'http://localhost:3000/api/v1/oauth/linkedin/callback',
    );
  }

  /**
   * Generate OAuth authorization URL
   */
  getAuthorizationUrl(userId: string): string {
    const state = this.generateState(userId);
    
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      state,
      scope: this.scopes.join(' '),
    });

    const authUrl = `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
    
    this.logger.log(`Generated LinkedIn auth URL for user ${userId}`);
    return authUrl;
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code: string): Promise<OAuthTokenResponse> {
    this.logger.log('Exchanging authorization code for access token...');

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          'https://www.linkedin.com/oauth/v2/accessToken',
          new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            redirect_uri: this.redirectUri,
            client_id: this.clientId,
            client_secret: this.clientSecret,
          }).toString(),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          },
        ),
      );

      this.logger.log('✅ Successfully exchanged code for token');
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to exchange code: ${error.message}`);
      throw new Error(`LinkedIn OAuth failed: ${error.message}`);
    }
  }

  /**
   * Get user profile from LinkedIn
   */
  async getUserProfile(accessToken: string): Promise<LinkedInProfile> {
    this.logger.log('Fetching LinkedIn user profile...');

    try {
      const response = await firstValueFrom(
        this.httpService.get('https://api.linkedin.com/v2/userinfo', {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      this.logger.log(`✅ Retrieved profile for: ${response.data.name}`);
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to fetch profile: ${error.message}`);
      throw new Error(`Failed to get LinkedIn profile: ${error.message}`);
    }
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(refreshToken: string): Promise<OAuthTokenResponse> {
    this.logger.log('Refreshing LinkedIn access token...');

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          'https://www.linkedin.com/oauth/v2/accessToken',
          new URLSearchParams({
            grant_type: 'refresh_token',
            refresh_token: refreshToken,
            client_id: this.clientId,
            client_secret: this.clientSecret,
          }).toString(),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          },
        ),
      );

      this.logger.log('✅ Token refreshed successfully');
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to refresh token: ${error.message}`);
      throw new Error(`Token refresh failed: ${error.message}`);
    }
  }

  /**
   * Save connected account to database
   */
  async saveConnection(
    userId: string,
    tokenResponse: OAuthTokenResponse,
    profile: LinkedInProfile,
  ): Promise<ConnectedAccount> {
    this.logger.log(`Saving LinkedIn connection for user ${userId}`);

    // Encrypt tokens before storage
    const encryptedToken = this.encryptToken(tokenResponse.access_token);
    const encryptedRefreshToken = tokenResponse.refresh_token
      ? this.encryptToken(tokenResponse.refresh_token)
      : null;

    const expiresAt = new Date(Date.now() + tokenResponse.expires_in * 1000);

    // Check if account already exists
    let account = await this.accountRepository.findOne({
      where: {
        userId,
        platform: PlatformType.LINKEDIN,
      },
    });

    if (account) {
      // Update existing account
      account.encryptedToken = encryptedToken;
      account.refreshToken = encryptedRefreshToken;
      account.status = AccountStatus.ACTIVE;
      account.scopes = tokenResponse.scope.split(' ');
      account.metadata = {
        profileId: profile.id,
        name: `${profile.localizedFirstName} ${profile.localizedLastName}`,
        updatedAt: new Date().toISOString(),
        expiresAt: expiresAt.toISOString(),
      };
    } else {
      // Create new account
      account = this.accountRepository.create({
        userId,
        platform: PlatformType.LINKEDIN,
        encryptedToken,
        refreshToken: encryptedRefreshToken,
        status: AccountStatus.ACTIVE,
        scopes: tokenResponse.scope.split(' '),
        metadata: {
          profileId: profile.id,
          name: `${profile.localizedFirstName} ${profile.localizedLastName}`,
          connectedAt: new Date().toISOString(),
          expiresAt: expiresAt.toISOString(),
        },
      });
    }

    const saved = await this.accountRepository.save(account);
    this.logger.log(`✅ LinkedIn account connected: ${saved.id}`);
    return saved;
  }

  /**
   * Get decrypted access token for publishing
   */
  async getAccessToken(userId: string): Promise<string> {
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

    // Check if token is expired using metadata
    const expiresAt = account.metadata?.expiresAt ? new Date(account.metadata.expiresAt) : null;
    if (expiresAt && expiresAt < new Date()) {
      this.logger.log('Access token expired, refreshing...');
      
      if (!account.refreshToken) {
        throw new Error('No refresh token available');
      }

      // Refresh the token
      const decryptedRefreshToken = this.decryptToken(account.refreshToken);
      const newTokens = await this.refreshAccessToken(decryptedRefreshToken);
      
      // Update account with new tokens
      account.encryptedToken = this.encryptToken(newTokens.access_token);
      if (newTokens.refresh_token) {
        account.refreshToken = this.encryptToken(newTokens.refresh_token);
      }
      account.metadata = {
        ...account.metadata,
        expiresAt: new Date(Date.now() + newTokens.expires_in * 1000).toISOString(),
      };
      await this.accountRepository.save(account);

      return newTokens.access_token;
    }

    return this.decryptToken(account.encryptedToken);
  }

  /**
   * Disconnect LinkedIn account
   */
  async disconnect(userId: string): Promise<void> {
    const result = await this.accountRepository.update(
      {
        userId,
        platform: PlatformType.LINKEDIN,
      },
      {
        status: AccountStatus.REVOKED,
      },
    );

    if (result.affected > 0) {
      this.logger.log(`LinkedIn account disconnected for user ${userId}`);
    }
  }

  /**
   * Encrypt token for storage
   */
  private encryptToken(token: string): string {
    const algorithm = 'aes-256-cbc';
    const key = crypto
      .createHash('sha256')
      .update(this.configService.get<string>('JWT_SECRET', 'secret'))
      .digest();
    const iv = crypto.randomBytes(16);

    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(token, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    return `${iv.toString('hex')}:${encrypted}`;
  }

  /**
   * Decrypt token from storage
   */
  private decryptToken(encryptedToken: string): string {
    const algorithm = 'aes-256-cbc';
    const key = crypto
      .createHash('sha256')
      .update(this.configService.get<string>('JWT_SECRET', 'secret'))
      .digest();

    const [ivHex, encrypted] = encryptedToken.split(':');
    const iv = Buffer.from(ivHex, 'hex');

    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }

  /**
   * Generate state parameter for OAuth
   */
  private generateState(userId: string): string {
    const timestamp = Date.now().toString();
    const random = crypto.randomBytes(16).toString('hex');
    return Buffer.from(`${userId}:${timestamp}:${random}`).toString('base64url');
  }

  /**
   * Validate and extract user ID from state
   */
  validateState(state: string): string {
    try {
      const decoded = Buffer.from(state, 'base64url').toString('utf8');
      const [userId, timestamp] = decoded.split(':');
      
      // State should be valid for 10 minutes
      const now = Date.now();
      const stateTime = parseInt(timestamp);
      if (now - stateTime > 600000) {
        throw new Error('State expired');
      }

      return userId;
    } catch (error) {
      throw new Error('Invalid state parameter');
    }
  }

  /**
   * Check if OAuth is configured
   */
  isConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret);
  }
}
