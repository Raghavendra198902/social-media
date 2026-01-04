import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { HashtagPerformance } from '../../analytics/hashtag-performance.entity';

interface PlatformHashtagRules {
  minTags: number;
  maxTags: number;
  strategy: 'inline' | 'end' | 'separate';
}

@Injectable()
export class HashtagIntelligenceService {
  private readonly logger = new Logger(HashtagIntelligenceService.name);

  constructor(
    @InjectRepository(HashtagPerformance)
    private readonly hashtagRepository: Repository<HashtagPerformance>,
  ) {}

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

    // Remove duplicates
    const uniqueHashtags = Array.from(new Set(hashtags));
    
    // Rank by historical performance
    const rankedHashtags = await this.rankHashtagsByPerformance(uniqueHashtags, platform);
    
    // Limit to platform rules
    const selectedHashtags = rankedHashtags.slice(0, rules.maxTags);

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
    try {
      // Get performance data for the last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const performanceData = await this.hashtagRepository.find({
        where: {
          platform,
          lastUsed: MoreThan(thirtyDaysAgo),
        },
        select: ['hashtag', 'engagementRate', 'impressions', 'useCount'],
      });

      // Create a performance map
      const performanceMap = new Map<string, number>();
      performanceData.forEach(perf => {
        // Score = engagement rate * 0.6 + (impressions/1000) * 0.3 + usage count * 0.1
        const score = 
          perf.engagementRate * 0.6 + 
          (perf.impressions / 1000) * 0.3 + 
          perf.useCount * 0.1;
        performanceMap.set(perf.hashtag.toLowerCase(), score);
      });

      // Sort hashtags by performance score
      return hashtags.sort((a, b) => {
        const scoreA = performanceMap.get(a.toLowerCase()) || 0;
        const scoreB = performanceMap.get(b.toLowerCase()) || 0;
        return scoreB - scoreA; // Descending order
      });
    } catch (error) {
      this.logger.warn(`Failed to rank hashtags by performance: ${error.message}`);
      return hashtags; // Return unsorted if query fails
    }
  }

  async updateHashtagPerformance(
    hashtag: string,
    platform: string,
    impressions: number,
    engagementRate: number,
  ): Promise<void> {
    try {
      let performance = await this.hashtagRepository.findOne({
        where: { hashtag: hashtag.toLowerCase(), platform },
      });

      if (!performance) {
        // Create new record
        performance = this.hashtagRepository.create({
          hashtag: hashtag.toLowerCase(),
          platform,
          impressions: impressions,
          engagementRate: engagementRate,
          useCount: 1,
          lastUsed: new Date(),
        });
      } else {
        // Update existing record
        const newUsageCount = performance.useCount + 1;
        
        // Calculate moving average for engagement rate
        performance.engagementRate = 
          (performance.engagementRate * performance.useCount + engagementRate) / newUsageCount;
        
        performance.impressions += impressions;
        performance.useCount = newUsageCount;
        performance.lastUsed = new Date();
      }

      await this.hashtagRepository.save(performance);
      this.logger.log(`Updated performance for ${hashtag}: ${engagementRate}% engagement`);
    } catch (error) {
      this.logger.error(`Failed to update hashtag performance: ${error.message}`);
    }
  }

  async getTopPerformingHashtags(
    platform: string,
    limit: number = 20,
  ): Promise<HashtagPerformance[]> {
    return this.hashtagRepository.find({
      where: { platform },
      order: { engagementRate: 'DESC' },
      take: limit,
    });
  }

  async getTrendingHashtags(
    platform: string,
    limit: number = 10,
  ): Promise<HashtagPerformance[]> {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return this.hashtagRepository.find({
      where: {
        platform,
        lastUsed: MoreThan(sevenDaysAgo),
      },
      order: { useCount: 'DESC', engagementRate: 'DESC' },
      take: limit,
    });
  }

  async getHashtagAnalytics(hashtag: string, platform: string): Promise<any> {
    const performance = await this.hashtagRepository.findOne({
      where: { hashtag: hashtag.toLowerCase(), platform },
    });

    if (!performance) {
      return {
        hashtag,
        platform,
        exists: false,
        message: 'No performance data available',
      };
    }

    return {
      hashtag: performance.hashtag,
      platform: performance.platform,
      totalImpressions: performance.impressions,
      avgEngagementRate: performance.engagementRate,
      usageCount: performance.useCount,
      lastUsed: performance.lastUsed,
      score: this.calculateScore(performance),
      recommendation: this.getRecommendation(performance),
    };
  }

  private calculateScore(performance: HashtagPerformance): number {
    return (
      performance.engagementRate * 0.6 +
      (performance.impressions / 1000) * 0.3 +
      performance.useCount * 0.1
    );
  }

  private getRecommendation(performance: HashtagPerformance): string {
    const score = this.calculateScore(performance);
    
    if (score > 10) return 'Highly Recommended';
    if (score > 5) return 'Recommended';
    if (score > 2) return 'Consider Using';
    return 'Use with Caution';
  }
}
