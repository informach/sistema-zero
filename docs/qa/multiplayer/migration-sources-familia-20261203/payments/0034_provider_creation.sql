ALTER TABLE "payments"."payments" ADD COLUMN "provider_creation" jsonb;--> statement-breakpoint
ALTER TABLE "payments"."subscriptions" ADD COLUMN "provider_creation" jsonb;