import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { Content } from '../../content/content.entity';
import { LLMRouterService } from '../../ai/services/llm-router.service';
import {
  IPerformanceAnalyticsService,
  AnalyzePerformanceRequest,
  PredictEngagementRequest,
  GetRecommendationsRequest,
  ComparePerformanceRequest,
  AnalyzeTrendsRequest,
  OptimalTimingRequest,
  ComprehensivePerformanceAnalysis,
  EngagementPrediction,
  ContentRecommendation,
  ContentTrends,
  OptimalPostingTime,
  PerformanceComparison,
  AudienceInsights,
  PerformanceForecast,
  PerformanceScore,
  HistoricalPerformance,
  TrendAnalysis,
  MetricValue,
  EngagementMetrics,
  PerformanceMetric,
  TrendDirection,
  PerformanceTier,
  ContentCategory,
  TimeWindow,
  PredictionConfidence,
} from '../interfaces/performance-analytics.interface';

@Injectable()
export class PerformanceAnalyticsService
  implements IPerformanceAnalyticsService
{
  private readonly logger = new Logger(PerformanceAnalyticsService.name);

  constructor(
    @InjectRepository(Content)
    private readonly contentRepository: Repository<Content>,
    private readonly llmRouter: LLMRouterService,
  ) {}

  // ============================================================================
  // PUBLIC METHODS
  // ============================================================================

  async analyzePerformance(
    userId: string,
    request: AnalyzePerformanceRequest,
  ): Promise<ComprehensivePerformanceAnalysis> {
    const startTime = Date.now();
    const timeWindow = request.timeWindow || TimeWindow.LAST_30_DAYS;

    // Fetch historical data
    const posts = await this.fetchUserPosts(userId, timeWindow);

    // Run analyses in parallel
    const [
      overallScore,
      historical,
      trends,
      predictions,
      forecast,
      recommendations,
      audience,
      optimalTiming,
    ] = await Promise.all([
      this.calculateOverallScore(posts),
      this.analyzeHistoricalPerformance(posts, timeWindow),
      this.analyzeTrendsInternal(posts, request.metrics),
      this.predictNextPostEngagement(userId, posts),
      this.generateForecastInternal(posts, timeWindow),
      this.generateRecommendationsInternal(userId, posts),
      this.analyzeAudience(posts),
      this.calculateOptimalTiming(posts),
    ]);

    const processingTime = Date.now() - startTime;

    return {
      summary: {
        overallScore,
        totalPosts: posts.length,
        timeWindow,
        generatedAt: new Date(),
      },
      historical,
      trends,
      predictions,
      forecast,
      recommendations,
      audience,
      optimalTiming,
      processingTime,
    };
  }

  async predictEngagement(
    userId: string,
    request: PredictEngagementRequest,
  ): Promise<EngagementPrediction> {
    const posts = await this.fetchUserPosts(userId, TimeWindow.LAST_90_DAYS);

    // Calculate baseline metrics from historical data
    const baselineEngagement = this.calculateAverageEngagement(posts);
    const factors = await this.analyzeEngagementFactors(request, posts);

    // Calculate prediction multiplier based on factors
    let multiplier = 1.0;
    let confidenceScore = 0.7; // Base confidence

    factors.forEach((factor) => {
      multiplier += factor.impact * factor.weight;
      confidenceScore += factor.weight * 0.05; // Boost confidence with more factors
    });

    multiplier = Math.max(0.1, Math.min(5.0, multiplier)); // Bound between 0.1x and 5x
    confidenceScore = Math.min(0.95, confidenceScore);

    const predictedEngagements = Math.round(
      baselineEngagement.totalEngagements * multiplier,
    );
    const predictedReach = Math.round(baselineEngagement.reach * multiplier);
    const predictedEngagementRate =
      baselineEngagement.engagementRate * multiplier;

    // Break down predictions
    const breakdown = {
      likes: {
        predicted: Math.round(baselineEngagement.likes * multiplier),
        confidence: confidenceScore,
      },
      comments: {
        predicted: Math.round(baselineEngagement.comments * multiplier),
        confidence: confidenceScore * 0.9, // Comments harder to predict
      },
      shares: {
        predicted: Math.round(baselineEngagement.shares * multiplier),
        confidence: confidenceScore * 0.85, // Shares even harder
      },
      saves: {
        predicted: Math.round(baselineEngagement.saves * multiplier),
        confidence: confidenceScore * 0.9,
      },
    };

    // Identify risks and opportunities
    const riskFactors: string[] = [];
    const opportunities: string[] = [];

    factors.forEach((factor) => {
      if (factor.impact < -0.1) {
        riskFactors.push(`${factor.factor}: ${factor.reasoning}`);
      } else if (factor.impact > 0.1) {
        opportunities.push(`${factor.factor}: ${factor.reasoning}`);
      }
    });

    // Compare to average
    const comparisonToAverage = [
      {
        metric: 'Engagement Rate',
        predicted: predictedEngagementRate,
        average: baselineEngagement.engagementRate,
        percentageDiff:
          ((predictedEngagementRate - baselineEngagement.engagementRate) /
            baselineEngagement.engagementRate) *
          100,
      },
      {
        metric: 'Total Engagements',
        predicted: predictedEngagements,
        average: baselineEngagement.totalEngagements,
        percentageDiff:
          ((predictedEngagements - baselineEngagement.totalEngagements) /
            baselineEngagement.totalEngagements) *
          100,
      },
    ];

    return {
      predictedEngagements,
      predictedEngagementRate,
      predictedReach,
      confidence: this.scoreToConfidence(confidenceScore),
      confidenceScore,
      factors,
      breakdown,
      comparisonToAverage,
      riskFactors,
      opportunities,
    };
  }

  async getRecommendations(
    userId: string,
    request: GetRecommendationsRequest,
  ): Promise<ContentRecommendation[]> {
    const timeWindow = request.timeWindow || TimeWindow.LAST_30_DAYS;
    const posts = await this.fetchUserPosts(userId, timeWindow);

    return this.generateRecommendationsInternal(userId, posts);
  }

  async analyzeTrends(
    userId: string,
    request: AnalyzeTrendsRequest,
  ): Promise<ContentTrends> {
    const timeWindow = request.timeWindow || TimeWindow.LAST_30_DAYS;
    const posts = await this.fetchUserPosts(userId, timeWindow);

    return this.buildContentTrends(posts, timeWindow);
  }

  async getOptimalTiming(
    userId: string,
    request: OptimalTimingRequest,
  ): Promise<OptimalPostingTime[]> {
    const posts = await this.fetchUserPosts(userId, TimeWindow.LAST_90_DAYS);
    const numberOfSuggestions = request.numberOfSuggestions || 5;

    return this.calculateOptimalTiming(posts, numberOfSuggestions);
  }

  async comparePerformance(
    userId: string,
    request: ComparePerformanceRequest,
  ): Promise<PerformanceComparison> {
    const posts = await this.contentRepository.find({
      where: {
        id: In(request.contentIds),
        status: 'posted',
      },
    });

    if (posts.length < 2) {
      throw new Error('Need at least 2 posts to compare');
    }

    const [postA, postB] = posts;

    const scoreA = await this.calculatePostScore(postA);
    const scoreB = await this.calculatePostScore(postB);

    const metricsA = this.extractEngagementMetrics(postA);
    const metricsB = this.extractEngagementMetrics(postB);

    const differences = this.calculateDifferences(metricsA, metricsB);

    // Generate AI insights
    const insights = await this.generateComparisonInsights(
      postA,
      postB,
      differences,
    );

    return {
      contentA: { id: postA.id, score: scoreA, metrics: metricsA },
      contentB: { id: postB.id, score: scoreB, metrics: metricsB },
      differences,
      insights: insights.insights,
      learnings: insights.learnings,
      recommendations: insights.recommendations,
    };
  }

  async getAudienceInsights(
    userId: string,
    timeWindow: TimeWindow,
  ): Promise<AudienceInsights> {
    const posts = await this.fetchUserPosts(userId, timeWindow);
    return this.analyzeAudience(posts);
  }

  async generateForecast(
    userId: string,
    timeWindow: TimeWindow,
  ): Promise<PerformanceForecast> {
    const posts = await this.fetchUserPosts(userId, timeWindow);
    return this.generateForecastInternal(posts, timeWindow);
  }

  // ============================================================================
  // PRIVATE: DATA FETCHING
  // ============================================================================

  private async fetchUserPosts(
    userId: string,
    timeWindow: TimeWindow,
  ): Promise<Content[]> {
    const now = new Date();
    const startDate = this.getStartDate(now, timeWindow);

    // Note: Content entity doesn't have userId, fetching all content for now
    // In production, implement proper user filtering via metadata or join table
    return this.contentRepository.find({
      where: {
        createdAt: Between(startDate, now),
        status: 'posted', // Only analyze posted content
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  private getStartDate(now: Date, timeWindow: TimeWindow): Date {
    const date = new Date(now);

    switch (timeWindow) {
      case TimeWindow.LAST_7_DAYS:
        date.setDate(date.getDate() - 7);
        break;
      case TimeWindow.LAST_30_DAYS:
        date.setDate(date.getDate() - 30);
        break;
      case TimeWindow.LAST_90_DAYS:
        date.setDate(date.getDate() - 90);
        break;
      case TimeWindow.LAST_6_MONTHS:
        date.setMonth(date.getMonth() - 6);
        break;
      case TimeWindow.LAST_YEAR:
        date.setFullYear(date.getFullYear() - 1);
        break;
      case TimeWindow.ALL_TIME:
        date.setFullYear(2020, 0, 1); // Start from 2020
        break;
    }

    return date;
  }

  // ============================================================================
  // PRIVATE: SCORE CALCULATION
  // ============================================================================

  private async calculateOverallScore(
    posts: Content[],
  ): Promise<PerformanceScore> {
    if (posts.length === 0) {
      return this.getDefaultScore();
    }

    const metrics = posts.map((post) => this.extractEngagementMetrics(post));

    // Calculate weighted scores
    const engagementScore = this.calculateEngagementScore(metrics);
    const reachScore = this.calculateReachScore(metrics);
    const viralityScore = this.calculateViralityScore(metrics);
    const qualityScore = this.calculateQualityScore(metrics);

    // Weights for overall score
    const weights = {
      engagement: 0.4,
      reach: 0.25,
      virality: 0.2,
      quality: 0.15,
    };

    const overall =
      engagementScore * weights.engagement +
      reachScore * weights.reach +
      viralityScore * weights.virality +
      qualityScore * weights.quality;

    const tier = this.scoreToTier(overall);
    const percentile = this.calculatePercentile(overall);

    return {
      overall: Math.round(overall),
      engagement: Math.round(engagementScore),
      reach: Math.round(reachScore),
      virality: Math.round(viralityScore),
      quality: Math.round(qualityScore),
      tier,
      percentile,
      breakdown: [
        {
          metric: PerformanceMetric.ENGAGEMENT_RATE,
          score: engagementScore,
          weight: weights.engagement,
        },
        {
          metric: PerformanceMetric.REACH,
          score: reachScore,
          weight: weights.reach,
        },
        {
          metric: PerformanceMetric.VIRALITY_SCORE,
          score: viralityScore,
          weight: weights.virality,
        },
      ],
    };
  }

  private async calculatePostScore(post: Content): Promise<PerformanceScore> {
    return this.calculateOverallScore([post]);
  }

  private calculateEngagementScore(metrics: EngagementMetrics[]): number {
    if (metrics.length === 0) return 0;

    const avgEngagementRate =
      metrics.reduce((sum, m) => sum + m.engagementRate, 0) / metrics.length;

    // Normalize to 0-100 scale (assuming 5% is excellent)
    return Math.min(100, (avgEngagementRate / 5) * 100);
  }

  private calculateReachScore(metrics: EngagementMetrics[]): number {
    if (metrics.length === 0) return 0;

    const avgReach =
      metrics.reduce((sum, m) => sum + m.reach, 0) / metrics.length;

    // Logarithmic scale for reach (1000 reach = 50 points, 10000 = 75, 100000 = 100)
    return Math.min(100, (Math.log10(avgReach + 1) / 5) * 100);
  }

  private calculateViralityScore(metrics: EngagementMetrics[]): number {
    if (metrics.length === 0) return 0;

    // Virality = shares / impressions ratio
    const avgViralityRatio =
      metrics.reduce(
        (sum, m) => sum + (m.impressions > 0 ? m.shares / m.impressions : 0),
        0,
      ) / metrics.length;

    // Normalize (1% share rate is excellent)
    return Math.min(100, avgViralityRatio * 10000);
  }

  private calculateQualityScore(metrics: EngagementMetrics[]): number {
    if (metrics.length === 0) return 0;

    // Quality based on saves and comments (more meaningful interactions)
    const avgQualityRatio =
      metrics.reduce(
        (sum, m) =>
          sum +
          (m.totalEngagements > 0
            ? (m.saves + m.comments * 2) / m.totalEngagements
            : 0),
        0,
      ) / metrics.length;

    // Normalize to 0-100
    return Math.min(100, avgQualityRatio * 200);
  }

  private scoreToTier(score: number): PerformanceTier {
    if (score >= 90) return PerformanceTier.EXCEPTIONAL;
    if (score >= 75) return PerformanceTier.HIGH;
    if (score >= 50) return PerformanceTier.AVERAGE;
    if (score >= 25) return PerformanceTier.LOW;
    return PerformanceTier.POOR;
  }

  private calculatePercentile(score: number): number {
    // Simplified percentile calculation
    return Math.min(99, Math.max(1, score));
  }

  private getDefaultScore(): PerformanceScore {
    return {
      overall: 0,
      engagement: 0,
      reach: 0,
      virality: 0,
      quality: 0,
      tier: PerformanceTier.POOR,
      percentile: 0,
      breakdown: [],
    };
  }

  // ============================================================================
  // PRIVATE: METRICS EXTRACTION
  // ============================================================================

  private extractEngagementMetrics(post: Content): EngagementMetrics {
    const metadata = (post.metadata as any) || {};
    const analytics = metadata.analytics || {};

    const likes = analytics.likes || 0;
    const comments = analytics.comments || 0;
    const shares = analytics.shares || 0;
    const saves = analytics.saves || 0;
    const clicks = analytics.clicks || 0;
    const reach = analytics.reach || 0;
    const impressions = analytics.impressions || reach * 1.5 || 100;

    const totalEngagements = likes + comments + shares + saves;
    const engagementRate = impressions > 0 ? totalEngagements / impressions : 0;
    const clickThroughRate = impressions > 0 ? clicks / impressions : 0;

    return {
      totalEngagements,
      engagementRate,
      likes,
      comments,
      shares,
      saves,
      clicks,
      reach,
      impressions,
      clickThroughRate,
    };
  }

  private calculateAverageEngagement(posts: Content[]): EngagementMetrics {
    if (posts.length === 0) {
      return {
        totalEngagements: 0,
        engagementRate: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        saves: 0,
        clicks: 0,
        reach: 0,
        impressions: 0,
        clickThroughRate: 0,
      };
    }

    const metrics = posts.map((post) => this.extractEngagementMetrics(post));

    return {
      totalEngagements:
        metrics.reduce((sum, m) => sum + m.totalEngagements, 0) /
        metrics.length,
      engagementRate:
        metrics.reduce((sum, m) => sum + m.engagementRate, 0) / metrics.length,
      likes: metrics.reduce((sum, m) => sum + m.likes, 0) / metrics.length,
      comments:
        metrics.reduce((sum, m) => sum + m.comments, 0) / metrics.length,
      shares: metrics.reduce((sum, m) => sum + m.shares, 0) / metrics.length,
      saves: metrics.reduce((sum, m) => sum + m.saves, 0) / metrics.length,
      clicks: metrics.reduce((sum, m) => sum + m.clicks, 0) / metrics.length,
      reach: metrics.reduce((sum, m) => sum + m.reach, 0) / metrics.length,
      impressions:
        metrics.reduce((sum, m) => sum + m.impressions, 0) / metrics.length,
      clickThroughRate:
        metrics.reduce((sum, m) => sum + m.clickThroughRate, 0) /
        metrics.length,
    };
  }

  // ============================================================================
  // PRIVATE: ENGAGEMENT PREDICTION
  // ============================================================================

  private async analyzeEngagementFactors(
    request: PredictEngagementRequest,
    historicalPosts: Content[],
  ): Promise<
    { factor: string; impact: number; weight: number; reasoning: string }[]
  > {
    const factors: {
      factor: string;
      impact: number;
      weight: number;
      reasoning: string;
    }[] = [];

    // Time of day factor
    if (request.scheduledTime) {
      const hour = request.scheduledTime.getHours();
      const optimalHours = await this.getOptimalHours(historicalPosts);
      const isOptimalTime = optimalHours.includes(hour);

      factors.push({
        factor: 'Posting Time',
        impact: isOptimalTime ? 0.2 : -0.1,
        weight: 0.2,
        reasoning: isOptimalTime
          ? 'Posting during peak engagement hours'
          : 'Not during optimal posting times',
      });
    }

    // Hashtag factor
    if (request.hashtags && request.hashtags.length > 0) {
      const avgHashtags = this.calculateAverageHashtags(historicalPosts);
      const hashtagCount = request.hashtags.length;

      let impact = 0;
      if (hashtagCount >= avgHashtags - 2 && hashtagCount <= avgHashtags + 2) {
        impact = 0.1;
      } else if (hashtagCount > avgHashtags + 5) {
        impact = -0.15;
      }

      factors.push({
        factor: 'Hashtag Usage',
        impact,
        weight: 0.15,
        reasoning:
          impact > 0
            ? 'Optimal hashtag count'
            : 'Too many or too few hashtags',
      });
    }

    // Media factor
    if (request.mediaTypes && request.mediaTypes.length > 0) {
      const hasImage = request.mediaTypes.includes('image');
      const hasVideo = request.mediaTypes.includes('video');

      let impact = 0;
      let reasoning = '';

      if (hasVideo) {
        impact = 0.3;
        reasoning = 'Video content typically drives higher engagement';
      } else if (hasImage) {
        impact = 0.15;
        reasoning = 'Visual content performs better than text-only';
      }

      factors.push({
        factor: 'Media Type',
        impact,
        weight: 0.25,
        reasoning,
      });
    }

    // Content length factor (if content provided)
    if (request.content) {
      const length = request.content.length;
      const optimalLength = await this.getOptimalContentLength(historicalPosts);

      let impact = 0;
      if (Math.abs(length - optimalLength) < 50) {
        impact = 0.1;
      } else if (length < optimalLength * 0.5 || length > optimalLength * 2) {
        impact = -0.1;
      }

      factors.push({
        factor: 'Content Length',
        impact,
        weight: 0.15,
        reasoning:
          impact > 0
            ? 'Content length matches historical optimal'
            : 'Content length deviates from optimal',
      });
    }

    // Content category factor
    if (request.category) {
      const categoryPerformance =
        await this.getCategoryPerformance(historicalPosts);
      const avgScore =
        categoryPerformance[request.category] || categoryPerformance['average'];

      const impact = (avgScore - 0.5) * 0.4; // Scale to -0.2 to +0.2

      factors.push({
        factor: 'Content Category',
        impact,
        weight: 0.2,
        reasoning: `${request.category} category historically performs ${avgScore > 0.5 ? 'above' : 'below'} average`,
      });
    }

    return factors;
  }

  private async getOptimalHours(posts: Content[]): Promise<number[]> {
    const hourEngagement: Map<number, number[]> = new Map();

    posts.forEach((post) => {
      if (post.createdAt) {
        const hour = new Date(post.createdAt).getHours();
        const metrics = this.extractEngagementMetrics(post);

        if (!hourEngagement.has(hour)) {
          hourEngagement.set(hour, []);
        }
        hourEngagement.get(hour)!.push(metrics.engagementRate);
      }
    });

    // Calculate average engagement per hour
    const hourAverages: { hour: number; avg: number }[] = [];
    hourEngagement.forEach((rates, hour) => {
      const avg = rates.reduce((sum, r) => sum + r, 0) / rates.length;
      hourAverages.push({ hour, avg });
    });

    // Return top 5 hours
    return hourAverages
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 5)
      .map((h) => h.hour);
  }

  private calculateAverageHashtags(posts: Content[]): number {
    const hashtagCounts = posts
      .map((post) => {
        const body = post.body || '';
        return (body.match(/#\w+/g) || []).length;
      })
      .filter((count) => count > 0);

    if (hashtagCounts.length === 0) return 5;

    return (
      hashtagCounts.reduce((sum, count) => sum + count, 0) /
      hashtagCounts.length
    );
  }

  private async getOptimalContentLength(posts: Content[]): Promise<number> {
    const lengths = posts.map((post) => (post.body || '').length);

    if (lengths.length === 0) return 200;

    return lengths.reduce((sum, len) => sum + len, 0) / lengths.length;
  }

  private async getCategoryPerformance(
    posts: Content[],
  ): Promise<Record<string, number>> {
    const categoryScores: Record<string, number[]> = {};

    posts.forEach((post) => {
      const metadata = (post.metadata as any) || {};
      const category = metadata.category || 'general';
      const metrics = this.extractEngagementMetrics(post);

      if (!categoryScores[category]) {
        categoryScores[category] = [];
      }
      categoryScores[category].push(metrics.engagementRate);
    });

    const averages: Record<string, number> = {};
    Object.keys(categoryScores).forEach((category) => {
      const scores = categoryScores[category];
      averages[category] =
        scores.reduce((sum, s) => sum + s, 0) / scores.length;
    });

    return averages;
  }

  private async predictNextPostEngagement(
    userId: string,
    posts: Content[],
  ): Promise<EngagementPrediction> {
    // Use current averages as baseline prediction
    const baselineEngagement = this.calculateAverageEngagement(posts);

    return {
      predictedEngagements: Math.round(baselineEngagement.totalEngagements),
      predictedEngagementRate: baselineEngagement.engagementRate,
      predictedReach: Math.round(baselineEngagement.reach),
      confidence: PredictionConfidence.MEDIUM,
      confidenceScore: 0.7,
      factors: [],
      breakdown: {
        likes: {
          predicted: Math.round(baselineEngagement.likes),
          confidence: 0.7,
        },
        comments: {
          predicted: Math.round(baselineEngagement.comments),
          confidence: 0.65,
        },
        shares: {
          predicted: Math.round(baselineEngagement.shares),
          confidence: 0.6,
        },
        saves: {
          predicted: Math.round(baselineEngagement.saves),
          confidence: 0.65,
        },
      },
      comparisonToAverage: [],
      riskFactors: [],
      opportunities: [],
    };
  }

  private scoreToConfidence(score: number): PredictionConfidence {
    if (score >= 0.9) return PredictionConfidence.VERY_HIGH;
    if (score >= 0.75) return PredictionConfidence.HIGH;
    if (score >= 0.6) return PredictionConfidence.MEDIUM;
    if (score >= 0.4) return PredictionConfidence.LOW;
    return PredictionConfidence.VERY_LOW;
  }

  // ============================================================================
  // PRIVATE: RECOMMENDATIONS
  // ============================================================================

  private async generateRecommendationsInternal(
    userId: string,
    posts: Content[],
  ): Promise<ContentRecommendation[]> {
    const recommendations: ContentRecommendation[] = [];

    // Analyze posting timing
    const timingRec = await this.generateTimingRecommendation(posts);
    if (timingRec) recommendations.push(timingRec);

    // Analyze content types
    const contentTypeRec = await this.generateContentTypeRecommendation(posts);
    if (contentTypeRec) recommendations.push(contentTypeRec);

    // Analyze hashtag usage
    const hashtagRec = await this.generateHashtagRecommendation(posts);
    if (hashtagRec) recommendations.push(hashtagRec);

    return recommendations.slice(0, 5); // Top 5 recommendations
  }

  private async generateTimingRecommendation(
    posts: Content[],
  ): Promise<ContentRecommendation | null> {
    const optimalTimes = await this.calculateOptimalTiming(posts, 3);

    if (optimalTimes.length === 0) return null;

    const topTime = optimalTimes[0];

    return {
      type: 'timing',
      priority: 'high',
      recommendation: `Post on ${this.getDayName(topTime.dayOfWeek)} at ${topTime.hour}:00`,
      reasoning: topTime.reasoning.join('. '),
      expectedImpact: [
        {
          metric: PerformanceMetric.ENGAGEMENT_RATE,
          currentValue: 0,
          projectedValue: topTime.expectedEngagement,
          improvement: (topTime.confidence * 100),
        },
      ],
      confidence: topTime.confidence,
      basedOn: {
        dataSample: posts.length,
        timeframe: 'Last 90 days',
        sources: ['Historical posting data', 'Engagement patterns'],
      },
    };
  }

  private async generateContentTypeRecommendation(
    posts: Content[],
  ): Promise<ContentRecommendation | null> {
    // Placeholder - would analyze which content types perform best
    return null;
  }

  private async generateHashtagRecommendation(
    posts: Content[],
  ): Promise<ContentRecommendation | null> {
    const avgHashtags = this.calculateAverageHashtags(posts);

    return {
      type: 'hashtags',
      priority: 'medium',
      recommendation: `Use ${Math.round(avgHashtags)} hashtags per post`,
      reasoning: 'Based on your historical performance',
      expectedImpact: [
        {
          metric: PerformanceMetric.REACH,
          currentValue: 0,
          projectedValue: 0,
          improvement: 15,
        },
      ],
      confidence: 0.7,
      basedOn: {
        dataSample: posts.length,
        timeframe: 'Historical data',
        sources: ['Hashtag analysis'],
      },
    };
  }

  // ============================================================================
  // PRIVATE: TRENDS & ANALYTICS
  // ============================================================================

  private async analyzeTrendsInternal(
    posts: Content[],
    metrics?: PerformanceMetric[],
  ): Promise<TrendAnalysis[]> {
    // Simplified trend analysis
    return [];
  }

  private async buildContentTrends(
    posts: Content[],
    timeWindow: TimeWindow,
  ): Promise<ContentTrends> {
    const optimalTimes = await this.calculateOptimalTiming(posts);

    return {
      timeWindow,
      analyzed: posts.length,
      topPerforming: [],
      hashtags: [],
      postingTimes: optimalTimes.map((time) => ({
        hour: time.hour,
        dayOfWeek: time.dayOfWeek,
        averageEngagement: time.expectedEngagement,
        confidence: time.confidence,
      })),
      contentLength: [],
    };
  }

  private async calculateOptimalTiming(
    posts: Content[],
    limit: number = 5,
  ): Promise<OptimalPostingTime[]> {
    const timeSlots: Map<string, number[]> = new Map();

    posts.forEach((post) => {
      if (post.createdAt) {
        const date = new Date(post.createdAt);
        const dayOfWeek = date.getDay();
        const hour = date.getHours();
        const key = `${dayOfWeek}-${hour}`;

        const metrics = this.extractEngagementMetrics(post);

        if (!timeSlots.has(key)) {
          timeSlots.set(key, []);
        }
        timeSlots.get(key)!.push(metrics.engagementRate);
      }
    });

    const results: OptimalPostingTime[] = [];

    timeSlots.forEach((rates, key) => {
      const [dayOfWeek, hour] = key.split('-').map(Number);
      const avgEngagement =
        rates.reduce((sum, r) => sum + r, 0) / rates.length;
      const confidence = Math.min(0.95, rates.length / 10); // More data = higher confidence

      results.push({
        dayOfWeek,
        hour,
        timezone: 'UTC',
        expectedEngagement: avgEngagement,
        confidence,
        historicalAverage: avgEngagement,
        competitionLevel: 'medium',
        reasoning: [
          `Based on ${rates.length} posts`,
          `Average engagement: ${(avgEngagement * 100).toFixed(2)}%`,
        ],
      });
    });

    return results
      .sort((a, b) => b.expectedEngagement - a.expectedEngagement)
      .slice(0, limit);
  }

  private async analyzeAudience(posts: Content[]): Promise<AudienceInsights> {
    const optimalHours = await this.getOptimalHours(posts);
    const optimalDays = await this.getOptimalDays(posts);

    return {
      activeHours: optimalHours,
      activeDays: optimalDays,
      preferredContentTypes: [],
      engagementPatterns: [],
      behaviorTrends: [],
    };
  }

  private async getOptimalDays(posts: Content[]): Promise<number[]> {
    const dayEngagement: Map<number, number[]> = new Map();

    posts.forEach((post) => {
      if (post.createdAt) {
        const day = new Date(post.createdAt).getDay();
        const metrics = this.extractEngagementMetrics(post);

        if (!dayEngagement.has(day)) {
          dayEngagement.set(day, []);
        }
        dayEngagement.get(day)!.push(metrics.engagementRate);
      }
    });

    const dayAverages: { day: number; avg: number }[] = [];
    dayEngagement.forEach((rates, day) => {
      const avg = rates.reduce((sum, r) => sum + r, 0) / rates.length;
      dayAverages.push({ day, avg });
    });

    return dayAverages
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 3)
      .map((d) => d.day);
  }

  // ============================================================================
  // PRIVATE: FORECASTING
  // ============================================================================

  private async generateForecastInternal(
    posts: Content[],
    timeWindow: TimeWindow,
  ): Promise<PerformanceForecast> {
    const currentMetrics = this.calculateAverageEngagement(posts);

    return {
      timeWindow,
      metrics: [
        {
          metric: PerformanceMetric.ENGAGEMENT_RATE,
          current: currentMetrics.engagementRate,
          predicted: currentMetrics.engagementRate * 1.1,
          change: 10,
          confidence: PredictionConfidence.MEDIUM,
        },
      ],
      expectedTrends: [],
      recommendations: [],
      dataQuality: {
        score: Math.min(1, posts.length / 30),
        sampleSize: posts.length,
        timeSpan: timeWindow,
        gaps: 0,
      },
    };
  }

  // ============================================================================
  // PRIVATE: HISTORICAL ANALYSIS
  // ============================================================================

  private async analyzeHistoricalPerformance(
    posts: Content[],
    timeWindow: TimeWindow,
  ): Promise<HistoricalPerformance> {
    const sortedPosts = [...posts].sort((a, b) => {
      const scoreA = this.quickScore(a);
      const scoreB = this.quickScore(b);
      return scoreB - scoreA;
    });

    const best = sortedPosts.slice(0, 5).map((post) => ({
      postId: post.id,
      score: this.quickScore(post),
      publishedAt: post.createdAt || new Date(),
      engagement: this.extractEngagementMetrics(post),
    }));

    const worst = sortedPosts.slice(-5).reverse().map((post) => ({
      postId: post.id,
      score: this.quickScore(post),
      publishedAt: post.createdAt || new Date(),
      engagement: this.extractEngagementMetrics(post),
    }));

    return {
      timeWindow,
      totalPosts: posts.length,
      metrics: [],
      bestPerformingPosts: best,
      worstPerformingPosts: worst,
      patterns: [],
      milestones: [],
    };
  }

  private quickScore(post: Content): number {
    const metrics = this.extractEngagementMetrics(post);
    return metrics.totalEngagements + metrics.reach * 0.1;
  }

  // ============================================================================
  // PRIVATE: COMPARISON
  // ============================================================================

  private calculateDifferences(
    metricsA: EngagementMetrics,
    metricsB: EngagementMetrics,
  ): {
    metric: string;
    contentA: number;
    contentB: number;
    difference: number;
    winner: 'A' | 'B' | 'tie';
  }[] {
    const fields: (keyof EngagementMetrics)[] = [
      'engagementRate',
      'totalEngagements',
      'likes',
      'comments',
      'shares',
      'reach',
    ];

    return fields.map((field) => {
      const valueA = metricsA[field] as number;
      const valueB = metricsB[field] as number;
      const difference =
        valueA !== 0 ? ((valueB - valueA) / valueA) * 100 : 0;

      let winner: 'A' | 'B' | 'tie' = 'tie';
      if (Math.abs(difference) > 5) {
        winner = difference > 0 ? 'B' : 'A';
      }

      return {
        metric: field,
        contentA: valueA,
        contentB: valueB,
        difference,
        winner,
      };
    });
  }

  private async generateComparisonInsights(
    postA: Content,
    postB: Content,
    differences: any[],
  ): Promise<{
    insights: string[];
    learnings: string[];
    recommendations: string[];
  }> {
    // Simple rule-based insights
    const insights: string[] = [];
    const learnings: string[] = [];
    const recommendations: string[] = [];

    differences.forEach((diff) => {
      if (Math.abs(diff.difference) > 20) {
        insights.push(
          `${diff.metric} differs by ${Math.abs(diff.difference).toFixed(1)}% between posts`,
        );
      }
    });

    return { insights, learnings, recommendations };
  }

  // ============================================================================
  // PRIVATE: UTILITIES
  // ============================================================================

  private getDayName(dayOfWeek: number): string {
    const days = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    return days[dayOfWeek] || 'Unknown';
  }
}
