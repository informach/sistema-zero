# Handoff — corte geral do Hub por sujeito

Data: 03/12/2026. Worktree: `sistema-zero-fase1-20261129`. Unidade local para revisão independente; não constitui aceite de P1-02/046002, deploy ou ativação de worker. Não houve commit, stage, push, alteração de ambiente ou execução de suíte global nesta entrega.

## Estado e evidências finais

- SQL real `packages/hub/tests/db/general-subjects.test.ts`: **16 pass / 69 assertions**, fresh GUID, migrations oficiais Hub 0–32, teardown encerrado. Log `.tmp/hub-general-subjects-role-final.log` (2,85 s). Repetição final inclui papel atual admin/superadmin para escrita e preserva leitura de staff. As corridas observam trava real e `pg_blocking_pids`; não dependem de sleep probabilístico.
- Auth + Members + Hub reais: `packages/auth/tests/proposta/p1-02-hub-general.test.ts`, **2 pass / 35 assertions**, três bancos GUID e servidores reais. Log `.tmp/p102-hub-general-real-with-public-identities.log` (12,96 s). Mostra Study B com A removido/cercado, criação → moderação → reação → leitura → denúncia → ocultação → recurso, replay, perda factual da guarda, nickname privado, demissão superadmin→staff e licença histórica C / controles P pelo produtor publicado. C=null conhecido não herda A/B. Sem oficina falsa ou pagamento fictício.
- Protocolo, BFF e UI, 12 arquivos em processos individuais: **103 pass / 324 assertions externas**. Logs `.tmp/hub-final-<nome-do-arquivo-sem-extensão>.log`. Arquivos: Hub `integration/{threads,reactions,attachments,moderation-feedback,access-read,moderation}.test.ts`, `unit/{public-author-identities-qualified,hub-access-http.gateway}.test.ts`; MemberShell `hub-redact.test.ts`; Admin `{hub-qualified-identities,hub-route-handlers,account-id-details}.test.ts`. Os dois wrappers Admin executam seus cenários internos; não contam como prova Auth/SQL.
- Regressão do produtor Auth extraído literalmente: `bun test packages/auth/tests/integration/http-server.test.ts -t 'identidade: apelido público separado'`, **1 pass / 14 assertions**. Log `.tmp/auth-profile-batch-route-regression.log`.
- RED/GREEN auxiliar de efeito após projeção lenta: `.tmp/hub-public-identity-preflight-red.log` e `...-green.log`. Antes, o post persistia e uma consulta de nome tardia devolvia 503; agora as projeções auxiliares ocorrem antes do efeito e a janela original impede gravar após expirar. Incluído nos 12 testes finais de threads.
- Biome em 31 arquivos próprios: exit 0, sem diagnósticos, `.tmp/hub-general-biome-final.log`. Formatação não alterou as regiões reservadas de publicação/R2. Tipos globais permanecem dependentes do diagnóstico remoto coordenado por Root.

Comandos reproduzíveis (ambiente local disposable do coordenador): `bun test <arquivo>`; SQL usa `HUB_GENERAL_TEST_DATABASE_URL`; prova real usa `P102_TEST_DATABASE_URL`. O harness cria/apaga bancos GUID. Nenhum teste acessa provedor financeiro ou ambiente de produção.

## Caminho de produção e paridade dos consumidores gerais

`interfaces/http/auth.ts` preserva ator original verificado (namespace/SID/expiração) → `ResolveHubGeneralActorService` → fonte atual publicada por Root → contexto selado da operação → licença opaca qualificada → serviço → repositório qualificado. A fonte atual não é licença e não cria vínculo institucional.

| Entrada/callsite | Serviço e persistência desta unidade |
| --- | --- |
| `spaces.routes.ts` leitura de espaços/canais/minhas comunidades | `ReadCommunityService` → `AccessResolutionService` com `generalAccess` → `DrizzleGeneralThreadRepository.latestActivityByChannel` e `DrizzleReadStateRepository` qualificado |
| `threads.routes.ts` listar/ler/criar/editar tópico e comentário, próprios | `ThreadService` → `DrizzleGeneralThreadRepository`; reactions/moderation/attachments recebem o mesmo contexto original |
| `reactions.routes.ts` reação e estado de leitura | `ReactionService` / `ReadStateService` → `DrizzleReactionRepository` / `DrizzleReadStateRepository`, com namespace/origem/geração e barreira terminal adulta |
| `attachments.routes.ts` preparar metadata/GET | `AttachmentService` → `DrizzleAttachmentRepository`; metadata própria e consumo no tópico/comentário são qualificados. PUT/R2 e compensação são fronteira Root |
| `report.routes.ts` denúncia e retorno da moderação/recurso | `ReportService` / `ModerationFeedbackService` → `DrizzleGeneralModerationRepository`, com autor/reporter próprios qualificados |
| `moderation.routes.ts` filas, decisão, mutes/bans e visto | `GeneralModerationService` → repositório nativo de leitura e `DrizzleGeneralModerationDecisionRepository`; decisão, motivo, auditoria, recibo e outbox na mesma TX |

