CREATE TABLE "auth"."profile_details_operations" (
	"actor_user_id" uuid NOT NULL,
	"request_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"details_version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "profile_details_operations_actor_user_id_request_id_pk" PRIMARY KEY("actor_user_id","request_id"),
	CONSTRAINT "profile_details_operations_hash_ck" CHECK ("auth"."profile_details_operations"."request_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "profile_details_operations_version_ck" CHECK ("auth"."profile_details_operations"."details_version" >= 1)
);
--> statement-breakpoint
ALTER TABLE "auth"."profiles" ADD COLUMN "details_version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "auth"."profile_details_operations" ADD CONSTRAINT "profile_details_operations_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profile_details_operations_profile_idx" ON "auth"."profile_details_operations" USING btree ("profile_id");--> statement-breakpoint
ALTER TABLE "auth"."profiles" ADD CONSTRAINT "profiles_details_version_ck" CHECK ("auth"."profiles"."details_version" >= 1);