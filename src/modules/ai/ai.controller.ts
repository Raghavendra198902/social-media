import { Controller, Post, Get, Body, Query, UseGuards, Param, Patch } from '@nestjs/common';
import { AiOrchestratorService } from './services/ai-orchestrator.service';
import { LLMRouterService } from './services/llm-router.service';
import { ImageGeneratorService } from './services/image-generator.service';
import { QualityAnalyzerService } from './services/quality-analyzer.service';
import { ABTestingService } from './services/ab-testing.service';
import { SentimentAnalyzerService } from './services/sentiment-analyzer.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(
    private readonly aiOrchestrator: AiOrchestratorService,
    private readonly llmRouter: LLMRouterService,
    private readonly imageGenerator: ImageGeneratorService,
    private readonly qualityAnalyzer: QualityAnalyzerService,
    private readonly abTesting: ABTestingService,
    private readonly sentimentAnalyzer: SentimentAnalyzerService,
  ) {}

  @Post('generate')
  async generateContent(
    @Body() body: { platform: string; userId: string },
  ) {
    return this.aiOrchestrator.generateDailyContent(body.platform, body.userId);
  }

  @Post('generate-all')
  async generateForAllPlatforms(@Body() body: { userId: string }) {
    return this.aiOrchestrator.generateContentForAllPlatforms(body.userId);
  }

  /**
   * Test LLM Router with a custom prompt
   */
  @Post('llm/test')
  async testLLMRouter(
    @Body() body: {
      prompt: string;
      provider?: string;
      model?: string;
      temperature?: number;
      systemPrompt?: string;
    },
  ) {
    return this.llmRouter.generateCompletion({
      prompt: body.prompt,
      provider: body.provider as any,
      model: body.model,
      temperature: body.temperature,
      systemPrompt: body.systemPrompt,
    });
  }

  /**
   * Get LLM Router metrics
   */
  @Get('llm/metrics')
  async getLLMMetrics() {
    const metrics = await this.llmRouter.getMetrics();
    const metricsArray = Array.from(metrics.entries()).map(([provider, data]) => ({
      provider,
      ...data,
    }));
    
    return {
      providers: metricsArray,
      config: this.llmRouter.getConfig(),
    };
  }

  /**
   * Get LLM Router configuration
   */
  @Get('llm/config')
  async getLLMConfig() {
    return this.llmRouter.getConfig();
  }

  /**
   * Generate AI image from prompt
   */
  @Post('image/generate')
  async generateImage(
    @Body() body: {
      prompt: string;
      negativePrompt?: string;
      provider?: string;
      style?: string;
      size?: string;
      quality?: string;
      stylePresetId?: string;
    },
  ) {
    return this.imageGenerator.generateImage({
      prompt: body.prompt,
      negativePrompt: body.negativePrompt,
      provider: body.provider as any,
      style: body.style as any,
      size: body.size as any,
      quality: body.quality as any,
      metadata: {
        stylePresetId: body.stylePresetId,
      },
    });
  }

  /**
   * Generate image for social media content
   */
  @Post('image/generate-content')
  async generateContentImage(
    @Body() body: {
      topic: string;
      platform: string;
      style?: string;
    },
  ) {
    return this.imageGenerator.generateContentImage(
      body.topic,
      body.platform,
      body.style,
    );
  }

  /**
   * Get available image style presets
   */
  @Get('image/style-presets')
  async getStylePresets() {
    return this.imageGenerator.getStylePresets();
  }

  /**
   * Get specific style preset
   */
  @Get('image/style-preset/:id')
  async getStylePreset(@Query('id') id: string) {
    const preset = this.imageGenerator.getStylePreset(id);
    if (!preset) {
      throw new Error(`Style preset not found: ${id}`);
    }
    return preset;
  }

  /**
   * Get image generator metrics
   */
  @Get('image/metrics')
  async getImageMetrics() {
    const metrics = await this.imageGenerator.getMetrics();
    const metricsArray = Array.from(metrics.entries()).map(([provider, data]) => ({
      provider,
      ...data,
    }));
    
    return { providers: metricsArray };
  }

  /**
   * Analyze content quality
   */
  @Post('quality/analyze')
  async analyzeQuality(
    @Body() body: {
      content: string;
      contentType?: string;
      platform?: string;
      targetAudience?: string[];
      existingHashtags?: string[];
      includeEngagementPrediction?: boolean;
      includePlatformOptimization?: boolean;
      includeAIInsights?: boolean;
    },
  ) {
    return this.qualityAnalyzer.analyzeContent({
      content: body.content,
      contentType: body.contentType as any,
      platform: body.platform as any,
      targetAudience: body.targetAudience,
      existingHashtags: body.existingHashtags,
      includeEngagementPrediction: body.includeEngagementPrediction,
      includePlatformOptimization: body.includePlatformOptimization,
      includeAIInsights: body.includeAIInsights,
    });
  }

  /**
   * Analyze readability only
   */
  @Post('quality/readability')
  async analyzeReadability(@Body() body: { content: string }) {
    return this.qualityAnalyzer.analyzeReadability(body.content);
  }

  /**
   * Analyze sentiment (Quality Analyzer integration)
   */
  @Post('quality/sentiment')
  async analyzeContentSentiment(@Body() body: { content: string }) {
    return this.qualityAnalyzer.analyzeSentiment(body.content);
  }

  /**
   * Predict engagement for platform
   */
  @Post('quality/engagement')
  async predictEngagement(
    @Body() body: {
      content: string;
      platform: string;
      historicalData?: any;
    },
  ) {
    return this.qualityAnalyzer.predictEngagement(
      body.content,
      body.platform as any,
      body.historicalData,
    );
  }

  /**
   * Optimize content for specific platform
   */
  @Post('quality/optimize')
  async optimizeForPlatform(
    @Body() body: {
      content: string;
      platform: string;
    },
  ) {
    return this.qualityAnalyzer.optimizeForPlatform(
      body.content,
      body.platform as any,
    );
  }

  /**
   * Get improvement suggestions for analyzed content
   */
  @Post('quality/suggestions')
  async getImprovementSuggestions(@Body() analysis: any) {
    return this.qualityAnalyzer.getImprovementSuggestions(analysis);
  }

  /**
   * Create new A/B test experiment
   */
  @Post('ab-test/experiments')
  async createExperiment(
    @Body() body: {
      userId: string;
      name: string;
      description: string;
      goal: string;
      primaryMetric: string;
      secondaryMetrics?: string[];
      variationType: string;
      platform: string;
      baseContent: string;
      numberOfVariants: number;
      duration?: { days?: number; endDate?: Date };
      autoGenerateVariants?: boolean;
    },
  ) {
    return this.abTesting.createExperiment(body.userId, body as any);
  }

  /**
   * List experiments for user
   */
  @Get('ab-test/experiments')
  async listExperiments(
    @Query('userId') userId: string,
    @Query('status') status?: string,
    @Query('platform') platform?: string,
  ) {
    return this.abTesting.listExperiments(userId, { status: status as any, platform });
  }

  /**
   * Get experiment by ID
   */
  @Get('ab-test/experiments/:id')
  async getExperiment(@Param('id') id: string) {
    return this.abTesting.getExperiment(id);
  }

  /**
   * Start experiment
   */
  @Patch('ab-test/experiments/:id/start')
  async startExperiment(@Param('id') id: string) {
    return this.abTesting.startExperiment(id);
  }

  /**
   * Pause experiment
   */
  @Patch('ab-test/experiments/:id/pause')
  async pauseExperiment(@Param('id') id: string) {
    return this.abTesting.pauseExperiment(id);
  }

  /**
   * Resume experiment
   */
  @Patch('ab-test/experiments/:id/resume')
  async resumeExperiment(@Param('id') id: string) {
    return this.abTesting.resumeExperiment(id);
  }

  /**
   * Stop experiment
   */
  @Patch('ab-test/experiments/:id/stop')
  async stopExperiment(@Param('id') id: string) {
    return this.abTesting.stopExperiment(id);
  }

  /**
   * Record metrics for variant
   */
  @Post('ab-test/metrics')
  async recordMetrics(
    @Body() body: {
      experimentId: string;
      variantId: string;
      metrics: {
        impressions?: number;
        likes?: number;
        comments?: number;
        shares?: number;
        clicks?: number;
        reach?: number;
        conversions?: number;
      };
    },
  ) {
    return this.abTesting.recordMetrics(body);
  }

  /**
   * Analyze experiment results
   */
  @Get('ab-test/experiments/:id/analyze')
  async analyzeExperiment(@Param('id') id: string) {
    return this.abTesting.analyzeExperiment(id);
  }

  /**
   * Declare winner
   */
  @Patch('ab-test/experiments/:id/winner')
  async declareWinner(
    @Param('id') id: string,
    @Body() body: { variantId: string },
  ) {
    return this.abTesting.declareWinner(id, body.variantId);
  }

  /**
   * Generate content variants
   */
  @Post('ab-test/variants/generate')
  async generateVariants(
    @Body() body: {
      type: string;
      numVariants: number;
      baseContent: string;
      constraints?: any;
    },
  ) {
    return this.abTesting.generateVariants(body as any);
  }

  /**
   * Analyze sentiment of text with comprehensive analysis
   */
  @Post('sentiment/analyze')
  async analyzeSentiment(
    @Body() body: {
      text: string;
      options?: {
        detectSarcasm?: boolean;
        analyzeAspects?: boolean;
        detectEmojis?: boolean;
        analyzeTrend?: boolean;
        platform?: string;
      };
    },
  ) {
    return this.sentimentAnalyzer.analyzeSentiment(body);
  }

  /**
   * Get quick sentiment score (lightweight)
   */
  @Post('sentiment/quick')
  async getQuickSentiment(@Body() body: { text: string }) {
    return this.sentimentAnalyzer.getQuickSentiment(body.text);
  }

  /**
   * Detect emotions in text
   */
  @Post('sentiment/emotions')
  async detectEmotions(@Body() body: { text: string }) {
    return this.sentimentAnalyzer.detectEmotions(body.text);
  }

  /**
   * Detect sarcasm in text
   */
  @Post('sentiment/sarcasm')
  async detectSarcasm(@Body() body: { text: string }) {
    return this.sentimentAnalyzer.detectSarcasm(body.text);
  }

  /**
   * Extract aspect-based sentiment
   */
  @Post('sentiment/aspects')
  async extractAspectSentiment(
    @Body() body: { text: string; aspects?: string[] },
  ) {
    return this.sentimentAnalyzer.extractAspectSentiment(body.text, body.aspects);
  }

  /**
   * Compare sentiment between two texts
   */
  @Post('sentiment/compare')
  async compareSentiment(
    @Body() body: {
      textA: string;
      textB: string;
      options?: {
        focusAspects?: string[];
        highlightDifferences?: boolean;
      };
    },
  ) {
    return this.sentimentAnalyzer.compareSentiment(body);
  }

  /**
   * Optimize sentiment to target
   */
  @Post('sentiment/optimize')
  async optimizeSentiment(
    @Body() body: {
      text: string;
      targetPolarity: string;
      constraints?: {
        preserveTone?: boolean;
        maxChanges?: number;
        maintainLength?: boolean;
        keepKeywords?: string[];
      };
    },
  ) {
    return this.sentimentAnalyzer.optimizeSentiment(body as any);
  }

  /**
   * Batch sentiment analysis
   */
  @Post('sentiment/batch')
  async analyzeBatch(
    @Body() body: {
      texts: string[];
      options?: {
        parallel?: boolean;
        compareResults?: boolean;
      };
    },
  ) {
    return this.sentimentAnalyzer.analyzeBatch(body);
  }
}
