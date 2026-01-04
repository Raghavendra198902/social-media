/**
 * A/B Testing Framework Interface
 * For content optimization through experimentation
 */

export enum ExperimentStatus {
  DRAFT = 'draft',
  RUNNING = 'running',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum VariationType {
  HEADLINE = 'headline',
  BODY = 'body',
  CTA = 'cta',
  HASHTAGS = 'hashtags',
  IMAGE = 'image',
  TIMING = 'timing',
  FULL_CONTENT = 'full_content',
}

export enum MetricType {
  LIKES = 'likes',
  COMMENTS = 'comments',
  SHARES = 'shares',
  CLICKS = 'clicks',
  REACH = 'reach',
  ENGAGEMENT_RATE = 'engagement_rate',
  CONVERSION_RATE = 'conversion_rate',
}

export enum ExperimentGoal {
  MAXIMIZE_ENGAGEMENT = 'maximize_engagement',
  MAXIMIZE_REACH = 'maximize_reach',
  MAXIMIZE_CONVERSIONS = 'maximize_conversions',
  MAXIMIZE_CLICKS = 'maximize_clicks',
  MINIMIZE_COST = 'minimize_cost',
}

/**
 * Content variant for A/B testing
 */
export interface ContentVariant {
  id: string;
  experimentId: string;
  name: string;
  isControl: boolean;
  content: string;
  variations: {
    headline?: string;
    body?: string;
    cta?: string;
    hashtags?: string[];
    imageUrl?: string;
  };
  metadata: {
    platform?: string;
    scheduledTime?: Date;
    targetAudience?: string[];
  };
}

/**
 * Variant performance metrics
 */
export interface VariantMetrics {
  variantId: string;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
  reach: number;
  engagementRate: number;
  conversionRate: number;
  costPerEngagement?: number;
  collectedAt: Date;
}

/**
 * Statistical significance result
 */
export interface StatisticalSignificance {
  isSignificant: boolean;
  confidenceLevel: number; // 0-1 (e.g., 0.95 = 95%)
  pValue: number;
  effect: 'positive' | 'negative' | 'neutral';
  effectSize: number; // percentage improvement
  sampleSize: {
    control: number;
    variant: number;
  };
}

/**
 * Variant comparison result
 */
export interface VariantComparison {
  controlVariantId: string;
  testVariantId: string;
  metric: MetricType;
  controlValue: number;
  testValue: number;
  improvement: number; // percentage
  significance: StatisticalSignificance;
  winner: 'control' | 'variant' | 'inconclusive';
}

/**
 * Experiment configuration
 */
export interface ExperimentConfig {
  name: string;
  description: string;
  goal: ExperimentGoal;
  primaryMetric: MetricType;
  secondaryMetrics?: MetricType[];
  variationType: VariationType;
  platform: string;
  duration: {
    startDate: Date;
    endDate?: Date;
    minDuration?: number; // in days
  };
  trafficAllocation: {
    control: number; // percentage 0-100
    variants: number[]; // percentages for each variant
  };
  confidenceLevel: number; // e.g., 0.95 for 95% confidence
  minimumSampleSize: number;
}

/**
 * Complete experiment with variants and results
 */
export interface Experiment {
  id: string;
  userId: string;
  status: ExperimentStatus;
  config: ExperimentConfig;
  variants: ContentVariant[];
  metrics: Map<string, VariantMetrics[]>; // variantId -> metrics array
  comparisons?: VariantComparison[];
  winner?: {
    variantId: string;
    improvement: number;
    confidence: number;
  };
  createdAt: Date;
  updatedAt: Date;
  startedAt?: Date;
  completedAt?: Date;
}

/**
 * Request to create new experiment
 */
export interface CreateExperimentRequest {
  name: string;
  description: string;
  goal: ExperimentGoal;
  primaryMetric: MetricType;
  secondaryMetrics?: MetricType[];
  variationType: VariationType;
  platform: string;
  baseContent: string;
  numberOfVariants: number;
  duration?: {
    days?: number;
    endDate?: Date;
  };
  trafficAllocation?: {
    control: number;
    variants: number[];
  };
  autoGenerateVariants?: boolean;
}

/**
 * Request to record experiment metrics
 */
export interface RecordMetricsRequest {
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
}

/**
 * Experiment analysis result
 */
export interface ExperimentAnalysis {
  experimentId: string;
  status: ExperimentStatus;
  progress: {
    completionPercentage: number;
    daysRemaining: number;
    sampleSizeProgress: {
      current: number;
      required: number;
      percentage: number;
    };
  };
  currentLeader: {
    variantId: string;
    variantName: string;
    improvement: number;
    confidence: number;
  };
  comparisons: VariantComparison[];
  recommendations: {
    action: 'continue' | 'stop_early' | 'extend' | 'declare_winner';
    reason: string;
    confidence: number;
  };
  insights: string[];
}

/**
 * Variant generation strategy
 */
export interface VariantGenerationStrategy {
  type: VariationType;
  numVariants: number;
  baseContent: string;
  constraints?: {
    maxLength?: number;
    minLength?: number;
    tone?: string;
    includeKeywords?: string[];
    excludeWords?: string[];
  };
}

/**
 * Interface for A/B testing service
 */
export interface IABTestingService {
  createExperiment(
    userId: string,
    request: CreateExperimentRequest,
  ): Promise<Experiment>;

  generateVariants(
    strategy: VariantGenerationStrategy,
  ): Promise<ContentVariant[]>;

  startExperiment(experimentId: string): Promise<Experiment>;

  pauseExperiment(experimentId: string): Promise<Experiment>;

  resumeExperiment(experimentId: string): Promise<Experiment>;

  stopExperiment(experimentId: string): Promise<Experiment>;

  recordMetrics(request: RecordMetricsRequest): Promise<void>;

  analyzeExperiment(experimentId: string): Promise<ExperimentAnalysis>;

  compareVariants(
    experimentId: string,
    controlVariantId: string,
    testVariantId: string,
    metric: MetricType,
  ): Promise<VariantComparison>;

  getExperiment(experimentId: string): Promise<Experiment>;

  listExperiments(
    userId: string,
    filters?: {
      status?: ExperimentStatus;
      platform?: string;
    },
  ): Promise<Experiment[]>;

  declareWinner(experimentId: string, variantId: string): Promise<Experiment>;
}
