CREATE TABLE "multiplayer"."school_room_actions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"institution_id" uuid NOT NULL,
	"class_id" uuid NOT NULL,
	"room_id" uuid,
	"room_label" text NOT NULL,
	"title" text,
	"target_profile_id" uuid,
	"target_label" text,
	"actor_account_id" uuid NOT NULL,
	"actor_role" text NOT NULL,
	"actor_label" text NOT NULL,
	"reason" text NOT NULL,
	"reason_text" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "school_room_action_kind_allowed" CHECK (("multiplayer"."school_room_actions"."kind" in ('close','remove')) is true),
	CONSTRAINT "school_room_action_role_allowed" CHECK (("multiplayer"."school_room_actions"."actor_role" in ('professor','coordenacao')) is true),
	CONSTRAINT "school_room_action_reason_shape" CHECK (("multiplayer"."school_room_actions"."reason" in ('other-activity','room-behavior','other','switched-off') and ("multiplayer"."school_room_actions"."reason" = 'other') = ("multiplayer"."school_room_actions"."reason_text" is not null) and ("multiplayer"."school_room_actions"."reason_text" is null or char_length("multiplayer"."school_room_actions"."reason_text") between 1 and 200)) is true),
	CONSTRAINT "school_room_action_target_shape" CHECK ((("multiplayer"."school_room_actions"."kind" = 'remove') = ("multiplayer"."school_room_actions"."target_profile_id" is not null) and ("multiplayer"."school_room_actions"."target_profile_id" is null) = ("multiplayer"."school_room_actions"."target_label" is null)) is true),
	CONSTRAINT "school_room_action_labels_length" CHECK ((char_length("multiplayer"."school_room_actions"."room_label") between 1 and 60 and char_length("multiplayer"."school_room_actions"."actor_label") between 1 and 60 and ("multiplayer"."school_room_actions"."title" is null or char_length("multiplayer"."school_room_actions"."title") between 1 and 60) and ("multiplayer"."school_room_actions"."target_label" is null or char_length("multiplayer"."school_room_actions"."target_label") between 1 and 60)) is true)
);
--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" DROP CONSTRAINT "admission_guardian_via_allowed";--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" DROP CONSTRAINT "admission_participant_audience_allowed";--> statement-breakpoint
ALTER TABLE "multiplayer"."room_participants" DROP CONSTRAINT "room_participant_session_shape";--> statement-breakpoint
ALTER TABLE "multiplayer"."rooms" ADD COLUMN "school_institution_id" uuid;--> statement-breakpoint
ALTER TABLE "multiplayer"."rooms" ADD COLUMN "school_class_id" uuid;--> statement-breakpoint
ALTER TABLE "multiplayer"."school_room_actions" ADD CONSTRAINT "school_room_actions_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "multiplayer"."rooms"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "school_room_action_class_time_idx" ON "multiplayer"."school_room_actions" USING btree ("institution_id","class_id","created_at");--> statement-breakpoint
CREATE INDEX "school_room_action_room_idx" ON "multiplayer"."school_room_actions" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "rooms_school_class_open_idx" ON "multiplayer"."rooms" USING btree ("school_institution_id","school_class_id") WHERE "multiplayer"."rooms"."school_class_id" is not null and "multiplayer"."rooms"."status" <> 'closed';--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD CONSTRAINT "admission_guardian_via_allowed" CHECK (("multiplayer"."admission_requests"."guardian_via" is null or "multiplayer"."admission_requests"."guardian_via" in ('same_family','guardian','trusted_link','school_class')) is true);--> statement-breakpoint
ALTER TABLE "multiplayer"."admission_requests" ADD CONSTRAINT "admission_participant_audience_allowed" CHECK (("multiplayer"."admission_requests"."participant_audience" is null or "multiplayer"."admission_requests"."participant_audience" in ('kids','adult','guest','school')) is true);--> statement-breakpoint
ALTER TABLE "multiplayer"."room_participants" ADD CONSTRAINT "room_participant_session_shape" CHECK ((("multiplayer"."room_participants"."session_kind" is null) = ("multiplayer"."room_participants"."session_id" is null) and ("multiplayer"."room_participants"."session_kind" is null) = ("multiplayer"."room_participants"."session_account_id" is null) and ("multiplayer"."room_participants"."session_kind" is null or "multiplayer"."room_participants"."session_kind" in ('regular','study','guest','school'))) is true);--> statement-breakpoint
ALTER TABLE "multiplayer"."rooms" ADD CONSTRAINT "rooms_school_shape" CHECK ((("multiplayer"."rooms"."school_institution_id" is null and "multiplayer"."rooms"."school_class_id" is null) or ("multiplayer"."rooms"."school_institution_id" is not null and "multiplayer"."rooms"."school_class_id" is not null and "multiplayer"."rooms"."audience" = 'kids')) is true);