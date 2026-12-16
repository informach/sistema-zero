CREATE TABLE "auth"."guardian_invitation_groups" (
	"id" uuid PRIMARY KEY NOT NULL,
	"issued_by" uuid NOT NULL,
	"recipient_email" text NOT NULL,
	"invitation_ids" uuid[] NOT NULL,
	"token_hash" text NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "guardian_invitation_groups_hash_ck" CHECK ("auth"."guardian_invitation_groups"."token_hash" ~ '^[0-9a-f]{64}$' and "auth"."guardian_invitation_groups"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "guardian_invitation_groups_size_ck" CHECK (cardinality("auth"."guardian_invitation_groups"."invitation_ids") between 2 and 10),
	CONSTRAINT "guardian_invitation_groups_dates_ck" CHECK ("auth"."guardian_invitation_groups"."expires_at" > "auth"."guardian_invitation_groups"."created_at")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_invitation_groups_request_uq" ON "auth"."guardian_invitation_groups" USING btree ("issued_by","request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_invitation_groups_token_uq" ON "auth"."guardian_invitation_groups" USING btree ("token_hash");