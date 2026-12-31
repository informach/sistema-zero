CREATE TABLE "members"."family_trial_contacts" (
	"subject" text PRIMARY KEY NOT NULL,
	"invited_at" timestamp with time zone,
	"reminded_at" timestamp with time zone,
	"silence_until" timestamp with time zone,
	"muted" boolean DEFAULT false NOT NULL,
	"activated_at" timestamp with time zone
);
