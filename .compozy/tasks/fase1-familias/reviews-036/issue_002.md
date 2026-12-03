---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/schema.ts
line: 4990
severity: medium
author: claude-code
provider_ref: a964ba5c7
---

# Issue002: CHECK de revogação aceita motivo NULL

Resolvido pela0200 oficial gerada por db:generate, sem alterar0198/0199.
Motivo IS NOT NULL e condição IS TRUE. SQLreal RED0/2→GREEN20/93 inclui motivo
SQLNULL. Revisão independente confirmou somente dois CHECKs, snapshot e journal.

## Review Comment

O ramo revogado aceita revoked_at/revoked_by preenchidos e revoke_reason SQL
NULL: char_length(NULL) produz UNKNOWN, aceito pelo CHECK. Exigir motivo IS NOT
NULL no ramo e provar a combinação negativa com SQL real.

## Triage

- Decision: VALID
- Notes: Entrega inicial P1-03 apenas aditiva, sem novo serviço ativo. Corrigir
  por avanço, preservando0198 publicada e coordenando schema/journal com a frente
  proprietária; conferir novamente no review completo da etapa.
