import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';
import { spawn } from 'child_process';
import {
  IVideoService,
  Video,
  VideoUploadRequest,
  VideoUploadOptions,
  VideoUploadResponse,
  VideoMetadata,
  VideoFormat,
  VideoProcessingStatus,
  VideoOrientation,
  TranscodeRequest,
  TranscodeOptions,
  VideoTranscodeResponse,
  ThumbnailRequest,
  ThumbnailOptions,
  Thumbnail,
  ThumbnailGenerationResponse,
  VideoProcessingJob,
  ProcessingStep,
  VideoOptimizationRequest,
  VideoOptimizationResult,
  VideoPlatform,
  PlatformRequirements,
  VideoQuality,
  VideoResolution,
  VideoCodec,
  AudioCodec,
  TranscodedVideo,
  ThumbnailType,
} from '../interfaces/video.interface';

@Injectable()
export class VideoService implements IVideoService {
  private readonly logger = new Logger(VideoService.name);
  private readonly uploadDir = path.join(process.cwd(), 'uploads', 'videos');
  private readonly thumbnailDir = path.join(
    process.cwd(),
    'uploads',
    'thumbnails',
  );
  private readonly transcodeDir = path.join(
    process.cwd(),
    'uploads',
    'transcoded',
  );

  // In-memory job tracking (use Redis in production)
  private processingJobs: Map<string, VideoProcessingJob> = new Map();

  constructor() {
    this.ensureDirectories();
  }

  private async ensureDirectories(): Promise<void> {
    await fs.mkdir(this.uploadDir, { recursive: true });
    await fs.mkdir(this.thumbnailDir, { recursive: true });
    await fs.mkdir(this.transcodeDir, { recursive: true });
  }

  // ============================================================================
  // VIDEO UPLOAD
  // ============================================================================

  async uploadVideo(
    file: any, // Express.Multer.File
    userId: string,
    options: VideoUploadOptions = {},
  ): Promise<VideoUploadResponse> {
    this.logger.log(`Starting video upload for user ${userId}`);

    // Validate file
    this.validateVideoFile(file, options);

    // Generate unique filename
    const fileExt = path.extname(file.originalname);
    const filename = `${crypto.randomBytes(16).toString('hex')}${fileExt}`;
    const filePath = path.join(this.uploadDir, filename);

    // Save file
    await fs.writeFile(filePath, file.buffer);

    // Extract metadata
    const metadata = await this.extractMetadata(filePath);

    // Create video record
    const video: Video = {
      id: crypto.randomBytes(16).toString('hex'),
      userId,
      originalFilename: file.originalname,
      filename,
      path: filePath,
      url: `/uploads/videos/${filename}`,
      mimeType: file.mimetype,
      metadata,
      thumbnails: [],
      transcodes: [],
      status: VideoProcessingStatus.UPLOADED,
      processingJobs: [],
      uploadedAt: new Date(),
    };

    // Create processing job
    const jobId = await this.createProcessingJob(video.id, 'upload');

    // Start background processing
    this.processVideoAsync(video, options, jobId);

    return {
      video,
      jobId,
      message: 'Video uploaded successfully. Processing started.',
    };
  }

  private validateVideoFile(
    file: any, // Express.Multer.File
    options: VideoUploadOptions,
  ): void {
    // Check file size
    const maxSize = options.maxFileSize || 500 * 1024 * 1024; // 500MB default
    if (file.size > maxSize) {
      throw new Error(
        `File size exceeds maximum allowed size of ${maxSize / 1024 / 1024}MB`,
      );
    }

    // Check mime type
    const allowedMimeTypes =
      options.allowedMimeTypes || [
        'video/mp4',
        'video/webm',
        'video/avi',
        'video/mov',
        'video/quicktime',
        'video/x-msvideo',
        'video/x-matroska',
      ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new Error(`File type ${file.mimetype} is not supported`);
    }
  }

