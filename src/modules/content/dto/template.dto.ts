import { IsString, IsOptional, IsBoolean, IsArray } from 'class-validator';

export class CreateTemplateDto {
  @IsString()
  name: string;

  @IsString()
  description: string;

  @IsString()
  category: string;

  @IsString()
  template: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  platforms?: string[];

  @IsOptional()
  variables?: Record<string, any>;

  @IsOptional()
  @IsString()
  exampleOutput?: string;

  @IsOptional()
  metadata?: Record<string, any>;
}

export class UpdateTemplateDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  template?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  platforms?: string[];

  @IsOptional()
  variables?: Record<string, any>;

  @IsOptional()
  @IsString()
  exampleOutput?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  metadata?: Record<string, any>;
}

export class RenderTemplateDto {
  @IsString()
  templateId: string;

  @IsOptional()
  variables?: Record<string, any>;
}
