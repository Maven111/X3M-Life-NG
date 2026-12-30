-- CreateTable: assessment_sets (Layer 2: Career-Level Assessment Structure)
CREATE TABLE IF NOT EXISTS "assessment_sets" (
    "id" UUID NOT NULL,
    "job_role_id" UUID NOT NULL,
    "version_number" INTEGER NOT NULL DEFAULT 1,
    "is_current" BOOLEAN NOT NULL DEFAULT false,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "passing_aggregate_score" INTEGER NOT NULL DEFAULT 90,
    "min_attendance_percent" INTEGER NOT NULL DEFAULT 75,
    "status" "BriefStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "assessment_sets_pkey" PRIMARY KEY ("id")
);

-- CreateTable: assessment_set_items (Layer 2: Assessment <-> Brief Join + Scoring Rules)
CREATE TABLE IF NOT EXISTS "assessment_set_items" (
    "id" UUID NOT NULL,
    "assessment_set_id" UUID NOT NULL,
    "brief_id" UUID NOT NULL,
    "order_index" INTEGER NOT NULL,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "weight" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "min_passing_score" INTEGER DEFAULT 75,
    "deadline_game_hours_override" INTEGER,

    CONSTRAINT "assessment_set_items_pkey" PRIMARY KEY ("id")
);

-- AlterTable: brief_assignments (Link to AssessmentSetItem + Latest Score & Attempt Tracking)
ALTER TABLE "brief_assignments"
    ADD COLUMN IF NOT EXISTS "assessment_set_item_id" UUID,
    ADD COLUMN IF NOT EXISTS "latest_score" INTEGER,
    ADD COLUMN IF NOT EXISTS "attempts_used" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS "max_attempts" INTEGER NOT NULL DEFAULT 3;

-- AlterTable: brief_questions (Widen correct_option_key to store pipe-separated Fill-in-the-Gap answer variations)
ALTER TABLE "brief_questions"
    ALTER COLUMN "correct_option_key" TYPE VARCHAR(160);

-- AlterTable: brief_submissions (Allow Multiple Attempts per Assignment with Unique (assignment_id, attempt_number))
ALTER TABLE "brief_submissions"
    ADD COLUMN IF NOT EXISTS "attempt_number" INTEGER NOT NULL DEFAULT 1;

DROP INDEX IF EXISTS "brief_submissions_assignment_id_key";

-- Indexes & Unique Constraints
CREATE UNIQUE INDEX IF NOT EXISTS "assessment_sets_job_role_id_version_number_key"
    ON "assessment_sets"("job_role_id", "version_number");

CREATE INDEX IF NOT EXISTS "assessment_sets_job_role_id_is_current_idx"
    ON "assessment_sets"("job_role_id", "is_current");

CREATE UNIQUE INDEX IF NOT EXISTS "assessment_set_items_assessment_set_id_brief_id_key"
    ON "assessment_set_items"("assessment_set_id", "brief_id");

CREATE UNIQUE INDEX IF NOT EXISTS "assessment_set_items_assessment_set_id_order_index_key"
    ON "assessment_set_items"("assessment_set_id", "order_index");

CREATE INDEX IF NOT EXISTS "assessment_set_items_brief_id_idx"
    ON "assessment_set_items"("brief_id");

CREATE INDEX IF NOT EXISTS "brief_assignments_employee_id_assessment_set_item_id_idx"
    ON "brief_assignments"("employee_id", "assessment_set_item_id");

CREATE UNIQUE INDEX IF NOT EXISTS "brief_submissions_assignment_id_attempt_number_key"
    ON "brief_submissions"("assignment_id", "attempt_number");

CREATE INDEX IF NOT EXISTS "brief_submissions_assignment_id_submitted_at_idx"
    ON "brief_submissions"("assignment_id", "submitted_at" DESC);

-- Foreign Keys
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'assessment_sets_job_role_id_fkey') THEN
    ALTER TABLE "assessment_sets"
      ADD CONSTRAINT "assessment_sets_job_role_id_fkey"
      FOREIGN KEY ("job_role_id") REFERENCES "job_roles"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'assessment_set_items_assessment_set_id_fkey') THEN
    ALTER TABLE "assessment_set_items"
      ADD CONSTRAINT "assessment_set_items_assessment_set_id_fkey"
      FOREIGN KEY ("assessment_set_id") REFERENCES "assessment_sets"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'assessment_set_items_brief_id_fkey') THEN
    ALTER TABLE "assessment_set_items"
      ADD CONSTRAINT "assessment_set_items_brief_id_fkey"
      FOREIGN KEY ("brief_id") REFERENCES "briefs"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'brief_assignments_assessment_set_item_id_fkey') THEN
    ALTER TABLE "brief_assignments"
      ADD CONSTRAINT "brief_assignments_assessment_set_item_id_fkey"
      FOREIGN KEY ("assessment_set_item_id") REFERENCES "assessment_set_items"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
