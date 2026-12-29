CREATE TABLE "members"."learner_legacy_journey_capabilities" (
	"profile_id" uuid NOT NULL,
	"capability" text NOT NULL,
	"frozen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learner_legacy_journey_capabilities_pk" PRIMARY KEY("profile_id","capability"),
	CONSTRAINT "learner_legacy_journey_capabilities_capability_check" CHECK ("members"."learner_legacy_journey_capabilities"."capability" in ('studio', 'pinta', 'pinta-complete', 'molda', 'molda-intermediate', 'molda-professional', 'pensa', 'ai', 'bridge', 'pro'))
);
--> statement-breakpoint
-- Trilhas por faixa (T8): congela o que a Jornada do Criador tinha dado a cada criança. Depois daqui
-- o `kids_journey_earned` não libera mais ferramenta (caminhos antigos ainda o reprojetam).
INSERT INTO "members"."learner_legacy_journey_capabilities" ("profile_id", "capability")
SELECT e."user_id", c.capability
FROM "members"."kids_journey_earned" e
CROSS JOIN LATERAL jsonb_array_elements_text(e."capabilities") AS c(capability)
WHERE c.capability IN ('studio', 'pinta', 'pinta-complete', 'molda', 'molda-intermediate', 'molda-professional', 'pensa', 'ai', 'bridge', 'pro')
  AND NOT EXISTS (
    SELECT 1 FROM "members"."learner_profile_erasure_fences" f WHERE f."profile_id" = e."user_id")
  AND NOT EXISTS (
    SELECT 1 FROM "members"."canonical_learner_profiles" p
    WHERE p."profile_id" = e."user_id" AND p."deleted_at" IS NOT NULL)
ON CONFLICT DO NOTHING;
