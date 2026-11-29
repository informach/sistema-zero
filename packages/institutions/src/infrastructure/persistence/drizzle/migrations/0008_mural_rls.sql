-- O mural de cada instituição (Famílias e Escolas, lote 17), depois das colunas da 0007_mural.
-- Escrita à mão (`db:generate --custom`): o interruptor de partida e a permissão por coluna.
--
-- 1. Escola e parceira começam com o mural ligado; a clínica, desligada (regra 10: cada família
--    autoriza). As linhas novas recebem `institutionMuralDefaultOn` na criação, pelo serviço.
--    O UPDATE roda no papel da equipe: com FORCE ROW LEVEL SECURITY, um dono das tabelas que não
--    seja superusuário não vê nenhuma linha (no Railway e no CI o usuário é superusuário, e o papel
--    não muda nada). `SET ROLE` e `RESET ROLE` (não `SET LOCAL`): o migrador roda todas as
--    migrations numa transação só, e as seguintes precisam do usuário de antes.
--    Todas as instituições já nascem pendentes de sincronização (o `mural_sync_requested_at` da
--    0007 vale `now()` e o `mural_synced_at` é nulo): o primeiro ciclo depois do deploy cria os
--    murais das que estão fora de `preparando`.
-- 2. O espaço da instituição (a coordenação da clínica) liga e desliga o mural: UPDATE só nas
--    colunas do interruptor, do pedido de sincronização e do `updated_at`. O nome, a situação e o
--    tipo continuam sem permissão de escrita para o espaço (42501), e a política
--    `institutions_tenant_isolation` da 0001 já limita à própria instituição.
--    `enrollments` já tem UPDATE para o espaço desde a 0004 (a autorização da família passa por
--    ele): nada novo ali. Nenhuma tabela nova: a lista da bateria de isolamento não muda.
SET ROLE institutions_staff;
--> statement-breakpoint
UPDATE "institutions"."institutions" SET "mural_on" = true WHERE "kind" <> 'clinica' AND "mural_on" = false;
--> statement-breakpoint
RESET ROLE;
--> statement-breakpoint
GRANT UPDATE ("mural_on", "mural_sync_requested_at", "updated_at") ON "institutions"."institutions" TO institutions_tenant;
