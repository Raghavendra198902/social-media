import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs/promises';
import * as path from 'path';
import axios from 'axios';
import {
  IImageGenerator,
  ImageGeneratorProvider,
  ImageGenerationRequest,
  ImageGenerationResponse,
  ImageStylePreset,
} from '../interfaces/image-generator.interface';

/**
 * Image Generation Router Service
 * Routes image generation requests to appropriate providers
 */
@Injectable()
export class ImageGeneratorService implements OnModuleInit {
  private readonly logger = new Logger(ImageGeneratorService.name);
  private providers: Map<ImageGeneratorProvider, IImageGenerator> = new Map();
  private defaultProvider: ImageGeneratorProvider;
  private readonly uploadDir: string;

  // Predefined style presets
  private stylePresets: Map<string, ImageStylePreset> = new Map();

  constructor(private configService: ConfigService) {
    this.defaultProvider = this.configService.get('IMAGE_DEFAULT_PROVIDER', 'openai') as ImageGeneratorProvider;
    this.uploadDir = path.join(process.cwd(), 'uploads', 'ai-images');
    this.initializeStylePresets();
  }

  async onModuleInit() {
    this.logger.log('Initializing AI Image Generator Service...');
    this.logger.log(`Default Provider: ${this.defaultProvider}`);
    
    // Ensure upload directory exists
    await this.ensureUploadDirectory();
  }

  /**
   * Register an image generator provider
   */
  registerProvider(provider: IImageGenerator): void {
    const name = provider.getName();
    this.providers.set(name, provider);
    this.logger.log(`Registered image generator: ${name}`);
  }

