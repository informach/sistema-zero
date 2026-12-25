-- MP-09 (Passo 2): a cota de três salas passa a ser do autor TIPADO (o público da sala: `adult` =
-- `adult_account`, `kids` = `learner_profile`). Gerada pelo drizzle-kit; a ordem foi ajustada à mão
-- (a coluna nasce antes da chave, a chave única da sala antes da estrangeira) e o preenchimento das
-- linhas que já existem foi acrescentado. O slot livre não tem tipo conhecido: sai e o serviço o
-- cria de novo na próxima transação do autor (só a sala presa diz o tipo).
-- MP-15 (Passo 2): a lápide aceita a exclusão definitiva do convidado gratuito (`guest_removal`).
ALTER TABLE "multiplayer"."author_room_slots" DROP CONSTRAINT "author_room_slot_binding_fk";--> statement-breakpoint
ALTER TABLE "multiplayer"."rooms" DROP CONSTRAINT "rooms_author_slot_id_uq";--> statement-breakpoint
DROP INDEX "multiplayer"."rooms_active_author_slot_uq";--> statement-breakpoint
ALTER TABLE "multiplayer"."author_room_slots" DROP CONSTRAINT "author_room_slots_profile_id_slot_pk";--> statement-breakpoint
ALTER TABLE "multiplayer"."author_room_slots" ADD COLUMN "author_audience" text;--> statement-breakpoint
DELETE FROM "multiplayer"."author_room_slots" WHERE "room_id" IS NULL;--> statement-breakpoint
UPDATE "multiplayer"."author_room_slots" AS slot SET "author_audience" = room."audience" FROM "multiplayer"."rooms" AS room WHERE room."id" = slot."room_id";--> statement-breakpoint
ALTER TABLE "multiplayer"."author_room_slots" ALTER COLUMN "author_audience" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "multiplayer"."author_room_slots" ADD CONSTRAINT "author_room_slots_author_audience_profile_id_slot_pk" PRIMARY KEY("author_audience","profile_id","slot");--> statement-breakpoint
CREATE UNIQUE INDEX "rooms_active_author_slot_uq" ON "multiplayer"."rooms" USING btree ("audience","author_profile_id","author_slot") WHERE "multiplayer"."rooms"."status" <> 'closed';--> statement-breakpoint
ALTER TABLE "multiplayer"."rooms" ADD CONSTRAINT "rooms_author_slot_id_uq" UNIQUE("audience","author_profile_id","author_slot","id");--> statement-breakpoint
ALTER TABLE "multiplayer"."author_room_slots" ADD CONSTRAINT "author_room_slot_binding_fk" FOREIGN KEY ("author_audience","profile_id","slot","room_id") REFERENCES "multiplayer"."rooms"("audience","author_profile_id","author_slot","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multiplayer"."author_room_slots" ADD CONSTRAINT "author_room_slot_audience_allowed" CHECK (("multiplayer"."author_room_slots"."author_audience" in ('kids','adult')) is true);--> statement-breakpoint
ALTER TABLE "multiplayer"."subject_purges" DROP CONSTRAINT "subject_purge_source_allowed";--> statement-breakpoint
ALTER TABLE "multiplayer"."subject_purges" ADD CONSTRAINT "subject_purge_source_allowed" CHECK (("multiplayer"."subject_purges"."source" in ('account_purge','adult_removal','learner_removal','guest_removal','restore')) is true);
