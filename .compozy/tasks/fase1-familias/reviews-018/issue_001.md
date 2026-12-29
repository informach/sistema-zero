---
status: resolved
file: packages/auth/src/infrastructure/gateways/members-profile-capacity.gateway.ts
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Recuo do relógio não pode restaurar a validade do ACK

## Review Comment

O adapter lia o relógio somente após a chamada. Um recibo já vencido antes do RPC
podia voltar a parecer atual se o relógio local recuasse durante a espera. Um
relógio inválido também permitia iniciar a chamada antes de recusar o resultado.

## Triage

- Decision: `FIXED`
- Notes: Captura instante finito antes de send; recusa retorno anterior ao início,
  além de checkedAt futuro/validUntil vencido. Mantém a janela de conferência do
  produtor, sem impor um limite artificial de2s à chamada completa. Cancelamento
  histórico não ganha TTL. RED0/2 reproduziu ambos os casos; GREEN44/87 junto à
  regressão do transporte da Jornada, logs source-reservation-clock-red/green.log.
  Revisão independente confirmou a correção, sem achado remanescente nesse delta.
