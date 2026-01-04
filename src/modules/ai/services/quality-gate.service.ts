import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Content } from '../../content/content.entity';

interface GrammarIssue {
  message: string;
  offset: number;
  length: number;
  type: string;
}

interface QualityCheckResult {
  passed: boolean;
  score: number;
  issues: string[];
  suggestions: string[];
}

@Injectable()
export class QualityGateService {
  private readonly logger = new Logger(QualityGateService.name);

  constructor(
    @InjectRepository(Content)
    private readonly contentRepository: Repository<Content>,
  ) {}

  async validate(content: string, topic: string, platform: string): Promise<boolean> {
    const result = await this.comprehensiveValidation(content, topic, platform);
    return result.passed && result.score >= 70; // 70% threshold
  }

  async comprehensiveValidation(
    content: string,
    topic: string,
    platform: string,
  ): Promise<QualityCheckResult> {
    this.logger.log(`Comprehensive validation for ${platform}`);

    const issues: string[] = [];
    const suggestions: string[] = [];
    let score = 100;

    // Check 1: Minimum length
    if (content.length < 50) {
      issues.push('Content too short (minimum 50 characters)');
      score -= 30;
    }

    // Check 2: Maximum length based on platform
    const maxLengths = {
      linkedin: 3000,
      x: 280,
      instagram: 2200,
      facebook: 63206,
    };
    const maxLength = maxLengths[platform] || 3000;
    if (content.length > maxLength) {
      issues.push(`Content exceeds max length for ${platform} (${content.length}/${maxLength})`);
      score -= 40;
    }

    // Check 3: Contains topic keywords
    const topicKeywords = topic.toLowerCase().split(' ');
    const contentLower = content.toLowerCase();
    const hasTopicKeywords = topicKeywords.some(keyword => 
      keyword.length > 3 && contentLower.includes(keyword)
    );
    if (!hasTopicKeywords) {
      issues.push('Content does not match topic keywords');
      score -= 20;
    }

    // Check 4: Not too promotional or spammy
    const spamKeywords = ['buy now', 'click here', 'limited offer', 'act now', 'free trial'];
    const spamCount = spamKeywords.filter(spam => contentLower.includes(spam)).length;
    if (spamCount > 0) {
      issues.push(`Content contains ${spamCount} promotional phrase(s)`);
      score -= spamCount * 10;
    }

    // Check 5: Technical value
    const technicalIndicators = [
      'architecture', 'design', 'pattern', 'practice', 'implementation',
      'strategy', 'approach', 'system', 'performance', 'scale',
      'code', 'development', 'engineering', 'solution', 'framework',
    ];
    const technicalScore = technicalIndicators.filter(indicator => 
      contentLower.includes(indicator)
    ).length;
    
    if (technicalScore === 0) {
      issues.push('Content lacks technical depth');
      score -= 15;
    } else if (technicalScore === 1) {
      suggestions.push('Consider adding more technical insights');
      score -= 5;
    }

    // Check 6: Readability
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgSentenceLength = content.length / sentences.length;
    
    if (avgSentenceLength > 150) {
      suggestions.push('Consider breaking down long sentences for better readability');
      score -= 5;
    }

    // Check 7: Grammar check
    const grammarIssues = await this.checkGrammar(content);
    if (grammarIssues.length > 0) {
      issues.push(`Found ${grammarIssues.length} grammar/spelling issue(s)`);
      score -= Math.min(grammarIssues.length * 3, 15); // Cap at 15 points
    }

    // Check 8: Duplicate content check
    const isDuplicate = await this.checkDuplicates(content);
    if (isDuplicate) {
      issues.push('Content appears to be duplicate or very similar to existing post');
      score -= 25;
    }

    // Check 9: Engagement potential
    const engagementScore = this.assessEngagementPotential(content);
    if (engagementScore < 50) {
      suggestions.push('Content may have low engagement potential. Consider adding questions or CTAs');
      score -= 10;
    }

    // Check 10: Professional tone
    const unprofessionalWords = ['lol', 'omg', 'wtf', 'damn'];
    const unprofessionalCount = unprofessionalWords.filter(word => 
      contentLower.includes(word)
    ).length;
    
    if (unprofessionalCount > 0 && platform === 'linkedin') {
      issues.push('Content contains unprofessional language for LinkedIn');
      score -= unprofessionalCount * 5;
    }

    const finalScore = Math.max(0, Math.min(100, score));
    const passed = issues.length === 0 || finalScore >= 70;

    this.logger.log(`Quality check: ${passed ? 'PASSED' : 'FAILED'} (Score: ${finalScore}/100, Issues: ${issues.length})`);

    return {
      passed,
      score: finalScore,
      issues,
      suggestions,
    };
  }

