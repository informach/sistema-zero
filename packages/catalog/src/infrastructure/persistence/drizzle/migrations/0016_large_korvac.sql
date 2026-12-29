CREATE TABLE "catalog"."family_catalog_preparations" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"source_sha256" text NOT NULL,
	"document" jsonb NOT NULL,
	"prepared_at" timestamp with time zone NOT NULL
);
