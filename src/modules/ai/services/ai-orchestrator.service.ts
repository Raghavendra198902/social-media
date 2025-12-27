import { Injectable, Logger } from '@nestjs/common';
import { TopicSelectorService } from './topic-selector.service';
import { PromptBuilderService } from './prompt-builder.service';
import { LlmExecutorService } from './llm-executor.service';
import { QualityGateService } from './quality-gate.service';
import { HashtagIntelligenceService } from './hashtag-intelligence.service';
import { MediaService } from '../../media/media.service';

export interface GeneratedContent {
  topic: string;
  platform: string;
  body: string;
  hashtags: string[];
  media?: string[];
  metadata: Record<string, any>;
}

@Injectable()
export class AiOrchestratorService {
  private readonly logger = new Logger(AiOrchestratorService.name);

  constructor(
    private readonly topicSelector: TopicSelectorService,
    private readonly promptBuilder: PromptBuilderService,
    private readonly llmExecutor: LlmExecutorService,
    private readonly qualityGate: QualityGateService,
    private readonly hashtagIntelligence: HashtagIntelligenceService,
    private readonly mediaService: MediaService,
  ) {}

  async generateDailyContent(
    platform: string,
    userId: string,
    generateMedia: boolean = false,
  ): Promise<GeneratedContent> {
    this.logger.log(`Generating content for ${platform} - User: ${userId}`);

    // Step 1: Select topic
    const topic = await this.topicSelector.selectTopic(userId, platform);
    this.logger.log(`Selected topic: ${topic}`);

    // Step 2: Build prompt
    const prompt = await this.promptBuilder.buildPrompt(topic, platform);
    this.logger.log(`Built prompt for ${platform}`);

    // Step 3: Execute LLM
    const rawContent = await this.llmExecutor.execute(prompt);
    this.logger.log(`Generated raw content: ${rawContent.substring(0, 100)}...`);

    // Step 4: Quality gate validation
    const isValid = await this.qualityGate.validate(rawContent, topic, platform);
    if (!isValid) {
      throw new Error('Content failed quality gate validation');
    }

    // Step 5: Generate hashtags
    const hashtags = await this.hashtagIntelligence.generateHashtags(
      rawContent,
      topic,
      platform,
    );
    this.logger.log(`Generated hashtags: ${hashtags.join(', ')}`);

    // Step 6: Generate media (optional, required for Instagram)
    let mediaUrls: string[] = [];
    if (generateMedia || platform === 'instagram') {
      try {
        const contentId = `temp_${Date.now()}_${userId}`;
        const imagePrompt = this.mediaService.buildImagePrompt({
          title: topic,
          body: rawContent,
          platform,
        });

        this.logger.log(`Generating image for ${platform}...`);
        const result = await this.mediaService.generateImage({
          contentId,
          prompt: imagePrompt,
          size: platform === 'instagram' ? '1024x1024' : '1792x1024',
          quality: 'standard',
        });

        if (result.success && result.fileUrl) {
          mediaUrls.push(result.fileUrl);
          this.logger.log(`✅ Generated media: ${result.fileUrl}`);
        }
      } catch (error) {
        this.logger.error(`Media generation failed: ${error.message}`);
        // Don't fail the whole process if media generation fails
        if (platform === 'instagram') {
          this.logger.warn('Instagram requires media - content will be queued without media');
        }
      }
    }

    return {
      topic,
      platform,
      body: rawContent,
      hashtags,
      media: mediaUrls.length > 0 ? mediaUrls : undefined,
      metadata: {
        generatedAt: new Date(),
        model: 'gpt-4-turbo-preview',
        hasMedia: mediaUrls.length > 0,
        mediaCount: mediaUrls.length,
      },
    };
  }

  async generateContentForAllPlatforms(userId: string): Promise<GeneratedContent[]> {
    const platforms = ['linkedin', 'x', 'instagram', 'facebook'];
    const contents: GeneratedContent[] = [];

    for (const platform of platforms) {
      try {
        const content = await this.generateDailyContent(platform, userId);
        contents.push(content);
      } catch (error) {
        this.logger.error(`Failed to generate content for ${platform}: ${error.message}`);
      }
    }

    return contents;
  }
}
