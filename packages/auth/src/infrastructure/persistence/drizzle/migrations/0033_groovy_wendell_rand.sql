CREATE TABLE "auth"."account_deletion_preparations" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"profile_ids" uuid[] NOT NULL,
	"prepared_at" timestamp with time zone DEFAULT now() NOT NULL
);
