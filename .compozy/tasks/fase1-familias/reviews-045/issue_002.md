---
status: resolved
file: packages/funnel/src/server/family-order/store.ts
severity: high
author: codex
provider_ref: 20e404b01-commercial-review
---

# Expiração não pode liberar compra tentada com resultado desconhecido

staleOrders/closeUncharged ignoram attemptedAt em pending. Uma assinatura criada com ACK perdido pode continuar ativa quando24h expiram pedido/crédito/trava familiar, permitindo nova cobrança. Corrigir junto da cerca financeira, exigindo prova de não criação/encerramento para liberar.

Achado confirmado por revisão independente de código; reprodução adversarial ainda a executar pela root. Todos os ajustes pertencem à coordenadora. Não é aceite da P1-05.

## Resolução verificada

pending+attemptedAt é incerto: staleOrders o exclui e closeUncharged repete a
guarda sob a trava do pedido, conservando crédito/família. Compõe a cerca
durável045001; não se apoia só em prazo. RED demonstrou expiração indevida;
GREEN33/226 em SQL real inclui pagamento tardio conciliado uma vez e contraparte
nunca tentada que expira e devolve crédito. Revisão independente final limpa.