  private async processVideoAsync(
    video: Video,
    options: VideoUploadOptions,
    jobId: string,
  ): Promise<void> {
    try {
      const job = this.processingJobs.get(jobId)!;

      // Step 1: Generate thumbnails (if enabled)
      if (options.generateThumbnails !== false) {
        job.currentStep = 'Generating thumbnails';
        this.updateJobProgress(jobId, 30);

        const thumbnailCount = options.thumbnailCount || 3;
        await this.generateThumbnailsInternal(video, {
          count: thumbnailCount,
          width: 1280,
          height: 720,
          quality: 85,
          format: 'jpg',
        });
      }

      // Step 2: Transcode (if enabled)
      if (options.autoTranscode) {
        job.currentStep = 'Transcoding video';
        this.updateJobProgress(jobId, 60);

        const qualities = options.targetQualities || [
          VideoQuality.HIGH,
          VideoQuality.MEDIUM,
        ];

        for (const quality of qualities) {
          await this.transcodeVideoInternal(video, {
            outputFormat: VideoFormat.MP4,
            videoCodec: VideoCodec.H264,
            audioCodec: AudioCodec.AAC,
            resolution: this.qualityToResolution(quality),
            preset: 'fast',
          });
        }
      }

      // Complete job
      job.status = VideoProcessingStatus.COMPLETED;
      job.progress = 100;
      job.completedAt = new Date();
      job.currentStep = 'Processing complete';

      this.logger.log(`Video processing completed: ${video.id}`);
    } catch (error) {
      this.logger.error(`Video processing failed: ${error.message}`, error.stack);
      const job = this.processingJobs.get(jobId);
      if (job) {
        job.status = VideoProcessingStatus.FAILED;
        job.error = error.message;
      }
    }
  }

  // ============================================================================
  // METADATA EXTRACTION
  // ============================================================================

  async extractMetadata(videoPath: string): Promise<VideoMetadata> {
    return new Promise((resolve, reject) => {
      const ffprobe = spawn('ffprobe', [
        '-v',
        'quiet',
        '-print_format',
        'json',
        '-show_format',
        '-show_streams',
        videoPath,
      ]);

      let stdout = '';
      let stderr = '';

      ffprobe.stdout.on('data', (data) => {
        stdout += data;
      });

      ffprobe.stderr.on('data', (data) => {
        stderr += data;
      });

      ffprobe.on('close', (code) => {
        if (code !== 0) {
          this.logger.error(`ffprobe failed: ${stderr}`);
          // Return default metadata if ffprobe fails
          resolve(this.getDefaultMetadata());
          return;
        }

        try {
          const data = JSON.parse(stdout);
          const videoStream = data.streams.find((s: any) => s.codec_type === 'video');
          const audioStream = data.streams.find((s: any) => s.codec_type === 'audio');
          const format = data.format;

          if (!videoStream) {
            reject(new Error('No video stream found'));
            return;
          }

          const width = videoStream.width || 1920;
          const height = videoStream.height || 1080;
          const aspectRatio = this.calculateAspectRatio(width, height);
          const orientation = this.determineOrientation(width, height);

          const metadata: VideoMetadata = {
            duration: parseFloat(format.duration) || 0,
            width,
            height,
            aspectRatio,
            orientation,
            format: this.detectFormat(videoPath),
            videoCodec: videoStream.codec_name || 'unknown',
            audioCodec: audioStream?.codec_name,
            bitrate: parseInt(format.bit_rate) || 0,
            framerate: eval(videoStream.r_frame_rate) || 30,
            fileSize: parseInt(format.size) || 0,
            hasAudio: !!audioStream,
            hasVideo: !!videoStream,
          };

          resolve(metadata);
        } catch (error) {
          this.logger.error(`Failed to parse ffprobe output: ${error.message}`);
          resolve(this.getDefaultMetadata());
        }
      });
    });
  }

  private getDefaultMetadata(): VideoMetadata {
    return {
      duration: 0,
      width: 1920,
      height: 1080,
      aspectRatio: '16:9',
      orientation: VideoOrientation.LANDSCAPE,
      format: VideoFormat.MP4,
      videoCodec: 'unknown',
      bitrate: 0,
      framerate: 30,
      fileSize: 0,
      hasAudio: true,
      hasVideo: true,
    };
  }

  private calculateAspectRatio(width: number, height: number): string {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const divisor = gcd(width, height);
    return `${width / divisor}:${height / divisor}`;
  }

  private determineOrientation(width: number, height: number): VideoOrientation {
    if (width > height) return VideoOrientation.LANDSCAPE;
    if (height > width) return VideoOrientation.PORTRAIT;
    return VideoOrientation.SQUARE;
  }

  private detectFormat(filePath: string): VideoFormat {
    const ext = path.extname(filePath).toLowerCase().slice(1);
    return (ext as VideoFormat) || VideoFormat.MP4;
  }

  // ============================================================================
  // TRANSCODING
  // ============================================================================

