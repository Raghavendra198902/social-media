import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  IABTestingService,
  CreateExperimentRequest,
  Experiment,
  ExperimentStatus,
  ContentVariant,
  VariantGenerationStrategy,
  RecordMetricsRequest,
  ExperimentAnalysis,
  VariantComparison,
  MetricType,
  StatisticalSignificance,
} from '../interfaces/ab-testing.interface';
import {
  ABExperiment,
  ExperimentVariant,
  VariantMetrics,
} from '../entities/ab-experiment.entity';
import { LLMRouterService } from './llm-router.service';
import { StatisticalAnalysis } from '../utils/statistical-analysis.util';

@Injectable()
export class ABTestingService implements IABTestingService {
  private readonly logger = new Logger(ABTestingService.name);

  constructor(
    @InjectRepository(ABExperiment)
    private experimentRepo: Repository<ABExperiment>,
    @InjectRepository(ExperimentVariant)
    private variantRepo: Repository<ExperimentVariant>,
    @InjectRepository(VariantMetrics)
    private metricsRepo: Repository<VariantMetrics>,
    private llmRouter: LLMRouterService,
  ) {}

  /**
   * Create a new A/B test experiment
   */
  async createExperiment(
    userId: string,
    request: CreateExperimentRequest,
  ): Promise<Experiment> {
    this.logger.log(
      `Creating experiment: ${request.name} for user ${userId}`,
    );

    // Create experiment entity
    const experiment = this.experimentRepo.create({
      userId,
      name: request.name,
      description: request.description,
      status: ExperimentStatus.DRAFT,
      goal: request.goal,
      primaryMetric: request.primaryMetric,
      secondaryMetrics: request.secondaryMetrics || [],
      variationType: request.variationType,
      platform: request.platform,
      confidenceLevel: 0.95,
      minimumSampleSize: 100,
      minDurationDays: request.duration?.days || 7,
    });

    if (request.duration?.endDate) {
      experiment.endDate = request.duration.endDate;
    }

    const savedExperiment = await this.experimentRepo.save(experiment);

    // Generate or create variants
    let variants: ContentVariant[];
    if (request.autoGenerateVariants !== false) {
      variants = await this.generateVariants({
        type: request.variationType,
        numVariants: request.numberOfVariants,
        baseContent: request.baseContent,
      });
    } else {
      // Create control variant only
      variants = [
        {
          id: '', // Will be set by database
          experimentId: savedExperiment.id,
          name: 'Control',
          isControl: true,
          content: request.baseContent,
          variations: {},
          metadata: {
            platform: request.platform,
          },
        },
      ];
    }

    // Save variants
    const variantEntities = variants.map((v, index) =>
      this.variantRepo.create({
        experimentId: savedExperiment.id,
        name: v.name,
        isControl: v.isControl,
        content: v.content,
        headline: v.variations.headline,
        body: v.variations.body,
        cta: v.variations.cta,
        hashtags: v.variations.hashtags,
        imageUrl: v.variations.imageUrl,
        trafficAllocation: request.trafficAllocation?.variants?.[index] || 50,
        platform: request.platform,
      }),
    );

    await this.variantRepo.save(variantEntities);

    // Load full experiment with variants
    return this.getExperiment(savedExperiment.id);
  }

  /**
   * Generate content variants using AI
   */
  async generateVariants(
    strategy: VariantGenerationStrategy,
  ): Promise<ContentVariant[]> {
    this.logger.log(
      `Generating ${strategy.numVariants} variants of type ${strategy.type}`,
    );

    const variants: ContentVariant[] = [];

    // Control variant (original)
    variants.push({
      id: '',
      experimentId: '',
      name: 'Control',
      isControl: true,
      content: strategy.baseContent,
      variations: {},
      metadata: {},
    });

    // Generate test variants using AI
    for (let i = 1; i <= strategy.numVariants - 1; i++) {
      const variant = await this.generateSingleVariant(strategy, i);
      variants.push(variant);
    }

    return variants;
  }

