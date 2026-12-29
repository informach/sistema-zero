# Jogos no relatório semanal — repasse da unidade

Estado: congelada para revisão/integração Root, com manifesto e hashes. Sem DI/env, DDL, produção, envio ou concessão de licença.

## Integração Root

- Core: `@sistemazero/core/parent-report-delivery/games` e `@sistemazero/core/hub-subject-report/weekly-parent` (dois exports parciais; não substituir outros exports WIP).
- Auth: `new ParentReportGamesService(existingParentReportDeliveryRepository, clock)` e `parentReportGamesRoutes({service, internalToken})`. Rota POST `/auth/internal/parent-report-games-authorization`, somente token configurado + consumidor `hub-parent-report`, sem headers humanos/query. A façade chama `authorize` existente: não duplica elegibilidade nem consulta por criança.
- Hub: factory opcional `createWeeklyParentReportGames({db,authBaseUrl,authInternalToken,parentReportHmacSecret,toleranceSeconds,clock})`; usar seu resultado em `weeklyParentReportGamesRoutes`. POST direto `/hub/internal/weekly-parent-report-games`, sem rota de Gateway/browser. Root configura `MEMBERS_PARENT_REPORT_HMAC_SECRET` por referência `Members.MEMBERS_HMAC_SECRET`; nenhum fallback para o webhook global.
- Members deve construir scope mínimo removendo `name` de cada filho da fonte atual. O pedido tem purpose `weekly_parent_report_games_v1`, consumer `members`, operationId, scope `{guardian,children,weekKey,report}`, window original e pages `{profileId,after,limit}` para TODOS os filhos na mesma ordem.
- O consumidor confere eco integral/hash e conserva o menor prazo original/Hub até o retorno/aceite; nunca renova a prova anterior. Validar `canonicalWeeklyParentReportGamesResponse` com SHA256. Hash é integridade/correlação do transporte privado, não substitui HMAC ou Auth.
- Resultado por filho: subject infantil com origem e geração UTC6, kind showcase, legacyState known/classification_pending, items, nextCursor e hasMore. Limite1–100 é página, sem total de inventário. Legado pendente e páginas adicionais devem ser informados no resumo, sem traduzir falha para zero jogos. Período é `[from, observedAt)` com precisão de até microssegundos.
- Root mantém builder, reconstrução/requalificação no aceite, transporte Members, cron, configuração/DI e prova real integrada. Não reutilizar os frames com ParentSID/Study/operator falsos da união interativa.

## Implementação e limites

Auth devolve só a coorte mínima, sem email/nomes, após comparar geração do guardião e todas as tuplas atuais (identidade, origem histórica, geração, authorizationVersion e basis). Não aplica a cerca do criador A à criança. O Hub verifica a cerca de B e lê todos os filhos em uma única TX RR somente leitura, com timeout SQL restante; filtros e projeção de showcase são compartilhados com a consulta interativa. A qualificação dos bindings ocorre antes da paginação. Não há truncamento global de candidatos; tempo/volume excessivo falha como indisponível.

Os callbacks opcionais `beforeSql` em `projectGeneralSubjects` e `assertLearningSubjectOpen` preservam os defaults dos callers existentes; o batch os fornece antes de cada consulta. Fonte Auth indisponível é503, recusa factual é403 no Hub. Os caminhos são exatos, rejeitam query e headers humanos e têm no-store antes do parse. Alias de barra final é404.

## Provas disponíveis

- Core: RED de conteúdo fora de período1/1→GREEN; RED de microssegundos3pass/1fail→GREEN5/17. O RED SQL0pass/1fail foi separado; corrigidos apenas os dois parâmetros ISO ::timestamptz da consulta extraída, sem mudar filtros/projeção. Inclui coorte/namespace/geração, cursores, ordem, período, entradas inválidas e corpo máximo de100filhos com cursores abaixo64KiB.
- Auth unit/HTTP e regressão antiga:7/34. Fonte desta suíte é dublê declarado.
- Hub unit/HTTP e regressão authority:11/55. Fonte desta suíte é dublê declarado.
- Auth SQL/HTTP reais:11/50; inclui os2 casos novos com A/C removidos, B atual e P=B, coorte integral, geração divergente e revogação. Primeiro10/1 era fixture de revogação sem endsAt exigido por CHECK; corrigida sem mudar produto.
- Hub SQL real final:12/33 (6 novos+6 regressões), incluindo adulto e criança de UUID igual, geração divergente, A encerrado preservando P, B encerrado negado, instituição excluída, legado pendente, cursor UTC6, expiração durante SELECT bloqueado, fotografia RR comum sob publicação concorrente, limite semiaberto com microssegundos e timeout real≈2s. Migrações oficiais em GUID próprio e cleanup concluído.
- HTTP inicial com hostname curto `hub` falhou no roteador do harness; trocado por `hub.test`. O RED de alias que retornava200 é separado, com GREEN2/20 depois da guarda exata. Não atribuir os404 iniciais ao produto.
- Sem typecheck/build/browser local ou qualificação remota nesta unidade. Root informou prova TCP real Auth/Members/Hub/Gateway/Messaging/PG1/9 (jogo factual, ACK perdido e Message/outbox únicos), sem SMTP. Não foi executada por esta unidade nem é aceite de P1-02.

## Publicação conjunta

Os dois leafs/exports Core devem acompanhar as novas fontes Auth/Hub. Auth precisa estar disponível/configurado antes de habilitar o consumidor Hub; Hub mantém recusa na ausência de configuração. A extração compartilhada deve acompanhar ambos os readers. Os últimos dois casos do teste SQL Auth são aditivos: preservar household/coorte integral e todos os casos Root anteriores.

## Congelamento e CI

Manifesto `.tmp/weekly-parent-report-games-manifest.json`, cópias `.tmp/weekly-parent-report-games-frozen`. São22 arquivos integrais e apenas2 exports de Core/package.json. O teste SQL Auth também contém fonte Root anterior: preservar seus helpers e casos, aplicar somente os imports e2 casos finais desta unidade. Os workflows atuais já executam Auth/Hub tests/db com as URLs factuais específicas; nenhum hunk de workflow foi alterado aqui. O novo arquivo Hub depende de HUB_GENERAL_TEST_DATABASE_URL (presente nos passos SQL canônicos); sem a variável, a execução geral sem banco o pula, o que não vale como prova SQL. Nenhum teste dirigido permanece falhando; fixtures iniciais/REDs estão em logs próprios. Tipos/build globais e review final continuam com Root.
