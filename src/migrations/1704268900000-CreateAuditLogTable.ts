import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuditLogTable1704268900000 implements MigrationInterface {
  name = 'CreateAuditLogTable1704268900000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" SERIAL PRIMARY KEY,
        "userId" INTEGER,
        "action" VARCHAR NOT NULL,
        "entityType" VARCHAR,
        "entityId" VARCHAR,
        "details" JSONB,
        "ipAddress" VARCHAR,
        "userAgent" VARCHAR(500),
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "FK_audit_logs_user" FOREIGN KEY ("userId") 
          REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);

    // Create indexes
    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_user_created" 
      ON "audit_logs" ("userId", "createdAt" DESC)
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_action_created" 
      ON "audit_logs" ("action", "createdAt" DESC)
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_entity" 
      ON "audit_logs" ("entityType", "entityId")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_created" 
      ON "audit_logs" ("createdAt" DESC)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_audit_logs_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_audit_logs_entity"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_audit_logs_action_created"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_audit_logs_user_created"`);
    await queryRunner.query(`DROP TABLE "audit_logs"`);
  }
}
