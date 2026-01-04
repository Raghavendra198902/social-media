import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  UploadedFile,
  UseInterceptors,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { VideoService } from './services/video.service';
import {
  VideoUploadOptions,
  TranscodeRequest,
  ThumbnailRequest,
  VideoOptimizationRequest,
  VideoFormat,
  VideoQuality,
  VideoPlatform,
} from './interfaces/video.interface';

@ApiTags('Video')
@ApiBearerAuth('JWT-auth')
@Controller('video')
export class VideoController {
  constructor(private readonly videoService: VideoService) {}

  // ============================================================================
  // VIDEO UPLOAD
  // ============================================================================

  @Post('upload')
  @ApiOperation({
    summary: 'Upload video',
    description:
      'Upload a video file. Supports automatic thumbnail generation and transcoding.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        generateThumbnails: {
          type: 'boolean',
          default: true,
        },
        thumbnailCount: {
          type: 'number',
          default: 3,
        },
        autoTranscode: {
          type: 'boolean',
          default: false,
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadVideo(
    @UploadedFile() file: any,
    @Body() options: VideoUploadOptions,
    @Req() req: any,
  ) {
    const userId = req.user?.userId || 'demo-user';
    return this.videoService.uploadVideo(file, userId, options);
  }

  // ============================================================================
  // VIDEO RETRIEVAL
  // ============================================================================

  @Get(':videoId')
  @ApiOperation({
    summary: 'Get video details',
    description: 'Retrieve detailed information about a specific video',
  })
  @ApiParam({ name: 'videoId', description: 'Video ID' })
  async getVideo(@Param('videoId') videoId: string) {
    return this.videoService.getVideo(videoId);
  }

  @Get('user/videos')
  @ApiOperation({
    summary: 'Get user videos',
    description: 'Retrieve all videos uploaded by the authenticated user',
  })
  async getUserVideos(@Req() req: any) {
    const userId = req.user?.userId || 'demo-user';
    return this.videoService.getUserVideos(userId);
  }

  // ============================================================================
  // VIDEO PROCESSING
  // ============================================================================

  @Post('transcode')
  @ApiOperation({
    summary: 'Transcode video',
    description:
      'Convert video to different formats, qualities, and resolutions',
  })
  async transcodeVideo(@Body() request: TranscodeRequest) {
    return this.videoService.transcodeVideo(request);
  }

  @Post('thumbnails')
  @ApiOperation({
    summary: 'Generate thumbnails',
    description: 'Extract thumbnail images from video at specific timestamps',
  })
  async generateThumbnails(@Body() request: ThumbnailRequest) {
    return this.videoService.generateThumbnails(request);
  }

  @Post('optimize')
  @ApiOperation({
    summary: 'Optimize for platform',
    description:
      'Optimize video for specific social media platforms (YouTube, Instagram, TikTok, etc.)',
  })
  async optimizeForPlatform(@Body() request: VideoOptimizationRequest) {
    return this.videoService.optimizeForPlatform(request);
  }

  // ============================================================================
  // JOB MANAGEMENT
  // ============================================================================

  @Get('job/:jobId')
  @ApiOperation({
    summary: 'Get processing job status',
    description: 'Check the status of video processing jobs',
  })
  @ApiParam({ name: 'jobId', description: 'Processing job ID' })
  async getJobStatus(@Param('jobId') jobId: string) {
    return this.videoService.getJobStatus(jobId);
  }

  // ============================================================================
  // METADATA & INFO
  // ============================================================================

  @Get('formats/supported')
  @ApiOperation({
    summary: 'Get supported formats',
    description: 'List all supported video formats, codecs, and qualities',
  })
  async getSupportedFormats() {
    return this.videoService.getSupportedFormats();
  }

  // ============================================================================
  // VIDEO DELETION
  // ============================================================================

  @Delete(':videoId')
  @ApiOperation({
    summary: 'Delete video',
    description:
      'Delete video and all associated files (thumbnails, transcodes)',
  })
  @ApiParam({ name: 'videoId', description: 'Video ID' })
  async deleteVideo(@Param('videoId') videoId: string) {
    await this.videoService.deleteVideo(videoId);
    return { message: 'Video deleted successfully' };
  }
}
