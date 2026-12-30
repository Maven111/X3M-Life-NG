-- ==============================================================================
-- Baseline for Phase 2 Core Schema (idempotent)
--
-- The live database was provisioned with `prisma db push` before per-feature
-- migrations were added. This migration captures every table, enum, index and
-- foreign key that already existed in production before the assessment-set
-- migration, while remaining safe to run against that existing database.
--
-- It also reconciles the Phase 1 tables with the current Prisma schema.
-- ==============================================================================

-- Enums not created by Phase 1
DO $$ BEGIN
  CREATE TYPE "NotificationType" AS ENUM ('OFFER_LETTER', 'HR_NOTICE', 'SYSTEM');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "SalaryNegotiationContext" AS ENUM ('RECRUITMENT', 'PROMOTION', 'RE_EMPLOYMENT');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "SalaryNegotiationStatus" AS ENUM ('IN_PROGRESS', 'ACCEPTED', 'REJECTED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "BriefCategory" AS ENUM ('GENERAL', 'ROLE_SPECIFIC', 'RECOVERY', 'EVENT_SPECIAL');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "BriefStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "BriefFormat" AS ENUM ('MULTIPLE_CHOICE', 'TRIVIA', 'SCENARIO_DECISION', 'SHORT_WRITTEN', 'CREATIVE_SUBMISSION');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "EvaluationMethod" AS ENUM ('OBJECTIVE_DETERMINISTIC', 'SUBJECTIVE_AI_RUBRIC', 'HYBRID');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "AssignmentStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'SUBMITTED', 'EVALUATED', 'EXPIRED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "AssignmentOutcome" AS ENUM ('EXCELLENT', 'SUCCESS', 'PARTIAL', 'UNSUCCESSFUL', 'MISSED_DEADLINE');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "EvaluatorType" AS ENUM ('DETERMINISTIC_ENGINE', 'GEMINI_AI', 'HYBRID');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "PerformanceSourceType" AS ENUM ('BRIEF_EVALUATION', 'MISSED_DEADLINE', 'RECOVERY_ACTIVITY', 'OFFICE_EVENT', 'ACHIEVEMENT', 'HR_ADJUSTMENT');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "HRActionType" AS ENUM ('QUERY', 'INFORMAL_WARNING', 'FORMAL_WARNING', 'PERFORMANCE_REVIEW', 'PROBATION', 'SUSPENSION', 'TERMINATION', 'COMMENDATION', 'RECOVERY_COMPLETED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "HRRecordStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'APPEALED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "TransactionType" AS ENUM ('SALARY', 'BRIEF_REWARD', 'BONUS', 'EVENT_REWARD', 'MARKETPLACE_PURCHASE', 'ASSET_RESALE', 'RECURRING_EXPENSE', 'SAVINGS_DEPOSIT', 'SAVINGS_WITHDRAWAL', 'ADJUSTMENT');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "TransactionDirection" AS ENUM ('CREDIT', 'DEBIT');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "MarketplaceCategory" AS ENUM ('CLOTHING', 'GADGET', 'ACCOMMODATION', 'VEHICLE', 'FURNITURE', 'LIFESTYLE');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "InventoryStatus" AS ENUM ('OWNED', 'SOLD', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Align Phase 1 tables with current Prisma schema
ALTER TABLE "job_roles"
  ADD COLUMN IF NOT EXISTS "grade_level" VARCHAR(64) NOT NULL DEFAULT 'Ignite';

ALTER TABLE "employees"
  ADD COLUMN IF NOT EXISTS "hr_state" JSONB DEFAULT '{}';

ALTER TABLE "employees"
  ALTER COLUMN "hr_state" DROP NOT NULL;

ALTER TABLE "employees"
  ALTER COLUMN "hr_state" SET DEFAULT '{}';

ALTER TABLE "player_profiles"
  ALTER COLUMN "skin_tone" SET DEFAULT 'rich_brown';

ALTER TABLE "player_profiles"
  ALTER COLUMN "hairstyle" SET DEFAULT 'low_fade';

ALTER TABLE "player_profiles"
  ALTER COLUMN "outfit_key" SET DEFAULT 'smart_casual';

-- Phase 2 tables
CREATE TABLE IF NOT EXISTS "notifications" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "type" "NotificationType" NOT NULL DEFAULT 'SYSTEM',
    "title" VARCHAR(140) NOT NULL,
    "message" TEXT NOT NULL,
    "payload" JSONB,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "salary_negotiations" (
    "id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "target_job_role_id" UUID NOT NULL,
    "context" "SalaryNegotiationContext" NOT NULL,
    "band_min_snapshot" INTEGER NOT NULL,
    "band_max_snapshot" INTEGER NOT NULL,
    "initial_offer" INTEGER NOT NULL,
    "player_requested_salary" INTEGER,
    "final_agreed_salary" INTEGER,
    "status" "SalaryNegotiationStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "transcript" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ,

    CONSTRAINT "salary_negotiations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "briefs" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "category" "BriefCategory" NOT NULL,
    "career_track_id" UUID,
    "min_level" INTEGER NOT NULL DEFAULT 1,
    "max_level" INTEGER,
    "status" "BriefStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "briefs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "brief_versions" (
    "id" UUID NOT NULL,
    "brief_id" UUID NOT NULL,
    "version_number" INTEGER NOT NULL,
    "is_current" BOOLEAN NOT NULL DEFAULT false,
    "title" VARCHAR(160) NOT NULL,
    "introduction" TEXT NOT NULL,
    "instructions" TEXT NOT NULL,
    "format" "BriefFormat" NOT NULL,
    "evaluation_method" "EvaluationMethod" NOT NULL,
    "difficulty" INTEGER NOT NULL DEFAULT 1,
    "base_reward" INTEGER NOT NULL,
    "xp_reward" INTEGER NOT NULL DEFAULT 20,
    "deadline_game_hours" INTEGER NOT NULL,
    "rubric_snapshot" JSONB,
    "reference_snapshot" TEXT,
    "published_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "brief_versions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "brief_questions" (
    "id" UUID NOT NULL,
    "brief_version_id" UUID NOT NULL,
    "order_index" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correct_option_key" VARCHAR(160) NOT NULL,
    "explanation" TEXT NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 10,

    CONSTRAINT "brief_questions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "brief_assignments" (
    "id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "brief_version_id" UUID NOT NULL,
    "assessment_set_item_id" UUID,
    "status" "AssignmentStatus" NOT NULL DEFAULT 'PENDING',
    "assigned_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "due_at" TIMESTAMPTZ NOT NULL,
    "due_game_timestamp" TIMESTAMPTZ NOT NULL,
    "grace_period_ends_at" TIMESTAMPTZ,
    "outcome" "AssignmentOutcome",
    "latest_score" INTEGER,
    "attempts_used" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,

    CONSTRAINT "brief_assignments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "brief_submissions" (
    "id" UUID NOT NULL,
    "assignment_id" UUID NOT NULL,
    "attempt_number" INTEGER NOT NULL DEFAULT 1,
    "objective_answers" JSONB,
    "written_response" TEXT,
    "is_late" BOOLEAN NOT NULL DEFAULT false,
    "submitted_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "brief_submissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "evaluations" (
    "id" UUID NOT NULL,
    "submission_id" UUID NOT NULL,
    "evaluator_type" "EvaluatorType" NOT NULL,
    "model_name" VARCHAR(64),
    "score" INTEGER NOT NULL,
    "summary" TEXT NOT NULL,
    "feedback" TEXT NOT NULL,
    "strengths" TEXT,
    "improvements" TEXT,
    "supporting_references" JSONB,
    "rubric_version_snapshot" JSONB,
    "raw_ai_response" JSONB,
    "evaluated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evaluations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "performance_records" (
    "id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "source_type" "PerformanceSourceType" NOT NULL,
    "source_reference_id" UUID,
    "score_delta" DOUBLE PRECISION NOT NULL,
    "score_after" DOUBLE PRECISION NOT NULL,
    "reason" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "performance_records_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "hr_records" (
    "id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "action_type" "HRActionType" NOT NULL,
    "severity" INTEGER NOT NULL DEFAULT 1,
    "reason" TEXT NOT NULL,
    "trigger_reference_id" UUID,
    "status" "HRRecordStatus" NOT NULL DEFAULT 'OPEN',
    "issued_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ,

    CONSTRAINT "hr_records_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "wallets" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 50000,
    "currency" VARCHAR(8) NOT NULL DEFAULT 'NGN',
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "transactions" (
    "id" UUID NOT NULL,
    "wallet_id" UUID NOT NULL,
    "idempotency_key" VARCHAR(128) NOT NULL,
    "type" "TransactionType" NOT NULL,
    "direction" "TransactionDirection" NOT NULL,
    "amount" INTEGER NOT NULL,
    "balance_after" INTEGER NOT NULL,
    "description" VARCHAR(255) NOT NULL,
    "reference_type" VARCHAR(48),
    "reference_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "marketplace_items" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "category" "MarketplaceCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "resale_value" INTEGER,
    "resale_rate_bps" INTEGER NOT NULL DEFAULT 7000,
    "is_resellable" BOOLEAN NOT NULL DEFAULT true,
    "prestige_value" INTEGER NOT NULL DEFAULT 10,
    "unlock_requirements" JSONB,
    "image_url" TEXT,
    "model_asset_key" VARCHAR(120),
    "is_unique_ownership" BOOLEAN NOT NULL DEFAULT true,
    "is_available" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "marketplace_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "inventory_items" (
    "id" UUID NOT NULL,
    "wallet_id" UUID NOT NULL,
    "item_id" UUID NOT NULL,
    "purchase_price_snapshot" INTEGER NOT NULL,
    "resale_value_snapshot" INTEGER NOT NULL,
    "status" "InventoryStatus" NOT NULL DEFAULT 'OWNED',
    "is_equipped" BOOLEAN NOT NULL DEFAULT false,
    "acquired_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sold_at" TIMESTAMPTZ,

    CONSTRAINT "inventory_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "game_clock_states" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "baseline_real_time" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "baseline_game_time" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acceleration_multiplier" DOUBLE PRECISION NOT NULL DEFAULT 1.5,
    "is_paused" BOOLEAN NOT NULL DEFAULT false,
    "paused_at" TIMESTAMPTZ,
    "last_catchup_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "game_clock_states_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "game_settings" (
    "key" VARCHAR(64) NOT NULL,
    "value" JSONB NOT NULL,
    "description" TEXT,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "game_settings_pkey" PRIMARY KEY ("key")
);

-- Indexes
CREATE INDEX IF NOT EXISTS "notifications_player_id_is_read_created_at_idx"
  ON "notifications"("player_id", "is_read", "created_at" DESC);

CREATE INDEX IF NOT EXISTS "salary_negotiations_employee_id_status_idx"
  ON "salary_negotiations"("employee_id", "status");

CREATE UNIQUE INDEX IF NOT EXISTS "briefs_slug_key"
  ON "briefs"("slug");

CREATE INDEX IF NOT EXISTS "briefs_category_career_track_id_status_idx"
  ON "briefs"("category", "career_track_id", "status");

CREATE INDEX IF NOT EXISTS "brief_versions_brief_id_is_current_idx"
  ON "brief_versions"("brief_id", "is_current");

CREATE UNIQUE INDEX IF NOT EXISTS "brief_versions_brief_id_version_number_key"
  ON "brief_versions"("brief_id", "version_number");

CREATE UNIQUE INDEX IF NOT EXISTS "brief_questions_brief_version_id_order_index_key"
  ON "brief_questions"("brief_version_id", "order_index");

CREATE INDEX IF NOT EXISTS "brief_assignments_employee_id_status_idx"
  ON "brief_assignments"("employee_id", "status");

CREATE INDEX IF NOT EXISTS "brief_assignments_employee_id_assessment_set_item_id_idx"
  ON "brief_assignments"("employee_id", "assessment_set_item_id");

CREATE INDEX IF NOT EXISTS "brief_assignments_due_at_idx"
  ON "brief_assignments"("due_at");

CREATE INDEX IF NOT EXISTS "brief_submissions_assignment_id_submitted_at_idx"
  ON "brief_submissions"("assignment_id", "submitted_at" DESC);

CREATE UNIQUE INDEX IF NOT EXISTS "brief_submissions_assignment_id_attempt_number_key"
  ON "brief_submissions"("assignment_id", "attempt_number");

CREATE UNIQUE INDEX IF NOT EXISTS "evaluations_submission_id_key"
  ON "evaluations"("submission_id");

CREATE INDEX IF NOT EXISTS "performance_records_employee_id_created_at_idx"
  ON "performance_records"("employee_id", "created_at" DESC);

CREATE INDEX IF NOT EXISTS "hr_records_employee_id_status_issued_at_idx"
  ON "hr_records"("employee_id", "status", "issued_at" DESC);

CREATE UNIQUE INDEX IF NOT EXISTS "wallets_player_id_key"
  ON "wallets"("player_id");

CREATE UNIQUE INDEX IF NOT EXISTS "transactions_idempotency_key_key"
  ON "transactions"("idempotency_key");

CREATE INDEX IF NOT EXISTS "transactions_wallet_id_created_at_idx"
  ON "transactions"("wallet_id", "created_at" DESC);

CREATE UNIQUE INDEX IF NOT EXISTS "marketplace_items_slug_key"
  ON "marketplace_items"("slug");

CREATE INDEX IF NOT EXISTS "marketplace_items_category_is_available_idx"
  ON "marketplace_items"("category", "is_available");

CREATE INDEX IF NOT EXISTS "inventory_items_wallet_id_status_idx"
  ON "inventory_items"("wallet_id", "status");

CREATE UNIQUE INDEX IF NOT EXISTS "game_clock_states_player_id_key"
  ON "game_clock_states"("player_id");

-- Foreign keys (brief_assignments -> assessment_set_items is added by the
-- assessment-set migration once that table exists)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'notifications_player_id_fkey' AND conrelid = '"notifications"'::regclass) THEN
    ALTER TABLE "notifications" ADD CONSTRAINT "notifications_player_id_fkey"
      FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'salary_negotiations_employee_id_fkey' AND conrelid = '"salary_negotiations"'::regclass) THEN
    ALTER TABLE "salary_negotiations" ADD CONSTRAINT "salary_negotiations_employee_id_fkey"
      FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'salary_negotiations_target_job_role_id_fkey' AND conrelid = '"salary_negotiations"'::regclass) THEN
    ALTER TABLE "salary_negotiations" ADD CONSTRAINT "salary_negotiations_target_job_role_id_fkey"
      FOREIGN KEY ("target_job_role_id") REFERENCES "job_roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'briefs_career_track_id_fkey' AND conrelid = '"briefs"'::regclass) THEN
    ALTER TABLE "briefs" ADD CONSTRAINT "briefs_career_track_id_fkey"
      FOREIGN KEY ("career_track_id") REFERENCES "career_tracks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brief_versions_brief_id_fkey' AND conrelid = '"brief_versions"'::regclass) THEN
    ALTER TABLE "brief_versions" ADD CONSTRAINT "brief_versions_brief_id_fkey"
      FOREIGN KEY ("brief_id") REFERENCES "briefs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brief_questions_brief_version_id_fkey' AND conrelid = '"brief_questions"'::regclass) THEN
    ALTER TABLE "brief_questions" ADD CONSTRAINT "brief_questions_brief_version_id_fkey"
      FOREIGN KEY ("brief_version_id") REFERENCES "brief_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brief_assignments_employee_id_fkey' AND conrelid = '"brief_assignments"'::regclass) THEN
    ALTER TABLE "brief_assignments" ADD CONSTRAINT "brief_assignments_employee_id_fkey"
      FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brief_assignments_brief_version_id_fkey' AND conrelid = '"brief_assignments"'::regclass) THEN
    ALTER TABLE "brief_assignments" ADD CONSTRAINT "brief_assignments_brief_version_id_fkey"
      FOREIGN KEY ("brief_version_id") REFERENCES "brief_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brief_submissions_assignment_id_fkey' AND conrelid = '"brief_submissions"'::regclass) THEN
    ALTER TABLE "brief_submissions" ADD CONSTRAINT "brief_submissions_assignment_id_fkey"
      FOREIGN KEY ("assignment_id") REFERENCES "brief_assignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'evaluations_submission_id_fkey' AND conrelid = '"evaluations"'::regclass) THEN
    ALTER TABLE "evaluations" ADD CONSTRAINT "evaluations_submission_id_fkey"
      FOREIGN KEY ("submission_id") REFERENCES "brief_submissions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'performance_records_employee_id_fkey' AND conrelid = '"performance_records"'::regclass) THEN
    ALTER TABLE "performance_records" ADD CONSTRAINT "performance_records_employee_id_fkey"
      FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'hr_records_employee_id_fkey' AND conrelid = '"hr_records"'::regclass) THEN
    ALTER TABLE "hr_records" ADD CONSTRAINT "hr_records_employee_id_fkey"
      FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'wallets_player_id_fkey' AND conrelid = '"wallets"'::regclass) THEN
    ALTER TABLE "wallets" ADD CONSTRAINT "wallets_player_id_fkey"
      FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'transactions_wallet_id_fkey' AND conrelid = '"transactions"'::regclass) THEN
    ALTER TABLE "transactions" ADD CONSTRAINT "transactions_wallet_id_fkey"
      FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_items_wallet_id_fkey' AND conrelid = '"inventory_items"'::regclass) THEN
    ALTER TABLE "inventory_items" ADD CONSTRAINT "inventory_items_wallet_id_fkey"
      FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_items_item_id_fkey' AND conrelid = '"inventory_items"'::regclass) THEN
    ALTER TABLE "inventory_items" ADD CONSTRAINT "inventory_items_item_id_fkey"
      FOREIGN KEY ("item_id") REFERENCES "marketplace_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'game_clock_states_player_id_fkey' AND conrelid = '"game_clock_states"'::regclass) THEN
    ALTER TABLE "game_clock_states" ADD CONSTRAINT "game_clock_states_player_id_fkey"
      FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

-- Server-only RLS (matches Phase 1 and RAG migrations)
ALTER TABLE "notifications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "salary_negotiations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "briefs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "brief_versions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "brief_questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "brief_assignments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "brief_submissions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "evaluations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "performance_records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "hr_records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "wallets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "transactions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "marketplace_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "inventory_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "game_clock_states" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "game_settings" ENABLE ROW LEVEL SECURITY;
