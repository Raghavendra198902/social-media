/**
 * Quality Analyzer Interface
 * Enhanced content quality analysis with multi-dimensional scoring
 */

export enum Platform {
  LINKEDIN = 'linkedin',
  TWITTER = 'twitter',
  INSTAGRAM = 'instagram',
  FACEBOOK = 'facebook',
}

export enum ContentType {
  TEXT = 'text',
  IMAGE = 'image',
  VIDEO = 'video',
  MIXED = 'mixed',
}

export enum ToneType {
  PROFESSIONAL = 'professional',
  CASUAL = 'casual',
  INSPIRATIONAL = 'inspirational',
  EDUCATIONAL = 'educational',
  HUMOROUS = 'humorous',
  PROMOTIONAL = 'promotional',
}

/**
 * Readability metrics
 */
export interface ReadabilityMetrics {
  fleschReadingEase: number; // 0-100, higher = easier
  fleschKincaidGrade: number; // US grade level
  smogIndex: number; // Years of education needed
  colemanLiauIndex: number; // US grade level
  automatedReadabilityIndex: number; // US grade level
  averageWordsPerSentence: number;
  averageSyllablesPerWord: number;
  complexWordPercentage: number;
}

/**
 * SEO and keyword analysis
 */
export interface KeywordAnalysis {
  primaryKeywords: string[];
  secondaryKeywords: string[];
  keywordDensity: Record<string, number>;
  missingKeywords: string[];
  overusedWords: string[];
}

/**
 * Sentiment analysis results
 */
export interface SentimentAnalysis {
  overall: 'positive' | 'negative' | 'neutral';
  score: number; // -1 to 1
  confidence: number; // 0 to 1
  emotions: {
    joy?: number;
    anger?: number;
    sadness?: number;
    fear?: number;
    surprise?: number;
  };
}

/**
 * Engagement prediction
 */
export interface EngagementPrediction {
  predictedLikes: number;
  predictedComments: number;
  predictedShares: number;
  predictedReach: number;
  viralityScore: number; // 0-100
  confidence: number; // 0-1
  factors: {
    contentQuality: number;
    timing: number;
    hashtags: number;
    visualAppeal: number;
    callToAction: number;
  };
}

/**
 * Platform-specific optimization suggestions
 */
export interface PlatformOptimization {
  platform: Platform;
  currentScore: number; // 0-100
  optimizedScore: number; // 0-100
  suggestions: OptimizationSuggestion[];
  characterCount: {
    current: number;
    optimal: number;
    max: number;
  };
  hashtagRecommendations: {
    current: string[];
    recommended: string[];
    optimal: number;
  };
}

export interface OptimizationSuggestion {
  type: 'length' | 'hashtags' | 'tone' | 'formatting' | 'media' | 'cta' | 'timing';
  severity: 'critical' | 'high' | 'medium' | 'low';
  message: string;
  currentValue: any;
  suggestedValue: any;
  impact: number; // Expected improvement 0-100
}

/**
 * Overall quality score breakdown
 */
export interface QualityScoreBreakdown {
  overall: number; // 0-100
  readability: number; // 0-100
  sentiment: number; // 0-100
  engagement: number; // 0-100
  seo: number; // 0-100
  structure: number; // 0-100
  authenticity: number; // 0-100
  weights: {
    readability: number;
    sentiment: number;
    engagement: number;
    seo: number;
    structure: number;
    authenticity: number;
  };
}

/**
 * Content structure analysis
 */
export interface StructureAnalysis {
  hasIntro: boolean;
  hasBody: boolean;
  hasConclusion: boolean;
  hasCTA: boolean;
  paragraphCount: number;
  sentenceCount: number;
  wordCount: number;
  characterCount: number;
  averageParagraphLength: number;
  formatting: {
    hasEmojis: boolean;
    hasHashtags: boolean;
    hasMentions: boolean;
    hasLinks: boolean;
    hasBulletPoints: boolean;
    hasNumbers: boolean;
  };
}

/**
 * Complete quality analysis result
 */
export interface QualityAnalysisResult {
  contentId?: string;
  analyzedAt: Date;
  content: string;
  contentType: ContentType;
  platform?: Platform;
  
  // Core metrics
  qualityScore: QualityScoreBreakdown;
  readability: ReadabilityMetrics;
  sentiment: SentimentAnalysis;
  structure: StructureAnalysis;
  
  // Advanced analysis
  keywords: KeywordAnalysis;
  engagement: EngagementPrediction;
  platformOptimizations: PlatformOptimization[];
  
  // Recommendations
  overallRecommendations: string[];
  strengths: string[];
  weaknesses: string[];
  
  // Tone and style
  detectedTone: ToneType;
  toneConfidence: number;
  targetAudience: string[];
  
  // AI insights
  aiInsights: string;
  improvementPriority: Array<{
    metric: string;
    currentScore: number;
    potentialGain: number;
    effort: 'low' | 'medium' | 'high';
  }>;
}

/**
 * Request for quality analysis
 */
export interface QualityAnalysisRequest {
  content: string;
  contentType?: ContentType;
  platform?: Platform;
  targetAudience?: string[];
  existingHashtags?: string[];
  includeEngagementPrediction?: boolean;
  includePlatformOptimization?: boolean;
  includeAIInsights?: boolean;
}

/**
 * Interface for quality analyzer service
 */
export interface IQualityAnalyzer {
  analyzeContent(request: QualityAnalysisRequest): Promise<QualityAnalysisResult>;
  analyzeReadability(content: string): Promise<ReadabilityMetrics>;
  analyzeSentiment(content: string): Promise<SentimentAnalysis>;
  predictEngagement(
    content: string,
    platform: Platform,
    historicalData?: any,
  ): Promise<EngagementPrediction>;
  optimizeForPlatform(
    content: string,
    platform: Platform,
  ): Promise<PlatformOptimization>;
  getImprovementSuggestions(
    analysis: QualityAnalysisResult,
  ): Promise<string[]>;
}
