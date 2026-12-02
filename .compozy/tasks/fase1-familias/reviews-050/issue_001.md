---
status: resolved
file: packages/members/scripts/journal-historical-lineage.ts
line: 90
severity: medium
author: codex
provider_ref: members-historical-journal-default-structure
---

# Preservar agrupamento na prova do default

Remover todos os parênteses fazia o default esperado e uma concatenação fora
do md5 produzirem a mesma string. Substituído por comparação integral da
representação canônica comprovada. RED SQL reproduziu a aprovação indevida;
GREEN5/26 inclui esse caso negativo e a cadeia pendente idempotente.
Unidades de classificação também recusam a expressão divergente. Revisão final
independente sem residual identificado; imagem/qualificação real pendentes.
