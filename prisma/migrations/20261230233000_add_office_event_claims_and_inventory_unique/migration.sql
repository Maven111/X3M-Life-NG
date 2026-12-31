-- OfficeEventClaim table for server-authoritative office event & penalty idempotency
CREATE TABLE IF NOT EXISTS "office_event_claims" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "employee_id" UUID NOT NULL,
  "event_type" VARCHAR(64) NOT NULL,
  "claim_group" VARCHAR(64) NOT NULL,
  "game_day" INTEGER NOT NULL,
  "wallet_transaction_id" UUID,
  "engagement_delta" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "office_event_claims_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "office_event_claims_wallet_transaction_id_key" UNIQUE ("wallet_transaction_id"),
  CONSTRAINT "office_event_claims_employee_id_claim_group_game_day_key" UNIQUE ("employee_id", "claim_group", "game_day"),
  CONSTRAINT "office_event_claims_employee_id_fkey"
    FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "office_event_claims_wallet_transaction_id_fkey"
    FOREIGN KEY ("wallet_transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "office_event_claims_employee_id_game_day_idx"
  ON "office_event_claims" ("employee_id", "game_day");

ALTER TABLE "office_event_claims" ENABLE ROW LEVEL SECURITY;

-- Enforce one active OWNED inventory item per wallet + marketplace item
CREATE UNIQUE INDEX IF NOT EXISTS "inventory_items_wallet_item_owned_uidx"
  ON "inventory_items" ("wallet_id", "item_id")
  WHERE "status" = 'OWNED';
