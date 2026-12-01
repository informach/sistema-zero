---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/system-team-broadcast-counts.ts
line: 27
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Registro SQL usa interface sem compatibilidade com Record

## Review Comment

O `tx.execute` exige `Record<string,unknown>`. A interseção de uma interface
aberta `SystemTeamBroadcastCounts` com `broadcastId` não possui a assinatura
implícita de um objeto fechado e falha com TS2344 no CI. Declarar o DTO de
contagens como type de objeto conserva exatamente seus campos numéricos e
permite o row mapping sem cast ou índice genérico que enfraqueça o contrato.

## Triage

- Decision: `VALID`
- Notes: Alterado o DTO para type de objeto com os mesmos cinco campos. SQL26/106 aprovado; Lane aprendizagem corrigida aprovada46668177516; SQL46668177226 aprovado. Interfaces ainda em execução; não é aprovação geral presumida.
