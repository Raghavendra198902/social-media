import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { ConnectedAccount } from '../accounts/connected-account.entity';
import { LinkedInOAuthService } from './linkedin-oauth.service';
import { LinkedInOAuthController } from './linkedin-oauth.controller';
import { XOAuthService } from './x-oauth.service';
import { XOAuthController } from './x-oauth.controller';
import { InstagramOAuthService } from './instagram-oauth.service';
import { InstagramOAuthController } from './instagram-oauth.controller';
import { FacebookOAuthService } from './facebook-oauth.service';
import { FacebookOAuthController } from './facebook-oauth.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([ConnectedAccount]),
    HttpModule.register({
      timeout: 10000,
      maxRedirects: 5,
    }),
  ],
  controllers: [LinkedInOAuthController, XOAuthController, InstagramOAuthController, FacebookOAuthController],
  providers: [LinkedInOAuthService, XOAuthService, InstagramOAuthService, FacebookOAuthService],
  exports: [LinkedInOAuthService, XOAuthService, InstagramOAuthService, FacebookOAuthService],
})
export class OAuthModule {}
