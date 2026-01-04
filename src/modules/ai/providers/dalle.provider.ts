import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import {
  IImageGenerator,
  ImageGeneratorProvider,
  ImageGeneratorConfig,
  ImageGenerationRequest,
  ImageGenerationResponse,
  GeneratedImage,
} from '../interfaces/image-generator.interface';

/**
 * DALL-E Image Generator Provider
 * Uses OpenAI's DALL-E 3 for high-quality image generation
 */
@Injectable()
export class DalleProvider implements IImageGenerator {
  private readonly logger = new Logger(DalleProvider.name);
  private client: OpenAI;
  private config: ImageGeneratorConfig;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    
    if (!apiKey) {
      this.logger.warn('OpenAI API key not configured for DALL-E');
    }

    this.client = new OpenAI({
      apiKey: apiKey || 'dummy-key',
    });

    this.config = {
      provider: 'openai',
      enabled: !!apiKey,
      models: ['dall-e-3', 'dall-e-2'],
      costPerImage: 0.04, // DALL-E 3: $0.04-$0.12 per image depending on size
      maxImagesPerRequest: 1, // DALL-E 3 limitation
      supportedSizes: ['1024x1024', '1792x1024', '1024x1792'],
      supportedStyles: ['photorealistic', 'artistic', 'abstract', 'minimalist'],
      features: ['prompt_enhancement', 'style_presets'],
      priority: 9,
    };
  }

  getName(): ImageGeneratorProvider {
    return 'openai';
  }

  async isAvailable(): Promise<boolean> {
    if (!this.config.enabled) {
      return false;
    }

    try {
      // Check if we can access the API
      await this.client.models.list();
      return true;
    } catch (error) {
      this.logger.error(`DALL-E availability check failed: ${error.message}`);
      return false;
    }
  }

  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    const startTime = Date.now();

    try {
      await this.validateRequest(request);

      const model = request.quality === 'hd' ? 'dall-e-3' : 'dall-e-3';
      const size = request.size || '1024x1024';
      const quality = request.quality || 'standard';

      // Apply style to prompt if specified
      let enhancedPrompt = request.prompt;
      if (request.style) {
        enhancedPrompt = this.applyStyle(request.prompt, request.style);
      }

      // Add negative prompt handling (convert to prompt modification for DALL-E)
      if (request.negativePrompt) {
        enhancedPrompt += ` (avoiding: ${request.negativePrompt})`;
      }

      this.logger.log(`Generating image with DALL-E 3: ${enhancedPrompt.substring(0, 50)}...`);

      const response = await this.client.images.generate({
        model,
        prompt: enhancedPrompt,
        size: size as '1024x1024' | '1792x1024' | '1024x1792',
        quality: quality as 'standard' | 'hd',
        n: 1, // DALL-E 3 only supports 1 image per request
        response_format: 'url',
      });

      const generationTime = Date.now() - startTime;
      const cost = this.calculateCost(size, quality);

      const images: GeneratedImage[] = response.data.map(img => {
        const [width, height] = size.split('x').map(Number);
        return {
          url: img.url!,
          size: size,
          format: 'png' as const,
          width,
          height,
        };
      });

      const result: ImageGenerationResponse = {
        images,
        provider: 'openai',
        prompt: enhancedPrompt,
        revisedPrompt: response.data[0]?.revised_prompt,
        cost,
        generationTime,
        metadata: {
          model,
          quality,
          originalPrompt: request.prompt,
          style: request.style,
        },
      };

      this.logger.log(
        `DALL-E generation complete: ${images.length} images in ${generationTime}ms, cost: $${cost.toFixed(4)}`,
      );

      return result;
    } catch (error) {
      this.logger.error(`DALL-E generation failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  async validateRequest(request: ImageGenerationRequest): Promise<boolean> {
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new Error('Prompt is required');
    }

    if (request.prompt.length > 4000) {
      throw new Error('Prompt too long (max 4000 characters)');
    }

    const size = request.size || '1024x1024';
    if (!this.config.supportedSizes.includes(size)) {
      throw new Error(`Size ${size} not supported by DALL-E`);
    }

    return true;
  }

  getConfig(): ImageGeneratorConfig {
    return { ...this.config };
  }

  /**
   * Apply style modifications to prompt
   */
  private applyStyle(prompt: string, style: string): string {
    const styleModifiers: Record<string, string> = {
      photorealistic: 'photorealistic, highly detailed, 8K, professional photography',
      artistic: 'artistic, creative, expressive, gallery-quality artwork',
      cartoon: 'cartoon style, animated, vibrant colors, fun and playful',
      sketch: 'pencil sketch, hand-drawn, artistic linework, detailed illustration',
      abstract: 'abstract art, modern, conceptual, artistic interpretation',
      minimalist: 'minimalist design, clean lines, simple, elegant composition',
      vintage: 'vintage style, retro aesthetic, nostalgic, classic look',
      cyberpunk: 'cyberpunk aesthetic, neon lights, futuristic, dystopian',
      watercolor: 'watercolor painting, soft colors, artistic brush strokes',
      'oil-painting': 'oil painting, classical art style, rich textures, museum quality',
    };

    const modifier = styleModifiers[style];
    if (modifier) {
      return `${prompt}, ${modifier}`;
    }

    return prompt;
  }

  /**
   * Calculate cost based on size and quality
   */
  private calculateCost(size: string, quality: string): number {
    // DALL-E 3 pricing (as of 2024)
    const pricing: Record<string, Record<string, number>> = {
      '1024x1024': { standard: 0.04, hd: 0.08 },
      '1792x1024': { standard: 0.08, hd: 0.12 },
      '1024x1792': { standard: 0.08, hd: 0.12 },
    };

    return pricing[size]?.[quality] || 0.04;
  }
}
