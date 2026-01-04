/**
 * Advanced Sentiment Analysis Service
 * Provides comprehensive sentiment analysis with emotion detection,
 * sarcasm recognition, aspect-based sentiment, and contextual analysis
 */

import { Injectable, Logger } from '@nestjs/common';
import { LLMRouterService } from './llm-router.service';
import {
  ISentimentAnalyzerService,
  AnalyzeSentimentRequest,
  CompareSentimentRequest,
  OptimizeSentimentRequest,
  BatchSentimentRequest,
  ComprehensiveSentimentAnalysis,
  SentimentComparison,
  SentimentOptimization,
  EmotionScore,
  SarcasmDetection,
  AspectSentiment,
  EmojiAnalysis,
  SentimentScore,
  EmotionType,
  SentimentPolarity,
  IntensityLevel,
  ToneType,
  ContextualFactors,
  LanguagePatterns,
  SentimentTrend,
} from '../interfaces/sentiment-analysis.interface';

@Injectable()
export class SentimentAnalyzerService implements ISentimentAnalyzerService {
  private readonly logger = new Logger(SentimentAnalyzerService.name);

  // Emotion lexicons (keywords mapped to emotions)
  private readonly emotionLexicon: Map<EmotionType, string[]> = new Map([
    [EmotionType.JOY, ['happy', 'joy', 'delighted', 'pleased', 'cheerful', 'excited', 'thrilled', 'ecstatic', 'wonderful', 'amazing', 'fantastic', 'great', 'excellent', 'love', 'enjoy', 'celebrate', 'success', 'win', 'achieve', 'proud']],
    [EmotionType.SADNESS, ['sad', 'unhappy', 'depressed', 'miserable', 'disappointed', 'regret', 'sorry', 'unfortunate', 'loss', 'fail', 'miss', 'grief', 'mourn', 'tragic', 'terrible', 'awful', 'poor', 'bad']],
    [EmotionType.ANGER, ['angry', 'furious', 'outraged', 'mad', 'irritated', 'annoyed', 'frustrated', 'hate', 'disgusted', 'rage', 'fury', 'hostile', 'aggressive', 'violent', 'attack', 'fight', 'argue']],
    [EmotionType.FEAR, ['afraid', 'scared', 'frightened', 'terrified', 'anxious', 'worried', 'nervous', 'panic', 'dread', 'horror', 'threat', 'danger', 'risk', 'concern', 'alarm', 'fear']],
    [EmotionType.SURPRISE, ['surprised', 'amazed', 'astonished', 'shocked', 'stunned', 'unexpected', 'sudden', 'wow', 'incredible', 'unbelievable', 'remarkable', 'extraordinary']],
    [EmotionType.DISGUST, ['disgusted', 'revolted', 'repulsed', 'sickened', 'nasty', 'gross', 'horrible', 'offensive', 'appalling', 'despicable']],
    [EmotionType.TRUST, ['trust', 'believe', 'faith', 'confident', 'reliable', 'honest', 'sincere', 'genuine', 'authentic', 'credible', 'dependable']],
    [EmotionType.ANTICIPATION, ['anticipate', 'expect', 'hope', 'await', 'look forward', 'eager', 'excited', 'ready', 'prepare', 'upcoming', 'soon', 'future']],
  ]);

  // Sentiment words with weights
  private readonly sentimentLexicon = {
    positive: new Map([
      ['excellent', 0.9], ['amazing', 0.9], ['fantastic', 0.9], ['wonderful', 0.9],
      ['great', 0.7], ['good', 0.6], ['nice', 0.5], ['fine', 0.4],
      ['love', 0.8], ['best', 0.9], ['perfect', 0.9], ['brilliant', 0.9],
      ['awesome', 0.8], ['outstanding', 0.9], ['superb', 0.9], ['delightful', 0.8],
    ]),
    negative: new Map([
      ['terrible', -0.9], ['horrible', -0.9], ['awful', -0.9], ['worst', -0.9],
      ['bad', -0.7], ['poor', -0.6], ['disappointing', -0.7], ['sad', -0.6],
      ['hate', -0.8], ['dislike', -0.6], ['terrible', -0.9], ['pathetic', -0.8],
      ['useless', -0.8], ['fail', -0.7], ['disaster', -0.9], ['nightmare', -0.9],
    ]),
  };

