import { Controller, Get, Post, Body, Query, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { PerformanceAnalyticsService } from './services/performance-analytics.service';
import {
  AnalyzePerformanceRequest,
  PredictEngagementRequest,
  GetRecommendationsRequest,
  ComparePerformanceRequest,
  AnalyzeTrendsRequest,
  OptimalTimingRequest,
  TimeWindow,
} from './interfaces/performance-analytics.interface';

@ApiTags('Analytics')
@ApiBearerAuth('JWT-auth')
@Controller('analytics')
export class AnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
    private readonly performanceAnalytics: PerformanceAnalyticsService,
  ) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard analytics', description: 'Retrieve comprehensive analytics for the dashboard including post performance, engagement metrics, and platform statistics.' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date for analytics range (ISO 8601)' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date for analytics range (ISO 8601)' })
  async getDashboardAnalytics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.analyticsService.getDashboardAnalytics(startDate, endDate);
  }

  @Get('posts/performance')
  @ApiOperation({ summary: 'Get post performance metrics', description: 'Analyze individual post performance including reach, engagement, and conversion rates.' })
  @ApiQuery({ name: 'platform', required: false, enum: ['linkedin', 'x', 'instagram'], description: 'Filter by specific platform' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of posts to return (default: 10)' })
  async getPostPerformance(
    @Query('platform') platform?: string,
    @Query('limit') limit?: number,
  ) {
    return this.analyticsService.getPostPerformance(platform, limit || 10);
  }

  @Get('engagement/trends')
  @ApiOperation({ summary: 'Get engagement trends', description: 'Track engagement trends over time including likes, comments, shares, and reach.' })
  @ApiQuery({ name: 'period', required: false, enum: ['7d', '30d', '90d'], description: 'Time period for trends (default: 30d)' })
  async getEngagementTrends(@Query('period') period?: string) {
    return this.analyticsService.getEngagementTrends(period || '30d');
  }

  @Get('platforms/comparison')
  @ApiOperation({ summary: 'Compare platform performance', description: 'Compare performance metrics across LinkedIn, X, and Instagram.' })
  async getPlatformComparison() {
    return this.analyticsService.getPlatformComparison();
  }

  @Get('hashtags/performance')
  @ApiOperation({ summary: 'Get hashtag performance', description: 'Analyze which hashtags drive the most engagement and reach.' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of hashtags to return (default: 20)' })
  async getHashtagPerformance(@Query('limit') limit?: number) {
    return this.analyticsService.getHashtagPerformance(limit || 20);
  }

  @Get('ai/insights')
  @ApiOperation({ summary: 'Get AI-generated insights', description: 'Receive AI-powered recommendations for content optimization and posting strategies.' })
  async getAIInsights() {
    return this.analyticsService.getAIInsights();
  }

  // ============================================================================
  // PERFORMANCE ANALYTICS ENDPOINTS
  // ============================================================================

  @Post('performance/analyze')
  @ApiOperation({
    summary: 'Comprehensive performance analysis',
    description: 'Get detailed performance analysis with trends, predictions, and recommendations',
  })
  async analyzePerformance(
    @Body() request: AnalyzePerformanceRequest,
    @Req() req: any,
  ) {
    const userId = req.user?.userId || 'demo-user';
    return this.performanceAnalytics.analyzePerformance(userId, request);
  }

  @Post('performance/predict')
  @ApiOperation({
    summary: 'Predict content engagement',
    description: 'Predict engagement metrics before posting content',
  })
  async predictEngagement(
    @Body() request: PredictEngagementRequest,
    @Req() req: any,
  ) {
    const userId = req.user?.userId || 'demo-user';
    return this.performanceAnalytics.predictEngagement(userId, request);
  }

  @Post('performance/recommendations')
  @ApiOperation({
    summary: 'Get content recommendations',
    description: 'Receive personalized content recommendations based on historical performance',
  })
  async getContentRecommendations(
    @Body() request: GetRecommendationsRequest,
    @Req() req: any,
  ) {
    const userId = req.user?.userId || 'demo-user';
    return this.performanceAnalytics.getRecommendations(userId, request);
  }

  @Post('performance/trends')
  @ApiOperation({
    summary: 'Analyze content trends',
    description: 'Analyze trends in content performance, hashtags, and posting times',
  })
  async analyzeContentTrends(
    @Body() request: AnalyzeTrendsRequest,
    @Req() req: any,
  ) {
    const userId = req.user?.userId || 'demo-user';
    return this.performanceAnalytics.analyzeTrends(userId, request);
  }

  @Post('performance/timing')
  @ApiOperation({
    summary: 'Get optimal posting times',
    description: 'Discover the best times to post for maximum engagement',
  })
  async getOptimalPostingTimes(
    @Body() request: OptimalTimingRequest,
    @Req() req: any,
  ) {
    const userId = req.user?.userId || 'demo-user';
    return this.performanceAnalytics.getOptimalTiming(userId, request);
  }

  @Post('performance/compare')
  @ApiOperation({
    summary: 'Compare post performance',
    description: 'Compare performance metrics between multiple posts',
  })
  async comparePostPerformance(
    @Body() request: ComparePerformanceRequest,
    @Req() req: any,
  ) {
    const userId = req.user?.userId || 'demo-user';
    return this.performanceAnalytics.comparePerformance(userId, request);
  }

  @Get('performance/audience')
  @ApiOperation({
    summary: 'Get audience insights',
    description: 'Analyze audience behavior and engagement patterns',
  })
  @ApiQuery({
    name: 'timeWindow',
    required: false,
    enum: ['7d', '30d', '90d', '6m', '1y', 'all'],
  })
  async getAudienceInsights(
    @Query('timeWindow') timeWindow: TimeWindow = TimeWindow.LAST_30_DAYS,
    @Req() req: any,
  ) {
    const userId = req.user?.userId || 'demo-user';
    return this.performanceAnalytics.getAudienceInsights(userId, timeWindow);
  }

  @Get('performance/forecast')
  @ApiOperation({
    summary: 'Generate performance forecast',
    description: 'Forecast future performance based on historical trends',
  })
  @ApiQuery({
    name: 'timeWindow',
    required: false,
    enum: ['7d', '30d', '90d', '6m', '1y', 'all'],
  })
  async generatePerformanceForecast(
    @Query('timeWindow') timeWindow: TimeWindow = TimeWindow.LAST_30_DAYS,
    @Req() req: any,
  ) {
    const userId = req.user?.userId || 'demo-user';
    return this.performanceAnalytics.generateForecast(userId, timeWindow);
  }
}
