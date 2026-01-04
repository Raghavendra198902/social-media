import { Module, OnModuleInit } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaModule } from '../media/media.module';
import { AiOrchestratorService } from './services/ai-orchestrator.service';
import { TopicSelectorService } from './services/topic-selector.service';
import { PromptBuilderService } from './services/prompt-builder.service';
import { LlmExecutorService } from './services/llm-executor.service';
import { QualityGateService } from './services/quality-gate.service';
import { HashtagIntelligenceService } from './services/hashtag-intelligence.service';
import { LLMRouterService } from './services/llm-router.service';
import { ImageGeneratorService } from './services/image-generator.service';
import { QualityAnalyzerService } from './services/quality-analyzer.service';
import { ABTestingService } from './services/ab-testing.service';
import { SentimentAnalyzerService } from './services/sentiment-analyzer.service';
import { OpenAIProvider } from './providers/openai.provider';
import { AnthropicProvider } from './providers/anthropic.provider';
import { GoogleProvider } from './providers/google.provider';
import { DalleProvider } from './providers/dalle.provider';
import { AiController } from './ai.controller';
import { TopicHistory, TopicTrend } from './entities/topic-history.entity';
import { HashtagPerformance } from '../analytics/hashtag-performance.entity';
import { Content } from '../content/content.entity';
import { ABExperiment, ExperimentVariant, VariantMetrics } from './entities/ab-experiment.entity';

@Module({
  imports: [
    HttpModule,
    MediaModule,
    TypeOrmModule.forFeature([
      TopicHistory, 
      TopicTrend, 
      HashtagPerformance, 
      Content,
      ABExperiment,
      ExperimentVariant,
      VariantMetrics,
    ]),
  ],
  providers: [
    // LLM Router and Providers
    LLMRouterService,
    OpenAIProvider,
    AnthropicProvider,
    GoogleProvider,
    // Image Generation
    ImageGeneratorService,
    DalleProvider,
    // Quality Analysis
    QualityAnalyzerService,
    // A/B Testing
    ABTestingService,
    // Sentiment Analysis
    SentimentAnalyzerService,
    // Existing Services
    AiOrchestratorService,
    TopicSelectorService,
    PromptBuilderService,
    LlmExecutorService,
    QualityGateService,
    HashtagIntelligenceService,
  ],
  controllers: [AiController],
  exports: [
    AiOrchestratorService,
    TopicSelectorService,
    HashtagIntelligenceService,
    LLMRouterService,
    ImageGeneratorService,
    QualityAnalyzerService,
    ABTestingService,
    SentimentAnalyzerService,
  ],
})
export class AiModule implements OnModuleInit {
  constructor(
    private readonly llmRouter: LLMRouterService,
    private readonly openaiProvider: OpenAIProvider,
    private readonly anthropicProvider: AnthropicProvider,
    private readonly googleProvider: GoogleProvider,
    private readonly imageGenerator: ImageGeneratorService,
    private readonly dalleProvider: DalleProvider,
  ) {}

  /**
   * Register all providers with the router on module initialization
   */
  onModuleInit() {
    // Register LLM providers
    this.llmRouter.registerProvider(this.openaiProvider);
    this.llmRouter.registerProvider(this.anthropicProvider);
    this.llmRouter.registerProvider(this.googleProvider);

    // Register image generation providers
    this.imageGenerator.registerProvider(this.dalleProvider);
  }
}
