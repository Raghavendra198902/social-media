/**
 * Video Processing Interfaces
 * Comprehensive video upload, transcoding, and thumbnail generation
 */

// ============================================================================
// ENUMS
// ============================================================================

export enum VideoFormat {
  MP4 = 'mp4',
  WEBM = 'webm',
  AVI = 'avi',
  MOV = 'mov',
  MKV = 'mkv',
  FLV = 'flv',
  WMV = 'wmv',
  M4V = 'm4v',
}

export enum VideoCodec {
  H264 = 'h264',
  H265 = 'h265',
  VP8 = 'vp8',
  VP9 = 'vp9',
  AV1 = 'av1',
}

export enum AudioCodec {
  AAC = 'aac',
  MP3 = 'mp3',
  OPUS = 'opus',
  VORBIS = 'vorbis',
}

export enum VideoQuality {
  LOW = '360p',
  MEDIUM = '480p',
  HIGH = '720p',
  FULL_HD = '1080p',
  UHD = '2160p',
  UHD_4K = '4k',
}

export enum VideoResolution {
  RES_360P = '360p',
  RES_480P = '480p',
  RES_720P = '720p',
  RES_1080P = '1080p',
  RES_1440P = '1440p',
  RES_2160P = '2160p',
}

export enum VideoProcessingStatus {
  PENDING = 'pending',
  UPLOADING = 'uploading',
  UPLOADED = 'uploaded',
  PROCESSING = 'processing',
  TRANSCODING = 'transcoding',
  GENERATING_THUMBNAILS = 'generating_thumbnails',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum ThumbnailType {
  AUTO = 'auto',
  CUSTOM = 'custom',
  FRAME = 'frame',
  ANIMATED = 'animated',
}

export enum VideoPlatform {
  YOUTUBE = 'youtube',
  INSTAGRAM = 'instagram',
  TIKTOK = 'tiktok',
  LINKEDIN = 'linkedin',
  TWITTER = 'twitter',
  FACEBOOK = 'facebook',
  GENERIC = 'generic',
}

export enum VideoOrientation {
  LANDSCAPE = 'landscape',
  PORTRAIT = 'portrait',
  SQUARE = 'square',
}

// ============================================================================
// VIDEO METADATA INTERFACES
// ============================================================================

export interface VideoMetadata {
  duration: number; // seconds
  width: number;
  height: number;
  aspectRatio: string; // e.g., "16:9"
  orientation: VideoOrientation;
  format: VideoFormat;
  videoCodec: string;
  audioCodec?: string;
  bitrate: number; // bps
  framerate: number; // fps
  fileSize: number; // bytes
  hasAudio: boolean;
  hasVideo: boolean;
  chapters?: VideoChapter[];
  tags?: string[];
  language?: string;
}

export interface VideoChapter {
  startTime: number; // seconds
  endTime: number;
  title: string;
  description?: string;
}

export interface VideoStreamInfo {
  type: 'video' | 'audio';
  codec: string;
  bitrate: number;
  duration: number;
  // Video-specific
  width?: number;
  height?: number;
  framerate?: number;
  pixelFormat?: string;
  // Audio-specific
  sampleRate?: number;
  channels?: number;
}

// ============================================================================
// UPLOAD INTERFACES
// ============================================================================

export interface VideoUploadRequest {
  file: any; // Express.Multer.File
  title?: string;
  description?: string;
  tags?: string[];
  platform?: VideoPlatform;
  generateThumbnails?: boolean;
  thumbnailCount?: number;
  transcode?: boolean;
  targetFormats?: VideoFormat[];
  targetQualities?: VideoQuality[];
}

export interface VideoUploadOptions {
  maxFileSize?: number; // bytes
  allowedFormats?: VideoFormat[];
  allowedMimeTypes?: string[];
  generateThumbnails?: boolean;
  thumbnailCount?: number;
  autoTranscode?: boolean;
  targetQualities?: VideoQuality[];
  chunkSize?: number; // For chunked uploads
}

export interface ChunkedUploadSession {
  sessionId: string;
  fileName: string;
  fileSize: number;
  uploadedChunks: number[];
  totalChunks: number;
  createdAt: Date;
  expiresAt: Date;
}

// ============================================================================
// TRANSCODING INTERFACES
// ============================================================================

export interface TranscodeRequest {
  videoId: string;
  targetFormat?: VideoFormat;
  targetQuality?: VideoQuality;
  targetResolution?: VideoResolution;
  videoCodec?: VideoCodec;
  audioCodec?: AudioCodec;
  bitrate?: number;
  framerate?: number;
  preset?: TranscodePreset;
  platformOptimization?: VideoPlatform;
}

export interface TranscodePreset {
  name: string;
  description: string;
  format: VideoFormat;
  videoCodec: VideoCodec;
  audioCodec: AudioCodec;
  resolution: VideoResolution;
  bitrate: number;
  framerate: number;
  optimizedFor: VideoPlatform[];
}

export interface TranscodeJob {
  jobId: string;
  videoId: string;
  status: VideoProcessingStatus;
  progress: number; // 0-100
  targetFormat: VideoFormat;
  targetQuality: VideoQuality;
  startedAt: Date;
  completedAt?: Date;
  error?: string;
  outputPath?: string;
  outputSize?: number;
  estimatedTimeRemaining?: number; // seconds
}

export interface TranscodeOptions {
  outputFormat: VideoFormat;
  videoCodec: VideoCodec;
  audioCodec: AudioCodec;
  resolution?: VideoResolution;
  bitrate?: number;
  framerate?: number;
  quality?: number; // 0-51 (lower is better)
  preset?: 'ultrafast' | 'fast' | 'medium' | 'slow' | 'veryslow';
  twoPass?: boolean;
  removeAudio?: boolean;
  startTime?: number; // Trim start (seconds)
  duration?: number; // Trim duration (seconds)
  watermark?: WatermarkOptions;
}

export interface WatermarkOptions {
  imagePath: string;
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  opacity: number; // 0-1
  scale?: number; // 0-1
  offsetX?: number;
  offsetY?: number;
}

// ============================================================================
// THUMBNAIL INTERFACES
// ============================================================================

export interface ThumbnailRequest {
  videoId: string;
  count?: number;
  timestamps?: number[]; // Specific timestamps in seconds
  type?: ThumbnailType;
  width?: number;
  height?: number;
  quality?: number; // 0-100
}

export interface ThumbnailOptions {
  count: number;
  width: number;
  height: number;
  quality: number; // 0-100
  format: 'jpg' | 'png' | 'webp';
  timestamps?: number[]; // Specific timestamps
  interval?: number; // Generate every N seconds
  animated?: boolean;
  animatedDuration?: number; // seconds for animated gif
}

export interface Thumbnail {
  id: string;
  videoId: string;
  url: string;
  path: string;
  timestamp: number; // seconds from video start
  width: number;
  height: number;
  fileSize: number;
  format: string;
  type: ThumbnailType;
  isPrimary: boolean;
}

export interface AnimatedThumbnail extends Thumbnail {
  duration: number; // seconds
  frameCount: number;
  fps: number;
}

// ============================================================================
// PROCESSING INTERFACES
// ============================================================================

export interface VideoProcessingJob {
  jobId: string;
  videoId: string;
  type: 'upload' | 'transcode' | 'thumbnail' | 'optimize';
  status: VideoProcessingStatus;
  progress: number; // 0-100
  currentStep?: string;
  steps: ProcessingStep[];
  startedAt: Date;
  completedAt?: Date;
  error?: string;
  metadata?: any;
}

export interface ProcessingStep {
  name: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number; // 0-100
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
}

export interface ProcessingProgress {
  jobId: string;
  progress: number; // 0-100
  currentStep: string;
  estimatedTimeRemaining?: number; // seconds
  processedFrames?: number;
  totalFrames?: number;
  currentFps?: number;
  bitrate?: number;
}

// ============================================================================
// VIDEO OPTIMIZATION INTERFACES
// ============================================================================

export interface VideoOptimizationRequest {
  videoId: string;
  platform: VideoPlatform;
  targetAudience?: 'mobile' | 'desktop' | 'all';
  prioritize?: 'quality' | 'size' | 'speed';
}

export interface PlatformRequirements {
  platform: VideoPlatform;
  maxDuration: number; // seconds
  minDuration: number;
  maxFileSize: number; // bytes
  recommendedResolutions: VideoResolution[];
  recommendedAspectRatios: string[];
  supportedFormats: VideoFormat[];
  maxBitrate: number;
  recommendedFramerate: number;
}

export interface VideoOptimizationResult {
  videoId: string;
  originalSize: number;
  optimizedSize: number;
  compressionRatio: number;
  qualityLoss: number; // percentage
  optimizations: OptimizationAction[];
  meetsPlatformRequirements: boolean;
  recommendations: string[];
}

export interface OptimizationAction {
  type: 'resize' | 'transcode' | 'trim' | 'compress' | 'adjust_bitrate';
  description: string;
  impact: 'high' | 'medium' | 'low';
  applied: boolean;
}

// ============================================================================
// VIDEO ENTITY
// ============================================================================

export interface Video {
  id: string;
  userId: string;
  title?: string;
  description?: string;
  originalFilename: string;
  filename: string;
  path: string;
  url: string;
  mimeType: string;
  metadata: VideoMetadata;
  thumbnails: Thumbnail[];
  transcodes: TranscodedVideo[];
  status: VideoProcessingStatus;
  processingJobs: string[]; // Job IDs
  uploadedAt: Date;
  processedAt?: Date;
  tags?: string[];
  visibility?: 'public' | 'private' | 'unlisted';
  platformOptimized?: VideoPlatform[];
}

export interface TranscodedVideo {
  id: string;
  videoId: string;
  format: VideoFormat;
  quality: VideoQuality;
  resolution: VideoResolution;
  codec: VideoCodec;
  path: string;
  url: string;
  fileSize: number;
  duration: number;
  bitrate: number;
  createdAt: Date;
}

// ============================================================================
// ANALYSIS INTERFACES
// ============================================================================

export interface VideoAnalysis {
  videoId: string;
  quality: {
    overall: number; // 0-100
    visual: number;
    audio: number;
    encoding: number;
  };
  scenes: Scene[];
  objectDetection?: DetectedObject[];
  faces?: DetectedFace[];
  text?: DetectedText[];
  dominantColors?: string[];
  inappropriateContent?: ContentFlag[];
  suggestions: string[];
}

export interface Scene {
  startTime: number;
  endTime: number;
  duration: number;
  type: 'intro' | 'main' | 'outro' | 'transition' | 'unknown';
  description?: string;
  keyframes: number[]; // timestamps
  avgBrightness: number;
  motionLevel: 'low' | 'medium' | 'high';
}

export interface DetectedObject {
  label: string;
  confidence: number;
  timestamp: number;
  boundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface DetectedFace {
  confidence: number;
  timestamp: number;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  emotions?: {
    emotion: string;
    confidence: number;
  }[];
}

export interface DetectedText {
  text: string;
  confidence: number;
  timestamp: number;
  position: {
    x: number;
    y: number;
  };
}

export interface ContentFlag {
  type: 'violence' | 'adult' | 'disturbing' | 'copyright';
  confidence: number;
  timestamp: number;
  severity: 'low' | 'medium' | 'high';
  description: string;
}

// ============================================================================
// RESPONSE TYPES
// ============================================================================

export interface VideoUploadResponse {
  video: Video;
  jobId: string;
  uploadUrl?: string; // For direct uploads
  message: string;
}

export interface VideoProcessingResponse {
  jobId: string;
  videoId: string;
  status: VideoProcessingStatus;
  progress: number;
  message: string;
}

export interface VideoTranscodeResponse {
  jobId: string;
  videoId: string;
  transcodeId: string;
  status: VideoProcessingStatus;
  estimatedTime?: number; // seconds
}

export interface ThumbnailGenerationResponse {
  jobId: string;
  videoId: string;
  thumbnails: Thumbnail[];
  count: number;
}

export interface VideoBatchProcessingRequest {
  videoIds: string[];
  operations: ('transcode' | 'thumbnail' | 'optimize')[];
  options?: {
    transcode?: TranscodeOptions;
    thumbnail?: ThumbnailOptions;
    optimize?: VideoOptimizationRequest;
  };
}

export interface VideoBatchProcessingResponse {
  batchId: string;
  jobs: VideoProcessingJob[];
  totalJobs: number;
  status: 'pending' | 'processing' | 'completed' | 'partial' | 'failed';
}

// ============================================================================
// SERVICE INTERFACE
// ============================================================================

export interface IVideoService {
  /**
   * Upload a video file
   */
  uploadVideo(
    file: any, // Express.Multer.File
    userId: string,
    options?: VideoUploadOptions,
  ): Promise<VideoUploadResponse>;

  /**
   * Get video by ID
   */
  getVideo(videoId: string): Promise<Video>;

  /**
   * Get user videos
   */
  getUserVideos(userId: string): Promise<Video[]>;

  /**
   * Delete video
   */
  deleteVideo(videoId: string): Promise<void>;

  /**
   * Transcode video to different formats/qualities
   */
  transcodeVideo(request: TranscodeRequest): Promise<VideoTranscodeResponse>;

  /**
   * Generate thumbnails from video
   */
  generateThumbnails(
    request: ThumbnailRequest,
  ): Promise<ThumbnailGenerationResponse>;

  /**
   * Get processing job status
   */
  getJobStatus(jobId: string): Promise<VideoProcessingJob>;

  /**
   * Optimize video for platform
   */
  optimizeForPlatform(
    request: VideoOptimizationRequest,
  ): Promise<VideoOptimizationResult>;

  /**
   * Extract video metadata
   */
  extractMetadata(videoPath: string): Promise<VideoMetadata>;

  /**
   * Get supported formats and codecs
   */
  getSupportedFormats(): Promise<{
    formats: VideoFormat[];
    videoCodecs: VideoCodec[];
    audioCodecs: AudioCodec[];
  }>;
}
