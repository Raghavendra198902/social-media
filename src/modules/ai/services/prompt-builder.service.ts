import { Injectable, Logger } from '@nestjs/common';

interface PlatformConfig {
  maxLength: number;
  tone: string;
  format: string;
  audience: string;
}

@Injectable()
export class PromptBuilderService {
  private readonly logger = new Logger(PromptBuilderService.name);

  private readonly platformConfigs: Record<string, PlatformConfig> = {
    linkedin: {
      maxLength: 3000,
      tone: 'professional and insightful',
      format: 'structured with clear sections',
      audience: 'senior developers and tech leaders',
    },
    x: {
      maxLength: 280,
      tone: 'concise and impactful',
      format: 'single powerful statement or thread',
      audience: 'tech community and developers',
    },
    instagram: {
      maxLength: 2200,
      tone: 'engaging and visual-friendly',
      format: 'story-driven with visual appeal',
      audience: 'developers and tech enthusiasts',
    },
    facebook: {
      maxLength: 5000,
      tone: 'conversational and community-focused',
      format: 'engaging paragraphs that encourage discussion',
      audience: 'tech professionals and enthusiasts',
    },
  };

  async buildPrompt(topic: string, platform: string): Promise<string> {
    const config = this.platformConfigs[platform] || this.platformConfigs.linkedin;

    const systemPrompt = `You are an expert technical content creator specializing in software engineering and cloud technologies.`;

    const userPrompt = `
Create a high-quality technical post about: "${topic}"

Platform: ${platform}
Audience: ${config.audience}
Tone: ${config.tone}
Format: ${config.format}
Max Length: ${config.maxLength} characters

Requirements:
- Provide actionable insights or practical tips
- Use concrete examples where possible
- Avoid buzzwords and fluff
- Make it engaging and valuable
- Include a clear takeaway or call-to-action

DO NOT include hashtags in the content - they will be added separately.

Generate the post content:
`;

    const fullPrompt = `${systemPrompt}\n\n${userPrompt}`;
    this.logger.log(`Built prompt for ${platform} on topic: ${topic}`);
    
    return fullPrompt;
  }

  getPlatformConfig(platform: string): PlatformConfig {
    return this.platformConfigs[platform] || this.platformConfigs.linkedin;
  }
}
