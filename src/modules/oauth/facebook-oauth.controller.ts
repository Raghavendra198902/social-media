import {
  Controller,
  Get,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { FacebookOAuthService } from './facebook-oauth.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('oauth/facebook')
export class FacebookOAuthController {
  constructor(private readonly facebookOAuthService: FacebookOAuthService) {}

  @Get('authorize')
  @UseGuards(JwtAuthGuard)
  async authorize(@Req() req: Request) {
    const userId = req.user['userId'];

    if (!this.facebookOAuthService.isConfigured()) {
      return {
        url: '/oauth/error?message=Facebook OAuth not configured',
        configured: false,
      };
    }

    try {
      const authUrl = await this.facebookOAuthService.getAuthorizationUrl(userId);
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

  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Query('error') error: string,
    @Res() res: Response,
  ) {
    if (error) {
      return res.redirect(`/oauth/error?message=${encodeURIComponent(error)}`);
    }

    if (!code || !state) {
      return res.redirect('/oauth/error?message=Missing authorization code or state');
    }

    const { userId, valid } = this.facebookOAuthService.validateState(state);
    if (!valid) {
      return res.redirect('/oauth/error?message=Invalid state parameter');
    }

    try {
      await this.facebookOAuthService.exchangeCodeForToken(code);
      return res.redirect('/oauth/success?platform=facebook');
    } catch (error) {
      return res.redirect(`/oauth/error?message=${encodeURIComponent(error.message)}`);
    }
  }

  @Get('status')
  @UseGuards(JwtAuthGuard)
  async getStatus(@Req() req: Request) {
    return {
      connected: false,
      platform: 'facebook',
      status: 'not_connected',
      message: 'Facebook account not connected',
    };
  }

  @Get('disconnect')
  @UseGuards(JwtAuthGuard)
  async disconnect(@Req() req: Request) {
    return {
      success: true,
      message: 'Facebook account disconnected',
    };
  }
}
