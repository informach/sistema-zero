CREATE TABLE "members"."live_home_copy_retirements" (
	"enrollment_id" uuid PRIMARY KEY NOT NULL,
	"prefix" text NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"delivered_at" timestamp with time zone,
	CONSTRAINT "live_home_copy_retirements_ck" CHECK ("members"."live_home_copy_retirements"."prefix" = concat('live-home-copies/v1/', "members"."live_home_copy_retirements"."enrollment_id"::text, '/') and "members"."live_home_copy_retirements"."reason" in ('revoked','erased') and "members"."live_home_copy_retirements"."attempts" >= 0)
);
