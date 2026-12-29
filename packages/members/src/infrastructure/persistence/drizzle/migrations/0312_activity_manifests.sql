CREATE TABLE "members"."activity_manifest_activities" (
	"library_id" uuid NOT NULL,
	"source_namespace" varchar(160) NOT NULL,
	"source_key" varchar(160) NOT NULL,
	"activity_id" uuid NOT NULL,
	"content_version" integer NOT NULL,
	"version" integer NOT NULL,
	"last_imported_sha256" varchar(64),
	"id_map" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_manifest_activities_library_id_source_namespace_source_key_pk" PRIMARY KEY("library_id","source_namespace","source_key"),
	CONSTRAINT "activity_manifest_activities_activity_id_unique" UNIQUE("activity_id"),
	CONSTRAINT "activity_manifest_activities_version_ck" CHECK ("members"."activity_manifest_activities"."content_version" >= 1 and "members"."activity_manifest_activities"."version" >= 1),
	CONSTRAINT "activity_manifest_activities_hash_ck" CHECK ("members"."activity_manifest_activities"."last_imported_sha256" is null or "members"."activity_manifest_activities"."last_imported_sha256" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "activity_manifest_activities_ids_ck" CHECK (jsonb_typeof("members"."activity_manifest_activities"."id_map") = 'object' and octet_length("members"."activity_manifest_activities"."id_map"::text) <= 1048576)
);
--> statement-breakpoint
CREATE TABLE "members"."activity_manifest_libraries" (
	"library_id" uuid NOT NULL,
	"source_namespace" varchar(160) NOT NULL,
	"source_key" varchar(160) NOT NULL,
	"content_version" integer NOT NULL,
	"version" integer NOT NULL,
	"last_imported_sha256" varchar(64),
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "activity_manifest_libraries_library_id_source_namespace_source_key_pk" PRIMARY KEY("library_id","source_namespace","source_key"),
	CONSTRAINT "activity_manifest_libraries_version_ck" CHECK ("members"."activity_manifest_libraries"."content_version" >= 1 and "members"."activity_manifest_libraries"."version" >= 1),
	CONSTRAINT "activity_manifest_libraries_hash_ck" CHECK ("members"."activity_manifest_libraries"."last_imported_sha256" is null or "members"."activity_manifest_libraries"."last_imported_sha256" ~ '^[a-f0-9]{64}$')
);
--> statement-breakpoint
ALTER TABLE "members"."activity_manifest_activities" ADD CONSTRAINT "activity_manifest_activities_library_id_activity_libraries_id_fk" FOREIGN KEY ("library_id") REFERENCES "members"."activity_libraries"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_manifest_activities" ADD CONSTRAINT "activity_manifest_activities_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "members"."activities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."activity_manifest_libraries" ADD CONSTRAINT "activity_manifest_libraries_library_id_activity_libraries_id_fk" FOREIGN KEY ("library_id") REFERENCES "members"."activity_libraries"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_manifest_libraries_origin_idx" ON "members"."activity_manifest_libraries" USING btree ("source_namespace","source_key");