  async transcodeVideo(
    request: TranscodeRequest,
  ): Promise<VideoTranscodeResponse> {
    const video = await this.getVideo(request.videoId);

    const jobId = await this.createProcessingJob(video.id, 'transcode');

    // Start transcoding in background
    this.transcodeVideoBackground(video, request, jobId);

    return {
      jobId,
      videoId: video.id,
      transcodeId: crypto.randomBytes(8).toString('hex'),
      status: VideoProcessingStatus.TRANSCODING,
      estimatedTime: this.estimateTranscodeTime(video.metadata.duration),
    };
  }

  private async transcodeVideoBackground(
    video: Video,
    request: TranscodeRequest,
    jobId: string,
  ): Promise<void> {
    try {
      const options: TranscodeOptions = {
        outputFormat: request.targetFormat || VideoFormat.MP4,
        videoCodec: request.videoCodec || VideoCodec.H264,
        audioCodec: request.audioCodec || AudioCodec.AAC,
        resolution: request.targetResolution || VideoResolution.RES_720P,
        bitrate: request.bitrate,
        framerate: request.framerate,
        preset: 'medium',
      };

      await this.transcodeVideoInternal(video, options);

      const job = this.processingJobs.get(jobId);
      if (job) {
        job.status = VideoProcessingStatus.COMPLETED;
        job.progress = 100;
        job.completedAt = new Date();
      }
    } catch (error) {
      this.logger.error(`Transcoding failed: ${error.message}`);
      const job = this.processingJobs.get(jobId);
      if (job) {
        job.status = VideoProcessingStatus.FAILED;
        job.error = error.message;
      }
    }
  }

  private async transcodeVideoInternal(
    video: Video,
    options: TranscodeOptions,
  ): Promise<string> {
    const outputFilename = `${video.id}_${options.resolution}.${options.outputFormat}`;
    const outputPath = path.join(this.transcodeDir, outputFilename);

    return new Promise((resolve, reject) => {
      const ffmpegArgs = this.buildFFmpegArgs(video.path, outputPath, options);

      this.logger.log(`Starting transcode: ${ffmpegArgs.join(' ')}`);

      const ffmpeg = spawn('ffmpeg', ffmpegArgs);

      let stderr = '';

      ffmpeg.stderr.on('data', (data) => {
        stderr += data;
        // Parse progress from ffmpeg output
        const progressMatch = stderr.match(/time=(\d+:\d+:\d+\.\d+)/);
        if (progressMatch) {
          // Update progress (simplified - would need duration parsing)
          this.logger.debug(`Transcoding progress: ${progressMatch[1]}`);
        }
      });

      ffmpeg.on('close', (code) => {
        if (code !== 0) {
          this.logger.error(`ffmpeg failed: ${stderr}`);
          reject(new Error('Transcoding failed'));
          return;
        }

        this.logger.log(`Transcoding completed: ${outputPath}`);
        resolve(outputPath);
      });
    });
  }

  private buildFFmpegArgs(
    inputPath: string,
    outputPath: string,
    options: TranscodeOptions,
  ): string[] {
    const args = ['-i', inputPath];

    // Video codec
    args.push('-c:v', options.videoCodec);

    // Audio codec
    args.push('-c:a', options.audioCodec);

    // Resolution
    if (options.resolution) {
      const [width, height] = this.resolutionToDimensions(options.resolution);
      args.push('-s', `${width}x${height}`);
    }

    // Bitrate
    if (options.bitrate) {
      args.push('-b:v', `${options.bitrate}k`);
    }

    // Framerate
    if (options.framerate) {
      args.push('-r', options.framerate.toString());
    }

    // Preset
    if (options.preset) {
      args.push('-preset', options.preset);
    }

    // Quality
    if (options.quality !== undefined) {
      args.push('-crf', options.quality.toString());
    }

    // Output
    args.push('-y', outputPath);

    return args;
  }

  private resolutionToDimensions(resolution: VideoResolution): [number, number] {
    const resMap: Record<VideoResolution, [number, number]> = {
      [VideoResolution.RES_360P]: [640, 360],
      [VideoResolution.RES_480P]: [854, 480],
      [VideoResolution.RES_720P]: [1280, 720],
      [VideoResolution.RES_1080P]: [1920, 1080],
      [VideoResolution.RES_1440P]: [2560, 1440],
      [VideoResolution.RES_2160P]: [3840, 2160],
    };
    return resMap[resolution] || [1280, 720];
  }

