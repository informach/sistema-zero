CREATE TABLE "members"."pedagogical_observations" (
	"id" uuid NOT NULL,
	"revision" integer NOT NULL,
	"conversation_id" uuid NOT NULL,
	"record" jsonb NOT NULL,
	CONSTRAINT "pedagogical_observations_id_revision_pk" PRIMARY KEY("id","revision"),
	CONSTRAINT "pedagogical_observations_revision_check" CHECK ("members"."pedagogical_observations"."revision" >= 1)
);
--> statement-breakpoint
ALTER TABLE "members"."pedagogical_observations" ADD CONSTRAINT "pedagogical_observations_conversation_id_learning_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "members"."learning_conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pedagogical_observations_conversation_idx" ON "members"."pedagogical_observations" USING btree ("conversation_id");