---
status: pending
file: packages/members/src/infrastructure/persistence/drizzle/scholarship.repository.ts
line: 399
severity: high
author: codex
provider_ref: p109-authority-and-clock-after-locks
---

# Proteger autorização e relógio durante a transação

O serviço autoriza e chama window.assertCurrent antes do SQL, mas o repositório
recebe só actorUserId/now. Espera por locks pode ultrapassar o prazo e ainda
gravar concessão/fonte/orçamento. Revogação usa o mesmo instante anterior à
espera para devolver reserva de período que pode já ter começado. Replays que
retornam imediatamente também precisam respeitar a janela de leitura atual.

Reutilizar a cerca transacional dos direitos administrativos, sem pôr sessão ou
deadline no hash histórico. Validar antes do commit e calcular classificação
temporal com relógio atual depois das travas. Provar bloqueio real no Postgres,
expiração da autorização e rollback integral; provar limite do período.
Revisão estática confirmada; reprodução SQL e correção ainda pendentes.