Na composição, `threadRepo = new DrizzleGeneralThreadRepository(db)` atende exclusivamente esses consumidores gerais. Sua paridade explícita cobre: `createThread`, `createComment`, `findThreadById`, `findCommentById`, `updateThread`, `updateComment`, `listByAuthor`, `listThreads`, `listComments`, `latestActivityByChannel`, `hasVisibleShowcasePlayId`. Mutadores herdados `setThreadStatus`, `setCommentStatus`, `setThreadPinned`, `setThreadLocked` recusam o caminho legado; decisões usam a primitiva transacional. Publicação/reserva herdadas não são chamadas pelos serviços gerais.

`publicationThreadRepo = new DrizzleThreadRepository(db)` está separado e é entregue apenas ao `ShowcaseService` na composição. Os cinco escritores de publicação/reserva e seus workers são Root; eles **não recebem `attachmentIds` gerais**, pois usam artefatos selados próprios. A unidade geral não os declara qualificados nem altera sua política R2.

O `ModerationService` antigo permanece somente na fábrica de quatro leituras, recebendo contexto atual e repositórios nativos. Não recebe o comando produtivo de decisão. Sua variante histórica best-effort está explicitamente fora das rotas nativas nos testes de compatibilidade.

## Arquivos e regiões próprias para revisão

### Domínio/aplicação

- Novos: `hub/src/domain/access/hub-operation-access.ts`, `domain/identity/hub-general-context.ts`, `domain/moderation/general-moderation-decision.ts`, `domain/ports/{general-moderation-decision-repository,hub-moderation-target-source}.port.ts`, `application/access/{general-actor,resolve-general-actor.service}.ts`, `application/moderation/general-moderation.service.ts`.
- Alterados, regiões gerais: `application/access/access-resolution.service.ts`; serviços `threads`, `attachments`, `reactions`, `read-state`, `read-community`, `moderation/{report,feedback}`; `public-author-identities.ts`; mappers `thread-views.ts` e `moderation-views.ts`; modelos/ports thread, attachment, reaction, read-state e moderation.
- `composition-root.ts`: somente construção/DI gerais, fábrica de leitura moderadora e separação do `publicationThreadRepo`. Regiões showcase/publication/cleanup permanecem Root. `interfaces/http/auth.ts`, error-handler e rotas gerais recebem o contexto; operações estruturais de espaços/canais não são declaradas uma nova auditoria de autoridade nesta unidade.

### Persistência/DDL

- Novos em `hub/src/infrastructure/persistence/drizzle`: `general-{subject-context,thread.repository,attachment-binding,participation,content-visibility,moderation-boundary,moderation.repository,moderation-decision.repository,subject-activity.reader}.ts`, `schema-general.ts`, `content-transition.ts`.
- `reaction.repository.ts`, `read-state.repository.ts`, `attachment.repository.ts`: APIs qualificadas produtivas e unicidades por sujeito. `moderation.repository.ts`: predicado opcional de fronteira SZ aplicado antes de LIMIT/count, com nativo obrigatório. `thread.repository.ts`: apenas extração da transição de conteúdo para `content-transition.ts`; Root deve revisar equivalência literal dos predicados/travas/cleanup/reserva/sourceKey. Não atribuir à unidade geral o restante do diff compartilhado Root.
- `schema.ts`: export do schema geral. Migração **`0032_minor_sasquatch.sql`**, snapshot0032 e journal idx32 (`when=1796269464230`), gerados oficialmente. **0031 Root imutável**, zero DML/backfill por UUID/audiência. As novas tabelas são `general_content_subjects`, `general_moderation_seen`, `general_moderation_decisions`, `general_moderation_outbox`; tabelas existentes reactions/read_state/mutes_bans ganham namespace nullable legado e índices parciais/checks. FK do outbox correlaciona decisão+sujeito+ação, impedindo efeito privado sem sujeito.
- `general-subject-activity.reader.ts` é uma primitiva agregada por Snapshot explícito, não uma autorização nem transporte. Reconcilia binding geral/0031 ou lança divergência; legado não atribuído fica classification_pending. Root ainda possui os endpoints antigos `activityByAuthors` / `showcaseByAuthors`, `listsShowcaseByAuthors`, reservas e seus consumidores Members, e fornecerá propósito/autorização atuais antes de chamar a primitiva.

