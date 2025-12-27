import { Controller, Post, Get, Body, Query } from '@nestjs/common';
import { AiOrchestratorService } from './services/ai-orchestrator.service';

@Controller('ai')
export class AiController {
  constructor(private readonly aiOrchestrator: AiOrchestratorService) {}

  @Post('generate')
  async generateContent(
    @Body() body: { platform: string; userId: string },
  ) {
    return this.aiOrchestrator.generateDailyContent(body.platform, body.userId);
  }

  @Post('generate-all')
  async generateForAllPlatforms(@Body() body: { userId: string }) {
    return this.aiOrchestrator.generateContentForAllPlatforms(body.userId);
  }
}
