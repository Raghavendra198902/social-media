import { Controller, Get, Post, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { MediaService, GenerateImageRequest } from './media.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('media')
@UseGuards(JwtAuthGuard)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  /**
   * List all media
   * GET /api/v1/media/list
   */
  @Get('list')
  async listMedia() {
    return this.mediaService.listAllMedia();
  }

  /**
   * Generate image
   * POST /api/v1/media/generate
   */
  @Post('generate')
  async generateImage(@Body() request: GenerateImageRequest) {
    return this.mediaService.generateImage(request);
  }

  /**
   * Generate carousel
   * POST /api/v1/media/carousel
   */
  @Post('carousel')
  async generateCarousel(
    @Body() body: { contentId: string; prompts: string[] },
  ) {
    return this.mediaService.generateCarousel(body.contentId, body.prompts);
  }

  /**
   * Get media for content
   * GET /api/v1/media/content/:contentId
   */
  @Get('content/:contentId')
  async getMediaForContent(@Param('contentId') contentId: string) {
    return this.mediaService.getMediaForContent(contentId);
  }

  /**
   * Delete media asset
   * DELETE /api/v1/media/:mediaAssetId
   */
  @Delete(':mediaAssetId')
  async deleteMedia(@Param('mediaAssetId') mediaAssetId: string) {
    await this.mediaService.deleteMedia(mediaAssetId);
    return { success: true, message: 'Media asset deleted' };
  }

  /**
   * Get statistics
   * GET /api/v1/media/stats
   */
  @Get('stats')
  async getStatistics() {
    return this.mediaService.getStatistics();
  }

  /**
   * Check OpenAI configuration
   * GET /api/v1/media/config
   */
  @Get('config')
  async getConfiguration() {
    return {
      openAIConfigured: this.mediaService.isOpenAIConfigured(),
      supportedModels: ['dall-e-3'],
      supportedSizes: ['1024x1024', '1792x1024', '1024x1792'],
      supportedQualities: ['standard', 'hd'],
      supportedStyles: ['natural', 'vivid'],
    };
  }
}
