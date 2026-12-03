---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/user-data-purge.repository.ts
line: 175
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Revalidar escopo canônico depois de esperar a quota

## Review Comment

A purga de outro login podia verificar ausência de classificação enquanto a
materialização do perfil estava em voo, esperar sua quota e apagar a projeção
recém-confirmada. Conferência anterior à espera não protege o DELETE posterior.

## Triage

- Decision: `FIXED`
- Notes: Quotas antecipadas antes de qualquer DELETE e segunda conferência após
  adquiri-las. Preservada cerca de captura antes das quotas para não inverter o
  protocolo existente. Recusa reverte também a cerca. RED0/3 no conjunto dos dois
  problemas; GREEN da disputa1/8 e final14/60. Regressores legados49/256 aprovados.
  Revisão independente confirmou a correção.
