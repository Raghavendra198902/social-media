import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import {
  ILLMProvider,
  LLMProviderName,
  LLMProviderConfig,
  LLMRequest,
  LLMResponse,
  LLMProviderMetrics,
} from '../interfaces/llm-provider.interface';

/**
 * Anthropic Claude Provider Adapter
 * Supports Claude 3 Opus, Sonnet, and Haiku models
 */
@Injectable()
export class AnthropicProvider implements ILLMProvider {
  private readonly logger = new Logger(AnthropicProvider.name);
  private client: Anthropic;
  private config: LLMProviderConfig;
  private metrics: LLMProviderMetrics;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('ANTHROPIC_API_KEY');
    
    if (!apiKey) {
      this.logger.warn('Anthropic API key not configured');
    }

    this.client = new Anthropic({
      apiKey: apiKey || 'dummy-key',
    });

    this.config = {
      name: 'anthropic',
      enabled: !!apiKey,
      models: [
        'claude-3-opus-20240229',
        'claude-3-sonnet-20240229',
        'claude-3-haiku-20240307',
        'claude-2.1',
        'claude-2.0',
      ],
      costPerToken: {
        input: 15.0,  // $15 per 1M tokens for Claude 3 Opus
        output: 75.0, // $75 per 1M tokens for Claude 3 Opus
      },
      features: ['chat', 'completion', 'vision', 'json_mode', 'streaming'],
      maxTokens: 200000, // Claude 3 context window
      supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'ja', 'ko', 'zh'],
      priority: 9, // Very high priority for quality
    };

    this.metrics = {
      provider: 'anthropic',
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageLatency: 0,
      totalCost: 0,
      uptime: 100,
    };
  }

  getName(): LLMProviderName {
    return 'anthropic';
  }

  async isAvailable(): Promise<boolean> {
    if (!this.config.enabled) {
      return false;
    }

    try {
      // Simple ping test - Anthropic doesn't have a dedicated health endpoint
      // We'll consider it available if the API key is configured
      return true;
    } catch (error) {
      this.logger.error(`Anthropic availability check failed: ${error.message}`);
      return false;
    }
  }

  async generateCompletion(request: LLMRequest): Promise<LLMResponse> {
    const startTime = Date.now();
    this.metrics.totalRequests++;

    try {
      // Validate request
      await this.validateRequest(request);

      // Select model
      const model = request.model || this.configService.get('ANTHROPIC_MODEL', 'claude-3-sonnet-20240229');

      // Build messages
      const messages: Anthropic.MessageParam[] = [
        {
          role: 'user',
          content: request.prompt,
        },
      ];

      // Add context if provided
      if (request.context) {
        messages.unshift({
          role: 'user',
          content: `Context: ${JSON.stringify(request.context)}`,
        });
      }

      // Create completion
      const completion = await this.client.messages.create({
        model,
        messages,
        system: request.systemPrompt,
        max_tokens: request.maxTokens || 4096,
        temperature: request.temperature ?? 0.7,
      });

      const latency = Date.now() - startTime;

      // Extract text content
      const content = completion.content
        .filter(block => block.type === 'text')
        .map(block => (block as Anthropic.TextBlock).text)
        .join('\n');

      // Calculate tokens and cost
      const tokensUsed = {
        input: completion.usage.input_tokens,
        output: completion.usage.output_tokens,
        total: completion.usage.input_tokens + completion.usage.output_tokens,
      };

      const cost = this.calculateCost(tokensUsed, model);

      // Update metrics
      this.metrics.successfulRequests++;
      this.updateAverageLatency(latency);
      this.metrics.totalCost += cost;

      const response: LLMResponse = {
        content,
        provider: 'anthropic',
        model,
        tokensUsed,
        cost,
        latency,
        finishReason: this.mapStopReason(completion.stop_reason),
        metadata: {
          id: completion.id,
          type: completion.type,
          role: completion.role,
          stopSequence: completion.stop_sequence,
        },
      };

      this.logger.debug(
        `Anthropic completion: ${tokensUsed.total} tokens, ${latency}ms, $${cost.toFixed(6)}`,
      );

      return response;
    } catch (error) {
      this.metrics.failedRequests++;
      this.metrics.lastError = error.message;
      this.metrics.lastErrorTime = new Date();
      this.logger.error(`Anthropic completion failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  async validateRequest(request: LLMRequest): Promise<boolean> {
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new Error('Prompt is required');
    }

    const model = request.model || this.configService.get('ANTHROPIC_MODEL', 'claude-3-sonnet-20240229');
    
    if (!this.config.models.includes(model)) {
      throw new Error(`Model ${model} not supported by Anthropic provider`);
    }

    return true;
  }

  getConfig(): LLMProviderConfig {
    return { ...this.config };
  }

  getMetrics(): LLMProviderMetrics {
    return { ...this.metrics };
  }

  /**
   * Calculate cost based on tokens used and model
   */
  private calculateCost(tokensUsed: { input: number; output: number }, model: string): number {
    // Model-specific pricing (per 1M tokens)
    const pricing: Record<string, { input: number; output: number }> = {
      'claude-3-opus-20240229': { input: 15.0, output: 75.0 },
      'claude-3-sonnet-20240229': { input: 3.0, output: 15.0 },
      'claude-3-haiku-20240307': { input: 0.25, output: 1.25 },
      'claude-2.1': { input: 8.0, output: 24.0 },
      'claude-2.0': { input: 8.0, output: 24.0 },
    };

    const modelPricing = pricing[model] || this.config.costPerToken;

    const inputCost = (tokensUsed.input / 1_000_000) * modelPricing.input;
    const outputCost = (tokensUsed.output / 1_000_000) * modelPricing.output;

    return inputCost + outputCost;
  }

  /**
   * Update average latency metric
   */
  private updateAverageLatency(newLatency: number): void {
    const total = this.metrics.averageLatency * (this.metrics.successfulRequests - 1) + newLatency;
    this.metrics.averageLatency = total / this.metrics.successfulRequests;
  }

  /**
   * Map Anthropic stop reason to standard format
   */
  private mapStopReason(reason: string | null): LLMResponse['finishReason'] {
    switch (reason) {
      case 'end_turn':
      case 'stop_sequence':
        return 'stop';
      case 'max_tokens':
        return 'length';
      default:
        return 'stop';
    }
  }
}
