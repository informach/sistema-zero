CREATE TABLE "members"."pensa_board_versions" (
	"board_id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"base_revision" integer NOT NULL,
	"request_id" uuid NOT NULL,
	"document" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "pensa_board_versions_board_id_revision_pk" PRIMARY KEY("board_id","revision"),
	CONSTRAINT "pensa_board_versions_request_uq" UNIQUE("board_id","request_id"),
	CONSTRAINT "pensa_board_versions_revision_ck" CHECK ("members"."pensa_board_versions"."revision" > 0 and "members"."pensa_board_versions"."base_revision" >= 0)
);
--> statement-breakpoint
CREATE TABLE "members"."pensa_boards" (
	"id" uuid PRIMARY KEY NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"subject_generation" text NOT NULL,
	"title" varchar(120) NOT NULL,
	"revision" integer NOT NULL,
	"request_id" uuid NOT NULL,
	"document" jsonb NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "pensa_boards_subject_ck" CHECK ("members"."pensa_boards"."subject_kind" in ('adult_account','learner_profile') and "members"."pensa_boards"."revision" > 0)
);
--> statement-breakpoint
ALTER TABLE "members"."pensa_board_versions" ADD CONSTRAINT "pensa_board_versions_board_id_pensa_boards_id_fk" FOREIGN KEY ("board_id") REFERENCES "members"."pensa_boards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pensa_boards_subject_idx" ON "members"."pensa_boards" USING btree ("subject_kind","subject_id","subject_generation");