  // Intensifiers and mitigators
  private readonly intensifiers = ['very', 'extremely', 'incredibly', 'absolutely', 'totally', 'completely', 'utterly', 'really', 'truly', 'exceptionally', 'remarkably'];
  private readonly mitigators = ['somewhat', 'slightly', 'a bit', 'a little', 'fairly', 'rather', 'quite', 'moderately', 'kind of', 'sort of'];
  private readonly negations = ['not', 'no', 'never', 'neither', 'nobody', 'nothing', 'nowhere', 'hardly', 'scarcely', 'barely', "n't"];

  // Sarcasm indicators
  private readonly sarcasmIndicators = [
    'yeah right', 'sure', 'oh great', 'just what I needed', 'perfect',
    'how nice', 'wonderful', 'fantastic', 'brilliant', 'genius',
  ];

  // Emoji sentiment mapping
  private readonly emojiSentiment: Map<string, number> = new Map([
    ['😊', 0.7], ['😃', 0.8], ['😄', 0.8], ['😁', 0.7], ['🙂', 0.5],
    ['😍', 0.9], ['🥰', 0.9], ['😘', 0.8], ['❤️', 0.9], ['💕', 0.8],
    ['😢', -0.7], ['😭', -0.9], ['😔', -0.6], ['😞', -0.6], ['☹️', -0.6],
    ['😠', -0.8], ['😡', -0.9], ['🤬', -1.0], ['😤', -0.7],
    ['😱', -0.7], ['😨', -0.7], ['😰', -0.6], ['😬', -0.4],
    ['🤔', 0.0], ['🙄', -0.3], ['😒', -0.5], ['😏', 0.1],
    ['👍', 0.6], ['👎', -0.6], ['🎉', 0.8], ['🔥', 0.7],
  ]);

  constructor(
    private readonly llmRouter: LLMRouterService,
  ) {}

  /**
   * Perform comprehensive sentiment analysis
   */
  async analyzeSentiment(request: AnalyzeSentimentRequest): Promise<ComprehensiveSentimentAnalysis> {
    const startTime = Date.now();
    const { text, options = {} } = request;

    this.logger.log(`Analyzing sentiment for text: ${text.substring(0, 100)}...`);

    // Parallel analysis of different aspects
    const [
      overall,
      emotions,
      emojis,
      patterns,
      context,
      sarcasm,
      aspects,
      trend,
    ] = await Promise.all([
      this.calculateOverallSentiment(text),
      this.detectEmotions(text),
      options.detectEmojis !== false ? this.analyzeEmojis(text) : Promise.resolve([]),
      this.extractLanguagePatterns(text),
      this.analyzeContext(text),
      options.detectSarcasm !== false ? this.detectSarcasm(text) : Promise.resolve(null),
      options.analyzeAspects !== false ? this.extractAspectSentiment(text) : Promise.resolve([]),
      options.analyzeTrend !== false ? this.analyzeSentimentTrend(text) : Promise.resolve([]),
    ]);

    // Calculate derived metrics
    const dominantEmotion = this.findDominantEmotion(emotions);
    const emotionalComplexity = this.calculateEmotionalComplexity(emotions);
    const emojiSentimentAlignment = this.calculateEmojiAlignment(overall, emojis);

    const processingTime = Date.now() - startTime;

    const analysis: ComprehensiveSentimentAnalysis = {
      overall,
      emotions,
      dominantEmotion,
      emotionalComplexity,
      aspects,
      emojis,
      emojiSentimentAlignment,
      sarcasm,
      context,
      patterns,
      sentimentTrend: trend,
      textLength: text.length,
      wordCount: this.countWords(text),
      sentenceCount: this.countSentences(text),
      analyzedAt: new Date(),
      processingTime,
    };

    this.logger.log(`Sentiment analysis completed in ${processingTime}ms`);
    return analysis;
  }

