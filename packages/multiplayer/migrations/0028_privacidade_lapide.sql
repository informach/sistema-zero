CREATE TABLE "multiplayer"."subject_purges" (
	"subject_id" uuid PRIMARY KEY NOT NULL,
	"scope" text NOT NULL,
	"source" text NOT NULL,
	"fenced_at" timestamp with time zone NOT NULL,
	"first_swept_at" timestamp with time zone,
	"second_sweep_due" timestamp with time zone NOT NULL,
	"second_swept_at" timestamp with time zone,
	"mirrored_at" timestamp with time zone,
	CONSTRAINT "subject_purge_scope_allowed" CHECK (("multiplayer"."subject_purges"."scope" in ('account','profile')) is true),
	CONSTRAINT "subject_purge_source_allowed" CHECK (("multiplayer"."subject_purges"."source" in ('account_purge','adult_removal','learner_removal','restore')) is true),
	CONSTRAINT "subject_purge_order" CHECK (("multiplayer"."subject_purges"."second_sweep_due" > "multiplayer"."subject_purges"."fenced_at" and ("multiplayer"."subject_purges"."first_swept_at" is null or "multiplayer"."subject_purges"."first_swept_at" >= "multiplayer"."subject_purges"."fenced_at") and ("multiplayer"."subject_purges"."second_swept_at" is null or ("multiplayer"."subject_purges"."first_swept_at" is not null and "multiplayer"."subject_purges"."second_swept_at" >= "multiplayer"."subject_purges"."first_swept_at"))) is true)
);
--> statement-breakpoint
CREATE INDEX "subject_purge_pending_idx" ON "multiplayer"."subject_purges" USING btree ("second_sweep_due") WHERE "multiplayer"."subject_purges"."second_swept_at" is null;