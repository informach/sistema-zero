CREATE TABLE "auth"."support_child_views" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"account_user_id" uuid NOT NULL,
	"staff_user_id" uuid NOT NULL,
	"staff_name" text,
	"entered_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "support_child_views_dates_ck" CHECK ("auth"."support_child_views"."expires_at" >= "auth"."support_child_views"."entered_at"),
	CONSTRAINT "support_child_views_name_ck" CHECK ("auth"."support_child_views"."staff_name" is null or char_length("auth"."support_child_views"."staff_name") between 1 and 100)
);
--> statement-breakpoint
ALTER TABLE "auth"."adult_public_identities" ADD COLUMN "welcome_purposes" text[];--> statement-breakpoint
ALTER TABLE "auth"."support_child_views" ADD CONSTRAINT "support_child_views_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "support_child_views_profile_entered_idx" ON "auth"."support_child_views" USING btree ("profile_id","entered_at");--> statement-breakpoint
ALTER TABLE "auth"."adult_public_identities" ADD CONSTRAINT "adult_public_identities_purposes_ck" CHECK ("auth"."adult_public_identities"."welcome_purposes" is null or (cardinality("auth"."adult_public_identities"."welcome_purposes") between 1 and 3 and "auth"."adult_public_identities"."welcome_purposes" <@ ARRAY['aprender','criar','acompanhar']::text[]));