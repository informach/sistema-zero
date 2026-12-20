CREATE TABLE "members"."family_trials" (
	"family_id" uuid PRIMARY KEY NOT NULL,
	"shown_at" timestamp with time zone NOT NULL,
	"started_at" timestamp with time zone,
	"ends_at" timestamp with time zone
);
