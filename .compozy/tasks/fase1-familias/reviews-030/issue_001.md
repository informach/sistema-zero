---
status: resolved
file: packages/members/tests/db/learning-storage-context.test.ts
line: 5073
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Reabertura do ensaio não espera desconexão no servidor

## Review Comment

Na regressão completa, o upgrade189→190 falhou porque openKidsJourneyTestDatabase
encontrou um backend ainda conectado depois de upgrade.close(). O driver encerra
o socket local; isso não constitui confirmação de ausência em pg_stat_activity.
As três provas com close/reopen imediato precisam observar a condição real antes
de reabrir. Não remover a guarda de reutilização, matar clientes ou repetir a
operação de migração para obter um resultado verde.

## Triage

- Decision: `VALID`
- Notes: Falha real249pass/1fail em conversation-team-inbox-sql-initial-failure.log.
  Loop isolado de100 conexões não reproduziu o timing; não se alega reprodução
  determinística original. Helper de teste valida alvo local kids_journey_*,
  consulta outro banco e espera zero clientes, deadline2s/poll condicionado10ms,
  sem terminar backends. Três provas chamam entre close e reopen; a guarda original
  continua intacta. Teste SQL determinístico mantém um cliente vivo, verifica
  recusa de open sem encerrá-lo, fecha o cliente e só então permite reabrir.
  Reabertura+upgrades3/21 e unit serviço/target5/17 aprovados. Revisão independente
  do delta sem novo achado. As três transições receberam a barreira explícita;
  regressão final251pass/0fail/1146asserts em54.40s. Unit ampliado21/79 em9arquivos.
