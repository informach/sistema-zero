CREATE TABLE "members"."usage_time_clocks" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"account_id" uuid NOT NULL,
	"last_beat_at" timestamp with time zone,
	"last_tab_id" varchar(64),
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members"."usage_time_days" (
	"user_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"day" date NOT NULL,
	"seconds" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "usage_time_days_user_id_day_pk" PRIMARY KEY("user_id","day"),
	CONSTRAINT "usage_time_days_seconds_check" CHECK ("members"."usage_time_days"."seconds" between 0 and 86400)
);
--> statement-breakpoint
CREATE INDEX "usage_time_clocks_account_idx" ON "members"."usage_time_clocks" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "usage_time_days_account_idx" ON "members"."usage_time_days" USING btree ("account_id");