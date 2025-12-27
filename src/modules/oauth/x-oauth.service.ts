import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import * as crypto from 'crypto';
import { ConnectedAccount, PlatformType, AccountStatus } from '../accounts/connected-account.entity';

@Injectable()
export class XOAuthService {
  private readonly logger = new Logger(XOAuthService.name);

  constructor(
    @InjectRepository(ConnectedAccount)
    private readonly accountRepository: Repository<ConnectedAccount>,
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Check if X OAuth is configured
   */
  isConfigured(): boolean {
    return !!(
      this.configService.get<string>('X_CLIENT_ID') &&
      this.configService.get<string>('X_CLIENT_SECRET')
    );
  }

  /**
   * Generate code verifier and challenge for PKCE
   * Twitter API v2 requires PKCE for OAuth 2.0
   */
  private generatePKCE(): { codeVerifier: string; codeChallenge: string } {
    // Generate random code verifier (43-128 characters)
    const codeVerifier = crypto.randomBytes(32).toString('base64url');

    // Generate code challenge using SHA256
    const codeChallenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    return { codeVerifier, codeChallenge };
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
   * Get authorization URL for X OAuth
   * Uses OAuth 2.0 with PKCE
   */
  async getAuthorizationUrl(userId: string): Promise<{ url: string; codeVerifier: string }> {
    const clientId = this.configService.get<string>('X_CLIENT_ID');
    const redirectUri = this.configService.get<string>('X_REDIRECT_URI');

    if (!clientId || !redirectUri) {
      throw new Error('X OAuth not configured');
    }

    // Generate PKCE parameters
    const { codeVerifier, codeChallenge } = this.generatePKCE();
    const state = this.generateState(userId);

    // X OAuth 2.0 scopes
    const scopes = [
      'tweet.read',
      'tweet.write',
      'users.read',
      'offline.access', // For refresh token
    ].join(' ');

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: scopes,
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });

    const authUrl = `https://twitter.com/i/oauth2/authorize?${params.toString()}`;

    // Store code verifier temporarily (in memory or cache)
    // For simplicity, we'll return it and expect it to be stored in session/cookie
    this.logger.log(`Generated X OAuth URL for user: ${userId}`);

    return {
      url: authUrl,
      codeVerifier, // Must be stored and passed to callback
    };
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(
    code: string,
    codeVerifier: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    scope: string;
  }> {
    const clientId = this.configService.get<string>('X_CLIENT_ID');
    const clientSecret = this.configService.get<string>('X_CLIENT_SECRET');
    const redirectUri = this.configService.get<string>('X_REDIRECT_URI');

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
      client_id: clientId,
    });

    // Basic auth with client credentials
    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          'https://api.twitter.com/2/oauth2/token',
          body.toString(),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              'Authorization': `Basic ${auth}`,
            },
          },
        ),
      );

      const { access_token, refresh_token, expires_in, scope } = response.data;

      this.logger.log('Successfully exchanged code for X access token');

      return {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresIn: expires_in,
        scope,
      };
    } catch (error) {
      this.logger.error(`Failed to exchange code: ${error.message}`);
      throw new UnauthorizedException('Failed to authenticate with X');
    }
  }

  /**
   * Get user profile from X
   */
  async getUserProfile(accessToken: string): Promise<{
    id: string;
    username: string;
    name: string;
  }> {
    try {
      const response = await firstValueFrom(
        this.httpService.get('https://api.twitter.com/2/users/me', {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }),
      );

      const { id, username, name } = response.data.data;

      return { id, username, name };
    } catch (error) {
      this.logger.error(`Failed to fetch X profile: ${error.message}`);
      throw new Error('Failed to fetch X user profile');
    }
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }> {
    const clientId = this.configService.get<string>('X_CLIENT_ID');
    const clientSecret = this.configService.get<string>('X_CLIENT_SECRET');

    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
    });

    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          'https://api.twitter.com/2/oauth2/token',
          body.toString(),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              'Authorization': `Basic ${auth}`,
            },
          },
        ),
      );

      const { access_token, refresh_token, expires_in } = response.data;

      this.logger.log('Successfully refreshed X access token');

      return {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresIn: expires_in,
      };
    } catch (error) {
      this.logger.error(`Failed to refresh X token: ${error.message}`);
      throw new Error('Failed to refresh X access token');
    }
  }

  /**
   * Save X connection to database
   */
  async saveConnection(
    userId: string,
    tokens: { accessToken: string; refreshToken: string; expiresIn: number },
    profile: { id: string; username: string; name: string },
  ): Promise<void> {
    const encryptedToken = this.encryptToken(tokens.accessToken);
    const encryptedRefreshToken = this.encryptToken(tokens.refreshToken);
    const expiresAt = new Date(Date.now() + tokens.expiresIn * 1000);

    const existingAccount = await this.accountRepository.findOne({
      where: {
        userId,
        platform: PlatformType.X,
      },
    });

    const metadata = {
      xId: profile.id,
      username: profile.username,
      name: profile.name,
      expiresAt: expiresAt.toISOString(),
    };

    if (existingAccount) {
      existingAccount.encryptedToken = encryptedToken;
      existingAccount.refreshToken = encryptedRefreshToken;
      existingAccount.status = AccountStatus.ACTIVE;
      existingAccount.metadata = metadata;
      existingAccount.updatedAt = new Date();

      await this.accountRepository.save(existingAccount);
      this.logger.log(`Updated X connection for user: ${userId}`);
    } else {
      const newAccount = this.accountRepository.create({
        userId,
        platform: PlatformType.X,
        encryptedToken,
        refreshToken: encryptedRefreshToken,
        scopes: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'],
        status: AccountStatus.ACTIVE,
        metadata,
      });

      await this.accountRepository.save(newAccount);
      this.logger.log(`Created X connection for user: ${userId}`);
    }
  }

  /**
   * Get valid access token (auto-refresh if expired)
   */
  async getAccessToken(userId: string): Promise<string> {
    const account = await this.accountRepository.findOne({
      where: {
        userId,
        platform: PlatformType.X,
        status: AccountStatus.ACTIVE,
      },
    });

    if (!account) {
      throw new UnauthorizedException('X account not connected');
    }

    // Check if token is expired
    const expiresAt = account.metadata?.expiresAt 
      ? new Date(account.metadata.expiresAt) 
      : null;

    if (expiresAt && expiresAt < new Date()) {
      this.logger.log('X token expired, refreshing...');

      const decryptedRefreshToken = this.decryptToken(account.refreshToken);
      const newTokens = await this.refreshAccessToken(decryptedRefreshToken);

      // Update stored tokens
      account.encryptedToken = this.encryptToken(newTokens.accessToken);
      account.refreshToken = this.encryptToken(newTokens.refreshToken);
      account.metadata.expiresAt = new Date(
        Date.now() + newTokens.expiresIn * 1000,
      ).toISOString();
      account.updatedAt = new Date();

      await this.accountRepository.save(account);

      return newTokens.accessToken;
    }

    return this.decryptToken(account.encryptedToken);
  }

  /**
   * Disconnect X account
   */
  async disconnect(userId: string): Promise<void> {
    const account = await this.accountRepository.findOne({
      where: {
        userId,
        platform: PlatformType.X,
      },
    });

    if (account) {
      account.status = AccountStatus.REVOKED;
      account.updatedAt = new Date();
      await this.accountRepository.save(account);

      this.logger.log(`Disconnected X account for user: ${userId}`);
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
