-- CreateEnum: AIFeatureType
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AIFeatureType') THEN
    CREATE TYPE "AIFeatureType" AS ENUM ('BRIEF_EVALUATION', 'SALARY_NEGOTIATION', 'NPC_CONVERSATION', 'LEARNING_SUPPORT');
  END IF;
END $$;

-- CreateTable: ai_interaction_logs (Domain 10: AI Interaction Audit Logs)
CREATE TABLE IF NOT EXISTS "ai_interaction_logs" (
    "id" UUID NOT NULL,
    "player_id" UUID,
    "feature" "AIFeatureType" NOT NULL,
    "model_name" VARCHAR(64) NOT NULL,
    "prompt_version" VARCHAR(32) NOT NULL,
    "input_tokens" INTEGER,
    "output_tokens" INTEGER,
    "latency_ms" INTEGER,
    "validation_passed" BOOLEAN NOT NULL,
    "fallback_used" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_interaction_logs_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE INDEX IF NOT EXISTS "ai_interaction_logs_player_id_feature_created_at_idx"
    ON "ai_interaction_logs"("player_id", "feature", "created_at" DESC);

-- Foreign Keys (SET NULL preserves telemetry if a player is ever purged)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ai_interaction_logs_player_id_fkey') THEN
    ALTER TABLE "ai_interaction_logs"
      ADD CONSTRAINT "ai_interaction_logs_player_id_fkey"
      FOREIGN KEY ("player_id") REFERENCES "players"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- RLS: internal/protected table, deny all direct client access (server uses Prisma)
ALTER TABLE "ai_interaction_logs" ENABLE ROW LEVEL SECURITY;
