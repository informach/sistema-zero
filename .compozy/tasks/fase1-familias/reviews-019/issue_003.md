---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/schema.ts
line: 4240
severity: medium
author: claude-code
provider_ref:
---

# Issue 003: CHECK deve recusar conclusão com versão nula

## Review Comment

O segundo ramo comparava versão>=1 sem exigir não nulo. VersãoNULL com conclusão
presente produzia UNKNOWN, aceito pelo CHECK do PostgreSQL.

## Triage

- Decision: `FIXED`
- Notes: Ramo de sucesso exige versão não nula explicitamente. RED0/1 em
  canonical-materialization-null-check-red.log; GREEN final14/60. Rascunho0186
  retirado pelo CLI oficial antes de gerar0186_third_fabian_cortez. Nenhuma
  migração publicada alterada.
