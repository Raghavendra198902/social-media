import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import * as fs from 'fs/promises';
import * as path from 'path';
import { MediaAsset } from './media-asset.entity';
import { v4 as uuidv4 } from 'uuid';
import * as sharp from 'sharp';

export interface GenerateImageRequest {
  contentId?: string;
  prompt: string;
  style?: 'natural' | 'vivid';
  size?: '1024x1024' | '1792x1024' | '1024x1792';
  quality?: 'standard' | 'hd';
}

export interface GenerateImageResult {
  success: boolean;
  mediaAssetId?: string;
  fileUrl?: string;
  error?: string;
}

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private readonly uploadDir: string;

  constructor(
    @InjectRepository(MediaAsset)
    private readonly mediaAssetRepository: Repository<MediaAsset>,
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
  ) {
    // Set upload directory
    this.uploadDir = this.configService.get<string>('MEDIA_UPLOAD_DIR') || './uploads/media';
    this.ensureUploadDir();
  }

  /**
   * Ensure upload directory exists
   */
  private async ensureUploadDir(): Promise<void> {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
      this.logger.log(`Media upload directory ready: ${this.uploadDir}`);
    } catch (error) {
      this.logger.error(`Failed to create upload directory: ${error.message}`);
    }
  }

  /**
   * Check if OpenAI is configured
   */
  isOpenAIConfigured(): boolean {
    return !!this.configService.get<string>('OPENAI_API_KEY');
  }

  /**
   * Generate image using OpenAI DALL-E 3
   */
  async generateImage(request: GenerateImageRequest): Promise<GenerateImageResult> {
    // Generate contentId if not provided
    if (!request.contentId) {
      request.contentId = uuidv4();
      this.logger.log(`Generated contentId: ${request.contentId}`);
    }

    this.logger.log(`Generating image for content: ${request.contentId}`);

    // Use Hugging Face Stable Diffusion demo API (no key required, public demo, subject to rate limits)
    try {
      const apiUrl = 'https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-2';
      const response = await firstValueFrom(
        this.httpService.post(
          apiUrl,
          { inputs: request.prompt },
          { responseType: 'arraybuffer' }
        )
      );

      // Save image to disk
      const filename = `${request.contentId}_${Date.now()}.png`;
      const filePath = path.join(this.uploadDir, filename);
      await fs.writeFile(filePath, response.data);
      this.logger.log(`Saved Stable Diffusion image to: ${filePath}`);
      const fileUrl = `http://localhost:3000/uploads/media/${filename}`;

      // Create media asset record
      const mediaAsset = this.mediaAssetRepository.create({
        contentId: request.contentId,
        mediaType: 'image',
        fileUrl: fileUrl,
        metadata: {
          source: 'stable-diffusion',
          originalPrompt: request.prompt,
          size: request.size || '1024x1024',
          generatedAt: new Date().toISOString(),
        },
      });
      await this.mediaAssetRepository.save(mediaAsset);

      return {
        success: true,
        mediaAssetId: mediaAsset.id,
        fileUrl: fileUrl,
      };
    } catch (error) {
      this.logger.error(`Stable Diffusion image generation failed: ${error.message}`);
      return this.generatePlaceholderImage(request);
    }
  }

  /**
   * Generate carousel (multiple images)
   */
  async generateCarousel(
    contentId: string,
    prompts: string[],
  ): Promise<GenerateImageResult[]> {
    this.logger.log(`Generating carousel with ${prompts.length} images`);

    const results: GenerateImageResult[] = [];

    for (let i = 0; i < prompts.length; i++) {
      const result = await this.generateImage({
        contentId,
        prompt: prompts[i],
        size: '1024x1024', // Square format for carousel
      });
      results.push(result);

      // Rate limiting: wait between requests
      if (i < prompts.length - 1) {
        await this.sleep(2000); // 2 second delay
      }
    }

    return results;
  }

  /**
   * Download image from URL and save locally
   */
  private async downloadAndSaveImage(url: string, contentId: string): Promise<string> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(url, { responseType: 'arraybuffer' }),
      );

      const filename = `${contentId}_${Date.now()}.png`;
      const filePath = path.join(this.uploadDir, filename);

      await fs.writeFile(filePath, response.data);

      this.logger.log(`Saved image to: ${filePath}`);

      return `http://localhost:3000/uploads/media/${filename}`;
    } catch (error) {
      this.logger.error(`Failed to download image: ${error.message}`);
      throw error;
    }
  }

  /**
   * Generate placeholder image (when OpenAI not available)
   */
  private async generatePlaceholderImage(
    request: GenerateImageRequest,
  ): Promise<GenerateImageResult> {
    this.logger.warn('Generating placeholder image (simulation mode)');

    try {
      // Generate a simple placeholder PNG image
      const [width, height] = (request.size || '1024x1024').split('x').map(Number);
      const filename = `placeholder_${request.contentId}.png`;
      const filePath = path.join(this.uploadDir, filename);

      // Create a gradient placeholder image with text using sharp
      const svg = `
        <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
              <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
            </linearGradient>
          </defs>
          <rect width="${width}" height="${height}" fill="url(#grad)"/>
          <text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" 
                font-family="Arial, sans-serif" font-size="48" font-weight="bold" fill="white">
            AI Generated Image
          </text>
          <text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" 
                font-family="Arial, sans-serif" font-size="24" fill="rgba(255,255,255,0.8)">
            ${request.prompt.substring(0, 50)}
          </text>
          <text x="50%" y="65%" dominant-baseline="middle" text-anchor="middle" 
                font-family="Arial, sans-serif" font-size="18" fill="rgba(255,255,255,0.6)">
            Configure OPENAI_API_KEY for real images
          </text>
        </svg>
      `;

      await sharp(Buffer.from(svg))
        .png()
        .toFile(filePath);

      const fileUrl = `http://localhost:3000/uploads/media/${filename}`;

      // Create media asset record
      const mediaAsset = this.mediaAssetRepository.create({
        contentId: request.contentId,
        mediaType: 'image',
        fileUrl: fileUrl,
        metadata: {
          source: 'placeholder',
          originalPrompt: request.prompt,
          size: request.size || '1024x1024',
          generatedAt: new Date().toISOString(),
          isPlaceholder: true,
        },
      });

      await this.mediaAssetRepository.save(mediaAsset);

      return {
        success: true,
        mediaAssetId: mediaAsset.id,
        fileUrl: fileUrl,
      };
    } catch (error) {
      this.logger.error(`Placeholder generation failed: ${error.message}`);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get media assets for content
   */
  async getMediaForContent(contentId: string): Promise<MediaAsset[]> {
    return this.mediaAssetRepository.find({
      where: { contentId },
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Delete media asset
   */
  async deleteMedia(mediaAssetId: string): Promise<void> {
    const asset = await this.mediaAssetRepository.findOne({
      where: { id: mediaAssetId },
    });

    if (asset) {
      // Delete file from disk
      try {
        const fullPath = path.join(process.cwd(), asset.fileUrl);
        await fs.unlink(fullPath);
        this.logger.log(`Deleted file: ${fullPath}`);
      } catch (error) {
        this.logger.warn(`Failed to delete file: ${error.message}`);
      }

      // Delete database record
      await this.mediaAssetRepository.remove(asset);
      this.logger.log(`Deleted media asset: ${mediaAssetId}`);
    }
  }

  /**
   * List all media assets
   */
  async listAllMedia(): Promise<any[]> {
    const assets = await this.mediaAssetRepository.find({
      order: { createdAt: 'DESC' },
    });

    return assets.map(asset => ({
      id: asset.id,
      url: asset.fileUrl.startsWith('http') ? asset.fileUrl : `http://localhost:3000${asset.fileUrl}`,
      platform: asset.metadata?.platform || 'instagram',
      prompt: asset.metadata?.originalPrompt || asset.metadata?.prompt || 'AI Generated Image',
      createdAt: asset.createdAt,
    }));
  }

  /**
   * Get statistics
   */
  async getStatistics(): Promise<{
    totalAssets: number;
    bySource: Record<string, number>;
    totalSizeEstimate: string;
  }> {
    const assets = await this.mediaAssetRepository.find();

    const bySource: Record<string, number> = {};
    assets.forEach((asset) => {
      const source = asset.metadata?.source || 'unknown';
      bySource[source] = (bySource[source] || 0) + 1;
    });

    // Rough size estimate (assume ~200KB per image)
    const estimatedSizeMB = (assets.length * 200) / 1024;

    return {
      totalAssets: assets.length,
      bySource,
      totalSizeEstimate: `~${estimatedSizeMB.toFixed(2)} MB`,
    };
  }

  /**
   * Build image prompt from content
   */
  buildImagePrompt(content: { title?: string; body: string; platform: string }): string {
    const platformStyles = {
      linkedin: 'professional, corporate, clean, modern business aesthetic',
      x: 'bold, eye-catching, vibrant, social media style',
      instagram: 'aesthetic, visually stunning, instagram-worthy, high quality',
    };

    const style = platformStyles[content.platform] || 'modern, clean, professional';

    // Extract key concepts from content
    const text = (content.title || '') + ' ' + content.body;
    const words = text.toLowerCase();

    // Determine theme
    let theme = 'abstract technology';
    if (words.includes('ai') || words.includes('artificial intelligence')) {
      theme = 'artificial intelligence and neural networks';
    } else if (words.includes('code') || words.includes('programming')) {
      theme = 'software development and coding';
    } else if (words.includes('data') || words.includes('analytics')) {
      theme = 'data visualization and analytics';
    } else if (words.includes('cloud')) {
      theme = 'cloud computing infrastructure';
    } else if (words.includes('security') || words.includes('cyber')) {
      theme = 'cybersecurity and digital protection';
    }

    const prompt = `Create a ${style} image representing ${theme}. The image should be suitable for ${content.platform} social media, with no text overlays. Make it visually appealing and engaging.`;

    return prompt;
  }

  /**
   * Helper: Sleep function
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
