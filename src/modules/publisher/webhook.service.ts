import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

export interface WebhookPayload {
  event: string;
  timestamp: string;
  userId: string;
  data: any;
}

export interface WebhookConfig {
  url: string;
  events: string[];
  secret?: string;
}

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(private readonly httpService: HttpService) {}

  async sendWebhook(
    webhookUrl: string,
    event: string,
    userId: string,
    data: any,
    secret?: string
  ): Promise<boolean> {
    try {
      const payload: WebhookPayload = {
        event,
        timestamp: new Date().toISOString(),
        userId,
        data,
      };

      const headers: any = {
        'Content-Type': 'application/json',
        'User-Agent': 'DailyAI-Platform/1.0',
      };

      // Add signature for security if secret is provided
      if (secret) {
        const signature = await this.generateSignature(payload, secret);
        headers['X-Webhook-Signature'] = signature;
      }

      this.logger.log(`Sending webhook to ${webhookUrl} for event: ${event}`);

      const response = await firstValueFrom(
        this.httpService.post(webhookUrl, payload, {
          headers,
          timeout: 5000, // 5 second timeout
        })
      );

      if (response.status >= 200 && response.status < 300) {
        this.logger.log(`Webhook delivered successfully: ${event}`);
        return true;
      }

      this.logger.warn(`Webhook returned non-success status: ${response.status}`);
      return false;
    } catch (error) {
      this.logger.error(`Failed to send webhook: ${error.message}`);
      return false;
    }
  }

  async sendWebhookWithRetry(
    webhookUrl: string,
    event: string,
    userId: string,
    data: any,
    secret?: string,
    maxRetries: number = 3
  ): Promise<boolean> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const success = await this.sendWebhook(webhookUrl, event, userId, data, secret);
      
      if (success) {
        return true;
      }

      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000; // Exponential backoff
        this.logger.log(`Retrying webhook in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`);
        await this.sleep(delay);
      }
    }

    this.logger.error(`Failed to deliver webhook after ${maxRetries} attempts`);
    return false;
  }

  private async generateSignature(payload: WebhookPayload, secret: string): Promise<string> {
    const crypto = require('crypto');
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    return hmac.digest('hex');
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async testWebhook(webhookUrl: string, secret?: string): Promise<{ success: boolean; message: string }> {
    try {
      const testPayload = {
        event: 'webhook.test',
        timestamp: new Date().toISOString(),
        userId: 'test-user',
        data: { message: 'This is a test webhook from Daily AI Platform' },
      };

      const headers: any = {
        'Content-Type': 'application/json',
        'User-Agent': 'DailyAI-Platform/1.0',
      };

      if (secret) {
        const signature = await this.generateSignature(testPayload, secret);
        headers['X-Webhook-Signature'] = signature;
      }

      const response = await firstValueFrom(
        this.httpService.post(webhookUrl, testPayload, {
          headers,
          timeout: 5000,
        })
      );

      return {
        success: true,
        message: `Webhook test successful (HTTP ${response.status})`,
      };
    } catch (error) {
      return {
        success: false,
        message: `Webhook test failed: ${error.message}`,
      };
    }
  }
}

// Webhook Events
export const WebhookEvents = {
  // Post Events
  POST_CREATED: 'post.created',
  POST_PUBLISHED: 'post.published',
  POST_FAILED: 'post.failed',
  POST_SCHEDULED: 'post.scheduled',
  
  // Content Events
  CONTENT_GENERATED: 'content.generated',
  CONTENT_APPROVED: 'content.approved',
  CONTENT_REJECTED: 'content.rejected',
  
  // Media Events
  MEDIA_GENERATED: 'media.generated',
  MEDIA_UPLOADED: 'media.uploaded',
  
  // Account Events
  ACCOUNT_CONNECTED: 'account.connected',
  ACCOUNT_DISCONNECTED: 'account.disconnected',
  ACCOUNT_ERROR: 'account.error',
  
  // Analytics Events
  ENGAGEMENT_MILESTONE: 'engagement.milestone',
  PERFORMANCE_ALERT: 'performance.alert',
  
  // System Events
  DAILY_GENERATION_COMPLETE: 'daily.generation.complete',
  DAILY_GENERATION_FAILED: 'daily.generation.failed',
};
