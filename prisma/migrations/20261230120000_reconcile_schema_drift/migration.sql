-- ==============================================================================
-- Reconcile schema drift after baselining the db-push provisioned database.
-- All statements are idempotent and safe on both existing and fresh databases.
-- ==============================================================================

-- Assessment attempts / pass-mark defaults introduced as schema defaults
ALTER TABLE "assessment_set_items"
  ALTER COLUMN "max_attempts" SET DEFAULT 3,
  ALTER COLUMN "min_passing_score" SET DEFAULT 75;

ALTER TABLE "brief_assignments"
  ALTER COLUMN "max_attempts" SET DEFAULT 3;

-- Align existing game clock default with schema.prisma
ALTER TABLE "game_clock_states"
  ALTER COLUMN "acceleration_multiplier" SET DEFAULT 1.5;

-- Align existing employee nullable/default state with schema.prisma
ALTER TABLE "employees"
  ALTER COLUMN "hr_state" DROP NOT NULL;

ALTER TABLE "employees"
  ALTER COLUMN "hr_state" SET DEFAULT '{}';

-- Remove database-side UUID/updated_at defaults from RAG tables that Prisma
-- manages client-side via @default(uuid()) and @updatedAt.
ALTER TABLE "knowledge_sources"
  ALTER COLUMN "id" DROP DEFAULT,
  ALTER COLUMN "updated_at" DROP DEFAULT;

ALTER TABLE "knowledge_chunks"
  ALTER COLUMN "id" DROP DEFAULT;

ALTER TABLE "brief_reference_links"
  ALTER COLUMN "id" DROP DEFAULT;

-- The custom HNSW index was created by the earlier db-push schema but is not
-- representable in the Prisma schema. Drop it so migrations and schema drift
-- remain fully clean; RAG retrieval still runs via exact vector search.
DROP INDEX IF EXISTS "knowledge_chunks_embedding_hnsw_idx";
