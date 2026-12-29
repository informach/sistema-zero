CREATE TABLE "members"."entitlement_access_definitions" (
	"definition_hash" text PRIMARY KEY NOT NULL,
	"status" text NOT NULL,
	"reason" text,
	"interval_count" integer NOT NULL,
	"body" text NOT NULL,
	"sealed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "entitlement_access_definition_hash" CHECK ("members"."entitlement_access_definitions"."definition_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "entitlement_access_definition_bounds" CHECK ("members"."entitlement_access_definitions"."interval_count" between 0 and 4096 and octet_length("members"."entitlement_access_definitions"."body") between 1 and 524288),
	CONSTRAINT "entitlement_access_definition_status" CHECK ((("members"."entitlement_access_definitions"."status"='resolved' and "members"."entitlement_access_definitions"."reason" is null) or ("members"."entitlement_access_definitions"."status"='review' and "members"."entitlement_access_definitions"."interval_count"=0 and "members"."entitlement_access_definitions"."reason" ~ '^[a-z][a-z0-9-]{0,199}$')) is true),
	CONSTRAINT "entitlement_access_definition_date" CHECK (isfinite("members"."entitlement_access_definitions"."created_at") and "members"."entitlement_access_definitions"."created_at">='0100-01-01'::timestamptz and "members"."entitlement_access_definitions"."created_at"<'10000-01-01'::timestamptz)
);
--> statement-breakpoint
CREATE TABLE "members"."entitlement_access_intervals" (
	"definition_hash" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	CONSTRAINT "entitlement_access_intervals_definition_hash_starts_at_pk" PRIMARY KEY("definition_hash","starts_at"),
	CONSTRAINT "entitlement_access_interval_dates" CHECK (isfinite("members"."entitlement_access_intervals"."starts_at") and "members"."entitlement_access_intervals"."starts_at">='0100-01-01'::timestamptz and "members"."entitlement_access_intervals"."starts_at"<'10000-01-01'::timestamptz and date_trunc('milliseconds',"members"."entitlement_access_intervals"."starts_at")="members"."entitlement_access_intervals"."starts_at" and ("members"."entitlement_access_intervals"."ends_at" is null or (isfinite("members"."entitlement_access_intervals"."ends_at") and "members"."entitlement_access_intervals"."ends_at">"members"."entitlement_access_intervals"."starts_at" and "members"."entitlement_access_intervals"."ends_at"<'10000-01-01'::timestamptz and date_trunc('milliseconds',"members"."entitlement_access_intervals"."ends_at")="members"."entitlement_access_intervals"."ends_at")))
);
--> statement-breakpoint
ALTER TABLE "members"."entitlement_access_intervals" ADD CONSTRAINT "entitlement_access_intervals_definition_hash_entitlement_access_definitions_definition_hash_fk" FOREIGN KEY ("definition_hash") REFERENCES "members"."entitlement_access_definitions"("definition_hash") ON DELETE restrict ON UPDATE no action;