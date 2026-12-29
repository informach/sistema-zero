# Corte geral do Hub por sujeito — plano de implementação

> Execução inline autorizada pela coordenação, com revisão independente e SQL serial. Não criar agentes, commits ou deploys nesta unidade.

**Goal:** todas as interações gerais do Hub distinguem conta adulta e perfil infantil, preservam origem e geração factual e não recriam dados adultos após a cerca terminal.

**Architecture:** a fonte Auth atual produz contexto privado selado antes do banco. Serviços conservam esse contexto até repositórios, que tomam a barreira do sujeito antes do conteúdo e verificam a janela original até o efeito e retorno. Bindings gerais são separados dos bindings de publicação 0031; decisões de moderação e seus efeitos posteriores têm aceite durável atômico, sem SID/JWT nos dados persistidos.

**Tech Stack:** TypeScript, Elysia, Zod, Drizzle, PostgreSQL e BFF Next.js existente.

**Spec:** `docs/implantacao/fase-1/corte-escritores-remocao.md`, `2026-12-02-fonte-identidade-atual-hub.md`, `2026-12-02-identidade-publicacao-hub.md` e desenho aprovado pela coordenação em 03/12.

## Restrições e fronteiras

- Sem fallback por UUID, audiência, papel atual, conta autorizadora ou conta financeira. Criança mantém P/A/geração, autorizador B e financeiro C separados.
- Fonte de identidade não concede licença ou vínculo institucional. Conservar políticas comerciais atuais; prova atual do recurso não pode ampliar a janela original.
- Root possui publicação/showcase/reservas/binding0031, retention/purge/cleanup/R2 e workers de publicação. Não editar esses métodos ou 0031.
- Root possui atualização da fonte financeira V2 e ponte adulto/pais; sessão parental não abre Hub por fallback. Recados parentais permanecem Members.
- Reserva 0032 somente para DDL geral, gerada oficialmente com `bun run db:generate`. Sem DML/backfill ou edição de SQL/snapshot/journal gerado.
- Legado público pode continuar público sanitizado; legado sem prova não concede propriedade, acesso a pendentes, recompensa, recurso ou mídia privada. Ban legado ambíguo bloqueia a decisão correspondente com classificação explícita, nunca some silenciosamente.
- Não ativar DI parcial. Os consumidores finais de outbox são integrados por Root; a unidade entrega contrato e persistência aceitos, não afirma worker final implementado.

## Modelo persistido e locks

1. `general_content_subjects`: PK(tipoAlvo,idAlvo), identidade discriminada, criador histórico, geração infantil UTC6, aceite e impressão; tipos thread/comment/attachment/report/appeal. Não inventar curso. Para thread showcase, ler binding0031; se dois bindings existirem, exigir equivalência factual ou recusar.
2. `reactions`/`read_state`: campos de sujeito nullable somente para legado e CHECK de completude. Índice legado parcial preserva o comportamento histórico; índice nativo inclui namespace+ID nas unicidades existentes. Novos writers sempre preenchem os campos qualificados.
3. `general_moderation_seen`: PK(namespace,id), separado da PK histórica de moderation_seen. Sem dual write ou adoção por GET.
4. `mutes_bans`: alvo discriminado e geração factual nullable no legado, índices qualificados. Consultas nativas detectam alvo legado ambíguo e exigem classificação.
5. `general_moderation_decisions` e outbox: operação/transição, conteúdo, sujeito factual, ator adulto atual, versão/resultado, payload tipado e hash. Status/motivo/relatórios/recurso/auditoria/evento fazem commit ou rollback juntos. SID e prova transitória nunca são persistidos.
6. Ordem: sujeitos qualificados ordenados → studio-account/reserva existente → thread → comment → anexo/reação/estado/decisão. Cerca adulta usa `adult_removal_peer_receipts` e cerca global existente somente no ramo adult_account; criador A não cerca criança. Nunca adquirir sujeito após conteúdo.
7. Toda consulta/effect aplica orçamento restante da janela original (máximo2s/JWT), verifica depois das esperas e antes/depois dos efeitos/retorno. SQL inesperado contendo corpo privado vira erro seguro sem query/params/cause.

## Tarefa 1 — reproduções SQL do namespace e cerca

**Files:** novo `packages/hub/tests/db/general-subjects.test.ts` e helper de banco GUID/provas privadas declaradas.

