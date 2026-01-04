import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  ILLMProvider,
  LLMProviderName,
  LLMProviderConfig,
  LLMRequest,
  LLMResponse,
  LLMProviderMetrics,
} from '../interfaces/llm-provider.interface';

/**
 * Google Gemini Provider Adapter
 * Supports Gemini Pro and Gemini Ultra models
 */
@Injectable()
export class GoogleProvider implements ILLMProvider {
  private readonly logger = new Logger(GoogleProvider.name);
  private client: GoogleGenerativeAI;
  private config: LLMProviderConfig;
  private metrics: LLMProviderMetrics;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('GOOGLE_AI_API_KEY');
    
    if (!apiKey) {
      this.logger.warn('Google AI API key not configured');
    }

    this.client = new GoogleGenerativeAI(apiKey || 'dummy-key');

    this.config = {
      name: 'google',
      enabled: !!apiKey,
      models: [
        'gemini-1.5-pro',
        'gemini-1.5-flash',
        'gemini-pro',
        'gemini-pro-vision',
      ],
      costPerToken: {
        input: 0.5,  // $0.50 per 1M tokens for Gemini Pro
        output: 1.5, // $1.50 per 1M tokens for Gemini Pro
      },
      features: ['chat', 'completion', 'vision', 'streaming'],
      maxTokens: 1000000, // Gemini 1.5 Pro has 1M context window
      supportedLanguages: ['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'ja', 'ko', 'zh'],
      priority: 7, // Good priority for cost-effectiveness
    };

    this.metrics = {
      provider: 'google',
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageLatency: 0,
      totalCost: 0,
      uptime: 100,
    };
  }

  getName(): LLMProviderName {
    return 'google';
  }

  async isAvailable(): Promise<boolean> {
    if (!this.config.enabled) {
      return false;
    }

    try {
      // Google AI doesn't have a dedicated health check
      // Consider it available if API key is configured
      return true;
    } catch (error) {
      this.logger.error(`Google AI availability check failed: ${error.message}`);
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
      const modelName = request.model || this.configService.get('GOOGLE_AI_MODEL', 'gemini-1.5-pro');
      const model = this.client.getGenerativeModel({ model: modelName });

      // Build prompt with context and system message
      let fullPrompt = '';
      
      if (request.systemPrompt) {
        fullPrompt += `System: ${request.systemPrompt}\n\n`;
      }

      if (request.context) {
        fullPrompt += `Context: ${JSON.stringify(request.context)}\n\n`;
      }

      fullPrompt += request.prompt;

      // Generation config
      const generationConfig = {
        temperature: request.temperature ?? 0.7,
        maxOutputTokens: request.maxTokens || 8192,
      };

      // Generate content
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
        generationConfig,
      });

      const response = await result.response;
      const latency = Date.now() - startTime;

      // Extract content
      const content = response.text();

      // Estimate tokens (Google doesn't always provide exact counts)
      const estimatedInputTokens = Math.ceil(fullPrompt.length / 4);
      const estimatedOutputTokens = Math.ceil(content.length / 4);

      const tokensUsed = {
        input: estimatedInputTokens,
        output: estimatedOutputTokens,
        total: estimatedInputTokens + estimatedOutputTokens,
      };

      const cost = this.calculateCost(tokensUsed, modelName);

      // Update metrics
      this.metrics.successfulRequests++;
      this.updateAverageLatency(latency);
      this.metrics.totalCost += cost;

      const llmResponse: LLMResponse = {
        content,
        provider: 'google',
        model: modelName,
        tokensUsed,
        cost,
        latency,
        finishReason: this.mapFinishReason(response.candidates?.[0]?.finishReason),
        metadata: {
          promptFeedback: response.promptFeedback,
          safetyRatings: response.candidates?.[0]?.safetyRatings,
        },
      };

      this.logger.debug(
        `Google AI completion: ${tokensUsed.total} tokens (estimated), ${latency}ms, $${cost.toFixed(6)}`,
      );

      return llmResponse;
    } catch (error) {
      this.metrics.failedRequests++;
      this.metrics.lastError = error.message;
      this.metrics.lastErrorTime = new Date();
      this.logger.error(`Google AI completion failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  async validateRequest(request: LLMRequest): Promise<boolean> {
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new Error('Prompt is required');
    }

    const model = request.model || this.configService.get('GOOGLE_AI_MODEL', 'gemini-1.5-pro');
    
    if (!this.config.models.includes(model)) {
      throw new Error(`Model ${model} not supported by Google provider`);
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
      'gemini-1.5-pro': { input: 3.5, output: 10.5 },
      'gemini-1.5-flash': { input: 0.35, output: 1.05 },
      'gemini-pro': { input: 0.5, output: 1.5 },
      'gemini-pro-vision': { input: 0.5, output: 1.5 },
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
   * Map Google finish reason to standard format
   */
  private mapFinishReason(reason?: string): LLMResponse['finishReason'] {
    switch (reason) {
      case 'STOP':
        return 'stop';
      case 'MAX_TOKENS':
        return 'length';
      case 'SAFETY':
        return 'content_filter';
      default:
        return 'stop';
    }
  }
}
