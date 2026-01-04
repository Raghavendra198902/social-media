/**
 * Performance Analytics Interfaces
 * Advanced content performance tracking, prediction, and recommendation system
 */

// ============================================================================
// ENUMS
// ============================================================================

export enum PerformanceMetric {
  ENGAGEMENT_RATE = 'engagement_rate',
  REACH = 'reach',
  IMPRESSIONS = 'impressions',
  CLICKS = 'clicks',
  SHARES = 'shares',
  SAVES = 'saves',
  COMMENTS = 'comments',
  LIKES = 'likes',
  CONVERSION_RATE = 'conversion_rate',
  VIRALITY_SCORE = 'virality_score',
}

export enum TrendDirection {
  STRONGLY_INCREASING = 'strongly_increasing',
  INCREASING = 'increasing',
  STABLE = 'stable',
  DECREASING = 'decreasing',
  STRONGLY_DECREASING = 'strongly_decreasing',
}

export enum PerformanceTier {
  EXCEPTIONAL = 'exceptional', // Top 5%
  HIGH = 'high', // Top 25%
  AVERAGE = 'average', // Middle 50%
  LOW = 'low', // Bottom 25%
  POOR = 'poor', // Bottom 5%
}

export enum ContentCategory {
  EDUCATIONAL = 'educational',
  PROMOTIONAL = 'promotional',
  INSPIRATIONAL = 'inspirational',
  NEWS = 'news',
  ENTERTAINMENT = 'entertainment',
  BEHIND_SCENES = 'behind_scenes',
  USER_GENERATED = 'user_generated',
  QUESTION = 'question',
}

export enum TimeWindow {
  LAST_7_DAYS = '7d',
  LAST_30_DAYS = '30d',
  LAST_90_DAYS = '90d',
  LAST_6_MONTHS = '6m',
  LAST_YEAR = '1y',
  ALL_TIME = 'all',
}

export enum PredictionConfidence {
  VERY_HIGH = 'very_high', // 90%+
  HIGH = 'high', // 75-90%
  MEDIUM = 'medium', // 60-75%
  LOW = 'low', // 40-60%
  VERY_LOW = 'very_low', // <40%
}

// ============================================================================
// METRIC INTERFACES
// ============================================================================

export interface MetricValue {
  metric: PerformanceMetric;
  value: number;
  change: number; // Percentage change from previous period
  trend: TrendDirection;
  percentile: number; // 0-100, where this value ranks
}

export interface EngagementMetrics {
  totalEngagements: number;
  engagementRate: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  clicks: number;
  reach: number;
  impressions: number;
  clickThroughRate: number;
}

export interface PerformanceScore {
  overall: number; // 0-100
  engagement: number;
  reach: number;
  virality: number;
  quality: number;
  tier: PerformanceTier;
  percentile: number;
  breakdown: {
    metric: PerformanceMetric;
    score: number;
    weight: number;
  }[];
}

// ============================================================================
// TREND ANALYSIS
// ============================================================================

export interface TrendAnalysis {
  metric: PerformanceMetric;
  direction: TrendDirection;
  slope: number; // Rate of change
  confidence: number; // 0-1
  dataPoints: {
    timestamp: Date;
    value: number;
  }[];
  prediction: {
    nextPeriod: number;
    confidence: PredictionConfidence;
    range: {
      min: number;
      max: number;
    };
  };
  anomalies: {
    timestamp: Date;
    value: number;
    expectedValue: number;
    deviation: number;
  }[];
}

export interface ContentTrends {
  timeWindow: TimeWindow;
  analyzed: number; // Number of posts analyzed
  topPerforming: {
    category: ContentCategory;
    averageScore: number;
    count: number;
    trend: TrendDirection;
  }[];
  hashtags: {
    tag: string;
    usage: number;
    averageEngagement: number;
    trend: TrendDirection;
  }[];
  postingTimes: {
    hour: number;
    dayOfWeek: number;
    averageEngagement: number;
    confidence: number;
  }[];
  contentLength: {
    range: string;
    averageEngagement: number;
    count: number;
  }[];
}