- [ ] Escrever cenários adultoA/perfilP=A para reação, visto, autoria e anexo pendente; provar que a base antiga mistura ou não cerca o efeito.
- [ ] Rodar RED em janela serial com banco loopback GUID criado e eliminado pelo harness, migrations oficiais de zero.
- [ ] Provar writer nas duas ordens da cerca, prazo expirado sob lock e rollback sem órfão com barreiras SQL/pg_blocking_pids, sem sleeps probabilísticos.

## Tarefa 2 — persistência geral e contrato do contexto

**Files:** `hub/src/domain/identity/hub-general-context.ts`, `domain/ports/{thread,reaction,read-state,attachment,moderation}-repository.port.ts`, modelos thread/attachment, helper drizzle de contexto/binding geral, schema e migração0032.

- [ ] Definir contexto que carrega `HubActorIdentityContext` selado e sujeito esperado do dado; parsing/cópia antes do primeiro await, sem booleano de bypass.
- [ ] Validar origem e janela ao entrar no SQL; primitivas compartilham trava/barreira com purga Root.
- [ ] Gerar DDL oficial após confirmar schema/journal0031 estáveis. Conferir somente mudanças pretendidas e migrate completo fresco.
- [ ] Implementar create/read/edit/list próprios e relações parent/reply/anexo sem atribuição pelo ID cru. Queries de propriedade, mine, pending, reactedByMe e unread usam sujeito completo antes do limite.
- [ ] Rodar GREEN das reproduções e regressões SQL dirigidas, incluindo preservação de comentários movidos/motivos.

## Tarefa 3 — serviços e moderação coesos

**Files:** serviços threads/reactions/read-state/read-community/attachments/moderation/report/feedback, routes correspondentes e dtos; regiões gerais ThreadRepository e quatro repos.

- [ ] Resolver fonte antes do SQL; usar papel atual (child=aluno), autorizar recurso e passar contexto ao efeito. Staff usa sessão regular própria atual, nunca apenas guardId de header.
- [ ] Manter propriedade do conteúdo e autor da ação separados; novo silenciamento exige alvo discriminado e geração factual, sem adotar alvo arbitrário por audiência.
- [ ] Tornar decisão de moderação, auditoria, motivo, fechamento de denúncias/recurso e outbox uma TX. Recibo deriva da transição realmente aceita; retry não cria novo efeito.
- [ ] Entregar contrato tipado de recompensa/recado para Root integrar o consumidor final, incluindo binding aceito, operation/transitionId e payload imutável; sem recapturar Study histórico.
- [ ] Provar HTTP protocolos atuais, sem restauração de escritores legados ou perda de ações existentes.

## Tarefa 4 — projeção, BFF e integração única

**Files:** `public-author-identities.ts`, mappers thread/moderation, `member-shell/src/routes/hub.ts`, `lib/hub-redact.ts`, tipos/transporte e regiões gerais composition/server/auth/error-handler.

- [ ] Remover propriedade/"Você" por UUID cru. Projetar propriedade qualificada no servidor e enriquecer avatar/perfil somente no namespace comprovado, sem expor criador/pagador/provas.
- [ ] Metadata de anexo e vínculo são qualificados; GET preserva janela original até o signer BFF. PUT tardio e compensação R2 ficam no protocolo Root, não são declarados encerrados pela metadata.
- [ ] Integrar fonte real apenas quando SQL/serviços/projeção estiverem completos. Sem rota ativa que volte ao caminho antigo na ausência de configuração.
- [ ] Rodar provas focais UI/BFF/HTTP e probe Auth+Hub real com identidade A/P/B/C e papel revogado; SQL serial.

## Evidências e gate

Comandos focais: `bun test tests/db/general-subjects.test.ts` (Hub, URL própria), `bun test tests/integration/{threads,reactions,attachments,moderation,moderation-feedback}.test.ts` em arquivos individuais e testes BFF específicos. Não executar build, typecheck ou suítes globais localmente. Cada fase registra RED/GREEN e limita o que a prova demonstra; dublê HTTP não é Auth real.

Aceite desta unidade exige revisão independente do diff, DDL fresco e matriz: namespaces iguais; origemA/autorizadorB; cerca nas duas ordens; deadline/relógio; classificação explícita; mudança de canal; anexo concorrente; decisão/outbox/replay/crash; projeção sem identidade de outro namespace. Não encerra Hub/P1-02 antes dos consumidores finais, R2, retenção e gates remotos coordenados por Root.
