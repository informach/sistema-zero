-- Famílias e Escolas, lote 17: a marca do mural substitui a lista SHOWCASE_WALL_SLUGS.
-- O Mural dos Criadores (Kids e adulto) vira mural de 'criadores'. Idempotente: só marca quem ainda
-- não tem marca, e o CHECK novo vale para essas linhas (sem institution_id).
UPDATE "hub"."spaces"
SET "wall_kind" = 'criadores'
WHERE "wall_kind" IS NULL
  AND (
    ("slug" = 'mural-dos-criadores' AND "audience" = 'kids')
    OR ("slug" = 'mural-dos-criadores-adulto' AND "audience" = 'adult')
  );
