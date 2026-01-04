import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPerformanceIndexes1704268800000 implements MigrationInterface {
  name = 'AddPerformanceIndexes1704268800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Users table indexes
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_users_email_active" 
      ON "users" ("email") 
      WHERE "isActive" = true
    `);

    // Content table indexes
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_content_user_created" 
      ON "content" ("userId", "createdAt" DESC)
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_content_user_platform" 
      ON "content" ("userId", "platform", "status")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_content_scheduled" 
      ON "content" ("scheduledFor") 
      WHERE "status" = 'scheduled'
    `);

    // Published posts indexes
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_published_user_platform" 
      ON "published_posts" ("userId", "platform", "publishedAt" DESC)
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_published_status_created" 
      ON "published_posts" ("status", "createdAt" DESC)
    `);

    // Accounts table indexes
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_accounts_user_platform" 
      ON "accounts" ("userId", "platform")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_accounts_active" 
      ON "accounts" ("isActive") 
      WHERE "isActive" = true
    `);

    // Analytics indexes
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_analytics_post_metric" 
      ON "analytics" ("publishedPostId", "metricType", "recordedAt" DESC)
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_analytics_user_date" 
      ON "analytics" ("userId", "recordedAt" DESC)
    `);

    // Topic history indexes (if exists)
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_topic_history_user_date" 
      ON "topic_history" ("userId", "usedAt" DESC)
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_topic_history_topic_performance" 
      ON "topic_history" ("topic", "performanceScore" DESC)
    `);

    // Hashtag performance indexes
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_hashtag_performance_tag_platform" 
      ON "hashtag_performance" ("hashtag", "platform")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_hashtag_performance_score" 
      ON "hashtag_performance" ("performanceScore" DESC, "lastUsed" DESC)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes in reverse order
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_hashtag_performance_score"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_hashtag_performance_tag_platform"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_topic_history_topic_performance"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_topic_history_user_date"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_analytics_user_date"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_analytics_post_metric"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_accounts_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_accounts_user_platform"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_published_status_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_published_user_platform"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_content_scheduled"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_content_user_platform"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_content_user_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_users_email_active"`);
  }
}
