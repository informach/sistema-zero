CREATE TABLE "funil"."annual_renewal_notices" (
	"order_id" uuid NOT NULL,
	"component_id" uuid NOT NULL,
	"notice_days" integer NOT NULL,
	"period_ends_at" timestamp with time zone NOT NULL,
	"sent_at" timestamp with time zone NOT NULL,
	CONSTRAINT "annual_renewal_notices_pk" PRIMARY KEY("order_id","component_id","notice_days"),
	CONSTRAINT "annual_renewal_notices_days_check" CHECK ("funil"."annual_renewal_notices"."notice_days" in (30, 7))
);
