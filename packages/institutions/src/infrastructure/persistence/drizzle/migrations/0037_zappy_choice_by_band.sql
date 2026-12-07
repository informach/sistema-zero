-- Trilhas por faixa (U3, decisão de 07/12/2026): a regra do Zappy da turma passa a seguir a faixa.
-- Só a turma da faixa Visionário escolhe; nas outras, a escolha guardada deixa de valer (a
-- migration seguinte troca a regra do banco).
UPDATE "institutions"."classes" SET "zappy_rule" = NULL WHERE "zappy_rule" IS NOT NULL AND "age_band" <> 'visionario';
