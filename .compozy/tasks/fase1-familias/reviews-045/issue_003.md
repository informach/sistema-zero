---
status: resolved
file: packages/funnel/src/server/checkout-components.ts
severity: high
author: codex
provider_ref: 20e404b01-commercial-review
---

# Recusa inicial deve bloquear avulsos também na retomada

Outcome refused não fica persistido; assinatura vira dispatched. Repetir checkout pula essa assinatura e cobra os avulsos antes da recuperação paga. Persistir o impedimento recuperável e liberá-lo apenas com fonte canônica; não cancelar assinatura que pode recuperar. Provar retry antes do primeiro pagamento recuperado.

Corrigido pela coordenadora: initial_outcome fica gravado no despacho. Uma
assinatura dispatched com refused ou NULL legado bloqueia os avulsos até a
confirmação financeira; o pagamento recuperado permite continuar sem cancelar
a assinatura. Migration oficial Funnel0028, somente campos/CHECK próprios.
RED reproduziu cobrança avulsa no retry imediato; GREEN SQL34/231 inclui esse
retry antes da recuperação e a entrega posterior. Revisão independente final
somente leitura não encontrou novo bloqueio. Não é aceite da P1-05.

