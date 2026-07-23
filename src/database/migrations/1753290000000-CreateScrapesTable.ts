import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Initial schema for scrapes.
 * Run with: npm run migration:run
 */
export class CreateScrapesTable1753290000000 implements MigrationInterface {
  name = 'CreateScrapesTable1753290000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp"
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "scrapes" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "url" character varying(2048) NOT NULL,
        "title" character varying(1024),
        "description" text,
        "content" text,
        "links" jsonb NOT NULL DEFAULT '[]',
        "statusCode" integer,
        "status" character varying(32) NOT NULL DEFAULT 'pending',
        "errorMessage" text,
        "durationMs" integer,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_scrapes_id" PRIMARY KEY ("id")
      )
    `);

    // If table already existed (from synchronize: true), add the new column safely
    await queryRunner.query(`
      ALTER TABLE "scrapes"
      ADD COLUMN IF NOT EXISTS "durationMs" integer
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "scrapes"`);
  }
}
