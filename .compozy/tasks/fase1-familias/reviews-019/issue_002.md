---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/kids-journey.repository.ts
line: 840
severity: medium
author: claude-code
provider_ref:
---

# Issue 002: Vincular o nonce ao comando original de materialização

## Review Comment

A resposta devolvia operationId sem vínculo persistido ao corpo. Repetir a mesma
operação com outro perfil ou família podia produzir um novo resultado válido.

## Triage

- Decision: `FIXED`
- Notes: Ledger específico com hash completo e perfil sob lock da operação;
  persiste também enquanto seed indisponível e não sobrescreve primeiro sucesso.
  Dois testes RED e GREEN final14/60, incluindo retomada após202. Revisão
  independente confirmou. Sem novo ledger de capacidade/licença.
