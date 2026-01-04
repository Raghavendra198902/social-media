import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ABTestingService } from './ab-testing.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('ab-testing')
@UseGuards(JwtAuthGuard)
export class ABTestingController {
  constructor(private readonly abTestingService: ABTestingService) {}

  @Post()
  async createTest(@Request() req, @Body() createDto: any) {
    return this.abTestingService.createTest(req.user.userId, createDto);
  }

  @Get()
  async getTests(@Request() req) {
    return this.abTestingService.getTests(req.user.userId);
  }

  @Get('active')
  async getActiveTests(@Request() req) {
    return this.abTestingService.getActiveTests(req.user.userId);
  }

  @Get(':id')
  async getTest(@Param('id') id: string, @Request() req) {
    return this.abTestingService.getTest(id, req.user.userId);
  }

  @Get(':id/results')
  async getTestResults(@Param('id') id: string, @Request() req) {
    return this.abTestingService.getTestResults(id, req.user.userId);
  }

  @Put(':id/pause')
  async pauseTest(@Param('id') id: string, @Request() req) {
    return this.abTestingService.pauseTest(id, req.user.userId);
  }

  @Put(':id/resume')
  async resumeTest(@Param('id') id: string, @Request() req) {
    return this.abTestingService.resumeTest(id, req.user.userId);
  }

  @Delete(':id')
  async deleteTest(@Param('id') id: string, @Request() req) {
    await this.abTestingService.deleteTest(id, req.user.userId);
    return { message: 'A/B test deleted successfully' };
  }
}
