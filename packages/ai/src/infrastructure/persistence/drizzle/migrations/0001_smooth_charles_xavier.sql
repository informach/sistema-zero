ALTER TABLE "ai"."calls" DROP CONSTRAINT "calls_estimate_ck";--> statement-breakpoint
ALTER TABLE "ai"."calls" DROP CONSTRAINT "calls_actual_ck";--> statement-breakpoint
ALTER TABLE "ai"."calls" ADD CONSTRAINT "calls_estimate_ck" CHECK ("ai"."calls"."estimate_micro_usd" >= 0 and "ai"."calls"."estimate_micro_usd" <= 9007199254740991);--> statement-breakpoint
ALTER TABLE "ai"."calls" ADD CONSTRAINT "calls_actual_ck" CHECK ("ai"."calls"."actual_micro_usd" is null or ("ai"."calls"."actual_micro_usd" >= 0 and "ai"."calls"."actual_micro_usd" <= 9007199254740991));