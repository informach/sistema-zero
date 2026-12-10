ALTER TABLE "auth"."profile_consent_decisions" DROP CONSTRAINT "profile_consent_decisions_policy_snapshot_fk";
--> statement-breakpoint
DROP INDEX "auth"."consent_policies_current_uq";--> statement-breakpoint
ALTER TABLE "auth"."profile_consent_decisions" ADD CONSTRAINT "profile_consent_decisions_policy_snapshot_fk" FOREIGN KEY ("policy_id","purpose","policy_version","text_version","text_sha256","author_kind") REFERENCES "auth"."consent_policies"("id","purpose","policy_version","text_version","text_sha256","author_kind") ON DELETE restrict ON UPDATE no action;