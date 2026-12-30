-- Add RAG_RETRIEVAL to AIFeatureType enum
ALTER TYPE "AIFeatureType" ADD VALUE IF NOT EXISTS 'RAG_RETRIEVAL';

-- Add rag_metadata JSONB column to ai_interaction_logs
ALTER TABLE "ai_interaction_logs"
  ADD COLUMN IF NOT EXISTS "rag_metadata" JSONB;
