---
status: resolved
file: packages/members/src/application/commerce/fulfill-purchased-components.service.ts
severity: high
author: codex
provider_ref: p105-320cfa2dc-fff917c90
---

# Renovação futura não pode retirar cobertura vigente

Nova geração é aplicada como revisão substitutiva da mesma fonte. O repositório geral revoga grants anteriores imediatamente, embora os novos comecem apenas no próximo mês. Cliente que paga cedo perde o período ainda comprado.

Provar em SQL acesso em dezembro, no limite de janeiro e no período renovado. Corrigir a projeção comercial mantendo cobertura financiada existente e os trechos futuros, sem desativar revogação/segurança geral. O teste atual verifica grants novos, não a permanência do acesso antigo. Correção é da coordenadora.

Fonte de aceite: proposta comercialv7, técnicav1.5 e recorte P1-05. Revisão inicial somente leitura; provas executadas pela coordenadora apenas onde explicitadas. Não é aceite de toda P1-05.


## Resolução verificada

Corrigido pela coordenadora no repositório transacional PurchaseFulfillment,
com comando integral/recibo durável e cobertura adquirida. RED SQL6/5;
GREEN final78/351 em três arquivos SQL reais. Revisão independente final limpa.
Detalhes e limites: docs/implantacao/fase-1/ajustes-entrega-comercial.md.
Etapa P1-05 permanece aberta, inclusive dependências reais de identidade.