  /**
   * Compare sentiment between two pieces of content
   */
  async compareSentiment(request: CompareSentimentRequest): Promise<SentimentComparison> {
    const { textA, textB, options = {} } = request;

    // Analyze both texts
    const [analysisA, analysisB] = await Promise.all([
      this.analyzeSentiment({ text: textA }),
      this.analyzeSentiment({ text: textB }),
    ]);

    // Calculate shifts and similarities
    const polarityShift = analysisB.overall.score - analysisA.overall.score;
    const emotionalShift = this.calculateEmotionalShift(analysisA.emotions, analysisB.emotions);
    const sentimentSimilarity = this.calculateSentimentSimilarity(analysisA.overall, analysisB.overall);
    const emotionalSimilarity = this.calculateEmotionalSimilarity(analysisA.emotions, analysisB.emotions);
    const toneSimilarity = analysisA.context.tone === analysisB.context.tone ? 1.0 : 0.5;

    // Generate recommendations
    const recommendations = await this.generateComparisonRecommendations(analysisA, analysisB, polarityShift);

    return {
      contentA: analysisA,
      contentB: analysisB,
      polarityShift,
      emotionalShift,
      sentimentSimilarity,
      emotionalSimilarity,
      toneSimilarity,
      recommendations,
    };
  }

  /**
   * Get optimization suggestions to achieve target sentiment
   */
  async optimizeSentiment(request: OptimizeSentimentRequest): Promise<SentimentOptimization> {
    const { text, targetPolarity, constraints = {} } = request;

    // Analyze current sentiment
    const current = await this.analyzeSentiment({ text });
    const currentScore = current.overall.score;
    const targetScore = this.polarityToScore(targetPolarity);

    // Use LLM to generate optimization suggestions
    const prompt = `
Analyze the following text and provide specific suggestions to adjust its sentiment from ${current.overall.polarity} (score: ${currentScore.toFixed(2)}) to ${targetPolarity} (target score: ${targetScore.toFixed(2)}).

Text: "${text}"

Current sentiment: ${current.overall.polarity}
Target sentiment: ${targetPolarity}

Constraints:
- Preserve tone: ${constraints.preserveTone ? 'yes' : 'no'}
- Maximum changes: ${constraints.maxChanges || 'unlimited'}
- Maintain length: ${constraints.maintainLength ? 'yes' : 'no'}
- Keep keywords: ${constraints.keepKeywords?.join(', ') || 'none'}

Provide 3-5 specific suggestions in JSON format:
[{
  "type": "add|remove|replace",
  "original": "text to change (if applicable)",
  "suggested": "new text",
  "reason": "why this change helps",
  "impact": 0.1-0.3
}]
`;

    const response = await this.llmRouter.generateCompletion({
      prompt,
      temperature: 0.7,
      maxTokens: 800,
    });

    // Parse LLM response
    let suggestions = [];
    try {
      const jsonMatch = response.content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        suggestions = JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      this.logger.warn('Failed to parse optimization suggestions', error);
    }

    const expectedImprovement = suggestions.reduce((sum, s) => sum + (s.impact || 0), 0);

    return {
      currentScore,
      targetScore,
      suggestions,
      expectedImprovement,
      preservesMeaning: true,
    };
  }

  /**
   * Analyze sentiment for multiple texts
   */
  async analyzeBatch(request: BatchSentimentRequest): Promise<ComprehensiveSentimentAnalysis[]> {
    const { texts, options = {} } = request;

    if (options.parallel) {
      return Promise.all(texts.map(text => this.analyzeSentiment({ text })));
    } else {
      const results: ComprehensiveSentimentAnalysis[] = [];
      for (const text of texts) {
        results.push(await this.analyzeSentiment({ text }));
      }
      return results;
    }
  }

