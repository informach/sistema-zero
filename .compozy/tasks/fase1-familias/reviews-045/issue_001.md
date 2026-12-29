---
status: resolved
file: packages/payments/src/infrastructure/persistence/drizzle/idempotency.store.ts
severity: high
author: codex
provider_ref: 20e404b01-commercial-review
---

# Execução financeira incerta não pode ser reciclada por TTL

IN_FLIGHT expira em60s e COMPLETED em24h. O serviço normal de assinatura/pagamento pode repetir POST não idempotente antes de consultar agregado durável. Perder resposta entre provedor e persistência permite cobrar novamente com a mesma chave. Criar cerca durável antes do efeito; UNKNOWN exige reconciliação e não nova criação. Preservar hash/identidade/recibo também após cleanup. Provar perda de resposta e expiração com agregado persistido.

Achado confirmado por revisão independente de código; reprodução adversarial ainda a executar pela root. Todos os ajustes pertencem à coordenadora. Não é aceite da P1-05.

## Resolução verificada

Claim durável no ledger existente antes do processamento; apenas unstarted
expira. NULL legado e recibos concluídos são preservados. Histórico sem recibo
bloqueia recriação sem inventar hash. Migration oficial0032 de coluna/CHECK.
RED aplicação6/2→GREEN56/162 e regressão30/87; SQL9/38 com serviço real,
ledger real e provedores de teste que criam e perdem ACK, para pagamento e
assinatura. Revisão independente sem residual. Guia cerca-execucao-financeira.md.
Operação completa de reconciliação e outras issues045 permanecem abertas.

