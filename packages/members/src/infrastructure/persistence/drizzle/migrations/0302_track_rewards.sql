ALTER TYPE "members"."coin_source_type" ADD VALUE 'activity_complete';--> statement-breakpoint
ALTER TYPE "members"."coin_source_type" ADD VALUE 'track_complete';--> statement-breakpoint
ALTER TYPE "members"."coin_source_type" ADD VALUE 'challenge_bonus';--> statement-breakpoint
ALTER TYPE "members"."coin_source_type" ADD VALUE 'challenge_extra';--> statement-breakpoint
ALTER TYPE "members"."coin_source_type" ADD VALUE 'band_gift';--> statement-breakpoint
ALTER TYPE "members"."xp_source_type" ADD VALUE 'activity_complete';--> statement-breakpoint
ALTER TYPE "members"."xp_source_type" ADD VALUE 'track_complete';--> statement-breakpoint
ALTER TYPE "members"."xp_source_type" ADD VALUE 'challenge_bonus';--> statement-breakpoint
ALTER TYPE "members"."xp_source_type" ADD VALUE 'challenge_extra';--> statement-breakpoint
ALTER TABLE "members"."learner_band_snapshots" ADD COLUMN "celebrated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "members"."learner_band_snapshots" ADD COLUMN "celebrated_source" text;--> statement-breakpoint
ALTER TABLE "members"."learner_band_snapshots" ADD CONSTRAINT "learner_band_snapshots_celebration_check" CHECK (("members"."learner_band_snapshots"."celebrated_at" is null) = ("members"."learner_band_snapshots"."celebrated_source" is null) and ("members"."learner_band_snapshots"."celebrated_source" is null or ("members"."learner_band_snapshots"."celebrated_source" in ('age','class','class-floor') and "members"."learner_band_snapshots"."celebrated_band" is not null)));