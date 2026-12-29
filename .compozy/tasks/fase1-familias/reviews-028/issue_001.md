---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/conversation-history-backup.repository.ts
line: 121
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Intenção infantil ausente não invalida cópia nova

## Review Comment

A comparação da intenção só recusava requestId diferente quando as fontes
histórica e atual continham creation. Uma fonte atual com creation:null
conseguia criar imagem nova sob revisão que ainda afirmava a intenção R. A
cópia deve exigir que o objeto nullable da intenção infantil corresponda ao
examinado na revisão. Uma mudança requer nova revisão explícita; não afeta
replay de uma cópia anteriormente aceita.

## Triage

- Decision: `VALID`
- Notes: reproduzido SQLRED0/2 junto ao issue002; ausência foi aceita e devolveu
  sucesso. Comparação nullable completa agora inclui presença, IDs, origem e
  timestamp, somente no namespace infantil. O teste também comprova avanço após
  nova revisão explícita. Foco final12/45 verde. Logs em
  D:/sistema-zero-review-fase1-20261129-evidencias/conversation-history-backup-review-red.log
  e conversation-history-backup-final-focused.log. Confirmação independente final.
