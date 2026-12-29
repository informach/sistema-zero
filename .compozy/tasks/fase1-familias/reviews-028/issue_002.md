---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/conversation-history-backup-record.ts
line: 109
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Disponibilidade usa relógio anterior à espera SQL

## Review Comment

O helper recebia Date calculada antes do SELECT FOR UPDATE. Um replay iniciado
100ms antes de expiresAt que aguardasse até 100ms depois ainda devolvia retained.
A prova administrativa de dois segundos permanecia válida, portanto o guard
não impedia o recibo incorreto. Consultar o relógio depois das consultas e locks;
o importador também deve reconferir validade até o commit.

## Triage

- Decision: `VALID`
- Notes: reproduzido em PostgreSQL com trava real e espera transactionid;
  recebido retained quando se esperava expired (RED0/2 junto ao issue001).
  Helper agora recebe callback do relógio e calcula após as duas consultas SQL.
  A asserção de retenção aceita tempo fresco para o futuro importador. Foco
  final12/45 verde; prova/lock drenados em finally. Confirmação independente final.
