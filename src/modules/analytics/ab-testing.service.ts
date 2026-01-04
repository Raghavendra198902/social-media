import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ABTest, ABTestResult } from './ab-test.entity';

interface CreateABTestDto {
  name: string;
  description?: string;
  platform: string;
  variantA: {
    contentTone?: string;
    useEmojis?: boolean;
    hashtagCount?: number;
    contentLength?: string;
  };
  variantB: {
    contentTone?: string;
    useEmojis?: boolean;
    hashtagCount?: number;
    contentLength?: string;
  };
}

@Injectable()
export class ABTestingService {
  private readonly logger = new Logger(ABTestingService.name);

  constructor(
    @InjectRepository(ABTest)
    private readonly abTestRepository: Repository<ABTest>,
    @InjectRepository(ABTestResult)
    private readonly abTestResultRepository: Repository<ABTestResult>,
  ) {}

  async createTest(userId: string, createDto: CreateABTestDto): Promise<ABTest> {
    const test = this.abTestRepository.create({
      userId,
      name: createDto.name,
      description: createDto.description,
      platform: createDto.platform,
      variantA: createDto.variantA,
      variantB: createDto.variantB,
      status: 'active',
      startedAt: new Date(),
    });

    return this.abTestRepository.save(test);
  }

  async getTests(userId: string): Promise<ABTest[]> {
    return this.abTestRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async getTest(testId: string, userId: string): Promise<ABTest> {
    const test = await this.abTestRepository.findOne({
      where: { id: testId, userId },
    });

    if (!test) {
      throw new NotFoundException('A/B test not found');
    }

    return test;
  }

  async getActiveTests(userId: string): Promise<ABTest[]> {
    return this.abTestRepository.find({
      where: { userId, status: 'active' },
    });
  }

  async selectVariant(testId: string): Promise<{ variant: string; config: any }> {
    const test = await this.abTestRepository.findOne({
      where: { id: testId, status: 'active' },
    });

    if (!test) {
      throw new NotFoundException('Active A/B test not found');
    }

    // Simple 50/50 split for now
    // Can be enhanced with Thompson Sampling or UCB algorithm
    const variant = Math.random() < 0.5 ? 'A' : 'B';
    const config = variant === 'A' ? test.variantA : test.variantB;

    this.logger.log(`Selected variant ${variant} for test ${testId}`);

    return { variant, config };
  }

  async recordResult(
    testId: string,
    variant: string,
    content: string,
    postId: string,
  ): Promise<ABTestResult> {
    const result = this.abTestResultRepository.create({
      testId,
      variant,
      content,
      postId,
      publishedAt: new Date(),
    });

    return this.abTestResultRepository.save(result);
  }

  async updateMetrics(
    resultId: string,
    metrics: {
      views?: number;
      likes?: number;
      comments?: number;
      shares?: number;
    },
  ): Promise<void> {
    const result = await this.abTestResultRepository.findOne({
      where: { id: resultId },
    });

    if (!result) {
      throw new NotFoundException('A/B test result not found');
    }

    Object.assign(result, metrics);
    result.engagementRate = this.calculateEngagementRate(result);

    await this.abTestResultRepository.save(result);

    // Update test aggregates
    await this.updateTestAggregates(result.testId);
  }

  private calculateEngagementRate(result: ABTestResult): number {
    if (result.views === 0) return 0;
    const totalEngagements = result.likes + result.comments + result.shares;
    return (totalEngagements / result.views) * 100;
  }

  private async updateTestAggregates(testId: string): Promise<void> {
    const results = await this.abTestResultRepository.find({
      where: { testId },
    });

    const variantAResults = results.filter(r => r.variant === 'A');
    const variantBResults = results.filter(r => r.variant === 'B');

    const test = await this.abTestRepository.findOne({
      where: { id: testId },
    });

    if (!test) return;

    // Update counts
    test.variantAViews = variantAResults.reduce((sum, r) => sum + r.views, 0);
    test.variantBViews = variantBResults.reduce((sum, r) => sum + r.views, 0);

    test.variantAEngagements = variantAResults.reduce(
      (sum, r) => sum + r.likes + r.comments + r.shares,
      0,
    );
    test.variantBEngagements = variantBResults.reduce(
      (sum, r) => sum + r.likes + r.comments + r.shares,
      0,
    );

    // Calculate rates
    test.variantARate =
      test.variantAViews > 0
        ? (test.variantAEngagements / test.variantAViews) * 100
        : 0;
    test.variantBRate =
      test.variantBViews > 0
        ? (test.variantBEngagements / test.variantBViews) * 100
        : 0;

    // Determine statistical significance
    const significance = this.calculateStatisticalSignificance(
      test.variantAEngagements,
      test.variantAViews,
      test.variantBEngagements,
      test.variantBViews,
    );

    test.confidenceLevel = significance.confidence;

    // Declare winner if statistically significant (95% confidence)
    if (significance.confidence >= 0.95) {
      if (test.variantARate > test.variantBRate) {
        test.winningVariant = 'A';
      } else if (test.variantBRate > test.variantARate) {
        test.winningVariant = 'B';
      }

      if (test.winningVariant) {
        test.status = 'completed';
        test.completedAt = new Date();
        this.logger.log(`Test ${testId} completed. Winner: Variant ${test.winningVariant}`);
      }
    }

    await this.abTestRepository.save(test);
  }

  private calculateStatisticalSignificance(
    conversionsA: number,
    viewsA: number,
    conversionsB: number,
    viewsB: number,
  ): { confidence: number; pValue: number } {
    // Simple z-test for proportions
    if (viewsA === 0 || viewsB === 0) {
      return { confidence: 0, pValue: 1 };
    }

    const p1 = conversionsA / viewsA;
    const p2 = conversionsB / viewsB;
    const pPool = (conversionsA + conversionsB) / (viewsA + viewsB);

    const se = Math.sqrt(pPool * (1 - pPool) * (1 / viewsA + 1 / viewsB));

    if (se === 0) {
      return { confidence: 0, pValue: 1 };
    }

    const zScore = Math.abs(p1 - p2) / se;

    // Approximate p-value from z-score
    const pValue = 2 * (1 - this.normalCDF(Math.abs(zScore)));
    const confidence = 1 - pValue;

    return { confidence, pValue };
  }

  private normalCDF(x: number): number {
    // Approximation of standard normal CDF
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989423 * Math.exp((-x * x) / 2);
    const probability =
      d *
      t *
      (0.3193815 +
        t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));

    return x > 0 ? 1 - probability : probability;
  }

