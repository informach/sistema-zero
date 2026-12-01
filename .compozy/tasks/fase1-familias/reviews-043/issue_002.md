---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/family-profile-sources.reader.ts
severity: medium
author: codex
provider_ref: c16aa05ef-source-pagination
---

# Limite antes da elegibilidade escondia compra utilizável

Cem fontes confirmadas vencidas ordenadas antes da compra vigente consumiam o
limit100 e a API retornava[]. Agora SQL filtra elegibilidade antes de limit+1
e o contrato oferece paginação explícita por kind:UUID, com limite de1a100.
SQL reproduz100vencidas+1vigente e percorre páginas com UUID igual entre duas
origens. Transporte valida query/cursor. RED→GREEN6/24 e4/37; sem DDL.
