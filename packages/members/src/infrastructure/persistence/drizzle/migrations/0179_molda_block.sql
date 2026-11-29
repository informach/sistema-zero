-- Bloco de aula do Molda: o tipo `molda` e a ferramenta de rascunho `lesson-molda`.
-- ADD VALUE fica sozinho (nenhuma linha usa os valores novos nesta migration).
ALTER TYPE "members"."creation_tool" ADD VALUE IF NOT EXISTS 'lesson-molda';--> statement-breakpoint
ALTER TYPE "members"."lesson_block_kind" ADD VALUE IF NOT EXISTS 'molda';
