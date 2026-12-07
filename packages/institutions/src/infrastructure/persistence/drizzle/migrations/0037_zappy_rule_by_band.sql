-- Trilhas por faixa (U3, decisão de 07/12/2026): a regra do Zappy da turma passa a seguir a faixa.
-- Só a turma da faixa Visionário escolhe; nas outras, a escolha guardada deixa de valer, e só
-- depois a regra do banco muda (na mesma migration: sem janela em que o institutions antigo grave
-- uma escolha que o check novo recusa).
UPDATE "institutions"."classes" SET "zappy_rule" = NULL WHERE "zappy_rule" IS NOT NULL AND "age_band" <> 'visionario';
--> statement-breakpoint
ALTER TABLE "institutions"."classes" DROP CONSTRAINT "classes_zappy_rule_check";--> statement-breakpoint
ALTER TABLE "institutions"."classes" ADD CONSTRAINT "classes_zappy_rule_check" CHECK ("institutions"."classes"."zappy_rule" is null or ("institutions"."classes"."zappy_rule" in ('desligado','em_aula','livre') and "institutions"."classes"."age_band" in ('visionario')));
