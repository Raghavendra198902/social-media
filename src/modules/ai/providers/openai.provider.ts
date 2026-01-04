import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import {
  ILLMProvider,
  LLMProviderName,
  LLMProviderConfig,
  LLMRequest,
  LLMResponse,
  LLMProviderMetrics,
} from '../interfaces/llm-provider.interface';

/**
 * OpenAI Provider Adapter
 * Supports GPT-4, GPT-3.5, and other OpenAI models
 */
@Injectable()
export class OpenAIProvider implements ILLMProvider {
  private readonly logger = new Logger(OpenAIProvider.name);
  private client: OpenAI;
  private config: LLMProviderConfig;
  private metrics: LLMProviderMetrics;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    
    if (!apiKey) {
      this.logger.warn('OpenAI API key not configured');
    }

    this.client = new OpenAI({
      apiKey: apiKey || 'dummy-key',
    });

    this.config = {
      name: 'openai',
      enabled: !!apiKey,
      models: [
        'gpt-4-turbo-preview',
        'gpt-4',
        'gpt-4-32k',
        'gpt-3.5-turbo',
        'gpt-3.5-turbo-16k',
      ],
      costPerToken: {
        input: 10.0,  // $10 per 1M tokens for GPT-4
        output: 30.0, // $30 per 1M tokens for GPT-4
      },
      features: ['chat', 'completion', 'function_calling', 'vision', 'json_mode', 'streaming'],
      maxTokens: 128000, // GPT-4 Turbo
      supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'ja', 'ko', 'zh'],
      priority: 8, // High priority (0-10 scale)
    };

    this.metrics = {
      provider: 'openai',
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageLatency: 0,
      totalCost: 0,
      uptime: 100,
    };
  }

  getName(): LLMProviderName {
    return 'openai';
  }

  async isAvailable(): Promise<boolean> {
    if (!this.config.enabled) {
      return false;
    }

    try {
      // Quick health check - list models
      await this.client.models.list();
      return true;
    } catch (error) {
      this.logger.error(`OpenAI availability check failed: ${error.message}`);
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
      const model = request.model || this.configService.get('OPENAI_MODEL', 'gpt-4-turbo-preview');

      // Build messages
      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [];

      if (request.systemPrompt) {
        messages.push({
          role: 'system',
          content: request.systemPrompt,
        });
      }

      messages.push({
        role: 'user',
        content: request.prompt,
      });

      // Add context if provided
      if (request.context) {
        messages.push({
          role: 'system',
          content: `Context: ${JSON.stringify(request.context)}`,
        });
      }

      // Create completion
      const completion = await this.client.chat.completions.create({
        model,
        messages,
        temperature: request.temperature ?? 0.7,
        max_tokens: request.maxTokens,
        response_format: request.responseFormat === 'json' 
          ? { type: 'json_object' } 
          : undefined,
      });

      const latency = Date.now() - startTime;

      // Calculate cost
      const tokensUsed = {
        input: completion.usage?.prompt_tokens || 0,
        output: completion.usage?.completion_tokens || 0,
        total: completion.usage?.total_tokens || 0,
      };

      const cost = this.calculateCost(tokensUsed, model);

      // Update metrics
      this.metrics.successfulRequests++;
      this.updateAverageLatency(latency);
      this.metrics.totalCost += cost;

      const response: LLMResponse = {
        content: completion.choices[0]?.message?.content || '',
        provider: 'openai',
        model,
        tokensUsed,
        cost,
        latency,
        finishReason: this.mapFinishReason(completion.choices[0]?.finish_reason),
        metadata: {
          id: completion.id,
          created: completion.created,
          systemFingerprint: completion.system_fingerprint,
        },
      };

      this.logger.debug(
        `OpenAI completion: ${tokensUsed.total} tokens, ${latency}ms, $${cost.toFixed(6)}`,
      );

      return response;
    } catch (error) {
      this.metrics.failedRequests++;
      this.metrics.lastError = error.message;
      this.metrics.lastErrorTime = new Date();
      this.logger.error(`OpenAI completion failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  async validateRequest(request: LLMRequest): Promise<boolean> {
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new Error('Prompt is required');
    }

    const model = request.model || this.configService.get('OPENAI_MODEL', 'gpt-4-turbo-preview');
    
    if (!this.config.models.includes(model)) {
      throw new Error(`Model ${model} not supported by OpenAI provider`);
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
      'gpt-4-turbo-preview': { input: 10.0, output: 30.0 },
      'gpt-4': { input: 30.0, output: 60.0 },
      'gpt-4-32k': { input: 60.0, output: 120.0 },
      'gpt-3.5-turbo': { input: 0.5, output: 1.5 },
      'gpt-3.5-turbo-16k': { input: 3.0, output: 4.0 },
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
   * Map OpenAI finish reason to standard format
   */
  private mapFinishReason(reason?: string): LLMResponse['finishReason'] {
    switch (reason) {
      case 'stop':
        return 'stop';
      case 'length':
        return 'length';
      case 'content_filter':
        return 'content_filter';
      case 'tool_calls':
      case 'function_call':
        return 'tool_calls';
      default:
        return 'stop';
    }
  }
}
