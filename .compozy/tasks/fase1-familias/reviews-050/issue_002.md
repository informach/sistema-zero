---
status: resolved
file: packages/members/scripts/journal-historical-facts.ts
line: 42
severity: medium
author: codex
provider_ref: members-historical-journal-privilege-filter
---

# Ausência de coluna não pode depender do privilégio sobre a tabela

information_schema oculta colunas conforme privilégios. Um papel que lê as
duas tabelas positivas e o journal, mas não lesson_structures, poderia ocultar
support_block_ids ainda existente e obter aprovação falsa. Reader usa agora
pg_catalog com schema, tipo de relação e attisdropped explícitos, no mesmo
snapshot readonly do journal. SQL real com papel restrito reproduziu RED;
GREEN5/26 confirma a recusa. Revisão independente final sem novo residual.
Nenhum privilégio ou dado de staging foi alterado nessa prova.