  /**
   * Generate a single variant using AI
   */
  private async generateSingleVariant(
    strategy: VariantGenerationStrategy,
    variantNumber: number,
  ): Promise<ContentVariant> {
    try {
      const prompt = this.buildVariantGenerationPrompt(strategy, variantNumber);

      const response = await this.llmRouter.generateCompletion({
        prompt,
        maxTokens: 500,
        temperature: 0.8,
      });

      const content = response.content.trim();

      // Parse variations based on type
      const variations = this.parseVariations(content, strategy.type);

      return {
        id: '',
        experimentId: '',
        name: `Variant ${variantNumber}`,
        isControl: false,
        content,
        variations,
        metadata: {},
      };
    } catch (error) {
      this.logger.warn(
        `Failed to generate variant ${variantNumber}: ${error.message}`,
      );
      // Return a simple variation as fallback
      return {
        id: '',
        experimentId: '',
        name: `Variant ${variantNumber}`,
        isControl: false,
        content: strategy.baseContent,
        variations: {},
        metadata: {},
      };
    }
  }

  /**
   * Build prompt for variant generation
   */
  private buildVariantGenerationPrompt(
    strategy: VariantGenerationStrategy,
    variantNumber: number,
  ): string {
    const basePrompt = `Generate a variation of the following content for A/B testing.

Original Content: "${strategy.baseContent}"

Variation Type: ${strategy.type}
Variant Number: ${variantNumber}

Requirements:
- Create a unique variation that tests a different approach
- Keep the core message but change the ${strategy.type}
- Make it compelling and engaging
${strategy.constraints?.maxLength ? `- Maximum length: ${strategy.constraints.maxLength} characters` : ''}
${strategy.constraints?.tone ? `- Tone: ${strategy.constraints.tone}` : ''}
${strategy.constraints?.includeKeywords ? `- Include keywords: ${strategy.constraints.includeKeywords.join(', ')}` : ''}

Return only the new content variation, without explanations.`;

    return basePrompt;
  }

  /**
   * Parse AI-generated content into variations
   */
  private parseVariations(content: string, type: string): any {
    // Simple parsing - in production, this would be more sophisticated
    return {
      [type]: content,
    };
  }

  /**
   * Start an experiment
   */
  async startExperiment(experimentId: string): Promise<Experiment> {
    const experiment = await this.experimentRepo.findOne({
      where: { id: experimentId },
    });

    if (!experiment) {
      throw new NotFoundException(`Experiment ${experimentId} not found`);
    }

    experiment.status = ExperimentStatus.RUNNING;
    experiment.startedAt = new Date();
    experiment.startDate = new Date();

    await this.experimentRepo.save(experiment);

    this.logger.log(`Started experiment: ${experimentId}`);
    return this.getExperiment(experimentId);
  }

  /**
   * Pause an experiment
   */
  async pauseExperiment(experimentId: string): Promise<Experiment> {
    const experiment = await this.experimentRepo.findOne({
      where: { id: experimentId },
    });

    if (!experiment) {
      throw new NotFoundException(`Experiment ${experimentId} not found`);
    }

    experiment.status = ExperimentStatus.PAUSED;
    await this.experimentRepo.save(experiment);

    this.logger.log(`Paused experiment: ${experimentId}`);
    return this.getExperiment(experimentId);
  }

  /**
   * Resume an experiment
   */
  async resumeExperiment(experimentId: string): Promise<Experiment> {
    const experiment = await this.experimentRepo.findOne({
      where: { id: experimentId },
    });

    if (!experiment) {
      throw new NotFoundException(`Experiment ${experimentId} not found`);
    }

    experiment.status = ExperimentStatus.RUNNING;
    await this.experimentRepo.save(experiment);

    this.logger.log(`Resumed experiment: ${experimentId}`);
    return this.getExperiment(experimentId);
  }

