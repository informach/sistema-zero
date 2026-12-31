CREATE TABLE "referrals"."family_origins" (
	"account_user_id" uuid PRIMARY KEY NOT NULL,
	"code_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "referrals"."family_origins" ADD CONSTRAINT "family_origins_code_id_codes_id_fk" FOREIGN KEY ("code_id") REFERENCES "referrals"."codes"("id") ON DELETE cascade ON UPDATE no action;