CREATE TABLE "members"."adult_crisis_entries" (
	"account_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"entry" jsonb NOT NULL,
	CONSTRAINT "adult_crisis_entries_account_id_course_id_child_id_id_pk" PRIMARY KEY("account_id","course_id","child_id","id")
);
--> statement-breakpoint
CREATE TABLE "members"."adult_crisis_photos" (
	"account_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"name" text NOT NULL,
	"webp" "bytea" NOT NULL,
	CONSTRAINT "adult_crisis_photos_account_id_course_id_child_id_id_pk" PRIMARY KEY("account_id","course_id","child_id","id")
);
--> statement-breakpoint
CREATE TABLE "members"."adult_crisis_profiles" (
	"account_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	"revision" uuid NOT NULL,
	"person" text,
	"settings" jsonb NOT NULL,
	"trial" jsonb,
	"routine" jsonb,
	"agreement" jsonb,
	"share_digest" text,
	"shared_at" timestamp with time zone,
	"disabled_at" timestamp with time zone,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "adult_crisis_profiles_account_id_course_id_child_id_pk" PRIMARY KEY("account_id","course_id","child_id"),
	CONSTRAINT "adult_crisis_profiles_share_digest_unique" UNIQUE("share_digest")
);
--> statement-breakpoint
CREATE TABLE "members"."adult_crisis_reminders" (
	"account_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"child_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"send_at" timestamp with time zone NOT NULL,
	CONSTRAINT "adult_crisis_reminders_account_id_course_id_child_id_kind_pk" PRIMARY KEY("account_id","course_id","child_id","kind")
);
--> statement-breakpoint
ALTER TABLE "members"."adult_crisis_entries" ADD CONSTRAINT "adult_crisis_entries_account_id_course_id_child_id_adult_crisis_profiles_account_id_course_id_child_id_fk" FOREIGN KEY ("account_id","course_id","child_id") REFERENCES "members"."adult_crisis_profiles"("account_id","course_id","child_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."adult_crisis_photos" ADD CONSTRAINT "adult_crisis_photos_account_id_course_id_child_id_adult_crisis_profiles_account_id_course_id_child_id_fk" FOREIGN KEY ("account_id","course_id","child_id") REFERENCES "members"."adult_crisis_profiles"("account_id","course_id","child_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."adult_crisis_profiles" ADD CONSTRAINT "adult_crisis_profiles_account_id_course_id_adult_course_tools_account_id_course_id_fk" FOREIGN KEY ("account_id","course_id") REFERENCES "members"."adult_course_tools"("account_id","course_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members"."adult_crisis_reminders" ADD CONSTRAINT "adult_crisis_reminders_account_id_course_id_child_id_adult_crisis_profiles_account_id_course_id_child_id_fk" FOREIGN KEY ("account_id","course_id","child_id") REFERENCES "members"."adult_crisis_profiles"("account_id","course_id","child_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "adult_crisis_due" ON "members"."adult_crisis_reminders" USING btree ("send_at");