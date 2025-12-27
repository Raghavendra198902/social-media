import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { MediaModule } from '../media/media.module';
import { AiOrchestratorService } from './services/ai-orchestrator.service';
import { TopicSelectorService } from './services/topic-selector.service';
import { PromptBuilderService } from './services/prompt-builder.service';
import { LlmExecutorService } from './services/llm-executor.service';
import { QualityGateService } from './services/quality-gate.service';
import { HashtagIntelligenceService } from './services/hashtag-intelligence.service';
import { AiController } from './ai.controller';

@Module({
  imports: [HttpModule, MediaModule],
  providers: [
    AiOrchestratorService,
    TopicSelectorService,
    PromptBuilderService,
    LlmExecutorService,
    QualityGateService,
    HashtagIntelligenceService,
  ],
  controllers: [AiController],
  exports: [AiOrchestratorService],
})
export class AiModule {}
