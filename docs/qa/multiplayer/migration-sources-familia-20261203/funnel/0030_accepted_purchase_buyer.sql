ALTER TABLE "funil"."accepted_purchase_contracts" ADD COLUMN "buyer_account_id" uuid;--> statement-breakpoint
ALTER TABLE "funil"."accepted_purchase_contracts" ADD COLUMN "buyer_registered_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "funil"."accepted_purchase_contracts" ADD COLUMN "buyer_is_new" boolean;--> statement-breakpoint
ALTER TABLE "funil"."accepted_purchase_contracts" ADD COLUMN "members_granted_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "accepted_purchase_buyer_idx" ON "funil"."accepted_purchase_contracts" USING btree ("buyer_account_id");--> statement-breakpoint
ALTER TABLE "funil"."accepted_purchase_contracts" ADD CONSTRAINT "accepted_purchase_buyer" CHECK ((
      ("funil"."accepted_purchase_contracts"."buyer_account_id" is null and "funil"."accepted_purchase_contracts"."buyer_registered_at" is null and "funil"."accepted_purchase_contracts"."buyer_is_new" is null and "funil"."accepted_purchase_contracts"."members_granted_at" is null)
      or ("funil"."accepted_purchase_contracts"."buyer_account_id" is not null and "funil"."accepted_purchase_contracts"."buyer_registered_at" is not null and isfinite("funil"."accepted_purchase_contracts"."buyer_registered_at")
        and "funil"."accepted_purchase_contracts"."buyer_is_new" is not null and "funil"."accepted_purchase_contracts"."payment_id" is not null
        and ("funil"."accepted_purchase_contracts"."members_granted_at" is null or isfinite("funil"."accepted_purchase_contracts"."members_granted_at")))
    ) is true);