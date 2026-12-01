---
status: pending
file: packages/members/src/application/commerce/fulfill-purchased-components.service.ts
severity: medium
author: codex
provider_ref: p105-320cfa2dc-fff917c90
---

# Recibo precisa vincular snapshot e comando comercial completos

Ledger recebe somente a projeção de direitos. Mesmo nonce com outro snapshotSha256, termos/aceite/aquisição pode retornar sucesso se gerar grants iguais. A correlação componentId===component.id já foi corrigida na issue001; falta vincular todo o comando e conservar recibo durável.

Teste real deve repetir com snapshot/termos alterados, exigir409 sem efeito e preservar o recibo original em replay legítimo. Não usar versão/capacidade atuais como recibo histórico. Correção é da coordenadora.

Fonte de aceite: proposta comercialv7, técnicav1.5 e recorte P1-05. Revisão inicial somente leitura; provas executadas pela coordenadora apenas onde explicitadas. Não é aceite de toda P1-05.

