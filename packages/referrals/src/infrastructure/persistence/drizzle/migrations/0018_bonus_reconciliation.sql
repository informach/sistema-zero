CREATE TABLE "referrals"."conversion_bonus_reconciliation_entries" (
	"sequence" bigserial PRIMARY KEY NOT NULL,
	"conversion_id" uuid NOT NULL,
	"entry_key" text NOT NULL,
	"operation_id" uuid,
	"data" jsonb NOT NULL,
	"receipt" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "referrals"."conversions" ADD COLUMN "bonus_basis_context" jsonb;--> statement-breakpoint
ALTER TABLE "referrals"."conversions" ADD COLUMN "paid_bonus_cents" integer;--> statement-breakpoint
ALTER TABLE "referrals"."conversion_bonus_reconciliation_entries" ADD CONSTRAINT "conversion_bonus_reconciliation_entries_conversion_id_conversions_id_fk" FOREIGN KEY ("conversion_id") REFERENCES "referrals"."conversions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "conversion_bonus_entry_key_uq" ON "referrals"."conversion_bonus_reconciliation_entries" USING btree ("conversion_id","entry_key");--> statement-breakpoint
CREATE UNIQUE INDEX "conversion_bonus_operation_uq" ON "referrals"."conversion_bonus_reconciliation_entries" USING btree ("operation_id");--> statement-breakpoint
CREATE INDEX "conversion_bonus_entries_conversion_idx" ON "referrals"."conversion_bonus_reconciliation_entries" USING btree ("conversion_id","sequence");