---
status: resolved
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
Reproduzido em PostgreSQL: RED 0/1, a aprovação confirmava com prova vencida.
Corrigido com a autorização original na porta, mesma janela no helper SQL e
instante após orçamento/fonte/alocações. Revogação trava os orçamentos em ordem
antes de classificar os períodos. Replay rápido também confere o prazo.
Hash/recibo não recebem a prova. Sem DDL ou mudança na implementação P1-02.

GREEN SQL/probe/legado P1-03: 46 testes/450 asserções; contratos/HTTP: 26/106.
Inclui timeout SQL real, mudança de dia civil, expiração esperando orçamento e
fonte, renovação no limite, não devolução de período iniciado, nova autorização
para replay idêntico. Revisão independente estática sem achados. Tipos e SQL
remotos deste bloco continuam pendentes; não é aceite integrado da P1-09.
