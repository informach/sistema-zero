CREATE TABLE "funil"."rider_review_acceptances" (
	"id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"change_key" text NOT NULL,
	"action" text NOT NULL,
	"actor_account_id" uuid NOT NULL,
	"actor_role" text NOT NULL,
	"accepted_at" timestamp with time zone NOT NULL,
	"command" jsonb NOT NULL,
	"financial_command" jsonb NOT NULL,
	CONSTRAINT "rider_review_acceptances_role_check" CHECK ("funil"."rider_review_acceptances"."actor_role" in ('admin','superadmin')),
	CONSTRAINT "rider_review_acceptances_action_check" CHECK ("funil"."rider_review_acceptances"."action" in ('rider-review-retry','rider-review-end')),
	CONSTRAINT "rider_review_acceptances_command_check" CHECK (jsonb_typeof("funil"."rider_review_acceptances"."command")='object' and ("funil"."rider_review_acceptances"."command"->>'orderId') is not distinct from "funil"."rider_review_acceptances"."order_id"::text and ("funil"."rider_review_acceptances"."command"->>'componentId') is not distinct from "funil"."rider_review_acceptances"."component_id"::text and ("funil"."rider_review_acceptances"."command"->>'key') is not distinct from "funil"."rider_review_acceptances"."change_key" and ("funil"."rider_review_acceptances"."financial_command"->>'key') is not distinct from "funil"."rider_review_acceptances"."change_key")
);
--> statement-breakpoint
ALTER TABLE "funil"."recurring_riders" DROP CONSTRAINT "recurring_riders_pending_check";--> statement-breakpoint
ALTER TABLE "funil"."rider_review_acceptances" ADD CONSTRAINT "rider_review_acceptances_rider_fk" FOREIGN KEY ("order_id","component_id") REFERENCES "funil"."recurring_riders"("order_id","component_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rider_review_acceptances_lookup_idx" ON "funil"."rider_review_acceptances" USING btree ("order_id","component_id","action","accepted_at","id");--> statement-breakpoint
ALTER TABLE "funil"."recurring_riders" ADD CONSTRAINT "recurring_riders_pending_check" CHECK ("funil"."recurring_riders"."pending_change" is null or ("funil"."recurring_riders"."state" in ('joining', 'leaving', 'review') and jsonb_typeof("funil"."recurring_riders"."pending_change") = 'object'));