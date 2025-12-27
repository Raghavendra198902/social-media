import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { PlatformType } from './connected-account.entity';

@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  async getAccounts(@Request() req) {
    return this.accountsService.getActiveAccounts(req.user.id);
  }

  @Post('connect')
  async connectAccount(
    @Request() req,
    @Body() body: { platform: PlatformType; token: string; refreshToken?: string },
  ) {
    return this.accountsService.connectAccount(
      req.user.id,
      body.platform,
      body.token,
      body.refreshToken,
    );
  }
}
