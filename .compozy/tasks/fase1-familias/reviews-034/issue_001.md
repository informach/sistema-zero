---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/adult-removal-operation.repository.ts
line: 134
severity: medium
author: claude-code
provider_ref:
---

# Issue001: TTL do caso precisa valer até o último efeito da confirmação

## Review Comment

A confirmação verificava o TTL na entrada e no instante registrado, mas o guard
final abrangia somente a sessão/janela Auth. Começar100ms antes do vencimento e
concluir o UPDATE após100ms poderia confirmar caso expirado, ainda dentro dos2s
da autoridade. O limite do caso deve restringir a janela da transação inteira.
O ACK de operação já aceita deve permanecer anterior à exigência de TTL atual.

## Triage

- Decision: VALID
- Notes: Reproduzido com PostgreSQL real e clock observado após UserUPDATE:
  RED0pass/1fail. Contexto restrictUntil limita o deadline compartilhado ao
  mínimo sessão/2s/TTL e reduz statement_timeout; guard final desfaz os três
  efeitos. GREEN1pass/4asserts, caso draft/usuário ativo/operação ausente.
  Revisão independente do delta confirma correção, sem novo achado. Logs
  adult-removal-confirmation-ttl-{red,green}.log na pasta de evidências.
