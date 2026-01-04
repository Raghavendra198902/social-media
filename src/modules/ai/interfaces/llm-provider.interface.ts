/**
 * LLM Provider Interfaces for Multi-LLM Router
 * Supports OpenAI, Anthropic, Google, and Meta providers
 */

export type LLMProviderName = 'openai' | 'anthropic' | 'google' | 'azure' | 'meta';

export interface LLMProviderConfig {
  name: LLMProviderName;
  enabled: boolean;
  models: string[];
  costPerToken: {
    input: number;  // Cost per 1M tokens
    output: number; // Cost per 1M tokens
  };
  features: LLMFeature[];
  maxTokens: number;
  supportedLanguages: string[];
  priority: number; // Higher = preferred
  rateLimitPerMinute?: number;
}

export interface LLMRequest {
  prompt: string;
  provider?: LLMProviderName; // Auto-select if not specified
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  context?: Record<string, any>;
  stream?: boolean;
  tools?: LLMTool[];
  responseFormat?: 'text' | 'json';
}

export interface LLMResponse {
  content: string;
  provider: LLMProviderName;
  model: string;
  tokensUsed: {
    input: number;
    output: number;
    total: number;
  };
  cost: number;
  latency: number;
  finishReason: 'stop' | 'length' | 'content_filter' | 'tool_calls';
  metadata: Record<string, any>;
}

export interface LLMTool {
  name: string;
  description: string;
  parameters: Record<string, any>;
}

export type LLMFeature = 
  | 'chat'
  | 'completion'
  | 'embeddings'
  | 'function_calling'
  | 'vision'
  | 'json_mode'
  | 'streaming';

export interface LLMProviderMetrics {
  provider: LLMProviderName;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageLatency: number;
  totalCost: number;
  lastError?: string;
  lastErrorTime?: Date;
  uptime: number; // Percentage
}

export interface ILLMProvider {
  /**
   * Provider name
   */
  getName(): LLMProviderName;

  /**
   * Check if provider is available
   */
  isAvailable(): Promise<boolean>;

  /**
   * Generate completion
   */
  generateCompletion(request: LLMRequest): Promise<LLMResponse>;

  /**
   * Get provider configuration
   */
  getConfig(): LLMProviderConfig;

  /**
   * Get provider metrics
   */
  getMetrics(): LLMProviderMetrics;

  /**
   * Validate request for this provider
   */
  validateRequest(request: LLMRequest): Promise<boolean>;
}

export interface LLMSelectionStrategy {
  /**
   * Select the best provider for the request
   */
  selectProvider(
    request: LLMRequest,
    availableProviders: ILLMProvider[],
  ): Promise<ILLMProvider>;
}

export interface LLMRouterConfig {
  defaultProvider: LLMProviderName;
  fallbackProviders: LLMProviderName[];
  selectionStrategy: 'cost' | 'speed' | 'quality' | 'balanced';
  enableAutoFallback: boolean;
  maxRetries: number;
  retryDelay: number;
}