  /**
   * Detect emotions in text
   */
  async detectEmotions(text: string): Promise<EmotionScore[]> {
    const textLower = text.toLowerCase();
    const words = this.tokenize(textLower);
    const emotions: EmotionScore[] = [];

    // Check each emotion type
    for (const [emotion, keywords] of this.emotionLexicon.entries()) {
      let score = 0;
      let matchCount = 0;
      const triggers: string[] = [];

      for (const keyword of keywords) {
        const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
        const matches = text.match(regex);
        if (matches) {
          matchCount += matches.length;
          triggers.push(...matches);
          score += matches.length;
        }
      }

      if (score > 0) {
        // Normalize score
        const normalizedScore = Math.min(score / 10, 1.0);
        const confidence = Math.min(matchCount / 5, 1.0);

        emotions.push({
          emotion,
          score: normalizedScore,
          confidence,
          intensity: this.scoreToIntensity(normalizedScore),
          triggers: [...new Set(triggers)],
        });
      }
    }

    // Sort by score descending
    return emotions.sort((a, b) => b.score - a.score);
  }

  /**
   * Detect sarcasm in text
   */
  async detectSarcasm(text: string): Promise<SarcasmDetection> {
    const textLower = text.toLowerCase();
    
    // Rule-based detection
    const indicators: string[] = [];
    let sarcasmScore = 0;

    // Check for sarcasm indicators
    for (const indicator of this.sarcasmIndicators) {
      if (textLower.includes(indicator)) {
        indicators.push(indicator);
        sarcasmScore += 0.3;
      }
    }

    // Check for positive words with negative context
    const hasPositive = Array.from(this.sentimentLexicon.positive.keys()).some(word => 
      textLower.includes(word)
    );
    const hasNegative = Array.from(this.sentimentLexicon.negative.keys()).some(word => 
      textLower.includes(word)
    );

    if (hasPositive && hasNegative) {
      sarcasmScore += 0.2;
      indicators.push('mixed sentiment');
    }

    // Check for excessive punctuation (!!!, ???)
    if (/[!?]{2,}/.test(text)) {
      sarcasmScore += 0.1;
      indicators.push('excessive punctuation');
    }

    // Use LLM for advanced detection if score is ambiguous
    let llmDetection = null;
    if (sarcasmScore > 0.2 && sarcasmScore < 0.7) {
      const prompt = `Is the following text sarcastic? Answer with YES or NO and a brief explanation.

Text: "${text}"

Answer:`;

      const response = await this.llmRouter.generateCompletion({
        prompt,
        temperature: 0.3,
        maxTokens: 100,
      });

      llmDetection = response.content.toLowerCase().includes('yes');
      if (llmDetection) {
        sarcasmScore += 0.3;
        indicators.push('LLM detection');
      }
    }

    const isSarcastic = sarcasmScore >= 0.5;
    const literalSentiment = await this.calculateOverallSentiment(text);
    
    // If sarcastic, flip the sentiment
    const intendedSentiment = isSarcastic
      ? { ...literalSentiment, score: -literalSentiment.score }
      : literalSentiment;

    return {
      isSarcastic,
      confidence: Math.min(sarcasmScore, 1.0),
      indicators,
      literalSentiment,
      intendedSentiment,
      explanation: isSarcastic
        ? 'Text appears sarcastic based on contextual cues and mixed sentiment patterns'
        : 'No strong indicators of sarcasm detected',
    };
  }

  /**
   * Extract aspect-based sentiment
   */
  async extractAspectSentiment(text: string, aspects?: string[]): Promise<AspectSentiment[]> {
    // Use LLM to identify aspects if not provided
    if (!aspects || aspects.length === 0) {
      const prompt = `Extract the main topics/aspects discussed in this text. List 3-5 key aspects.

Text: "${text}"

Aspects (comma-separated):`;

      const response = await this.llmRouter.generateCompletion({
        prompt,
        temperature: 0.5,
        maxTokens: 100,
      });

      aspects = response.content.split(',').map(a => a.trim()).filter(a => a.length > 0);
    }

    const aspectSentiments: AspectSentiment[] = [];

    for (const aspect of aspects) {
      // Find mentions of this aspect
      const mentions: string[] = [];
      const sentences = text.split(/[.!?]+/);
      let relevantSentences = '';

      for (const sentence of sentences) {
        if (sentence.toLowerCase().includes(aspect.toLowerCase())) {
          mentions.push(sentence.trim());
          relevantSentences += sentence + '. ';
        }
      }

      if (mentions.length > 0) {
        const sentiment = await this.calculateOverallSentiment(relevantSentences);
        
        aspectSentiments.push({
          aspect,
          mentions,
          sentiment,
          context: relevantSentences.trim(),
          relevance: mentions.length / sentences.length,
        });
      }
    }

    return aspectSentiments;
  }

