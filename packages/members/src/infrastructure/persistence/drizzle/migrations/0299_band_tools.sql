CREATE TABLE "members"."age_band_tool_policy" (
	"band" text PRIMARY KEY NOT NULL,
	"capabilities" jsonb NOT NULL,
	"updated_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "age_band_tool_policy_band_check" CHECK ("members"."age_band_tool_policy"."band" in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador')),
	CONSTRAINT "age_band_tool_policy_capabilities_check" CHECK (jsonb_typeof("members"."age_band_tool_policy"."capabilities") = 'array' and "members"."age_band_tool_policy"."capabilities" <@ to_jsonb(array['studio', 'pinta', 'pinta-complete', 'molda', 'molda-intermediate', 'molda-professional', 'pensa', 'ai', 'bridge', 'pro']::text[]))
);
--> statement-breakpoint
CREATE TABLE "members"."learner_retained_capabilities" (
	"profile_id" uuid NOT NULL,
	"capability" text NOT NULL,
	"band" text NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learner_retained_capabilities_pk" PRIMARY KEY("profile_id","capability"),
	CONSTRAINT "learner_retained_capabilities_capability_check" CHECK ("members"."learner_retained_capabilities"."capability" in ('studio', 'pinta', 'pinta-complete', 'molda', 'molda-intermediate', 'molda-professional', 'pensa', 'ai', 'bridge', 'pro')),
	CONSTRAINT "learner_retained_capabilities_band_check" CHECK ("members"."learner_retained_capabilities"."band" in ('faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'))
);
