---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/schema.ts
line: 4929
severity: medium
author: claude-code
provider_ref: a964ba5c7
---

# Issue001: CHECK de continuidade permite trabalho sem discriminante

Resolvido pela0200 oficial gerada por db:generate, sem alterar0198/0199.
Condição objeto+kind IS TRUE. SQLreal RED0/2→GREEN20/93 inclui negativos{},
JSONnull e kind desconhecido. Revisão independente confirmou snapshot e journal.

## Review Comment

Na entrega aditiva inicial P1-03, o CHECK compara work->>'kind', mas work={} ou
JSON null torna a comparação SQL NULL. CHECK aceita UNKNOWN. Exigir objeto e
que a condição completa seja explicitamente verdadeira, incluindo kind presente.
Provar rejeição desses dois inputs com SQL real antes do fechamento da P1-03.

## Triage

- Decision: VALID
- Notes: Revisão da entrega inicial, ainda sem serviço usando a tabela. Schema
  e SQL0198 publicados são imutáveis: corrigir por avanço coordenado com a
  frente proprietária. Não representa bypass HTTP comprovado nem etapa fechada.
