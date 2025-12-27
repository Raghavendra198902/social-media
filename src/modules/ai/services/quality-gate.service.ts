import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class QualityGateService {
  private readonly logger = new Logger(QualityGateService.name);

  async validate(content: string, topic: string, platform: string): Promise<boolean> {
    this.logger.log(`Validating content for ${platform}`);

    // Check 1: Minimum length
    if (content.length < 50) {
      this.logger.warn('Content too short');
      return false;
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
      this.logger.warn(`Content exceeds max length for ${platform}`);
      return false;
    }

    // Check 3: Contains topic keywords
    const topicKeywords = topic.toLowerCase().split(' ');
    const contentLower = content.toLowerCase();
    const hasTopicKeywords = topicKeywords.some(keyword => 
      contentLower.includes(keyword)
    );
    if (!hasTopicKeywords) {
      this.logger.warn('Content does not match topic');
      return false;
    }

    // Check 4: Not too promotional or spammy
    const spamKeywords = ['buy now', 'click here', 'limited offer', 'act now'];
    const isSpammy = spamKeywords.some(spam => contentLower.includes(spam));
    if (isSpammy) {
      this.logger.warn('Content appears spammy');
      return false;
    }

    // Check 5: Has sufficient technical value (basic check)
    const technicalIndicators = [
      'architecture', 'design', 'pattern', 'practice', 'implementation',
      'strategy', 'approach', 'system', 'performance', 'scale',
    ];
    const hasTechnicalValue = technicalIndicators.some(indicator => 
      contentLower.includes(indicator)
    );
    if (!hasTechnicalValue) {
      this.logger.warn('Content lacks technical depth');
      return false;
    }

    this.logger.log('Content passed all quality checks');
    return true;
  }

  async checkGrammar(content: string): Promise<boolean> {
    // TODO: Integrate with grammar checking service
    return true;
  }

  async checkDuplicates(content: string): Promise<boolean> {
    // TODO: Check against existing posts
    return true;
  }
}
