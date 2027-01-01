CREATE TABLE "members"."adult_course_plans" (
	"account_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	"revision" uuid NOT NULL,
	"settings" jsonb NOT NULL,
	"reminder_minute" smallint,
	"next_reminder_at" timestamp with time zone,
	"last_sent_at" timestamp with time zone,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "adult_course_plans_account_id_course_id_child_id_pk" PRIMARY KEY("account_id","course_id","child_id")
);
--> statement-breakpoint
CREATE TABLE "members"."adult_plan_days" (
	"account_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	"day" date NOT NULL,
	"entry" jsonb NOT NULL,
	CONSTRAINT "adult_plan_days_account_id_course_id_child_id_day_pk" PRIMARY KEY("account_id","course_id","child_id","day")
);
--> statement-breakpoint
ALTER TABLE "members"."adult_course_plans" ADD CONSTRAINT "adult_course_plans_account_id_course_id_adult_course_tools_account_id_course_id_fk" FOREIGN KEY ("account_id","course_id") REFERENCES "members"."adult_course_tools"("account_id","course_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."adult_plan_days" ADD CONSTRAINT "adult_plan_days_account_id_course_id_child_id_adult_course_plans_account_id_course_id_child_id_fk" FOREIGN KEY ("account_id","course_id","child_id") REFERENCES "members"."adult_course_plans"("account_id","course_id","child_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "adult_course_plan_reminders" ON "members"."adult_course_plans" USING btree ("next_reminder_at") WHERE "members"."adult_course_plans"."next_reminder_at" is not null;