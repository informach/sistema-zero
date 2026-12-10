CREATE TABLE "members"."purchase_fulfillment_contracts" (
	"source_kind" text NOT NULL,
	"source_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"contract_hash" text NOT NULL,
	"fulfillment" jsonb NOT NULL,
	"access_policy" jsonb NOT NULL,
	"terms_version" text NOT NULL,
	"billing_interval_months" integer,
	"purchased_at" timestamp with time zone NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL,
	"fulfilled_at" timestamp with time zone,
	CONSTRAINT "purchase_fulfillment_contracts_source_kind_source_id_pk" PRIMARY KEY("source_kind","source_id"),
	CONSTRAINT "purchase_fulfillment_identity" CHECK (("members"."purchase_fulfillment_contracts"."source_kind" in ('payment','subscription') and "members"."purchase_fulfillment_contracts"."contract_hash" ~ '^[a-f0-9]{64}$' and length("members"."purchase_fulfillment_contracts"."terms_version") between 1 and 200) is true),
	CONSTRAINT "purchase_fulfillment_payload" CHECK ((jsonb_typeof("members"."purchase_fulfillment_contracts"."fulfillment")='object' and "members"."purchase_fulfillment_contracts"."fulfillment"->'version'='1'::jsonb and octet_length("members"."purchase_fulfillment_contracts"."fulfillment"::text)<=65536) is true),
	CONSTRAINT "purchase_fulfillment_source_policy" CHECK ((jsonb_typeof("members"."purchase_fulfillment_contracts"."access_policy")='object' and
    (("members"."purchase_fulfillment_contracts"."source_kind"='subscription' and "members"."purchase_fulfillment_contracts"."access_policy"->>'mode'='billing_cycle' and "members"."purchase_fulfillment_contracts"."billing_interval_months" between 1 and 1200)
    or ("members"."purchase_fulfillment_contracts"."source_kind"='payment' and "members"."purchase_fulfillment_contracts"."access_policy"->>'mode' in ('fixed','lifetime') and "members"."purchase_fulfillment_contracts"."billing_interval_months" is null))) is true),
	CONSTRAINT "purchase_fulfillment_completed" CHECK (("members"."purchase_fulfillment_contracts"."fulfilled_at" is null or "members"."purchase_fulfillment_contracts"."fulfilled_at">="members"."purchase_fulfillment_contracts"."captured_at") is true),
	CONSTRAINT "purchase_fulfillment_policy_shape" CHECK ((
    "members"."purchase_fulfillment_contracts"."access_policy" ?& array['mode','durationValue','durationUnit']
    and ("members"."purchase_fulfillment_contracts"."access_policy" - array['mode','durationValue','durationUnit'])='{}'::jsonb
    and (("members"."purchase_fulfillment_contracts"."access_policy"->>'mode' in ('lifetime','billing_cycle') and "members"."purchase_fulfillment_contracts"."access_policy"->'durationValue'='null'::jsonb and "members"."purchase_fulfillment_contracts"."access_policy"->'durationUnit'='null'::jsonb)
    or ("members"."purchase_fulfillment_contracts"."access_policy"->>'mode'='fixed' and "members"."purchase_fulfillment_contracts"."access_policy"->>'durationUnit' in ('days','months')
      and case when jsonb_typeof("members"."purchase_fulfillment_contracts"."access_policy"->'durationValue')='number' then
        ("members"."purchase_fulfillment_contracts"."access_policy"->>'durationValue')::numeric between 1 and 2000000000
        and ("members"."purchase_fulfillment_contracts"."access_policy"->>'durationValue')::numeric=trunc(("members"."purchase_fulfillment_contracts"."access_policy"->>'durationValue')::numeric)
      else false end))) is true),
	CONSTRAINT "purchase_fulfillment_finite_dates" CHECK ((isfinite("members"."purchase_fulfillment_contracts"."purchased_at") and isfinite("members"."purchase_fulfillment_contracts"."captured_at") and ("members"."purchase_fulfillment_contracts"."fulfilled_at" is null or isfinite("members"."purchase_fulfillment_contracts"."fulfilled_at"))) is true)
);
--> statement-breakpoint
CREATE INDEX "purchase_fulfillment_account_idx" ON "members"."purchase_fulfillment_contracts" USING btree ("account_id");