import {
  Controller,
  Get,
  Query,
  Req,
  Res,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { InstagramOAuthService } from './instagram-oauth.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('oauth/instagram')
export class InstagramOAuthController {
  constructor(private readonly instagramOAuthService: InstagramOAuthService) {}

  /**
   * Initiate Instagram OAuth flow
   * GET /api/v1/oauth/instagram/authorize
   */
  @Get('authorize')
  @UseGuards(JwtAuthGuard)
  async authorize(@Req() req: Request) {
    const userId = req.user['userId'];

    if (!this.instagramOAuthService.isConfigured()) {
      return {
        url: '/oauth/error?message=Instagram OAuth not configured',
        configured: false,
      };
    }

    try {
      const authUrl = await this.instagramOAuthService.getAuthorizationUrl(userId);

      // Return authorization URL as JSON
      return {
        url: authUrl,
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
   * Handle Instagram OAuth callback
   * GET /api/v1/oauth/instagram/callback
   * 
   * This is more complex than LinkedIn/X because:
   * 1. Exchange code for short-lived token
   * 2. Exchange short-lived for long-lived token
   * 3. Get Facebook Pages
   * 4. Find Instagram Business Account from Page
   * 5. Get Instagram profile
   * 6. Save connection
   */
  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') error: string,
    @Query('error_reason') errorReason: string,
    @Res() res: Response,
  ) {
    // Check for OAuth errors
    if (error) {
      const message = errorReason || error;
      return res.redirect(`/oauth/error?message=${encodeURIComponent(message)}`);
    }

    if (!code || !state) {
      return res.redirect('/oauth/error?message=Missing authorization code or state');
    }

    // Validate state
    const { userId, valid } = this.instagramOAuthService.validateState(state);
    if (!valid) {
      return res.redirect('/oauth/error?message=Invalid state parameter');
    }

    try {
      // Step 1: Exchange code for short-lived token
      const shortLivedToken = await this.instagramOAuthService.exchangeCodeForToken(code);

      // Step 2: Exchange for long-lived token (60 days)
      const longLivedToken = await this.instagramOAuthService.getLongLivedToken(
        shortLivedToken.accessToken,
      );

      // Step 3: Get Facebook Pages
      const pages = await this.instagramOAuthService.getPages(longLivedToken.accessToken);

      if (!pages || pages.length === 0) {
        return res.redirect(
          '/oauth/error?message=No Facebook Pages found. Please create a Facebook Page and link your Instagram Business Account.',
        );
      }

      // Step 4: Find Instagram Business Account
      // Try each page until we find one with Instagram linked
      let igAccountId: string = null;
      let selectedPage: any = null;

      for (const page of pages) {
        try {
          igAccountId = await this.instagramOAuthService.getInstagramAccountId(
            page.id,
            page.access_token,
          );
          if (igAccountId) {
            selectedPage = page;
            break;
          }
        } catch (err) {
          // This page doesn't have Instagram linked, try next
          continue;
        }
      }

      if (!igAccountId || !selectedPage) {
        return res.redirect(
          '/oauth/error?message=No Instagram Business Account found. Please link your Instagram Business Account to a Facebook Page.',
        );
      }

      // Step 5: Get Instagram profile
      const profile = await this.instagramOAuthService.getProfile(
        igAccountId,
        selectedPage.access_token,
      );

      // Step 6: Save connection
      await this.instagramOAuthService.saveConnection(
        userId,
        longLivedToken,
        profile,
        selectedPage.id,
        selectedPage.access_token,
      );

      // Redirect to success page
      return res.redirect('/oauth/success?platform=instagram');
    } catch (error) {
      return res.redirect(`/oauth/error?message=${encodeURIComponent(error.message)}`);
    }
  }

  /**
   * Get Instagram connection status
   * GET /api/v1/oauth/instagram/status
   */
  @Get('status')
  @UseGuards(JwtAuthGuard)
  async getStatus(@Req() req: Request) {
    const userId = req.user['userId'];

    try {
      const { token, igAccountId } = await this.instagramOAuthService.getAccessToken(userId);

      return {
        connected: true,
        platform: 'instagram',
        status: 'active',
        hasValidToken: !!token,
        igAccountId,
      };
    } catch (error) {
      return {
        connected: false,
        platform: 'instagram',
        status: 'not_connected',
        message: 'Instagram account not connected',
      };
    }
  }

  /**
   * Disconnect Instagram account
   * GET /api/v1/oauth/instagram/disconnect
   */
  @Get('disconnect')
  @UseGuards(JwtAuthGuard)
  async disconnect(@Req() req: Request) {
    const userId = req.user['userId'];

    try {
      await this.instagramOAuthService.disconnect(userId);

      return {
        success: true,
        message: 'Instagram account disconnected successfully',
      };
    } catch (error) {
      throw new UnauthorizedException('Failed to disconnect Instagram account');
    }
  }
}
