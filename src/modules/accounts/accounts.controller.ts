import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { PlatformType } from './connected-account.entity';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('accounts')
@UseGuards(JwtAuthGuard)
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  async getAccounts(@Request() req) {
    try {
      return await this.accountsService.getActiveAccounts(req.user.id);
    } catch (error) {
      throw new HttpException(
        error.message || 'Failed to fetch accounts',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('connect')
  async connectAccount(
    @Request() req,
    @Body() body: { platform: string; username: string; password: string },
  ) {
    try {
      // For now, we'll use the username as the token (in production, this would be OAuth tokens)
      // The password would be used to authenticate with the platform's API
      const platformType = body.platform.toUpperCase() as PlatformType;
      
      return await this.accountsService.connectAccount(
        req.user.id,
        platformType,
        body.username, // Store username as token for now
        body.password, // Store password as refreshToken for now (encrypted)
      );
    } catch (error) {
      throw new HttpException(
        error.message || 'Failed to connect account',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Delete(':platform')
  async disconnectAccount(
    @Request() req,
    @Param('platform') platform: string,
  ) {
    try {
      const platformType = platform.toUpperCase() as PlatformType;
      await this.accountsService.disconnectAccount(req.user.id, platformType);
      return { message: 'Account disconnected successfully' };
    } catch (error) {
      throw new HttpException(
        error.message || 'Failed to disconnect account',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
