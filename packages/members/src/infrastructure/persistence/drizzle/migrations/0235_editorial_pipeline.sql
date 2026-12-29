CREATE TABLE "members"."content_roles" (
	"target_kind" text NOT NULL,
	"target_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"user_name" text NOT NULL,
	"role" text NOT NULL,
	"assigned_by_user_id" uuid NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_roles_target_kind_target_id_user_id_role_pk" PRIMARY KEY("target_kind","target_id","user_id","role"),
	CONSTRAINT "content_roles_target_check" CHECK ("members"."content_roles"."target_kind" in ('course','track','library')),
	CONSTRAINT "content_roles_role_check" CHECK ("members"."content_roles"."role" in ('autor','revisor'))
);
--> statement-breakpoint
CREATE TABLE "members"."editorial_checks" (
	"item_id" uuid NOT NULL,
	"check_key" text NOT NULL,
	"done_by_user_id" uuid NOT NULL,
	"done_by_name" text NOT NULL,
	"done_at" timestamp with time zone DEFAULT now() NOT NULL,
	"note" text,
	CONSTRAINT "editorial_checks_item_id_check_key_pk" PRIMARY KEY("item_id","check_key"),
	CONSTRAINT "editorial_checks_key_check" CHECK ("members"."editorial_checks"."check_key" ~ '^[a-z_]{1,40}$')
);
--> statement-breakpoint
CREATE TABLE "members"."editorial_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"stage" text DEFAULT 'pauta' NOT NULL,
	"audience" text,
	"target_kind" text,
	"target_id" uuid,
	"target_parent_id" uuid,
	"author_user_id" uuid,
	"author_name" text,
	"reviewer_user_id" uuid,
	"reviewer_name" text,
	"due_on" date,
	"origin" text,
	"notes" text,
	"created_by_user_id" uuid NOT NULL,
	"created_by_name" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "editorial_items_kind_check" CHECK ("members"."editorial_items"."kind" in ('curso','aula','biblioteca','atividade','explicacao','correcao')),
	CONSTRAINT "editorial_items_stage_check" CHECK ("members"."editorial_items"."stage" in ('pauta','autoria_revisao','producao','qualificacao','publicado')),
	CONSTRAINT "editorial_items_audience_check" CHECK ("members"."editorial_items"."audience" is null or "members"."editorial_items"."audience" in ('kids','adult')),
	CONSTRAINT "editorial_items_target_check" CHECK (("members"."editorial_items"."target_kind" is null and "members"."editorial_items"."target_id" is null and "members"."editorial_items"."target_parent_id" is null) or ("members"."editorial_items"."target_kind" in ('course','library') and "members"."editorial_items"."target_id" is not null and "members"."editorial_items"."target_parent_id" is null) or ("members"."editorial_items"."target_kind" in ('lesson','activity') and "members"."editorial_items"."target_id" is not null and "members"."editorial_items"."target_parent_id" is not null)),
	CONSTRAINT "editorial_items_people_check" CHECK (("members"."editorial_items"."author_user_id" is null) = ("members"."editorial_items"."author_name" is null) and ("members"."editorial_items"."reviewer_user_id" is null) = ("members"."editorial_items"."reviewer_name" is null)),
	CONSTRAINT "editorial_items_published_check" CHECK (("members"."editorial_items"."stage" = 'publicado') = ("members"."editorial_items"."published_at" is not null)),
	CONSTRAINT "editorial_items_version_check" CHECK ("members"."editorial_items"."version" >= 1),
	CONSTRAINT "editorial_items_title_check" CHECK (char_length("members"."editorial_items"."title") between 3 and 200)
);
--> statement-breakpoint
ALTER TABLE "members"."editorial_checks" ADD CONSTRAINT "editorial_checks_item_fk" FOREIGN KEY ("item_id") REFERENCES "members"."editorial_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "content_roles_user_idx" ON "members"."content_roles" USING btree ("user_id","target_kind");--> statement-breakpoint
CREATE INDEX "editorial_items_open_target_idx" ON "members"."editorial_items" USING btree ("target_kind","target_id") WHERE "members"."editorial_items"."stage" <> 'publicado';--> statement-breakpoint
CREATE INDEX "editorial_items_stage_idx" ON "members"."editorial_items" USING btree ("stage","updated_at");