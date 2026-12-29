CREATE TABLE "members"."learning_preferences" (
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"palette" varchar(32),
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "learning_preferences_subject_kind_subject_id_pk" PRIMARY KEY("subject_kind","subject_id"),
	CONSTRAINT "learning_preferences_subject_ck" CHECK ("members"."learning_preferences"."subject_kind" in ('adult_account','learner_profile')),
	CONSTRAINT "learning_preferences_palette_ck" CHECK ("members"."learning_preferences"."palette" is null or "members"."learning_preferences"."palette" ~ '^[a-z0-9-]{1,32}$')
);
