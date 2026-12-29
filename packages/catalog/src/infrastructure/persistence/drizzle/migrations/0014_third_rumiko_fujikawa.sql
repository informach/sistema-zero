CREATE TABLE "catalog"."family_price_heads" (
	"offer_id" uuid PRIMARY KEY NOT NULL,
	"revision_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catalog"."family_price_publications" (
	"operation_id" uuid PRIMARY KEY NOT NULL,
	"revision_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"details" jsonb NOT NULL,
	"happened_at" timestamp with time zone NOT NULL,
	CONSTRAINT "family_price_publication_kind_ck" CHECK ("catalog"."family_price_publications"."kind" in ('publish', 'withdraw'))
);
--> statement-breakpoint
CREATE TABLE "catalog"."family_price_revisions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"offer_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"request_hash" text NOT NULL,
	"document" jsonb NOT NULL,
	"state" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "family_price_revision_offer_uq" UNIQUE("offer_id","revision"),
	CONSTRAINT "family_price_revision_id_offer_uq" UNIQUE("id","offer_id"),
	CONSTRAINT "family_price_revision_version_ck" CHECK ("catalog"."family_price_revisions"."revision" > 0),
	CONSTRAINT "family_price_revision_state_ck" CHECK ("catalog"."family_price_revisions"."state" in ('draft', 'published', 'withdrawn'))
);
--> statement-breakpoint
CREATE TABLE "catalog"."family_pricing_quotes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"checkout_context_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"document" jsonb NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"claimed_order_id" uuid,
	"claimed_at" timestamp with time zone,
	CONSTRAINT "family_pricing_quote_claim_ck" CHECK (("catalog"."family_pricing_quotes"."claimed_order_id" is null and "catalog"."family_pricing_quotes"."claimed_at" is null) or ("catalog"."family_pricing_quotes"."claimed_order_id" is not null and "catalog"."family_pricing_quotes"."claimed_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "catalog"."family_price_heads" ADD CONSTRAINT "family_price_heads_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "catalog"."offers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog"."family_price_heads" ADD CONSTRAINT "family_price_head_revision_offer_fk" FOREIGN KEY ("revision_id","offer_id") REFERENCES "catalog"."family_price_revisions"("id","offer_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog"."family_price_publications" ADD CONSTRAINT "family_price_publications_revision_id_family_price_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "catalog"."family_price_revisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog"."family_price_revisions" ADD CONSTRAINT "family_price_revisions_offer_id_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "catalog"."offers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog"."family_price_revisions" ADD CONSTRAINT "family_price_revisions_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "catalog"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "family_price_publication_revision_idx" ON "catalog"."family_price_publications" USING btree ("revision_id","happened_at");--> statement-breakpoint
CREATE INDEX "family_pricing_quote_context_idx" ON "catalog"."family_pricing_quotes" USING btree ("checkout_context_id");--> statement-breakpoint
CREATE INDEX "family_pricing_quote_expiry_idx" ON "catalog"."family_pricing_quotes" USING btree ("expires_at");