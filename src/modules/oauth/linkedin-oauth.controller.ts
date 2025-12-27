import { Controller, Get, Query, Redirect, Req, Res, UseGuards } from '@nestjs/common';
import { Response, Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { LinkedInOAuthService } from './linkedin-oauth.service';
import { Logger } from '@nestjs/common';

@Controller('oauth/linkedin')
export class LinkedInOAuthController {
  private readonly logger = new Logger(LinkedInOAuthController.name);

  constructor(private readonly linkedInOAuthService: LinkedInOAuthService) {}

  /**
   * Initiate LinkedIn OAuth flow
   * GET /api/v1/oauth/linkedin/authorize
   */
  @Get('authorize')
  @UseGuards(JwtAuthGuard)
  async authorize(@Req() req: Request) {
    const userId = req.user['sub'];
    
    if (!this.linkedInOAuthService.isConfigured()) {
      return {
        url: `${process.env.FRONTEND_URL || 'http://localhost:3001'}/oauth/error?message=LinkedIn OAuth not configured`,
        configured: false,
      };
    }

    const authUrl = this.linkedInOAuthService.getAuthorizationUrl(userId);
    
    this.logger.log(`User ${userId} initiating LinkedIn OAuth`);
    
    return {
      url: authUrl,
      configured: true,
    };
  }

  /**
   * OAuth callback endpoint
   * GET /api/v1/oauth/linkedin/callback
   */
  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') error: string,
    @Res() res: Response,
  ) {
    // Handle error from LinkedIn
    if (error) {
      this.logger.error(`LinkedIn OAuth error: ${error}`);
      return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3001'}/oauth/error?message=${error}`);
    }

    // Validate required parameters
    if (!code || !state) {
      this.logger.error('Missing code or state parameter');
      return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3001'}/oauth/error?message=Invalid callback parameters`);
    }

    try {
      // Validate state and extract user ID
      const userId = this.linkedInOAuthService.validateState(state);

      // Exchange code for tokens
      const tokenResponse = await this.linkedInOAuthService.exchangeCodeForToken(code);

      // Get user profile
      const profile = await this.linkedInOAuthService.getUserProfile(
        tokenResponse.access_token,
      );

      // Save connection to database
      await this.linkedInOAuthService.saveConnection(userId, tokenResponse, profile);

      this.logger.log(`✅ LinkedIn account connected for user ${userId}`);

      // Redirect to success page
      return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3001'}/oauth/success?platform=linkedin`);
    } catch (error) {
      this.logger.error(`OAuth callback error: ${error.message}`);
      return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3001'}/oauth/error?message=${encodeURIComponent(error.message)}`);
    }
  }

  /**
   * Disconnect LinkedIn account
   * POST /api/v1/oauth/linkedin/disconnect
   */
  @Get('disconnect')
  @UseGuards(JwtAuthGuard)
  async disconnect(@Req() req: Request) {
    const userId = req.user['sub'];
    
    await this.linkedInOAuthService.disconnect(userId);
    
    return {
      message: 'LinkedIn account disconnected',
      platform: 'linkedin',
    };
  }

  /**
   * Get connection status
   * GET /api/v1/oauth/linkedin/status
   */
  @Get('status')
  @UseGuards(JwtAuthGuard)
  async getStatus(@Req() req: Request) {
    const userId = req.user['sub'];

    try {
      // Try to get access token (will check expiry and refresh if needed)
      await this.linkedInOAuthService.getAccessToken(userId);
      
      return {
        connected: true,
        platform: 'linkedin',
        status: 'active',
      };
    } catch (error) {
      return {
        connected: false,
        platform: 'linkedin',
        status: 'not_connected',
        message: error.message,
      };
    }
  }
}
