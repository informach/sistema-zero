---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/migrations/0038_chief_kylun.sql
line: 1
severity: high
author: claude-code
provider_ref:
---

# Issue 002: Evitar índices transacionais em tabelas ativas

## Review Comment

O rascunho anterior criava índices comuns em study_devices e study_grants existentes, contrariando packages/auth/CLAUDE.md:809–816 e migration-safety. O migrator transacional pode bloquear escritas; trocar apenas o escritor não corrige essa implantação.

## Triage

- Decision: `VALID`
- Notes: Arquivo terminal separado dispensa trocar o índice atual. Migração final0038_chief_kylun foi regenerada oficialmente e cria índices somente na tabela nova study_grant_history. Rascunhos inéditos foram arquivados e removidos pelo CLI oficial, sem editar SQL/snapshot/journal à mão ou alterar0037. check:migrations e drizzle-kit check aprovados. Revisão independente confirmou SQL/schema/snapshot. Índices adicionais futuros em tabela ativa seguem o procedimento operacional concorrente; não houve waiver do guard.
