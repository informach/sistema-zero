---
status: pending
file: packages/payments/src/infrastructure/persistence/drizzle/idempotency.store.ts
severity: high
author: codex
provider_ref: 20e404b01-commercial-review
---

# Execução financeira incerta não pode ser reciclada por TTL

IN_FLIGHT expira em60s e COMPLETED em24h. O serviço normal de assinatura/pagamento pode repetir POST não idempotente antes de consultar agregado durável. Perder resposta entre provedor e persistência permite cobrar novamente com a mesma chave. Criar cerca durável antes do efeito; UNKNOWN exige reconciliação e não nova criação. Preservar hash/identidade/recibo também após cleanup. Provar perda de resposta e expiração com agregado persistido.

Achado confirmado por revisão independente de código; reprodução adversarial ainda a executar pela root. Todos os ajustes pertencem à coordenadora. Não é aceite da P1-05.