  private qualityToResolution(quality: VideoQuality): VideoResolution {
    const qualityMap: Record<VideoQuality, VideoResolution> = {
      [VideoQuality.LOW]: VideoResolution.RES_360P,
      [VideoQuality.MEDIUM]: VideoResolution.RES_480P,
      [VideoQuality.HIGH]: VideoResolution.RES_720P,
      [VideoQuality.FULL_HD]: VideoResolution.RES_1080P,
      [VideoQuality.UHD]: VideoResolution.RES_2160P,
      [VideoQuality.UHD_4K]: VideoResolution.RES_2160P,
    };
    return qualityMap[quality] || VideoResolution.RES_720P;
  }

  private estimateTranscodeTime(duration: number): number {
    // Rough estimate: 1 second of video takes 0.5 seconds to transcode
    return Math.ceil(duration * 0.5);
  }

  // ============================================================================
  // THUMBNAIL GENERATION
  // ============================================================================

  async generateThumbnails(
    request: ThumbnailRequest,
  ): Promise<ThumbnailGenerationResponse> {
    const video = await this.getVideo(request.videoId);

    const jobId = await this.createProcessingJob(video.id, 'thumbnail');

    const options: ThumbnailOptions = {
      count: request.count || 3,
      width: request.width || 1280,
      height: request.height || 720,
      quality: request.quality || 85,
      format: 'jpg',
      timestamps: request.timestamps,
    };

    const thumbnails = await this.generateThumbnailsInternal(video, options);

    const job = this.processingJobs.get(jobId);
    if (job) {
      job.status = VideoProcessingStatus.COMPLETED;
      job.progress = 100;
      job.completedAt = new Date();
    }

    return {
      jobId,
      videoId: video.id,
      thumbnails,
      count: thumbnails.length,
    };
  }

  private async generateThumbnailsInternal(
    video: Video,
    options: ThumbnailOptions,
  ): Promise<Thumbnail[]> {
    const thumbnails: Thumbnail[] = [];
    const timestamps = options.timestamps || this.calculateThumbnailTimestamps(
      video.metadata.duration,
      options.count,
    );

    for (let i = 0; i < timestamps.length; i++) {
      const timestamp = timestamps[i];
      const thumbnailPath = await this.extractFrame(
        video.path,
        timestamp,
        options,
        i,
      );

      if (thumbnailPath) {
        const thumbnail: Thumbnail = {
          id: crypto.randomBytes(8).toString('hex'),
          videoId: video.id,
          url: `/uploads/thumbnails/${path.basename(thumbnailPath)}`,
          path: thumbnailPath,
          timestamp,
          width: options.width,
          height: options.height,
          fileSize: 0, // Would get actual file size
          format: options.format,
          type: ThumbnailType.AUTO,
          isPrimary: i === 0,
        };

        thumbnails.push(thumbnail);
      }
    }

    return thumbnails;
  }

  private calculateThumbnailTimestamps(
    duration: number,
    count: number,
  ): number[] {
    const timestamps: number[] = [];
    const interval = duration / (count + 1);

    for (let i = 1; i <= count; i++) {
      timestamps.push(interval * i);
    }

    return timestamps;
  }

  private async extractFrame(
    videoPath: string,
    timestamp: number,
    options: ThumbnailOptions,
    index: number,
  ): Promise<string | null> {
    const outputFilename = `thumb_${crypto.randomBytes(8).toString('hex')}_${index}.${options.format}`;
    const outputPath = path.join(this.thumbnailDir, outputFilename);

    return new Promise((resolve, reject) => {
      const ffmpeg = spawn('ffmpeg', [
        '-ss',
        timestamp.toString(),
        '-i',
        videoPath,
        '-vframes',
        '1',
        '-s',
        `${options.width}x${options.height}`,
        '-q:v',
        Math.round((100 - options.quality) / 4).toString(),
        '-y',
        outputPath,
      ]);

      let stderr = '';

      ffmpeg.stderr.on('data', (data) => {
        stderr += data;
      });

      ffmpeg.on('close', (code) => {
        if (code !== 0) {
          this.logger.error(`Thumbnail extraction failed: ${stderr}`);
          resolve(null);
          return;
        }

        this.logger.log(`Thumbnail extracted: ${outputPath}`);
        resolve(outputPath);
      });
    });
  }

  // ============================================================================
  // PLATFORM OPTIMIZATION
  // ============================================================================

