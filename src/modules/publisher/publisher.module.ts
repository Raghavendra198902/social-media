import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { HttpModule } from '@nestjs/axios';
import { PublishedPost } from './published-post.entity';
import { PublisherService } from './publisher.service';
import { PublisherProcessor } from './publisher.processor';
import { PublisherController } from './publisher.controller';
import { LinkedInPublisherService } from './linkedin-publisher.service';
import { XPublisherService } from './x-publisher.service';
import { InstagramPublisherService } from './instagram-publisher.service';
import { FacebookPublisherService } from './facebook-publisher.service';
import { WebhookService } from './webhook.service';
import { WebhookController } from './webhook.controller';
import { OAuthModule } from '../oauth/oauth.module';
import { UsersModule } from '../users/users.module';
import { ConnectedAccount } from '../accounts/connected-account.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([PublishedPost, ConnectedAccount]),
    HttpModule.register({
      timeout: 10000,
      maxRedirects: 5,
    }),
    BullModule.registerQueue({
      name: 'publisher',
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    }),
    OAuthModule,
    UsersModule,
  ],
  providers: [
    PublisherService,
    PublisherProcessor,
    LinkedInPublisherService,
    XPublisherService,
    InstagramPublisherService,
    FacebookPublisherService,
    WebhookService,
  ],
  controllers: [PublisherController, WebhookController],
  exports: [PublisherService, WebhookService],
})
export class PublisherModule {}
