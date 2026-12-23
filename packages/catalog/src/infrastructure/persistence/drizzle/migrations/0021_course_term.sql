-- Corrige as vendas avulsas, inclusive a configuração inicial de 0020.
-- A matrícula já emitida exige uma operação separada (docs/cursos-avulsos.md).
UPDATE catalog.offers o
SET access_mode = 'fixed', access_duration_value = 6, access_duration_unit = 'months',
    version = o.version + 1, updated_at = now()
FROM catalog.products p
WHERE p.id = o.product_id AND p.kind = 'course' AND o.pricing_mode = 'one_time'
  AND o.price_cents > 0 AND o.status IN ('draft', 'active')
  AND o.slug NOT IN ('cade-todo-mundo-7-dias','cade-todo-mundo-adulto-7-dias',
                     'transformando-o-vilao-em-aliado-presente')
  AND (o.access_mode, o.access_duration_value, o.access_duration_unit)
      IS DISTINCT FROM ('fixed'::catalog.access_mode, 6, 'months'::catalog.access_duration_unit);