  /**
   * Analyze emoji sentiment
   */
  async analyzeEmojis(text: string): Promise<EmojiAnalysis[]> {
    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
    const emojis = text.match(emojiRegex) || [];
    
    const emojiCounts = new Map<string, number>();
    for (const emoji of emojis) {
      emojiCounts.set(emoji, (emojiCounts.get(emoji) || 0) + 1);
    }

    const analyses: EmojiAnalysis[] = [];
    for (const [emoji, count] of emojiCounts.entries()) {
      const weight = this.emojiSentiment.get(emoji) || 0;
      
      analyses.push({
        emoji,
        count,
        sentiment: this.scoreToPolarity(weight),
        emotionalWeight: weight,
        unicode: this.getUnicodePoint(emoji),
      });
    }

    return analyses;
  }

  /**
   * Get sentiment score quickly (lightweight version)
   */
  async getQuickSentiment(text: string): Promise<SentimentScore> {
    return this.calculateOverallSentiment(text);
  }

  // ==================== Private Helper Methods ====================

  private async calculateOverallSentiment(text: string): Promise<SentimentScore> {
    const textLower = text.toLowerCase();
    const words = this.tokenize(textLower);
    
    let score = 0;
    let wordCount = 0;
    let subjectivityScore = 0;

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      let wordScore = 0;

      // Check positive words
      if (this.sentimentLexicon.positive.has(word)) {
        wordScore = this.sentimentLexicon.positive.get(word)!;
        subjectivityScore += Math.abs(wordScore);
      }

      // Check negative words
      if (this.sentimentLexicon.negative.has(word)) {
        wordScore = this.sentimentLexicon.negative.get(word)!;
        subjectivityScore += Math.abs(wordScore);
      }

      // Apply intensifiers/mitigators
      if (i > 0) {
        const prevWord = words[i - 1];
        if (this.intensifiers.includes(prevWord)) {
          wordScore *= 1.5;
        } else if (this.mitigators.includes(prevWord)) {
          wordScore *= 0.5;
        } else if (this.negations.includes(prevWord)) {
          wordScore *= -1;
        }
      }

      if (wordScore !== 0) {
        score += wordScore;
        wordCount++;
      }
    }

    // Normalize
    const normalizedScore = wordCount > 0 ? score / wordCount : 0;
    const boundedScore = Math.max(-1, Math.min(1, normalizedScore));
    const subjectivity = Math.min(subjectivityScore / words.length, 1.0);