  /**
   * Generate images with intelligent provider selection
   */
  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResponse> {
    try {
      // Select provider
      const provider = await this.selectProvider(request);
      
      if (!provider) {
        throw new Error('No available image generation providers');
      }

      this.logger.log(`Generating image with provider: ${provider.getName()}`);

      // Apply style preset if specified by ID
      const finalRequest = await this.applyStylePreset(request);

      // Generate the image
      const response = await provider.generateImage(finalRequest);

      // Download and save images locally
      const imagesWithLocal = await Promise.all(
        response.images.map(async (img) => {
          const localPath = await this.downloadImage(img.url, provider.getName());
          return { ...img, localPath };
        }),
      );

      return {
        ...response,
        images: imagesWithLocal,
      };
    } catch (error) {
      this.logger.error(`Image generation failed: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Generate image for social media content
   */
  async generateContentImage(
    topic: string,
    platform: string,
    style?: string,
  ): Promise<ImageGenerationResponse> {
    // Platform-specific image sizes
    const platformSizes: Record<string, any> = {
      linkedin: '1200x627',
      x: '1024x512',
      instagram: '1080x1080',
      facebook: '1200x630',
    };

    // Build optimized prompt for social media
    const prompt = this.buildSocialMediaPrompt(topic, platform);

    return this.generateImage({
      prompt,
      size: platformSizes[platform] || '1024x1024',
      style: (style as any) || 'photorealistic',
      quality: 'hd',
      enhancePrompt: true,
      metadata: {
        topic,
        platform,
        purpose: 'social-media-post',
      },
    });
  }

  /**
   * Get all available style presets
   */
  getStylePresets(): ImageStylePreset[] {
    return Array.from(this.stylePresets.values());
  }

  /**
   * Get specific style preset
   */
  getStylePreset(id: string): ImageStylePreset | undefined {
    return this.stylePresets.get(id);
  }

  /**
   * Get provider metrics
   */
  async getMetrics(): Promise<Map<ImageGeneratorProvider, any>> {
    const metrics = new Map();

    for (const [name, provider] of this.providers) {
      metrics.set(name, provider.getConfig());
    }

    return metrics;
  }

  /**
   * Select best provider for request
   */
  private async selectProvider(request: ImageGenerationRequest): Promise<IImageGenerator | null> {
    // If provider specified, try to use it
    if (request.provider) {
      const provider = this.providers.get(request.provider);
      if (provider && await provider.isAvailable()) {
        return provider;
      }
      this.logger.warn(`Requested provider ${request.provider} not available`);
    }

    // Try default provider
    const defaultProv = this.providers.get(this.defaultProvider);
    if (defaultProv && await defaultProv.isAvailable()) {
      return defaultProv;
    }

    // Try any available provider
    for (const provider of this.providers.values()) {
      if (await provider.isAvailable()) {
        return provider;
      }
    }

    return null;
  }

  /**
   * Apply style preset to request
   */
  private async applyStylePreset(request: ImageGenerationRequest): Promise<ImageGenerationRequest> {
    // If request has a style preset ID in metadata
    const presetId = request.metadata?.stylePresetId;
    if (presetId) {
      const preset = this.stylePresets.get(presetId);
      if (preset) {
        return {
          ...request,
          prompt: preset.promptTemplate.replace('{prompt}', request.prompt),
          negativePrompt: request.negativePrompt || preset.negativePrompt,
          style: preset.style,
          size: request.size || preset.recommendedSize,
        };
      }
    }

    return request;
  }

  /**
   * Download image from URL and save locally
   */
  private async downloadImage(url: string, provider: string): Promise<string> {
    try {
      const response = await axios.get(url, { responseType: 'arraybuffer' });
      const buffer = Buffer.from(response.data);

      const filename = `${provider}_${Date.now()}_${Math.random().toString(36).substring(7)}.png`;
      const filepath = path.join(this.uploadDir, filename);

      await fs.writeFile(filepath, buffer);

      this.logger.log(`Image downloaded: ${filename}`);
      return filepath;
    } catch (error) {
      this.logger.error(`Failed to download image: ${error.message}`);
      throw error;
    }
  }

  /**
   * Build optimized prompt for social media
   */
  private buildSocialMediaPrompt(topic: string, platform: string): string {
    const platformGuidelines: Record<string, string> = {
      linkedin: 'professional, business-oriented, clean and polished',
      x: 'eye-catching, concise visual, bold and dynamic',
      instagram: 'vibrant, aesthetically pleasing, highly engaging',
      facebook: 'relatable, community-focused, warm and inviting',
    };

    const guideline = platformGuidelines[platform] || 'engaging and professional';

    return `Create a ${guideline} image about: ${topic}. High quality, suitable for social media marketing.`;
  }

  /**
   * Initialize predefined style presets
   */
  private initializeStylePresets(): void {
    const presets: ImageStylePreset[] = [
      {
        id: 'tech-modern',
        name: 'Modern Tech',
        description: 'Clean, futuristic technology aesthetic',
        style: 'photorealistic',
        promptTemplate: '{prompt}, modern technology aesthetic, clean design, futuristic, professional tech photography',
        negativePrompt: 'cluttered, outdated, low quality',
        recommendedSize: '1024x1024',
        examples: [],
      },
      {
        id: 'business-professional',
        name: 'Business Professional',
        description: 'Corporate and professional style',
        style: 'photorealistic',
        promptTemplate: '{prompt}, business professional setting, corporate aesthetic, high-end photography',
        negativePrompt: 'casual, messy, unprofessional',
        recommendedSize: '1792x1024',
        examples: [],
      },
      {
        id: 'creative-artistic',
        name: 'Creative & Artistic',
        description: 'Bold, creative, and artistic expression',
        style: 'artistic',
        promptTemplate: '{prompt}, creative artistic expression, bold colors, unique perspective, gallery-worthy',
        negativePrompt: 'boring, plain, generic',
        recommendedSize: '1024x1024',
        examples: [],
      },
      {
        id: 'minimalist-clean',
        name: 'Minimalist Clean',
        description: 'Simple, elegant, minimalist design',
        style: 'minimalist',
        promptTemplate: '{prompt}, minimalist design, clean and simple, elegant composition, lots of white space',
        negativePrompt: 'busy, cluttered, complex',
        recommendedSize: '1024x1024',
        examples: [],
      },
      {
        id: 'vibrant-social',
        name: 'Vibrant Social',
        description: 'Colorful and engaging for social media',
        style: 'photorealistic',
        promptTemplate: '{prompt}, vibrant colors, highly engaging, perfect for social media, eye-catching',
        negativePrompt: 'dull, boring, low contrast',
        recommendedSize: '1024x1024',
        examples: [],
      },
    ];

    presets.forEach(preset => {
      this.stylePresets.set(preset.id, preset);
    });

    this.logger.log(`Initialized ${presets.length} style presets`);
  }

  /**
   * Ensure upload directory exists
   */
  private async ensureUploadDirectory(): Promise<void> {
    try {
      await fs.access(this.uploadDir);
    } catch {
      await fs.mkdir(this.uploadDir, { recursive: true });
      this.logger.log(`Created AI images directory: ${this.uploadDir}`);
    }
  }
}
