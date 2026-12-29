CREATE TABLE "members"."editorial_track_courses" (
	"track_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "editorial_track_courses_track_id_course_id_pk" PRIMARY KEY("track_id","course_id"),
	CONSTRAINT "editorial_track_courses_position_check" CHECK ("members"."editorial_track_courses"."position" >= 0)
);
--> statement-breakpoint
CREATE TABLE "members"."editorial_tracks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"objective" text NOT NULL,
	"audience" text NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"archived_at" timestamp with time zone,
	"version" integer DEFAULT 1 NOT NULL,
	"created_by_user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "editorial_tracks_audience_check" CHECK ("members"."editorial_tracks"."audience" in ('kids','adult')),
	CONSTRAINT "editorial_tracks_name_check" CHECK (char_length("members"."editorial_tracks"."name") between 3 and 120),
	CONSTRAINT "editorial_tracks_objective_check" CHECK (char_length("members"."editorial_tracks"."objective") between 10 and 500),
	CONSTRAINT "editorial_tracks_order_check" CHECK ("members"."editorial_tracks"."sort_order" >= 0 and "members"."editorial_tracks"."version" >= 1)
);
--> statement-breakpoint
ALTER TABLE "members"."editorial_track_courses" ADD CONSTRAINT "editorial_track_courses_track_id_editorial_tracks_id_fk" FOREIGN KEY ("track_id") REFERENCES "members"."editorial_tracks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."editorial_track_courses" ADD CONSTRAINT "editorial_track_courses_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "members"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "editorial_track_courses_position_uq" ON "members"."editorial_track_courses" USING btree ("track_id","position");--> statement-breakpoint
CREATE INDEX "editorial_track_courses_course_idx" ON "members"."editorial_track_courses" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "editorial_tracks_audience_order_idx" ON "members"."editorial_tracks" USING btree ("audience","sort_order");