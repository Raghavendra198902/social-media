import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { OAuthConfigService } from './oauth-config.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('oauth')
@UseGuards(JwtAuthGuard)
export class OAuthConfigController {
  constructor(private readonly configService: OAuthConfigService) {}

  @Get('config')
  async getConfig() {
    return this.configService.getConfig();
  }

  @Post('config')
  async saveConfig(@Body() config: any) {
    return this.configService.saveConfig(config);
  }
}
