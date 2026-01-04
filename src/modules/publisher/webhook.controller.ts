import { Controller, Post, Get, Body, UseGuards, Request } from '@nestjs/common';
import { WebhookService } from './webhook.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PreferencesService } from '../users/preferences.service';

class TestWebhookDto {
  webhookUrl: string;
  secret?: string;
}

@Controller('webhooks')
@UseGuards(JwtAuthGuard)
export class WebhookController {
  constructor(
    private readonly webhookService: WebhookService,
    private readonly preferencesService: PreferencesService,
  ) {}

  @Post('test')
  async testWebhook(@Request() req, @Body() testDto: TestWebhookDto) {
    return this.webhookService.testWebhook(testDto.webhookUrl, testDto.secret);
  }

  @Get('events')
  async getAvailableEvents() {
    return {
      events: [
        { name: 'post.created', description: 'When a new post is created' },
        { name: 'post.published', description: 'When a post is successfully published' },
        { name: 'post.failed', description: 'When a post fails to publish' },
        { name: 'post.scheduled', description: 'When a post is scheduled' },
        { name: 'content.generated', description: 'When AI generates new content' },
        { name: 'media.generated', description: 'When AI generates new media' },
        { name: 'account.connected', description: 'When a social account is connected' },
        { name: 'account.disconnected', description: 'When a social account is disconnected' },
        { name: 'engagement.milestone', description: 'When an engagement milestone is reached' },
        { name: 'daily.generation.complete', description: 'When daily generation completes' },
      ],
    };
  }
}
