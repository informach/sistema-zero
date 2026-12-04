CREATE TABLE "members"."course_equivalences" (
	"legacy_course_id" uuid PRIMARY KEY NOT NULL,
	"canonical_course_id" uuid NOT NULL,
	"source" text NOT NULL,
	"proof" jsonb NOT NULL,
	"proof_hash" text NOT NULL,
	"recorded_by" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "course_equivalences_source_check" CHECK ("members"."course_equivalences"."source" = 'content_mirror'),
	CONSTRAINT "course_equivalences_distinct_check" CHECK ("members"."course_equivalences"."legacy_course_id" <> "members"."course_equivalences"."canonical_course_id"),
	CONSTRAINT "course_equivalences_hash_check" CHECK ("members"."course_equivalences"."proof_hash" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "course_equivalences_actor_check" CHECK (char_length("members"."course_equivalences"."recorded_by") between 1 and 200)
);
--> statement-breakpoint
ALTER TABLE "members"."course_equivalences" ADD CONSTRAINT "course_equivalences_legacy_course_id_courses_id_fk" FOREIGN KEY ("legacy_course_id") REFERENCES "members"."courses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."course_equivalences" ADD CONSTRAINT "course_equivalences_canonical_course_id_courses_id_fk" FOREIGN KEY ("canonical_course_id") REFERENCES "members"."courses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "course_equivalences_canonical_idx" ON "members"."course_equivalences" USING btree ("canonical_course_id");