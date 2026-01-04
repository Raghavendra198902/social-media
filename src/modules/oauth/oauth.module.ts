import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { ConnectedAccount } from '../accounts/connected-account.entity';
import { OAuthConfig } from '../../common/entities/oauth-config.entity';
import { LinkedInOAuthService } from './linkedin-oauth.service';
import { LinkedInOAuthController } from './linkedin-oauth.controller';
import { XOAuthService } from './x-oauth.service';
import { XOAuthController } from './x-oauth.controller';
import { InstagramOAuthService } from './instagram-oauth.service';
import { InstagramOAuthController } from './instagram-oauth.controller';
import { FacebookOAuthService } from './facebook-oauth.service';
import { FacebookOAuthController } from './facebook-oauth.controller';
import { OAuthConfigController } from './oauth-config.controller';
import { OAuthConfigService } from './oauth-config.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([ConnectedAccount, OAuthConfig]),
    HttpModule.register({
      timeout: 10000,
      maxRedirects: 5,
    }),
  ],
  controllers: [LinkedInOAuthController, XOAuthController, InstagramOAuthController, FacebookOAuthController, OAuthConfigController],
  providers: [LinkedInOAuthService, XOAuthService, InstagramOAuthService, FacebookOAuthService, OAuthConfigService],
  exports: [LinkedInOAuthService, XOAuthService, InstagramOAuthService, FacebookOAuthService, OAuthConfigService],
})
export class OAuthModule {}
