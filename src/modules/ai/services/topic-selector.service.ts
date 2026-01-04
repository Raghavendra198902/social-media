import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { TopicHistory, TopicTrend } from '../entities/topic-history.entity';

interface TopicScore {
  topic: string;
  score: number;
  reason: string;
}

@Injectable()
export class TopicSelectorService {
  private readonly logger = new Logger(TopicSelectorService.name);

  private readonly topicPool = [
    { topic: 'Microservices Architecture Best Practices', category: 'architecture', keywords: ['microservices', 'architecture', 'design'] },
    { topic: 'CI/CD Pipeline Optimization', category: 'devops', keywords: ['cicd', 'automation', 'deployment'] },
    { topic: 'Cloud Native Design Patterns', category: 'cloud', keywords: ['cloud', 'native', 'patterns'] },
    { topic: 'API Design & RESTful Best Practices', category: 'api', keywords: ['api', 'rest', 'design'] },
    { topic: 'Database Indexing Strategies', category: 'database', keywords: ['database', 'performance', 'sql'] },
    { topic: 'System Design for High Availability', category: 'architecture', keywords: ['system-design', 'scalability', 'reliability'] },
    { topic: 'Kubernetes Production Tips', category: 'devops', keywords: ['kubernetes', 'k8s', 'containers'] },
    { topic: 'GraphQL vs REST: When to Use Each', category: 'api', keywords: ['graphql', 'rest', 'api'] },
    { topic: 'Event-Driven Architecture Patterns', category: 'architecture', keywords: ['events', 'messaging', 'async'] },
    { topic: 'Monitoring & Observability Best Practices', category: 'devops', keywords: ['monitoring', 'observability', 'logging'] },
    { topic: 'Security in Modern Applications', category: 'security', keywords: ['security', 'authentication', 'encryption'] },
    { topic: 'Docker Multi-Stage Builds', category: 'devops', keywords: ['docker', 'containers', 'optimization'] },
    { topic: 'Caching Strategies for Performance', category: 'performance', keywords: ['caching', 'redis', 'performance'] },
    { topic: 'Serverless Architecture Patterns', category: 'cloud', keywords: ['serverless', 'lambda', 'functions'] },
    { topic: 'Message Queue Design Patterns', category: 'architecture', keywords: ['messaging', 'queue', 'kafka'] },
    { topic: 'TypeScript Advanced Features', category: 'programming', keywords: ['typescript', 'javascript', 'programming'] },
    { topic: 'Machine Learning in Production', category: 'ai', keywords: ['ml', 'ai', 'production'] },
    { topic: 'Web Performance Optimization', category: 'performance', keywords: ['web', 'performance', 'optimization'] },
    { topic: 'Git Workflow Best Practices', category: 'devops', keywords: ['git', 'version-control', 'workflow'] },
    { topic: 'Testing Strategies for Microservices', category: 'testing', keywords: ['testing', 'qa', 'automation'] },
  ];

  constructor(
    @InjectRepository(TopicHistory)
    private readonly topicHistoryRepository: Repository<TopicHistory>,
    @InjectRepository(TopicTrend)
    private readonly topicTrendRepository: Repository<TopicTrend>,
  ) {}

  async selectTopic(userId: string, platform: string, preferences?: any): Promise<string> {
    this.logger.log(`ML-based topic selection for user ${userId} on ${platform}`);

    // 1. Get recent topics (last 14 days) to avoid repetition
    const recentTopics = await this.getRecentTopics(userId, 14);
    
    // 2. Get user's historical performance by topic
    const topicPerformance = await this.getTopicPerformance(userId);
    
    // 3. Get global trending topics
    const trendingTopics = await this.getTrendingTopics();
    
    // 4. Filter out recent topics
    const availableTopics = this.topicPool.filter(
      t => !recentTopics.includes(t.topic)
    );

    if (availableTopics.length === 0) {
      this.logger.warn('All topics used recently, resetting pool');
      return this.topicPool[Math.floor(Math.random() * this.topicPool.length)].topic;
    }

    // 5. Score each available topic using ML-based algorithm
    const scoredTopics = await this.scoreTopics(
      availableTopics,
      topicPerformance,
      trendingTopics,
      preferences,
      platform
    );

    // 6. Select topic using weighted random selection
    const selectedTopic = this.weightedRandomSelection(scoredTopics);
    
    this.logger.log(`Selected topic: ${selectedTopic.topic} (score: ${selectedTopic.score}, reason: ${selectedTopic.reason})`);
    
    // 7. Record the selection
    await this.recordTopicUsage(userId, selectedTopic.topic, platform);
    
    return selectedTopic.topic;
  }

