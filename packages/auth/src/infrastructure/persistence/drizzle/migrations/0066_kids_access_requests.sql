CREATE TABLE "auth"."kids_access_requests" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"request_id" uuid NOT NULL,
	"recipient" uuid NOT NULL,
	"binding" text NOT NULL,
	"resource" text NOT NULL,
	"state" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "kids_access_requests_request_id_unique" UNIQUE("request_id")
);
--> statement-breakpoint
ALTER TABLE "auth"."kids_access_requests" ADD CONSTRAINT "kids_access_requests_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "auth"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kids_access_requests_inbox" ON "auth"."kids_access_requests" USING btree ("recipient","state","expires_at");