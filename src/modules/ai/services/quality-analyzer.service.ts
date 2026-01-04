import { Injectable, Logger } from '@nestjs/common';
import {
  IQualityAnalyzer,
  QualityAnalysisRequest,
  QualityAnalysisResult,
  ReadabilityMetrics,
  SentimentAnalysis,
  EngagementPrediction,
  PlatformOptimization,
  Platform,
  ContentType,
  ToneType,
  StructureAnalysis,
  KeywordAnalysis,
  QualityScoreBreakdown,
  OptimizationSuggestion,
} from '../interfaces/quality-analyzer.interface';
import { ReadabilityCalculator } from '../utils/readability.util';
import { LLMRouterService } from './llm-router.service';

@Injectable()
export class QualityAnalyzerService implements IQualityAnalyzer {
  private readonly logger = new Logger(QualityAnalyzerService.name);

  // Platform-specific optimal character ranges
  private readonly platformLimits = {
    [Platform.LINKEDIN]: { min: 150, optimal: 1300, max: 3000 },
    [Platform.TWITTER]: { min: 50, optimal: 280, max: 280 },
    [Platform.INSTAGRAM]: { min: 100, optimal: 2200, max: 2200 },
    [Platform.FACEBOOK]: { min: 100, optimal: 80, max: 63206 },
  };

  // Platform-specific optimal hashtag counts
  private readonly platformHashtagLimits = {
    [Platform.LINKEDIN]: { min: 3, optimal: 5, max: 10 },
    [Platform.TWITTER]: { min: 1, optimal: 2, max: 3 },
    [Platform.INSTAGRAM]: { min: 11, optimal: 20, max: 30 },
    [Platform.FACEBOOK]: { min: 1, optimal: 3, max: 5 },
  };

  constructor(private readonly llmRouter: LLMRouterService) {}

  /**
   * Comprehensive content quality analysis
   */
  async analyzeContent(
    request: QualityAnalysisRequest,
  ): Promise<QualityAnalysisResult> {
    this.logger.log(
      `Analyzing content quality (${request.content.length} chars)`,
    );

    const startTime = Date.now();

    // Parallel analysis of independent metrics
    const [readability, sentiment, structure, keywords] = await Promise.all([
      this.analyzeReadability(request.content),
      this.analyzeSentiment(request.content),
      this.analyzeStructure(request.content),
      this.analyzeKeywords(request.content),
    ]);

    // Tone detection
    const detectedTone = await this.detectTone(request.content);

    // Platform-specific optimizations
    const platformOptimizations: PlatformOptimization[] = [];
    if (request.includePlatformOptimization !== false) {
      if (request.platform) {
        platformOptimizations.push(
          await this.optimizeForPlatform(request.content, request.platform),
        );
      } else {
        // Analyze for all platforms
        for (const platform of Object.values(Platform)) {
          platformOptimizations.push(
            await this.optimizeForPlatform(request.content, platform),
          );
        }
      }
    }

    // Engagement prediction
    let engagement: EngagementPrediction | null = null;
    if (request.includeEngagementPrediction !== false && request.platform) {
      engagement = await this.predictEngagement(
        request.content,
        request.platform,
      );
    }

    // Calculate quality scores
    const qualityScore = this.calculateQualityScore(
      readability,
      sentiment,
      structure,
      keywords,
      engagement,
    );

    // Generate recommendations
    const { strengths, weaknesses, recommendations } =
      this.generateRecommendations(
        readability,
        sentiment,
        structure,
        keywords,
        platformOptimizations,
      );

    // AI-powered insights (optional)
    let aiInsights = '';
    if (request.includeAIInsights !== false) {
      aiInsights = await this.generateAIInsights(
        request.content,
        qualityScore,
        strengths,
        weaknesses,
      );
    }

    // Improvement priority
    const improvementPriority = this.calculateImprovementPriority(
      qualityScore,
      platformOptimizations,
    );

    const analysisTime = Date.now() - startTime;
    this.logger.log(
      `Content analysis completed in ${analysisTime}ms (overall score: ${qualityScore.overall.toFixed(1)})`,
    );

    return {
      analyzedAt: new Date(),
      content: request.content,
      contentType: request.contentType || ContentType.TEXT,
      platform: request.platform,
      qualityScore,
      readability,
      sentiment,
      structure,
      keywords,
      engagement:
        engagement ||
        ({
          predictedLikes: 0,
          predictedComments: 0,
          predictedShares: 0,
          predictedReach: 0,
          viralityScore: 0,
          confidence: 0,
          factors: {
            contentQuality: 0,
            timing: 0,
            hashtags: 0,
            visualAppeal: 0,
            callToAction: 0,
          },
        } as EngagementPrediction),
      platformOptimizations,
      overallRecommendations: recommendations,
      strengths,
      weaknesses,
      detectedTone: detectedTone.tone,
      toneConfidence: detectedTone.confidence,
      targetAudience: request.targetAudience || [],
      aiInsights,
      improvementPriority,
    };
  }

