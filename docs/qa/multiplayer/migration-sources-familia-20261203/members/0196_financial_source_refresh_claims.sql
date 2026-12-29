CREATE TABLE "members"."financial_source_refresh_claims" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"token" uuid,
	"lease_until" timestamp with time zone,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "financial_source_refresh_claims_source_kind_source_id_pk" PRIMARY KEY("source_kind","source_id"),
	CONSTRAINT "financial_refresh_source_kind" CHECK ("members"."financial_source_refresh_claims"."source_kind" in ('payment','subscription')),
	CONSTRAINT "financial_refresh_lease_pair" CHECK (("members"."financial_source_refresh_claims"."token" is null)=("members"."financial_source_refresh_claims"."lease_until" is null)),
	CONSTRAINT "financial_refresh_dates" CHECK ((
      isfinite("members"."financial_source_refresh_claims"."updated_at") and "members"."financial_source_refresh_claims"."updated_at">='0100-01-01'::timestamptz and "members"."financial_source_refresh_claims"."updated_at"<'10000-01-01'::timestamptz
      and isfinite("members"."financial_source_refresh_claims"."next_attempt_at") and "members"."financial_source_refresh_claims"."next_attempt_at">="members"."financial_source_refresh_claims"."updated_at"
      and "members"."financial_source_refresh_claims"."next_attempt_at"<="members"."financial_source_refresh_claims"."updated_at"+interval '20 seconds'
      and ("members"."financial_source_refresh_claims"."lease_until" is null or (isfinite("members"."financial_source_refresh_claims"."lease_until")
        and "members"."financial_source_refresh_claims"."lease_until">"members"."financial_source_refresh_claims"."updated_at" and "members"."financial_source_refresh_claims"."lease_until"<="members"."financial_source_refresh_claims"."updated_at"+interval '20 seconds'))
    ) is true)
);
--> statement-breakpoint
ALTER TABLE "members"."financial_source_refresh_claims" ADD CONSTRAINT "financial_refresh_source_fk" FOREIGN KEY ("source_kind","source_id") REFERENCES "members"."financial_entitlement_source_heads"("source_kind","source_id") ON DELETE cascade ON UPDATE no action;