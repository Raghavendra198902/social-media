import {
  Controller,
  Get,
  Query,
  Req,
  Res,
  UseGuards,
  Session,
  UnauthorizedException,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { XOAuthService } from './x-oauth.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('oauth/x')
export class XOAuthController {
  constructor(private readonly xOAuthService: XOAuthService) {}

  /**
   * Initiate X OAuth flow
   * GET /api/v1/oauth/x/authorize
   */
  @Get('authorize')
  @UseGuards(JwtAuthGuard)
  async authorize(@Req() req: Request, @Session() session: any) {
    const userId = req.user['userId'];

    if (!this.xOAuthService.isConfigured()) {
      return {
        url: '/oauth/error?message=X OAuth not configured',
        configured: false,
      };
    }

    try {
      const { url, codeVerifier } = await this.xOAuthService.getAuthorizationUrl(userId);

      // Store code verifier in session for callback
      session.xCodeVerifier = codeVerifier;
      session.save();

      // Return authorization URL as JSON
      return {
        url,
        configured: true,
      };
    } catch (error) {
      return {
        url: `/oauth/error?message=${encodeURIComponent(error.message)}`,
        configured: false,
      };
    }
  }

  /**
   * Handle X OAuth callback
   * GET /api/v1/oauth/x/callback
   */
  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') error: string,
    @Res() res: Response,
    @Session() session: any,
  ) {
    // Check for OAuth errors
    if (error) {
      return res.redirect(`/oauth/error?message=${encodeURIComponent(error)}`);
    }

    if (!code || !state) {
      return res.redirect('/oauth/error?message=Missing authorization code or state');
    }

    // Validate state
    const { userId, valid } = this.xOAuthService.validateState(state);
    if (!valid) {
      return res.redirect('/oauth/error?message=Invalid state parameter');
    }

    // Get code verifier from session
    const codeVerifier = session.xCodeVerifier;
    if (!codeVerifier) {
      return res.redirect('/oauth/error?message=Missing code verifier');
    }

    try {
      // Exchange code for tokens
      const tokens = await this.xOAuthService.exchangeCodeForToken(code, codeVerifier);

      // Get user profile
      const profile = await this.xOAuthService.getUserProfile(tokens.accessToken);

      // Save connection
      await this.xOAuthService.saveConnection(userId, tokens, profile);

      // Clear code verifier from session
      delete session.xCodeVerifier;
      session.save();

      // Redirect to success page
      return res.redirect('/oauth/success?platform=x');
    } catch (error) {
      return res.redirect(`/oauth/error?message=${encodeURIComponent(error.message)}`);
    }
  }

  /**
   * Get X connection status
   * GET /api/v1/oauth/x/status
   */
  @Get('status')
  @UseGuards(JwtAuthGuard)
  async getStatus(@Req() req: Request) {
    const userId = req.user['userId'];

    try {
      const token = await this.xOAuthService.getAccessToken(userId);

      return {
        connected: true,
        platform: 'x',
        status: 'active',
        hasValidToken: !!token,
      };
    } catch (error) {
      return {
        connected: false,
        platform: 'x',
        status: 'not_connected',
        message: 'X account not connected',
      };
    }
  }

  /**
   * Disconnect X account
   * GET /api/v1/oauth/x/disconnect
   */
  @Get('disconnect')
  @UseGuards(JwtAuthGuard)
  async disconnect(@Req() req: Request) {
    const userId = req.user['userId'];

    try {
      await this.xOAuthService.disconnect(userId);

      return {
        success: true,
        message: 'X account disconnected successfully',
      };
    } catch (error) {
      throw new UnauthorizedException('Failed to disconnect X account');
    }
  }
}
