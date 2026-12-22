CREATE TABLE "multiplayer"."trusted_play_links" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"friend_profile_id" uuid NOT NULL,
	"created_by_account_id" uuid NOT NULL,
	"source_request_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	"revoked_by_account_id" uuid,
	CONSTRAINT "trusted_play_distinct_profiles" CHECK (("multiplayer"."trusted_play_links"."profile_id" <> "multiplayer"."trusted_play_links"."friend_profile_id") is true),
	CONSTRAINT "trusted_play_revocation_shape" CHECK ((("multiplayer"."trusted_play_links"."revoked_at" is null) = ("multiplayer"."trusted_play_links"."revoked_by_account_id" is null)) is true)
);
--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" DROP CONSTRAINT "admission_status_allowed";--> statement-breakpoint
DROP INDEX "multiplayer"."admission_pending_profile_uq";--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD COLUMN "host_profile_id" uuid;--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD COLUMN "guardian_via" text;--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD COLUMN "guardian_account_id" uuid;--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD COLUMN "guardian_decided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD COLUMN "trusted_link_id" uuid;--> statement-breakpoint
CREATE UNIQUE INDEX "trusted_play_active_pair_uq" ON "multiplayer"."trusted_play_links" USING btree ("profile_id","friend_profile_id") WHERE "multiplayer"."trusted_play_links"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX "trusted_play_profile_idx" ON "multiplayer"."trusted_play_links" USING btree ("profile_id");--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD CONSTRAINT "admission_requests_trusted_link_id_trusted_play_links_id_fk" FOREIGN KEY ("trusted_link_id") REFERENCES "multiplayer"."trusted_play_links"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admission_trusted_link_idx" ON "multiplayer"."admission_requests" USING btree ("trusted_link_id");--> statement-breakpoint
CREATE UNIQUE INDEX "admission_pending_profile_uq" ON "multiplayer"."admission_requests" USING btree ("room_id","profile_id") WHERE "multiplayer"."admission_requests"."status" in ('pending','guardian_pending');--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD CONSTRAINT "admission_guardian_via_allowed" CHECK (("multiplayer"."admission_requests"."guardian_via" is null or "multiplayer"."admission_requests"."guardian_via" in ('same_family','guardian','trusted_link')) is true);--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD CONSTRAINT "admission_guardian_pending_shape" CHECK (("multiplayer"."admission_requests"."status" <> 'guardian_pending' or ("multiplayer"."admission_requests"."guardian_via" is null and "multiplayer"."admission_requests"."participant_audience" = 'kids' and "multiplayer"."admission_requests"."trusted_link_id" is null)) is true);--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD CONSTRAINT "admission_guardian_proof" CHECK ((("multiplayer"."admission_requests"."guardian_via" is distinct from 'guardian' or ("multiplayer"."admission_requests"."guardian_account_id" is not null and "multiplayer"."admission_requests"."guardian_decided_at" is not null)) and ("multiplayer"."admission_requests"."guardian_via" is distinct from 'trusted_link' or "multiplayer"."admission_requests"."trusted_link_id" is not null)) is true);--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD CONSTRAINT "admission_status_allowed" CHECK (("multiplayer"."admission_requests"."status" in ('pending','approved','denied','revoked','expired','guardian_pending')) is true);