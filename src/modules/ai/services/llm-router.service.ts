import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ILLMProvider,
  LLMProviderName,
  LLMRequest,
  LLMResponse,
  LLMRouterConfig,
  LLMProviderMetrics,
} from '../interfaces/llm-provider.interface';

/**
 * Multi-LLM Router Service
 * Routes requests to the most appropriate AI provider based on:
 * - Cost optimization
 * - Performance (latency)
 * - Availability
 * - Request characteristics
 */
@Injectable()
export class LLMRouterService implements OnModuleInit {
  private readonly logger = new Logger(LLMRouterService.name);
  private providers: Map<LLMProviderName, ILLMProvider> = new Map();
  private routerConfig: LLMRouterConfig;
  private metricsCache: Map<LLMProviderName, LLMProviderMetrics> = new Map();

  constructor(private configService: ConfigService) {
    this.routerConfig = {
      defaultProvider: this.configService.get('LLM_DEFAULT_PROVIDER', 'openai') as LLMProviderName,
      fallbackProviders: this.parseFallbackProviders(),
      selectionStrategy: this.configService.get('LLM_SELECTION_STRATEGY', 'balanced') as any,
      enableAutoFallback: this.configService.get('LLM_AUTO_FALLBACK', 'true') === 'true',
      maxRetries: parseInt(this.configService.get('LLM_MAX_RETRIES', '3')),
      retryDelay: parseInt(this.configService.get('LLM_RETRY_DELAY', '1000')),
    };
  }

  async onModuleInit() {
    this.logger.log('Initializing Multi-LLM Router...');
    this.logger.log(`Default Provider: ${this.routerConfig.defaultProvider}`);
    this.logger.log(`Selection Strategy: ${this.routerConfig.selectionStrategy}`);
    this.logger.log(`Fallback Providers: ${this.routerConfig.fallbackProviders.join(', ')}`);
  }

  /**
   * Register a provider with the router
   */
  registerProvider(provider: ILLMProvider): void {
    const name = provider.getName();
    this.providers.set(name, provider);
    this.logger.log(`Registered provider: ${name}`);
  }

  /**
   * Main method to generate completions with intelligent routing
   */
  async generateCompletion(request: LLMRequest): Promise<LLMResponse> {
    const startTime = Date.now();

    try {
      // Select provider
      const provider = await this.selectProvider(request);
      
      if (!provider) {
        throw new Error('No available providers');
      }

      this.logger.debug(`Selected provider: ${provider.getName()} for request`);

      // Attempt generation
      const response = await this.executeWithRetry(provider, request);
      
      // Update metrics
      await this.updateMetrics(provider.getName(), true, Date.now() - startTime, response.cost);

      return response;
    } catch (error) {
      this.logger.error(`LLM Router error: ${error.message}`, error.stack);
      
      // Try fallback if enabled
      if (this.routerConfig.enableAutoFallback) {
        return this.attemptFallback(request, error);
      }

      throw error;
    }
  }

  /**
   * Select the best provider for the request
   */
  private async selectProvider(request: LLMRequest): Promise<ILLMProvider | null> {
    // If provider specified, try to use it
    if (request.provider) {
      const provider = this.providers.get(request.provider);
      if (provider && await provider.isAvailable()) {
        return provider;
      }
      this.logger.warn(`Requested provider ${request.provider} not available, selecting alternative`);
    }

    // Get available providers
    const availableProviders = await this.getAvailableProviders();

    if (availableProviders.length === 0) {
      return null;
    }

    // Apply selection strategy
    switch (this.routerConfig.selectionStrategy) {
      case 'cost':
        return this.selectByCost(availableProviders, request);
      case 'speed':
        return this.selectBySpeed(availableProviders);
      case 'quality':
        return this.selectByQuality(availableProviders);
      case 'balanced':
      default:
        return this.selectBalanced(availableProviders, request);
    }
  }

  /**
   * Get all available providers
   */
  private async getAvailableProviders(): Promise<ILLMProvider[]> {
    const available: ILLMProvider[] = [];

    for (const provider of this.providers.values()) {
      try {
        if (await provider.isAvailable()) {
          available.push(provider);
        }
      } catch (error) {
        this.logger.warn(`Provider ${provider.getName()} availability check failed: ${error.message}`);
      }
    }

    return available;
  }

  /**
   * Select provider based on cost
   */
  private selectByCost(providers: ILLMProvider[], request: LLMRequest): ILLMProvider {
    return providers.reduce((cheapest, current) => {
      const cheapestConfig = cheapest.getConfig();
      const currentConfig = current.getConfig();

      const cheapestCost = cheapestConfig.costPerToken.input + cheapestConfig.costPerToken.output;
      const currentCost = currentConfig.costPerToken.input + currentConfig.costPerToken.output;

      return currentCost < cheapestCost ? current : cheapest;
    });
  }