    return {
      polarity: this.scoreToPolarity(boundedScore),
      score: boundedScore,
      confidence: wordCount > 5 ? 0.8 : 0.5,
      intensity: this.scoreToIntensity(Math.abs(boundedScore)),
      subjectivity,
    };
  }

  private async analyzeContext(text: string): Promise<ContextualFactors> {
    // Use LLM for context analysis
    const prompt = `Analyze the context and tone of this text. Respond in JSON format.

Text: "${text}"

JSON format:
{
  "tone": "professional|casual|formal|humorous|serious|inspirational|educational|promotional|controversial",
  "targetAudience": "description",
  "formalityLevel": 0.0-1.0,
  "persuasiveness": 0.0-1.0,
  "controversy": 0.0-1.0
}`;

    const response = await this.llmRouter.generateCompletion({
      prompt,
      temperature: 0.5,
      maxTokens: 200,
    });

    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          tone: parsed.tone as ToneType,
          targetAudience: parsed.targetAudience || 'general',
          culturalContext: '',
          temporalContext: '',
          formalityLevel: parsed.formalityLevel || 0.5,
          persuasiveness: parsed.persuasiveness || 0.5,
          controversy: parsed.controversy || 0.1,
        };
      }
    } catch (error) {
      this.logger.warn('Failed to parse context analysis', error);
    }

    // Fallback
    return {
      tone: ToneType.CASUAL,
      targetAudience: 'general',
      culturalContext: '',
      temporalContext: '',
      formalityLevel: 0.5,
      persuasiveness: 0.5,
      controversy: 0.1,
    };
  }

  private extractLanguagePatterns(text: string): LanguagePatterns {
    const words = this.tokenize(text.toLowerCase());
    
    return {
      positiveWords: words.filter(w => this.sentimentLexicon.positive.has(w)),
      negativeWords: words.filter(w => this.sentimentLexicon.negative.has(w)),
      intensifiers: words.filter(w => this.intensifiers.includes(w)),
      mitigators: words.filter(w => this.mitigators.includes(w)),
      negations: words.filter(w => this.negations.includes(w)),
      modalVerbs: words.filter(w => ['can', 'could', 'may', 'might', 'must', 'should', 'would'].includes(w)),
      questions: text.match(/\?/g) || [],
      imperatives: [],
    };
  }

  private async analyzeSentimentTrend(text: string): Promise<SentimentTrend[]> {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    if (sentences.length <= 1) return [];

    const trends: SentimentTrend[] = [];
    
    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i].trim();
      const sentiment = await this.calculateOverallSentiment(sentence);
      const emotions = await this.detectEmotions(sentence);
      
      trends.push({
        segment: sentence,
        position: i / (sentences.length - 1),
        sentiment,
        dominantEmotion: emotions.length > 0 ? emotions[0].emotion : EmotionType.JOY,
      });
    }

    return trends;
  }

  private findDominantEmotion(emotions: EmotionScore[]): EmotionType {
    if (emotions.length === 0) return EmotionType.JOY;
    return emotions[0].emotion;
  }

  private calculateEmotionalComplexity(emotions: EmotionScore[]): number {
    if (emotions.length <= 1) return 0;
    
    // Calculate entropy (more emotions = higher complexity)
    const totalScore = emotions.reduce((sum, e) => sum + e.score, 0);
    let entropy = 0;
    
    for (const emotion of emotions) {
      const probability = emotion.score / totalScore;
      if (probability > 0) {
        entropy -= probability * Math.log2(probability);
      }
    }
    
    // Normalize to 0-1
    return Math.min(entropy / Math.log2(emotions.length), 1.0);
  }

  private calculateEmojiAlignment(sentiment: SentimentScore, emojis: EmojiAnalysis[]): number {
    if (emojis.length === 0) return 1.0;
    
    const avgEmojiSentiment = emojis.reduce((sum, e) => sum + e.emotionalWeight, 0) / emojis.length;
    const difference = Math.abs(sentiment.score - avgEmojiSentiment);
    
    return 1.0 - (difference / 2); // Normalize to 0-1
  }

  private calculateEmotionalShift(emotionsA: EmotionScore[], emotionsB: EmotionScore[]): Array<{ emotion: EmotionType; change: number }> {
    const shifts: Array<{ emotion: EmotionType; change: number }> = [];
    const emotionMapA = new Map(emotionsA.map(e => [e.emotion, e.score]));
    const emotionMapB = new Map(emotionsB.map(e => [e.emotion, e.score]));
    
    const allEmotions = new Set([...emotionMapA.keys(), ...emotionMapB.keys()]);
    
    for (const emotion of allEmotions) {
      const scoreA = emotionMapA.get(emotion) || 0;
      const scoreB = emotionMapB.get(emotion) || 0;
      const change = scoreB - scoreA;
      
      if (Math.abs(change) > 0.05) {
        shifts.push({ emotion, change });
      }
    }
    
    return shifts.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  }

  private calculateSentimentSimilarity(sentA: SentimentScore, sentB: SentimentScore): number {
    const difference = Math.abs(sentA.score - sentB.score);
    return 1.0 - (difference / 2);
  }

  private calculateEmotionalSimilarity(emotionsA: EmotionScore[], emotionsB: EmotionScore[]): number {
    const vectorA = this.emotionsToVector(emotionsA);
    const vectorB = this.emotionsToVector(emotionsB);
    
    // Cosine similarity
    let dotProduct = 0;
    let magA = 0;
    let magB = 0;
    
    for (let i = 0; i < vectorA.length; i++) {
      dotProduct += vectorA[i] * vectorB[i];
      magA += vectorA[i] ** 2;
      magB += vectorB[i] ** 2;
    }
    
    if (magA === 0 || magB === 0) return 0;
    return dotProduct / (Math.sqrt(magA) * Math.sqrt(magB));
  }

  private emotionsToVector(emotions: EmotionScore[]): number[] {
    const allEmotions = Object.values(EmotionType);
    const vector = new Array(allEmotions.length).fill(0);
    const emotionMap = new Map(emotions.map(e => [e.emotion, e.score]));
    
    allEmotions.forEach((emotion, index) => {
      vector[index] = emotionMap.get(emotion) || 0;
    });
    
    return vector;
  }

  private async generateComparisonRecommendations(
    analysisA: ComprehensiveSentimentAnalysis,
    analysisB: ComprehensiveSentimentAnalysis,
    polarityShift: number,
  ): Promise<string[]> {
    const recommendations: string[] = [];
    
    if (Math.abs(polarityShift) > 0.3) {
      recommendations.push(
        `Significant sentiment shift detected (${polarityShift > 0 ? 'more positive' : 'more negative'}). ` +
        `Consider ${polarityShift > 0 ? 'maintaining' : 'adjusting'} this tone for consistency.`
      );
    }
    
    if (analysisB.emotionalComplexity > analysisA.emotionalComplexity + 0.2) {
      recommendations.push('Second text shows more emotional complexity. This may engage audience better.');
    }
    
    if (analysisB.emojiSentimentAlignment < 0.6) {
      recommendations.push('Emojis in second text may not align well with written sentiment.');
    }
    
    if (analysisB.sarcasm?.isSarcastic && !analysisA.sarcasm?.isSarcastic) {
      recommendations.push('Second text contains sarcasm which may be misinterpreted.');
    }
    
    return recommendations;
  }

  private polarityToScore(polarity: SentimentPolarity): number {
    const map: Record<SentimentPolarity, number> = {
      [SentimentPolarity.VERY_POSITIVE]: 0.8,
      [SentimentPolarity.POSITIVE]: 0.4,
      [SentimentPolarity.NEUTRAL]: 0.0,
      [SentimentPolarity.NEGATIVE]: -0.4,
      [SentimentPolarity.VERY_NEGATIVE]: -0.8,
      [SentimentPolarity.MIXED]: 0.0,
    };
    return map[polarity];
  }

  private scoreToPolarity(score: number): SentimentPolarity {
    if (score > 0.5) return SentimentPolarity.VERY_POSITIVE;
    if (score > 0.15) return SentimentPolarity.POSITIVE;
    if (score > -0.15) return SentimentPolarity.NEUTRAL;
    if (score > -0.5) return SentimentPolarity.NEGATIVE;
    return SentimentPolarity.VERY_NEGATIVE;
  }

  private scoreToIntensity(score: number): IntensityLevel {
    if (score > 0.8) return IntensityLevel.VERY_HIGH;
    if (score > 0.6) return IntensityLevel.HIGH;
    if (score > 0.4) return IntensityLevel.MEDIUM;
    if (score > 0.2) return IntensityLevel.LOW;
    return IntensityLevel.VERY_LOW;
  }

  private tokenize(text: string): string[] {
    return text.toLowerCase()
      .replace(/[^\w\s'-]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 0);
  }

  private countWords(text: string): number {
    return this.tokenize(text).length;
  }

  private countSentences(text: string): number {
    return (text.match(/[.!?]+/g) || []).length || 1;
  }

  private getUnicodePoint(emoji: string): string {
    return emoji.codePointAt(0)?.toString(16).toUpperCase() || '';
  }
}
