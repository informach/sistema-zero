---
status: resolved
file: packages/hub/src/infrastructure/persistence/drizzle/thread.repository.ts
line: 1148
severity: medium
author: claude-code
provider_ref:
---

# Issue 006: Aprovação e troca de mural têm ordem inversa de locks

## Review Comment

Move trava thread→comments; setCommentStatus trava comment→thread. Disputa forma ciclo PostgreSQL40P01. Unificar ordem de lock nas operações envolvidas, com ensaio de duas conexões/barreiras sem sleeps probabilísticos.

## Triage

- Decision: `VALID`
- Notes: causa verificada no código e nos contratos; escrever reprodução antes de alterar a implementação. Correções limitadas à raiz do achado e suas integrações/testes. Sem commit/push automático.

## Solução e provas

- O principal comprovou `40P01` em PostgreSQL real na base `becc5f75f6099e5795555d1204afce04ca7bf6c6`; log `root/.tmp/review-19-lotes/testes/red-004-006.log`.
- `lockContentThread` centraliza conta/reserva → post; as mutações de comentário tomam o pai antes do comentário e dos contadores. Troca toma comentários antes das reações. Criação/edição, status, recursos e interações usam essa ordem; não há retry que esconda o deadlock.
- Teste006 usa duas conexões reais e trigger de barreira exclusivo no banco `hub_review_*`, liberado após observar os waits reais em `pg_stat_activity`. Não há sleep probabilístico ou hook no código produtivo.
- Implementação preparada; verde PostgreSQL pendente do principal. Nenhum teste pesado ou leve executado pelo revisor nesta correção; status permanece `valid`.


## Verificação da sessão raiz

Correção validada em testes focados e PostgreSQL real; logs finais e regressões descritos no relatório da revisão. Compilação e validação global permanecem com o CI canônico.