// ============================================================================
// PREDICTIONS
// ============================================================================

export interface EngagementPrediction {
  postId?: string;
  predictedEngagements: number;
  predictedEngagementRate: number;
  predictedReach: number;
  confidence: PredictionConfidence;
  confidenceScore: number; // 0-1
  factors: {
    factor: string;
    impact: number; // -1 to +1
    weight: number;
    reasoning: string;
  }[];
  breakdown: {
    likes: { predicted: number; confidence: number };
    comments: { predicted: number; confidence: number };
    shares: { predicted: number; confidence: number };
    saves: { predicted: number; confidence: number };
  };
  comparisonToAverage: {
    metric: string;
    predicted: number;
    average: number;
    percentageDiff: number;
  }[];
  riskFactors: string[];
  opportunities: string[];
}

export interface OptimalPostingTime {
  dayOfWeek: number; // 0-6 (Sunday-Saturday)
  hour: number; // 0-23
  timezone: string;
  expectedEngagement: number;
  confidence: number;
  historicalAverage: number;
  competitionLevel: 'low' | 'medium' | 'high';
  reasoning: string[];
}

export interface PerformanceForecast {
  timeWindow: TimeWindow;
  metrics: {
    metric: PerformanceMetric;
    current: number;
    predicted: number;
    change: number;
    confidence: PredictionConfidence;
  }[];
  expectedTrends: {
    trend: string;
    probability: number;
    impact: 'positive' | 'negative' | 'neutral';
    description: string;
  }[];
  recommendations: string[];
  dataQuality: {
    score: number; // 0-1
    sampleSize: number;
    timeSpan: string;
    gaps: number;
  };
}

// ============================================================================
// RECOMMENDATIONS
// ============================================================================

export interface ContentRecommendation {
  type: 'content_type' | 'hashtags' | 'timing' | 'length' | 'tone' | 'media';
  priority: 'high' | 'medium' | 'low';
  recommendation: string;
  reasoning: string;
  expectedImpact: {
    metric: PerformanceMetric;
    currentValue: number;
    projectedValue: number;
    improvement: number; // Percentage
  }[];
  confidence: number;
  basedOn: {
    dataSample: number;
    timeframe: string;
    sources: string[];
  };
  examples?: string[];
}

export interface AudienceInsights {
  activeHours: number[];
  activeDays: number[];
  preferredContentTypes: ContentCategory[];
  engagementPatterns: {
    pattern: string;
    description: string;
    strength: number; // 0-1
  }[];
  demographics?: {
    ageRanges: { range: string; percentage: number }[];
    locations: { location: string; percentage: number }[];
    interests: { interest: string; affinity: number }[];
  };
  behaviorTrends: {
    trend: string;
    direction: TrendDirection;
    significance: number;
  }[];
}

export interface CompetitorAnalysis {
  averageEngagementRate: number;
  topPerformingContent: {
    type: ContentCategory;
    frequency: number;
    avgEngagement: number;
  }[];
  postingFrequency: {
    daily: number;
    weekly: number;
    optimal: number;
  };
  contentGaps: string[];
  opportunities: string[];
  benchmarks: {
    metric: PerformanceMetric;
    yourValue: number;
    competitorAverage: number;
    topPerformer: number;
  }[];
}

// ============================================================================
// HISTORICAL ANALYSIS
// ============================================================================

export interface HistoricalPerformance {
  timeWindow: TimeWindow;
  totalPosts: number;
  metrics: MetricValue[];
  bestPerformingPosts: {
    postId: string;
    score: number;
    publishedAt: Date;
    engagement: EngagementMetrics;
    category?: ContentCategory;
  }[];
  worstPerformingPosts: {
    postId: string;
    score: number;
    publishedAt: Date;
    engagement: EngagementMetrics;
    category?: ContentCategory;
  }[];
  patterns: {
    pattern: string;
    confidence: number;
    impact: string;
    recommendation: string;
  }[];
  milestones: {
    date: Date;
    metric: PerformanceMetric;
    value: number;
    description: string;
  }[];
}

