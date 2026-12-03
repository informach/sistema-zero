---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/refresh-token.repository.ts
line: 34
severity: high
author: claude-code
provider_ref:
---

# Issue002: aggregate antigo permite emitir credenciais após bloqueio adulto

## Review Comment

AuthTokenService pode receber um usuário ativo lido antes da confirmação. O
repositório create de refresh não conferia usuário/cerca atuais nem serializava
com remoção. A emissão posterior criava família/token mesmo com adulto bloqueado.
A persistência de credenciais deve conferir a conta atual sob a mesma trava da
remoção, antes de qualquer INSERT; snapshot da aplicação não é autoridade atual.

## Triage

- Decision: VALID
- Notes: REDSQL0pass/1fail com usuário lido antes do bloqueio. Agora advisory
  profile:user→users row SHARE→estado ativo/ausência de intenção, V2ledger e
  recibo terminal antes de persistir família/token. False é tratado pelo serviço
  existente como InvalidRefreshToken, sem ocultar erro SQL. GREEN1/4 inclui
  emissão normal anterior, recusa após confirmação, recusa mesmo após status
  restaurado apenas na fixture e nenhuma família nova. Logs
  adult-removal-confirmation-token-{red,green}.log na pasta de evidências.