  async pauseTest(testId: string, userId: string): Promise<ABTest> {
    const test = await this.getTest(testId, userId);
    test.status = 'paused';
    return this.abTestRepository.save(test);
  }

  async resumeTest(testId: string, userId: string): Promise<ABTest> {
    const test = await this.getTest(testId, userId);
    test.status = 'active';
    return this.abTestRepository.save(test);
  }

  async deleteTest(testId: string, userId: string): Promise<void> {
    const test = await this.getTest(testId, userId);
    await this.abTestRepository.delete(test.id);
  }

  async getTestResults(testId: string, userId: string): Promise<any> {
    const test = await this.getTest(testId, userId);
    const results = await this.abTestResultRepository.find({
      where: { testId },
      order: { publishedAt: 'DESC' },
    });

    return {
      test: {
        id: test.id,
        name: test.name,
        status: test.status,
        winningVariant: test.winningVariant,
        confidenceLevel: test.confidenceLevel,
      },
      variantA: {
        config: test.variantA,
        views: test.variantAViews,
        engagements: test.variantAEngagements,
        rate: test.variantARate,
        results: results.filter(r => r.variant === 'A'),
      },
      variantB: {
        config: test.variantB,
        views: test.variantBViews,
        engagements: test.variantBEngagements,
        rate: test.variantBRate,
        results: results.filter(r => r.variant === 'B'),
      },
    };
  }
}
