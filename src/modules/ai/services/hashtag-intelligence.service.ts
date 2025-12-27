import { Injectable, Logger } from '@nestjs/common';

interface PlatformHashtagRules {
  minTags: number;
  maxTags: number;
  strategy: 'inline' | 'end' | 'separate';
}

@Injectable()
export class HashtagIntelligenceService {
  private readonly logger = new Logger(HashtagIntelligenceService.name);

  private readonly platformRules: Record<string, PlatformHashtagRules> = {
    linkedin: { minTags: 3, maxTags: 7, strategy: 'end' },
    x: { minTags: 1, maxTags: 3, strategy: 'inline' },
    instagram: { minTags: 10, maxTags: 20, strategy: 'separate' },
    facebook: { minTags: 1, maxTags: 5, strategy: 'inline' },
  };

  private readonly technicalHashtags = {
    architecture: ['#SoftwareArchitecture', '#SystemDesign', '#CloudArchitecture'],
    cicd: ['#CICD', '#DevOps', '#Automation', '#ContinuousIntegration'],
    kubernetes: ['#Kubernetes', '#K8s', '#CloudNative', '#ContainerOrchestration'],
    api: ['#API', '#APIDesign', '#RESTful', '#GraphQL'],
    database: ['#Database', '#SQL', '#NoSQL', '#DataEngineering'],
    cloud: ['#CloudComputing', '#AWS', '#Azure', '#GCP'],
    microservices: ['#Microservices', '#DistributedSystems', '#ServiceMesh'],
    performance: ['#Performance', '#Optimization', '#ScalingSystems'],
    security: ['#CyberSecurity', '#AppSec', '#SecureCode'],
    general: ['#SoftwareEngineering', '#Programming', '#TechTips', '#CodingBestPractices'],
  };

  async generateHashtags(
    content: string,
    topic: string,
    platform: string,
  ): Promise<string[]> {
    this.logger.log(`Generating hashtags for ${platform}`);

    const rules = this.platformRules[platform] || this.platformRules.linkedin;
    const hashtags: string[] = [];

    // Extract keywords from content and topic
    const keywords = this.extractKeywords(content, topic);

    // Map keywords to hashtags
    for (const keyword of keywords) {
      const categoryHashtags = this.getHashtagsForKeyword(keyword);
      hashtags.push(...categoryHashtags);
    }

    // Add general technical hashtags
    hashtags.push(...this.technicalHashtags.general.slice(0, 2));

    // Remove duplicates and limit to platform rules
    const uniqueHashtags = Array.from(new Set(hashtags));
    const selectedHashtags = uniqueHashtags.slice(0, rules.maxTags);

    // Ensure minimum tags
    if (selectedHashtags.length < rules.minTags) {
      const additionalTags = this.technicalHashtags.general.slice(
        0,
        rules.minTags - selectedHashtags.length,
      );
      selectedHashtags.push(...additionalTags);
    }

    this.logger.log(`Generated ${selectedHashtags.length} hashtags: ${selectedHashtags.join(', ')}`);
    return selectedHashtags;
  }

  private extractKeywords(content: string, topic: string): string[] {
    const combined = `${content} ${topic}`.toLowerCase();
    const keywords: string[] = [];

    // Check for category keywords
    Object.keys(this.technicalHashtags).forEach(category => {
      if (combined.includes(category)) {
        keywords.push(category);
      }
    });

    return keywords;
  }

  private getHashtagsForKeyword(keyword: string): string[] {
    return this.technicalHashtags[keyword] || [];
  }

  async rankHashtagsByPerformance(
    hashtags: string[],
    platform: string,
  ): Promise<string[]> {
    // TODO: Query hashtag_performance table and rank by engagement
    return hashtags;
  }

  async updateHashtagPerformance(
    hashtag: string,
    platform: string,
    impressions: number,
    engagementRate: number,
  ): Promise<void> {
    // TODO: Update hashtag_performance table
    this.logger.log(`Updated performance for ${hashtag}: ${engagementRate}% engagement`);
  }
}
