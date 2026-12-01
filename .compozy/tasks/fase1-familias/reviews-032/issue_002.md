---
status: pending
file: packages/members/src/infrastructure/persistence/drizzle/system-team-broadcast.repository.ts
line: 232
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Resumo declara recipients duas vezes

## Review Comment

Após compartilhar as contagens, o resultado da prévia define `recipients` pelo
manifesto e depois espalha o DTO que já contém esse campo. O CI reprova com
TS2783. A contagem deve vir somente da agregação compartilhada, no mesmo
snapshot readonly do manifesto, evitando sobrescrita implícita.

## Triage

- Decision: `VALID`
- Notes: Removida a declaração duplicada; agregação compartilhada conserva a contagem real. SQL26/106 aprovado; checagem de tipos corrigida aguardando GitHub.
