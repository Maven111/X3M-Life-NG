-- Enable pgvector extension (Supabase PostgreSQL)
CREATE EXTENSION IF NOT EXISTS vector;

-- Enums for Knowledge Base
DO $$ BEGIN
  CREATE TYPE "KnowledgeSourceType" AS ENUM (
    'CURATED_ADVERTISING',
    'EDUCATIONAL_MATERIAL',
    'APPROVED_AGENCY_GUIDE',
    'TRUSTED_EXTERNAL'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "KnowledgeSourceStatus" AS ENUM (
    'DRAFT',
    'APPROVED',
    'RETIRED'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Knowledge Sources
CREATE TABLE IF NOT EXISTS "knowledge_sources" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "title" VARCHAR(180) NOT NULL,
  "source_type" "KnowledgeSourceType" NOT NULL,
  "career_track_id" UUID,
  "version" INTEGER NOT NULL DEFAULT 1,
  "status" "KnowledgeSourceStatus" NOT NULL DEFAULT 'APPROVED',
  "content_hash" VARCHAR(64) NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "knowledge_sources_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "knowledge_sources_content_hash_key" UNIQUE ("content_hash"),
  CONSTRAINT "knowledge_sources_career_track_id_fkey"
    FOREIGN KEY ("career_track_id") REFERENCES "career_tracks"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "knowledge_sources_status_career_track_id_idx"
  ON "knowledge_sources" ("status", "career_track_id");

-- Knowledge Chunks (768-dim Gemini embedding vector)
CREATE TABLE IF NOT EXISTS "knowledge_chunks" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "source_id" UUID NOT NULL,
  "chunk_index" INTEGER NOT NULL,
  "content" TEXT NOT NULL,
  "metadata" JSONB,
  "embedding" vector(768),
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "knowledge_chunks_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "knowledge_chunks_source_id_chunk_index_key" UNIQUE ("source_id", "chunk_index"),
  CONSTRAINT "knowledge_chunks_source_id_fkey"
    FOREIGN KEY ("source_id") REFERENCES "knowledge_sources"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "knowledge_chunks_source_id_idx"
  ON "knowledge_chunks" ("source_id");

CREATE INDEX IF NOT EXISTS "knowledge_chunks_embedding_hnsw_idx"
  ON "knowledge_chunks" USING hnsw ("embedding" vector_cosine_ops);

-- Brief Reference Links (M:N between brief_versions and knowledge_sources)
CREATE TABLE IF NOT EXISTS "brief_reference_links" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "brief_version_id" UUID NOT NULL,
  "knowledge_source_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "brief_reference_links_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "brief_reference_links_brief_version_id_knowledge_source_id_key"
    UNIQUE ("brief_version_id", "knowledge_source_id"),
  CONSTRAINT "brief_reference_links_brief_version_id_fkey"
    FOREIGN KEY ("brief_version_id") REFERENCES "brief_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "brief_reference_links_knowledge_source_id_fkey"
    FOREIGN KEY ("knowledge_source_id") REFERENCES "knowledge_sources"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "brief_reference_links_knowledge_source_id_idx"
  ON "brief_reference_links" ("knowledge_source_id");

-- Server-only Row Level Security (no anon/authenticated client policies)
ALTER TABLE "knowledge_sources" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "knowledge_chunks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "brief_reference_links" ENABLE ROW LEVEL SECURITY;
