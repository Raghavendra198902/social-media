/**
 * AI Image Generation Interfaces
 * Supports multiple image generation providers
 */

export type ImageGeneratorProvider = 'openai' | 'stability' | 'midjourney';

export type ImageStyle = 
  | 'photorealistic'
  | 'artistic'
  | 'cartoon'
  | 'sketch'
  | 'abstract'
  | 'minimalist'
  | 'vintage'
  | 'cyberpunk'
  | 'watercolor'
  | 'oil-painting';

export type ImageSize = '256x256' | '512x512' | '1024x1024' | '1792x1024' | '1024x1792';

export type ImageQuality = 'standard' | 'hd';

export interface ImageGenerationRequest {
  prompt: string;
  negativePrompt?: string;
  provider?: ImageGeneratorProvider;
  style?: ImageStyle;
  size?: ImageSize;
  quality?: ImageQuality;
  n?: number; // Number of images to generate (1-10)
  enhancePrompt?: boolean; // Use AI to enhance the prompt
  seed?: number; // For reproducible results
  metadata?: Record<string, any>;
}

export interface ImageGenerationResponse {
  images: GeneratedImage[];
  provider: ImageGeneratorProvider;
  prompt: string;
  revisedPrompt?: string; // Provider-revised prompt
  cost: number;
  generationTime: number;
  metadata: Record<string, any>;
}

export interface GeneratedImage {
  url: string;
  localPath?: string;
  size: ImageSize;
  format: 'png' | 'jpg' | 'webp';
  width: number;
  height: number;
  seed?: number;
}

export interface ImageGeneratorConfig {
  provider: ImageGeneratorProvider;
  enabled: boolean;
  models: string[];
  costPerImage: number;
  maxImagesPerRequest: number;
  supportedSizes: ImageSize[];
  supportedStyles: ImageStyle[];
  features: ImageGeneratorFeature[];
  priority: number;
}

export type ImageGeneratorFeature =
  | 'prompt_enhancement'
  | 'negative_prompts'
  | 'style_presets'
  | 'image_editing'
  | 'inpainting'
  | 'outpainting'
  | 'variations';

export interface IImageGenerator {
  /**
   * Provider name
   */
  getName(): ImageGeneratorProvider;

  /**
   * Check if provider is available
   */
  isAvailable(): Promise<boolean>;

  /**
   * Generate images from prompt
   */
  generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResponse>;

  /**
   * Get provider configuration
   */
  getConfig(): ImageGeneratorConfig;

  /**
   * Validate generation request
   */
  validateRequest(request: ImageGenerationRequest): Promise<boolean>;
}

export interface ImageStylePreset {
  id: string;
  name: string;
  description: string;
  style: ImageStyle;
  promptTemplate: string;
  negativePrompt?: string;
  recommendedSize: ImageSize;
  examples: string[];
}
