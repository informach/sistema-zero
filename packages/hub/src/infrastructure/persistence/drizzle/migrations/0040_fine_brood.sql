CREATE TABLE "hub"."attachment_object_cleanups" (
	"storage_key" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone NOT NULL,
	"delivered_at" timestamp with time zone,
	CONSTRAINT "hub_attachment_object_cleanups_ck" CHECK ("hub"."attachment_object_cleanups"."storage_key" ~ '^hub/[0-9a-f-]{36}/[0-9a-f-]{36}[.][a-z0-9]{1,8}$' and "hub"."attachment_object_cleanups"."attempts" >= 0)
);