  async optimizeForPlatform(
    request: VideoOptimizationRequest,
  ): Promise<VideoOptimizationResult> {
    const video = await this.getVideo(request.videoId);
    const requirements = this.getPlatformRequirements(request.platform);

    const optimizations: any[] = [];
    let meetsPlatformRequirements = true;

    // Check duration
    if (video.metadata.duration > requirements.maxDuration) {
      meetsPlatformRequirements = false;
      optimizations.push({
        type: 'trim',
        description: `Video duration exceeds platform maximum of ${requirements.maxDuration}s`,
        impact: 'high',
        applied: false,
      });
    }

    // Check file size
    if (video.metadata.fileSize > requirements.maxFileSize) {
      meetsPlatformRequirements = false;
      optimizations.push({
        type: 'compress',
        description: `File size exceeds platform maximum of ${requirements.maxFileSize / 1024 / 1024}MB`,
        impact: 'high',
        applied: false,
      });
    }

    // Check format
    if (!requirements.supportedFormats.includes(video.metadata.format)) {
      meetsPlatformRequirements = false;
      optimizations.push({
        type: 'transcode',
        description: `Format ${video.metadata.format} not supported by platform`,
        impact: 'high',
        applied: false,
      });
    }

    return {
      videoId: video.id,
      originalSize: video.metadata.fileSize,
      optimizedSize: video.metadata.fileSize, // Would be different after optimization
      compressionRatio: 1.0,
      qualityLoss: 0,
      optimizations,
      meetsPlatformRequirements,
      recommendations: this.generateOptimizationRecommendations(
        video,
        requirements,
      ),
    };
  }

  private getPlatformRequirements(platform: VideoPlatform): PlatformRequirements {
    const requirements: Record<VideoPlatform, PlatformRequirements> = {
      [VideoPlatform.YOUTUBE]: {
        platform: VideoPlatform.YOUTUBE,
        maxDuration: 15 * 60, // 15 minutes (for unverified)
        minDuration: 0,
        maxFileSize: 256 * 1024 * 1024 * 1024, // 256GB
        recommendedResolutions: [VideoResolution.RES_1080P, VideoResolution.RES_720P],
        recommendedAspectRatios: ['16:9'],
        supportedFormats: [VideoFormat.MP4, VideoFormat.MOV, VideoFormat.AVI],
        maxBitrate: 15000,
        recommendedFramerate: 30,
      },
      [VideoPlatform.INSTAGRAM]: {
        platform: VideoPlatform.INSTAGRAM,
        maxDuration: 60,
        minDuration: 3,
        maxFileSize: 100 * 1024 * 1024, // 100MB
        recommendedResolutions: [VideoResolution.RES_1080P],
        recommendedAspectRatios: ['1:1', '4:5', '9:16'],
        supportedFormats: [VideoFormat.MP4, VideoFormat.MOV],
        maxBitrate: 5000,
        recommendedFramerate: 30,
      },
      [VideoPlatform.TIKTOK]: {
        platform: VideoPlatform.TIKTOK,
        maxDuration: 10 * 60, // 10 minutes
        minDuration: 0,
        maxFileSize: 72 * 1024 * 1024, // 72MB
        recommendedResolutions: [VideoResolution.RES_1080P],
        recommendedAspectRatios: ['9:16'],
        supportedFormats: [VideoFormat.MP4, VideoFormat.MOV],
        maxBitrate: 4000,
        recommendedFramerate: 30,
      },
      [VideoPlatform.LINKEDIN]: {
        platform: VideoPlatform.LINKEDIN,
        maxDuration: 10 * 60, // 10 minutes
        minDuration: 3,
        maxFileSize: 5 * 1024 * 1024 * 1024, // 5GB
        recommendedResolutions: [VideoResolution.RES_1080P, VideoResolution.RES_720P],
        recommendedAspectRatios: ['16:9', '1:1'],
        supportedFormats: [VideoFormat.MP4, VideoFormat.MOV],
        maxBitrate: 8000,
        recommendedFramerate: 30,
      },
      [VideoPlatform.TWITTER]: {
        platform: VideoPlatform.TWITTER,
        maxDuration: 2 * 60 + 20, // 2:20
        minDuration: 0.5,
        maxFileSize: 512 * 1024 * 1024, // 512MB
        recommendedResolutions: [VideoResolution.RES_1080P, VideoResolution.RES_720P],
        recommendedAspectRatios: ['16:9', '1:1'],
        supportedFormats: [VideoFormat.MP4, VideoFormat.MOV],
        maxBitrate: 5000,
        recommendedFramerate: 30,
      },
      [VideoPlatform.FACEBOOK]: {
        platform: VideoPlatform.FACEBOOK,
        maxDuration: 240 * 60, // 240 minutes
        minDuration: 1,
        maxFileSize: 10 * 1024 * 1024 * 1024, // 10GB
        recommendedResolutions: [VideoResolution.RES_1080P, VideoResolution.RES_720P],
        recommendedAspectRatios: ['16:9', '1:1', '9:16'],
        supportedFormats: [VideoFormat.MP4, VideoFormat.MOV],
        maxBitrate: 8000,
        recommendedFramerate: 30,
      },
      [VideoPlatform.GENERIC]: {
        platform: VideoPlatform.GENERIC,
        maxDuration: 60 * 60, // 1 hour
        minDuration: 0,
        maxFileSize: 1024 * 1024 * 1024, // 1GB
        recommendedResolutions: [VideoResolution.RES_1080P, VideoResolution.RES_720P],
        recommendedAspectRatios: ['16:9'],
        supportedFormats: [VideoFormat.MP4],
        maxBitrate: 8000,
        recommendedFramerate: 30,
      },
    };

    return requirements[platform] || requirements[VideoPlatform.GENERIC];
  }

