CREATE TABLE "funil"."component_early_exits" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"family_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"actor_id" text NOT NULL,
	"reason" text NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"state" text NOT NULL,
	"note" text,
	"lines" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "component_early_exits_state_check" CHECK ("funil"."component_early_exits"."state" in ('requested', 'refunding', 'completed', 'not_active', 'needs_review')),
	CONSTRAINT "component_early_exits_lines_check" CHECK (jsonb_typeof("funil"."component_early_exits"."lines") = 'array' and ("funil"."component_early_exits"."state" <> 'requested' or jsonb_array_length("funil"."component_early_exits"."lines") = 0))
);
--> statement-breakpoint
CREATE INDEX "component_early_exits_family_idx" ON "funil"."component_early_exits" USING btree ("family_id","created_at");--> statement-breakpoint
CREATE INDEX "component_early_exits_component_idx" ON "funil"."component_early_exits" USING btree ("order_id","component_id");--> statement-breakpoint
CREATE INDEX "component_early_exits_due_idx" ON "funil"."component_early_exits" USING btree ("updated_at") WHERE "funil"."component_early_exits"."state" in ('requested', 'refunding');