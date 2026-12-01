---
status: pending
file: packages/funnel/src/server/checkout-components.ts
severity: high
author: codex
provider_ref: 20e404b01-commercial-review
---

# Recusa inicial deve bloquear avulsos também na retomada

Outcome refused não fica persistido; assinatura vira dispatched. Repetir checkout pula essa assinatura e cobra os avulsos antes da recuperação paga. Persistir o impedimento recuperável e liberá-lo apenas com fonte canônica; não cancelar assinatura que pode recuperar. Provar retry antes do primeiro pagamento recuperado.

Achado confirmado por revisão independente de código; reprodução adversarial ainda a executar pela root. Todos os ajustes pertencem à coordenadora. Não é aceite da P1-05.

