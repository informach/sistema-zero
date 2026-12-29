CREATE TABLE "members"."purchase_subscription_ends" (
	"base_source_id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"operation_id" uuid NOT NULL,
	"recorded_at" timestamp with time zone NOT NULL
);
