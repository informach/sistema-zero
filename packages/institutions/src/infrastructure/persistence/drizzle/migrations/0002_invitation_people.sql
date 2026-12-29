ALTER TABLE "institutions"."invitations" DROP CONSTRAINT "invitations_status_check";--> statement-breakpoint
DROP INDEX "institutions"."invitations_pending_email_uq";--> statement-breakpoint
ALTER TABLE "institutions"."invitations" ADD COLUMN "accepted_name" varchar(160);--> statement-breakpoint
ALTER TABLE "institutions"."invitations" ADD COLUMN "auth_link_id" uuid;--> statement-breakpoint
ALTER TABLE "institutions"."invitations" ADD COLUMN "ended_at" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "invitations_open_email_uq" ON "institutions"."invitations" USING btree ("institution_id","email") WHERE "institutions"."invitations"."status" in ('pending','accepted');--> statement-breakpoint
ALTER TABLE "institutions"."invitations" ADD CONSTRAINT "invitations_accepted_check" CHECK ("institutions"."invitations"."status" not in ('accepted','ended') or ("institutions"."invitations"."accepted_at" is not null and "institutions"."invitations"."accepted_user_id" is not null and "institutions"."invitations"."auth_link_id" is not null));--> statement-breakpoint
ALTER TABLE "institutions"."invitations" ADD CONSTRAINT "invitations_ended_check" CHECK (("institutions"."invitations"."status" = 'ended') = ("institutions"."invitations"."ended_at" is not null));--> statement-breakpoint
ALTER TABLE "institutions"."invitations" ADD CONSTRAINT "invitations_status_check" CHECK ("institutions"."invitations"."status" in ('pending','accepted','revoked','ended'));