  /**
   * Analyze readability using various formulas
   */
  async analyzeReadability(content: string): Promise<ReadabilityMetrics> {
    return ReadabilityCalculator.calculateAll(content);
  }

  /**
   * Analyze sentiment using AI
   */
  async analyzeSentiment(content: string): Promise<SentimentAnalysis> {
    try {
      const prompt = `Analyze the sentiment of the following text. Return a JSON object with:
- overall: "positive", "negative", or "neutral"
- score: a number from -1 (very negative) to 1 (very positive)
- confidence: a number from 0 to 1 indicating confidence in the analysis
- emotions: an object with optional properties joy, anger, sadness, fear, surprise (each 0-1)

Text: "${content}"

Return only valid JSON, no markdown.`;

      const response = await this.llmRouter.generateCompletion({
        prompt,
        maxTokens: 200,
        temperature: 0.3,
      });

      // Parse JSON response
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const result = JSON.parse(jsonMatch[0]);
        return result;
      }
    } catch (error) {
      this.logger.warn(`Sentiment analysis failed: ${error.message}`);
    }

    // Fallback: basic sentiment analysis
    return this.basicSentimentAnalysis(content);
  }

  /**
   * Basic sentiment analysis fallback
   */
  private basicSentimentAnalysis(content: string): SentimentAnalysis {
    const positiveWords = [
      'great',
      'excellent',
      'amazing',
      'wonderful',
      'fantastic',
      'love',
      'best',
      'perfect',
      'awesome',
      'good',
      'happy',
      'excited',
    ];
    const negativeWords = [
      'bad',
      'terrible',
      'awful',
      'hate',
      'worst',
      'poor',
      'disappointing',
      'sad',
      'angry',
      'frustrated',
    ];

    const words = content.toLowerCase().split(/\s+/);
    let positiveCount = 0;
    let negativeCount = 0;

    words.forEach((word) => {
      if (positiveWords.some((pw) => word.includes(pw))) positiveCount++;
      if (negativeWords.some((nw) => word.includes(nw))) negativeCount++;
    });

    const total = positiveCount + negativeCount;
    const score =
      total > 0 ? (positiveCount - negativeCount) / total : 0;

    let overall: 'positive' | 'negative' | 'neutral' = 'neutral';
    if (score > 0.2) overall = 'positive';
    else if (score < -0.2) overall = 'negative';

    return {
      overall,
      score,
      confidence: Math.min(total / 10, 0.8),
      emotions: {
        joy: overall === 'positive' ? Math.abs(score) : 0,
        sadness: overall === 'negative' ? Math.abs(score) : 0,
      },
    };
  }

  /**
   * Predict engagement metrics
   */
  async predictEngagement(
    content: string,
    platform: Platform,
    historicalData?: any,
  ): Promise<EngagementPrediction> {
    // Analyze content factors
    const readability = await this.analyzeReadability(content);
    const structure = this.analyzeStructure(content);
    const sentiment = await this.analyzeSentiment(content);

    // Calculate factor scores (0-100)
    const contentQuality = this.calculateContentQualityScore(
      readability,
      sentiment,
      structure,
    );
    const hashtagScore = this.calculateHashtagScore(content, platform);
    const ctaScore = structure.hasCTA ? 80 : 20;

    // Platform-specific base engagement rates
    const baseRates = {
      [Platform.LINKEDIN]: { likes: 50, comments: 5, shares: 3, reach: 500 },
      [Platform.TWITTER]: { likes: 30, comments: 2, shares: 5, reach: 300 },
      [Platform.INSTAGRAM]: { likes: 100, comments: 10, shares: 5, reach: 800 },
      [Platform.FACEBOOK]: { likes: 40, comments: 4, shares: 2, reach: 400 },
    };

    const base = baseRates[platform];
    const multiplier = contentQuality / 100;

    // Calculate predictions
    const predictedLikes = Math.round(base.likes * multiplier);
    const predictedComments = Math.round(base.comments * multiplier);
    const predictedShares = Math.round(base.shares * multiplier);
    const predictedReach = Math.round(base.reach * multiplier);

    // Virality score (0-100)
    const viralityScore = Math.min(
      100,
      (predictedShares / base.shares) * 50 + contentQuality * 0.5,
    );

    return {
      predictedLikes,
      predictedComments,
      predictedShares,
      predictedReach,
      viralityScore,
      confidence: 0.7, // Base confidence
      factors: {
        contentQuality,
        timing: 50, // Default, would need actual posting time
        hashtags: hashtagScore,
        visualAppeal: structure.formatting.hasEmojis ? 70 : 40,
        callToAction: ctaScore,
      },
    };
  }

  /**
   * Optimize content for specific platform
   */
  async optimizeForPlatform(
    content: string,
    platform: Platform,
  ): Promise<PlatformOptimization> {
    const limits = this.platformLimits[platform];
    const hashtagLimits = this.platformHashtagLimits[platform];
    const structure = this.analyzeStructure(content);

    const currentScore = this.calculatePlatformScore(content, platform);
    const suggestions: OptimizationSuggestion[] = [];

    // Character count optimization
    if (structure.characterCount < limits.min) {
      suggestions.push({
        type: 'length',
        severity: 'high',
        message: `Content is too short for ${platform}. Add more detail.`,
        currentValue: structure.characterCount,
        suggestedValue: limits.optimal,
        impact: 25,
      });
    } else if (structure.characterCount > limits.max) {
      suggestions.push({
        type: 'length',
        severity: 'critical',
        message: `Content exceeds ${platform} character limit.`,
        currentValue: structure.characterCount,
        suggestedValue: limits.max,
        impact: 40,
      });
    }

    // Hashtag optimization
    const hashtagCount = (content.match(/#\w+/g) || []).length;
    if (hashtagCount < hashtagLimits.min) {
      suggestions.push({
        type: 'hashtags',
        severity: 'medium',
        message: `Add more hashtags for better visibility on ${platform}.`,
        currentValue: hashtagCount,
        suggestedValue: hashtagLimits.optimal,
        impact: 20,
      });
    } else if (hashtagCount > hashtagLimits.max) {
      suggestions.push({
        type: 'hashtags',
        severity: 'medium',
        message: `Too many hashtags. Reduce to ${hashtagLimits.optimal} for ${platform}.`,
        currentValue: hashtagCount,
        suggestedValue: hashtagLimits.optimal,
        impact: 15,
      });
    }

    // CTA optimization
    if (!structure.hasCTA) {
      suggestions.push({
        type: 'cta',
        severity: 'medium',
        message: 'Add a clear call-to-action to boost engagement.',
        currentValue: false,
        suggestedValue: true,
        impact: 30,
      });
    }

    // Platform-specific recommendations
    if (platform === Platform.LINKEDIN && !structure.formatting.hasBulletPoints) {
      suggestions.push({
        type: 'formatting',
        severity: 'low',
        message: 'Consider using bullet points for better readability on LinkedIn.',
        currentValue: false,
        suggestedValue: true,
        impact: 10,
      });
    }

    // Calculate optimized score
    const potentialGain = suggestions.reduce((sum, s) => sum + s.impact, 0);
    const optimizedScore = Math.min(100, currentScore + potentialGain);

    return {
      platform,
      currentScore,
      optimizedScore,
      suggestions,
      characterCount: {
        current: structure.characterCount,
        optimal: limits.optimal,
        max: limits.max,
      },
      hashtagRecommendations: {
        current: (content.match(/#\w+/g) || []),
        recommended: [], // Would be populated by hashtag intelligence
        optimal: hashtagLimits.optimal,
      },
    };
  }

  /**
   * Generate AI-powered improvement suggestions
   */
  async getImprovementSuggestions(
    analysis: QualityAnalysisResult,
  ): Promise<string[]> {
    const suggestions: string[] = [];

    // Readability suggestions
    if (analysis.readability.fleschReadingEase < 50) {
      suggestions.push('Simplify language for better readability');
    }

    // Sentiment suggestions
    if (analysis.sentiment.overall === 'negative') {
      suggestions.push('Consider a more positive or neutral tone');
    }

    // Structure suggestions
    if (!analysis.structure.hasCTA) {
      suggestions.push('Add a clear call-to-action');
    }

    // Platform suggestions
    analysis.platformOptimizations.forEach((opt) => {
      opt.suggestions
        .filter((s) => s.severity === 'critical' || s.severity === 'high')
        .forEach((s) => suggestions.push(s.message));
    });

    return suggestions;
  }

  /**
   * Analyze content structure
   */
  private analyzeStructure(content: string): StructureAnalysis {
    const paragraphs = content.split(/\n\n+/).filter((p) => p.trim().length > 0);
    const sentences = content.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const words = content.split(/\s+/).filter((w) => w.length > 0);

    // Detect CTA patterns
    const ctaPatterns = [
      /\b(click|visit|check out|learn more|read more|sign up|subscribe|follow|share|comment|dm|message)\b/i,
    ];
    const hasCTA = ctaPatterns.some((pattern) => pattern.test(content));

    return {
      hasIntro: paragraphs.length > 0,
      hasBody: paragraphs.length > 1,
      hasConclusion: paragraphs.length > 2,
      hasCTA,
      paragraphCount: paragraphs.length,
      sentenceCount: sentences.length,
      wordCount: words.length,
      characterCount: content.length,
      averageParagraphLength: words.length / (paragraphs.length || 1),
      formatting: {
        hasEmojis: /[\u{1F300}-\u{1F9FF}]/u.test(content),
        hasHashtags: /#\w+/.test(content),
        hasMentions: /@\w+/.test(content),
        hasLinks: /(https?:\/\/|www\.)\S+/.test(content),
        hasBulletPoints: /^[\s]*[-•*]\s/m.test(content),
        hasNumbers: /\d+/.test(content),
      },
    };
  }

  /**
   * Analyze keywords
   */
  private async analyzeKeywords(content: string): Promise<KeywordAnalysis> {
    // Simple keyword extraction (would be enhanced with NLP in production)
    const words = content
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 3);

    const frequency: Record<string, number> = {};
    words.forEach((word) => {
      frequency[word] = (frequency[word] || 0) + 1;
    });

    const sortedWords = Object.entries(frequency).sort((a, b) => b[1] - a[1]);

    return {
      primaryKeywords: sortedWords.slice(0, 5).map((e) => e[0]),
      secondaryKeywords: sortedWords.slice(5, 15).map((e) => e[0]),
      keywordDensity: Object.fromEntries(
        sortedWords
          .slice(0, 10)
          .map(([word, count]) => [word, (count / words.length) * 100]),
      ),
      missingKeywords: [],
      overusedWords: sortedWords
        .filter(([, count]) => count / words.length > 0.05)
        .map((e) => e[0]),
    };
  }

  /**
   * Detect tone of content
   */
  private async detectTone(
    content: string,
  ): Promise<{ tone: ToneType; confidence: number }> {
    // Simple pattern-based tone detection
    const professionalWords = [
      'announce',
      'implement',
      'strategy',
      'business',
      'professional',
    ];
    const casualWords = ['hey', 'cool', 'awesome', 'guys', 'fun'];
    const inspirationalWords = ['inspire', 'dream', 'believe', 'achieve', 'success'];
    const educationalWords = ['learn', 'understand', 'explain', 'tutorial', 'guide'];

    const lowerContent = content.toLowerCase();

    const scores = {
      [ToneType.PROFESSIONAL]: professionalWords.filter((w) =>
        lowerContent.includes(w),
      ).length,
      [ToneType.CASUAL]: casualWords.filter((w) => lowerContent.includes(w))
        .length,
      [ToneType.INSPIRATIONAL]: inspirationalWords.filter((w) =>
        lowerContent.includes(w),
      ).length,
      [ToneType.EDUCATIONAL]: educationalWords.filter((w) =>
        lowerContent.includes(w),
      ).length,
      [ToneType.HUMOROUS]: 0,
      [ToneType.PROMOTIONAL]: /(sale|discount|offer|buy|limited)/i.test(content)
        ? 3
        : 0,
    };

    const maxScore = Math.max(...Object.values(scores));
    const tone = (Object.entries(scores).find(
      ([, score]) => score === maxScore,
    )?.[0] || ToneType.PROFESSIONAL) as ToneType;

    return {
      tone,
      confidence: Math.min(maxScore / 5, 0.8),
    };
  }

  /**
   * Calculate overall quality score
   */
  private calculateQualityScore(
    readability: ReadabilityMetrics,
    sentiment: SentimentAnalysis,
    structure: StructureAnalysis,
    keywords: KeywordAnalysis,
    engagement: EngagementPrediction | null,
  ): QualityScoreBreakdown {
    // Readability score (0-100)
    const readabilityScore = readability.fleschReadingEase;

    // Sentiment score (convert -1 to 1 into 0-100)
    const sentimentScore = ((sentiment.score + 1) / 2) * 100;

    // Structure score
    const structureScore = this.calculateStructureScore(structure);

    // SEO score (based on keywords)
    const seoScore = Math.min(
      100,
      (keywords.primaryKeywords.length / 5) * 100,
    );

    // Engagement score
    const engagementScore = engagement ? engagement.viralityScore : 50;

    // Authenticity score (placeholder)
    const authenticityScore = 75;

    // Weights
    const weights = {
      readability: 0.2,
      sentiment: 0.15,
      engagement: 0.25,
      seo: 0.15,
      structure: 0.15,
      authenticity: 0.1,
    };

    // Calculate weighted overall score
    const overall =
      readabilityScore * weights.readability +
      sentimentScore * weights.sentiment +
      engagementScore * weights.engagement +
      seoScore * weights.seo +
      structureScore * weights.structure +
      authenticityScore * weights.authenticity;

    return {
      overall: Math.round(overall),
      readability: Math.round(readabilityScore),
      sentiment: Math.round(sentimentScore),
      engagement: Math.round(engagementScore),
      seo: Math.round(seoScore),
      structure: Math.round(structureScore),
      authenticity: Math.round(authenticityScore),
      weights,
    };
  }

  /**
   * Calculate structure score
   */
  private calculateStructureScore(structure: StructureAnalysis): number {
    let score = 50; // Base score

    if (structure.hasIntro) score += 10;
    if (structure.hasBody) score += 10;
    if (structure.hasConclusion) score += 10;
    if (structure.hasCTA) score += 20;

    // Optimal paragraph count (3-7)
    if (structure.paragraphCount >= 3 && structure.paragraphCount <= 7) {
      score += 10;
    }

    // Formatting bonuses
    if (structure.formatting.hasEmojis) score += 5;
    if (structure.formatting.hasHashtags) score += 5;
    if (structure.formatting.hasBulletPoints) score += 5;

    return Math.min(100, score);
  }

  /**
   * Calculate content quality score
   */
  private calculateContentQualityScore(
    readability: ReadabilityMetrics,
    sentiment: SentimentAnalysis,
    structure: StructureAnalysis,
  ): number {
    const readabilityScore = readability.fleschReadingEase;
    const sentimentScore = ((sentiment.score + 1) / 2) * 100;
    const structureScore = this.calculateStructureScore(structure);

    return (readabilityScore + sentimentScore + structureScore) / 3;
  }

  /**
   * Calculate hashtag score
   */
  private calculateHashtagScore(content: string, platform: Platform): number {
    const hashtags = (content.match(/#\w+/g) || []).length;
    const limits = this.platformHashtagLimits[platform];

    if (hashtags < limits.min) return 30;
    if (hashtags > limits.max) return 50;
    if (hashtags >= limits.optimal - 2 && hashtags <= limits.optimal + 2) {
      return 100;
    }
    return 70;
  }

  /**
   * Calculate platform score
   */
  private calculatePlatformScore(content: string, platform: Platform): number {
    const limits = this.platformLimits[platform];
    const structure = this.analyzeStructure(content);
    let score = 50;

    // Length score
    if (
      structure.characterCount >= limits.min &&
      structure.characterCount <= limits.max
    ) {
      score += 25;
    }

    // Hashtag score
    const hashtagScore = this.calculateHashtagScore(content, platform);
    score += hashtagScore * 0.25;

    return Math.min(100, score);
  }

  /**
   * Generate recommendations
   */
  private generateRecommendations(
    readability: ReadabilityMetrics,
    sentiment: SentimentAnalysis,
    structure: StructureAnalysis,
    keywords: KeywordAnalysis,
    platformOpts: PlatformOptimization[],
  ): {
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
  } {
    const strengths: string[] = [];
    const weaknesses: string[] = [];
    const recommendations: string[] = [];

    // Readability
    if (readability.fleschReadingEase >= 60) {
      strengths.push('Content is easy to read and understand');
    } else {
      weaknesses.push('Content may be difficult to read');
      recommendations.push('Simplify sentences and use shorter words');
    }

    // Sentiment
    if (sentiment.overall === 'positive') {
      strengths.push('Positive and engaging tone');
    } else if (sentiment.overall === 'negative') {
      weaknesses.push('Negative tone may discourage engagement');
      recommendations.push('Consider reframing in a more positive way');
    }

    // Structure
    if (structure.hasCTA) {
      strengths.push('Includes call-to-action');
    } else {
      weaknesses.push('Missing call-to-action');
      recommendations.push('Add a clear call-to-action');
    }

    if (structure.formatting.hasHashtags) {
      strengths.push('Includes relevant hashtags');
    } else {
      recommendations.push('Add relevant hashtags for better discoverability');
    }

    return { strengths, weaknesses, recommendations };
  }

  /**
   * Generate AI insights
   */
  private async generateAIInsights(
    content: string,
    qualityScore: QualityScoreBreakdown,
    strengths: string[],
    weaknesses: string[],
  ): Promise<string> {
    try {
      const prompt = `As a content marketing expert, provide 2-3 actionable insights for improving this content:

Content: "${content.substring(0, 500)}..."

Quality Score: ${qualityScore.overall}/100
Strengths: ${strengths.join(', ')}
Weaknesses: ${weaknesses.join(', ')}

Provide brief, specific recommendations.`;

      const response = await this.llmRouter.generateCompletion({
        prompt,
        maxTokens: 200,
        temperature: 0.7,
      });

      return response.content.trim();
    } catch (error) {
      this.logger.warn(`AI insights generation failed: ${error.message}`);
      return 'AI insights unavailable';
    }
  }

  /**
   * Calculate improvement priority
   */
  private calculateImprovementPriority(
    qualityScore: QualityScoreBreakdown,
    platformOpts: PlatformOptimization[],
  ): Array<{
    metric: string;
    currentScore: number;
    potentialGain: number;
    effort: 'low' | 'medium' | 'high';
  }> {
    const priorities: Array<{
      metric: string;
      currentScore: number;
      potentialGain: number;
      effort: 'low' | 'medium' | 'high';
    }> = [];

    // Analyze each metric
    const metrics = [
      { name: 'Readability', score: qualityScore.readability, effort: 'medium' as const },
      { name: 'Sentiment', score: qualityScore.sentiment, effort: 'high' as const },
      { name: 'Structure', score: qualityScore.structure, effort: 'low' as const },
      { name: 'SEO', score: qualityScore.seo, effort: 'medium' as const },
      { name: 'Engagement', score: qualityScore.engagement, effort: 'medium' as const },
    ];

    metrics.forEach((metric) => {
      if (metric.score < 70) {
        priorities.push({
          metric: metric.name,
          currentScore: metric.score,
          potentialGain: 100 - metric.score,
          effort: metric.effort,
        });
      }
    });

    // Sort by potential gain / effort
    return priorities.sort((a, b) => {
      const effortWeight = { low: 1, medium: 2, high: 3 };
      const aValue = a.potentialGain / effortWeight[a.effort];
      const bValue = b.potentialGain / effortWeight[b.effort];
      return bValue - aValue;
    });
  }
}