  /**
   * Stop an experiment
   */
  async stopExperiment(experimentId: string): Promise<Experiment> {
    const experiment = await this.experimentRepo.findOne({
      where: { id: experimentId },
    });

    if (!experiment) {
      throw new NotFoundException(`Experiment ${experimentId} not found`);
    }

    experiment.status = ExperimentStatus.COMPLETED;
    experiment.completedAt = new Date();
    await this.experimentRepo.save(experiment);

    this.logger.log(`Stopped experiment: ${experimentId}`);
    return this.getExperiment(experimentId);
  }

  /**
   * Record metrics for a variant
   */
  async recordMetrics(request: RecordMetricsRequest): Promise<void> {
    const variant = await this.variantRepo.findOne({
      where: { id: request.variantId },
    });

    if (!variant) {
      throw new NotFoundException(`Variant ${request.variantId} not found`);
    }

    // Calculate rates
    const impressions = request.metrics.impressions || 0;
    const engagements =
      (request.metrics.likes || 0) +
      (request.metrics.comments || 0) +
      (request.metrics.shares || 0);

    const engagementRate =
      impressions > 0 ? (engagements / impressions) * 100 : 0;
    const conversionRate =
      impressions > 0
        ? ((request.metrics.conversions || 0) / impressions) * 100
        : 0;

    const metrics = this.metricsRepo.create({
      variantId: request.variantId,
      impressions: request.metrics.impressions || 0,
      likes: request.metrics.likes || 0,
      comments: request.metrics.comments || 0,
      shares: request.metrics.shares || 0,
      clicks: request.metrics.clicks || 0,
      reach: request.metrics.reach || 0,
      conversions: request.metrics.conversions || 0,
      engagementRate,
      conversionRate,
    });

    await this.metricsRepo.save(metrics);

    this.logger.log(`Recorded metrics for variant: ${request.variantId}`);
  }

  /**
   * Analyze experiment results
   */
  async analyzeExperiment(experimentId: string): Promise<ExperimentAnalysis> {
    const experiment = await this.experimentRepo.findOne({
      where: { id: experimentId },
      relations: ['variants', 'variants.metrics'],
    });

    if (!experiment) {
      throw new NotFoundException(`Experiment ${experimentId} not found`);
    }

    // Calculate progress
    const progress = this.calculateProgress(experiment);

    // Find current leader
    const currentLeader = await this.findCurrentLeader(experiment);

    // Generate comparisons
    const comparisons = await this.generateComparisons(experiment);

    // Generate recommendations
    const recommendations = this.generateRecommendations(
      experiment,
      progress,
      comparisons,
    );

    // Generate insights
    const insights = this.generateInsights(experiment, comparisons);

    return {
      experimentId,
      status: experiment.status as ExperimentStatus,
      progress,
      currentLeader,
      comparisons,
      recommendations,
      insights,
    };
  }

