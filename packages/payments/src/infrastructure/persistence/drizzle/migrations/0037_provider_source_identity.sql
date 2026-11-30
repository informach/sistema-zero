DROP INDEX "payments"."payments_provider_payment_idx";--> statement-breakpoint
DROP INDEX "payments"."subscriptions_provider_sub_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "payments_provider_payment_uq" ON "payments"."payments" USING btree ("provider","provider_payment_id") WHERE "payments"."payments"."provider_payment_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "subscriptions_provider_sub_uq" ON "payments"."subscriptions" USING btree ("provider","provider_subscription_id") WHERE "payments"."subscriptions"."provider_subscription_id" is not null;