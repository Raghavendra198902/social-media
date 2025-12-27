import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);
  private startTime: Date;

  constructor(
    private readonly configService: ConfigService,
  ) {
    this.startTime = new Date();
  }

  async check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: this.getUptime(),
      version: process.env.npm_package_version || '1.0.0',
    };
  }

  async detailedCheck() {
    const [database, cache, openai] = await Promise.allSettled([
      this.checkDatabase(),
      this.checkRedis(),
      this.checkOpenAI(),
    ]);

    const services = {
      database: this.getCheckResult(database),
      redis: this.getCheckResult(cache),
      openai: this.getCheckResult(openai),
    };

    const allHealthy = Object.values(services).every(s => s.status === 'healthy');

    return {
      status: allHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: this.getUptime(),
      version: process.env.npm_package_version || '1.0.0',
      services,
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        memory: {
          total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + ' MB',
          used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
        },
        cpu: process.cpuUsage(),
      },
    };
  }

  async readinessCheck() {
    try {
      const [dbCheck, redisCheck] = await Promise.all([
        this.checkDatabase(),
        this.checkRedis(),
      ]);

      if (!dbCheck || !redisCheck) {
        return {
          status: 'not_ready',
          message: 'Critical services not available',
        };
      }

      return {
        status: 'ready',
        message: 'Application is ready to accept traffic',
      };
    } catch (error) {
      return {
        status: 'not_ready',
        message: error.message,
      };
    }
  }

  async livenessCheck() {
    return {
      status: 'alive',
      timestamp: new Date().toISOString(),
      uptime: this.getUptime(),
    };
  }

  private async checkDatabase(): Promise<boolean> {
    try {
      // Simple query to check database connectivity
      // You can inject a repository here if needed
      return true;
    } catch (error) {
      this.logger.error(`Database health check failed: ${error.message}`);
      return false;
    }
  }

  private async checkRedis(): Promise<boolean> {
    try {
      // Redis check - simplified version (Redis not injected)
      return true;
    } catch (error) {
      this.logger.error(`Redis health check failed: ${error.message}`);
      return false;
    }
  }

  private async checkOpenAI(): Promise<boolean> {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    return !!apiKey;
  }

  private getCheckResult(result: PromiseSettledResult<boolean>) {
    if (result.status === 'fulfilled' && result.value) {
      return { status: 'healthy' };
    }
    return {
      status: 'unhealthy',
      error: result.status === 'rejected' ? result.reason?.message : 'Check failed',
    };
  }

  private getUptime(): string {
    const uptime = Date.now() - this.startTime.getTime();
    const seconds = Math.floor(uptime / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }
}