  /**
   * Select provider based on speed (lowest average latency)
   */
  private selectBySpeed(providers: ILLMProvider[]): ILLMProvider {
    return providers.reduce((fastest, current) => {
      const fastestMetrics = fastest.getMetrics();
      const currentMetrics = current.getMetrics();

      return currentMetrics.averageLatency < fastestMetrics.averageLatency ? current : fastest;
    });
  }

  /**
   * Select provider based on quality (priority score)
   */
  private selectByQuality(providers: ILLMProvider[]): ILLMProvider {
    return providers.reduce((best, current) => {
      const bestConfig = best.getConfig();
      const currentConfig = current.getConfig();

      return currentConfig.priority > bestConfig.priority ? current : best;
    });
  }

  /**
   * Balanced selection considering cost, speed, and quality
   */
  private selectBalanced(providers: ILLMProvider[], request: LLMRequest): ILLMProvider {
    // Score each provider
    const scores = providers.map(provider => {
      const config = provider.getConfig();
      const metrics = provider.getMetrics();

      // Normalize scores (0-1)
      const costScore = 1 - this.normalizeCost(config.costPerToken.input + config.costPerToken.output);
      const speedScore = 1 - this.normalizeLatency(metrics.averageLatency);
      const qualityScore = config.priority / 10; // Assuming priority 0-10
      const uptimeScore = metrics.uptime / 100;

      // Weighted average
      const totalScore = (
        costScore * 0.25 +
        speedScore * 0.25 +
        qualityScore * 0.30 +
        uptimeScore * 0.20
      );

      return { provider, score: totalScore };
    });

    // Sort by score and return best
    scores.sort((a, b) => b.score - a.score);
    return scores[0].provider;
  }

  /**
   * Execute request with retry logic
   */
  private async executeWithRetry(
    provider: ILLMProvider,
    request: LLMRequest,
    attempt: number = 1,
  ): Promise<LLMResponse> {
    try {
      return await provider.generateCompletion(request);
    } catch (error) {
      if (attempt >= this.routerConfig.maxRetries) {
        throw error;
      }

      this.logger.warn(
        `Attempt ${attempt} failed for ${provider.getName()}, retrying in ${this.routerConfig.retryDelay}ms...`,
      );

      await this.sleep(this.routerConfig.retryDelay);
      return this.executeWithRetry(provider, request, attempt + 1);
    }
  }

  /**
   * Attempt fallback to other providers
   */
  private async attemptFallback(request: LLMRequest, originalError: any): Promise<LLMResponse> {
    this.logger.log('Attempting fallback to alternative providers...');

    for (const providerName of this.routerConfig.fallbackProviders) {
      const provider = this.providers.get(providerName);
      
      if (!provider) {
        continue;
      }

      try {
        if (await provider.isAvailable()) {
          this.logger.log(`Falling back to provider: ${providerName}`);
          const response = await provider.generateCompletion(request);
          return response;
        }
      } catch (error) {
        this.logger.warn(`Fallback to ${providerName} failed: ${error.message}`);
      }
    }

    throw new Error(`All providers failed. Original error: ${originalError.message}`);
  }

  /**
   * Update provider metrics
   */
  private async updateMetrics(
    provider: LLMProviderName,
    success: boolean,
    latency: number,
    cost: number,
  ): Promise<void> {
    // This would typically update a database or metrics service
    // For now, just log
    this.logger.debug(
      `Provider: ${provider}, Success: ${success}, Latency: ${latency}ms, Cost: $${cost.toFixed(6)}`,
    );
  }

  /**
   * Get current metrics for all providers
   */
  async getMetrics(): Promise<Map<LLMProviderName, LLMProviderMetrics>> {
    const metrics = new Map<LLMProviderName, LLMProviderMetrics>();

    for (const [name, provider] of this.providers) {
      metrics.set(name, provider.getMetrics());
    }

    return metrics;
  }

  /**
   * Get router configuration
   */
  getConfig(): LLMRouterConfig {
    return { ...this.routerConfig };
  }

  /**
   * Update router configuration
   */
  updateConfig(config: Partial<LLMRouterConfig>): void {
    this.routerConfig = { ...this.routerConfig, ...config };
    this.logger.log('Router configuration updated');
  }

  // Helper methods
  private parseFallbackProviders(): LLMProviderName[] {
    const fallbackString = this.configService.get('LLM_FALLBACK_PROVIDERS', 'anthropic,google');
    return fallbackString.split(',').map(p => p.trim() as LLMProviderName);
  }

  private normalizeCost(cost: number): number {
    // Normalize cost to 0-1 range (assuming max cost per 1M tokens is $100)
    return Math.min(cost / 100, 1);
  }

  private normalizeLatency(latency: number): number {
    // Normalize latency to 0-1 range (assuming max acceptable latency is 10 seconds)
    return Math.min(latency / 10000, 1);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
