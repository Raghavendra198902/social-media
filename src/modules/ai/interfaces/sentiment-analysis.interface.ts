/**
 * Advanced Sentiment Analysis Interface
 * Provides multi-dimensional emotion detection, aspect-based sentiment,
 * sarcasm detection, and contextual sentiment analysis
 */

/**
 * Core emotions detected in content
 */
export enum EmotionType {
  JOY = 'joy',
  SADNESS = 'sadness',
  ANGER = 'anger',
  FEAR = 'fear',
  SURPRISE = 'surprise',
  DISGUST = 'disgust',
  TRUST = 'trust',
  ANTICIPATION = 'anticipation',
}

/**
 * Overall sentiment polarity
 */
export enum SentimentPolarity {
  VERY_POSITIVE = 'very_positive',
  POSITIVE = 'positive',
  NEUTRAL = 'neutral',
  NEGATIVE = 'negative',
  VERY_NEGATIVE = 'very_negative',
  MIXED = 'mixed',
}

/**
 * Sentiment intensity level
 */
export enum IntensityLevel {
  VERY_LOW = 'very_low',
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  VERY_HIGH = 'very_high',
}

/**
 * Context tone of the content
 */
export enum ToneType {
  PROFESSIONAL = 'professional',
  CASUAL = 'casual',
  FORMAL = 'formal',
  HUMOROUS = 'humorous',
  SERIOUS = 'serious',
  INSPIRATIONAL = 'inspirational',
  EDUCATIONAL = 'educational',
  PROMOTIONAL = 'promotional',
  CONTROVERSIAL = 'controversial',
}

/**
 * Individual emotion score
 */
export interface EmotionScore {
  emotion: EmotionType;
  score: number; // 0-1
  confidence: number; // 0-1
  intensity: IntensityLevel;
  triggers: string[]; // Words/phrases that triggered this emotion
}

/**
 * Overall sentiment analysis result
 */
export interface SentimentScore {
  polarity: SentimentPolarity;
  score: number; // -1 (very negative) to +1 (very positive)
  confidence: number; // 0-1
  intensity: IntensityLevel;
  subjectivity: number; // 0 (objective) to 1 (subjective)
}

/**
 * Aspect-based sentiment analysis
 * Analyzes sentiment about specific topics/aspects mentioned
 */
export interface AspectSentiment {
  aspect: string; // Topic/subject (e.g., "product", "service", "price")
  mentions: string[]; // Exact mentions in text
  sentiment: SentimentScore;
  context: string; // Surrounding context
  relevance: number; // 0-1, how central this aspect is
}

/**
 * Emoji analysis result
 */
export interface EmojiAnalysis {
  emoji: string;
  count: number;
  sentiment: SentimentPolarity;
  emotionalWeight: number; // -1 to +1
  unicode: string;
}

/**
 * Sarcasm detection result
 */
export interface SarcasmDetection {
  isSarcastic: boolean;
  confidence: number; // 0-1
  indicators: string[]; // Phrases/patterns indicating sarcasm
  literalSentiment: SentimentScore; // What the text says literally
  intendedSentiment: SentimentScore; // What the text actually means
  explanation: string;
}

/**
 * Contextual factors affecting sentiment
 */
export interface ContextualFactors {
  tone: ToneType;
  targetAudience: string; // Detected target audience
  culturalContext: string; // Detected cultural references
  temporalContext: string; // Time-sensitive references
  formalityLevel: number; // 0 (very informal) to 1 (very formal)
  persuasiveness: number; // 0-1
  controversy: number; // 0-1, how controversial the content is
}

/**
 * Sentiment trend over time (for multi-part content)
 */
export interface SentimentTrend {
  segment: string; // Text segment
  position: number; // Position in content (0-1)
  sentiment: SentimentScore;
  dominantEmotion: EmotionType;
}

/**
 * Language patterns detected
 */
export interface LanguagePatterns {
  positiveWords: string[];
  negativeWords: string[];
  intensifiers: string[]; // Words that amplify sentiment (very, extremely, etc.)
  mitigators: string[]; // Words that soften sentiment (somewhat, slightly, etc.)
  negations: string[]; // Negation words that flip sentiment
  modalVerbs: string[]; // Can, should, might, etc.
  questions: string[]; // Question patterns
  imperatives: string[]; // Command patterns
}

/**
 * Comprehensive sentiment analysis result
 */
export interface ComprehensiveSentimentAnalysis {
  // Overall sentiment
  overall: SentimentScore;
  
