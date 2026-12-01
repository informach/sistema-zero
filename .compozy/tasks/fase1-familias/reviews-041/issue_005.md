---
status: pending
file: packages/members/src/application/commerce/fulfill-purchased-components.service.ts
severity: medium
author: codex
provider_ref: p105-320cfa2dc-fff917c90
---

# Seleção não pode consumir parte das vagas e devolver só erro

Laço chama allocate em transações separadas. Com uma vaga disponível, [A,B] confirmaA e devolve409 porB, sem recibo de lote ou estado parcial recuperável.

Fonte, alocações e recibo precisam de uma TX; falha integral não consomeA. Alternativa durável parcial só seria válida com estado/retomada explícitos, inexistentes hoje. Provar concorrência e rollback por falha no último efeito. Correção é da coordenadora.

Fonte de aceite: proposta comercialv7, técnicav1.5 e recorte P1-05. Revisão inicial somente leitura; provas executadas pela coordenadora apenas onde explicitadas. Não é aceite de toda P1-05.