### Transportes, projeções e UI

- `member-shell/src/lib/hub-redact.ts`: propriedade somente `isOwn` verificado + namespace; enriquecimento e perfil público não cruzam adulto/perfil de UUID igual. `src/routes/hub.ts`: apenas hidratação de autor e GET de anexo; `src/lib/types.ts` transporta janela privada do anexo. Não alterar demais regiões compartilhadas de publicação.
- `admin/src/server/hub-moderation.ts`, `lib/hub-types.ts`, `server/hub.ts`, `app/admin/comunidade/moderacao/moderation-client.tsx`, BFFs content action e quatro restrições: alvo explícito por namespace, nonce conservado após ACK perdido, sem UUID público convertido em autoria. Backend revalida autoridade atual independentemente da escolha da UI.
- GET de anexos Admin e MemberShell conserva a janela original até antes/depois da assinatura e responde no-store. Ausência/expiração da janela não vira permissão ou novo TTL.
- `hub-moderation-target-http.gateway.ts`: fonte privada de lifecycle, redirects recusados. `hub-access` Core/gateway/port já fazem parte do produtor aditivo publicado **42d2094c4**; preservar esses arquivos publicados.

### Harness Auth: extração literal autorizada

Novo `auth/src/interfaces/http/routes/internal-profile-identities.routes.ts` contém o handler já existente de `/auth/internal/profiles/batch`: mesmo token interno, `BatchGetUsersBody`, algoritmo de ids únicos, `listActiveByIds`, DTO e ausência de regra nova. `internal.routes.ts` delega ao módulo relativo. `auth/tests/proposta/support/p102-stack.ts` monta esse produtor real e inicia Members antes do Hub para passar a URL privada real. `hub/tests/support/serve-hub-for-p102.ts` permite a configuração de teste já aprovada. Sem nova fonte Auth ou política de acesso.

## Invariantes e limites explícitos

- Sujeito discriminado + origem A + geração real; autorizador B e financeiro C não são chaves de propriedade. Perfil P=A não herda reações, vistos, pendentes, anexos ou restrições do adulto A. Cerca adulta não impede a criança cuja origem histórica A foi removida.
- Janela original monotônica e selada, máximo Auth/JWT, estreitada pelo recurso. Rechecagem após espera e antes/depois de efeito/retorno; nomes/perfis auxiliares consultados antes da escrita. Não há cache de permissão por B nem renovação local após recaptura.
- Ban legado ambíguo não é ignorado. Conteúdo público legado continua sanitizado, sem adoção de autoria. Exceção safety permite apenas ocultar/remover alvo concreto ou resolver denúncia concreta com subject=null/classification_pending. Nunca permite aprovar/restaurar, recompensa, recado privado ou restrição sem sujeito.
- SZ staff atual pode ler filas SZ; apenas admin/superadmin atuais decidem. A fila limita depois de filtrar a fronteira institucional. Institucional F2 permanece indisponível sem fonte atual apropriada; admin SZ não assume responsabilidade da escola. Não é alegado concluir portal parceiro.
- `liveMural` sem fonte factual P115/P116 permanece unavailable. Isso não anula outra licença normal positiva válida. Nenhum RPC antigo com B/userId abre acesso por oficina sem namespace.
- Outbox de moderação é um **aceite durável tipado**. Root ainda precisa integrar consumidores finais de recompensa/notificação/recado, sem tratar Auth atual como substituto do aceite. Nenhum worker final é ativado por esta entrega.
- Retenção/purga/cleanup/R2/PUT, publicação/reservas, transporte dos agregados e inventário/disposição das novas tabelas são Root. Precisam preservar criança por namespace e usar aceite/purpose próprios. Não excluir pelo criador A. A unidade geral não fecha esses gates.

A revisão independente deve considerar os deltas compartilhados por região e não publicar arquivos inteiros que também contenham WIP Root/identidade/comércio. Manifestos anteriores de Help/Broadcast/V3 continuam separados. Não houve declaração de fase inteira concluída.
