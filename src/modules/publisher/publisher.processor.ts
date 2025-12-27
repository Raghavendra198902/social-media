import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { PublisherService, PublishRequest } from './publisher.service';

@Processor('publisher')
export class PublisherProcessor {
  private readonly logger = new Logger(PublisherProcessor.name);

  constructor(private readonly publisherService: PublisherService) {}

  @Process('publish')
  async handlePublish(job: Job<PublishRequest>) {
    this.logger.log(`Processing publish job ${job.id} for ${job.data.platform}`);

    try {
      // Check rate limits before publishing
      const allowed = await this.publisherService.checkRateLimit(
        job.data.platform,
        job.data.userId,
      );

      if (!allowed) {
        throw new Error(`Rate limit exceeded for ${job.data.platform}`);
      }

      // Publish to platform
      const result = await this.publisherService.publishToPlatform(job.data);

      if (!result.success) {
        throw new Error(result.error || 'Publishing failed');
      }

      this.logger.log(`✅ Successfully published job ${job.id}: ${result.platformPostId}`);
      
      return result;
    } catch (error) {
      this.logger.error(`❌ Failed to publish job ${job.id}: ${error.message}`);
      throw error; // This will trigger Bull's retry mechanism
    }
  }

  @Process('publish-batch')
  async handleBatchPublish(job: Job<PublishRequest[]>) {
    this.logger.log(`Processing batch publish job ${job.id} with ${job.data.length} posts`);

    const results = [];

    for (const request of job.data) {
      try {
        const result = await this.publisherService.publishToPlatform(request);
        results.push({ contentId: request.contentId, result });
      } catch (error) {
        results.push({ 
          contentId: request.contentId, 
          result: { success: false, error: error.message } 
        });
      }
    }

    const successCount = results.filter(r => r.result.success).length;
    this.logger.log(`Batch job ${job.id} complete: ${successCount}/${results.length} successful`);

    return results;
  }
}
