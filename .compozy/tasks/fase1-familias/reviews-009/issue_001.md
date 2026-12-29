---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/learner-profile.repository.ts
line: 102
severity: high
author: claude-code
provider_ref:
---

# Issue 001: Autoedição invertia locks da suspensão anônima

## Review Comment

A primeira versão travava o SID infantil antes do aparelho. Suspensão e troca anônimas fazem o inverso; duas transações podiam entrar em deadlock. A prova determinística usa transações PostgreSQL reais e barreiras entre os locks, sem substituir a autorização por mocks.

## Triage

- Decision: `FIXED`
- Notes: A edição lê apenas uma indicação inicial do SID, trava aparelho antes do SID, trava o grant e relê o contexto real. Alteração de aparelho/grant ou sessão encerrada recusa a edição. RED0/1 confirmou deadlock; GREEN1/5 confirmou suspensão concluída e edição recusada. Regressão SQL182/850 passou; revisão independente do bloco e da integração DI/borda sem novos achados.
