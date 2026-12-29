-- Bloco de aula Conheça a aula (11/12/2026): o tipo `conheca`, no fim do enum.
-- ADD VALUE fica sozinho (nenhuma linha usa o valor novo nesta migration).
ALTER TYPE "members"."lesson_block_kind" ADD VALUE IF NOT EXISTS 'conheca';
