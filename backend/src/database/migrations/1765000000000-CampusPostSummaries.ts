import { MigrationInterface, QueryRunner } from 'typeorm';

/** Additive: shared AI summary of a post's comments. */
export class CampusPostSummaries1765000000000 implements MigrationInterface {
  name = 'CampusPostSummaries1765000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "campus_post_summaries" (
      "post_id" uuid NOT NULL,
      "summary" text,
      "comment_count" integer NOT NULL DEFAULT 0,
      "last_comment_at" TIMESTAMP WITH TIME ZONE,
      "model" character varying(64),
      "summarized_at" TIMESTAMP WITH TIME ZONE,
      "generating_until" TIMESTAMP WITH TIME ZONE,
      CONSTRAINT "PK_campus_post_summaries" PRIMARY KEY ("post_id"),
      CONSTRAINT "FK_campus_post_summaries_post" FOREIGN KEY ("post_id")
        REFERENCES "campus_posts"("id") ON DELETE CASCADE)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "campus_post_summaries"`);
  }
}
