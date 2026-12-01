---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/conversation-history-backup.repository.ts
line: 121
severity: medium
author: claude-code
provider_ref:
---

# Issue 003: Backup adulto depende de intenção de perfil infantil

## Review Comment

A comparação da intenção, inclusive sua forma antiga parcial, era aplicada
também quando a revisão escolhia adult_account. Se conta e perfil tinham UUID
igual, arquivar a criança ou remover sua intenção impedia copiar a conversa
adulta. Isso mistura fatos de dois namespaces. Aplicar a conferência de intenção
somente ao perfil infantil escolhido explicitamente pela revisão.

## Triage

- Decision: `VALID`
- Notes: SQLRED0/1 comprovou BackupConflict para conta adulta ativa após arquivar
  somente o perfil coexistente e remover sua intenção. A condição agora usa o
  kind da revisão. GREEN12/45 confirma a cópia adulta sem materializar criança
  e conserva a recusa infantil dos casos do issue001. Log
  conversation-history-backup-namespace-red.log na pasta de evidências.
  Delta confirmado pela revisão independente.
