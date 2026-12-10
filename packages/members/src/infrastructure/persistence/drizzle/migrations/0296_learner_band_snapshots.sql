CREATE TABLE "members"."learner_band_snapshots" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"band" text,
	"source" text NOT NULL,
	"class_floor_band" text,
	"active_institution_id" uuid,
	"active_class_id" uuid,
	"active_class_band" text,
	"active_class_ends_on" date,
	"celebrated_band" text,
	"computed_on" date NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learner_band_snapshots_band_check" CHECK ("members"."learner_band_snapshots"."band" is null or "members"."learner_band_snapshots"."band" in ('faisca','explorador','construtor','inventor','arquiteto','visionario','realizador')),
	CONSTRAINT "learner_band_snapshots_source_check" CHECK (("members"."learner_band_snapshots"."source" = 'none') = ("members"."learner_band_snapshots"."band" is null) and "members"."learner_band_snapshots"."source" in ('age','class','class-floor','none')),
	CONSTRAINT "learner_band_snapshots_class_bands_check" CHECK (("members"."learner_band_snapshots"."class_floor_band" is null or "members"."learner_band_snapshots"."class_floor_band" in ('faisca','explorador','construtor','inventor','arquiteto','visionario')) and ("members"."learner_band_snapshots"."active_class_band" is null or "members"."learner_band_snapshots"."active_class_band" in ('faisca','explorador','construtor','inventor','arquiteto','visionario'))),
	CONSTRAINT "learner_band_snapshots_celebrated_check" CHECK ("members"."learner_band_snapshots"."celebrated_band" is null or "members"."learner_band_snapshots"."celebrated_band" in ('faisca','explorador','construtor','inventor','arquiteto','visionario','realizador')),
	CONSTRAINT "learner_band_snapshots_active_class_check" CHECK (("members"."learner_band_snapshots"."active_class_id" is null) = ("members"."learner_band_snapshots"."active_institution_id" is null) and ("members"."learner_band_snapshots"."active_class_id" is null) = ("members"."learner_band_snapshots"."active_class_band" is null) and ("members"."learner_band_snapshots"."active_class_id" is null) = ("members"."learner_band_snapshots"."active_class_ends_on" is null) and ("members"."learner_band_snapshots"."source" <> 'class' or "members"."learner_band_snapshots"."active_class_id" is not null))
);
--> statement-breakpoint
CREATE INDEX "learner_band_snapshots_computed_idx" ON "members"."learner_band_snapshots" USING btree ("computed_on");