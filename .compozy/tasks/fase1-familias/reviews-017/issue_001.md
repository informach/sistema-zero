---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/access-source-ledger.ts
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Identidades canceladas precisam ser terminais em todos os escritores

## Review Comment

Cancelamento anterior ao primeiro RPC deixa corretamente a operação original sem
recibo de reserva. Porém a cerca era consultada somente em reserve. Um escritor
comum podia reutilizar operationId ou allocationId, inclusive em outra fonte.
Além de criar alocação com ID terminal, isso fazia o replay do cancelamento original
conflitar com um hash novo no ledger.

## Triage

- Decision: `FIXED`
- Notes: replay compartilhado recusa a operação terminal; cancel consulta o recibo
  histórico sem admitir nova escrita. Alocação comum/reserva/cancel compartilham
  trava global do allocationId e a cerca terminal, inclusive entre fontes. Ordem:
  operações ordenadas→fonte→alocação. RED0/2 reproduziu ambas as reutilizações;
  GREEN39/175 e prova adicional de disputa real entre fontes1/3 passaram. A revisão
  independente confirmou os mecanismos e não identificou inversão de locks. Logs
  source-cancellation-namespace-red/green.log e source-cancellation-cross-source.log.
  Nova0185 é inédita gerada pelo CLI; sem índice ou mudança em tabela ativa.
