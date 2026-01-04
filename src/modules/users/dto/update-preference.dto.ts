import { IsOptional, IsString, IsBoolean, IsNumber, IsArray, Min, Max, IsUrl } from 'class-validator';

export class UpdatePreferenceDto {
  @IsOptional()
  @IsString()
  contentTone?: string;

  @IsOptional()
  @IsString()
  contentLength?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredTopics?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  excludedTopics?: string[];

  @IsOptional()
  @IsBoolean()
  useEmojis?: boolean;

  @IsOptional()
  @IsBoolean()
  useHashtags?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(30)
  maxHashtags?: number;

  @IsOptional()
  linkedinPreferences?: Record<string, any>;

  @IsOptional()
  xPreferences?: Record<string, any>;

  @IsOptional()
  instagramPreferences?: Record<string, any>;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredPostTimes?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredPostDays?: string[];

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  creativityLevel?: number;

  @IsOptional()
  @IsBoolean()
  enableABTesting?: boolean;

  @IsOptional()
  @IsString()
  contentLanguage?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brandKeywords?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  brandVoice?: string[];

  @IsOptional()
  @IsBoolean()
  emailNotifications?: boolean;

  @IsOptional()
  @IsBoolean()
  webhookEnabled?: boolean;

  @IsOptional()
  @IsUrl()
  webhookUrl?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  webhookEvents?: string[];
}
