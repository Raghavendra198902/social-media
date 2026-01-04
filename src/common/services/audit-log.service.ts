import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';

export enum AuditAction {
  USER_LOGIN = 'user.login',
  USER_LOGOUT = 'user.logout',
  USER_REGISTER = 'user.register',
  
  OAUTH_CONNECT = 'oauth.connect',
  OAUTH_DISCONNECT = 'oauth.disconnect',
  OAUTH_REFRESH = 'oauth.refresh',
  
  CONTENT_CREATE = 'content.create',
  CONTENT_UPDATE = 'content.update',
  CONTENT_DELETE = 'content.delete',
  CONTENT_PUBLISH = 'content.publish',
  
  MEDIA_GENERATE = 'media.generate',
  MEDIA_UPLOAD = 'media.upload',
  MEDIA_DELETE = 'media.delete',
  
  SETTINGS_UPDATE = 'settings.update',
  API_KEY_CREATE = 'api_key.create',
  API_KEY_DELETE = 'api_key.delete',
}

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async log(params: {
    userId?: number;
    action: AuditAction;
    entityType?: string;
    entityId?: string;
    details?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    try {
      const auditLog = this.auditLogRepository.create({
        userId: params.userId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        details: params.details,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      });

      await this.auditLogRepository.save(auditLog);

      this.logger.log(
        `📝 Audit: ${params.action} | User: ${params.userId || 'system'} | Entity: ${params.entityType}:${params.entityId || 'N/A'}`,
      );
    } catch (error) {
      this.logger.error('Failed to save audit log', error.stack);
    }
  }

  async getUserActivity(userId: number, limit = 50): Promise<AuditLog[]> {
    return this.auditLogRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async getRecentActivity(limit = 100): Promise<AuditLog[]> {
    return this.auditLogRepository.find({
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async searchLogs(filters: {
    userId?: number;
    action?: AuditAction;
    entityType?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  }): Promise<AuditLog[]> {
    const query = this.auditLogRepository.createQueryBuilder('audit');

    if (filters.userId) {
      query.andWhere('audit.userId = :userId', { userId: filters.userId });
    }

    if (filters.action) {
      query.andWhere('audit.action = :action', { action: filters.action });
    }

    if (filters.entityType) {
      query.andWhere('audit.entityType = :entityType', {
        entityType: filters.entityType,
      });
    }

    if (filters.startDate) {
      query.andWhere('audit.createdAt >= :startDate', {
        startDate: filters.startDate,
      });
    }

    if (filters.endDate) {
      query.andWhere('audit.createdAt <= :endDate', {
        endDate: filters.endDate,
      });
    }

    query.orderBy('audit.createdAt', 'DESC');
    query.take(filters.limit || 100);

    return query.getMany();
  }
}
