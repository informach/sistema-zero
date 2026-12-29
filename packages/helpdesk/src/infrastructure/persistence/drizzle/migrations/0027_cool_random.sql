CREATE TABLE "helpdesk"."team_week_capacity" (
	"week_start" date PRIMARY KEY NOT NULL,
	"captured_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"members" jsonb NOT NULL,
	CONSTRAINT "team_week_capacity_monday_ck" CHECK (extract(isodow from "helpdesk"."team_week_capacity"."week_start") = 1),
	CONSTRAINT "team_week_capacity_members_ck" CHECK (jsonb_typeof("helpdesk"."team_week_capacity"."members") = 'array' and jsonb_array_length("helpdesk"."team_week_capacity"."members") between 1 and 1000)
);