  private async scoreTopics(
    topics: any[],
    performance: Map<string, number>,
    trending: Map<string, number>,
    preferences: any,
    platform: string
  ): Promise<TopicScore[]> {
    return topics.map(topicData => {
      let score = 100; // Base score
      let reasons: string[] = [];

      // Factor 1: Historical performance (weight: 30%)
      const perfScore = performance.get(topicData.topic) || 0;
      score += perfScore * 0.3;
      if (perfScore > 0) {
        reasons.push(`historical:${perfScore.toFixed(1)}`);
      }

      // Factor 2: Global trending (weight: 20%)
      const trendScore = trending.get(topicData.topic) || 0;
      score += trendScore * 0.2;
      if (trendScore > 0) {
        reasons.push(`trending:${trendScore.toFixed(1)}`);
      }

      // Factor 3: User preferences (weight: 25%)
      if (preferences?.preferredTopics) {
        const matchesPreference = preferences.preferredTopics.some((pref: string) =>
          topicData.keywords.some((kw: string) => kw.toLowerCase().includes(pref.toLowerCase()))
        );
        if (matchesPreference) {
          score += 25;
          reasons.push('matches-preference');
        }
      }

      // Factor 4: Excluded topics (weight: -100)
      if (preferences?.excludedTopics) {
        const isExcluded = preferences.excludedTopics.some((excl: string) =>
          topicData.topic.toLowerCase().includes(excl.toLowerCase())
        );
        if (isExcluded) {
          score -= 100;
          reasons.push('excluded');
        }
      }

      // Factor 5: Category diversity (weight: 15%)
      // Encourage variety in categories
      score += Math.random() * 15;
      reasons.push('diversity-boost');

      // Factor 6: Platform optimization (weight: 10%)
      if (platform === 'linkedin' && topicData.category === 'architecture') {
        score += 10;
        reasons.push('linkedin-optimized');
      } else if (platform === 'x' && topicData.category === 'devops') {
        score += 10;
        reasons.push('x-optimized');
      }

      return {
        topic: topicData.topic,
        score: Math.max(0, score),
        reason: reasons.join(', '),
      };
    });
  }

  private weightedRandomSelection(scoredTopics: TopicScore[]): TopicScore {
    // Sort by score
    scoredTopics.sort((a, b) => b.score - a.score);

    // Use top 5 topics with weighted probability
    const topTopics = scoredTopics.slice(0, Math.min(5, scoredTopics.length));
    const totalScore = topTopics.reduce((sum, t) => sum + t.score, 0);

    let random = Math.random() * totalScore;
    
    for (const topic of topTopics) {
      random -= topic.score;
      if (random <= 0) {
        return topic;
      }
    }

    return topTopics[0];
  }

  async getRecentTopics(userId: string, days: number = 7): Promise<string[]> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const recentHistory = await this.topicHistoryRepository.find({
      where: {
        userId,
        usedAt: MoreThan(cutoffDate),
      },
      select: ['topic'],
    });

