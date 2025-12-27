import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DatabaseService, TableInfo, QueryResult } from './database.service';

export interface ExecuteQueryDto {
  table: string;
  operation: 'select' | 'update' | 'delete';
  where?: string;
  updates?: Record<string, any>;
}

@Controller('database')
@UseGuards(JwtAuthGuard)
export class DatabaseController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Get('tables')
  async getTables(): Promise<TableInfo[]> {
    return this.databaseService.getTables();
  }

  @Post('execute')
  async executeQuery(@Body() dto: ExecuteQueryDto): Promise<QueryResult> {
    return this.databaseService.executeQuery(dto);
  }
}