  // Emotion analysis
  emotions: EmotionScore[];
  dominantEmotion: EmotionType;
  emotionalComplexity: number; // 0-1, how mixed emotions are
  
  // Aspect-based sentiment
  aspects: AspectSentiment[];
  
  // Emoji analysis
  emojis: EmojiAnalysis[];
  emojiSentimentAlignment: number; // 0-1, how well emojis match text sentiment
  
  // Sarcasm detection
  sarcasm: SarcasmDetection;
  
  // Contextual analysis
  context: ContextualFactors;
  
  // Language patterns
  patterns: LanguagePatterns;
  
  // Sentiment progression (for longer content)
  sentimentTrend: SentimentTrend[];
  
  // Metadata
  textLength: number;
  wordCount: number;
  sentenceCount: number;
  analyzedAt: Date;
  processingTime: number; // milliseconds
}

/**
 * Sentiment comparison between two pieces of content
 */
export interface SentimentComparison {
  contentA: ComprehensiveSentimentAnalysis;
  contentB: ComprehensiveSentimentAnalysis;
  
  // Differences
  polarityShift: number; // Change in polarity score
  emotionalShift: {
    emotion: EmotionType;
    change: number; // Change in score
  }[];
  
  // Similarity metrics
  sentimentSimilarity: number; // 0-1, how similar sentiments are
  emotionalSimilarity: number; // 0-1, how similar emotion profiles are
  toneSimilarity: number; // 0-1, how similar tones are
  
  // Recommendations
  recommendations: string[];
}

/**
 * Sentiment optimization suggestions
 */
export interface SentimentOptimization {
  currentScore: number;
  targetScore: number;
  suggestions: {
    type: 'add' | 'remove' | 'replace';
    original?: string;
    suggested: string;
    reason: string;
    impact: number; // Expected impact on sentiment score
    position?: number; // Position in text
  }[];
  expectedImprovement: number;
  preservesMeaning: boolean;
}

/**
 * Request for sentiment analysis
 */
export interface AnalyzeSentimentRequest {
  text: string;
  
  // Optional configuration
  options?: {
    detectSarcasm?: boolean;
    analyzeAspects?: boolean;
    detectEmojis?: boolean;
    analyzeTrend?: boolean; // Analyze sentiment progression
    targetTone?: ToneType; // Desired tone for optimization
    platform?: string; // Platform-specific analysis
  };
}

/**
 * Request for sentiment comparison
 */
export interface CompareSentimentRequest {
  textA: string;
  textB: string;
  options?: {
    focusAspects?: string[]; // Specific aspects to compare
    highlightDifferences?: boolean;
  };
}

/**
 * Request for sentiment optimization
 */
export interface OptimizeSentimentRequest {
  text: string;
  targetPolarity: SentimentPolarity;
  constraints?: {
    preserveTone?: boolean;
    maxChanges?: number;
    maintainLength?: boolean;
    keepKeywords?: string[];
  };
}

/**
 * Batch sentiment analysis request
 */
export interface BatchSentimentRequest {
  texts: string[];
  options?: {
    parallel?: boolean; // Process in parallel
    compareResults?: boolean; // Compare all results
  };
}

/**
 * Main sentiment analysis service interface
 */
export interface ISentimentAnalyzerService {
  /**
   * Perform comprehensive sentiment analysis on text
   */
  analyzeSentiment(request: AnalyzeSentimentRequest): Promise<ComprehensiveSentimentAnalysis>;
  
  /**
   * Compare sentiment between two pieces of content
   */
  compareSentiment(request: CompareSentimentRequest): Promise<SentimentComparison>;
  
  /**
   * Get optimization suggestions to achieve target sentiment
   */
  optimizeSentiment(request: OptimizeSentimentRequest): Promise<SentimentOptimization>;
  
  /**
   * Analyze sentiment for multiple texts
   */
  analyzeBatch(request: BatchSentimentRequest): Promise<ComprehensiveSentimentAnalysis[]>;
  
  /**
   * Detect emotions in text
   */
  detectEmotions(text: string): Promise<EmotionScore[]>;
  
  /**
   * Detect sarcasm in text
   */
  detectSarcasm(text: string): Promise<SarcasmDetection>;
  
  /**
   * Extract aspect-based sentiment
   */
  extractAspectSentiment(text: string, aspects?: string[]): Promise<AspectSentiment[]>;
  
  /**
   * Analyze emoji sentiment
   */
  analyzeEmojis(text: string): Promise<EmojiAnalysis[]>;
  
  /**
   * Get sentiment score quickly (lightweight version)
   */
  getQuickSentiment(text: string): Promise<SentimentScore>;
}