  async checkGrammar(content: string): Promise<GrammarIssue[]> {
    const issues: GrammarIssue[] = [];

    // Basic grammar checks (can be enhanced with external API like LanguageTool)
    
    // Check for double spaces
    const doubleSpaceMatches = content.matchAll(/  +/g);
    for (const match of doubleSpaceMatches) {
      issues.push({
        message: 'Multiple consecutive spaces',
        offset: match.index || 0,
        length: match[0].length,
        type: 'spacing',
      });
    }

    // Check for missing capitalization after period
    const sentenceStartRegex = /\. [a-z]/g;
    const sentenceMatches = content.matchAll(sentenceStartRegex);
    for (const match of sentenceMatches) {
      issues.push({
        message: 'Sentence should start with capital letter',
        offset: (match.index || 0) + 2,
        length: 1,
        type: 'capitalization',
      });
    }

    // Check for common typos
    const typos = {
      'recieve': 'receive',
      'occured': 'occurred',
      'seperating': 'separating',
      'untill': 'until',
      'similiar': 'similar',
    };

    Object.entries(typos).forEach(([wrong, correct]) => {
      const regex = new RegExp(`\\b${wrong}\\b`, 'gi');
      const matches = content.matchAll(regex);
      for (const match of matches) {
        issues.push({
          message: `Possible typo: "${wrong}" should be "${correct}"`,
          offset: match.index || 0,
          length: wrong.length,
          type: 'spelling',
        });
      }
    });

    // Check for incomplete sentences
    const lines = content.split('\n').filter(line => line.trim().length > 0);
    lines.forEach((line, index) => {
      const trimmed = line.trim();
      if (trimmed.length > 10 && !trimmed.match(/[.!?]$/)) {
        const offset = content.indexOf(line);
        if (offset >= 0) {
          issues.push({
            message: 'Incomplete sentence (missing punctuation)',
            offset,
            length: line.length,
            type: 'punctuation',
          });
        }
      }
    });

    return issues;
  }

  async checkDuplicates(content: string): Promise<boolean> {
    try {
      // Get existing content from last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const existingContent = await this.contentRepository
        .createQueryBuilder('content')
        .where('content.createdAt > :date', { date: thirtyDaysAgo })
        .select(['content.content'])
        .getMany();

      // Calculate similarity scores
      const contentLower = content.toLowerCase().trim();
      const threshold = 0.85; // 85% similarity threshold

      for (const existing of existingContent) {
        const existingLower = existing.body.toLowerCase().trim();
        const similarity = this.calculateSimilarity(contentLower, existingLower);
        
        if (similarity >= threshold) {
          this.logger.warn(`Found similar content with ${(similarity * 100).toFixed(1)}% similarity`);
          return true;
        }
      }

      return false;
    } catch (error) {
      this.logger.error(`Error checking duplicates: ${error.message}`);
      return false; // Don't fail validation if check fails
    }
  }

  private calculateSimilarity(str1: string, str2: string): number {
    // Simple Jaccard similarity (can be enhanced with Levenshtein or other algorithms)
    const words1 = new Set(str1.split(/\s+/));
    const words2 = new Set(str2.split(/\s+/));

    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);

    return intersection.size / union.size;
  }

  private assessEngagementPotential(content: string): number {
    let score = 50; // Base score

    const contentLower = content.toLowerCase();

    // Positive indicators
    const questions = content.match(/\?/g);
    if (questions && questions.length > 0) score += 15;

    const emojis = content.match(/[\u{1F300}-\u{1F9FF}]/gu);
    if (emojis && emojis.length > 0 && emojis.length <= 5) score += 10;

    const callToActions = ['share', 'comment', 'thoughts', 'think', 'experience', 'agree', 'let me know'];
    const ctaCount = callToActions.filter(cta => contentLower.includes(cta)).length;
    score += ctaCount * 5;

    const numbers = content.match(/\d+/g);
    if (numbers && numbers.length > 0) score += 10; // Numbers attract attention

    // Negative indicators
    if (content.length < 100) score -= 20; // Too short
    if (content.length > 2000) score -= 10; // Too long

    const allCaps = content.match(/[A-Z]{4,}/g);
    if (allCaps && allCaps.length > 2) score -= 15; // Shouting

    return Math.max(0, Math.min(100, score));
  }

  async getQualityReport(content: string, topic: string, platform: string): Promise<any> {
    const result = await this.comprehensiveValidation(content, topic, platform);
    const engagementScore = this.assessEngagementPotential(content);

    return {
      overall: result,
      engagement: {
        score: engagementScore,
        recommendation: this.getEngagementRecommendation(engagementScore),
      },
      stats: {
        length: content.length,
        sentences: content.split(/[.!?]+/).filter(s => s.trim().length > 0).length,
        words: content.split(/\s+/).length,
        paragraphs: content.split('\n\n').filter(p => p.trim().length > 0).length,
      },
    };
  }

  private getEngagementRecommendation(score: number): string {
    if (score >= 80) return 'Excellent engagement potential!';
    if (score >= 60) return 'Good engagement potential';
    if (score >= 40) return 'Average engagement potential - consider improvements';
    return 'Low engagement potential - significant improvements needed';
  }
}