export interface PerformanceComparison {
  contentA: {
    id: string;
    score: PerformanceScore;
    metrics: EngagementMetrics;
  };
  contentB: {
    id: string;
    score: PerformanceScore;
    metrics: EngagementMetrics;
  };
  differences: {
    metric: string;
    contentA: number;
    contentB: number;
    difference: number;
    winner: 'A' | 'B' | 'tie';
  }[];
  insights: string[];
  learnings: string[];
  recommendations: string[];
}

// ============================================================================
// REQUEST/RESPONSE TYPES
// ============================================================================

export interface AnalyzePerformanceRequest {
  postId?: string;
  timeWindow?: TimeWindow;
  metrics?: PerformanceMetric[];
  includeComparison?: boolean;
  includePredictions?: boolean;
}

export interface PredictEngagementRequest {
  content?: string;
  scheduledTime?: Date;
  platform?: string;
  hashtags?: string[];
  mediaTypes?: string[];
  category?: ContentCategory;
  historicalContext?: boolean;
}

export interface GetRecommendationsRequest {
  timeWindow?: TimeWindow;
  focusAreas?: string[];
  includeCompetitorAnalysis?: boolean;
  audienceInsights?: boolean;
}

export interface ComparePerformanceRequest {
  contentIds: string[];
  metrics?: PerformanceMetric[];
  timeWindow?: TimeWindow;
}

export interface AnalyzeTrendsRequest {
  metrics?: PerformanceMetric[];
  timeWindow?: TimeWindow;
  includeForecasts?: boolean;
  anomalyDetection?: boolean;
}

export interface OptimalTimingRequest {
  platform?: string;
  contentCategory?: ContentCategory;
  timezone?: string;
  numberOfSuggestions?: number;
}

// ============================================================================
// COMPREHENSIVE RESPONSE
// ============================================================================

export interface ComprehensivePerformanceAnalysis {
  summary: {
    overallScore: PerformanceScore;
    totalPosts: number;
    timeWindow: TimeWindow;
    generatedAt: Date;
  };
  historical: HistoricalPerformance;
  trends: TrendAnalysis[];
  predictions: EngagementPrediction;
  forecast: PerformanceForecast;
  recommendations: ContentRecommendation[];
  audience: AudienceInsights;
  optimalTiming: OptimalPostingTime[];
  competitor?: CompetitorAnalysis;
  processingTime: number;
}

// ============================================================================
// SERVICE INTERFACE
// ============================================================================

export interface IPerformanceAnalyticsService {
  /**
   * Analyze overall performance with trends and insights
   */
  analyzePerformance(
    userId: string,
    request: AnalyzePerformanceRequest,
  ): Promise<ComprehensivePerformanceAnalysis>;

  /**
   * Predict engagement for content before posting
   */
  predictEngagement(
    userId: string,
    request: PredictEngagementRequest,
  ): Promise<EngagementPrediction>;

  /**
   * Get personalized content recommendations
   */
  getRecommendations(
    userId: string,
    request: GetRecommendationsRequest,
  ): Promise<ContentRecommendation[]>;

  /**
   * Analyze trends across metrics
   */
  analyzeTrends(
    userId: string,
    request: AnalyzeTrendsRequest,
  ): Promise<ContentTrends>;

  /**
   * Get optimal posting times
   */
  getOptimalTiming(
    userId: string,
    request: OptimalTimingRequest,
  ): Promise<OptimalPostingTime[]>;

  /**
   * Compare performance of multiple posts
   */
  comparePerformance(
    userId: string,
    request: ComparePerformanceRequest,
  ): Promise<PerformanceComparison>;

  /**
   * Get audience insights
   */
  getAudienceInsights(
    userId: string,
    timeWindow: TimeWindow,
  ): Promise<AudienceInsights>;

  /**
   * Generate performance forecast
   */
  generateForecast(
    userId: string,
    timeWindow: TimeWindow,
  ): Promise<PerformanceForecast>;
}
