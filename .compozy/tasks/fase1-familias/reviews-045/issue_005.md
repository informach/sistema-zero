---
status: pending
file: packages/funnel/src/server/family-order/store.ts
severity: medium
author: codex
provider_ref: 20e404b01-commercial-review
---

# Snapshot inválido bloqueia antes de qualquer efeito financeiro

Hash inválido só leva revisão depois de algum financiamento. Snapshot adulterado antes do dispatch continua awaiting_payment e o avulso pode ser cobrado. Conferir snapshot canônico antes de reserva/dispatch; provar ausência de chamadas financeiras ao retomar pedido adulterado sem pagamento.

Achado confirmado por revisão independente de código; reprodução adversarial ainda a executar pela root. Todos os ajustes pertencem à coordenadora. Não é aceite da P1-05.

