ALTER TYPE "auth"."otp_purpose" ADD VALUE 'step_up';--> statement-breakpoint
ALTER TABLE "auth"."refresh_token_families" ADD COLUMN "authenticated_at" timestamp with time zone;