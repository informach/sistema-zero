-- Revisão final da Escola: a 0034 e a 0035 criam estas CHECKs NOT VALID (sem varrer as tabelas
-- quentes sob ACCESS EXCLUSIVE). Aqui elas são validadas: VALIDATE CONSTRAINT trava só SHARE UPDATE
-- EXCLUSIVE (leituras e escritas seguem) e, com o lock_timeout, desiste em vez de enfileirar todo o
-- Hub atrás de uma transação longa (o deploy falha e é refeito). As linhas antigas já cumprem a regra
-- (a coluna nova nasce NULL). Ver docs/implantacao/escola/README.md, "Revisão final".
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TABLE "hub"."general_content_subjects" VALIDATE CONSTRAINT "general_content_subjects_owner_ck";--> statement-breakpoint
ALTER TABLE "hub"."general_moderation_seen" VALIDATE CONSTRAINT "general_moderation_seen_owner_ck";--> statement-breakpoint
ALTER TABLE "hub"."learning_publication_subjects" VALIDATE CONSTRAINT "learning_publication_subjects_owner_ck";--> statement-breakpoint
ALTER TABLE "hub"."mutes_bans" VALIDATE CONSTRAINT "mutes_bans_subject_ck";--> statement-breakpoint
ALTER TABLE "hub"."reactions" VALIDATE CONSTRAINT "reactions_subject_ck";--> statement-breakpoint
ALTER TABLE "hub"."read_state" VALIDATE CONSTRAINT "read_state_subject_ck";--> statement-breakpoint
ALTER TABLE "hub"."showcase_deliveries" VALIDATE CONSTRAINT "showcase_deliveries_origin_ck";