  /**
   * Calculate experiment progress
   */
  private calculateProgress(experiment: ABExperiment): any {
    const now = new Date();
    const start = experiment.startedAt || experiment.createdAt;
    const daysElapsed = Math.floor(
      (now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
    );
    const minDays = experiment.minDurationDays || 7;
    const daysRemaining = Math.max(0, minDays - daysElapsed);
    const completionPercentage = Math.min(100, (daysElapsed / minDays) * 100);

    // Calculate total sample size
    const totalImpressions = experiment.variants.reduce((sum, v) => {
      const latestMetrics = v.metrics[v.metrics.length - 1];
      return sum + (latestMetrics?.impressions || 0);
    }, 0);

    const requiredSample = experiment.minimumSampleSize || 100;
    const sampleProgress = (totalImpressions / requiredSample) * 100;

    return {
      completionPercentage,
      daysRemaining,
      sampleSizeProgress: {
        current: totalImpressions,
        required: requiredSample,
        percentage: Math.min(100, sampleProgress),
      },
    };
  }

  /**
   * Find current leading variant
   */
  private async findCurrentLeader(experiment: ABExperiment): Promise<any> {
    const controlVariant = experiment.variants.find((v) => v.isControl);
    if (!controlVariant) {
      return {
        variantId: '',
        variantName: 'None',
        improvement: 0,
        confidence: 0,
      };
    }

    const controlMetrics = this.getAggregatedMetrics(controlVariant);
    let bestVariant = controlVariant;
    let bestImprovement = 0;
    let bestConfidence = 0;

    for (const variant of experiment.variants) {
      if (variant.isControl) continue;

      const variantMetrics = this.getAggregatedMetrics(variant);
      const comparison = await this.compareVariants(
        experiment.id,
        controlVariant.id,
        variant.id,
        experiment.primaryMetric as MetricType,
      );

      if (
        comparison.improvement > bestImprovement &&
        comparison.significance.isSignificant
      ) {
        bestVariant = variant;
        bestImprovement = comparison.improvement;
        bestConfidence = comparison.significance.confidenceLevel;
      }
    }

    return {
      variantId: bestVariant.id,
      variantName: bestVariant.name,
      improvement: bestImprovement,
      confidence: bestConfidence,
    };
  }

  /**
   * Generate variant comparisons
   */
  private async generateComparisons(
    experiment: ABExperiment,
  ): Promise<VariantComparison[]> {
    const comparisons: VariantComparison[] = [];
    const controlVariant = experiment.variants.find((v) => v.isControl);

    if (!controlVariant) return comparisons;

    for (const variant of experiment.variants) {
      if (variant.isControl) continue;

      const comparison = await this.compareVariants(
        experiment.id,
        controlVariant.id,
        variant.id,
        experiment.primaryMetric as MetricType,
      );

      comparisons.push(comparison);
    }

    return comparisons;
  }

  /**
   * Compare two variants statistically
   */
  async compareVariants(
    experimentId: string,
    controlVariantId: string,
    testVariantId: string,
    metric: MetricType,
  ): Promise<VariantComparison> {
    const controlVariant = await this.variantRepo.findOne({
      where: { id: controlVariantId },
      relations: ['metrics'],
    });

    const testVariant = await this.variantRepo.findOne({
      where: { id: testVariantId },
      relations: ['metrics'],
    });

    if (!controlVariant || !testVariant) {
      throw new NotFoundException('Variants not found');
    }

    const controlMetrics = this.getAggregatedMetrics(controlVariant);
    const testMetrics = this.getAggregatedMetrics(testVariant);

    const controlValue = this.getMetricValue(controlMetrics, metric);
    const testValue = this.getMetricValue(testMetrics, metric);

    const improvement = StatisticalAnalysis.percentageImprovement(
      controlValue,
      testValue,
    );

    // Perform statistical test
    const significance = this.calculateSignificance(
      controlMetrics,
      testMetrics,
      metric,
    );

    const winner = significance.isSignificant
      ? testValue > controlValue
        ? 'variant'
        : 'control'
      : 'inconclusive';

    return {
      controlVariantId,
      testVariantId,
      metric,
      controlValue,
      testValue,
      improvement,
      significance,
      winner: winner as 'control' | 'variant' | 'inconclusive',
    };
  }

  /**
   * Calculate statistical significance
   */
  private calculateSignificance(
    controlMetrics: any,
    testMetrics: any,
    metric: MetricType,
  ): StatisticalSignificance {
    const controlImpressions = controlMetrics.impressions;
    const testImpressions = testMetrics.impressions;

    // For rate-based metrics, use z-test
    if (
      metric === MetricType.ENGAGEMENT_RATE ||
      metric === MetricType.CONVERSION_RATE
    ) {
      const controlEngagements =
        controlMetrics.likes + controlMetrics.comments + controlMetrics.shares;
      const testEngagements =
        testMetrics.likes + testMetrics.comments + testMetrics.shares;

      const result = StatisticalAnalysis.zTestProportions(
        controlEngagements,
        controlImpressions,
        testEngagements,
        testImpressions,
        0.95,
      );

      const effect =
        result.zScore > 0
          ? 'positive'
          : result.zScore < 0
            ? 'negative'
            : 'neutral';
      const effectSize = Math.abs(
        (testEngagements / testImpressions - controlEngagements / controlImpressions) * 100,
      );

      return {
        isSignificant: result.isSignificant,
        confidenceLevel: result.confidenceLevel,
        pValue: result.pValue,
        effect: effect as 'positive' | 'negative' | 'neutral',
        effectSize,
        sampleSize: {
          control: controlImpressions,
          variant: testImpressions,
        },
      };
    }

    // Default to basic comparison
    return {
      isSignificant: false,
      confidenceLevel: 0,
      pValue: 1,
      effect: 'neutral',
      effectSize: 0,
      sampleSize: {
        control: controlImpressions,
        variant: testImpressions,
      },
    };
  }

  /**
   * Get aggregated metrics for a variant
   */
  private getAggregatedMetrics(variant: ExperimentVariant): any {
    const latestMetrics = variant.metrics[variant.metrics.length - 1];
    return latestMetrics || {
      impressions: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      clicks: 0,
      reach: 0,
      engagementRate: 0,
      conversionRate: 0,
    };
  }

  /**
   * Get specific metric value
   */
  private getMetricValue(metrics: any, metricType: MetricType): number {
    switch (metricType) {
      case MetricType.LIKES:
        return metrics.likes;
      case MetricType.COMMENTS:
        return metrics.comments;
      case MetricType.SHARES:
        return metrics.shares;
      case MetricType.CLICKS:
        return metrics.clicks;
      case MetricType.REACH:
        return metrics.reach;
      case MetricType.ENGAGEMENT_RATE:
        return metrics.engagementRate;
      case MetricType.CONVERSION_RATE:
        return metrics.conversionRate;
      default:
        return 0;
    }
  }

  /**
   * Generate recommendations
   */
  private generateRecommendations(
    experiment: ABExperiment,
    progress: any,
    comparisons: VariantComparison[],
  ): any {
    // Check if experiment should continue
    if (progress.sampleSizeProgress.percentage < 100) {
      return {
        action: 'continue' as const,
        reason: 'Not enough data collected yet',
        confidence: progress.sampleSizeProgress.percentage / 100,
      };
    }

    // Check for clear winner
    const significantWinner = comparisons.find(
      (c) => c.significance.isSignificant && c.winner === 'variant',
    );

    if (significantWinner) {
      return {
        action: 'declare_winner' as const,
        reason: `Variant shows ${significantWinner.improvement.toFixed(1)}% improvement with high confidence`,
        confidence: significantWinner.significance.confidenceLevel,
      };
    }

    if (progress.completionPercentage >= 100) {
      return {
        action: 'stop_early' as const,
        reason: 'Experiment completed with no clear winner',
        confidence: 0.5,
      };
    }

    return {
      action: 'continue' as const,
      reason: 'Continue collecting data',
      confidence: 0.7,
    };
  }

  /**
   * Generate insights
   */
  private generateInsights(
    experiment: ABExperiment,
    comparisons: VariantComparison[],
  ): string[] {
    const insights: string[] = [];

    for (const comparison of comparisons) {
      if (comparison.significance.isSignificant) {
        insights.push(
          `Variant showed ${Math.abs(comparison.improvement).toFixed(1)}% ${comparison.improvement > 0 ? 'improvement' : 'decline'} in ${comparison.metric}`,
        );
      }
    }

    if (insights.length === 0) {
      insights.push('No statistically significant differences detected yet');
    }

    return insights;
  }

  /**
   * Get experiment by ID
   */
  async getExperiment(experimentId: string): Promise<Experiment> {
    const experiment = await this.experimentRepo.findOne({
      where: { id: experimentId },
      relations: ['variants', 'variants.metrics'],
    });

    if (!experiment) {
      throw new NotFoundException(`Experiment ${experimentId} not found`);
    }

    return this.mapToExperiment(experiment);
  }

  /**
   * List experiments for user
   */
  async listExperiments(
    userId: string,
    filters?: { status?: ExperimentStatus; platform?: string },
  ): Promise<Experiment[]> {
    const query = this.experimentRepo
      .createQueryBuilder('experiment')
      .where('experiment.userId = :userId', { userId })
      .leftJoinAndSelect('experiment.variants', 'variants')
      .leftJoinAndSelect('variants.metrics', 'metrics');

    if (filters?.status) {
      query.andWhere('experiment.status = :status', { status: filters.status });
    }

    if (filters?.platform) {
      query.andWhere('experiment.platform = :platform', {
        platform: filters.platform,
      });
    }

    const experiments = await query.getMany();
    return experiments.map((e) => this.mapToExperiment(e));
  }

  /**
   * Declare winner
   */
  async declareWinner(
    experimentId: string,
    variantId: string,
  ): Promise<Experiment> {
    const experiment = await this.experimentRepo.findOne({
      where: { id: experimentId },
      relations: ['variants', 'variants.metrics'],
    });

    if (!experiment) {
      throw new NotFoundException(`Experiment ${experimentId} not found`);
    }

    const winner = experiment.variants.find((v) => v.id === variantId);
    if (!winner) {
      throw new NotFoundException(`Variant ${variantId} not found`);
    }

    const controlVariant = experiment.variants.find((v) => v.isControl);
    if (controlVariant) {
      const comparison = await this.compareVariants(
        experimentId,
        controlVariant.id,
        variantId,
        experiment.primaryMetric as MetricType,
      );

      experiment.winnerVariantId = variantId;
      experiment.winnerImprovement = comparison.improvement;
      experiment.winnerConfidence = comparison.significance.confidenceLevel;
    }

    experiment.status = ExperimentStatus.COMPLETED;
    experiment.completedAt = new Date();

    await this.experimentRepo.save(experiment);

    this.logger.log(
      `Declared winner for experiment ${experimentId}: ${variantId}`,
    );
    return this.getExperiment(experimentId);
  }

  /**
   * Map entity to interface
   */
  private mapToExperiment(entity: ABExperiment): Experiment {
    const metricsMap = new Map();

    entity.variants.forEach((variant) => {
      metricsMap.set(variant.id, variant.metrics);
    });

    return {
      id: entity.id,
      userId: entity.userId,
      status: entity.status as ExperimentStatus,
      config: {
        name: entity.name,
        description: entity.description,
        goal: entity.goal as any,
        primaryMetric: entity.primaryMetric as MetricType,
        secondaryMetrics: (entity.secondaryMetrics || []).map(
          (m) => m as MetricType,
        ),
        variationType: entity.variationType as any,
        platform: entity.platform,
        duration: {
          startDate: entity.startDate,
          endDate: entity.endDate,
          minDuration: entity.minDurationDays,
        },
        trafficAllocation: {
          control: 50,
          variants: entity.variants.map((v) => v.trafficAllocation),
        },
        confidenceLevel: entity.confidenceLevel,
        minimumSampleSize: entity.minimumSampleSize,
      },
      variants: entity.variants.map((v) => ({
        id: v.id,
        experimentId: v.experimentId,
        name: v.name,
        isControl: v.isControl,
        content: v.content,
        variations: {
          headline: v.headline,
          body: v.body,
          cta: v.cta,
          hashtags: v.hashtags,
          imageUrl: v.imageUrl,
        },
        metadata: {
          platform: v.platform,
          scheduledTime: v.scheduledTime,
          targetAudience: v.targetAudience,
        },
      })),
      metrics: metricsMap,
      winner: entity.winnerVariantId
        ? {
            variantId: entity.winnerVariantId,
            improvement: entity.winnerImprovement,
            confidence: entity.winnerConfidence,
          }
        : undefined,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      startedAt: entity.startedAt,
      completedAt: entity.completedAt,
    };
  }
}
