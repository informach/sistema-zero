ALTER TABLE "institutions"."enrollments" ADD COLUMN "mural_consent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "institutions"."institutions" ADD COLUMN "mural_on" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "institutions"."institutions" ADD COLUMN "mural_sync_requested_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "institutions"."institutions" ADD COLUMN "mural_synced_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "institutions"."enrollments" ADD CONSTRAINT "enrollments_mural_consent_check" CHECK ("institutions"."enrollments"."mural_consent_at" is null or ("institutions"."enrollments"."status" = 'confirmada' and "institutions"."enrollments"."profile_id" is not null));