---
status: pending
file: packages/members/src/application/commerce/fulfill-purchased-components.service.ts
severity: medium
author: codex
provider_ref: p105-320cfa2dc-fff917c90
---

# Nonce de seleção deve representar a lista inteira

selectProfiles gera apenas nonces derivados por perfil. O+[A] seguido de O+[A,B] reaproveitaA e acrescentaB sob o mesmo nonce do comando público.

Persistir hash do comando integral e recibo da seleção. Provar lista alterada retornando409, com replay legítimo estável após outras operações. Correção é da coordenadora.

Fonte de aceite: proposta comercialv7, técnicav1.5 e recorte P1-05. Revisão inicial somente leitura; provas executadas pela coordenadora apenas onde explicitadas. Não é aceite de toda P1-05.

