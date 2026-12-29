---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/family-admission.repository.ts
line: 560
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Reconhecer replay da troca após o perfil ficar pronto

## Review Comment

Exigir perfil pending antes de consultar o ledger fazia a repetição da troca
falhar caso o worker já tivesse admitido a sucessora depois de uma resposta
perdida. O mesmo comando deveria recuperar seu resultado atual.

## Triage

- Decision: `FIXED`
- Notes: Depois de validar SID/guarda/custódia atuais, consultar replay antes
  de exigir pending para comando novo. RED0/2 conjunto e GREEN SQL35/151, com
  troca→admissão→repetição e sessão/guarda/membership revogadas. Revisão
  independente confirmou sem achado adicional.
