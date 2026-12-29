---
status: resolved
file: packages/funnel/src/server/family-order/store.ts
severity: medium
author: codex
provider_ref: 20e404b01-commercial-review
---

# Snapshot inválido bloqueia antes de qualquer efeito financeiro

Hash inválido só leva revisão depois de algum financiamento. Snapshot adulterado antes do dispatch continua awaiting_payment e o avulso pode ser cobrado. Conferir snapshot canônico antes de reserva/dispatch; provar ausência de chamadas financeiras ao retomar pedido adulterado sem pagamento.

Corrigido pela coordenadora: settle sempre registra a revisão do snapshot
inválido e snapshot_invalid_at; settleCredit bloqueia antes de reservar/aplicar
e beginDispatch reconfere sob a trava do pedido, sem HTTP dentro da transação.
creditDue não recoloca um snapshot já marcado na fila financeira. Migration
oficial Funnel0028, aditiva e nullable. RED reproduziu cobrança indevida com
snapshot alterado antes do primeiro despacho; GREEN SQL34/231 prova ausência
de chamadas financeiras e de aplicação de crédito. Revisão independente final
somente leitura não encontrou novo bloqueio. Não é aceite da P1-05.

Fortalecido o hash: conferir JSON persistido, não a projeção após trim do
schema. RED aceitou texto adulterado por whitespace; GREEN14/75 de regras/
contrato e SQL34/240 incluem essa alteração. Ordem de chaves JSONB continua
canônica; arrays/textos não são normalizados antes da comparação. Review
independente final limpo também deste delta.