    return recentHistory.map(h => h.topic);
  }

  private async getTopicPerformance(userId: string): Promise<Map<string, number>> {
    const history = await this.topicHistoryRepository.find({
      where: { userId },
      select: ['topic', 'engagementRate'],
    });

    const performanceMap = new Map<string, number>();
    
    history.forEach(h => {
      const current = performanceMap.get(h.topic) || 0;
      performanceMap.set(h.topic, Math.max(current, h.engagementRate));
    });

    return performanceMap;
  }

  private async getTrendingTopics(): Promise<Map<string, number>> {
    const trends = await this.topicTrendRepository.find({
      order: { trendScore: 'DESC' },
      take: 20,
    });

    const trendMap = new Map<string, number>();
    trends.forEach(t => {
      trendMap.set(t.topic, t.trendScore);
    });

    return trendMap;
  }

  private async recordTopicUsage(userId: string, topic: string, platform: string): Promise<void> {
    const history = this.topicHistoryRepository.create({
      userId,
      topic,
      platform,
      usedAt: new Date(),
    });

    await this.topicHistoryRepository.save(history);

    // Update trend data
    let trend = await this.topicTrendRepository.findOne({ where: { topic } });
    
    if (!trend) {
      trend = this.topicTrendRepository.create({
        topic,
        category: this.getCategoryForTopic(topic),
        trendScore: 1,
        totalUses: 1,
        lastUsed: new Date(),
      });
    } else {
      trend.totalUses += 1;
      trend.lastUsed = new Date();
      trend.trendScore = this.calculateTrendScore(trend);
    }

    await this.topicTrendRepository.save(trend);
  }

  private getCategoryForTopic(topic: string): string {
    const topicData = this.topicPool.find(t => t.topic === topic);
    return topicData?.category || 'general';
  }

  private calculateTrendScore(trend: TopicTrend): number {
    const daysSinceLastUse = trend.lastUsed
      ? (Date.now() - new Date(trend.lastUsed).getTime()) / (1000 * 60 * 60 * 24)
      : 30;

    // Trend score decreases over time
    const recencyScore = Math.max(0, 100 - daysSinceLastUse * 2);
    const usageScore = Math.min(100, trend.totalUses * 5);
    const engagementScore = trend.avgEngagement * 100;

    return (recencyScore * 0.3 + usageScore * 0.3 + engagementScore * 0.4);
  }

  async updateTopicEngagement(
    userId: string,
    topic: string,
    engagement: { likes: number; comments: number; shares: number }
  ): Promise<void> {
    const history = await this.topicHistoryRepository.findOne({
      where: { userId, topic },
      order: { usedAt: 'DESC' },
    });

    if (history) {
      history.likes = engagement.likes;
      history.comments = engagement.comments;
      history.shares = engagement.shares;
      history.engagementRate = this.calculateEngagementRate(engagement);
      
      await this.topicHistoryRepository.save(history);

      // Update trend average
      await this.updateTrendAverage(topic);
    }
  }

  private calculateEngagementRate(engagement: { likes: number; comments: number; shares: number }): number {
    return engagement.likes * 0.4 + engagement.comments * 0.4 + engagement.shares * 0.2;
  }

  private async updateTrendAverage(topic: string): Promise<void> {
    const histories = await this.topicHistoryRepository.find({
      where: { topic },
      select: ['engagementRate'],
    });

    if (histories.length > 0) {
      const avgEngagement =
        histories.reduce((sum, h) => sum + h.engagementRate, 0) / histories.length;

      const trend = await this.topicTrendRepository.findOne({ where: { topic } });
      if (trend) {
        trend.avgEngagement = avgEngagement;
        await this.topicTrendRepository.save(trend);
      }
    }
  }

  async getTopicAnalytics(userId: string): Promise<any> {
    const history = await this.topicHistoryRepository.find({
      where: { userId },
      order: { usedAt: 'DESC' },
    });

    const byCategory = new Map<string, any>();
    const byPlatform = new Map<string, any>();

    history.forEach(h => {
      const category = this.getCategoryForTopic(h.topic);
      
      // By category
      if (!byCategory.has(category)) {
        byCategory.set(category, { count: 0, totalEngagement: 0 });
      }
      const catData = byCategory.get(category);
      catData.count += 1;
      catData.totalEngagement += h.engagementRate;

      // By platform
      if (!byPlatform.has(h.platform)) {
        byPlatform.set(h.platform, { count: 0, totalEngagement: 0 });
      }
      const platData = byPlatform.get(h.platform);
      platData.count += 1;
      platData.totalEngagement += h.engagementRate;
    });

    return {
      totalTopics: history.length,
      uniqueTopics: new Set(history.map(h => h.topic)).size,
      byCategory: Object.fromEntries(byCategory),
      byPlatform: Object.fromEntries(byPlatform),
      recentTopics: history.slice(0, 10).map(h => ({
        topic: h.topic,
        platform: h.platform,
        usedAt: h.usedAt,
        engagement: h.engagementRate,
      })),
    };
  }
}
