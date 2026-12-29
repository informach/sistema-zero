---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/profile.repository.ts
line: 67
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Extração do mapper deixou leitores com referência removida

## Review Comment

A revisão independente encontrou quatro `rows.map(fromRow)` depois da extração do mapper e uma referência a `Row` removida na criação. Os leitores por conta e por IDs têm consumidores atuais, inclusive internos e administrativos; a falha não se restringe ao fluxo novo.

## Triage

- Decision: `FIXED`
- Notes: Todos os leitores usam o mapper importado. A criação confere a linha retornada pelo INSERT e dispensa a asserção de tipo. Um caso SQL real atravessa os quatro leitores. RED reproduziu ReferenceError; GREEN passou com os leitores e o caso HTTP do segundo achado. Regressão completa169/752 aprovada. Nenhuma dispensa de teste de tipos remoto.
