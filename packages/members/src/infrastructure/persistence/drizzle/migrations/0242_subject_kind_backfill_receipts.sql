CREATE TABLE "members"."subject_kind_backfill_receipts" (
	"table_name" text PRIMARY KEY NOT NULL,
	"by_binding" bigint DEFAULT 0 NOT NULL,
	"by_course" bigint DEFAULT 0 NOT NULL,
	"by_orphan_default" bigint DEFAULT 0 NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
