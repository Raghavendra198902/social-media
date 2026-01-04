import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
// import { BullBoardModule } from '@bull-board/nestjs';
// import { ExpressAdapter } from '@bull-board/express';
// import { BullAdapter } from '@bull-board/api/bullAdapter';
import { QueueDashboardController } from './queue-dashboard.controller';

@Module({
  imports: [
    BullModule.registerQueue(
      { name: 'content-generation' },
      { name: 'media-generation' },
      { name: 'publishing' },
      { name: 'analytics' },
    ),
    // TODO: Reinstall @bull-board/nestjs for queue UI
    // BullBoardModule.forRoot({...}),
  ],
  controllers: [QueueDashboardController],
})
export class QueueModule {}
