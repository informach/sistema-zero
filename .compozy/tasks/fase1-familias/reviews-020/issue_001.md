---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/family-admission.repository.ts
line: 680
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Cancelar needs_action precisa encerrar o job

## Review Comment

Depois da compensação automática, cancelar needs_action registrava recibo e
auditoria sem transição. O responsável recebia sucesso enquanto a pendência
permanecia aberta.

## Triage

- Decision: `FIXED`
- Notes: Encerra tentativa e job na mesma transação, preservando perfil e a
  compensação já confirmada. Não repete RPC. RED0/2 no conjunto, GREEN SQL35/151,
  incluindo replay e contagem de cancelamentos. Revisão independente confirmou.
