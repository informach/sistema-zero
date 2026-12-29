CREATE TABLE "members"."studio_publication_subject_bindings" (
	"publication_id" uuid NOT NULL,
	"revision" text NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"subject_generation_created_at" text NOT NULL,
	"ownership_version" bigint NOT NULL,
	"receipt_id" uuid NOT NULL,
	"receipt_hash" text NOT NULL,
	"receipt" jsonb NOT NULL,
	"created_at" timestamp (6) with time zone NOT NULL,
	CONSTRAINT "studio_publication_subject_bindings_publication_id_revision_pk" PRIMARY KEY("publication_id","revision"),
	CONSTRAINT "studio_subject_binding_receipt_uq" UNIQUE("receipt_id"),
	CONSTRAINT "studio_subject_binding_version_uq" UNIQUE("publication_id","ownership_version"),
	CONSTRAINT "studio_subject_binding_namespace_ck" CHECK ("members"."studio_publication_subject_bindings"."subject_kind" in ('adult_account','learner_profile')),
	CONSTRAINT "studio_subject_binding_version_ck" CHECK ("members"."studio_publication_subject_bindings"."ownership_version" between 1 and 9007199254740991),
	CONSTRAINT "studio_subject_binding_hashes_ck" CHECK ("members"."studio_publication_subject_bindings"."revision" ~ '^[a-f0-9]{64}$' and "members"."studio_publication_subject_bindings"."receipt_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "studio_subject_binding_generation_ck" CHECK ("members"."studio_publication_subject_bindings"."subject_generation_created_at" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z$'),
	CONSTRAINT "studio_subject_binding_receipt_ck" CHECK ((jsonb_typeof("members"."studio_publication_subject_bindings"."receipt")='object' and "members"."studio_publication_subject_bindings"."receipt"->>'version'='2' and octet_length("members"."studio_publication_subject_bindings"."receipt"::text)<=16384) is true)
);
--> statement-breakpoint
CREATE INDEX "studio_subject_binding_author_idx" ON "members"."studio_publication_subject_bindings" USING btree ("subject_kind","subject_id","publication_id");