  private generateOptimizationRecommendations(
    video: Video,
    requirements: PlatformRequirements,
  ): string[] {
    const recommendations: string[] = [];

    if (video.metadata.duration > requirements.maxDuration) {
      recommendations.push(
        `Trim video to ${requirements.maxDuration} seconds or less`,
      );
    }

    if (video.metadata.fileSize > requirements.maxFileSize) {
      recommendations.push(
        `Reduce file size to under ${requirements.maxFileSize / 1024 / 1024}MB`,
      );
    }

    if (video.metadata.bitrate > requirements.maxBitrate * 1000) {
      recommendations.push(
        `Lower bitrate to ${requirements.maxBitrate}kbps or less`,
      );
    }

    if (!requirements.recommendedAspectRatios.includes(video.metadata.aspectRatio)) {
      recommendations.push(
        `Consider using recommended aspect ratios: ${requirements.recommendedAspectRatios.join(', ')}`,
      );
    }

    return recommendations;
  }

  // ============================================================================
  // JOB MANAGEMENT
  // ============================================================================

  private async createProcessingJob(
    videoId: string,
    type: 'upload' | 'transcode' | 'thumbnail',
  ): Promise<string> {
    const jobId = crypto.randomBytes(16).toString('hex');

    const job: VideoProcessingJob = {
      jobId,
      videoId,
      type,
      status: VideoProcessingStatus.PROCESSING,
      progress: 0,
      steps: [
        { name: 'Initialize', status: 'completed', progress: 100 },
        { name: 'Process', status: 'processing', progress: 0 },
      ],
      startedAt: new Date(),
    };

    this.processingJobs.set(jobId, job);
    return jobId;
  }

  private updateJobProgress(jobId: string, progress: number): void {
    const job = this.processingJobs.get(jobId);
    if (job) {
      job.progress = progress;
    }
  }

  async getJobStatus(jobId: string): Promise<VideoProcessingJob> {
    const job = this.processingJobs.get(jobId);
    if (!job) {
      throw new NotFoundException(`Job ${jobId} not found`);
    }
    return job;
  }

  // ============================================================================
  // VIDEO RETRIEVAL
  // ============================================================================

  async getVideo(videoId: string): Promise<Video> {
    // In production, this would query the database
    throw new NotFoundException(`Video ${videoId} not found`);
  }

  async getUserVideos(userId: string): Promise<Video[]> {
    // In production, this would query the database
    return [];
  }

  async deleteVideo(videoId: string): Promise<void> {
    const video = await this.getVideo(videoId);

    // Delete files
    try {
      await fs.unlink(video.path);

      // Delete thumbnails
      for (const thumbnail of video.thumbnails) {
        await fs.unlink(thumbnail.path);
      }

      // Delete transcodes
      for (const transcode of video.transcodes) {
        await fs.unlink(transcode.path);
      }
    } catch (error) {
      this.logger.error(`Failed to delete video files: ${error.message}`);
    }

    // Delete from database (would be implemented with repository)
    this.logger.log(`Video ${videoId} deleted`);
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  async getSupportedFormats(): Promise<{
    formats: VideoFormat[];
    videoCodecs: VideoCodec[];
    audioCodecs: AudioCodec[];
  }> {
    return {
      formats: Object.values(VideoFormat),
      videoCodecs: Object.values(VideoCodec),
      audioCodecs: Object.values(AudioCodec),
    };
  }
}
