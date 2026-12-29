---
status: resolved
file: packages/payments/src/infrastructure/persistence/drizzle/credit-application.repository.ts
severity: medium
author: codex
provider_ref: p105-credit-ledger
---

# Referência de emissão não pode aceitar outro valor silenciosamente

O ON CONFLICT DO NOTHING tratava emissão da mesma referência com outro valor
como sucesso. A referência identifica a operação financeira, portanto o payload
divergente deve conflitar. Agora a emissão consulta e compara sob a trava da
conta, aceita o mesmo valor e rejeita mudança. O índice único continua em vigor.

RED específico: esperado conflito, recebido sucesso. GREEN5/19 inclui repetição
legítima com outro horário e saldo conservado. Revisão independente sem residual.
