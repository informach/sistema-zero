CREATE TABLE "auth"."guardian_changes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"profile_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"requested_by_user_id" uuid NOT NULL,
	"target_user_id" uuid NOT NULL,
	"requester_authority_ref" uuid NOT NULL,
	"target_authority_ref" uuid NOT NULL,
	"requester_guardian_version" integer NOT NULL,
	"target_guardian_version" integer NOT NULL,
	"requested_by_session_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"state" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"responded_by_user_id" uuid,
	"responded_by_session_id" uuid,
	"response_request_id" uuid,
	"response_hash" text,
	"result_guardian_version" integer,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "guardian_changes_kind_ck" CHECK ("auth"."guardian_changes"."kind" in ('removal','self_leave')),
	CONSTRAINT "guardian_changes_state_ck" CHECK ("auth"."guardian_changes"."state" in ('pending','approved','declined','withdrawn')),
	CONSTRAINT "guardian_changes_versions_ck" CHECK ("auth"."guardian_changes"."version">0 and "auth"."guardian_changes"."requester_guardian_version">0 and "auth"."guardian_changes"."target_guardian_version">0 and ("auth"."guardian_changes"."result_guardian_version" is null or "auth"."guardian_changes"."result_guardian_version"="auth"."guardian_changes"."target_guardian_version"+1)),
	CONSTRAINT "guardian_changes_hashes_ck" CHECK ("auth"."guardian_changes"."request_hash" ~ '^[0-9a-f]{64}$' and ("auth"."guardian_changes"."response_hash" is null or "auth"."guardian_changes"."response_hash" ~ '^[0-9a-f]{64}$')),
	CONSTRAINT "guardian_changes_kind_parties_ck" CHECK ((
      ("auth"."guardian_changes"."kind"='removal' and "auth"."guardian_changes"."requested_by_user_id"<>"auth"."guardian_changes"."target_user_id" and "auth"."guardian_changes"."expires_at" is not null and "auth"."guardian_changes"."expires_at">"auth"."guardian_changes"."created_at")
      or ("auth"."guardian_changes"."kind"='self_leave' and "auth"."guardian_changes"."requested_by_user_id"="auth"."guardian_changes"."target_user_id" and "auth"."guardian_changes"."state"='approved' and "auth"."guardian_changes"."expires_at" is null
        and "auth"."guardian_changes"."requester_authority_ref"="auth"."guardian_changes"."target_authority_ref" and "auth"."guardian_changes"."requester_guardian_version"="auth"."guardian_changes"."target_guardian_version")
    )),
	CONSTRAINT "guardian_changes_response_ck" CHECK ((
      ("auth"."guardian_changes"."state"='pending' and "auth"."guardian_changes"."completed_at" is null and "auth"."guardian_changes"."responded_by_user_id" is null and "auth"."guardian_changes"."responded_by_session_id" is null and "auth"."guardian_changes"."response_request_id" is null and "auth"."guardian_changes"."response_hash" is null and "auth"."guardian_changes"."result_guardian_version" is null)
      or ("auth"."guardian_changes"."state"<>'pending' and "auth"."guardian_changes"."completed_at" is not null and "auth"."guardian_changes"."completed_at">="auth"."guardian_changes"."created_at"
        and "auth"."guardian_changes"."responded_by_user_id" is not null and "auth"."guardian_changes"."responded_by_session_id" is not null and "auth"."guardian_changes"."response_request_id" is not null and "auth"."guardian_changes"."response_hash" is not null
        and (("auth"."guardian_changes"."state"='approved' and "auth"."guardian_changes"."result_guardian_version" is not null and "auth"."guardian_changes"."responded_by_user_id"="auth"."guardian_changes"."target_user_id")
          or ("auth"."guardian_changes"."state"='declined' and "auth"."guardian_changes"."result_guardian_version" is null and "auth"."guardian_changes"."responded_by_user_id"="auth"."guardian_changes"."target_user_id")
          or ("auth"."guardian_changes"."state"='withdrawn' and "auth"."guardian_changes"."result_guardian_version" is null and "auth"."guardian_changes"."responded_by_user_id"="auth"."guardian_changes"."requested_by_user_id")))
    ))
);
--> statement-breakpoint
ALTER TABLE "auth"."guardian_changes" ADD CONSTRAINT "guardian_changes_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_changes" ADD CONSTRAINT "guardian_changes_requester_proof_fk" FOREIGN KEY ("requester_authority_ref","profile_id","requested_by_user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."guardian_changes" ADD CONSTRAINT "guardian_changes_target_proof_fk" FOREIGN KEY ("target_authority_ref","profile_id","target_user_id") REFERENCES "auth"."guardian_authorities"("id","profile_id","user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "guardian_changes_profile_idx" ON "auth"."guardian_changes" USING btree ("profile_id","id");--> statement-breakpoint
CREATE INDEX "guardian_changes_pending_idx" ON "auth"."guardian_changes" USING btree ("profile_id","target_user_id","expires_at") WHERE "auth"."guardian_changes"."state"='pending';--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_changes_response_uq" ON "auth"."guardian_changes" USING btree ("responded_by_user_id","response_request_id") WHERE "auth"."guardian_changes"."response_request_id" is not null;