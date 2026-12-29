CREATE TABLE "members"."invite_gift_inviters" (
	"source_id" varchar(120) PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"first_name" varchar(40) NOT NULL,
	"inviter_account_id" uuid,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "invite_gift_inviters_source_ck" CHECK ("members"."invite_gift_inviters"."source_id" like 'scholarship:%'),
	CONSTRAINT "invite_gift_inviters_name_ck" CHECK (char_length("members"."invite_gift_inviters"."first_name") between 1 and 40 and "members"."invite_gift_inviters"."first_name" = btrim("members"."invite_gift_inviters"."first_name"))
);
--> statement-breakpoint
CREATE INDEX "invite_gift_inviters_user_idx" ON "members"."invite_gift_inviters" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "invite_gift_inviters_inviter_idx" ON "members"."invite_gift_inviters" USING btree ("inviter_account_id") WHERE inviter_account_id is not null;