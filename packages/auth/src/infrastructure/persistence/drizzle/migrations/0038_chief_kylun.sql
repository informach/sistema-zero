CREATE TABLE "auth"."study_grant_history" (
	"id" uuid PRIMARY KEY NOT NULL,
	"account_user_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"device_id" uuid NOT NULL,
	"label" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone NOT NULL,
	"last_used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone NOT NULL,
	"archived_at" timestamp with time zone NOT NULL,
	CONSTRAINT "study_grant_history_terminal_ck" CHECK ("auth"."study_grant_history"."ended_at" <= "auth"."study_grant_history"."archived_at" and "auth"."study_grant_history"."ended_at" <= "auth"."study_grant_history"."expires_at" and "auth"."study_grant_history"."ended_at" <= "auth"."study_grant_history"."revoked_at")
);
--> statement-breakpoint
ALTER TABLE "auth"."study_devices" DROP CONSTRAINT "study_devices_account_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "auth"."study_devices" ALTER COLUMN "account_user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "auth"."study_devices" ADD COLUMN "family_id" uuid;--> statement-breakpoint
ALTER TABLE "auth"."study_grant_history" ADD CONSTRAINT "study_grant_history_account_user_id_users_id_fk" FOREIGN KEY ("account_user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."study_grant_history" ADD CONSTRAINT "study_grant_history_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."study_grant_history" ADD CONSTRAINT "study_grant_history_device_id_study_devices_id_fk" FOREIGN KEY ("device_id") REFERENCES "auth"."study_devices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "study_grant_history_profile_created_idx" ON "auth"."study_grant_history" USING btree ("profile_id","created_at");--> statement-breakpoint
CREATE INDEX "study_grant_history_device_idx" ON "auth"."study_grant_history" USING btree ("device_id");--> statement-breakpoint
CREATE INDEX "study_grant_history_ended_idx" ON "auth"."study_grant_history" USING btree ("ended_at");--> statement-breakpoint
ALTER TABLE "auth"."study_devices" ADD CONSTRAINT "study_devices_family_id_family_accounts_id_fk" FOREIGN KEY ("family_id") REFERENCES "auth"."family_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth"."study_devices" ADD CONSTRAINT "study_devices_scope_ck" CHECK (
      "auth"."study_devices"."family_id" is not null or "auth"."study_devices"."account_user_id" is not null or "auth"."study_devices"."retired_at" is not null
    );