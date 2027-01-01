# CLAUDE.md — @sistemazero/members

## A sala do Multiplayer usa a resposta do editor para o catálogo (29/12/2026)

O aceite da MP-22 achou a sala abrindo o que o editor recusava ao perfil da equipe: a sala pulava a
conferência das extensões para todo `privileged`, e o editor só dava o catálogo inteiro à conta da
equipe (a prévia no perfil da própria conta, só na staging, veio em `72a7e5923a` e `9dc5a280a5`:
`FreeStudioAccessService` com as provas `activeTeam`/`ownsProfile`/`standing` do Auth). Agora o
`MultiplayerHostingService` não deduz o catálogo do papel: recusa `extension_locked` sempre que o
editor (`executeWithWindow`) respondeu com os blocos conquistados (`blocks` não nulo) e o projeto
usa uma extensão que eles não liberam. No Kids, só `blocks: null` (a prévia que o próprio editor
deu) abre o catálogo inteiro. A conta adulta da equipe no Família segue como antes (o papel abre o
catálogo da sala); a criança e o adulto comuns não mudam.
Testes: `tests/unit/kids-team-preview-studio.test.ts` (borda, editor e sala juntos, com e sem a
confirmação da staging) e `tests/unit/multiplayer-hosting.test.ts`. Recibo:
`docs/qa/multiplayer/PREVIA-EQUIPE-KIDS-20261229.md`.

## Estorno total revoga só o que o pagamento concedeu (decisão 5, 24/12/2026, migration 0350_silky_beast)

- **Pedido familiar V2:** `POST /members/internal/commerce/purchase-refunds` (só o funil, a mesma
  guarda da entrega; `PurchaseRefundCommandSchema` do Core) → `refundPurchase` no
  `DrizzlePurchaseFulfillmentRepository`. Um comando por entrega que o pagamento financiou
  (`fulfillmentOperationId` + o período pago dela). Trava a operação da entrega (a mesma trava do
  `fulfill`: os dois nunca correm juntos) e a fonte; grava `purchase_refunds` (nunca apagada) e
  aplica `purchaseRefundRevision` (`domain/commerce/purchase-refund.ts`, puro): corta em
  `max(agora, começo do período estornado)`; nada sobra → fonte `revoked` (`commercial_end`, vale
  até a revogação); sobra o de antes → revisão nova cortada; acesso pago DEPOIS do período mais a
  carência (outro ciclo) → `needs_review`, nada muda. O período estornado em
  `purchase_source_periods` termina no corte (ou sai, se o corte é o começo dele). A entrega que
  chega depois da marca responde `needs_review` ("O pagamento desta entrega foi estornado") e não
  entra no ledger. Recibo pela operação; outra operação sobre a mesma entrega dá `unchanged`.
- **Fluxo antigo (lead):** `POST /members/webhooks/refund` (HMAC do gateway, só o funil;
  `RefundWebhookBody`) → `RefundPaymentService` → `DrizzlePaymentRefundRepository`: grava
  `payment_refunds` e, na mesma transação com as matrículas travadas, aplica `paymentRefundPlan`
  (`domain/entitlement/payment-refund.ts`): compra única revoga as matrículas `source_id =
  pagamento` ativas e vigentes (o bônus do Mural da mesma compra também); assinatura, só com o
  período conferido do ciclo e só se ele é o último (matrícula até o fim dele + carência): começo
  já passou → revogada; senão o prazo volta ao começo dele. Sem período ou com ciclo pago depois →
  `review`, nada muda. `GrantEntitlementService` confere a marca ANTES (não concede) e DEPOIS de
  gravar (`refunds.reapplyIfRefunded`: o estorno que correu junto desfaz o que entrou).
- **Aviso ao Multiplayer:** quando muda algo, `invalidateToolOwnership` das contas (V2: as do
  pedido, que o funil manda em `notifyAccountIds`; antigo: as das matrículas) → o ouvinte do
  composition-root manda `access_ended` e as salas reconferem na hora (o caminho de sempre).
- Testes: `tests/unit/purchase-refund.test.ts`, `tests/unit/payment-refund-plan.test.ts`,
  `tests/unit/purchase-refund-notice.test.ts`, `tests/integration/payment-refund-webhook.test.ts`,
  a rota em `tests/commerce-fulfillment-routes.test.ts` e o SQL em `tests/db/purchase-refund.test.ts`
  (`ACCESS_RIGHTS_TEST_DATABASE_URL`, `ci-banco`).

## Assinatura familiar e espaços dos Criadores (24/12/2026)

A assinatura completa inclui as duas áreas da plataforma durante a vigência. No Família, o
curso para responsáveis comprado avulso dá acesso somente àquele curso por seis meses.
A Escola continua com contrato próprio. A assinatura nunca substitui as escolhas de privacidade.

O contrato da oferta exige `globalCommunity` no pacote com catálogo digital. Para o Kids, o
`HubAccessCheckService` confere a família resolvida pelo Auth e a vaga ativa do perfil na mesma
fonte do catálogo, usando a consulta da assinatura do adulto. Valem a compra confirmada e o
teste oficial ativado. A vaga adicional dá o mesmo acesso enquanto ela e a assinatura principal
da mesma família estiverem ativas. Na origem antiga, o plano completo inclui a chave Kids manual sem oferta.
Um presente, uma matrícula avulsa, uma licença de biblioteca e uma vaga institucional não
constituem esse plano. A prova `familyCommunity` termina no primeiro limite da consulta,
do vínculo ou da licença. Revogação e liberação da vaga são conferidas a cada operação.

Na implantação, atualizar o Hub antes do Members. Em caso de reversão, inverter a ordem.
Provas em `tests/db/profile-hub-access.test.ts` e `tests/unit/access-check-clube.test.ts`.

## Ferramentas Kids das assinaturas anteriores (27/12/2026)

No perfil familiar de origem antiga, a oferta mensal ou anual da Comunidade Kids vigente
inclui Estúdio, Pinta, Molda e Pensa. Isso vale para aquisição e concessão manual, mesmo se
o catálogo antigo não gerou um item por ferramenta. O `AccessCheckService` usa a mesma
oferta verificada das bibliotecas e combina as coberturas sem criar matrículas. A abertura,
a reserva para salvar e as missões do Estúdio consultam essa regra. Uma revogação ou o
vencimento encerra a cobertura da assinatura. Um direito independente mantém o próprio prazo.

A chave de cursos isolada não prova a compra da oferta. Perfis que exigem alocação continuam
dependendo da própria vaga. A faixa, as permissões e o tempo de uso continuam valendo.
Na promoção da versão, conferir uma oferta anterior à inclusão do Molda e uma revogada.
Provas em `tests/unit/assinatura-ferramentas.test.ts` e `tests/db/free-tool-reservation-policy.test.ts`.

## Sala do Multiplayer: extensão que a criança ainda vai ganhar (25/12/2026)

Na abertura, o Multiplayer manda em `extensions` as extensões instaladas no projeto (da cópia que ele
compilou) e o `MultiplayerHostingService` recusa com `extension_locked` (no Multiplayer, `EXTENSION_LOCKED`) quem
ainda vai ganhar alguma delas, pela MESMA regra do editor: `extensionsStillToEarn` de
`@sistemazero/studio/earned-extensions` com os blocos conquistados que o `executeWithWindow` já leu
(JavaScript pelo catálogo de blocos, Python pelos cursos Python). A prévia da equipe (`privileged`)
abre com o catálogo inteiro; sem `extensions` (projeto sem lista, reconferência do prazo) nada muda.
Testes: `tests/unit/multiplayer-hosting.test.ts` ("extensão que a criança ainda vai ganhar").

## Direito de abrir salas para quem cuida (MP-47/48, 28/12/2026)

Rota privada `HOSTING_RIGHTS_PATH` (`@sistemazero/core/multiplayer/hosting-rights`, o token da
`hosting-decision`, sem gateway): o `HostingRightsService` responde o direito de um autor
(`covered` com o fim e as fontes de agora, `ended` com T, T + 30 e T + 90, ou `none`) pela regra da
MP-11, a mesma do jogo hospedado e da continuidade do projeto: `HostedPlayService.sourcedIntervalsOf`
(as fontes do `intervalsOf`, cada uma com o TIPO: `entitlementSource`/`evidenceSource`) e as
constantes de `studio-work-continuity`. A decisão do jogo hospedado (`decide`) NÃO passa pela
classificação (o `intervalsOf` lê as mesmas fontes sem classificar). A conta da criança é a do
registro; no adulto, um perfil infantil nunca vira conta adulta. Quem usa: o cartão das salas da
criança no Família e o direito de quem abriu no Admin (pelo serviço de salas). O presente do link
de convite (`scholarship:` na matrícula) é `invite`.
Testes: `tests/unit/hosting-rights.test.ts`.

**Nome de quem convidou (MP-47, 29/12/2026, tabela `invite_gift_inviters`, migration gerada):** o
`POST /members/webhooks/grant-manual` aceita `inviter: { firstName, accountId? }` (o Referrals manda
no presente de convite de uma pessoa). Depois da concessão e ANTES de marcar a entrega, o
`InviteGiftInviterService` aplica de novo a régua do Core (`inviterFirstNameOf`: só a primeira
palavra, NFC, sem caractere de controle ou de formatação, até 40 pontos de código cortados por
grafema) e grava a linha por `source_id` (`scholarship:<resgate>`, CHECK), com a conta que recebeu
(`user_id`) e a de quem convidou (`inviter_account_id`, só para a exclusão; nunca sai do Members).
Nome que não vale ou sem o campo: nada é gravado (a reentrega antiga não apaga). Outra conta com o
mesmo `source_id` não troca a linha. O `HostingRightsService` lê os nomes das origens `invite` que
contaram (`SourcedRightsInterval.inviteSourceId`, pela conta que recebeu) e devolve
`inviterFirstName` (com dois convites, o que vai mais longe); os nomes fora do ar = 503, como as
outras leituras. A exclusão: a purga da conta (`user-data-purge`, por `user_id` OU
`inviter_account_id`) e a remoção adulta (passo `invite_gift_inviters`, política
`members-adult-namespace-v11`, as mesmas disposições da v10 do Sonora; a v11 entrou no Core). Na cobertura da
exclusão da criança é `not_child`. Concessões anteriores não têm linha ("por um convite").
Testes: `tests/unit/hosting-rights.test.ts`, `tests/integration/grant-manual-webhook.test.ts` e, no
Postgres real, `tests/db/user-data-purge.test.ts` e `tests/db/adult-removal-peer.test.ts`.

## Jogo hospedado do Mural: T + 12 meses (MP-26, 24/12/2026)

`POST /members/internal/studio/hosted-play` (token interno + consumidor member-shell, sem gateway;
`HostedPlayService`, contrato `@sistemazero/core/multiplayer/hosted-play`). O BFF pergunta antes de
entregar qualquer coisa que execute um jogo do Mural. O dono vem do post visível no Hub
(`/hub/internal/play-check`, agora com `authorAccountId`) e, na criança, do registro dos perfis
(`kidsRegistry`): conta divergente ou perfil fora do registro = dono não comprovado (`ambiguous`).
No adulto, um id que o registro conhece como perfil infantil também não vira dono (MP-10, Passo 2).
As fontes são só as do ESCOPO da publicação (MP-11 do Passo 2, 11 §4; substitui a "união de todas as
fontes" da decisão 2 da MP-26): as matrículas do Estúdio Completo do público certo
(`estudio-completo` na criança, `adult-estudio-completo` no adulto; pendente não conta; vencida até
a marca de vencida; revogada até a revogação), na criança as licenças confirmadas do perfil que
cobrem a ferramenta do Estúdio (`profileEvidence`, na interseção com a vaga) e, no adulto, os
períodos do pacote base da Família das famílias que o Auth prova (`familyPackageIntervalsOn`).
A conta é a de `resolveHostedPlayRule` (Core). As mesmas fontes dão o T da continuidade do projeto
do Estúdio (`domain/creations/studio-work-continuity.ts`): salvar o projeto que já existia até
T + 30 dias e abrir/baixar até T + 90 (rota do "Guardado na sua conta"; Pensa e a sala não passam
por ela). Testes: `tests/unit/studio-work-continuity.test.ts`. `dormant` só nega quando
`hostedPlayRuleMode(process.env)` é `enforced` (só a staging); nos outros ambientes a resposta é
`observed` e o jogo segue aberto. Hub ou registro fora: `HOSTED_PLAY_UNAVAILABLE` (503), nunca "pode".
MP-27: a mesma leitura do autor responde `POST /members/internal/multiplayer/publication-author`
(token do Multiplayer), para a sala de uma publicação. Testes: `tests/unit/studio-hosted-play.test.ts`.
MP-28: a prévia somente leitura (`application/studio/hosting-rule-preview.ts`, comando
`scripts/multiplayer/preview-hosting-rule.ts` na raiz, corpo em `scripts/preview-hosting-rule.ts`) roda a
mesma `HostedPlayService` com a regra ligada sobre cada jogo do Mural, por conexões
`default_transaction_read_only`. Teste: `tests/unit/hosting-rule-preview.test.ts`.
MP-61: a virada da regra (`observed` → `enforced`) não grava nada; o cuidado é a decisão. O plano
(`application/studio/hosting-rule-migration.ts`) corta a prévia em lotes com a impressão digital de
cada jogo e um hash; conferir um lote relê os jogos dele e devolve `PLAN_STALE` se dono, fonte,
estado no Mural ou T + 12 meses mudaram (o recibo do lote sai do livro). A virada só está liberada
com todos os lotes do mesmo plano conferidos na última hora. As leituras somente leitura moram em
`scripts/hosting-rule-sources.ts` (a prévia usa as mesmas); comandos `plano`/`conferir` em
`scripts/hosting-rule-migration-cli.ts` (raiz: `scripts/multiplayer/hosting-rule-migration.ts`) e o
ensaio integral em `scripts/rehearse-migration.ts` (Postgres local descartável). Testes:
`tests/unit/hosting-rule-migration.test.ts` e `tests/db/hosting-rule-migration-rehearsal.test.ts`
(`ci-banco`, com `ACCESS_RIGHTS_TEST_DATABASE_URL`). Runbook: `docs/operacao/multiplayer/migracao.md`.

## Os modelos do Molda e as ideias do Pensa com as marcas (19/12/2026, galerias da Faísca, migration 0345)

As regras dos jogos do Estúdio e dos desenhos do Pinta (seções abaixo) valem também para os modelos
do Molda e as ideias do Pensa: o "Tirar daqui" guarda por 30 dias, o responsável traz de volta e o
nome novo espera a criança.
- **0345 (`0345_creation_marks_molda_pensa`, gerada):** o CHECK `studio_game_marks_tool_check` passa
  a `studio|pinta|molda|pensa` e o `studio_game_marks_name_check` aceita o nome novo até 120
  (`STUDIO_GAME_MARK_NAME_MAX` do core, o teto do Pensa; cada ferramenta corta pela própria régua
  antes de gravar).
- **Serviço:** `GuardianStudioGamesService` ganhou a tabela `TOOL_RULES` (a régua do nome e o aviso
  "Traga ... de volta antes de mudar o nome." por ferramenta): Molda com `moldaModelName` (a régua
  do Pinta, até 48), Pensa com `pensaIdeaName` (o título como foi escrito, até 120).
- **Molda:** igual ao Pinta (`new DrizzleStudioGameMarksRepository(db, clock, 'molda')`, o leitor das
  criações com `tool: 'molda'`). Rotas: criança `GET /members/molda-model-marks`, `POST
  .../removed`, `POST .../:markId/resolve`; responsável `GET
  /members/parents/children/:profileId/molda-models`, `POST .../:gameId/restore`, `PUT|DELETE
  .../:gameId/name`.
- **Sonora (migration 0355, 29/12/2026):** igual ao Molda (`new DrizzleStudioGameMarksRepository(db, clock, 'sonora')`), só do lado
  da criança: `GET /members/sonora-song-marks`, `POST .../removed`, `POST .../:markId/resolve`. O responsável ainda não vê as
  músicas na página da criança. Guardar música pede a licença do Estúdio (`sonora` usa a régua de `studio`).
- **Pensa:** as ideias moram em `pensa_boards`, fora das criações. `DrizzlePensaIdeasGuardianReader`
  (`pensa-ideas-guardian.reader.ts`, implementa `GuardianPensaIdeasReader`) lê os quadros vivos do
  perfil na GERAÇÃO ATUAL (`subject_generation` = `creation_subject_generations.auth_created_at`
  formatado em microssegundos, a mesma que a sessão da criança usa; sem a âncora, lista vazia), em
  transação só de leitura e com o `openLearnerProfile` das criações (cercado ou excluído = 404).
  `GuardianReadableTool` ganhou `pensa`. Rotas: criança `/members/pensa-idea-marks` (+ `/removed`,
  `/:markId/resolve`); responsável `/members/parents/children/:profileId/pensa-ideas` (+
  `/:gameId/restore`, `/:gameId/name` PUT|DELETE) e `GET .../pensa-ideas/:gameId/download`
  (`GuardianPensaIdeasService`, `read_progress`, id UUID): responde
  `GuardianPensaIdeaDownloadSchema` do core (`{profileId, id, name, updatedAt, fileName:
  '<slug>.pensa.json', document}`), sem chave de arquivo (o Pensa não guarda arquivo). O nome novo
  segue o fluxo das marcas: o Pensa da criança aplica e confirma `applied`.
- **O apagar de vez do Pensa é do servidor:** o Pensa não guarda nada no aparelho, então
  `PensaIdeaMarksService` (`application/creations/pensa-idea-marks.service.ts`, embrulha o
  `StudioGameMarksService`), ao ler as marcas da criança, apaga as ideias tiradas há mais de 30 dias
  pelo `PensaBoardService.delete` (na sessão dela, `ownPersonaActor`; limpa o documento e as
  versões) e resolve as marcas como `deleted`; até 20 por leitura. Ideia que já não existe
  (`PROJECT_GONE`) resolve; outra falha deixa a marca aberta para a próxima leitura. O
  `PensaBoardService` agora é um só no composition-root (`pensaBoardsService`).
- **Capa da Faísca:** `PensaBoardSaveSchema.cover?` (core). No `save`, `pensaBoardSavedLook`
  guarda a capa em `thumb` só quando o quadro é da Faísca (`pensaFaiscaSummary` não nulo); senão a
  miniatura desenhada de sempre.
- Testes: os blocos novos de `tests/unit/guardian-studio-games.test.ts` (Molda, Pensa, o apagar de
  vez e a baixa), `tests/unit/pensa-board-cover.test.ts` e o caso novo de
  `tests/integration/guardian-creations-routes.test.ts`.

## O Simulado do Realizador (19/12/2026, migration 0344)

- 0344: em `activity_assessment_plans`, o CHECK da meta passa a (0, 30, 38, 45) e a coluna
  `calculator` (on|off); `activity_assessment_share_links` (só o SHA-256 do token, o nível, o
  primeiro nome guardado ao gerar, 30 dias, `revoked_at`) e `realizador_placements` (objetivo,
  sugestão e escolha; nunca as respostas).
- O plano só aceita a meta 0 e a calculadora quando a revisão fixada é do Realizador
  (`starts_with(problemFamilyKey, 'simulado-realizador:')`); o resto segue recusando (400).
- O responsável NUNCA recebe as provas do Realizador: `report(..., 'guardian')` tira as tentativas
  delas, e o core corta para `done` se chegar.
- `RealizadorSummaryService` (`activity-player.composition.ts`): `GET
  /members/activity-attempts/:id/summary` (a dona, encerrada, do Realizador), `GET|POST
  …/share-links` (o POST responde 201 com o token uma vez; teto 5 vivos, 409
  `SHARE_LINKS_LIMIT`), `DELETE …/share-links/:linkId` (204), `POST
  /members/public/assessment-shares/lookup` (`{token}` no corpo; o mesmo 404 para token ruim,
  vencido ou desfeito) e `GET|PUT /members/realizador/placement`. O resumo e o link vão sem a
  questão explicada (`explained: null`).
- Avaliador: `activity-interactions-v15`.
- Testes: `tests/unit/realizador-summary.test.ts`, o plano em `activity-assessment-plan.test.ts` e
  o bloco do Realizador em `tests/db/activity-assessment-plans.test.ts` (opt-in).

## Os desenhos do Pinta com as marcas (19/12/2026, galeria do Pinta da Faísca, migration 0343)

As regras dos jogos do Estúdio (seção abaixo) valem também para os desenhos do Pinta: o "Tirar
daqui" guarda por 30 dias, o responsável traz de volta e o nome novo espera o aparelho da criança.
- **Mesma tabela:** `studio_game_marks.tool` (`studio|pinta`, padrão `studio`, CHECK
  `studio_game_marks_tool_check`); o índice único aberto virou `studio_game_marks_open_tool_uq`
  (perfil, ferramenta, item, tipo). `0343_creation_marks_tool` gerada.
- **O repositório recebe a ferramenta no construtor** (`new DrizzleStudioGameMarksRepository(db,
  clock, 'pinta')`) e filtra e grava por ela em TODAS as consultas; os serviços não mudaram de
  forma: o `GuardianStudioGamesService` ganhou `tool` (lê as criações do Pinta e o nome novo passa
  por `pintaDrawingName` do core, sem acento e com hífen, até 48).
- **Rotas:** criança `GET /members/pinta-drawing-marks`, `POST .../removed`, `POST .../:markId/resolve`
  (`creation-drops.routes.ts`); responsável `GET /members/parents/children/:profileId/pinta-drawings`,
  `POST .../:gameId/restore`, `PUT|DELETE .../:gameId/name` (`guardian-progress.routes.ts`). A exclusão,
  a purga e a junção já cobrem a tabela.
- Teste: o bloco "os desenhos do Pinta" de `tests/unit/guardian-studio-games.test.ts`.

## Os jogos do Estúdio na área do responsável (18/12/2026, galeria do Estúdio da Faísca, migration 0342)

Decisões dela: o "Tirar daqui" da criança ESCONDE o jogo (uma marca), o responsável pode "Trazer
de volta" por 30 dias (o mesmo jogo reaparece) e só depois o aparelho da criança apaga de vez; o
nome novo que o responsável escolhe vale na próxima vez que a criança abrir o Estúdio (o aparelho
dela renomeia como dona: o adulto nunca grava nas criações da criança).
- **Tabela** `studio_game_marks` (0342, gerada; a 0340 e a 0341 da staging são outras): id, perfil, `item_id` (o id do projeto), `kind`
  (`removed`, que a criança grava; `rename`, que o responsável grava), `name` (o nome quando saiu ou
  o nome novo, até 60 no `rename`), `created_by`, datas e `resolution` (`restored`/`deleted` no
  `removed`; `applied`/`replaced`/`canceled` no `rename`, CHECK). Uma marca ABERTA por perfil, jogo
  e tipo (índice único parcial), gravações do perfil sob a trava `studio-game-marks:<perfil>`.
  Contrato: `@sistemazero/core/parent-controls/guardian-studio-games`.
- **Responsável** (`GuardianStudioGamesService`, rotas em `guardian-progress.routes.ts`):
  `GET /members/parents/children/:profileId/studio-games` (`read_progress`: os jogos vivos do
  Estúdio sem os tirados, com `pendingName`, e os tirados dos últimos 30 dias com `expiresAt`; o
  leitor das criações aceita `studio` e ganhou `items(ids)` para os tirados fora dos 60 mais novos),
  `POST …/studio-games/:gameId/restore` e `PUT|DELETE …/studio-games/:gameId/name`
  (`manage_consents`). Trazer de volta depois dos 30 dias e mudar o nome de um tirado = 404
  `STUDIO_GAME_MARK_NOT_FOUND`; nome vazio 400 `STUDIO_GAME_NAME_INVALID`.
- **Criança** (`StudioGameMarksService`, em `creation-drops.routes.ts`, a mesma conferência da
  sessão dos envios): `GET /members/studio-game-marks`, `POST /members/studio-game-marks/removed`
  (`{itemId, name}`; repetir devolve a marca aberta; até 200 abertas, 409
  `STUDIO_GAME_REMOVED_FULL`) e `POST /members/studio-game-marks/:markId/resolve`
  (`{resolution: 'deleted'|'applied'}`, repetir é aceito). Quem apaga de vez e quem renomeia é o
  aparelho (o host do Estúdio); o servidor não apaga o jogo.
- **Dado da criança:** sai na exclusão do perfil (regra `members-learner-v16`; ⚠️ a chave
  `studio_game_marks` só entra no recibo quando havia marca) e na purga (por perfil e por
  `created_by` da conta purgada); na junção fica em S, com os jogos.
- Testes: `tests/unit/guardian-studio-games.test.ts`, o caso novo de
  `tests/integration/guardian-creations-routes.test.ts` e as coberturas de exclusão e junção.

## O nível do adulto e o plano do dia do Simulado do Visionário (18/12/2026, migration 0341)

- `activity_assessment_plans` ganhou `share_level` (done|scores|process; nulo = não escolheu) e
  `today_sections` (1|2; nulo = a prova toda), com CHECK. Gravar `shareLevel` atualiza
  `share_process` (= `process`); gravar `shareProcess` (Arquiteto) zera o nível. O plano do dia só
  muda com a prova aberta (409 depois de entregar); o nível, também depois.
- O SQL de `assessmentReports` lê os campos novos, o apoio (`estimate`, `consulted`, `skipReason`) e
  a `estimateBand` da revisão; quem corta pelo nível é o core. Com `done`, o histórico do responsável
  sai com `correctItems`/`recordedExplanations` nulos e a soma por habilidade do responsável
  (`report(..., 'guardian')`) não conta a prova. A visão da própria pessoa não muda.
- Avaliador `activity-interactions-v14`.
- Testes: `tests/unit/activity-assessment-plan.test.ts` e o caso do Visionário em
  `tests/db/activity-assessment-plans.test.ts`.

## O plano da prova e o processo privado do Simulado do Arquiteto (18/12/2026, migration 0339)

Decisão da dona: o processo da prova do Arquiteto (como a criança conferiu cada resposta, o que riscou
e o que deixou para verificar) é dela; o responsável só vê quando ela escolhe mostrar.
- **Tabela** `activity_assessment_plans` (0339, gerada; `when` depois da 0338): tentativa (PK, FK em
  cascata para `activity_attempts`), perfil, `strategy` (`order|two_passes`), `goal_minutes`
  (30/38/45), `share_process` (padrão `false`) e `updated_at`.
- **Rotas da criança** (`activity-player.routes.ts`, a mesma conferência do player:
  `ActivityAttemptService.readForAssessmentPlan` = dona, licença atual): `GET
  /members/activity-attempts/:attemptId/assessment-plan` (sem linha = o padrão do core
  `ASSESSMENT_PLAN_DEFAULT`; o suporte lê) e a ação `POST …/:attemptId/assessment-plan`
  (`ActivityAssessmentPlanInputSchema`; a borda e a política Kids já cobrem as ações da tentativa e
  barram a escrita do suporte). `ActivityAssessmentPlanService` +
  `DrizzleActivityAssessmentPlansRepository` (transação: perfil vivo, tentativa `for share`, modo
  `assessment`; estratégia e meta só com a prova aberta, `shareProcess` também depois de entregar).
  Recusa: 409 `ACTIVITY_ASSESSMENT_PLAN_CLOSED`.
- **Relatório do responsável:** o SQL de `assessmentReports` lê o plano e, por passo, o
  `support.checkMethod`/`struck`, o `state.selfGrade` e os tipos do engano da revisão fixada
  (`errorKindByChoiceId`, `misreads[].kind`). Quem esconde o processo é o core
  (`activityAssessmentReport`): nas famílias `simulado-arquiteto:` ele é privado por padrão, mesmo
  sem o plano gravado. O agregado do Admin soma os enganos por tipo e as autonotas, nunca o processo.
- **Dado da criança:** sai na exclusão do perfil (regra `members-learner-v15`; ⚠️ a chave
  `activity_assessment_plans` só entra no recibo quando havia plano: o `deleted` aceita 100 chaves) e
  na purga; na junção vai com a tentativa (`MEMBERS_MERGE_ATTEMPT_DEPENDENTS`, chave a tentativa).
- O avaliador subiu para `activity-interactions-v13` (o item c em três partes com a autonota, o
  método e as riscadas no apoio da resposta).
- Testes: `tests/unit/activity-assessment-plan.test.ts`, `tests/unit/profile-merge-plan.test.ts`,
  a cobertura da exclusão e `tests/unit/activity-interaction-authoring.test.ts`.

## A Proposta da parte (`brief`) nos blocos do Pinta e do Molda (18/12/2026, Visionário)

`LessonBriefSchema` (`interfaces/http/dtos.ts`, estrito: `publico?`, `criterios?` 1 a 6, `pedirTeste?:
true`, tetos de `LESSON_BRIEF_LIMITS` do core) entra como `brief: t.Optional(...)` no
`PintaBlockSchema` E no `MoldaBlockSchema`: sem declarar, o `normalize` do Elysia apagaria o campo em
silêncio (o `moldaLessonBlockIssue` sozinho não bastava, porque ele roda depois da borda). A régua
inteira é o `lessonBriefIssue` do core: no `assertBlockCoherent` para o Pinta e dentro do
`moldaLessonBlockIssue` para o Molda. `PintaBlock.brief?` no domínio; a criança recebe o bloco do
Pinta inteiro (nenhuma projeção a mudar). ⚠️ **Deploy:** este members (com o leitor) sobe ANTES de o
Admin gravar `brief`; um members antigo recusaria o bloco (o Molda) ou apagaria o campo (o Pinta).
Teste: `tests/unit/lesson-brief-block.test.ts`.

## A nota do responsável no item c da 2ª fase da OBMEP (18/12/2026, Simulado do Inventor, migration 0338)

O item c (a resposta explicada: texto, desenho ou fala) não se corrige sozinho: o responsável lê a
resposta no relatório do Família e marca 10, 6, 2 ou 0.
- **Tabela** `activity_assessment_grades` (0338, `when` 1797601489846): tentativa (FK em cascata
  para `activity_attempts`), passo, perfil da criança, `points` (CHECK 0/2/6/10), `graded_by` (a
  conta do responsável, só autoria) e `graded_at`; chave primária (tentativa, passo): uma nota por
  passo, e marcar de novo troca (vale a última).
- **Rota** `PUT /members/parents/children/:profileId/activity-assessments/:attemptId/grades/:stepId`
  com `{points}` (`ActivityAssessmentGradeInputSchema` do core), `ActivityLearningService.grade`,
  repositório `DrizzleActivityAssessmentGradesRepository`. Permissão **`read_progress`** (a mesma de
  quem lê o relatório): a nota só muda o que o adulto lê, nunca o que a criança vê, faz ou recebe
  (o que `organize_activities` e `manage_consents` governam). As conferências, na transação da
  gravação e puras em `domain/activity-attempts/assessment-grade-rules.ts`: perfil sem cerca de
  exclusão e não excluído; tentativa da criança (travada `for share`), encerrada, variante em modo
  `assessment`; passo `justification` com família `…:qN:c`; última `interactive_response` da criança
  entregue, `recorded`, não em branco, com texto, desenho ou fala. Erros:
  `ACTIVITY_ASSESSMENT_GRADE_NOT_FOUND` (404) e `ACTIVITY_ASSESSMENT_GRADE_NOT_GRADABLE` (409).
- **Relatório**: o SQL de `assessmentReports` lê a nota (`grade` do fato) e, nos passos
  `justification`, a questão explicada (`explained`: o passo, `state.answer`, a CHAVE de
  `state.drawing`/`state.voice`, `solution.sampleResponse` e `solution.rubric`). O serviço devolve
  `ActivityGuardianLearningReportStoredSchema` (com a chave); o BFF troca a chave por link curto e o
  navegador recebe `ActivityGuardianLearningReportSchema`. O agregado do Admin não lê nada disso.
- **Dado da criança**: sai na exclusão do perfil (passo próprio em `eraseLearnerAttemptsOn`, regra
  `members-learner-v14`) e na purga (por perfil e por `graded_by` da conta purgada); na junção vai
  com a tentativa (`MEMBERS_MERGE_ATTEMPT_DEPENDENTS`, dono `profile`, chave tentativa + passo).
- Testes: `tests/unit/activity-assessment-grades.test.ts`, `tests/unit/profile-merge-plan.test.ts`,
  a cobertura da exclusão e `tests/db/activity-assessment-grades.test.ts` (opt-in).

## A lista do Pensa com o plano e os cartões (17/12/2026, Pensa do Família, lote A, sem migration)

`DrizzlePensaBoardRepository.list` lê do JSON do documento `plan` (resumido por
`pensaBoardPlanSummary` do core: missões de agora feitas, total e a próxima; `null` sem plano) e
`cards` (`jsonb_array_length` dos nós). Sem coluna nova: o plano mora no documento. Meus planos do
Família lê daqui "Plano: 2 de 6 missões" e "N cartões". Teste: caso "Pensa do Família" de
`tests/db/pensa-board.repository.test.ts` (opt-in).

## Criações na área do responsável (16/12/2026, migration 0337)

Decisão da dona: o responsável vê e baixa as criações do Pinta e do Molda da criança, publicadas ou
não (a regra "nenhum adulto lê antes de publicar" vale só para o Mural), e manda arquivos para ela
sem gravar nas criações dela.
- **Leitura** (`GuardianCreationsService`, `application/guardians/guardian-creations.service.ts`;
  `read_progress` pelo `authorizeGuardianAction` + `captureGuardianActionWindow`):
  `GET /members/parents/children/:profileId/creations/:tool` (`pinta|molda`, até 60, das mais novas;
  id, nome, tipo, data, bytes, formato, miniatura só quando é data URL de imagem) e
  `GET …/creations/:tool/:creationId/download` (só a CHAVE do blob, que o BFF troca por link curto;
  criação em partes = 409 `GUARDIAN_CREATION_UNSUPPORTED`). Leitor
  `DrizzleGuardianCreationsReader` (`guardian-creations.repository.ts`): transação REPEATABLE READ
  só de leitura, perfil cercado (`learner_profile_erasure_fences`), com `deleted_at` canônico ou
  com as criações fechadas (`subjectClosedSql`) = 404, e a fonte pela régua viva
  (`subjectCreationReadSelection`: V1 em `legacy`/`frozen`, canônico em `canonical`). Lê direto a
  tabela das criações (vivas, confirmadas, `audience='kids'`, sem a biblioteca de paletas): nunca
  passa pelo `CreationSqlStore` (o Pinta causal recusaria a leitura individual) e nunca grava. O
  `storage_ref` do Pinta causal é o selo do desenho inteiro (gzip do `.pinta.json`).
- **Envios** (`guardian_creation_drops`, 0337 gerada): id, perfil, ferramenta, `object_key` (CHECK:
  `creations/<perfil>/envios-do-responsavel/<ferramenta>/<id>`, `guardianCreationDropKey` do core),
  nome (1..120), tamanho (Pinta ≤ 32 MB, Molda ≤ 64 MB), `pending|imported|canceled`, `created_by`
  (o responsável), datas. Rotas do responsável (`manage_consents`, a permissão das chaves dos pais):
  `GET|POST …/creations/:tool/drops` (a lista com `remaining`; o POST registra DEPOIS de o BFF
  guardar o arquivo, chave conferida, até `GUARDIAN_CREATION_DROPS_PENDING_MAX` = 10 pendentes por
  perfil sob trava, 409 `GUARDIAN_CREATION_DROPS_FULL`) e `DELETE …/drops/:dropId` (devolve a chave
  para o BFF apagar). Lado da criança (`creation-drops.routes.ts`, `CreationDropsService`; só o
  perfil na própria sessão, como as exportações, com `createLearningStorageRequest`):
  `GET /members/creation-drops?tool=` (com as chaves, para o BFF assinar) e
  `POST /members/creation-drops/:dropId/ack` (a primeira devolve a chave, a repetida `key: null`).
- **Dado da criança:** sai na exclusão do perfil (regra `members-learner-v13`; o arquivo com a pasta
  `creations/<perfil>/`) e na purga (por perfil e por `created_by` da conta purgada); na junção fica
  em S (o arquivo está na pasta dele).
- **Folha do Pinta:** `parent_controls.pinta_paper_size` (`pequena|media|grande`, padrão `media`,
  CHECK), no GET/PUT das chaves e no `/gamification/me` (`parentControls`).
- Testes: `tests/unit/guardian-creations.test.ts`, `tests/integration/guardian-creations-routes.test.ts`,
  `tests/db/guardian-creations.test.ts` (opt-in) e as coberturas de exclusão e junção.

## Recados: cancelar o pedido entregue, prévia, aula e vagas (16/12/2026, Mesa da família, lote 6, sem migration)

- **Cancelar o pedido já entregue:** `POST /members/parents/children/:profileId/conversations/
  :conversationId/withdraw` `{expected: {lastMessageSequence, workflowStatus}}`
  (`GuardianHelpService.withdraw`, `SupportRoutingRepository.withdrawConversation`). Pede
  `communicate` no Auth; conversa de outra criança = 404; `expected` diferente do guardado = 409
  `HELP_VERSION_CONFLICT`; só cancela `waiting_teacher`, com rota e sem resposta da equipe (senão
  409 `HELP_INVALID_STATE`). A conversa vira `resolved` (UPDATE condicional na sequência e no
  estado: a corrida perde com 409) e grava o evento `canceled` (`actorKind: 'guardian'`, motivo
  `guardian_withdrawn`) no ÚLTIMO pedido `delivered` da conversa: `help_route_events.request_id`
  é NOT NULL, por isso não há evento sem pedido (os CHECKs já aceitavam `canceled` e `guardian`).
  Perguntar de novo sobre a mesma aula REABRE a mesma conversa (o contexto é o mesmo).
- **Lista dos recados do responsável:** cada resumo traz, opcionais, `lastMessagePreview`
  (`left(body,140)`), `lastMessageRole`, `courseTitle`, `lessonId`, `lessonLabel` ("aula N"),
  `lastMessageSequence` e `withdrawable` (`conversation-lesson-context.ts`, consultas uma por vez
  na transação). "aula N" conta só as aulas publicadas, fora do arquivo, em módulo fora do
  arquivo, pela ordem do módulo e da aula (`readLessonLabels`); aula fora do ar fica sem rótulo.
- **Conversas do adulto:** a lista e a conversa trazem `lessonLabel` e `lessonTitle` quando a
  conversa tem aula (`learning-conversation.repository.ts`).
- **Vagas do perfil:** cada item da página `GET .../allocations` traz `startsAt` ("Desde").
- **Catálogo adulto:** `lessonsCount` (aulas publicadas) também no `audience=adult`; o Kids não.
- Testes: `tests/unit/guardian-help-withdraw.test.ts`,
  `tests/integration/familia-mesa-lote6-catalog.test.ts` e, no Postgres (opt-in), o caso "lote 6"
  de `tests/db/support-routing.test.ts`, `tests/db/conversation-lesson-context.test.ts` e a
  conferência do `startsAt` em `tests/db/free-tool-reservation-policy.test.ts`.

## Quem apresenta o curso (16/12/2026, Mesa da família, lote 4, migration 0336)

- **Colunas** em `courses` (`0336_course_presenter`, gerada; nulas, sem padrão, sem reescrever a
  tabela): `presenter_name varchar(80)` e `presenter_photo_url text` (a mesma régua da capa:
  `NULLABLE_URL` no DTO). Não confundir com as assinaturas do certificado.
- **Admin:** `POST/PATCH /members/admin/courses` aceitam `presenterName` (aparado, espaços
  juntados, vazio = `null`) e `presenterPhotoUrl`; ausente no PATCH = fica o guardado; `null`
  apaga. O clone leva os dois. A vista do Admin sempre traz os dois (`null` sem valor).
  ⚠️ A sincronização entre públicos e ambientes (`course-sync.ts`, `withoutDistribution`) NÃO leva
  quem apresenta (o contrato da captura é estrito no ambiente antigo).
- **Leituras do adulto** (só quando o curso é de público adulto ou para pais; o curso da criança
  nunca leva): `presenterName` no catálogo, em "meus cursos" e na prévia da coleção;
  `presenterName` + `presenterPhotoUrl` no detalhe e na prévia do conteúdo
  (`presenterNameField`/`presenterFields` em `application/mappers/views.ts`); nas trilhas,
  `presenterName` só no público adulto e com valor (`learner-tracks.service.ts`, lido por
  `learner-track.reader.ts`). Na lista de certificados da própria pessoa adulta
  (`learner-certificate.service.ts`, nunca no perfil da criança): `presenterName` e `lessonCount`
  (aulas publicadas), em melhor esforço: a leitura que falha deixa os dois de fora.
- Testes: `tests/integration/course-presenter.test.ts`, `tests/unit/course-presenter-views.test.ts`,
  o caso novo de `tests/unit/learner-tracks.test.ts` e `tests/db/course-presenter.test.ts` (opt-in).

## Oficinas e bibliotecas na Mesa da família (16/12/2026, Mesa da família, lote 4, sem migration)

- **Oficinas:** `LiveService.catalog` põe `encounterNumber`/`encounterCount` em cada sessão (todos
  os modos, pela `order`) e, só no modo `learner` de curso adulto com vaga ativa da própria conta,
  `attended` (`liveSessionAttendance` do core: `true` admitida num encontro `live`/`ended`, `false`
  com encontro encerrado sem ela, `null` antes). A sala abre 15 min antes por `LIVE_LOBBY_EARLY_MS`
  (`live.service.ts`; o member-shell repete em `lib/live/schedule.ts`).
- **Bibliotecas do responsável** (`/members/parents/children/:id/activity-libraries`):
  - `access` (`included` | `standalone`) em cada biblioteca e na página de atividades. Vem da mesma
    cobertura que decide o acesso (`GuardianCoverageService.coverage(input, { viaDigitalCatalog:
    true })`): `included` = todo perfil coberto por um grant `digital_catalog`. A rota S2S
    `guardian-coverage` segue sem o campo.
  - Por atividade: `suggestedAges` (o `record.suggestedAges` da revisão, `null` sem ficha; leitor
    `activity-catalogue.reader.ts`, só para o responsável) e `learnerProgress`
    (`suggestionAttemptFacts` + `suggestionProgress`, a régua das sugestões: qualquer revisão e
    qualquer origem; só no caminho de uma criança, não na dupla), lido em `inGuardianRead`.
  - A página da criança continua sem esses campos.
- Testes: `tests/unit/live-adult-attendance.test.ts`, `tests/db/activity-catalogue-guardian-lote4.test.ts`
  (opt-in). O harness `tests/support/activity-player-harness.ts` ganhou `grantLibrary(..., viaCatalog)`.

## Transcrição da aula e dúvida do curso (Mesa da família, lote 4, 16/12/2026, sem migration)

- **Transcrição:** `GET /members/courses/:slug/lessons/:lessonId/transcripts[?audience=adult]`
  (`LessonTranscriptsService`, `application/learning/lesson-transcripts.service.ts`). Abre a aula
  pelo MESMO `execution.open` da leitura (mesmo acesso, partes travadas fora, a cópia movida do
  adulto recusada), pega a legenda de cada vídeo (pt primeiro) e lê o VTT pelo
  `HttpLessonCaptionsReader` (`infrastructure/gateways/lesson-captions-http.reader.ts`: só https
  na 443, sem usuário na URL, nome de host público, todo IP resolvido fora das faixas privadas,
  sem seguir redirecionamento, até 480 KB, UTF-8 estrito, 8 s; guardado 10 min, a falha 60 s).
  A leitura da aula não muda (não pesa). Vídeo sem legenda ou legenda que não abre fica de fora;
  lista vazia = sem transcrição. ⚠️ A conferência do IP e o `fetch` resolvem o nome duas vezes
  (o rebinding de DNS segue possível); a defesa é não seguir redirecionamento e só aceitar https.
- **Dúvida do curso:** `POST /members/courses/:slug/course-help` `{body, requestId?, spoken?}`
  (`CourseHelpService`, no `courseExecution.help`): a conversa nos Recados com contexto `general`,
  `metadata = {courseId, lessonId: null, title: <título do curso>}` e `helpContext` nulo; só a
  conta adulta estudando (a equipe com acesso privilegiado, a prévia e o perfil da criança são
  recusados; a criança usa o "Preciso de ajuda"; o suporte só leitura para antes, no BFF e na
  borda). Com `requestId`, o id da conversa é determinístico (repetir
  não duplica). O `section-help` não mudou.
- Testes: `tests/unit/lesson-transcripts-course-help.test.ts`,
  `tests/integration/lesson-transcripts-course-help-routes.test.ts` (o `buildApp` aceita
  `courseHelp` e `lessonTranscripts`).

## Onde parei e ideia para casa (Mesa da família, lote 4, 16/12/2026, migration 0335)

- **Tabela nova** `adult_course_home_ideas` (0335, gerada; PK `(account_id, course_id)`, `done_at`
  nulo = por fazer): a "Leve uma ideia para casa" da aula, UMA por curso (a prancha mostra uma por
  curso e diz "aparece como próximo passo deste curso"); guardar de novo troca a frase e volta a
  por fazer. O `onde_parei` continua em `adult_course_next_steps` (0331), sem coluna nem chave nova:
  tabela à parte para não trocar a PK nem criar índice numa tabela ativa.
- **Rotas** (só a conta adulta, a identidade própria da Minha lista; criança, prévia e suporte
  recusados): `GET/PUT /members/courses/:slug/next-step` seguem iguais e sem `kind` falam do
  `onde_parei` (a resposta sem `kind`/`doneAt`, o Família antigo é estrito); o `PUT` com
  `kind: 'ideia'` grava a ideia (texto vazio apaga só ela) e responde com `kind` e `doneAt`.
  `PATCH /members/courses/:slug/next-step/idea` `{done}` marca (a primeira data fica) e desfaz;
  sem ideia, 404 `COURSE_IDEA_NOT_FOUND`. `GET /members/courses/next-steps` (o literal vence o
  `:slug`) lista as duas, até 200 de cada tipo, as mais recentes primeiro, com curso, aula
  (`lessonNumber` contado nas aulas publicadas, em ordem de módulo e aula; nulo se saiu do ar),
  texto e `doneAt`; curso que a pessoa não enxerga some.
- `AdultCourseNextStepService` (`list`, `markIdeaDone`), repositório com `kind` opcional
  (`onde_parei` por padrão), `list` e `setIdeaDone`. A purga, a remoção adulta e a cobertura da
  exclusão (`not_child`) cobrem a tabela nova.
- Testes: `tests/unit/adult-course-next-step.service.test.ts`,
  `tests/integration/course-next-steps-routes.test.ts` (o `buildApp` aceita `courseNextStep`) e o
  caso "ideia para casa" de `tests/db/learning-saved-courses.test.ts` (opt-in).

## Ranking e liga desligados por padrão para o adulto (16/12/2026, Mesa da família, lote 4, sem migration)

- Decisão da dona: a conta adulta (Família) que NUNCA escolheu (`platform.leagueSelfOnly` ausente)
  não aparece para os outros; `false` guardado = aparece, `true` = não aparece. A criança não muda
  (só o `true` esconde; o padrão dela segue a faixa e as chaves dos responsáveis).
- A regra é uma só, em `domain/ports/ranking-self-only.port.ts`: `adultLeagueVisibility`,
  `effectiveSelfOnly` (o `DrizzleRankingSelfOnlyReader` lê só os booleanos guardados e aplica a
  regra) e `readSelfOnly` (sem leitor ou com a leitura falhando, o adulto fica de fora; a criança,
  como antes). "Não aparecer" = a linha fica com posição e XP, sem nome, foto, divisão nem link
  (`anonymizeSelfOnly`); a própria pessoa sempre se vê e nunca é perguntada.
- Onde vale: o caminho vivo `CurrentRankingService` (`/gamification/ranking` e
  `/gamification/league/me`, dependência `selfOnly` no `current-ranking.composition.ts`; antes ele
  não lia a preferência), os legados `GetRankingLeaderboardService`/`GetLeagueService` (o fixture
  dos testes) e a posição no perfil público adulto (`GetPublicProfileService`, último parâmetro).
- Leitura das preferências (`LearningPreferencesService`, `withLeagueVisibility`): para a conta
  adulta, `platform.leagueSelfOnly` sai com o valor efetivo e vem `leagueVisibility: { selfOnly,
  chosen }` (`LeagueVisibilitySchema` do core, opcional). O repositório continua cru (nada gravado).
- Testes: `tests/unit/adult-ranking-default.test.ts`, `tests/unit/learning-preferences.test.ts`
  (ajustados para a vista adulta), `tests/integration/league.test.ts` e `ranking-leaderboard.test.ts`
  (os adultos escolhem aparecer: `rankingShownIds` do `buildApp`) e o caso adulto de
  `tests/db/current-ranking.test.ts` (opt-in).

## Recado na aprovação do pedido do Mural (Mesa da família, lote 3, 16/12/2026, migration 0334)

- O recado curto do adulto (`refusal_note`, nome mantido) vale também na APROVAÇÃO: `DecisaoBody`
  e `DecisaoPedidoMuralSchema` (core) aceitam `recado` opcional no `aprovar`. A `0334` troca o CHECK
  `mural_requests_refusal_check` para aceitar o recado com `aprovado`, `recusado` ou `publicado`
  (nunca `pendente`). Publicar (`publicar` do repositório) não mexe no recado: o da aprovação continua.
- A criança lê o recado em todo pedido decidido (`vistaDoPedido`: só o `pendente` vai `null`).
- A lista do responsável (`PedidosMuralDoResponsavelService.listar`) traz `projetoId` em cada pedido
  e `apelidoPublico` (o apelido do Auth por `getProfileIdentities`, o mesmo que o Hub mostra como
  autor no Mural; falha, perfil ausente ou fora do contrato = `null`, a lista segue).
- Não há link para "Jogar antes de decidir": o projeto não publicado fica no espaço da criança e o
  `/jogar` só serve jogo visível no Mural. Fica só o `projetoId`.
- Testes: `tests/unit/mural-pedidos.test.ts`; Postgres real: `tests/db/mural-pedidos.test.ts`.

## Quem sugeriu a atividade (16/12/2026, Mesa da família, lote 3)

`ActivityGuidanceService` (sugerir, listar e retirar do responsável) põe `suggestedByName` em cada
sugestão: o apelido público do adulto (não moderado, `getAdultPublicIdentities`) ou o primeiro nome
da conta (`getAccountIdentities`), nunca o nome completo nem o e-mail
(`application/activity-guidance/suggester-names.ts`). A leitura vai ao Auth DEPOIS da leitura
autorizada e do `assertCurrent` (não gasta a janela de 2 s), com teto de 1,5 s; qualquer falha deixa
`null` e a lista segue. A fonte é o `authGateway` do composition-root (`adultNames` no
`createActivityPlayer`); sem ela, a vista sai como antes, sem o campo. Teste:
`tests/unit/activity-suggester-names.test.ts`.

## O que o Início do Família lê do members (Mesa da família, lote 2, 15/12/2026)

- **Cursos em andamento da criança:** o resumo dos pais (`children-stats`, leitor
  `infrastructure/persistence/drizzle/guardian-dashboard.reader.ts`) manda `courses`: os cursos
  começados e não concluídos, os mais recentes primeiro, até 20, com `currentLesson` (concluídas + 1,
  no máximo o total). Contrato em `ParentDashboardSchema` do core.
- **Dias da semana do adulto:** `GetGamificationService` devolve `streak.weekDays` (segunda a
  domingo, dia civil de São Paulo, `true` onde houve XP) para os dois públicos, em melhor esforço; o
  Início do Família tira dele "Seu ritmo: você estudou em N dias".
- **Próximo resumo da semana:** `GET` das preferências do resumo (`report-prefs.service.ts`) traz
  `nextSendAt`, calculado por `nextParentReportAt` (`domain/parent-report/next-report.ts`, a mesma
  régua do envio, `PARENT_REPORT_DOW`/`HOUR`, padrão sexta 17h); `null` quando o resumo está
  desligado ou o envio não está configurado. Teste: `tests/unit/next-parent-report.test.ts`.

## A faixa de cada criança para a moldura do Família (Mesa da família, 15/12/2026)

`GET /members/parents/children-bands?profileIds=a,b` (`GetGuardianChildBandsService`, em
`application/children-stats/get-guardian-child-bands.service.ts`; borda `members-children-bands`):
devolve `ParentChildBands` (`{bands: [{profileId, band}]}`) só com a faixa efetiva de cada perfil,
sem o resumo da semana. Mesma régua do `children-stats`: `authorizeGuardianAction` com
`read_progress` atual no Auth para cada perfil; o perfil que a pessoa não acompanha mais fica de
fora, e a autoridade fora do ar derruba o pedido (nunca uma lista parcial). A faixa vem de
`learnerBands.service.ofProfiles`. Sem o serviço composto, `ParentAuthorityUnavailableError`.
Teste: `tests/integration/guardian-child-bands.test.ts`.


## Os selos da galeria do Pensa Faísca (15/12/2026, migration 0333)

`pensa_boards.faisca` (jsonb, nulo fora da Faísca e no quadro salvo antes dela): o resumo do
quadro de cinco lugares (`pensaFaiscaSummary` do core: `{filled, quem, onde}`, os lugares
preenchidos e os ids da figura pronta do Quem e do cenário do Onde, nunca texto da criança),
gravado nos dois pontos que gravam o documento (`save`, inserir e atualizar), ao lado da miniatura,
e devolvido no `list`. A galeria "Minhas ideias" lê daqui a capa, o selo "História pronta" e o que
falta, sem abrir o documento.
⚠️ O item de `PensaBoardListSchema` é `strictObject`: o campo entrou no core e aqui no mesmo push.
Teste: o caso "Pensa Faísca" de `tests/db/pensa-board.repository.test.ts` (opt-in).

## Fontes Python privadas dos objetivos — candidata isolada (10/12)

`application/studio/python-objective-references.ts` prepara o lease privado para a análise
semântica. `captureLessonPythonObjectiveReferences` lê apenas entrada/solução associadas à parte,
por bloco/aula/revisão; registro inválido nunca vira ausência nem fallback de solução antiga.
A ausência legítima pode usar o projeto inicial capturado. `assertContext(signal, expected)` deve
conferir TODO o contexto fixado: permissão atual, estrutura, parte, workspace, critérios e
baseline. Apenas conferir o acesso à aula não basta. A revisão escalar `isCurrent` no leitor
Drizzle consulta só ID/revisão ativa; não recarrega gabaritos em cada transferência. O lease
conserva dono, finalidade, revisão e cópias privadas dos modelos.

O dono técnico vem exclusivamente de `domain/studio/python-check-owner.ts`, compartilhado
pelo grader público, referências, análise e namespace. `accountId` é `string|null`, nunca
opcional: null admite o perfil escolar sem fabricar uma conta familiar; ausência/identidade
inválida é falha técnica antes da leitura privada/abertura de trabalho. As duas receitas de
hash existentes no grader foram preservadas. Isso é correlação, NÃO autorização: as fachadas
conservam o principal completo e os callbacks de permissão/revisão atuais. O dono continua
sendo o perfil; o ID de sessão do crachá é só a chave local do projeto, em
`domain/learning/lesson-project-viewer.ts`. Não usar a sessão como conta/dono do progresso.

`PythonObjectiveSourceAnalysisService` recebe esse lease do host autorizado, captura projeto e
critérios, admite um compilador ativo com análise em lote/grafo v2 pelo catálogo do host e
confere os metadados do Worker (`/v1/runtime-deployments/<sha>`). Reusa o compilador do projeto
se elegível; caso contrário, seleciona deterministicamente um compilador ativo da mesma versão
CPython. Isso não muda o ambiente de EXECUÇÃO dos projetos. O leitor opcional de materiais
protegidos precisa devolver o mesmo ID/configuração/lock/extensões; a cerca é conferida depois
da preparação. Os snapshots completos conservam suas revisões; só `.py`/`.pyi` são enviados.

O serviço verifica autoridade/revisão durante as etapas. Critérios e referências entram no
contexto do lote; troca de conta/perfil, revisão, permissão ou revogação do compilador impede
aceitar a evidência. Erro de compilação no modelo autoral é falha técnica; o erro da criança
continua evidência de sintaxe, sem inventar aprovação. Buffers temporários são liberados ao
encerrar. Metadados têm10s; preparação tem60s; a análise usa o limite próprio do cliente S2S.
O atestado posterior usa o sinal original do solicitante, sem herdar o timeout já consumido
na preparação. Chamadores precisam retirar o atestado por `retire()` ao terminar.

**Não é grader nem DTO público.** `batch`/`report` incluem metadados/grafo dos modelos privados
para consumo interno: nunca serializar o resultado como resposta ao aluno. Este serviço ainda
não está ligado ao `PythonProjectCheckerService`/progresso/recompensas. O coordenador privado
`PythonObjectiveNamespaceService` já resolve módulos/imports/papéis e prepara sondas contra
o SDK original, com atestado conjunto e retirada das sessões; permanece isolado do grader.
Faltam a ponte para o pedido canônico de execução, coordenação e demais consumidores antes
de integrar/promover o motor completo. Não tomar uma identidade resolvida como objetivo cumprido.
`capturePythonObjectiveReferences` fornece a fronteira comum para autoria/missões/biblioteca;
não significa que esses destinos já estejam integrados.

Qualificação focal47786668510:17 testes,5 PostgreSQL reais, tipos Members e controle por mutação
da cerca do SDK original (histórico). Lote de dono/perfil escolar502a359a98: focal48689809139,
199 contratos e ciclo/tipos; referências48689809280,57 contratos/5 PostgreSQL/tipos; matriz
48689807503,1209 funcionais e tipos dos cinco pacotes, aprovados. A prova histórica usa a fonte
5204e92ea0 e exige a divergência exata do dono; restaura os quatro arquivos em `finally` e
só roda no GitHub. Ela não muda código publicado nem reintroduz a lógica anterior. Estado
completo e matriz: `docs/superpowers/plans/2026-12-06-objetivos-semanticos.md`.
## As unidades da trilha e o baú da unidade (12/12/2026, Marco B, B5, migration 0328)

- `editorial_track_units` (id estável vindo do editor, título 3–80, posição, `chest_xp`/`chest_coins`
  os dois ou nenhum) e `editorial_track_items.unit_id` (nulo = a primeira unidade; FK `set null`).
  Trilha sem unidades = "Unidade 1" implícita com o id da trilha (sem backfill). O repositório
  apaga as unidades que saíram, guarda os ids das que ficam e recusa id de unidade de outra trilha
  (`onConflictDoUpdate` com `setWhere` na trilha). `bandTrackUnitIssue` no serviço.
- Leitura de quem aprende: `trackUnitGroups` (itens agrupados na ordem das unidades), `unitChestPlan`
  e `unitChestView` (`learner-tracks.service.ts`); `units` só para a criança. `unitChest(actor,
  session, trackId, unitId)` devolve o plano.
- Abrir: `POST /members/band-tracks/:id/units/:unitId/chest/claim` →
  `NativeOwnGamificationService.trackUnitChest`: os módulos de cada curso pelo `courseChest` (o
  corpo do baú do módulo, `claimUnitChests`), depois `trackChest` (`track_chest`, sourceId = a
  unidade). `track_chest` nos enums de XP e moedas (moedas no teto do dia). Missão `unit_complete`
  = `unit_complete` + `track_chest`. Saíram as rotas do B4 (`/courses/:slug/chest/claim` e
  `/band-tracks/:id/chest/claim`). `ClaimUnitChestService` (legado, sem rota) não é usado: o
  caminho vivo do baú do módulo é o da gamificação nativa.
- Testes: `tests/unit/track-chests.test.ts`, `tests/unit/learner-tracks.test.ts`,
  `tests/unit/band-tracks.test.ts` e o caso B5 de `tests/db/band-track-library.test.ts` (opt-in).
- **B6 (migration 0329):** `editorial_track_units.summary` (até 200, CHECK; vazio vira nulo) e
  `animation` (jsonb, o `ModuleAnimation` do módulo do curso, conferido pelo contrato do core e lido
  com `moduleAnimation`). Os dois vão para o Admin (`BandTrackUnitView`) e para a criança
  (`LearnerTrackUnitView`, só quando existem); a "Unidade 1" implícita não tem. O patch sem
  `units` conserva resumo e animação. ⚠️ As 0328/0329 deste ramo são regeradas na integração (a
  staging tem a própria 0328).

## A biblioteca inteira como etapa da trilha (12/12/2026, Marco B, migration 0328 refeita no B5)

- `editorial_track_items.library_id` (kind `library`, CHECK dos três tipos, único por trilha). A
  autoria aceita a biblioteca só no Kids e, na trilha com faixa, só com atividade no ar da faixa
  (`itemRefs` devolve `liveBands`). A leitura de quem aprende (`DrizzleLearnerTrackReader`) traz as
  atividades no ar da biblioteca na ordem do catálogo (criação, id), só as da faixa da trilha; a
  etapa sem nenhuma some. `LearnerTracksService`: feita = todas feitas. Os prêmios de trilha
  expandem a etapa nas atividades (`track-rewards.reader`). `activitiesWithoutTrack` (até 200) vai
  na matriz para a aba "Atividades fora de trilha" do Admin; "fora" = nem solta, nem pela
  biblioteca. Testes: `tests/unit/band-tracks.test.ts`, `tests/unit/learner-tracks.test.ts`,
  `tests/db/band-track-library.test.ts` (opt-in).

## Resultados dos casos de teste e encerramento do sujeito (11/12/2026)

`StudentTestRunsService` resolve a autoridade atual no Auth para toda leitura e gravação.
O repositório recebe `LearningCreationContext`, usa as transações, travas de ciclo de vida e
orçamento originais das criações privadas, e nunca aceita um sujeito arbitrário do navegador.
O resultado informado pelo cliente é um resumo de execução, não prova de aprendizagem.
A remoção infantil `members-learner-v11` incluiu `studio_student_test_runs` (atual: `v12`, com o diário de testes do Inventor); a adulta
`members-adult-namespace-v9` inclui o mesmo dado no namespace adulto. A purga legada apaga
esse resumo e os eventos pedagógicos adultos sem atingir perfis com UUID igual.
Recibos das políticas anteriores continuam reconhecidos. Testes reais impedem recriação tardia.
A remoção das conversas canônicas fixa UTC apenas na transação: seus hashes foram capturados
em UTC e não podem depender do fuso padrão da conexão. A regressão usa America/Sao_Paulo.

## O diário de testes do Inventor (11/12/2026, migration 0328)

`lesson_learner_investigations` (Inventor, pranchas P5 a P7 e P13): um registro por teste da
investigação da aula (caso, esperava, hipótese com rótulo `sei|suponho|vou-verificar`, mudança,
resultado e estado `aberta|confirmada|ainda-nao`), com o id criado pela tela. Gravar de novo o mesmo
id troca a linha só no mesmo perfil e aula (`setWhere`); id de outro dono dá 409
`LESSON_INVESTIGATION_TAKEN`. Teto de 500 por perfil (os de `updated_at` mais antigo saem na mesma
transação). A parte que não está na estrutura publicada vira `null` (a subida do aparelho pode citar
parte que saiu); `createdAt` vem do aparelho, nunca no futuro. Contrato:
`@sistemazero/core/learning/lesson-learner-investigations`. Rotas: `GET
/members/lessons/:id/investigations`, `PUT /members/lessons/:id/investigations/:investigationId`,
`GET /members/learner-investigations/recent` (60 recentes do perfil + `totals`; a criança vem da
identidade da sessão, o adulto lê vazio, o crachá da escola é recusado) e `GET
/members/parents/children/:id/investigations` (`read_progress`, 12 recentes). Serviços:
`LessonInvestigationsService` e `GetGuardianLessonNotesService.investigations`. Dado da criança:
sai na exclusão do perfil (regra `members-learner-v12`) e na purga; na junção vai para F por id
(nunca colide). A mesma migration abriu o CHECK de `lesson_learner_notes` para os três "aprendi" do
Inventor (`aprendi_sei`, `aprendi_suponho`, `aprendi_verificar`, aula toda, sem parte). Testes:
`tests/unit/lesson-learner-investigations.test.ts` e `tests/db/lesson-learner-investigations.test.ts`.

## O desenho como resposta na aula (11/12/2026, migration 0323)

`lesson_learner_drawings` (Explorador, prancha P7 "Conte o que você mudou"): um desenho por perfil,
aula e tipo (`reflexao`). O arquivo é um PNG refeito pelo BFF no bucket privado das criações, em
`creations/<perfil>/aula-desenhos/<aula>/<id>.png` (`lessonLearnerDrawingKey` no core); a linha
guarda a chave, as medidas e o tamanho. Rotas: `GET|PUT /members/lessons/:id/learner-drawing`
(`?kind=reflexao` na leitura; a gravação confere que a chave é da pasta do perfil DA SESSÃO nesta
aula e devolve `replacedKey`, o arquivo anterior que o BFF apaga) e
`GET /members/parents/children/:id/lesson-drawings` (`read_progress`, os 12 recentes, com a chave só
para o BFF do Família trocar por link). Mesmo serviço dos registros (`LessonLearnerNotesService`,
`GetGuardianLessonNotesService`). Dado da criança: sai na exclusão do perfil (regra
`members-learner-v9`) e na purga da conta; o arquivo sai com a pasta `creations/<perfil>/` nas duas.
Na junção fica no perfil da escola (o arquivo está na pasta dele). Testes:
`tests/unit/lesson-learner-notes.test.ts` e `tests/db/lesson-learner-notes.test.ts` (banco opt-in).

## Imagem exportada das criações (11/12/2026, migration 0322)

`creation_exports` (migration 0322, preservada na integração das frentes): a criança baixou a imagem de um desenho do Pinta e a conta guarda o formato
(`png|gif|folha|svg`) e a data, um registro por perfil, ferramenta e criação (upsert). Não guarda o
arquivo. `GET|POST /members/creation-exports` só para o perfil da criança na própria sessão
(`criancaDaExportacao`, o mesmo critério dos pedidos do Mural). Sai na exclusão do perfil
(introduzida em `members-learner-v8`; política atual `members-learner-v12`, incluindo o histórico pedagógico) e na purga, e fica no perfil da escola na junção.

## Releitura do tíquete nativo do Estúdio (10/12/2026, sem migration)

`learningSubjectCoordinates` carrega `subjectKind` para SQL; não é o viewer do tíquete.
`getStudioSealTicket` compara o scope com `storageViewer` do contexto autorizado, como reserva e
confirmação. Comparar o objeto inteiro das coordenadas recusava todos os tíquetes nativos na
releitura do BFF. Conservar proveniência/geração de perfis institucionais sem conta criadora.
O teste `learning-canonical-creations.test.ts` consulta antes de provar bytes e depois do commit;
confirmar diretamente uma prova sintética não cobria a passagem que falhou em staging.

## Dificuldade dentro de cada faixa (09/12/2026, sem migration)

- `BandAuthoringRepository` grava a marcação opcional `pedagogicalClassifications` em
  `courses.metadata` com `jsonb_set`, preservando outras chaves e clientes que omitem o campo.
  Array vazio retira a marcação; `courses.level` continua histórico, sem fallback para o novo modelo.
- O formulário geral de curso preserva essa chave sob a trava da linha; só `band-markings` a muda.
  Clone e snapshot de sincronização não levam a revisão de faixa; update do destino a preserva.
  O planejador também retira a chave de capturas externas antes de criar um destino e não compara
  a revisão própria do destino com a origem. Dado futuro/fora do contrato é omitido no editor,
  nunca convertido em array vazio; salvar outras marcações não apaga seus bytes.
- O leitor de trilhas combina cursos/atividades existentes e projeta somente marcações `reviewed`
  da faixa efetiva. Catálogo/player mostram a marcação da faixa de referência explícita do conteúdo.
  `proposed` e `rationale` não chegam ao aluno. Sem marcação aplicável, o campo público é omitido.
  Nenhum campo altera acesso, tentativa, apoio, progresso ou a semântica antiga de `challenge`.
- Testes: `tests/unit/band-authoring.test.ts`, `tests/unit/learner-tracks.test.ts` e, no PostgreSQL
  real, `tests/db/band-authoring.test.ts` (metadados concorrentes, edição antiga, clone e contrato
  futuro). `tests/unit/course-audience-sync.test.ts` e `tests/db/course-audience-sync.test.ts`
  cobrem a sincronização sem transferir ou apagar revisões editoriais de faixa.

## Ancoragem depois da virada: histórico sem âncora e sem V1 (09/12/2026, sem migration)

- **O defeito:** o perfil convertido só com `kids_journey_earned` (sem V1, sem âncora) recusava
  `/gamification/me`, missões (409 `LEARNING_SUBJECT_CLASSIFICATION_REQUIRED`), avatar, quarto e casa
  (409 `CREATION_SUBJECT_GENERATION_CONFLICT`) em `canonical`. ⚠️ `hasUnanchoredSubjectHistoryOn` e a
  recusa do primeiro acesso NÃO mudaram (impedem adotar o histórico de outro sujeito com o mesmo
  UUID): a correção é a ancoragem revisada.
- **Seleção do qualify:** além dos donos V1 (`creationAnchoringSelectionSql`, a mesma da importação,
  sem mudança), `creationAnchoringHistoryOnlySql` traz quem tem histórico sem âncora e sem nenhuma
  linha V1 (`unanchoredHistoryWithoutV1Sql` em `creation-cut-inventory.ts`, as fontes de
  `hasUnanchoredSubjectHistoryOn`). ⚠️ Tabela nova no guarda entra em `UNANCHORED_*` (o teste de
  unidade compara as duas listas e a enumeração).
- **Em `canonical`, só sem V1:** `creationAnchoringModeRefusal` deixa a rodada começar; a seleção pula
  o dono V1 sem a origem creations (`canonical_v1_history`); `assertSourceOn(tx, before, subject)` lê
  as seis tabelas V1 do sujeito sob as travas e recusa só ele com
  `CreationAnchoringSubjectRefusedError` (`needs_review`, a rodada segue).
- **Produção:** o aviso `unanchored_history_without_v1` no inventário e o motivo `unanchored_history`
  em `active_skipped_subjects` da ativação (`activeUnanchoredHistoryWithoutV1Sql`, tipo
  `CreationActiveSkipReason`, fora do livro do selo). Ancorar antes; nunca aceitar.
- ⚠️ **A medida da ativação roda na janela de 2 s da autoridade** (`measureActivation`, com
  `set local jit = off`). Consulta nova ali: sem OR de EXISTS por linha (subplanos cujo custo
  estimado, em banco novo sem estatística, dispara o JIT e estoura a janela; foi o que derrubou 8
  provas da ci-banco em 72badc4a6e). Use NOT EXISTS no AND de cima (anti-junções).
- Testes: `tests/unit/creation-subject-anchoring.test.ts`, `creation-cut-inventory`,
  `creation-cut-admin`; no banco real `tests/db/creation-anchoring-after-virada.test.ts`. Detalhes:
  `docs/implantacao/escola/README.md`, "Ancoragem depois da virada".

## Suporte na área da criança: o progresso só para olhar (09/12/2026, sem migration)

- As LEITURAS do progresso da criança aceitam a sessão de suporte (`x-auth-kids-context: support`,
  com o operador e fora do modo escrita): `GET /gamification/me`, `/gamification/missions/me`,
  `/avatar`, `/house`, `/room`, `/members/band-tracks` e `/members/band-tracks/:id`, pelo
  `ownPersonaReadActor` (`interfaces/http/own-persona-actor.ts`). Quem confirma a sessão, a guarda e
  a autorização `support_access` é o Auth (a autoridade do serviço; o caso de suporte vem em
  `verifiedActor.supportCaseId`). ⚠️ Escrita nova fica no `ownPersonaActor`, que recusa qualquer
  sessão de suporte; a borda também só deixa o suporte fazer GET.
- ⚠️ Leitura que grava algo da criança precisa conferir o suporte pelo contexto atestado
  (`source.frames.study.verifiedActor.supportCaseId !== null`), nunca por cabeçalho: o `/gamification/me`
  não chama o `celebrateBand` na visita do suporte (a comemoração e as moedas da faixa nova ficam
  para a criança). Os retratos derivados (faixa e ferramentas guardadas) seguem como em qualquer
  leitura.
- Teste: `tests/unit/support-child-progress.test.ts` (a fixture do ator aceita `supportCase: true`).

## L0: preferências de apresentação por ferramenta (08/12/2026, migration 0314)

- `learning_preferences.creator_tool_preferences` é JSONB versionado, no mesmo sujeito
  `(subject_kind, subject_id)` da cor. Não guarda idade, habilidade, concessões ou permissões.
  A tabela legada `profile_preferences` não é copiada nem reinterpretada.
- `GET /members/preferences` e as duas formas de `PUT` devolvem `{palette, creatorTools}`.
  O PUT aceita **ou** `{palette}` **ou** `{tool, preference}`, conforme o schema estrito do Core.
  `preference: null` remove somente a escolha daquela ferramenta. O corpo nunca escolhe o dono.
- As escritas retornam o snapshot na mesma instrução SQL. Palette não regrava o JSON; o patch
  JSONB altera uma ferramenta, preservando irmãos e campos futuros no envelope, item, preset e
  apoios. O leitor tolerante projeta apenas campos conhecidos e não grava defaults no GET.
  Envelope desconhecido/inválido recusa alteração de ferramenta com 409
  `INVALID_STATE_TRANSITION`; mudar a cor ainda preserva integralmente esse JSON.
- `presetRef` identifica a versão exata; `detail: expanded` não troca motor nem concede recurso.
  Preferências de apoio são desejos de apresentação. Autorizações continuam no host.
- A sessão de crachá é despachada para `schoolLearningRequest` antes do leitor de conta. A mesma
  fonte escolar existente confere principal, instituição, SID, proveniência e prazo no Auth;
  ausência/recusa da fonte falha fechada. Nunca se fabrica uma conta adulta para guardar a escolha.
- `tests/unit/learning-preferences.test.ts` cobre contrato/isolamento e o teste DB homônimo cobre
  upgrade, concorrência, chaves futuras e sujeito escolar com o harness de migrations reais.
  O DB exige `ACCESS_RIGHTS_TEST_DATABASE_URL` local descartável; skip não qualifica SQL.

## Prática, justificativas e avaliações de biblioteca (08/12/2026, migration 0313)

- Respostas interativas guardam `submitted?` e `review?` no payload versionado existente.
  A migration gerada admite resultado `recorded` com fonte `system` e amplia o teto do payload
  para 128 KiB, suficiente para texto e rubrica limitados. Nenhuma tabela de perfil foi criada.
- Política v3 recusa envio vazio/inválido; salvar continua aceitando trabalho parcial. Resultado,
  completude e rubrica vêm do avaliador da revisão fixada. Justificativa não recebe acerto automático.
- Na avaliação, o banco conserva o resultado real, mas o DTO antes da conclusão expõe `pending`,
  feedback/resumo vazios e nenhuma rubrica; as dicas também são retiradas no servidor. Concluir
  exige todos os envios válidos e fixa a tentativa; após isso o resultado aparece e editar é recusado.
- Prática pode ser concluída com resposta válida incorreta. O histórico conserva `not_yet`;
  conclusão e recompensa não são afirmação de domínio. V1/v2 mantêm seus requisitos de acerto.
- `tests/db/activity-interactions.test.ts` prova a persistência e as projeções com PostgreSQL real,
  migrations oficiais, replay, CAS, autorização, retomada e imutabilidade após encerramento.
- **Relatório do simulado para o adulto (17/12/2026, sem migration):** na rota do responsável
  (`GET /members/parents/children/:profileId/activity-learning`), cada avaliação ENCERRADA da página
  ganha `report` (`ActivityGuardianLearningReportSchema` do core): por questão, tema (do critério
  "Questão N: <tema>."), aula (`explorador-aula-NN`), resposta, certa, "o que o erro indica"
  (`feedbackByChoiceId` da escolhida, da revisão FIXADA) e, no geral, acertos, brancos, tempo
  (início → encerramento), pontos do Canguru (`CANGURU_SCORING`, só quando toda questão tem
  `:Npts`) e os jogos a treinar (paradas do Explorador Básico). `ActivityLearningService.guardian`
  chama `assessmentReports` só com os ids encerrados e o SQL reconfere dono, estado e modo; a rota
  da criança (`mine`) nunca chama e o contrato dela (`ActivityLearningReportSchema`) é estrito: um
  `report` vazado reprova a leitura no BFF. O tempo e as leituras por questão saem do
  `support.activeSeconds`/`readAloud` da ÚLTIMA resposta da etapa (salva ou enviada; o merge do
  servidor guarda o maior), null quando ela não tem. Testes: `tests/unit/activity-learning-assessment-report`
  (fakes) e o caso de avaliação em `tests/db/activity-learning.test.ts` (opt-in).


## Respostas interativas da Biblioteca (08/12/2026, migration 0311)

- `POST /members/activity-attempts/:attemptId/interactions` recebe o comando estrito do Core:
  `operationId`, `expectedVersion`, `stepId`, `action: save | submit`, `state` e `withSupport`.
  `ActivityAttemptService.recordInteraction` valida o estado contra a definição da revisão FIXADA.
  Salvar registra `saved`; só `submit` chama o avaliador determinístico de
  `@sistemazero/core/activity-interactions/evaluate`. Resultado e gabarito nunca vêm do cliente.
- A operação usa a mesma identidade, licença, prazo original, retirada por segurança, travas e
  ledger das tentativas existentes. O CAS avança `attempt.version` em cada resposta: outra aba
  com versão antiga recebe conflito, e replay do mesmo pedido não duplica estado nem evidência.
- `participation_evidence.interaction_payload` guarda estado limitado e feedback versionados;
  `kind = interactive_response` distingue resposta de projeto, declaração e confirmação.
  `saved` tem fonte `learner`; `passed/not_yet` têm fonte `system` e versão do avaliador.
  A migration gerada acrescenta a coluna e amplia as CHECKs, sem tabela nova. A exclusão e a
  junção de perfis seguem a dependência existente da tentativa; o payload não contém perfil.
- `latestInteractions` lê a última resposta de CADA etapa da própria tentativa, sem o teto do
  histórico. Respostas de outra criança da dupla não completam a atividade. Salvar novamente
  invalida a conferência anterior; o histórico permanece. `facts.interactions` alimenta a política
  v2; `complete` continua sendo a única conclusão e premiação, na mesma transação.
- Não cria régua, PDI, diagnóstico ou inferência de habilidade. A visão expõe resposta, resultado
  local da tarefa, ajuda declarada e data. Atividades de projeto v1 conservam seus requisitos.
- Prova de integração: `tests/db/activity-interactions.test.ts` usa o harness oficial e as
  migrations reais (`ACCESS_RIGHTS_TEST_DATABASE_URL` local descartável). Sem essa variável, o
  teste é pulado; isso não qualifica a persistência SQL.

## A junção do perfil da escola no da família (lote M do Sistema Zero Escola, 08/12/2026, migrations 0309 e 0310)

O motor da junção (o molde da J5). Desenho e limites: `docs/implantacao/escola/README.md`, "Lote M".
- **Rotas privadas** `POST /members/internal/profile-merge/{preview,apply,revert}`
  (`profile-merge.routes.ts`, `INTERNAL_API_TOKEN`, só o Auth). `ProfileMergePeerService` relê o
  propósito no Auth (`createProfileMergePurposeHttpGateway`) antes de qualquer coisa.
- ⚠️ **Só com a fonte das criações em `canonical`:** em `legacy` ou `frozen` a prévia recusa com
  `ProfileMergeCreationSourceRequiredError` (409 `PROFILE_MERGE_CREATION_SOURCE_REQUIRED`). F precisa
  da âncora e da linha canônica com a conta criadora igual à do Auth (`PROFILE_MERGE_TARGET_NOT_READY`).
- **O que move** (`domain/profile-merge/members-merge-plan.ts`: a tabela, a forma do dono e a chave
  que colide; `tests/unit/profile-merge-plan.test.ts` confere cada uma no esquema). O repositório
  (`profile-merge.repository.ts`) lê as colunas no `information_schema`: a coluna da conta
  (`account_id`, `creator_account_snapshot_id` ou `creator_account_id`) recebe a conta criadora de F
  e o `institution_origin_sha256` some (as CHECKs e a FK da 0273 exigem os dois juntos). O que F já
  tem fica em S; a aula feita nos dois é item (`members:lesson:<aula>`; "Escola" troca as linhas de
  chave natural por guardar, apagar e devolver na mesma transação; nas de id, a de S vai primeiro e a
  volta das de F deixa de fora as que acabaram de chegar, senão a linha de S quicava de volta).
- **Tudo o que é da criança tem destino:** cada tabela que a exclusão apaga ou retém
  (`MEMBERS_LEARNER_COVERAGE`) está no plano: vai (`MEMBERS_MERGE_FACT_TABLES`, as tentativas da
  Biblioteca e os dependentes delas), fica contada em S (`MEMBERS_MERGE_KEPT_TABLES`, com `count`
  para somar grupos: oficinas ao vivo, Pensa, V1 das criações, trabalho de criação em andamento),
  segue a mãe que fica (`MEMBERS_MERGE_FOLLOWING_TABLES`), é copiada (as criações) ou é o livro.
  `tests/unit/profile-merge-plan.test.ts` reprova tabela nova da criança sem destino. ⚠️ Tabela nova
  com perfil: classifique na cobertura da exclusão E no plano da junção.
- **Tentativas da Biblioteca:** a que vai leva junto a vaga de S na dupla
  (`shared_learning_participants`), a evidência que S registrou nela (`participation_evidence.actor_id`)
  e a autoria das revisões do projeto (`attempt_project_revisions.writer_profile_id`, também as da dupla
  dessa tentativa). `MEMBERS_MERGE_ATTEMPT_DEPENDENTS`.
- **XP e moedas:** os eventos vão pela chave de origem; o gasto preso a um item (a compra da peça do
  avatar, do quarto e da casa, `<comprador>:<item>` no fim da chave, `MEMBERS_MERGE_ITEM_DEBITS`) vai
  só com o item: se F já tem o item, o item e o gasto ficam em S. O total de XP de F soma o que foi;
  as moedas só PASSAM de S para F até o saldo de S (`mergeRewardApply`: nunca se cria nem se destrói
  moeda). O livro (`reward_adjust` e `reward_deltas`) guarda o que mudou DE FATO em cada lado; a volta
  desfaz por ele e devolve a S só o que ainda sai de F (`mergeRewardRevert`). F sem perfil de
  gamificação ganha um novo (a sequência e o resto do de S, os totais pela soma); o de S fica em S.
- **Repetição:** a aplicação e a volta repetidas devolvem o recibo gravado, fora e DENTRO da
  transação (a chamada concorrente que esperava as travas não vira "mudou"); o par confere antes de
  copiar os bytes. Aplicar o que já voltou é `PROFILE_MERGE_CHANGED`.
- **A cerca do perfil juntado:** com a junção aplicada, as gravações (POST/PUT/PATCH/DELETE) das
  sessões de perfil de S são recusadas na borda do Members (`merged-profile-fence.ts`, 403), no mesmo
  `onBeforeHandle` da cerca da exclusão da conta: uma leitura pelo índice da origem
  (`isMergedAway`), só para o Kids, o crachá e a sessão de perfil. O token de S dura até 15 minutos
  depois da cerca do Auth; antes do passo do Members, uma gravação em S muda o inventário e a junção
  volta sozinha.
- **Criações:** as vivas de S que F não tem, em todas as ferramentas, são copiadas para as chaves
  de F (`provenance = 'profile_merge'`, `profile_merge_run_id`, id derivado) na régua da importação
  da V4: o piso (o de S quando F não tem; senão o de F soma a versão exigida e a leitura causal, e o
  Pinta ganha uma época nova do grafo), a cabeça do Estúdio selado (a mesma geração), a linha
  inteira, as filas dos objetos (aula, Molda, Estúdio selado e Pinta causal, pelas chaves vivas) e
  as unidades do grafo do Pinta (a em voo vencida). ⚠️ Cada comando leva o marcador do gravador
  verificado da 0220 (`mergeWriterMarkers`: Estúdio, paleta, grafo) e o desliga depois. A paleta do
  Pinta vai só quando F ainda não tem o Pinta. Os bytes vão antes da transação pelo
  `R2ProfileMergeObjectCopier` (sem o R2, a prévia com criações recusa com
  `PROFILE_MERGE_STORAGE_UNAVAILABLE`). O rascunho da aula nos dois é item
  (`members:creation:<ferramenta>.<bloco>`; "Escola" grava em F uma revisão nova).
  `assertLessonCreationObjectsPromotable` aceita a parte `profile_merge` sem intenção. ⚠️ A cópia é
  escrita nativa de F: a impressão nativa e a prova da desativação (V7a), o inventário do corte, a
  régua dos pulados e o uso administrativo leem `provenance in ('native_intent','profile_merge')`.
- **Livro:** `profile_merge_runs` e `profile_merge_rows` (0309, gerada), com a linha de antes e a de
  depois. A volta desfaz da última para a primeira só o que segue como a junção deixou; a cópia de
  criação que F não mudou vira lápide (pelo gravador da ferramenta; o grafo do Pinta de F ganha uma
  época nova). A troca "Escola" volta sem colidir: a cópia de F em S sai (`swap_in`), a de S volta
  (`to_target`) e a de F volta (`swap_out`); o lugar ocupado preserva, nunca derruba a transação. O
  rascunho "Escola" volta à revisão de antes, mas `last_reserved_revision` nunca recua. A linha é
  achada pelo id ou pela chave natural, com subconsultas sem correlação (o índice vale). 0310
  (custom): as sete CHECKs da proveniência aceitam `profile_merge`, NOT VALID (o VALIDATE planejado
  na V4 segue com os mesmos nomes).
- ⚠️ **Data no SQL cru:** `${at(now)}` (`toISOString()::timestamptz`); o postgres.js do Drizzle
  recusa um `Date` cru.
- **Exclusão:** o livro (as linhas inteiras dos dois perfis) sai com qualquer um deles, na exclusão
  da criança (`eraseProfileMergeLedgerOn`, política `members-learner-v5`) e na purga da conta. A
  cobertura confere `source_profile_id`/`target_profile_id` e a coluna `original`. ⚠️ No recibo da
  exclusão é uma chave só (`profile_merge_ledger`) e só quando houve junção: o `deleted` do contrato
  aceita 100 chaves e o par já chega a 98 no pior caso. Tabela nova na exclusão: conte as chaves.
- Provas: `tests/unit/profile-merge-plan.test.ts`, `profile-merge-peer.service`,
  `merged-profile-fence`; Postgres real: `tests/db/profile-merge.test.ts`
  (`ACCESS_RIGHTS_TEST_DATABASE_URL`: a troca "Escola" e a volta, o rascunho "Escola" e a cópia, as
  moedas, a repetição concorrente).

## Virada, lote V7b-admin: a página "Virada das criações" (08/12/2026, sem migration)

- **Rotas** `/members/admin/creation-source-cut` (`creation-source-cut-admin.routes.ts`,
  `CreationCutAdminService`, `creation-cut-admin.composition.ts`): inventário, estado e prévia e
  aplicação de cada passo. O executor dos passos é `application/creations/creation-cut-steps.ts`
  (o CLI re-exporta). ⚠️ Passo novo do corte: no executor, para valer no CLI e na página.
- ⚠️ O ator sai só dos cabeçalhos do Gateway (`creationCutAdminActor`); a prévia é um selo cifrado
  com o token interno (nunca confiar numa prévia montada pelo navegador); pausar, ativar, desativar,
  abortar e voltar pedem login recente (15 min). Só staging e local.
- ⚠️ **Revisão de segurança (08/12/2026):**
  - o ambiente sai só de `resolveCreationCutEnvironment` (`creation-cut-environment.ts`), a régua
    da página e do CLI, que falha fechada: `staging` só com `RAILWAY_ENVIRONMENT_NAME` exatamente
    `staging`; `local` só sem Railway, com o banco e o Auth em loopback e fora de produção;
  - a autoridade reaproveitada do serviço do corte é da mesma pessoa e da mesma sessão;
  - o arquivo do passo é `criacoes-corte-passo-v2`, com o `binding` (o freeze, o corte aberto e, na
    desativação, a ativação que a prévia viu). A aplicação recusa quando ele não é o de agora, e a
    prévia v1 pede uma nova. Passo novo grava e confere o vínculo no executor.
- Os passos longos aceitam `budgetMs` (o serviço do corte e a ancoragem): `partial` e repetir.
- ⚠️ As falhas trocadas por "indisponível" (`LearningStorageUnavailableError`,
  `CreationHistoryUnavailableError`) NÃO levam a original em `cause`, nem texto, SQL ou parâmetros.
  O commit e65f80bded desfez de propósito a tentativa de guardar a `cause`, e
  `tests/unit/private-learning-storage.test.ts` exige isso. Não reintroduzir.
- Detalhes: `docs/implantacao/escola/README.md`, "Virada, lote V7b-admin".

## Virada, lote V7a2: portões da V7b (08/12/2026, sem migration)

- **Jogo do Pensa do adulto fora do lugar** (`creations/<conta>/studio/pensa-<projeto>/`, da restauração
  antiga): `misplacedPensaAdultGame` (`creation-history-import-conversion.ts`) mapeia só a forma
  exata para a chave canônica do adulto (o resto segue `key_unmappable`); o apagamento do adulto
  agenda a pasta exata na limpeza do Pensa (`pensa_deletion_jobs`). ⚠️ Mapeamento novo de chave na
  importação: estreito, determinístico e no fecho do plano, sem mudar os fechos das outras formas.
- **`transientSqlFailure`** inclui o 40P01 (impasse): o Postgres desfaz a transação inteira e quem
  chama converte depois dela. ⚠️ Não use para continuar uma transação nem repetir no lugar.
- Detalhes: `docs/implantacao/escola/README.md`, "Virada, lote V7a2".

## Virada, lote V8: o V1 selado e as travas da transição fora (08/12/2026, sem migration)

- **Só em `canonical`.** A produção fica em `legacy` por semanas: em `legacy` e `frozen` as respostas
  são as de antes. Detalhes, a tabela por modo e o que a produção precisa:
  `docs/implantacao/escola/README.md`, "Virada, lote V8".
- **V1 selado:** `refuseLegacyCreationWriteWhenCanonical` (`creation-source-control.ts`) no começo
  de `CreationSqlStore.write` com o store antigo (escopo legado e de sujeito) e da escrita do ramo
  legado de `withPintaSqlStore`: em `canonical`, 409 `CREATION_REOPEN_REQUIRED` com
  `canonical_subject` antes de qualquer resposta antecipada (base vencida, cota, partes). ⚠️
  Gravador V1 novo passa por um desses dois pontos. A leitura V1 segue (só leitura).
- **A baixa com o leitor selado do Estúdio diz a fonte sempre** (revisão da 6.4 do Multiplayer):
  com `studioReader=STUDIO_SEALED_STORAGE_READER`, `withCreationSource(..., { explicit: true })` põe
  `creationSource: 'legacy'` também; a falha da leitura do modo continua sem fonte, e quem precisa da
  certeza (o BFF da sala online) fecha. A lista, a baixa sem leitor e o leitor legado não mudaram.
- **Perfil de origem da escola:** `assertLegacyCreationProfileOrigin` não recusa em `canonical`; as
  ferramentas livres dele no canônico usam `nativeFreeToolCreationContext` (nunca admite).
- **Galeria de sempre em casa desse perfil:** abre em `canonical` (`LearnerGalleryDeliveryService`
  com `creationSource`); `subjectCreationReadSelection` sem a opção trata o perfil da escola como
  todo perfil; `assertLearningSubmissionSource` manda a galeria sem a impressão (a de sempre) à
  conferência de todo perfil. A galeria do D3 leva sempre a impressão.
- **Galeria da aula em casa (09/12/2026):** `LearningExecutionService.open` diz
  `creationSource: 'canonical_subject'` na sessão de casa do perfil de origem da escola, só em
  `canonical` (`schoolOriginCreationSource`, com o mesmo `DrizzleCreationSourceModeReader` da galeria
  de sempre, a porta `creationSource` do serviço); o player de casa do Kids troca então o D3 pela
  galeria de sempre. Em `legacy`/`frozen`, sem a porta, com a leitura falhando, no crachá e para a
  família e o adulto, sem o campo (resposta de antes). ⚠️ Mudou a régua da galeria de sempre desse
  perfil? Mude as duas juntas: o player só oferece o que o serviço aceita. Testes:
  `tests/unit/school-origin-home-gallery.test.ts` e o caso novo de `tests/db/creation-source-client-door.test.ts`.
- **Perfil da família no tablet:** já abria em `canonical` desde a revisão do C3 (prova nova).
- **Compactação canônica:** `DrizzleCanonicalCreationTombstonesRepository`, chamada por
  `CompactCreationTombstonesService` quando o V1 recusa com o 409 (só em `canonical`); a mesma
  retenção e o mesmo lote, 24 h de folga depois da ativação
  (`CANONICAL_TOMBSTONE_ACTIVATION_GRACE_MS`), nenhum objeto apagado (a fila de retirada canônica
  confere as referências).
- **Órfãos da pré-cópia (o que a V4 deixou):** `DrizzleCanonicalPrecopyOrphansRepository`, no mesmo
  cron, depois da compactação canônica e da mesma folga: os destinos das ferramentas livres fora do
  corte ativado e sem referência vão para a fila de retirada canônica (recibos da fila). Um sujeito
  por transação (`lockCanonicalSubject`), nunca com corte capaz de admitir. `claimPrecopies` não
  devolve nada em `canonical`. ⚠️ Não limpar no `abort` nem no selo: o recibo da pré-cópia é
  imutável e um corte futuro o reaproveita. O rascunho da aula fica (a fila da aula sem trabalhador).
- **Testes:** `tests/unit/virada-v8.test.ts`, `tests/unit/precopy-orphans.test.ts` e, no banco real,
  `tests/db/virada-v8.test.ts` e `tests/db/precopy-orphans.test.ts`.

## Virada, lote V7a: ativação da fonte canônica (código) (08/12/2026, migrations 0307 e 0308)

- **O que é.** O código da ativação (V7b é a operação, depois). Nada ativa em ambiente real.
  Detalhes, decisões e o roteiro do operador: `docs/implantacao/escola/README.md`, "Virada, lote
  V7a: ativação (código)".
- **Leitor versionado:** `readVersionedCreationSourceOperation`
  (`creation-source-operation-records.ts`): `frozen/1` pelo registro V1, `canonical/2` pelo V2 com
  o corte `activated` e o recibo `activate`. Vale em `readCreationSourceState`,
  `DrizzleCreationSourceModeReader` e `assertCanonicalCreationSource`. ⚠️ Leitor novo da fonte em
  `canonical` usa este, nunca a linha de controle sozinha (a dica adiantada é a exceção).
- **Ativar e desativar:** `creation-source-activation.repository.ts` (CAS sob a trava exclusiva;
  a prova no registro V2; a linha de base nativa por sujeito na coluna `native_baseline`, que o
  leitor V2 não lê; a desativação compara sujeito a sujeito, sem o sujeito fechado). Serviço do
  corte: `seal`, `activate`, `deactivate`. CLI: `seal` (SELAR), `activate` (ATIVAR, e
  `--aceitar-pulados ACEITAR-PULADOS` só na staging), `deactivate` (DESATIVAR). O CLI roda no
  processo, pelo serviço (não há rota de admin). ⚠️ Sair de `canonical` só pela desativação: a
  0308 recusa o UPDATE direto da linha de controle.
- ⚠️ **Pulados ativos com histórico:** a ativação recusa (`active_skipped_subjects`) sem a raiz
  aceita da prévia. Em produção, resolver cada um antes; nunca aceitar.
- **Trabalhador dos bytes:** a rota privada `creation-source-cut-objects.routes.ts` está montada
  (token interno e member-shell; fora do gateway). O operador roda
  `scripts/criacoes/copiar-bytes.ts` (raiz), que leva a entrada do member-shell
  (`creation-history-copy-run.ts`) ao community-kids pelo `railway ssh`.
- **Selo:** só sujeito pulado pode ficar pendente; o livro `creation_source_cut_skips` guarda o
  motivo (`creation-source-cut-skips.ts`; a régua em `creation-history-import-skips.ts`).
- **Renovação do vínculo:** `creation_subject_binding_renewals`; o vínculo efetivo é a renovação
  mais nova (`effectiveCreationBindingSql` em `learning-creation-context.ts`). ⚠️ Leitor novo do
  vínculo revisado usa o vínculo efetivo.
- **Suporte no grafo canônico do Pinta:** `support: true` só nas leituras
  (`support-pinta-causal.reader.ts`, `SupportPintaReadScope`); escrita com a marca recusa; o
  perfil da escola e o sujeito cercado ou excluído recusam.
- ⚠️ **Testes de banco em `canonical`:** `tests/support/creation-source-mode-fixture.ts` entra
  pela ativação de verdade (`enterCanonicalCreationSource`) e sai pela desativação, o abort e a
  volta (`leaveCanonicalCreationSource`). Depois de escrita nativa a fonte fica em `canonical`:
  a prova que semeia V1 depois disso usa outro banco. O selo recusa V1 de sujeito ativo sem
  importação: semeie esse V1 depois da virada, ou importe-o antes.
- **A ancoragem do lote V3** conta só os cortes do freeze atual. Depois da virada (09/12) ela
  roda em `canonical` só para quem não tem linha V1 (ver "Ancoragem depois da virada", no topo).
- **Pensa:** fica no V1 até a frente V6b (o canônico com a restauração); a V7b exige a V6b.

## Virada, lote V6: a fonte para os clientes (07/12/2026)

- `lessonDraftSource: 'canonical_subject'` para a família e o adulto só com a fonte em `canonical`.
- `creationSource` na lista e na baixa V1 e em `/members/access`, só fora do `legacy`
  (`withCreationSource`, em `creations.routes.ts`).
- `CreationReopenRequiredError(creationSource)`: `details.creationSource` diz de onde veio a recusa.
- A galeria e a entrega do desenho da aula leem o canônico em `canonical`
  (`DrizzleLearningCreationReader`, o gêmeo de `assertLearningSubmissionSource`,
  `pintaLessonSourceKey` em `domain/creations/pinta-lesson-seal.ts`).
- Decisão: o envio em dia e a verificação de projeto do perfil da escola leem o canônico em
  qualquer modo (`subjectCreationReadSelection(..., { schoolProfile: 'canonical' })`); a galeria, a
  entrega pela rota de sempre e a guarda do envio antigo do Pinta seguem a régua antiga.
- Detalhes: `docs/implantacao/escola/README.md`, "Virada, lote V6".

## Transportes canônicos de todo sujeito, no escuro (virada, lote V5, 07/12/2026, sem migration)

- **O que é.** O caminho canônico das criações para a criança da família, o adulto e o perfil da
  escola, montado e escuro: a família e o adulto só passam com a fonte global em `canonical`; o
  perfil da escola (o canário) segue igual. Detalhes, o que ficou de fora e os limites:
  `docs/implantacao/escola/README.md`, "Virada, lote V5: transportes canônicos (escuro)".
- **A regra.** `canonicalCreationSourceRefusal` (`domain/creations/canonical-creation-source.ts`):
  `legacy` 409 `CREATION_REOPEN_REQUIRED`, `frozen` 503 `CREATION_SOURCE_MIGRATING`, `canonical`
  passa. `assertCanonicalCreationSource` (`creation-source-gate.ts`): na escrita, a trava e a linha
  de controle do 0219 (`FOR SHARE`); na leitura, só a linha da fotografia, sem a trava. Feito no
  lote V7a: em `canonical` lê o registro da ativação pelo leitor versionado (V2), como
  `readCreationSourceState` e o `DrizzleCreationSourceModeReader`. Sem trava, para a recusa adiantada e
  `lessonDraftSource`: `DrizzleCreationSourceGateReader`. Leitores vivos:
  `subjectCreationReadSelection` (V1 em `legacy`/`frozen`; o perfil da escola fica no V1).
- ⚠️ **Store canônico livre:** os três pontos de entrada de `CreationSqlStore` (`read`, `inspect`,
  `write`) e o `withPintaSqlStore` canônico chamam `assertCanonicalCreationRead`/`Write` para a
  família e o adulto. Ponto de entrada novo do store canônico tem de chamar a régua.
- ⚠️ **`lessonDraftSource` da família e do adulto:** só `migrating` (a pausa). Em `legacy` e em
  `canonical`, nada: o player de hoje leva `canonical` ao transporte da casa da escola. O valor da
  V6 é outro (`canonical_subject`).
- **Lista da casa da oficina** (`live-home-projects.ts`): em `canonical`, só o canônico, sem o V1.
- **Aula:** `CanonicalLessonCreationAccess` + `CanonicalLessonCreationsService`
  (`canonical-lesson-creations.composition.ts`), rotas
  `/members/internal/lesson-creations/:tool/:blockId/*` com `subjectId`. A marca
  `LearningCreationContext.requireCanonicalSource()` só vem deste caminho; o crachá e a casa da
  escola não a têm.
- **Livres e Pinta causal:** NativeFree e `CanonicalPintaCausalService`
  (`native-free-creations.composition.ts`), rotas `/members/internal/free-creations/{learner,adult}/*`
  e `.../pinta/*`, com a régua em `onBeforeHandle` para todo sujeito.
- ⚠️ **Testes de banco em `canonical`:** desde o lote V7a, a fixture
  `tests/support/creation-source-mode-fixture.ts` faz a ativação e a volta de verdade (ver o lote
  V7a acima). A semente V1 grava com `legacy` (o gatilho 0219).
- **Rascunho da aula importado:** resolvido pela segunda revisão do V4. A importação registra os
  objetos em `learning_lesson_creation_objects` (`history_import`), e apagar ou substituir pelo
  caminho canônico passa a retirar o objeto anterior.
- **Testes:** `tests/unit/canonical-creation-transports.test.ts`,
  `tests/unit/creation-source-writer-guards.test.ts` e, no banco real,
  `tests/db/canonical-creation-transports.test.ts`.

## Importação do histórico das criações, no escuro (virada, lote V4, 07/12/2026, migrations 0305 e 0306)

- **O que é.** O motor que copia o histórico V1 para o canônico, com recibos, para a V7 ensaiar.
  Nada vivo o monta; nada é ativado; o V1 nunca muda. Detalhes, ordem de operação e limites:
  `docs/implantacao/escola/README.md`, "Virada, lote V4: motor de importação (escuro)".
- **Onde está.** Serviço `application/creations/creation-source-cut.service.ts` (freeze, captura,
  classificação automática, pré-cópia, importação, abort, volta ao legado; o lote V7a trouxe o selo com
  os pulados, a ativação e a desativação).
  Repositório `creation-history-import.repository.ts`, conversão pura
  `creation-history-import-conversion.ts`, domínio `domain/creations/creation-history-import.ts`.
  Rota privada (montada desde o lote V7a, fora do gateway) `interfaces/http/routes/creation-source-cut-objects.routes.ts`. CLI
  `scripts/criacoes-corte.ts` (precopy, freeze, capture, classify, import; `scripts/lib/criacoes-corte-steps.ts`).
- **Proveniência.** `provenance` (`native_intent` padrão, `history_import`) e `import_admission_id`
  nas seis tabelas canônicas espelho (`canonicalCreationProvenanceFields` em `schema.ts`). As
  constraints entram NOT VALID na 0306; o VALIDATE fica para um lote posterior, numa custom
  própria (o SQL está no README). O livro das linhas importadas é `creation_history_import_rows`;
  a pré-cópia, `creation_history_precopies` (a chave inclui o plano, que leva a linha V1); a volta
  da pausa, `creation_source_unfreezes`.
- ⚠️ **A linha `history_import` não age antes da ativação.** Leitor ou trabalhador vivo que lê as
  tabelas canônicas filtra com `canonicalRowIsLive` (`canonical-provenance.ts`): a casa ao vivo, a
  retirada canônica, a limpeza das unidades do Pinta e o uso administrativo já filtram. Leitor novo
  também filtra. As contagens da exclusão contam a cópia (ela sai junto).
- ⚠️ **A volta ao legado apaga o importado** dos cortes abortados do freeze, na mesma transação,
  e recusa se uma linha mudou (a saída é `unfreeze --forcar FORCAR-VOLTA` depois da prévia, que
  lista só contagens e hashes). As cercas da cabeça selada e da paleta liberam esse DELETE pela
  função `creation_history_unfreeze_purge_open` (0306).
- ⚠️ **O hash das linhas é uma projeção fixa** (`creation-history-import-digest.ts`, versão no
  livro). Migration nas seis tabelas canônicas durante um freeze: só aditiva. Coluna removida,
  renomeada ou com outro tipo trava a volta (só forçada) e a adoção.
- ⚠️ **O rascunho da aula importado entra na fila da aula** (`learning_lesson_creation_objects`,
  `history_import`, sem `ticket_hash`, com a admissão). `assertLessonCreationObjectsPromotable`
  aceita a parte reaproveitada `history_import` sem intenção. Trabalhador novo dessa fila pula a
  linha `history_import` antes da ativação (`canonicalRowIsLive`).
- **Quem pula a criança:** a própria cerca, o apagamento e só a purga legada da conta criadora
  (`account_deletion_fences`). A remoção adulta (V2) do criador não pula a criança.
- ⚠️ **As cercas da 0220** reconhecem o gravador verificado por marcadores locais
  (`members.pinta_graph_writer`, `pinta_palette_writer`, `studio_sealed_writer`). A importação liga
  cada um só no comando que precisa dele: o marcador da paleta numa linha que não é a paleta recusa
  o INSERT.
- ⚠️ **A janela do histórico e o COMMIT.** Os gatilhos adiados dos recibos (0233) rodavam no
  COMMIT, onde o Postgres já desligou o `statement_timeout`. `withCreationHistoryAuthority` agora os
  roda antes (`set constraints all immediate`) com o que sobra da janela e confere a janela
  depois. Teste: `tests/db/creation-history-window.test.ts`.
- **Classificação.** `qualifySelection` aceita o perfil arquivado só com
  `{ archivedProfiles: 'allow' }` (o classificador automático). `bindReviewedLearningCreation` e
  o manifesto aceitam o vínculo de reserva nativa do mesmo sujeito.
- **Testes:** `tests/unit/creation-history-import.test.ts`,
  `tests/unit/creation-history-import-migrations.test.ts`,
  `tests/unit/creation-source-cut-objects-routes.test.ts`, `tests/unit/criacoes-corte-cli.test.ts` e,
  no banco real, `tests/db/creation-history-import.test.ts` e
  `tests/db/creation-history-window.test.ts`.

## Conteúdo da equipe sem a voz gravada de uma criança (proteção do menor, 07/12/2026)

- `assertStudioBlockProject` (`content-admin.service.ts`, projeto inicial e cada exemplo da aula)
  recusa um projeto com som marcado `capture: 'microphone'` (`studioProjectHasRecordedVoice` do
  core), ao lado da extensão em construção, com `InvalidContentCommandError` (`VALIDATION_ERROR`) e
  a frase da equipe (`STUDIO_RECORDED_VOICE_TEAM_REFUSAL`). Vale no rascunho, na publicação da aula
  e no portão da galeria de exemplos (`studio-examples-publication-gate.ts`, que confere por
  `assertBlockCoherent`).
- Desafios do Arquipélago (`arquipelago-objectives.service.ts`): o projeto inicial e o gabarito com
  fala gravada levantam o problema `STUDIO_RECORDED_VOICE` e o desafio não é conferido.
- Só a marca conta: um som `fala-1` enviado do computador é um som qualquer.
- Testes: `tests/unit/studio-authoring-policy.test.ts` e `tests/unit/arquipelago-objectives.service.test.ts`.

## Em casa, o Zappy e o padrão do ranking pela faixa da IDADE (07/12/2026, migration 0304)

Decisão da Helena (proteção do menor): a faixa da TURMA decide o conteúdo (trilhas, o que aparece,
com quem a criança disputa); a faixa da IDADE decide o Zappy e se a criança aparece no ranking quando
os pais não escolheram.
- **Retrato:** `learner_band_snapshots.age_band` (migration `0304_learner_age_band`) guarda a faixa
  pela idade que o Auth respondeu, em qualquer origem; nula sem data de nascimento. CHECKs:
  `age_band` nas `AGE_BANDS` e, com origem `age`, `age_band` nula ou igual à faixa (a nula é o lado
  fechado e deixa o members de antes da coluna gravar, na troca ou na volta de versão). A 0304 preenche os retratos com origem
  `age` (a faixa é a da idade) e apaga de `learner_retained_capabilities` o que foi guardado acima da
  faixa da idade, e tudo de quem não a tem (as próximas leituras guardam de novo o que a idade dá).
  Os retratos de turma ficam com a idade nula até a próxima leitura (o pedido do app depois de 15 min
  ou a varredura dos retratos de antes de hoje).
- **Leitura:** `LearnerBandService.readings`/`readingOf` devolvem `LearnerBandReading`
  (`{ view, ageBand }`, `domain/learner-band`); `ofProfiles` continua com a vista publicada. A faixa
  da idade NUNCA sai numa resposta (com a data da troca diria a idade): só o booleano.
- **Ferramentas:** `learnerToolsView({ band, ageBand, ... })` do core tira o `ai` (e o `pensa`, que
  depende dele) que a política da faixa efetiva dá e a da idade não (`AGE_GATED_CAPABILITIES`); sem
  idade, sem Zappy pela faixa; a política da faixa da idade vale sempre. Vale no `ToolAccessService`
  e no `learnerToolCapabilitiesOn` (lê o `age_band` do retrato). A retenção guarda a faixa da IDADE,
  qualquer que seja a origem. **A Jornada antiga também passa pela idade** (revisão de segurança
  de 07/12, consequência da decisão "em casa, a IA segue a faixa da idade"; o guia: Faísca e
  Explorador não conversam com IA): o `ai`/`pensa` congelado em `learner_legacy_journey_capabilities`
  só vale se a faixa da idade os libera (sem idade, não vale); o resto do legado continua. O adulto
  (Realizador, `adult_journey_grants`) fica fora dessa régua. Testes:
  `tests/unit/band-tools-retention.test.ts` e `tests/db/band-tools.test.ts`.
- **Padrão do ranking pela idade, em todos os lugares:** SQL `shownInRanking` (via
  `rankingDefaultOn`, que lê `age_band`), `ClassRankingService` (o leitor devolve `ageBand`),
  `assertShownInRanking` (liga e ranking: `RankingBandReader.bandsOf` devolve `{ band, ageBand }`; a
  coorte segue `band`), o perfil público (`composition-root`), `ParentControlsService.rankingDefault`
  (`ageBandOf`), a ficha do Admin (`bandDefault`), o placar do Admin (`rankingDefault` POR CRIANÇA em
  cada item; saiu o da página) e o `/gamification/me` da criança (`rankingDefault`, que o Kids usa
  em `rankingShownFor`). Sem idade conhecida, fora.
- Os testes em memória: `gamification.learnerAgeBands` (sem entrada, a mesma faixa de
  `learnerBands`). Testes: `tests/unit/band-tools-retention.test.ts`,
  `tests/integration/band-ranking.test.ts`, `tests/db/band-tools.test.ts`,
  `tests/db/admin-band-scoreboard.test.ts` e `tests/db/learner-band-snapshots.test.ts` (a 0304 por
  `beforeTag`).
- **A escola:** no tablet não há Zappy. A regra do Zappy da turma (`schoolAiChatControl`, pela faixa
  da turma) continua igual e só desliga; as ferramentas de QUALQUER sessão da criança passam pela
  régua da idade. Em casa vale a mais restrita entre a idade, os pais e a escola.
- **Consequência no ranking da turma (tablet e Escola):** o `ClassRankingService` também usa o padrão
  pela idade, então a criança da Faísca pela idade numa turma Explorador, sem a escolha dos pais, não
  aparece no ranking da turma (e não vê a posição de ninguém). Mantido de propósito: protege mais.
- **O guardado também passa pela idade na LEITURA:** `retained(profileId, ageBand)` (repositório e
  `learnerToolCapabilitiesOn`) só considera o que foi guardado até a faixa da idade de agora, pela
  ordem das `AGE_BANDS`; nada sem ela. Uma linha gravada acima da idade (um members antigo, depois do
  DELETE da 0304) nunca libera nada. O que a idade deu não sai: a idade só cresce.
- **Aba Limites (Família):** o GET das chaves devolve também `zappyInTools` (`boolean | null`: o
  Zappy está hoje nas ferramentas pelo `ToolAccessService`; `null` = não deu para ler), sem expor a
  faixa da idade. `ParentControlsService.zappyInTools`.


## Sem o bootstrap da Jornada Kids e o código órfão (07/12/2026, trilhas por faixa, lote FC2)

- **Admissão sem a política:** `registerKidsProfileOn` (`kids-journey.repository.ts`) grava só o
  REGISTRO do perfil (a linha em `kids_journey_earned`), sem ler a política Kids. Perfil novo nasce
  vazio (`noob`, sem capacidades nem acessos, `policy_version` 1, o número do recibo); a linha que
  já existe não muda (histórico; as ferramentas vêm do `ToolAccessService`, nunca dela). Recusa (erro, sem escrita) o
  perfil cujo registro ou perfil de gamificação Kids é de outra conta; trava só a gamificação do
  perfil (o chamador segura as do sujeito). Usam: a admissão pela conta (`initializeProfile`, que
  continua 202 para o perfil já canônico e recusa a origem da escola), a V2
  (`materializeLearnerV2`, que agora sempre completa o checkpoint), a admissão do crachá
  (`school-learning-admission.repository.ts`) e a do perfil assumido da escola
  (`institutional-family-admission.ts`, que não devolve mais `null` por política em preparação).
- **Recibo:** `policyVersion` = `KIDS_PROFILE_REGISTRY_VERSION` (1, `kids-journey-repository.port.ts`):
  o contrato do Auth exige inteiro positivo. O recibo V2 já gravado devolve o número de antes.
- **A porta encolheu** para `initializeProfile`/`initializeLearner`/`initializeLearnerV2`/`listOwners`.
  Saíram `readSnapshot`, `freezeEarned`, o seed/captura/baseline/publicação (`initializeSeed` …
  `publishPrepared`, inclusive o `advancePreparation` e os testes de banco dele),
  `beginLockedKidsJourneyMilestone`, `readKidsJourneySnapshot`, `kids-journey-facts.ts`,
  `kids-journey-catalog-fence.ts`, `KidsJourneyBootstrapService`, `KidsSeedCaptureService`, a porta e
  o gateway da coorte do Auth, `scripts/bootstrap-kids-journey.ts` (e o `journey:bootstrap`, a linha
  do Dockerfile e a do `qa/image-smoke.mjs`) e os erros `KIDS_JOURNEY_INITIALIZING`/`_CONFLICT`/
  `_PREPARATION_MISSING`. As tabelas `kids_journey_policy`/`_preparations`/`_preparation_owners`/
  `_revisions` ficam como histórico (a purga continua apagando a coorte da conta).
- **Onda de deploy:** `scripts/ci/kids-journey-rollout.mjs` (staging e produção) virou só a barreira
  da ordem: Members no ar e antigos `REMOVED` (o preDeploy já rodou o `db:migrate`) → Auth no ar e
  antigos `REMOVED` → apps (`{ status: 'deployed' }`); onda só de apps: preflight readonly + o
  Members ativo único, saudável e versionado (`verifyActive`, `{ status: 'verified' }`). Saíram
  `scripts/release/kids-journey-bootstrap.mjs` (e o teste) e a porta `remote` (migrate/initialize/
  advance/publish/verify por SSH). `stagingJourney`/`uuidPattern` moram em
  `scripts/release/kids-journey-targets.mjs`. A produção registra `backendBarrier` no lugar de
  `publishedVersion`. Revisão do FC2: depois do Auth retirado, `verifyActive(deadline, membersId)`
  confere de novo que o Members ativo é o deployment desta onda, no mesmo SHA (senão falha fechado,
  "Members mudou durante a onda"). A rota da coorte do Auth, que só o bootstrap chamava, saiu.
- **Órfãos que saíram:** `listQualifyingJourneySlots`/`listJourneyCourseState` (os selos ficam em
  `listCourseMilestones`; `tests/db/course-milestones-sql.test.ts` prova o SQL dele) e o
  `JourneyCourseState`; `domain/gamification/levels.ts` (e o `JourneyCourseLevel`); o leitor dos
  fatos das Maestrias (`mastery-journey-facts.ts`, os dois); o `DrizzleAdultJourneyRepository`
  inteiro e `adult-journey-capture.ts` (sobra `syncAdultJourneyCurriculum`, da conversão J5);
  `creator-journey-seed.ts` e `config/creator-journey-curriculum.json`; `creator-journey-course-grants.ts`
  (a tabela `creator_journey_course_grants` fica como histórico: a purga e a classificação a leem); o script
  `finalize-first-steps-rollout.ts` (e o `career:finalize-first-steps`, a linha do Dockerfile) com o
  teste `journey-snapshot-release`; o seed de QA `seed-kids-49.mjs`; o bootstrap da pilha de QA
  (`tests/e2e/adult-parity-stack.mjs`, o manifesto perdeu `policyVersion`) e da pilha local
  (`scripts/local-studio-stack/setup.ts`).
- **Ficam de propósito:** o `'journey'` do `CourseAccessReason` (é o acesso pela licença Kids, ainda
  produzido pelo catálogo, meus cursos e acesso); a conversão J5 (`jornada-unica-historico.ts`, script
  de operador ainda vivo: não usa o leitor das Maestrias, só `syncAdultJourneyCurriculum` e a fonte
  do currículo); `journey-history-review*`, os domínios de origem e a checagem de
  `kids_journey_earned` em `unanchored-subject-history.ts` (a virada das criações).
- A recusa de `sharedJourneyAnchor` agora diz que a origem do curso canônico não muda e que faixas e
  trilhas decidem quem o vê (o editor do currículo não existe mais).
- **Testes:** o fake `InMemoryKidsJourneySnapshots` lê só `owners` (como o real); o `admitSession`
  grava a conta do perfil de gamificação Kids quando ele existe (a sessão de outra conta é recusada)
  e não admite o perfil de gamificação sem conta. Teste que chama o serviço direto registra com
  `kidsJourneySnapshots.owners.set(perfil, conta)`. Os testes de banco não publicam mais a política
  (`kids-journey-seed-fixture.ts` saiu). Testes: `tests/db/kids-journey.repository.test.ts`
  (registro sem a política), `canonical-learner-admission`, `learner-materialization-v2`,
  `kids-journey-publication-purge`, `user-data-purge`, `adult-removal-peer`,
  `journey-survives-access-end`, `course-milestones-sql`, `course-distribution`;
  `scripts/ci/kids-journey-rollout.test.ts`, `kids-journey-production.test.ts`,
  `production-release.test.ts`.

## O curso sem a Jornada (07/12/2026, trilhas por faixa, lote FC1)

- **Contrato do curso:** saíram `careerSlot`, `journeyRole`, `curriculum`, `careerLock` (e
  `JourneyCourseLockView`/`CourseCurriculumView`) das vistas do aluno (`MyCourseView`,
  `CatalogCourseView`, `CourseDetailView`, a prévia da coleção) e `careerSlot`, `journeyRole`,
  `hasShowcaseBlock` e `creatorPlanning` da vista do Admin. O domínio `Course` e `CourseFields` não
  têm mais a posição; o DTO do Admin não declara mais os dois campos (o Admin anterior que os mande
  tem os dois descartados pelo `normalize` do Elysia).
- **Banco (expandir e contrair, sem migration):** as colunas `career_slot`/`journey_role`, os CHECKs
  e o índice `courses_career_slot_uq` ficam. O curso novo nasce neutro (nulo/`reward`, os padrões);
  `updateCourse` grava o neutro em todo salvamento (o curso antigo sai da posição ao ser salvo,
  como o Admin fazia desde o U4), e por isso a edição nunca esbarra nos CHECKs nem no índice
  (`tests/db/legacy-journey-position-edit.test.ts`). O award já não grava `source_career_slot`
  (T7b). Ainda leem as colunas só os órfãos do FC2 (reconciliação da admissão Kids, os leitores
  antigos do ledger `listQualifyingJourneySlots`/`listJourneyCourseState`, o script
  `finalize-first-steps-rollout` e o seed de QA `seed-kids-49.mjs`) e a migration de dados da
  trilha livre (ordem por `career_slot`).
- **Conferências do Admin:** saíram as da Jornada (posição/papel por degrau, curso ao vivo e para
  pais "fora da Jornada", a trava do Mural `NoShowcaseBlockError`/`CAREER_SLOT_CONFLICT` em todos os
  caminhos, as aulas planejadas `creatorSeed` e o `creatorCurriculumEnabled`). Ficaram, com nome
  próprio e teste: `assertParentsCourse` (para pais: só Kids, só gravado, sem blocos do Estúdio) e
  `assertPrimeirosPassosIn2d`. O marcador `metadata.creatorSeed` fica no curso (a regra única da
  0250 o lê para a distribuição); o clone não o leva, e a sincronização tira da lista as aulas
  planejadas sem destino.
- **Contrato entre ambientes:** a captura (`course-publication-source.dtos.ts`) aceita
  `careerSlot`/`journeyRole` como opcionais e os DESCARTA (o ambiente anterior ainda manda); o
  ambiente novo não os manda (`withoutDistribution` tira as duas colunas). ⚠️ Os dois campos saem
  do contrato na versão seguinte. ⚠️ Ordem: com a staging nova e a produção antiga, a produção
  antiga recusa a captura sem os campos (o `strictObject` os exige): a promoção de cursos fica
  parada até a produção subir.
- **Acesso sem a política da Jornada:** saíram `KidsJourneyQueryService`, `AdultJourneyService`, a
  porta `AdultJourneyRepository` e `course-context.ts`. O acesso ao curso Kids (`CheckAccessService`,
  catálogo, meus cursos, coleção nativa, acesso gravado V1) confere só o registro do perfil na conta
  (`application/access/kids-profile-ownership.ts` sobre o `KidsProfileRegistry`): perfil não
  admitido ou de outra conta = 503 `KIDS_JOURNEY_UNAVAILABLE` (como antes); a conta sem perfil no
  curso da criança = 403. A política Kids publicada não importa mais. Os marcos (o selo) vêm de
  `listCourseMilestones` (ledger) para todos.
- **Testes:** o fake `InMemoryKidsJourneySnapshots` virou só o registro (`owners`,
  `unavailableProfiles`, `listOwners`). O `buildApp` admite o perfil de toda sessão de estudo que
  passa pelo `withLearnerTestHeaders` (como a criação do perfil no Auth faria), sem sobrescrever
  um dono já conhecido; teste que chama o serviço direto, ou usa a conta como perfil, registra com
  `kidsJourneySnapshots.owners.set(perfil, conta)`. O perfil não admitido é marcado em
  `unavailableProfiles`.
- (Histórico; resolvido no lote FC2.) O leitor dos fatos das Maestrias (`readMasteryJourneyFacts`)
  e `domain/gamification/levels.ts` ficavam para o FC2, que os apagou; a recusa de
  `sharedJourneyAnchor` ganhou a frase de hoje no FC2.

## A criança sem a Jornada (07/12/2026, trilhas por faixa, lote FK)

- **Maestrias saíram inteiras:** `mastery.routes.ts` (as 7 rotas, inclusive
  `POST /members/admin/studio/mastery-review-runtime`), `MasteryService`,
  `AuthorizeMasteryReviewRuntimeService`, `DrizzleMasteryRepository`, a porta e
  `ProfileScopedAccessService.kidsJourney()`. As tabelas `mastery_*` ficam como histórico (os envios
  pendentes ficam lá, sem fila nem prêmio). O leitor dos fatos (`mastery-journey-facts.ts`, com
  `MasteryOwner`) ficou para a projeção da admissão até o lote FC2, que o apagou. A qualificação
  do `/me` nativo (`native-own-gamification.repository.ts`, CTE `pedagogical`) continua lendo
  `mastery_submissions`/`mastery_awards`: é a classificação do histórico do sujeito (fato de outra
  conta recusa), não o posto.
- **Editores e publicação da Jornada Kids saíram:** `kids-journey.routes.ts`
  (`/members/admin/journey/kids*`), `kids-journey-staff-preview.routes.ts`,
  `KidsJourneyConfigurationService`, `createPreparation`/`listHistory` do repositório e a
  publicação pela equipe (`publishPrepared` só aceita a carga inicial, ator do sistema). Saiu
  `publishCreatorJourneyCurriculum` (a fonte única não recebe mais revisão) e o
  `syncAdultJourneyCurriculum` (só a conversão J5 o chama) **não captura mais** o que o adulto tinha:
  nada de produção grava em `adult_journey_grants` (`savePolicy`/`freezeGranted` seguem sem chamador
  de produção, só nos testes de banco). Saiu `scripts/seed-creator-journey.ts` (e o script do
  `package.json`, a linha do Dockerfile e a conferência do `qa/image-smoke.mjs`).
  ⚠️ (Saiu no lote FC2.) **Fica `scripts/bootstrap-kids-journey.ts`**: a onda de deploy (`scripts/ci/kids-journey-rollout.mjs`
  e `scripts/release/kids-journey-bootstrap.mjs`) roda `migrate`/`initialize`/`verify` por ele, e a
  admissão dos perfis e o `courseCurriculum` ainda exigem a política Kids publicada num banco novo.
- **O posto saiu das vistas (Kids e adulto):** `/gamification/me` e a inspeção do Admin sem `level`,
  `kidsJourney` e `kidsPreview`; perfil público sem `level`; avatares só `{ photoUrl, division }`
  (saiu o posto do adulto por `listQualifyingJourneySlotsForProfiles`); ranking, liga e lista do
  Admin sem `levelSlug`/`journeyUnavailable`; a visão geral do Admin traz `ageBand` (a faixa do
  retrato guardado, sem perguntar às fontes; adulto = Realizador) no lugar do `levelSlug`; o time do
  Pensa sem `level`/`kidsJourney`. Saíram `KidsJourneyProfilesService`, `kids-student-level.ts` e
  `get`/`getMany`/`getManyStates`/`staffPreview`/`masteryContext`/`publishedCurriculum` do
  `KidsJourneyQueryService` (sobra o `courseCurriculum`, lote FC). `domain/gamification/levels.ts`
  ficou até o lote FC2, que o apagou junto com os leitores antigos do ledger.
- **O registro do perfil continua conferido:** `KidsProfileRegistry` (`get-gamification.service.ts`)
  = a linha da admissão em `kids_journey_earned` (`readKidsRegistryOwners`, também dentro da
  transação do `/me` nativo). O `/me` Kids, a inspeção do Admin, o perfil público, o time do Pensa e
  o resumo dos pais seguem 503 `KIDS_JOURNEY_UNAVAILABLE` para o perfil não admitido (ou de outra
  conta); a prévia da equipe não depende mais da política publicada.
- `get-children-stats` sem `career` (posto e ferramentas pela Jornada); o e-mail dos pais perdeu a
  linha "publicar os projetos dos cursos concluídos".
- Testes: `tests/integration/kids-batch-consumers.test.ts`, `kids-journey-gamification.test.ts`,
  `tests/unit/kids-journey-query.test.ts`, `pensa-team-staff-preview.test.ts` e os de banco
  `kids-journey.repository.test.ts` (só carga inicial, admissão e marco), `journey-history-conversion`.

## As trilhas antigas saíram (07/12/2026, trilhas por faixa, lote FE)

- **Quem já começou** a trilha mora nas trilhas por faixa: `GET /members/admin/band-tracks/:id/stats`
  (`band-authoring.routes.ts`, a guarda das outras leituras da autoria: token interno + sessão
  própria da equipe; borda `members-band-band-track-stats`, `TEAM_ROLES`) → `BandTrackService.stats`
  → `DrizzleBandTrackRepository.startCounts` (o SQL de antes: abriu ou concluiu aula, por sujeito
  classificado em `learning_lesson_subjects`; fato sem classificação = recusa). Só os itens que são
  curso contam (atividade não entra). O piso de privacidade é do core
  (`bandTrackStartStats`/`BandTrackStartStatsSchema` em `@sistemazero/core/band-tracks`, piso 10,
  complemento pequeno também some, e o total some se algum curso some). Os números de cada curso
  NÃO saem na resposta (revisão do FE): curso A + curso B − total revelaria quem fez os dois.
- **Saíram:** `EditorialTrackService`, `editorial-track.repository.ts`, a porta, as rotas
  `/members/admin/editorial/tracks*`, `/members/admin/editorial/track-order` e a vitrine
  `GET /members/tracks` (e a borda delas), o `listPublishedTracksReadonly` do member-shell e os
  schemas das trilhas antigas em `core/src/editorial` (`editorialTrackAudience` virou
  `bandTrackCourseAudience` no core das trilhas por faixa).
- ⚠️ **A tabela `editorial_track_courses` fica** (expandir e contrair): ninguém lê nem escreve desde
  a cópia da 0293, mas o members antigo ainda a lê durante a troca do processo na promoção. Ela sai
  numa migration própria na promoção SEGUINTE à produção, com uma trava antes do DROP (abortar se
  houver linha antiga sem o item copiado). A prova da cópia (`tests/db/band-tracks.test.ts`, com
  `beforeTag: '0298_band_tracks'`) confere os itens copiados na mesma posição.
- Testes: `tests/unit/band-tracks.test.ts` (stats), `tests/unit/band-track-stats-route.test.ts`,
  `tests/db/band-tracks.test.ts` (cópia e `startCounts` no Postgres).

## O adulto sem a Jornada adulta (07/12/2026, trilhas por faixa, lote FA)

- **Ferramentas:** todo adulto é Realizador. `ToolAccessService.ofAdult(userId)` = a política do
  Realizador ∪ o que a Jornada adulta tinha dado à conta (`adult_journey_grants`, lido por
  `LearnerToolsRepository.adultGranted`, nunca retirado). Dentro de transação, a mesma regra em
  `learnerToolCapabilitiesOn` (adulto incluído; `beforeSql` rearma o orçamento antes de cada SQL).
  A reserva da ferramenta livre (`free-tool-access-facts.ts`) usa essa leitura; o campo segue
  `journeyAllowed` (chave da observação e do `blockedBy: 'journey'` do core).
- **Portão:** `RealizadorToolGate` (`AdultToolGate.assert(userId, capability, privileged)`, sobre o
  `ToolAccessService`; a equipe passa). As dependências chamam-se `adultTools`: rotas do members
  (`/ai-usage/me`), Pensa adulto, Studio AI e builder (`creator-tools/adult-creative-access.ts`),
  reserva de criação adulta e os marcos de remix e de dia de criação.
- **S2S do Hub:** `GET /members/internal/adult-creator-state` (`adult-creator-state.routes.ts`)
  devolve `capabilities` do `ToolAccessService` e `identity: { publicEnabled }` só: o Hub valida a
  identidade com objeto ESTRITO (o `displayName` de antes fazia o contrato falhar).
- **Vistas sem posto/etapa do adulto:** `/gamification/me` (adulto: `level: null`, sem `journey`; a
  faixa vem em `tools`), perfil público (sem `journey`, `level` só no Kids), ranking, liga e
  identidades públicas (sem `journey`), time do Pensa (adulto sem leitura da Jornada, `level` nulo).
  A leitura do `/me` nativo deixou de abrir transação de escrita para o adulto.
- **Saíram:** `GET /members/journey/adult`, `GET/PUT /members/admin/journey/adult` (e a borda), o
  seed automático no boot, `scripts/seed-adult-journey*.ts`, `adult-journey-production-seed.ts`, o
  `publish-adult` do `seed-creator-journey.ts` e os scripts do `package.json`.
- **Ficou na época (histórico; o FK e o FC2 tiraram o que segue):** `AdultJourneyService.masteryContext` (as
  Maestrias do adulto, saem no lote seguinte) e `courseCurriculum` (não decide acesso, mas o Família
  ainda lê o `curriculum` do curso adulto: a ordem do "próximo curso" no Início, `nextJourneyCourse`,
  e o aviso de publicar na comemoração da aula). O `DrizzleAdultJourneyRepository` (com
  `savePolicy`/`freezeGranted`/`insertPolicyIfAbsent`) e a captura saíram no lote FC2; sobra só
  `syncAdultJourneyCurriculum`, da conversão J5. O `levelSlug` do adulto nas listas (`GetAvatarsByProfilesService`,
  posto legado pelos cursos qualificados) continua.
- Testes: `tests/unit/adult-realizador-tools.test.ts`, `tests/integration/adult-realizador.test.ts`
  (substitui o `adult-journey.test.ts`) e o caso adulto de `tests/db/band-tools.test.ts` e de
  `tests/db/free-tool-access.test.ts`.

## XP e liga por faixa e a ficha da criança para a equipe (07/12/2026, trilhas por faixa, U4)

- **Rotas** (`admin-gamification-bands.routes.ts`, `requireAdmin` + token interno, só GET; borda em
  `gateway.config.ts`, `TEAM_ROLES`): `GET /members/admin/gamification/band-scoreboard?band=&period=month|week&limit(≤100)&offset`
  (`AdminBandScoreboardService`) e `GET /members/admin/learners/:profileId/scorecard`
  (`AdminLearnerScorecardService`).
- **Placar** (`DrizzleAdminBandScoreboardReader`): a MESMA régua do `listRanking` com `band` e
  `period` (perfil Kids de cliente, conta com acesso à vitrine, faixa do retrato, `shownInRanking`,
  `rank()` do XP do período entre quem aparece e ganhou XP), mais quem está fora, sem posição e com
  o motivo (`parent_controls.ranking = false` = a família; senão o padrão da faixa). A divisão é a
  da `league_membership` da semana corrente, só de quem aparece. Contagens: na faixa, no ranking,
  fora pela família, fora pelo padrão, na liga nesta semana e quantas divisões têm alguém da faixa
  (não existe "grupo de liga" no modelo: a coorte é semana + divisão + faixa). Na semana, a posição
  é a colocação na faixa pelo XP da semana (as crianças veem a semana pela liga, por divisão). Só
  entram crianças com `gamification_profiles` (quem nunca ganhou XP não aparece).
- **Ficha:** 404 sem o registro canônico vivo (`canonical_learner_profiles`). A faixa pelo
  `LearnerBandService` (1,5 s; faixa desconhecida por falha = `ranking.bandKnown: false`, sem
  afirmar o padrão nem a posição), XP total e do mês, moedas, sequência (`streakView`, a mesma do
  `/gamification/me`), a posição no ranking do mês na faixa (`listRanking`), a liga da semana SEM
  inscrever ninguém (a divisão guardada e a posição na coorte, `leaguePosition`, a régua do
  `GetLeagueService`), as trilhas pelo `forChild` (melhor esforço, 4 s, `unavailable`) e as
  conquistas (as das oficinas ao vivo só contam depois de ganhas, como no `/me`; as 6 mais recentes).
- Testes: `tests/unit/admin-gamification-bands.test.ts` e `tests/db/admin-band-scoreboard.test.ts`
  (as posições contra o `listRanking`; opt-in por `ACCESS_RIGHTS_TEST_DATABASE_URL`).

## Ranking do mês e liga por faixa (07/12/2026, trilhas por faixa, lote G1a, migration 0296)

- **Chave dos pais:** `parent_controls.ranking` aceita `null` = o padrão pela faixa da IDADE desde a
  0304 (`parentRankingShown` do core: desligado na Faísca e sem faixa conhecida, ligado nas outras). A
  0296 virou os `true` guardados em `null` (o "ligado" era o padrão de antes, não uma escolha); o
  `false` fica. O `shownInRanking` (SQL) lê a faixa da idade do retrato (`age_band`). A leitura e
  a gravação das chaves dos pais devolvem também `rankingDefault` (o padrão da faixa da criança).
- **Ranking:** o do aluno é o do MÊS (`m:YYYY-MM`, SP), somado no `xp_events` (índice
  `xp_events_audience_created_idx`), dentro da faixa de quem vê (`listRanking` com `period` e `band`;
  sem eles, o XP total de sempre: a lista do admin). O cursor (v3) guarda o mês e a faixa da primeira
  página; os cursores v2 deixam de valer.
- **Liga:** `league_membership.band` guarda a faixa de quando a pessoa entrou na liga da semana; a
  coorte é por faixa (a semana anterior fecha na faixa dela; nula nas semanas de antes das faixas).
- **Posições** (`getRanking`, `rankProfiles`: perfil público, "Meu perfil", área dos pais) são as do
  ranking do mês na faixa do perfil (`listRanking` com a linha dele). O perfil público esconde a
  posição de quem vê fora do ranking. A liga adulta não tem faixa (membership com `band` nula).
- **G1b:** `POST /members/internal/class-ranking` (só o consumidor `institutions`): o XP do mês dos
  alunos ativos de uma turma, só de quem pode aparecer (`ClassRankingService`). O `division` (a
  divisão da liga da semana) vai nos avatares, no ranking e na liga.
- A faixa de quem vê vem do `RankingBandReader` (o adulto é Realizador); faixa desconhecida por
  falha das fontes (sem retrato) vira 503 `OWN_GAMIFICATION_UNAVAILABLE`, nunca "desligado". ⚠️ Os testes em memória
  tratam o perfil sem faixa definida como Construtor (`gamification.learnerBands`).

## O Arquipélago sem a Jornada (07/12/2026, trilhas por faixa, lote T9)

- `ArquipelagoReadsService` não lê mais a Jornada: `jogador` devolve a posição máxima e todos os
  cursos-base (o jogo é só da equipe e vê tudo aberto) com os blocos reais; `curriculoDeBlocos` sai
  dos cursos gravados publicados, com `posto`/`papel` nulos e sem cursos-base (versão 1). A rota
  interna `GET /members/internal/arquipelago/jornada` (a conferência do mapa das ilhas) saiu, e as
  rotas do jogador e do currículo não respondem mais 424 `JORNADA_INDISPONIVEL`.

## As ferramentas por faixa no servidor (07/12/2026, trilhas por faixa, lote T8a, migration 0294)

- **Fonte única:** `ToolAccessService` (`application/creator-tools/`). As ferramentas de quem aprende =
  a política da faixa efetiva (`age_band_tool_policy`; sem linha, o padrão do core
  `AGE_BAND_DEFAULT_CAPABILITIES`) ∪ o que a criança já guardou (`learner_retained_capabilities`) ∪
  o que a Jornada antiga tinha dado, **congelado** na migration `0300_legacy_journey_tools`
  (`learner_legacy_journey_capabilities`; o `ai`/`pensa` dele passa pela faixa da idade, ver a
  seção da 0304). ⚠️ Nunca leia `kids_journey_earned.capabilities` como
  fonte de ferramenta: é histórico (desde o lote FC2 nenhum caminho o reprojeta; a admissão só grava
  o registro vazio) e liberaria Zappy e Pensa a uma criança da Faísca.
  Nada ganho é retirado: cada leitura do perfil guarda as ferramentas da faixa atual (insert com a
  cerca de exclusão e o `deleted_at` canônico, melhor esforço) **pela faixa da IDADE** (decisão de
  07/12/2026, proteção do menor; ver a seção da 0304): o que só a turma liberou vale enquanto a faixa
  da turma vale e não fica guardado. `forSession` e `ofProfileInBand` recebem a `LearnerBandReading`
  (`{ view, ageBand }`). Sem faixa (sem data de nascimento),
  vale a primeira faixa (Faísca). O adulto tem a política do Realizador; **a equipe tem todas as
  capacidades** (`ofStaff`, `capabilitiesOf({ kind: 'staff' })`), sem passar pela política editável.
  O `/gamification/me` lê a faixa uma vez e calcula as ferramentas dela (`forSession`). A regra pura é
  `learnerToolsView`/`bandTools` em `@sistemazero/core/creator-tools`.
- **Dentro de transação** (missões, `native-own-mission-facts.ts`): `learnerToolCapabilitiesOn` lê a
  faixa do retrato guardado (`learner_band_snapshots`), sem chamar Auth nem escolas.
- **Consumidores migrados:** `/gamification/me` (campo `tools`: faixa, capacidades e o que a próxima
  faixa soma), Estúdio livre (`free-studio-access.service.ts`; a equipe tem tudo), catálogo de
  missões (`mission-catalogue.ts` recebe as capacidades), conferência do Molda dos Cenários, Pensa
  (`pensa.routes.ts`: `tools` no lugar de `getGamification`) e o portão das ferramentas do adulto
  (`AdultJourneyService` recebe um `AdultToolGate`: a política do Realizador decide).
- **Admin:** `GET /members/admin/age-band-tools` e `PUT /members/admin/age-bands/:band/tools` (guarda
  editorial; no gateway em `band-authoring-routes.ts`).
- O time do Pensa (`pensa-team.repository.ts`) manda `tools` de cada participante (a própria
  pré-visualização da equipe: todas).
- Remoção: `learner_retained_capabilities` e `learner_legacy_journey_capabilities` entram na cobertura (`deleted`), no passo por perfil e na
  purga de dados.
- ⚠️ Teste de banco: no Bun 1.3.11, `expect(consulta).rejects` sobre o postgres-js trava até o
  tempo-limite; confira a recusa com `.then(() => null, (e) => e.message)` (`tests/db/band-tools.test.ts`).
- **T8b:** a vista `tools` traz `upcoming` (cada faixa à frente e o que ela soma) e `catalog`
  (`all` só para a equipe: a paleta inteira do Estúdio; nunca deduzida do papel no shell). O time do
  Pensa usa `ofStaff` na própria pré-visualização. `KidsJourneyQueryService.courseCurriculum` e
  `AdultJourneyService.courseCurriculum` (antes `courseState`) devolvem só o currículo e os marcos,
  sem travas; a conta do responsável no curso da criança segue recusada (403) pelo perfil não
  registrado. ⚠️ `get-children-stats.service.ts` ainda mostra as ferramentas do filho pela Jornada:
  sai com a área dos pais nova (U2).

## O fim da trava da Jornada no acesso (07/12/2026, trilhas por faixa, lote T7a)

- A posição na Jornada não trava mais nenhum curso: saíram o `CourseJourneyLockedError` (423
  `COURSE_CAREER_LOCKED`), o `journeyLockViews` (`application/journey-course-locking/`) e as
  conferências de trava em `check-access.service.ts` (Kids, adulto e Jornada compartilhada) e em
  `learner-legacy-recorded-access.service.ts`. O acesso segue a matrícula, a chave-mestra, a compra e
  a licença de sempre; o `courseState` ainda é lido para o currículo (`curriculum`) até o T8.
- **Revisão do T7a:** saíram também a trava no baú da unidade (`native-own-gamification.repository.ts`:
  o acesso ao curso já vem conferido) e na lista de quem recebe o comunicado do professor
  (`broadcast-eligibility.reader.ts`: com a cobertura da Jornada, é `eligible`). ⚠️ O `courseState`
  ainda calcula as travas e falha fechado sem política publicada; ele é usado hoje só para o
  `curriculum` e para recusar com 403 a conta do responsável no curso da criança: separar no T8.
- **T7b:** o marco do curso (`gamification.repository.ts`) não chama mais
  `beginLockedKidsJourneyMilestone`: o posto, as capacidades e os cursos da Jornada
  (`creator_journey_course_grants`) não mudam mais com o XP, e `xp_events.source_career_slot` deixa
  de ser gravado (o nível e o eixo continuam). A Jornada fica como histórico. ⚠️ As Maestrias
  (`mastery.repository.ts`) ainda reconciliam a Jornada: saem com as telas delas no U1. As rotas de
  admin da Jornada saem no U4; o posto no `/gamification/me` sai no T8.
- ⚠️ `careerLock` continua nas vistas (`CatalogCourseView`, `MyCourseView`, sempre `{ locked: false
  }`), OBSOLETO: as telas do Kids e do Família ainda o leem; elas param nos lotes U1/U2 e o campo sai
  no lote final. Os filtros por `careerLock` nas missões e na busca do Zappy saíram.

## As trilhas por faixa: modelo e autoria (07/12/2026, trilhas por faixa, lote T6a, migration 0293)

- **Modelo:** `editorial_tracks` ganhou `area_slug`, `age_band` (nula = livre, "para todas as
  idades"; CHECK: Realizador ⇔ público adulto), `next_track_id` (de onde saem os desafios desta
  faixa), `goals` e `status` (`draft`/`published`). Itens em `editorial_track_items` (curso OU
  atividade, posição, `challenge` = vale como desafio para a faixa anterior), por referência.
### Cursos por aplicativo e acervo de 2026

- Para definir o público de um rascunho, use o destino Kids, Família ou Escola. O vínculo com uma trilha organiza o conteúdo no aplicativo. A migração 0361 preserva a distribuição das publicações anteriores. A condição de conta adulta identifica a pessoa que estuda.
- Para exibir um curso, verifique a sessão e a distribuição. No catálogo de gestão o filtro é editorial. No estudo a autorização vem da conta ou do perfil validado. A abertura de um curso da Família resolve o endereço uma vez. A aula consulta o curso e a lição em paralelo.
- Para reconhecer um curso da antiga Jornada use `archivedCreatorJourney` em `domain/course/course.ts`. A marca de arquivo mais a situação arquivada retiram o item das trilhas, vitrines, retomada e favoritos. A regra de outros cursos arquivados depende de sua própria oferta.
- A única entrada para a edição anterior fica na linha do pagamento em **Família → Conta → Minhas compras**. `LearnerCoursesService.previousPurchases` lê as matrículas do próprio pagador e busca os títulos em lote. Um pagamento pode incluir vários títulos. A validade, a origem paga e a titularidade são conferidas por `activeCoursePurchase`. As chamadas ao curso e às aulas conferem o direito em cada leitura.
- A Família abre o curso do titular. O Kids recebe a escolha do perfil pela entrega de aparelho. A janela de navegação no `member-shell` vale até quatro horas, limitada pelo vencimento do acesso. A referência da compra serve para o trajeto, a permissão de estudo depende da matrícula e das regras do perfil. A expiração encerra a abertura e preserva histórico e certificados.

#### Histórico da transição

- **Migração 0293:** copia `editorial_track_courses` (a tabela antiga sai no lote final), põe as
  trilhas de adulto no Realizador (as do Kids ficam livres) e cria a trilha livre "Cursos da Jornada
  do Criador" nos dois públicos (área Criação de Jogos, em destaque, no topo) com os cursos
  `shared_journey` publicados na ordem da Jornada. Sem curso da Jornada publicado, nada é criado.
- **Autoria** (`BandTrackService`, rotas `GET/POST /members/admin/band-tracks`, `GET/PATCH
  /members/admin/band-tracks/:id`, guarda da Publicação, escrita só da administração): nasce em
  rascunho; publicar exige item; a trilha de faixa tem área em uso que cobre a faixa (a dos pais só
  nos adultos); o item existe, é gravado e cabe no app (Kids: curso Kids para a criança; adulto:
  adulto, para pais ou da Jornada compartilhada); na trilha das crianças com faixa, o item é da
  faixa (ou "todas as idades"); desafio só com faixa anterior; a trilha seguinte é da mesma área e
  da faixa seguinte, e quem aponta para uma trilha impede mudar a área ou a faixa dela (409).
  Área: estreitar ou arquivar também conta as trilhas (`tracksOutsideArea`).
- **A tela antiga** (`/members/admin/editorial/tracks`, `EditorialTrackService`) e a vitrine antiga
  saíram no lote FE (ver o topo); o que vem abaixo sobre elas é histórico.
- **Revisão do T6a:** o patch confere só o que mudou (arquivar, despublicar ou renomear sempre
  passa; trilha de adulto migrada sem área segue editável); a trilha seguinte não pode estar
  arquivada (rascunho pode: a leitura só usa as publicadas) e pode ser de outro público (o
  Visionário tira desafio do Realizador, filtrado pelo que a criança abre); atividade não entra em
  trilha de adulto; a atividade "no ar" usa a régua do catálogo (`ACTIVITY_REVISION_ACTIVE`: vigente,
  não retirada, variante de casa, biblioteca publicada); a marcação do curso recusa mudar a faixa
  (sem "todas as idades") se ele está numa trilha do Kids de outra faixa; mensagens próprias em
  `BAND_TRACK_MESSAGES`. Vitrine antiga: o adulto vê os cursos da Jornada compartilhada; as trilhas
  das faixas das crianças não aparecem nela; a tela antiga não lista rascunhos e não mexe em trilha
  da autoria por faixa. Limites conhecidos: a conferência da trilha seguinte roda fora da
  transação (a versão protege a própria trilha); posição repetida em criações simultâneas só empata
  a ordem; a trilha livre da Jornada passa de 80 itens se a Jornada tiver mais de 80 cursos (o
  patch sem itens segue valendo).
- **O que quem aprende vê** (T6b, `LearnerTracksService`, `GET /members/band-tracks` e
  `/members/band-tracks/:id`, qualquer conta ativa; a criança pela sessão do perfil): a faixa do
  `LearnerBandService` (adulto = Realizador) e a regra do core `learnerTrackSections`: oficiais (a
  faixa dela), livres, "para relembrar" (faixas anteriores) e a trilha desafio (só os itens marcados
  nas trilhas seguintes às oficiais). As faixas à frente nunca aparecem como trilha; sem faixa, só as
  livres. Só os itens que a pessoa abre (`DrizzleLearnerTrackReader`: curso no ar, gravado e do app,
  com a regra da Jornada única no adulto; atividade no ar só no Kids); trilha sem item visível some.
  "Para todas as idades" = cursos `all_ages` fora das livres. Concluído = o evento `course_complete`
  do curso (um curso, um progresso em todas as trilhas) ou a tentativa concluída da atividade.
- **Revisão do T6b/T6c:** quem lê é a sessão própria conferida pela autoridade
  (`ownPersonaActor` na rota recusa responsável, crachá e atendimento; `CurrentLearningActorAuthority`
  no serviço, como no `/gamification/me`; a faixa respeita a janela da sessão); o curso passa também
  pela regra de distribuição da sessão (`courseServesSession`: app, cópia da Jornada, destino
  Escola); o progresso é do público da pessoa (`xp_events.audience`: o perfil antigo pode ter o UUID
  da conta) e, no curso para pais (sem XP), é todas as aulas no ar concluídas; a trilha desafio só
  usa as seguintes da faixa seguinte, na ordem das oficiais; "todas as idades" não repete curso de
  trilha visível; a cobertura agrupa por etapa e componente (EI ≠ EF na Faísca). Limite conhecido:
  antes da conversão J7, quem concluiu a cópia `-adulto` vê o canônico como não concluído.
- **Cobertura da BNCC** (T6c, `GET /members/admin/band-coverage/:band`, equipe): cada habilidade dos
  anos de referência da faixa (`bnccSkillsForBand`) e cada competência socioemocional com os itens
  das trilhas PUBLICADAS da faixa que a trabalham (`bandCoverageView` do core). Curso: as do curso e
  as das aulas no ar; atividade: `curricularReferences` e `record.socioSkills` da revisão no ar.
- ⚠️ Drizzle: coluna dentro de `sql` no `select({...})` sai SEM o nome da tabela (numa subconsulta,
  casa com a coluna de dentro). Use junção com contagens agrupadas (`summaries`).
- Testes: `tests/unit/band-tracks.test.ts`, `tests/db/band-tracks.test.ts` (a 0293 sobre dados de
  antes, pela preparação `beforeTag` de `openAccessRightsDatabase`) e `core/src/band-tracks`.

## Faixas, áreas e marcações dos cursos (07/12/2026, trilhas por faixa, lote T5, migration 0292)

- **Tabelas** (`schema.ts`, junto de `courses`): `learning_areas` (slug permanente; área não se
  apaga, arquiva; FK `restrict` dos cursos; as padrão de `DEFAULT_LEARNING_AREAS` entram pela 0292,
  e um teste confere SQL × core), `age_band_settings` (só o que mudou; o resto vem de
  `AGE_BAND_DEFINITIONS`), `course_curriculum_refs` (só o código, texto do catálogo do core) e
  `course_socio_skills`. Em `courses`: `age_band` (nula = sem faixa: fora das trilhas das crianças),
  `all_ages`, `primary_area_slug` e `support_course_id` (`set null`). Sem dado de pessoa (só
  `updated_by` da equipe).
- **`BandAuthoringService`** (`application/band-authoring/`): forma pelo core
  (`@sistemazero/core/band-authoring`); aqui o que depende do banco: área em uso que cobre a faixa,
  curso de apoio de faixa ANTERIOR, curso para pais só no Realizador e na área dos pais (e a área dos
  pais só deles), guia da faixa que existe. Erros `BAND_AUTHORING_*` (400/404/409); a mensagem do zod
  nunca sai em inglês (só as regras próprias do core falam; as de forma viram "Confira o campo X").
- **Rotas** (`band-authoring.routes.ts`, guarda da Publicação: token interno configurado e sessão
  própria da equipe): `GET/PATCH /members/admin/age-bands[/:band]`, `POST/PATCH
  /members/admin/learning-areas[/:slug]`, `GET/PUT /members/admin/courses/:id/band-markings` e a
  leitura `GET /members/age-bands` (qualquer conta ativa, também a criança). Borda:
  `api-gateway/src/infrastructure/config/band-authoring-routes.ts`.
- **BNCC efetiva** do curso = a do curso todo + a das aulas que ainda não apareceram
  (`effectiveCourseBncc`); a posição da aula conta as aulas que o aluno vê (publicadas, fora do
  arquivo, em módulo fora do arquivo), na ordem módulo, aula, id.
- **Regras que valem depois** (revisão): área com cursos fora da nova cobertura não estreita nem
  arquiva (409 com a contagem); o curso não muda de faixa se quem o usa como apoio ficaria sem apoio
  de faixa anterior (409); o apoio é gravado, do mesmo app e para a criança; curso para pais não é
  "todas as idades"; a área arquivada que o curso já tinha continua (a equipe mexe no resto). Faixa:
  cada campo muda numa gravação só (`patchBandOverride`, upsert por campo), `null` volta ao padrão;
  faixa desconhecida na URL = 404. Curso ou área apagados entre a conferência e a gravação = 400.
- **Sincronização e clone:** as marcações NÃO viajam (`withoutDistribution` em `course-sync.ts`, como
  a origem e o destino): a área e o apoio podem nem existir no destino, e a cópia nasce sem faixa. O
  clone do admin também não copia. ⚠️ A prova `tests/db/course-audience-sync.test.ts` roda o migrador
  oficial numa transação só, que tropeça num enum antigo (55P04) num banco novo: prepare o banco com
  as migrations uma a uma (como `access-rights-database.ts`) antes de rodá-la.
- **Ainda não conferido:** a área da ficha da atividade (slug válido, mas não se existe ou cobre a
  faixa) fica para a autoria da atividade no admin (lote U4); os códigos da BNCC do curso não são
  conferidos contra a faixa (de propósito: um curso pode trabalhar habilidade de outro ano).
- **Atividade:** a ficha (`core/src/activity-library/record.ts`) ganhou `ageBand`, `learningArea`
  (slug) e `socioSkills`, opcionais (revisões antigas seguem válidas). Sem coluna à parte em
  `activities`: a faixa é lida da revisão vigente (imutável), sem cópia para manter em dia.
- Testes: `tests/unit/band-authoring.test.ts` e `tests/db/band-authoring.test.ts` (banco novo com
  as migrations reais, opt-in por `ACCESS_RIGHTS_TEST_DATABASE_URL`).

## A faixa efetiva de quem aprende (07/12/2026, trilhas por faixa, lote T4, migration 0291)

Frente em `docs/implantacao/trilhas-faixas/README.md`.
- **Fontes:** a faixa pela idade no Auth, S2S direto (`profile-age-bands-http.gateway.ts`,
  `AUTH_BASE_URL` + `AUTH_INTERNAL_TOKEN`, consumidor `members`), e a turma vigente e o piso no
  serviço das escolas, pela borda (`profile-class-bands-http.gateway.ts`, HMAC `members`). Lotes de
  até 100, um item por perfil na ordem pedida; qualquer dúvida = `null`. ⚠️ Sem a borda ou sem o
  Auth configurados, a fonte é INDISPONÍVEL (`UNAVAILABLE_CLASS_BAND_SOURCE`), nunca "sem escola":
  inventar que ninguém tem turma faria a faixa da escola sumir e voltar, descendo.
- **`LearnerBandService`** (`application/learner-band/`): adulto = Realizador sem consulta; criança =
  o retrato fresco (menos de 15 min, no mesmo dia) sem perguntar às fontes; senão
  `nextLearnerBandSnapshot` (regra pura em `domain/learner-band/`) gravado em
  `members.learner_band_snapshots`. ⚠️ Se QUALQUER fonte falha ou o prazo de quem chama acaba
  (`signal`), vale o retrato guardado (`stale: true`) e nada é gravado. Nada ali lança: banco fora
  ao ler = sem retrato; ao gravar = a faixa lida vale e o próximo pedido grava. Sem retrato, nenhuma
  faixa (só os itens livres).
- **Piso que nunca se perde:** `class_floor_band` = a última turma terminada que a ESCOLA informa;
  sem informação (a escola esquece a matrícula encerrada em 90 dias), o guardado. A turma que some do
  retrato sem a escola dizer que terminou (matrícula desfeita antes das aulas) não vira piso.
- **Gravação:** `updated_at` é o instante em que as fontes responderam; a leitura mais velha nunca
  desfaz a mais nova. O pedido cria o retrato (`insert ... where not exists` a cerca
  `learner_profile_erasure_fences` e o perfil canônico apagado); a varredura só atualiza o que existe
  (o retrato apagado com a criança não volta). A purga antiga da conta (`user-data-purge`) também
  apaga a tabela.
- **Faixa celebrada** (`celebrated_band`, para o presente de faixa nova do G2): no primeiro retrato
  vale a faixa de agora; o `save` só preenche quando está nula (`coalesce`), nunca troca.
- **`/gamification/me`** ganhou `ageBand: LearnerAgeBandView` (core `age-bands`: `band`, `source`,
  `classEndsOn`, `stale`), lido junto com o resto, com prazo = o que sobra da janela da sessão menos
  300 ms (AbortController + clearTimeout: `AbortSignal.timeout` pendura o `bun test`).
- **Varredura:** `learner-band.composition.ts`, lock de sessão `30792292938117763`, 1 min depois do
  boot e a cada `LEARNER_BAND_SWEEP_INTERVAL_MS` (30 min): relê (só atualização) até
  `LEARNER_BAND_SWEEP_LIMIT` (1000) retratos de antes de hoje (São Paulo) e cria os das crianças
  canônicas vivas que ainda não têm (a carga inicial, para o piso e o ranking valerem a quem não
  abriu o app).
- **Apagamento:** `learner_band_snapshots` é `deleted` em `learner-removal-coverage.ts`, com passo
  `byProfile` no par de remoção.
- Testes: `tests/unit/learner-band.test.ts`, `tests/unit/profile-band-gateways.test.ts` e
  `tests/db/learner-band-snapshots.test.ts` (banco novo com as migrations reais, opt-in por
  `ACCESS_RIGHTS_TEST_DATABASE_URL`).

## Apagar nos dois armazenamentos, em qualquer modo (virada, lote V2, 07/12/2026, migrations 0292 e 0293)

> Migrations: a gerada `0292_legacy_creation_erasure_intents` (a tabela da intenção, esquema em
> `creation-subject-erasure.schema.ts`) e a custom `0293_legacy_creation_erasure_guard` (a 0219 com
> um bloco e o gatilho por linha). Geradas em cima da 0291 do lote V1.

- **O problema.** Fora do `legacy`, o gatilho 0219 recusava qualquer DELETE V1 (PZ003). A purga da
  conta quebrava, e o apagamento de um sujeito deixava o V1 pendente.
- **A remoção adulta apaga as criações do adulto (política `members-adult-namespace-v6`, frente
  Família, 07/12/2026).** `adult-removal-peer.repository.ts` chama `eraseCanonicalSubjectCreationsOn`
  para o sujeito `adult_account` depois das conversas, nos dois armazenamentos e em qualquer modo da
  fonte, com o recibo e a retirada dos prefixos no R2 (`creation_subject_erasures`). A pendência da
  função (cópia de galeria sem pasta) desfaz a purga, e o Auth tenta de novo. As chaves das
  criações seguem no inventário retido (o contrato exige todas) e contam zero. O perfil de UUID
  igual é outro sujeito e fica. Antes (v5), as criações eram só contadas como retidas, e qualquer
  adulto que usou o Estúdio ou o Pinta caía em `review_required` (Reviews046, 003).
- **Recados com a fonte em `legacy` (política `members-adult-namespace-v7`, 08/12/2026).**
  `conversation-adult-erasure.repository.ts` lê o modo da fonte de recados sob a trava
  compartilhada.
  - **`legacy`:** os V1 ainda são a fonte viva. As conversas do próprio adulto (`teacher_threads`
    com `user_id` igual à conta e `audience='adult'`) saem direto, com mensagens e leituras em
    cascata; o gatilho da 0213 deixa o DELETE nesse modo. As de público Kids com o mesmo UUID podem
    ser do perfil-padrão legado da criança e ficam guardadas, contadas em
    `ambiguous_legacy_teacher_threads` (`ambiguous_preserved`, não trava). Nesse modo,
    `conversation_history_unqualified` fica em zero.
  - **`canonical`:** segue o caminho qualificado, com raiz e redação.
  - **`frozen` ou sem controle:** 503 `CONVERSATION_SOURCE_UNAVAILABLE`; o Auth tenta de novo.
  - **Intenção:** é gravada nos dois modos, porque o apagamento dos contatos antigos a confere.
  - **Por quê:** antes da v7, a staging (fonte em `legacy`) recusava toda remoção adulta com 503 e
    deixava a conta bloqueada.
- **A intenção.** Uma transação que apaga no V1 grava antes uma intenção com
  `transaction_id = pg_current_xact_id()::text`:
  - a purga da conta: uma linha em `legacy_creation_erasure_intents` (`scope = 'account_purge'`,
    a conta e os `user_ids` da purga), uma por operação. A segunda purga repete a operação e grava
    a transação nova (`recordLegacyCreationErasureIntent`);
  - o apagamento de UM sujeito (o par da exclusão da criança e a própria purga, um sujeito por
    vez): a linha de `creation_subject_erasures` da peça 1 já é a intenção. Nada repetido.
- **O gatilho por comando (0219).** Ganha um bloco: fora do `legacy`, o DELETE passa quando a
  transação tem uma intenção (`legacy_creation_erasure_open()`). A trava compartilhada e o FOR SHARE
  seguem iguais. INSERT, UPDATE, TRUNCATE e o DELETE sem intenção seguem com PZ003.
- **O gatilho por linha.** `legacy_creation_erasure_guard`, BEFORE DELETE nas seis tabelas V1. No
  `legacy` não faz nada. Fora dele, só aceita a linha coberta (`legacy_creation_erasure_covers`): o
  sujeito apagado nesta transação (público `kids` do perfil, `adult` da conta, a régua da 0290) ou
  a conta purgada (`account_id` da conta ou `user_id` entre os `user_ids`). Linha de outro dono:
  PZ003. O nome vem antes das cercas por linha na ordem alfabética, então a recusa do dono vem
  primeiro. Custo conhecido: ele relê a linha de controle com FOR SHARE a cada linha apagada,
  também em `legacy`.
- **As cercas não mudam.** As da 0290 (Estúdio selado, paleta e grafo do Pinta) já aceitam o DELETE
  com a cerca da conta (a purga grava antes) ou com `creation_subject_erasures` da transação. A da
  0291 não vale para DELETE.
- **O apagamento de um sujeito** (`eraseCanonicalSubjectCreationsOn`, política
  `members-creation-subject-erasure-v2`): apaga o V1 em qualquer modo. A pendência `legacy_rows`
  só existe nos recibos v1. A assinatura não mudou. Efeito no par da exclusão da criança: com a
  fonte pausada, ele não recebe mais pendência e termina (só a cópia de galeria sem pasta ainda
  devolve `LearnerRemovalCreationsPendingError`); o caso de `tests/db/learner-removal-creations.test.ts`
  mudou para isso.
- **A purga da conta** (`DrizzleUserDataPurgeRepository`, `eraseAccountCreationsOn` e
  `readLegacyCreationOwners` em `legacy-creation-erasure.ts`):
  - os donos: a conta, a lista do Auth e todo dono de linha V1 da conta (as seis tabelas e
    `gallery_copy_attempts`, por `account_id`), em minúsculas. Assim o perfil que o Auth não listou,
    cujas linhas V1 a purga apaga por `account_id`, também ganha o apagamento e a retirada das
    pastas;
  - travas: `members-account` da conta e dos pagadores do Pensa, a cerca da conta, todos os
    `learner-profile` e depois todos os `creation-quota`, em ordem (nunca o perfil depois da
    quota). Depois das travas, os donos são lidos de novo: um dono novo recomeça a transação;
  - grava a intenção, a cerca `learner_profile_erasure_fences` de cada id e apaga cada sujeito:
    cada perfil (só legado, criador nulo, inclusive o perfil-padrão com o id da conta) e o adulto.
    Cada sujeito ganha o recibo e a retirada dos prefixos V1 e canônicos (com o da aula, pela
    âncora). Isso apaga também os `creation_subject_bindings` da conta, inclusive em `legacy`;
  - os DELETEs V1 de sempre da purga (por `user_id` ou `account_id`) passam pela intenção;
  - `assertLegacyPurgeHasNoCanonicalLearners` continua, agora com todos os donos: perfil canônico
    sai pela exclusão da criança da Família;
  - `PurgeUserDataService` põe no job da conta as pastas canônicas
    (`accountCanonicalCreationPrefixes`) dos perfis listados e do adulto. As do perfil não listado
    e as da aula saem pela retirada de cada sujeito.
- **Conferência prévia da exclusão (lote V3b):** `GET /members/admin/users/:id/data/deletion-preflight`
  (`PreflightUserDataPurgeService`, `DrizzleUserDataPurgeRepository.preflightForUser`), numa
  transação só de leitura e sem trava. As mesmas recusas da purga, pelas mesmas funções:
  `assertLegacyPurgeHasNoCanonicalLearners` com `readLegacyPurgeOwnersOn` (409),
  `assertLegacyCreationErasureOwnerLimit` (o erro sem código, 500) e a fonte de recados fora do
  `legacy` (`assertLegacyConversationPurgeAllowed`, espelho do gatilho
  `guard_legacy_conversation_source`, 503; a paridade fica no teste de banco). O Admin chama depois
  da conferência do Auth (`deletion/eligibility`, com os perfis que o `prepare` capturaria) e antes
  de bloquear a conta. Detalhes: README da Escola, "Virada, lote V3b: exclusão sem trava".
- **Os crons de retirada** (Pinta causal e Estúdio selado: claim, complete e fail) param quietos
  fora do `legacy` (`withLegacyCreationRetirement`), como a compactação das lápides: `null` ou
  `false`, nada arrendado nem apagado. `DrizzleCreationCleanupRepository.claimDue` lê o modo antes,
  registra `creation_retirement.paused` uma vez por passada e segue para o apagamento dos sujeitos.
- **Riscos registrados.**
  - A intenção vale pela txid. Restaurar o banco em outro cluster pode repetir um número de
    transação antigo (o mesmo risco da peça 1 e das intenções das conversas).
  - Um perfil novo cuja primeira criação entra entre a segunda leitura dos donos e os DELETEs sai
    sem apagamento próprio; a segunda purga (20 minutos depois) lê os donos de novo. Mais de 64
    donos numa conta recusam a purga (o teto da intenção).
  - O aviso da pausa sai uma vez por passada do claim, então até 25 vezes por rodada do worker.
- **Testes:** `tests/unit/legacy-creation-erasure-guard.test.ts` (a 0293 é a 0219 mais um bloco, o
  gatilho por linha, a ordem dos nomes, a 0292 igual ao esquema),
  `tests/unit/legacy-creation-erasure.test.ts` (a ordem da purga, os prefixos do job, a retirada
  quieta) e, no banco real, `tests/db/legacy-creation-erasure.test.ts` (legacy; frozen e canonical
  para o apagamento de um sujeito e a purga, com o perfil não listado; outro dono, sem intenção,
  INSERT, UPDATE e TRUNCATE; as cercas; a remoção adulta igual nos três modos; os crons; o
  inventário dos gatilhos).

## Fonte das criações: os gravadores V1 obedecem o modo global (virada, lote V1, 06/12/2026, custom 0291)

A fonte global é a linha `creation_source_controls` (`legacy`, `frozen` ou `canonical`). O gatilho
0219 (`guard_legacy_creation_source`, por comando, nas seis tabelas V1) recusa qualquer escrita V1
fora do `legacy` com PZ003 (PZ004 sem a linha). O lote V1 não muda o gatilho; muda o que a recusa
vira e acrescenta a cerca do perfil removido.

- **Embrulho único** (`creation-source-control.ts`): `withLegacyCreationWrite(db, run)`, e
  `withLegacyCreationMutation(db, work)`, que abre a transação. `run` contém a transação inteira,
  então a tradução vem depois do rollback, sem causa nem SQL no erro:
  - PZ003 com o modo relido `canonical`: `CreationReopenRequiredError` (409
    `CREATION_REOPEN_REQUIRED`, o código que os clientes já conhecem);
  - PZ003 com `frozen` (ou a releitura falhando, ou a fonte já de volta ao `legacy`):
    `CreationSourceMigratingError` (503 `CREATION_SOURCE_MIGRATING`, `retry-after: 30`,
    `CREATION_SOURCE_RETRY_AFTER_SECONDS`);
  - PZ005 da 0291: `LearnerProfileRemovedError` (410 `LEARNER_PROFILE_REMOVED`);
  - PZ004 e 40001: `CreationHistoryUnavailableError`, como antes.
  A releitura é só a coluna `mode`, num comando curto fora da transação desfeita. O `onError`
  global aplica os `headers` que `buildErrorResponse` devolve.
- **Disjuntor do gateway:** o 503 da fonte pausada leva também `x-sz-planned-pause:
  creation-source` (`PLANNED_PAUSE_HEADER` em `@sistemazero/core/http`). Só esse 503 leva o
  marcador; o gateway não o conta como falha do upstream (disjuntor e saúde passiva) e não o
  repete na hora. Qualquer outro 503 do Members segue falha.
- **Quem passa por ele:** `CreationSqlStore` com o store V1 (`guarded`: o escopo legado e o rascunho
  da aula do adulto, `currentOwnedLessonCreationStore`), que cobre reservar, confirmar, lixeira,
  paleta, Estúdio selado, Molda e os rascunhos da aula; o Pinta causal legado (`withPintaSqlStore`);
  a cópia e a restauração do Pensa (`DrizzlePensaCheckpointsRepository.protect`; desde o lote V6b
  ela grava no canônico com a fonte em `canonical`, ver a seção do Pensa). Não gravam V1: as
  intenções numeradas e da aula (canônicas) e `gallery_copy_attempts` (registro dos dois caminhos,
  sem os gatilhos). A purga e os crons de retirada: ver o lote V2, acima. A remoção adulta não
  grava no V1.
  - ⚠️ **Dentro de `withPrivateLearningStorage`** (revisão do lote V1): esse embrulho troca todo erro
    que não seja de domínio por `LEARNING_STORAGE_UNAVAILABLE`, então `guarded` fica do lado de
    dentro dele (`inspectSubject`, `write`), nunca de fora. Antes, o rascunho da aula do adulto
    recebia 503 genérico na pausa e na virada. Gravador V1 novo atrás de um embrulho que esconde
    erros segue a mesma ordem.
  - **Leituras na pausa:** o gatilho 0219 vale por comando. A consulta `status` de uma unidade do
    Pinta legado (também usada pelo `settle` do cliente) roda `expirePintaUnits` (UPDATE) antes de
    responder, então recebe o 503 da pausa como uma escrita; o cliente trata como a pausa. As
    leituras de galeria, item e lista seguem.
- **Lápides:** `CompactCreationTombstonesService` devolve `{ compacted: 0 }` com a fonte pausada ou
  virada, em vez de falhar a cada passada do cron.
- **Bloqueio A (parte de agora):** `assertCanonicalCreationWrite` (`lesson-creation-sql-context.ts`)
  recusa o gravador canônico das ferramentas livres da família e do adulto só com a fonte em
  `frozen` (503 migrando). Em `legacy` e em `canonical` ele segue chamável: nada vivo o monta (o
  composition root só monta os stores legados; `createNativeFreeCreations` e
  `DrizzleLearningPintaCausalRepository` não são montados), e as provas dos gravadores preparados
  seguem verdes. Toma a trava compartilhada e lê a fonte com `FOR SHARE`, depois das travas de
  conta, perfil e quota.
  - **Pontos de entrada:** `CreationSqlStore.writeSubject` com o store canônico livre (NativeFree,
    `DrizzleCanonicalLearningCreationsRepository`, intenções numeradas, paleta e Estúdio selado
    canônicos) e o ramo canônico de `withPintaSqlStore` (`DrizzleLearningPintaCausalRepository`).
    A importação do histórico da V4 grava pelo próprio repositório e NÃO passa por aqui: a pausa
    não a bloqueia. O perfil institucional e os fluxos da aula seguem as regras deles.
  - **Feito no lote V5:** a recusa em `legacy` (409 `CREATION_REOPEN_REQUIRED`) e a leitura também
    recusam (ver a seção do lote V5, no topo). As provas rodam com a fonte em `canonical` pela
    fixture do banco descartável; a CHECK das operações e o leitor do registro V2 seguem com a V7.
- **Cerca do perfil removido (custom 0291):** `legacy_creation_profile_fence` (0285) ganha um bloco
  logo depois da conferência da tabela. INSERT ou UPDATE de linha V1 kids cujo dono tem
  `learner_profile_erasure_fences` ou `canonical_learner_profiles.deleted_at`
  (`learner_profile_creations_closed`) recusa com PZ005. O DELETE não passa por este gatilho. O
  UPDATE que só solta a linha passa (`legacy_creation_release_only`: `locked_at`, `attempts` e
  `not_before`; `pending_*` zerados; a unidade do Pinta para `expired` ou `aborted` com `intent` e
  `pages` nulos), para a retirada do Pinta e do Estúdio seguir com o perfil cercado. O resto da
  função é a 0285 byte a byte. Sem trava: os gravadores V1 rodam no isolamento padrão e seguram a
  trava `creation-quota` do dono, a mesma da cerca e do apagamento. As seis tabelas V1 já tinham os
  gatilhos 0219 e 0285; nenhum gatilho novo.
- **Testes:** `tests/unit/creation-source-writer-guards.test.ts`,
  `tests/unit/legacy-creation-profile-erasure-fence.test.ts`,
  `tests/integration/creation-source-migrating-routes.test.ts` e, no banco real,
  `tests/db/creation-source-writer-guards.test.ts` (legacy, frozen, canonical simulado, a cerca, a
  retirada do Pinta no perfil cercado e o apagamento do sujeito). O disjuntor:
  `packages/api-gateway/tests/unit/planned-pause-breaker.test.ts`.
- **Inventário antes do freeze (lote V0, 07/12/2026):**
  `CRIACOES_CORTE_DATABASE_URL=... bun scripts/criacoes-corte.ts inventory [--json f] [--lista f]`.
  Só lê, numa transação `READ ONLY` em REPEATABLE READ (`readCreationCutInventory`,
  `creation-cut-inventory.ts`; forma em `domain/creations/creation-cut-inventory.ts`). Conta a
  fonte e os cortes, o V1 por tabela e público, os sujeitos V1 por classe, o canônico por classe,
  os livros do histórico e do corte, e os bloqueios. A tela só recebe contagens; a lista por sujeito
  vai para arquivo novo. A condição "sem âncora com histórico" é a de
  `hasUnanchoredSubjectHistoryOn` por linha (`unanchoredSubjectHistoryByRowSql`): tabela nova numa
  das duas entra na outra (o teste de unidade compara). Detalhes:
  `docs/implantacao/escola/README.md`, "Virada, lote V0: inventário".
- **Ancoragem dos sujeitos (lote V3, 07/12/2026):** `criacoes-corte.ts qualify --previa` e
  `--aplicar` (`CreationSubjectAnchoringService`, seleção em `creation-subject-anchoring.ts`).
  Pela revisão da Jornada, uma transação por sujeito: âncora, recibo e origem `historical_review` de
  `creations` e de cada domínio da Jornada sem origem. ⚠️ Revisar só `creations` quebrava a
  gamificação e a persona vivas: o qualify exige a origem de cada domínio lido quando há QUALQUER
  recibo (a regra fica). Opções novas da aplicação (`JourneyReviewApplyOptions`): `lock_if_present`
  (nunca cria `canonical_learner_profiles`, que faria a purga legada recusar a família),
  `lockTimeoutMs` (desde o começo da transação, também nas contas, com prazo no LOCK TABLE e o
  impasse como ocupado), `labelInventoryFailures` (o limite de 10 mil linhas e a corrupção viram
  erros de domínio distintos), `beforeTableLock` (a regra do modo sob a trava da fonte) e
  `onTablesLocked`. A
  captura de vários sujeitos é `JourneyHistoryReviewContext.captureFromChunk` (uma inspeção, um
  ciclo de vida por sujeito, a política opt-in dos arquivados). Detalhes e limites:
  `docs/implantacao/escola/README.md`, "Virada, lote V3: ancoragem qualificada dos sujeitos".

## Apagar as criações de um sujeito (virada, peça 1, 06/12/2026, migrations 0289 e 0290)

> Migrations geradas em cima da 0288 da Família: `0289_creation_subject_erasures` (gerada pelo
> drizzle-kit: `creation_subject_erasures` e `learner_profile_erasure_fences`, esquema em
> `creation-subject-erasure.schema.ts`) e `0290_creation_subject_erasure_fences` (custom: o
> auxiliar `creation_subject_erasure_open` e as cinco cercas reescritas).

- **Função:** `eraseCanonicalSubjectCreationsOn(tx, subject, beforeSql, { now?, accountIds? })`, em
  `infrastructure/persistence/drizzle/creation-subject-erasure.ts` (ao lado do `user-data-purge`).
  Roda DENTRO da transação de quem chama: o par da exclusão da criança chama na mesma transação,
  depois de gravar a cerca do perfil.
  - `subject`: `{ kind: 'learner_profile', profileId, creatorAccountSnapshotId }` ou
    `{ kind: 'adult_account', accountId }`. `accountIds`: contas que quem chama conhece (quem
    pediu); um perfil com um desses UUIDs estreita a varredura.
  - **Exige a cerca antes de gravar** (`CREATION_SUBJECT_ERASURE_CONFLICT`, 409, nada muda):
    - perfil com linha canônica: `deleted_at` e o mesmo criador da linha (e da âncora, se houver);
    - perfil SEM linha canônica (só legado; a 0273 não aceita a linha sem criador nem a origem da
      escola, e escrever quem pediu como criador inventaria um fato): a cerca
      `learner_profile_erasure_fences (profile_id uuid PK, operation_id uuid, fenced_at timestamptz)`,
      que o par da Família grava na mesma transação, sob `learner-profile` → `creation-quota`, antes
      de chamar, e `creatorAccountSnapshotId: null`. Uma âncora com criador (fato revisado) só dá a
      geração dos endereços da aula. Sem linha canônica e sem a cerca: recusa;
    - adulto: `isAdultNamespaceClosed` (cerca da conta, recibo da remoção adulta ou a operação
      privada `adult_removal`), a mesma leitura dos escritores.
  - Travas: `members-account:<criador>` (só com criador) → `learner-profile:<id>` →
    `creation-quota:<id>` (`lockCanonicalSubject`, que agora aceita o sujeito mínimo), depois a fonte
    das criações em modo compartilhado (a mesma leitura do gatilho 0219). Só SQL; nada de R2 nem RPC.
    `beforeSql` roda antes de cada comando.
  - `readLearnerCreationFence` (`creation-subject-fence.ts`) lê a linha canônica e a cerca do perfil
    sem linha canônica numa consulta só.
- **Apaga, nos dois armazenamentos:** `learning_creations`/`creations`,
  `creation_subject_bindings`, os dois `creation_inventory_floors`, `studio_sealed_*` e
  `learning_studio_sealed_*`, `pinta_causal_*` e `learning_pinta_causal_*`,
  `learning_molda_objects`, `numbered_creation_intents`, `lesson_creation_intents`,
  `learning_lesson_creation_objects`, `gallery_copy_attempts` e `studio_builder_jobs`.
  - O V1 é o público da linha: `kids` para o perfil, `adult` para a conta.
  - **Fica:** `creation_subject_generations`, `subject_domain_origins`, `creation_profile_origins`,
    `creation_source_cut_items`, o Pensa (a Família cuida) e as cercas curtas do construtor
    (`studio_builder_project_deletions`, `adult_studio_builder_project_deletions`): elas impedem um
    pedido em voo de ressuscitar os trabalhos de um projeto removido e vencem pelo `purgeExpired`.
    O recibo conta essas cercas em `kept`.
- **Construtor do Estúdio:** o `create` de `DrizzleStudioBuilderRepository.execute` chama
  `assertCreationSubjectOpen` (`creation-subject-fence.ts`) depois de `lockStudioAiAccount`: o perfil
  toma `learner-profile:<id>` (mesma ordem do apagamento) e recusa com a linha canônica cercada ou
  com `learner_profile_erasure_fences`; o adulto recusa com o namespace encerrado. Assim nenhum
  trabalho novo do construtor nasce depois do apagamento.
- **Fonte das criações:** o V1 e o canônico saem em qualquer modo (lote V2). Em `frozen`/`canonical`,
  a linha de `creation_subject_erasures` desta transação é a intenção que o gatilho 0219 e o
  gatilho por linha aceitam (ver o lote V2, acima). A pendência `legacy_rows` só existe nos recibos
  v1, de antes do lote V2.
  - Repetir é limpo em qualquer modo: a mesma linha e a mesma lista (mesma versão), zero linhas.
- **Registro e autorização:** `creation_subject_erasures` (0289), uma linha por sujeito, gravada
  ANTES dos DELETEs com `transaction_id = pg_current_xact_id()::text`. A 0290 (custom) reescreve as
  cinco cercas (`studio_sealed_head_fence`, `pinta_palette_generation_fence`,
  `studio_sealed_creation_fence`, `pinta_palette_write_fence`, `pinta_graph_individual_write`) com
  um bloco a mais: aceitam o DELETE de uma linha desse sujeito quando
  `members.creation_subject_erasure_open(tipo, id)` acha a linha da MESMA transação. O resto é a
  0220 byte a byte (`tests/unit/creation-subject-erasure-fences.test.ts` confere).
  - O CHECK dos prefixos troca o id do sujeito por `@` no texto do jsonb e exige uma das formas de
    `CREATION_SUBJECT_ERASURE_PREFIX_SHAPES`. O código usa a mesma régua antes de gravar.
- **Repetir:** reaproveita a linha e grava a transação nova; na segunda vez, zero linhas apagadas.
  A lista é a união com a guardada (`mergeCreationSubjectErasurePrefixes`).
  - **Estreitar é para sempre:** se esta chamada ou uma anterior viu o UUID de uma conta, a pasta
    inteira `creations/<id>/` sai da lista guardada (e do recibo) e entram as pastas das ferramentas
    Kids.
  - Lista mudou: `revision` sobe, a retirada reabre e é reagendada. Lista igual: a versão e a
    retirada ficam como estavam (o sujeito está cercado desde o primeiro apagamento).
- **Prefixos agendados (R2 UGC, depois de 20 minutos):** `creations/<perfil>/` inteiro (ou
  `creations/adult/<conta>/`), `subject-creations/v1/<tipo>/creations/[adult/]<id>/` e, com âncora,
  `subject-lesson-creations/v1/<tipo>/<geração>/creations/[adult/]<id>/`. Derivados das funções de
  chave (`creationStorageKey`, `canonicalCreationObjectKey`, `canonicalLessonCreationObjectKey`).
  - ⚠️ **Perfil-padrão legado com o UUID de uma conta:** `creations/<id>/` também guarda as cópias de
    galeria, o Pensa e a voz do adulto. Aí só saem as pastas das ferramentas Kids
    (`creations/<id>/<ferramenta>/`) e as cópias exatas de `gallery_copy_attempts` da criança
    (`legacySweep: 'kids_tools_only'`). A cópia sem pasta derivável fica, com `pending`
    `gallery_copy_unresolved`. O adulto também agenda as cópias exatas dele (ficam fora de
    `creations/adult/`).
  - Em `frozen`, os prefixos V1 também são agendados, e as linhas V1 saem junto (lote V2).
- **Retirada:** `DrizzleCreationSubjectErasureQueue` atende o escopo `subject-erasure` da fila de
  limpeza (`CREATION_CLEANUP_SCOPES`), depois de todas as filas antigas no `claimDue`. O job vai sem
  conta e sem perfis; o worker do member-shell confere os prefixos, apaga e confirma, sem finalizar.
  - **Versão da lista (`revision`):** o claim manda a versão no job; o worker devolve no corpo do
    complete e do fail (`CreationCleanupCompleteBody`, `CreationCleanupFailureBody`). O complete só
    fecha com `id`, a mesma versão e `completed_at` nulo. Um novo claim depois do prazo do
    arrendamento NÃO muda a versão: o primeiro trabalhador ainda fecha a mesma lista (apagar é
    idempotente) e o ack seguinte volta `{ completed: false }`, que o worker trata como nada a
    fazer. Uma repetição com outra lista sobe a versão: o ack velho muda zero linhas.
  - Sem versão, essa fila nunca confirma. O fail sem versão (job malformado) ainda chega à linha
    pelo id, no fim da corrente das filas: solta o arrendamento e grava o erro.
- **Limites registrados (06/12):**
  - Resolvido no lote V2: em `frozen`, as linhas V1 também saem. A importação da virada ainda tem
    de pular o sujeito cercado (`canonical_learner_profiles.deleted_at` ou
    `creation_subject_erasures`).
  - No perfil com o UUID da conta, o Pensa e a voz da criança em `creations/<id>/` e as cópias de
    galeria anteriores a `gallery_copy_attempts` não são varridos. Se o estreitamento só aparece numa
    repetição, as cópias das tentativas já apagadas na primeira vez também ficam.
  - A sonda do UUID igual é conservadora: qualquer sinal de conta com esse UUID estreita a varredura.
  - Os gravadores V1 de um perfil passaram a ler as cercas do perfil no lote V1: o gatilho da 0285
    ganhou o bloco da custom 0291 (ver "Fonte das criações: os gravadores V1 obedecem o modo
    global", acima).
- **Recibo** (`CreationSubjectErasureReceipt`, também guardado na linha): `policy`
  (`members-creation-subject-erasure-v2` desde o lote V2; v1 antes), `erasureId`, `subject`, `sourceMode`, `deleted` por
  tabela, `kept`, `scheduled` (`prefixes`, `legacySweep`, `notBefore`, `revision`), `pending` e
  `erasedAt`.
- **Testes:** `tests/unit/creation-subject-erasure.test.ts` (prefixos, cercas, ordem dos comandos,
  versão da fila e a cerca do construtor, num banco de mentira) e
  `tests/unit/creation-subject-erasure-fences.test.ts`. No banco real (opt-in
  `ACCESS_RIGHTS_TEST_DATABASE_URL`, todas as migrations): `tests/db/creation-subject-erasure.test.ts`
  (perfil com o UUID da conta, adulto e irmão; recusas sem cerca; perfil só legado com a cerca nova;
  construtor recusando; fonte pausada e repetição; fila com a versão da lista).

## Formação da turma vendida com mínimo (07/12/2026, técnica 08, seção 11)

- **Regra (Core `live/workshop-formation.ts`):** a venda da turma ganha `minimumPaidSeats` (1 a 40,
  opcional; o Admin preenche em "Venda às famílias"). Com ele, a turma nasce `forming` e o prazo
  de decisão é 72 horas antes do primeiro encontro. Pagas = crianças diferentes com a vaga
  comprada e confirmada; reservas, convidadas da turma exclusiva, vagas da equipe e outras turmas
  não contam. A turma exclusiva paga confirma sem mínimo. Sem mínimo, nada muda (confirmada).
- **Onde (`LiveService`):** `cohort.formation` no documento da turma. `reconcileFormations` roda
  no `reconcileDeadlines`, junto da varredura das reservas (uma vez por minuto): confirma ao juntar
  o mínimo; no prazo sem ele, cancela, libera as reservas `held`, solta o grupo `held` e cancela
  os encontros `scheduled`. As vagas pagas ficam `active`, com a turma `canceled`.
  `holdSeat`/`holdGroup` recusam turma cancelada e turma formando depois do prazo; a vitrine
  (`cohortOffer`) some com elas e leva `formation` (estado, mínimo, prazo, pagas).
- **Correções da revisão (07/12/2026):**
  - a decisão espera 10 minutos depois do prazo (`LIVE_FORMATION_SETTLE_MS`), e a reserva da turma
    formando vence no prazo (`formationCappedExpiry`): nenhum pagamento fica pendurado;
  - pagamento que chega com a turma cancelada vira `review`, nunca vaga (`confirmPurchasedSeat` e
    `confirmGroupBooking`; a reentrega de uma já confirmada segue igual);
  - o mínimo só muda antes de qualquer venda ou reserva vigente, antes do prazo e sem formação
    decidida (`assertFormationMinimumChangeable`); a turma cancelada nunca volta à venda, mesmo sem
    o mínimo;
  - uma turma com erro não segura as outras na decisão, e a varredura das reservas e a decisão rodam
    independentes;
  - a reserva só leva o mínimo ao texto do ingresso com a turma formando.
- **Devolução:** `canceledPurchases()` (`POST /members/internal/commerce/workshop-cancellations`,
  só o funil) lista as compras pagas das turmas canceladas nos últimos 60 dias (vagas e a turma
  exclusiva paga); o funil devolve (`workshop-cancellation.ts`). Repositório:
  `cohortsForming()` e `cohortsCanceledSince()`.
- **Texto do ingresso:** a reserva (`holdView`) leva `formation` (mínimo e prazo), e o funil põe no
  texto a frase `liveFormationTermsSentence` (versão `oficina-ingresso-2026-12-v2`).
- **Família:** a vaga paga mostra se a turma ainda está formando ou foi cancelada
  (`liveFormationNotice` do Core, no catálogo dos pais do member-shell).
- **Admin:** o editor da turma mostra o estado da formação (`formationStatusText`, em
  `oficinas/sale-fields.tsx`).
- **Fora:** a transferência para outra turma, só com escolha expressa, fica com a equipe.
- **Testes:** Core `tests/live-workshop-formation.test.ts`; members
  `tests/unit/live-workshop-formation.test.ts`, a vitrine em `tests/unit/live-cohort-offers.test.ts`
  e a busca no Postgres em `tests/db/live-seat-hold.test.ts`.

## Gravação das turmas online da escola (06/12/2026, oficinas da escola E-8)

- **Decisão dela:** quem autoriza é a FAMÍLIA, criança por criança.
- **Pedido:** a escola pede na agenda (`recordingRetentionDays`, de 1 a 90 dias, só no online). O
  comando `materializeSchoolWorkshop` leva `recordingPolicy` (`cohort_replay`).
- **Na turma:** ela nasce com a política. A agenda nova (reagendar, ligar ou desligar) troca a
  política. Política nova pede autorização nova: a autorização guarda a política lida.
- **Autorização:** a família autoriza pelo `decideRecordingConsent` de sempre, sobre a vaga da
  escola (`accountId` = escola). A autoridade é a guarda do perfil (`authority.profile`), nunca a
  conta da vaga.
  - O cartão `LiveRecordingConsents` do Família já mostra as vagas da escola.
  - Sem a autorização de TODAS, a turma não grava (`recordingGate`).
- **Revisão da gravação:** fica com a delegação `review_recording` (E-6).

## A turma da oficina da escola no live (06/12/2026, oficinas da escola E-5)

`LiveService.materializeSchoolWorkshop` / `cancelSchoolWorkshop` (rotas
`POST /members/internal/school-workshops/materialize|cancel`, só o consumidor `institutions`,
`school-workshops.routes.ts`). A agenda da escola vira UMA turma com `owner.kind = 'institution'`
(Core `live/school-workshop.ts`), id derivado da escola e da primeira agenda da cadeia
(`domain/live/school-workshop-cohort-id.ts`, sha256 → uuid v8): repetir devolve a mesma turma;
versão maior da agenda refaz as datas, quem conduz e os alunos da MESMA turma, antes do primeiro
encontro (os ids dos encontros e o plano fixado ficam; as concessões acompanham as datas); versão
menor é recusada. Recusa (sempre 200 `refused`, sem dizer qual evento): quem conduz ocupado num
encontro que cruza o horário em outra turma em rascunho ou aberta de QUALQUER dono
(`LiveRepository.teacherBusy`), curso fora do ar, aulas fora da ordem publicada. Quem conduz entra em
`teacherIds` com `educatorScopes` (rótulo, ações, vigência até o fim do acesso do último encontro).
Os alunos: só quem tem a vaga da escola agora (`schoolSeats.seatInstitutions`, o
`schoolAccessRepository`) vira vaga `source: 'institution'` com `accountId` = a escola; quem não tem
volta em `excluded`. Formatos: presencial e sala de aula online até 40, grupo guiado online até 8
(`LIVE_SCHOOL_WORKSHOP_CAPACITY`). Sem migration (documento da turma).

**E-6, a condução (06/12/2026):**
- *Quem conduz pelo app Escola:* `resolveLiveActor` leva `schoolStaffInstitutionIds` só da sessão
  do app Escola da conta adulta com vínculo de equipe (sem suporte nem Kids). Nas rotas da sala
  (`/members/live/sessions/:id[...]`), `qualifySchoolEducator` faz dela educadora SÓ na turma da
  escola do vínculo, com o escopo vigente e a delegação de agora confirmada pelo serviço das escolas
  (`schoolAuthority`, `POST /institutions/internal/school-workshops/authority`, guardada 5 s;
  indisponível = não). Conduzir pede `conduct`; entrar, acompanhar, pedir e conversar, `conduct` ou
  `assist`; a gravação, `review_recording`. A leitura vem antes de qualquer trava.
- *A vaga da escola na sala:* `contextFor` casa a vaga `institution` pelo perfil autenticado (o
  crachá não tem conta; a conta da vaga é a escola).
- *Sala de aula online (`classroom`):* câmera dos alunos trancada na entrada e `unlock-camera`
  recusado; `speaking-mode: open` recusado; `grant-turn` tira a vez de quem falava e dá
  `turnUntil` (`LIVE_CLASSROOM_TURN_MS`, 2 min). A vez vencida não publica áudio
  (`liveTurnActive` em `toMediaAccess`) e sai no próximo heartbeat da professora, com
  `onPermissionsChanged` (a revogação no SFU).
**E-7, projetos e ajuda pelo contexto (06/12/2026):**
- *O projeto é da escola e da turma:* `liveProjectKey(curso, bloco, turma)` prefixa
  `school:<escola>:cohort:<turma>:` na turma com dono `institution`. A mesma criança no mesmo curso
  tem projetos separados em casa, na oficina oficial e em cada escola; as turmas oficiais seguem com
  a chave de antes (nada migra).
- *A ajuda da educadora do app Escola:* `POST /members/live/school/workspaces/:id/{assistance,
  cancel-assistance,attach,cursor,return}?sessionId=` (passam pelo curinga `/members/live/*` da
  borda), com `qualifySchoolEducator(['assist'])` a cada pedido; sem a delegação ou sem o encontro,
  nada chega ao serviço. O serviço do workspace segue o mesmo (escopo `assist` da turma). A ajuda que
  a criança pede vai a quem está na turma (`teacherIds`), como nas oficinas oficiais.
- *O "Preciso de ajuda" da criança na turma da escola* (10/12/2026): a origem
  `workshop_occurrence` vale para a turma com dono `institution` como para a oficial
  (`workshopHelpOrigin`: vaga ativa e acesso do encontro; o educador é quem conduz). A conversa é
  do perfil: o responsável a lê nos Recados do Família ("Escola").
- *A conversa é DA ESCOLA (F2 da P1-14, 10/12/2026, decisão da dona: só a escola atende):*
  `workshopHelpOrigin` devolve `institutionId` (o dono da turma; nulo na oficina oficial) e o
  pedido sai com o mediador `institution` (escola + educadora conferida). A regra do Core dá dono
  `institution`, `assigned`, `origin_owner`, responsável = a educadora. `isDeliverableRoute`
  (`support-route.ts`) entrega a escola SÓ nesse caso (com a educadora); a fila de coordenação da
  escola (ajuda geral com principal) segue guardada com a família, porque não tem leitor. O
  gravador (`help-conversation-writer.ts`) aceita a escola só em `workshop_occurrence`.
  - A equipe do Sistema Zero não vê: a Caixa da equipe (`system-team-conversation-inbox.reader`),
    a abertura pelo id (`system-team-conversation-target.reader`) e o "marcar como lida"
    (`system-team-conversation-read.repository`) recusam a conversa com rota de dono
    `institution` (`school-owned-help-conversation.ts`); o "aguardando a equipe" do resumo da fila
    já contava só dono `platform`. Casos protegidos vão pelos canais formais (Helpdesk) e nunca
    viram rota de escola.
  - As conversas da escola gravadas antes da F2 ficam com dono `platform` (histórico, nada migra):
    a Caixa da equipe continua vendo essas; a educadora também (a lista é pela turma).
  - Prova: "F2 da P1-14" em `tests/db/support-routing.test.ts` e `tests/unit/support-route.test.ts`.
- *A educadora da escola recebe e responde* (`SchoolWorkshopHelpService`,
  `school-workshop-help.routes.ts`, `GET /members/school/workshop-help[/:id]`,
  `POST …/:id/reply|read`, só a sessão do app Escola com vínculo de equipe, pelo `resolveLiveActor`):
  - quem vê: `LiveService.schoolHelpCohorts`/`schoolHelpCohortOf`, a mesma régua da sala (turma
    da escola do vínculo, fora do rascunho, escopo `conduct` ou `assist` vigente e a delegação de
    agora no serviço das escolas, guardada 5 s); só as conversas das crianças daquela turma, e só
    as de origem `workshop_occurrence` (`DrizzleSchoolWorkshopHelpConversations`, que busca as
    turmas por `schoolCohortsTaughtBy`);
  - a resposta é a gravação da equipe (`appendStaffConversationMessage`, autor `teacher` com o id
    da educadora; repetir o mesmo id não duplica) sob as travas de sempre (contas, perfil, cota, a
    linha canônica e a fonte das conversas); o perfil criado pela escola entra com a origem dele
    (a impressão da conversa tem de bater). A leitura fica em `learning_conversation_staff_reads`.
  - provas: o caso E-7 de `tests/unit/live-school-workshop.test.ts` e o da oficina em
    `tests/db/support-routing.test.ts` (lista, leitura, resposta repetida, conversa que não é de
    oficina).
- O tablet (crachá) não tem o botão: a sala do Kids só liga o "Preciso de ajuda" na sessão de
  estudo (`kids.kind === 'student'`); no encontro presencial a educadora está na sala.

**E-10, a carga de 40 (06/12/2026):** `tests/unit/live-school-classroom-load.test.ts` prova no serviço
a sala de aula online com 40 alunos: entram juntos, a professora vê os 40, cada aluno só a si, a
primeira rodada de batimentos grava a ocorrência 40 vezes e as seguintes só a presença (nenhuma
releitura da turma). ⚠️ Não é a medição de 40 conexões reais (rede da escola, SFU, aparelhos,
salvamentos simultâneos no workspace): essa fica para a homologação, com tablet físico e sala real.

Testes:
`tests/unit/live-school-workshop.test.ts`, `tests/integration/school-workshops-routes.test.ts` e o
caso E-5 de `tests/db/live-seat-hold.test.ts`.

## O trabalho da escola do perfil provisório (06/12/2026, revisão final da Escola)

`POST /members/internal/kids-journey/school-provisional-work` (`kids-profile-admission.routes.ts`, a
credencial da admissão do Auth, sem contexto humano; contrato `SchoolProvisionalWorkRequestSchema`
no core) responde se o perfil provisório já tem trabalho da escola
(`DrizzleSchoolProvisionalWorkReader`): o registro canônico do perfil (a admissão do crachá vem antes
de toda escrita canônica, e o mural exige o objeto canônico da aula) ou a tentativa da Biblioteca
Escolar (`institution_assignment`). O Auth recusa ligar o perfil da família quando há trabalho. ⚠️
Escrita nova do crachá fora da admissão precisa entrar nesse leitor. Provas:
`tests/unit/kids-profile-admission.test.ts` e `tests/db/school-provisional-work.test.ts`.

## O aceite conjunto da Escola (06/12/2026, lote C5)

`tests/db/school-acceptance.test.ts` (`ACCESS_RIGHTS_TEST_DATABASE_URL`, banco novo) encadeia num
banco só, com os MESMOS ids, as composições de produção do aluno da escola: a vaga real do E6
(`SchoolAccessService` + `SchoolSeatAccess`), o rascunho do tablet (C1), o player do crachá (C2),
o Python (C2b), a admissão do resgate (C3), os rascunhos em casa (C3b) e a fonte do mural (C4). O
Auth (a fonte do crachá por sessão e a sessão do perfil em casa) é dublê rotulado; os bytes são do
BFF. ⚠️ Na aula sem estrutura (layout legado) o quiz é a parte seguinte à do Estúdio: responder
antes da entrega dá `SECTION_LOCKED`. ⚠️ Duas reservas na mesma base: uma vence, a outra recebe o
conflito, e a revisão confirmada pode pular um número (a reserva abandonada gasta o dela). Detalhes:
`docs/implantacao/escola/README.md`, seção C5.

## A galeria da aula na escola (06/12/2026, lote D3)

`CanonicalGalleryLessonDelivery` (`application/school-access/school-lesson-gallery-delivery.service.ts`)
entrega o bloco da galeria escolhendo entre os trabalhos DESTA aula: os objetos canônicos
confirmados (C1 no tablet, C3b em casa) dos editores da aula da ferramenta da galeria
(`schoolLessonGalleryWorks`, core), nunca uma criação livre. `SchoolLessonDeliveryService` (o crachá,
admite antes da cópia) e `SchoolOriginLessonDeliveryService` (a casa do perfil de origem
institucional, nunca admite) ganharam `prepareGallery` e `commitGallery`; rotas privadas
`POST /members/internal/{school-student,school-origin}/lesson-deliveries/gallery/:lessonId/:blockId/{prepare,commit}`,
com as guardas da entrega do Pinta. O plano traz as cópias, a fonte privada e a impressão de cada
trabalho (`works`); o BFF confere os bytes e manda a impressão que calculou em cada cópia
(`verified`), que tem de ser igual ao plano e à impressão que a cópia grava em cada item
(`contentFingerprint`, revisão do D3). A gravação é o gravador canônico
(`LearningExecutionService.submit` com `gallery`). ⚠️ `assertLearningSubmissionSource`, pelo contexto
de quem entrega, confere no SQL que cada item é um editor desta aula da mesma ferramenta (o bloco
travado em `share`) e que a fonte é a linha viva de `learning_creations` do próprio perfil, na
revisão, com o endereço derivado e a MESMA impressão gravada no item (até a revisão do D3 o SQL só
conferia que a impressão da linha era bem formada). Revisão do D3: a galeria de experimento recusa
antes de ler, admitir e reservar; os objetos dos trabalhos são lidos de 4 em 4
(`SCHOOL_GALLERY_DOWNLOADS_AT_ONCE`; a autorização do serviço dos rascunhos é presa ao bloco e não é
reaproveitada); `StudioGallerySourceService` lê a cópia selada v2 pelo materializador do core. A galeria
de sempre segue recusando o crachá e o perfil da escola em casa (`SCHOOL_GALLERY_DELIVERY_CLOSED`,
`SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED`); o perfil criado pela família segue na V1. Sem migration.
Provas: os casos D3 de `tests/db/school-lesson-c2b.test.ts` e `tests/db/school-origin-lesson-delivery.test.ts`,
`tests/unit/school-lesson-gallery-delivery.service.test.ts`, `tests/unit/studio-gallery-source.test.ts`,
`tests/integration/school-lesson-deliveries-routes.test.ts`,
`tests/integration/school-origin-lesson-deliveries-routes.test.ts` e
`tests/unit/learning-submission-source.test.ts`.

## O ambiente Python do jogo do mural da escola (06/12/2026, lote D2)

`SchoolWallRuntimeService` (`application/school-access/school-wall-runtime.service.ts`), em
`POST /members/internal/school-wall/runtime/student` e `/runtime/staff` (no mesmo plugin das
fontes, só do consumidor `member-shell`; desde a revisão do D2, uma rota por quem joga, porque a
borda limita cada uma pela sessão do crachá ou pela pessoa, e o corpo de outro tipo é 400). O BFF já confirmou o envio no serviço das escolas e leu os bytes; aqui a fonte de
agora precisa ser a mesma revisão e impressão (`SCHOOL_WALL_SOURCE_CHANGED`), o projeto é o do bloco,
o sujeito é Python e não usa extensão em construção (`SCHOOL_WALL_UNRELEASED_EXTENSION`, 409). A
decisão só executa e pausa (contexto `school-wall` do core), com quem joga no ator (o escopo do
crachá ou a conta da equipe). A fonte (`school-wall-source.reader.ts`) vale para o Clássico, o Python
e o Pro. Para o bloco do mural cujo projeto inicial usa a extensão em construção, ela devolve a
recusa com motivo (`{ refused: 'unreleased_extension' }`, revisão do D2): o ambiente responde
`SCHOOL_WALL_UNRELEASED_EXTENSION`, e as fontes e o download seguem como `null` e "mudou" para o
serviço das escolas (`isSchoolWallSourceRecord`). Sem migration. Provas: `tests/unit/school-wall-runtime.service.test.ts`, a rota em
`tests/integration/school-wall-source-routes.test.ts` e `tests/db/school-wall-source.test.ts`.
Proteção do menor (revisão de segurança de 07/12/2026): o sujeito com fala gravada
(`studioProjectHasRecordedVoice`, a marca `capture: 'microphone'`) recusa com 409
`SCHOOL_WALL_RECORDED_VOICE` e a frase de quem só vê, conferido no sujeito como chegou (antes do
esquema estrito, que não tem `assets`). É defesa em profundidade: o Members não lê os bytes do
envio, e quem confere a voz neles é o BFF (`member-shell/src/server/school-wall-files.ts`).

## A fonte do jogo do mural da escola (06/12/2026, lote C4)

`SchoolWallSourceService` (`application/school-access/school-wall-source.service.ts`) atesta a fonte
para o serviço das escolas: `POST /members/internal/school-wall/{sources,download}`, só do
consumidor `institutions`. Um SQL só (`school-wall-source.reader.ts`) junta o bloco ativo do Estúdio
com a vitrine ligada, a aula publicada, o objeto canônico confirmado do rascunho da aula (C1) e a
geração do perfil; a chave guardada tem de bater com a derivada. O título vem da vitrine ou da aula.
A fonte que mudou é `SCHOOL_WALL_SOURCE_CHANGED` (409). A recusa da publicação de sempre ao crachá
(`SCHOOL_PUBLICATION_CLOSED`) continua: o mural da escola é outro caminho. Sem migration.
Detalhes: `docs/implantacao/escola/README.md`, seção C4.

## Os rascunhos da aula em casa do perfil assumido da escola (06/12/2026, lote C3b)

`SchoolOriginLessonCreationsService` (`application/school-access/school-origin-lesson-creations.service.ts`,
`createSchoolOriginLessonCreations` em `school-lesson-creations.composition.ts`) usa o mesmo
`NativeLessonCreationsService` e o mesmo repositório canônico do crachá (C1): o tablet e a casa leem e
gravam o mesmo item. A autorização é `SchoolOriginLessonCreationAccess` sobre o
`LessonCreationAccessService` com a fonte atual do Auth da sessão do perfil: só a origem institucional
(conta criadora nula) já admitida (`DrizzleSchoolOriginAdmissionReader`, só leitura: registro canônico,
âncora e recibo das criações). ⚠️ O caminho de casa NUNCA admite: o `qualifyCreationSubjectGeneration`
de escrita criaria a âncora, por isso a admissão é conferida antes. Recusas: `CREATION_PROFILE_NOT_SCHOOL_ORIGIN`
(o perfil da família segue no V1) e `CREATION_PROFILE_NOT_ADMITTED`. Rotas privadas
`POST /members/internal/school-origin/lesson-creations/:tool/:blockId/{read,download,reserve,intent,confirm,remove}`
(`school-origin-lesson-creations.routes.ts`, só HMAC do member-shell, ator `learner_profile`).
`LearningExecutionService.open` diz `lessonDraftSource: 'canonical'` na sessão do perfil de origem
institucional. As ferramentas livres desse perfil seguem no V1 com a recusa tipada (o corte global).
Provas: `tests/db/school-origin-lesson-creations.test.ts`, `tests/unit/school-origin-lesson-creations.test.ts`
e `tests/integration/school-origin-lesson-creations-routes.test.ts`; a fixture da sessão do perfil
institucional é `institutionalLearningActorFixture`.
**Revisão do C3b.** ⚠️ O contexto de casa sai com `LearningCreationContext.requirePriorAdmission()`:
`qualifyCreationSubjectGeneration` nunca cria a âncora para ele e `assertLessonCreationSqlContext`
confere de novo a admissão na transação do gravador (`readSchoolOriginAdmissionOn`,
`school-origin-admission-sql.ts`; o recibo pela chave em `readSubjectDomainOriginByKeyOn`). `open()`
só diz `canonical` com a admissão (`SchoolOriginAdmissionReader.admitted`); antes,
`school_origin_preparing`. A entrega do desenho do Pinta em casa: `SchoolOriginLessonDeliveryService`
(`createSchoolOriginLessonDeliveries`), sobre o núcleo `CanonicalPintaLessonDelivery` do crachá
(`school-lesson-delivery.service.ts`), rotas privadas
`POST /members/internal/school-origin/lesson-deliveries/pinta/:lessonId/:blockId/{prepare,commit}`. ⚠️
`assertLearningSubmissionSource` escolhe o objeto canônico também para
`isSchoolOriginLearningStorageContext` (a sessão do próprio perfil de origem institucional); a galeria
recusa esse contexto com `SCHOOL_ORIGIN_GALLERY_DELIVERY_CLOSED`. Provas:
`tests/db/school-origin-lesson-delivery.test.ts` e `tests/integration/school-origin-lesson-deliveries-routes.test.ts`.

## Admissão do perfil assumido da escola e o perfil da família no tablet (05/12/2026, lote C3)

- **Admissão institucional.** O resgate `take_provisional` vai pela rota privada
  `POST /members/internal/kids-journey/admission/institutional` (credencial dedicada do Auth),
  `KidsProfileAdmissionService.initializeInstitutional` → `DrizzleInstitutionalFamilyAdmissionRepository`
  (`institutional-family-admission.ts`): registro com conta criadora nula, âncora, os cinco recibos
  (`learner_materialization_v2`, via `InstitutionalFamilyAdmissionContext` no `SubjectDomainAuthority`)
  e a Jornada Kids, na ordem de travas da admissão do crachá. ⚠️ A rota `/admission` (só a conta)
  NUNCA serve a esse perfil: grava a Jornada na conta e envenena toda escrita canônica dele
  (`LearnerProfileConflictError`). Prova: `tests/db/institutional-family-admission.test.ts`.
- **Perfil da família no tablet.** `schoolTabletLessonDrafts(identity)` (`domain/school-access/school-lesson.ts`):
  conta criadora presente = `family_profile` (sem rascunhos da aula no tablet, sem ativação por
  perfil). A leitura da aula do crachá devolve `tabletLessonDrafts` e o `tabletCompletion` com
  `lessonDrafts: 'closed'`; o cartão da professora tem `familyProfileTabletCompletion`.
- **Maestrias:** no Kids, `ProfileScopedAccessService` decide antes da chave-mestra da conta.
  Consumidores ainda pela conta: ver os Limites do C3 no README da Escola.

## Python e a entrega do Pinta do crachá (05/12/2026, lote C2b)

- **Projeto da aula pela sessão do crachá.** O editor do tablet guarda o projeto do Estúdio como
  `lessonStudioProjectId(blockId, sessionId)` (a página nunca recebe o perfil).
  `domain/learning/lesson-project-viewer.ts` (`lessonProjectViewerId`) diz quem o servidor compara:
  a conta, o perfil da família ou, no crachá, a sessão da fonte atual do Auth. Vale no ambiente
  (`AuthorizeLessonRuntimeService`), na entrega Python (`LearnerSubmissionService`) e nos objetivos
  Python (`checkProject`, `lessonProjectViewerId`). O dono dos fatos e dos arquivos segue o perfil.
  A decisão do ambiente sai com o ator escolar completo (perfil, escola e sessão).
- **Entrega do Pinta do crachá.** `application/school-access/school-lesson-delivery.service.ts`
  (`createSchoolLessonDeliveries` em `school-lesson-creations.composition.ts`), rotas privadas
  `POST /members/internal/school-student/lesson-deliveries/pinta/:lessonId/:blockId/{prepare,commit}`
  (só HMAC do member-shell, como o C1). A fonte é só o objeto canônico confirmado do C1
  (`SchoolLessonCreationsService.download`, a chave rederivada). A admissão vem antes da reserva da
  cópia; a entrega vai pelo gravador canônico (`LearningExecutionService.submit`). No SQL,
  `assertLearningSubmissionSource` confere o perfil de origem institucional em `learning_creations`
  (nunca na fonte V1).
- **Fechado ao crachá, com recusa explícita:** a publicação (`showcase`/`showcaseSource`,
  `SCHOOL_PUBLICATION_CLOSED`, 403), a galeria de sempre (`gallery-prepare`,
  `SCHOOL_GALLERY_DELIVERY_CLOSED`, 403; desde o D3 a galeria da aula tem o caminho próprio) e a
  análise Python fora da aula (`/members/studio/python-analysis` com outro contexto).
- `schoolTabletCompletion` (core): o Python e o Pinta da aula concluem no tablet; só a galeria
  obrigatória fecha. Testes: `tests/db/school-lesson-c2b.test.ts`,
  `tests/integration/school-lesson-deliveries-routes.test.ts`, `school-e6` e `studio-python-analysis`.
- **Revisão do C2b.** ⚠️ A fonte da entrega sai de QUEM entrega, nunca da origem do perfil:
  `assertLearningSubmissionSource` recebe o contexto, e `isSchoolLearningStorageContext`
  (`domain/learning/school-learning-storage-context.ts`) manda a sessão do crachá ao objeto do C1
  em `learning_creations` (com a conta de origem do próprio perfil: NULL ou a da família ligada por
  `link_existing`). A conta e a família seguem na V1. O C1 só grava o perfil criado pela família
  depois da ativação da fonte canônica (hoje `CREATION_HISTORY_UNAVAILABLE`). A entrega exige a
  impressão do objeto do C1 no preparar e no confirmar. `SchoolLessonCreationsService.read` diz
  `pintaLessonStorage` quando o objeto guardado é o definitivo da revisão. O leitor
  `readQualifiedConversationSubmissionTarget` volta a pedir a classificação para a entrega sem conta
  com vínculo de conta concreta. Testes: `learning-submission-source`,
  `school-lesson-delivery.service`, `school-lesson-creations.service`,
  `tests/db/conversation-submission-target.test.ts` e o caso novo de `school-lesson-c2b`.

## A aula do crachá pelos gravadores nativos (05/12/2026, lote C2)

`LearningExecutionService` admite a sessão do crachá (`schoolAdmission`, o
`SchoolLearningAdmissionService` composto em `learning-execution.composition.ts`) em toda escrita,
pelo `writable()`: depois da autorização da aula/vaga/trava e antes do gravador canônico. Leituras
(abrir, contexto do Estúdio sem confirmação, ambiente, continuação, vagas de arte, entrega guardada)
nunca admitem. ⚠️ Escrita nova do player que aceite o crachá passa por `writable()`, nunca por
`authorize()` direto. `GET /members/courses/:slug` despacha o crachá para `schoolDetail` (slug ou
id do curso). Saíram as rotas da aula do E6, `SchoolStudentLessonService`,
`DrizzleSchoolStudentLessonFacts` e `SCHOOL_LESSON_GATED`; `tabletCompletion` usa
`schoolTabletCompletion` (core). Os gravadores dão XP/moedas/conquistas ao perfil da escola (origem
institucional). Prova: `tests/db/school-lesson-player.test.ts` (`ACCESS_RIGHTS_TEST_DATABASE_URL`).
Revisão do C2: a trava de sequência da aula do crachá cede só quando o serviço das escolas confirma
a atividade da professora (`schoolAssignments`, porta `SchoolLessonAssignmentSource`, gateway
`school-lesson-assignment-http.gateway.ts`, 1 s). Só pergunta quando a sequência tranca; erro ou
prazo mantêm o 423; a conta nunca pergunta. `open()` do crachá traz `tabletCompletion` pela
estrutura guardada (`schoolLessonTabletCompletion`, a mesma do cartão A3). ⚠️ Nas provas SQL, nunca
`expect(promise).rejects` (pendura com o postgres.js): `try/catch` e a classe do erro. Testes:
`tests/unit/school-lesson-sequence.test.ts` e o caso novo de `school-lesson-player`.

## Rascunhos da aula do crachá pelo escritor canônico (05/12/2026, lote C1)

`SchoolLessonCreationsService` (`application/school-access/school-lesson-creations.service.ts`,
composto em `school-lesson-creations.composition.ts`) liga `LessonCreationAccessService`,
`NativeLessonCreationsService` e `SchoolLearningAdmissionService` só para o ator `school_student`
(a composição recusa ator de conta, de responsável e o ciclo de vida da conta). Rotas privadas
`POST /members/internal/school-student/lesson-creations/:tool/:blockId/{read,download,reserve,intent,confirm,remove}`
(`school-lesson-creations.routes.ts`): só HMAC do `member-shell`, sem `authorization` nem `x-auth-*`.
A admissão explícita vem antes da reserva, e só depois de `NativeLessonCreationsService.authorizeReserve`
(o pedido e a aula/bloco autorizados sem gravar: pedido torto ou bloco fora da licença não admite);
ler e baixar nunca admitem (perfil sem admissão = vazio, sem materializar). Só revisão confirmada
conta como guardada. `schoolLearningExecutionRequest`
monta o pedido escolar a partir das claims que o BFF conferiu.
⚠️ A primeira prova positiva achou dois defeitos do escritor preparado: `FOR UPDATE OF` com tabela
de `pgSchema` (o Drizzle qualifica, o PostgreSQL recusa: trave a tabela sozinha antes do join) e
`Date` cru em `sql` (mande `toISOString()` com `::timestamptz`). Prova: `tests/db/school-lesson-creations.test.ts`.
⚠️ Um `*.schema.ts` não importa o `schema.ts`: o `schema.ts` reexporta esses arquivos e lê tudo no
objeto `schema` ao carregar, então o ciclo quebra quem começa pelo `*.schema.ts`
(`lesson-creation-protocol.test.ts` sozinho dava "Cannot access before initialization"). Por isso
`canonicalLearnerProfiles` fica em `canonical-learner-profile.schema.ts`.


## A vaga da escola nas chaves dos pais (05/12/2026, lote F)

`GET /members/parents/children/:profileId/controls` responde `{controls, school}` quando o filho tem
vaga numa escola (`ParentControlsService.readWithSchool` → `SchoolZappyService.parentView`: a
concessão efetiva do perfil na fonte `institution_contract` e a regra do Zappy de agora). Sem vaga, só
`{controls}`. A vaga é lida depois da autorização dos pais; a falha da leitura não derruba as chaves
e nunca vira "sem escola" (revisão): vem `school: PARENT_CHILD_SCHOOL_UNAVAILABLE` do core
(`{aiChat: false, reason: 'indisponivel', seatUnavailable: true}`), como a porta do Zappy, que falha
fechada.
Provas: `tests/integration/parent-controls.test.ts` e `tests/unit/school-e6.test.ts`.

## A tentativa da escola no tablet (05/12/2026, lote K)

`SchoolStudentActivityService` (`application/school-access/school-student-activity.service.ts`) e a
rota `POST /members/school-student/activities/:activityId/attempt` (só a sessão do crachá,
`resolveSchoolStudent`): confirma quem recebeu no serviço das escolas
(`school-recipient-http.gateway.ts`, HMAC do `members`), a revisão presa sem retirada que bloqueia, a
primeira variante `home` e a vaga da Biblioteca Escolar da escola da sessão (a concessão vira a
licença). O gravador é `startSchoolAttempt` (família e conta nulas, origem `institution_assignment`,
a aberta volta como está). Sem a borda configurada, a rota responde 424. Testes:
`tests/unit/school-student-activity.test.ts` e o caso K de `tests/db/school-access.test.ts`.

## A trilha da formação abre pela licença do professor (05/12/2026, lote A4)

O curso específico do Escola (`origin: 'app_specific'`, `destination: 'escola'`, as trilhas da
formação) abre SÓ pela licença do professor: `CheckAccessService.assertSchoolCourse` pede a sessão do
app Escola com o vínculo de equipe atestado (`courseServesSession` antes) e a fonte `institution_link`
vigente com o contrato da escola em vigor (`staffJourneyLicensed`, a mesma da Jornada do professor). A
compra pelo slug e a chave-mestra do adulto não abrem (nem são consultadas); no Kids e no Família o
curso é recusado antes, também pelo id direto. A entrada é a virtual `virtualSchoolStaff`, sem trava
de posto e sem currículo. Os dois caminhos nativos (curso e aula) chegam aqui por `requireById` com a
sessão. Prova: `tests/unit/school-formation-access.test.ts`.

Revisão da A4 (05/12/2026):

- **O registro do download de material leva a sessão.** `/internal/material-downloads` é S2S (HMAC do
  member-shell), sem os cabeçalhos da sessão. O corpo ganhou `session` opcional (`{app, institutions}`,
  o que o BFF verificou no token); `resolveDeliveryCourseSession` (`interfaces/http/auth.ts`) monta a
  `CourseSession` pela mesma régua de `resolveCourseSession`, com o sujeito do ator, e recusa o app
  que não casa com o ator (perfil e responsável são do Kids; a conta regular, do Família ou do
  Escola). `ResolveLearningCourseDeliveryActorService.resolve(ator, sessão)` põe a sessão no ator, e
  a autorização do curso decide como nos outros caminhos. Fecha o limite da J7: a trilha do Escola e o
  canônico da Jornada no Família gravam o download. Sem `session` (BFF anterior), a régua de antes.
  Prova: `tests/integration/school-material-download.test.ts`.
- **Curso ao vivo do Escola.** No `CheckAccessService`, o curso `live` ia direto à régua da vaga. O
  curso ao vivo com destino `escola` passa antes pela licença do professor (`assertSchoolLicense`:
  app Escola, conta adulta, vínculo atestado e contrato em vigor); os outros cursos ao vivo seguem
  como sempre, e a equipe segue pela régua do ao vivo. Prova: `school-formation-access.test.ts`.
- **O detalhe do curso diz a distribuição.** `CourseDetailView` ganhou `origin` e `destination`
  (`null` no objeto sem a distribuição). O Escola leva o curso à área certa (Jornada ou Formação).
  Prova: `tests/unit/course-detail-distribution.test.ts`.

## O que quem dá aula lê no app Escola (05/12/2026, lote A3)

`SchoolTeachingService` (`application/school-teaching/`) + `school-teaching.routes.ts`, só leitura,
com a mesma régua do G12 (`assertSchoolStaffSession`: app Escola, vínculo de equipe, conta adulta, sem
Kids e sem suporte; a rota da BNCC passou a usar a mesma função):

- `GET /members/school/band-tracks?band=` (trilhas por faixa, U3; substituiu o `journey`): as trilhas
  publicadas do Kids na faixa pedida (a Realizador e a faixa torta são 400), só com o curso canônico
  das crianças publicado e a atividade no ar, as aulas de cada curso (as que a escola atribui), a BNCC
  do curso e das aulas, as competências do curso, a conclusão da PRÓPRIA conta, os desafios (os itens
  marcados nas trilhas seguintes, da faixa à frente), as áreas em uso e o guia da faixa (só o curso que
  abre no Escola). `POST /members/school/curriculum-refs` soma a BNCC do curso e traz `socioSkills`.
- `POST /members/school/lessons` `{lessonIds}` (até 20): o cartão de cada aula (curso, número, tempo,
  BNCC, a conclusão da conta e `tabletCompletion`, pela régua `schoolLessonGated` do E6).
- `GET /members/school/library`: a Biblioteca Escolar publicada (`biblioteca-escolar`) com o resumo de
  cada atividade no ar (a versão profissional; revisão fora do esquema fica de fora).
- `GET /members/school/formation`: os cursos publicados com destino `escola`, aulas e conclusões.

Leitor Drizzle: `school-teaching.reader.ts`. Na borda, `members-school-journey|lessons|library|formation`
(`institutions-routes.ts`). Testes: `tests/integration/school-teaching.test.ts` e, no Postgres do CI,
`tests/db/school-teaching.test.ts`. Detalhes: `docs/implantacao/escola/README.md`, A3.
Revisão da A3: o `CertificateView` do dono (lista, export e emissão) ganhou `courseId`, porque o
`courseRef` é o slug guardado na emissão; o P9 do Escola acha a trilha pelo curso.

## A BNCC para o relatório do app Escola (05/12/2026, lote A2)

`POST /members/school/curriculum-refs` `{lessonIds}` (até 60 uuids): as referências da BNCC das aulas
(`LessonCurriculumRefsService.listForSchool`, `repository.listMany`), para o G12 do app Escola. Só a
sessão do app Escola com vínculo de equipe com uma escola (`resolveCourseSession`: `app === 'escola'`,
`schoolStaff`, conta adulta, sem contexto Kids); senão 403. A sessão de suporte (`x-auth-impersonator-id`
ou `x-auth-impersonation-mode`) também recebe 403 (revisão da A2). Rota em
`interfaces/http/routes/lesson-curriculum-refs.routes.ts` (`schoolCurriculumRefsRoutes`); na borda,
`members-school-curriculum-refs` (`institutions-routes.ts`), e o Kids não alcança `/members/school/*`.
Teste: `tests/integration/school-curriculum-refs.test.ts`.

## Vagas, licenças e regras da escola (Sistema Zero Escola, lote E6, 05/12/2026)

Detalhe e limites em `docs/implantacao/escola/README.md` (seção E6).
- **Fontes da escola** (tabelas da P1-03, nenhuma nova): o contrato é `institution_contract` com o id
  do contrato (beneficiária a escola, capacidade = vagas, Jornada Kids); a Biblioteca Escolar é a
  fonte irmã `stableAccessId('school-library', contrato)`; a Jornada do professor é
  `institution_link` com `stableAccessId('school-staff', escola, pessoa)` (capacidade 1, Jornada
  adulta, nunca em `profile_allocations`; os dois ids entram normalizados em minúsculas). Montagem
  pura em `domain/school-access/school-license.ts`;
  gravação em `school-access.repository.ts` (estado desejado sob `lockSource`, revisões por
  `applyAccessSourceInTransaction`). ⚠️ Fonte revogada não volta: a biblioteca tirada e o professor
  que sai NÃO revogam (revisão nova); só o contrato encerrado revoga.
- **Rotas:** `PUT /members/internal/school-access/{contracts/:contractId,seats,staff}` (só o
  consumidor `institutions`); `GET|PUT /members/admin/lessons/:id/curriculum-refs` (BNCC). As três
  rotas da aula do E6 (`/members/school-student/lessons/:lessonId[/position|/complete]`) saíram no
  C2: o crachá usa o player comum pelo despacho nativo (ver as seções C1 a C5 acima).
- **Professor:** `CheckAccessService` aceita a licença só com `session.app === 'escola'`, vínculo de
  equipe e `schoolStaffInstitutionIds` (de `resolveCourseSession`). Entitlement virtual
  `virtualSchoolStaff` (não persiste). Revisão: antes da conversão (J5) a licença só abre o curso com
  cópia provada (`via`, a trava e o currículo da cópia), como o adulto; depois, o canônico. A licença
  só existe com o contrato da escola em vigor: `applyStaff` não abre sem ele (o pedido de abrir
  fecha) e `staffJourneyLicensed` confere o contrato em vigor agora (`schoolsWithContractInForce`).
- **Zappy da escola:** `SchoolZappyService` (vaga → `POST /institutions/internal/class-sessions/status`
  pela borda, HMAC `members`, 15 s em memória; falha = desligado). Só o 404 com o código do Core
  `SCHOOL_PROFILE_NOT_IN_CLASS` é "sem regra"; qualquer outro 404 é indisponível. A vaga conta só
  com a concessão da revisão de agora dentro da vigência (`seatInstitutions(perfil, agora)`). Entra em
  `ParentControlsService.aiChatRefusal` (Zappy, Pensa, IA do Estúdio: a frase diz quem desligou) e em
  `schoolControls` da gamificação. Rota nova que libera IA para criança usa `aiChatRefusal` (ou
  `aiChatBlock`, que diz quem desligou: o consumo responde `scope:'school'` e a frase).
- **"Feita antes":** `parent_controls.share_journey_completions_with_school` (0261, padrão false);
  `assignedSince` no pedido das evidências corta o que veio antes para quem não compartilha
  (`hideFactsBeforeAssignment`). ⚠️ Campo novo do fio precisa entrar no DTO do Elysia
  (`LessonEvidenceBody`), senão some em silêncio. Revisão (0262): `lesson_completions.last_completed_at`
  guarda a passada mais nova (`recordLessonCompletion`, o gravador de casa, do certificado e do
  tablet; só a primeira devolve `true`). Sem a família deixar, a conclusão de antes conta só com
  uma passada depois de receber, e a escola vê a data dela.
- Testes: `tests/db/school-access.test.ts` (`ACCESS_RIGHTS_TEST_DATABASE_URL`, banco novo),
  `tests/unit/school-e6.test.ts`, o caso E6 de `tests/integration/lesson-evidence.test.ts`.

## O conteúdo da atividade da escola (Sistema Zero Escola, lote E4, 04/12/2026)

Detalhe em `docs/implantacao/escola/README.md` (seção E4). Duas leituras só do consumidor HMAC
`institutions` (o `x-consumer-id` re-injetado pela borda, com o token interno), em
`routes/school-content.routes.ts`, `private, no-store`; o fio mora em `@sistemazero/core/institutions`
(`school-activities.ts`):
- `POST /members/internal/school-content/resolve` `{kind:'jornada_aula', lessonId}` ou
  `{kind:'biblioteca_atividade', activityId}`: a aula SÓ de curso `shared_journey` (outro curso ou aula
  que não existe: 404 `SCHOOL_CONTENT_NOT_FOUND`) e com as evidências da aula
  (`lessonSetCourseEligible`: Kids, das crianças, gravado; senão 409 `SCHOOL_CONTENT_UNAVAILABLE`), com
  o número no esboço publicado e a revisão publicada do curso pela MESMA régua da execução da Jornada
  (`coursePublicationRevisionIdFor` sobre o manifesto das aulas publicadas e das revisões das
  estruturas, lidas numa consulta só: `structureRevisions`); ou a atividade com a revisão de agora
  (`current_revision_id`), o slug da biblioteca e `available` (biblioteca publicada e revisão sem
  retirada que bloqueia: só `blocks_execution = true` tira do ar, o `revisionBlocked`).
- `POST /members/internal/school-content/attempts` `{institutionId, assignmentId, profileIds}` (1 a 60):
  a tentativa mais nova de cada perfil com `origin_kind = 'institution_assignment'` e o `institutionId`
  e o `assignmentId` daquela origem (filtro no jsonb). Os ids dos perfis nunca vão ao log.
- Nenhuma migration: a origem `institution_assignment` já estava no CHECK de `activity_attempts`. Sem o
  serviço montado, 424. Testes: `tests/integration/school-content.test.ts` e o SQL em
  `tests/db/school-content.test.ts`.
- Oficinas da escola E-3 (06/12/2026): `GET /members/internal/school-content/workshop-courses` e
  `…/workshop-courses/:courseId` (`SchoolWorkshopContentService`): os cursos AO VIVO das crianças,
  publicados, com 1 a 24 aulas, que a escola pode escolher para as oficinas, com os formatos
  possíveis (o presencial só com a matriz de qualificação no tablet). Só leitura, sem migration.
  Teste: `tests/integration/school-workshop-content.test.ts`.

## Exclusão definitiva do perfil da criança: o par Members (lote 3, 06/12/2026)

Plano: `docs/propostas/sistema-zero-familia-2026-12-03/exclusao-da-crianca-plano.md`.

- **Rota:** `POST /members/internal/learner-removal/peer`, chamada só pelo trabalhador do Auth (token
  interno, sem sessão de pessoa).
- **Serviço:** `LearnerRemovalPeerService` relê o propósito no Auth
  (`/auth/internal/learner-removal-purpose`) antes de qualquer transação. Sem confirmação (ainda
  no prazo ou cancelada), ou com hash diferente, recusa sem efeito.
- **Repositório:** `learner-removal-peer.repository.ts`, política `members-learner-v1`.
  - Trava `learner-removal-peer:<op>` e devolve o recibo já gravado (replay). Depois, a ordem dos
    escritores: conta do criador → `learner-profile` → `creation-quota`.
  - A cerca é `canonical_learner_profiles.deleted_at`.
  - **Tentativas (fecha a F2b):** apaga as próprias e sai das duplas. A dupla só sai quando ninguém
    mais participa. Os arquivos entram na fila com `retireOwner`.
  - Apaga também:
    - os fatos de lição `learner_profile`;
    - preferências, avaliações e "Minha lista" da criança;
    - certificados;
    - a gamificação do público `kids`;
    - `journey_executions` e `activity_suggestions`.
  - **Recibo:** fica em `learner_removal_peer_receipts` (migration 0287), com as contagens `deleted`,
    `queued` e `retained`.
  - **Em etapas retomáveis (07/12/2026, migration 0295):** `STAGES` divide o trabalho em sete
    etapas, na ordem de antes: cerca + criações, tentativas, fatos de lição e gamificação, oficinas,
    Pensa, o resto e, por último, o retido e os recados antigos.
    - Cada etapa roda numa transação própria, com as travas tomadas de novo e a mesma janela do
      propósito. A transação grava em `learner_removal_peer_progress` a próxima etapa e as contagens
      somadas.
    - A chamada faz quantas etapas couberem. Quando a janela acaba, o que já foi confirmado fica, e
      o Auth chama de novo e continua da etapa seguinte, sem contar duas vezes.
    - A última etapa grava o recibo e apaga o andamento. O hash de outro pedido, ou outro perfil na
      mesma operação, dá conflito, tanto no andamento quanto no recibo.
    - A cerca só confirma junto com as criações, na etapa 0. A pendência das criações desfaz as
      duas, como antes. O perfil legado ambíguo vai direto ao recibo, sem etapa.
    - Uma etapa sozinha maior que a janela ainda não termina. Se aparecer, o passo é dividir a
      etapa ou apagar em lotes por tabela.
  - **Travas do Pensa (08/12/2026):** antes do perfil, cada etapa trava `members-account` e
    `ai-usage` da conta criadora e de todas as contas de `pensaAccounts`:
    - as que pagam operações abertas;
    - as donas dos projetos da criança;
    - as responsáveis por ela nos projetos em que entrou (`pensa_project_members.account_id`).

    A cópia e a restauração (`pensa-checkpoints` `protect`) travam `ai-usage` da conta do ator,
    depois a linha do projeto e por fim `creation-quota`. Sem a conta do ator no conjunto, a etapa
    do Pensa (com a quota já tomada) e a cópia esperavam uma pela outra (40P01), mesmo sem operação
    aberta. A prova é `tests/db/pensa-native-learner-removal.test.ts`.
- **Oficinas ao vivo (política `members-learner-v2`):** `purgeLiveLearner` (`live-purge.ts`) é o
  mesmo apagamento da conta (`purgeLiveAccount`), só com o perfil e sem a conta, para não levar os
  irmãos. Apaga a vaga, os acessos, os projetos da sala e as revisões, o progresso, as tentativas,
  a presença, a mídia, o replay e o registro. Tira a criança dos participantes, das falas e da
  orientação de cada encontro. As gravações seguem o próprio prazo (`retainUntil`).
- **Cobertura (política `members-learner-v3`, revisão de 06/12/2026):** cada tabela do
  `schema.ts` com coluna de pessoa está em `learner-removal-coverage.ts`, como `deleted`, `retained`
  (contada e manda à revisão), `held` (fica de propósito: acesso, cobrança, migração, recibos) ou
  `not_child` (conta adulta ou equipe). `tests/unit/learner-removal-coverage.test.ts` reprova tabela
  nova sem classificação, tabela classificada que não existe e retida sem a coluna da contagem.
  ⚠️ Tabela nova com perfil: classifique lá e, se for `deleted`, ponha o passo no repositório.
- **Apagados além das lições:** perfil e controles, tempo de uso, direitos, vínculos do Estúdio,
  downloads de materiais, recados (e mensagens em cascata), avisos recebidos, conversas (idem),
  Zappy, jornada kids, execuções de IA e a ajuda (eventos e rotas antes do pedido, por FK).
- **Pensa antigo (`erasePensaOn`):** pelo caminho do `user-data-purge`.
  - As contas que pagam operações abertas dele entram nas travas iniciais (`members-account` e
    `ai-usage`, em ordem). Se mudarem durante a espera, o par devolve 503 e o Auth tenta de novo.
  - Os projetos dela saem com `deleteData` (devolve o uso, agenda a retirada dos arquivos e
    esvazia os eventos).
  - Nos projetos de outros, ela sai da equipe e das missões, e as mensagens e os pontos salvos
    dela somem.
  - As operações abertas dela são canceladas, com a reserva devolvida.
- **Recados antigos (`teacher_threads`):** só saem no modo `legacy` da fonte de conversas. Fora
  dele, o gatilho da 0213 recusa: ficam retidos e a operação vai à revisão.
- **Criações (política `members-learner-v4`):** o par chama `eraseCanonicalSubjectCreationsOn`
  (seção do topo) na mesma transação, logo depois da cerca.
  - Cerca: com linha canônica, `deleted_at`; sem ela, grava `learner_profile_erasure_fences` (sob
    as travas do perfil e da quota já tomadas) e passa `creatorAccountSnapshotId: null`.
  - Recibo: as contagens da função entram em `deleted`, e o número de prefixos agendados no R2, em
    `queued.creation_prefixes`. As narrações (`private_narrations`) saem também; o áudio fica em
    `creations/<perfil>/voice/`, que a retirada da pasta leva.
  - **Pendência da função** (só a cópia da galeria sem pasta conhecida; desde o lote V2 da virada
    o V1 sai em qualquer modo da fonte, sem pendência): `LEARNER_REMOVAL_CREATIONS_PENDING` (503).
    A transação volta inteira, sem recibo nem cerca, e o Auth tenta de novo.
  - **Pasta estreita** (`legacySweep: 'kids_tools_only'`, o UUID do perfil aparece como conta):
    só as pastas das ferramentas Kids saem, e o recibo traz `retained.shared_creation_folder`, que
    manda à revisão.
  - `studio_builder_project_deletions` fica (`held`): cerca curta do construtor, vence sozinha.
  - Os escritores V1 leem a cerca por perfil desde a custom 0291 (virada, lote V1): INSERT ou
    UPDATE de linha V1 kids de perfil com `learner_profile_erasure_fences` ou `deleted_at` recusa
    com PZ005, que vira 410 `LEARNER_PROFILE_REMOVED`. O DELETE do apagamento passa, e o UPDATE
    que só solta a linha também (retirada do Pinta e do Estúdio).
- **Retido (a operação vai à revisão):** o Pensa canônico (`learning_pensa_*`, ainda sem escritor).
  - As âncoras imutáveis ficam: `creation_subject_generations`, `subject_domain_origins`,
    `creation_profile_origins` e `creation_source_cut_items`.
- **Perfil legado com o UUID de uma conta adulta:** o serviço passa `requestedBy`. Quando o perfil
  tem o UUID de quem pediu, da conta criadora ou de uma conta com `adult_profiles`, nada sai, nem a
  cerca, e o recibo traz `retained.ambiguous_legacy_profile`. O Auth já manda esse caso à revisão
  antes (`sharesAccountId`); aqui é a segunda trava.
- **Ainda não coberto:** a janela de 2 s limita a criança com muitos dados. Lotes retomáveis
  ficam para depois.

## Arquivos das tentativas: licença por arquivo e retirada (P1-11 F2a, 06/12/2026)

- **Pedido da chave** (`GET /members/activity-attempts/:id/projects/:step/key/:sha`): agora é uma
  ESCRITA.
  - Roda em `inLearnerOperation`, com `kind 'attempt.project-key'` e operação nova a cada pedido.
  - `DrizzleActivityAttemptObjectsRepository.issue` cria a licença: dono (tentativa ou sessão da
    dupla), quem escreve, etapa e conteúdo.
  - O endereço v2 é `activity-attempts/v2/<dono>/<licença>/<etapa>/<sha>.json` (core
    `attemptObjectKey`).
  - O pedido repetido do mesmo conteúdo reaproveita a licença viva (até 30 minutos).
- **Commit:** exige `permit` no corpo (`CommitAttemptProjectWithPermitSchema`). Confere dono, etapa,
  sha e quem escreve. `requireIssued` recusa a licença alterada, na fila ou já tentada, e grava
  `committed_at`. O `storage_key` da revisão é o da licença.
  - Sem `objects` no serviço (testes antigos), vale a chave antiga.
  - O BFF aceita as duas respostas da chave (licença ou `{storageKey}`).
- **Fila:** é a própria tabela `activity_attempt_objects`, com `retire_reason` `abandoned` ou
  `removal`.
  - `sweepAbandoned`, chamado pelo `claim`, põe na fila a licença não confirmada há mais de 1 hora.
  - `retireOwner(tx, dono)` põe todos os endereços do dono na fila (para a F2b).
  - O `claim`, `confirm` e `fail` seguem a demonstração privada: lease de 10 minutos, espera de 60 s
    na falha e janela de manutenção de 2 s.
- **Rotas:** `/members/internal/activity-attempt-objects/{claim,confirm,fail}`, só para o
  `member-shell` via HMAC no gateway.
  - O trabalhador é `drainAttemptObjectRetirements`, no member-shell, chamado pelo
    `/api/internal/creation-cleanups` (cron de 5 minutos).
  - Ele sobrescreve o MESMO endereço com a lápide (`fencePrivateKey`, comum com a demonstração),
    nunca apaga.
- **Pendente:**
  - F2b: a exclusão da criança (par Members, política `members-learner-v4`) já apaga as tentativas
    e põe os endereços v2 na fila (`retireOwner`). Adulto não tem tentativa (a atividade é só da
    criança, na sessão de estudo: `CurrentActivityLearner`).
- **F2c (07/12/2026, migration 0294):** os arquivos v1 (`activity-attempts/<dono>/<etapa>/<sha>.json`,
  de antes da licença) das revisões de uma criança excluída também vão para a fila.
  - `retireLegacyRevisions(tx, dono)` roda no par da exclusão ANTES de as revisões saírem (tentativas
    e dupla órfã): uma linha por endereço v1 distinto, já `committed_at` e `retire_reason
    'removal'`, com o `writer_profile_id` da revisão; o endereço que já está na tabela não entra de
    novo. O recibo conta em `queued.activity_attempt_legacy_objects`.
  - O CHECK `attempt_object_key_ck` aceita o v2 ou o v1 do mesmo dono, etapa e conteúdo, este só
    retirado e confirmado (nunca uma licença emitida).
  - Core: o trabalho da fila usa `AttemptObjectRetirementPermitSchema` (v2 ou v1, o `permitId` do
    v1 é o id da linha); o commit segue com `AttemptObjectPermitSchema`, só v2.
  - Fica de fora: um v1 gravado antes da F2 que nunca virou revisão (não há registro dele); sai só
    listando o bucket.

## Projeto de casa na oficina (proposta Família, Etapa 4, item 10, 06/12/2026)

- **O que é:** o responsável traz um projeto do Estúdio da criança para a oficina.
  - A tela é `LiveHomeCopies`, no member-shell, no catálogo da família.
  - As rotas são `GET` e `POST /members/parents/live/enrollments/:id/home-copy`.
  - O serviço é `application/live/live-home-copy.service.ts`.
- **Regras:**
  - só o responsável com a sessão atual e a guarda da criança (`LiveParentAuthority`), numa vaga
    ativa de oficina Kids;
  - o projeto vai para o PRIMEIRO bloco Estúdio na ordem dos encontros (onde a cadeia começa);
  - projeto já começado na sala (revisão maior que zero) não é trocado;
  - o aceite leva `LIVE_HOME_COPY_TERMS_VERSION`.
- **Leitura:**
  - `DrizzleLiveHomeCreationIndex` lê o índice da criança: o canônico `learning_creations` manda, e
    o antigo `creations` vale para o item que não passou;
  - `R2LiveHomeProjectStorage` usa o `Bun.S3Client` e lê o arquivo principal e as partes no bucket
    UGC (gzip);
  - `assembleStudioHomeProject`, no core, remonta o `sz-studio-parts` v1 conferindo o hash de cada
    parte;
  - o SELADO (cenário regional, v2) é recusado e nem aparece na lista.
- **Conferência e cópia:**
  - o ambiente é conferido contra o bloco com `studioProjectContinuityIssue`;
  - a cópia vai para o bucket PRIVADO, em `live-home-copies/v1/<vaga>/<bloco>/<sha>.json`;
  - o registro fica em `LiveEnrollment.homeCopies`, no `document` da vaga, sem migration.
- **Na sala:** `LiveWorkspaceService.openForBlock` semeia o projeto NOVO a partir da cópia.
  - Antes, confere o hash, o ambiente e `validateLiveSnapshot`. Qualquer falha cai na semente do
    bloco.
  - A resposta leva `homeCopy`, com nome e data. O educador vê só isso e nunca lista as criações
    de casa.
- **Variáveis:** `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_UGC_BUCKET` e
  `R2_PRIVATE_BUCKET`, a mesma credencial do `community`. Sem as cinco, a porta responde
  indisponível.
  - Estão na staging desde 06/12. Produção recebe na promoção.
- **Retirada das cópias (migration `0288_illegal_lady_deathstrike`):**
  - a fila `live_home_copy_retirements` tem uma linha por vaga, com o prefixo
    `live-home-copies/v1/<vaga>/`;
  - entra na fila quando a vaga passa a `revoked` (na gravação da vaga, `live.repository`) ou é
    apagada (`purgeLive`: exclusão da conta e da criança, que conta em `queued.live_home_copies`);
  - o laço `LiveHomeCopyRetirementService` (a cada minuto, só com o R2) apaga o prefixo no bucket
    privado (`deletePrefix`, que lista e apaga até vir vazio) e confirma a tentativa arrendada;
  - prefixo fora do formato não é apagado.
- **Pendente:**
  - a cópia antiga fica quando a família troca de projeto antes de a criança começar (sai junto
    com o prefixo da vaga, na retirada);
  - "partida, nova contribuição e fechamento exigem evidência própria" vale pela régua de sempre
    (o que conta é a revisão escrita na sala), sem marcação extra.

## Gravação do encontro online: política e autorização por assento (proposta Família, Etapa 4, 05/12/2026)

Decisão preservada 14 da proposta. Sem migration: a política mora no `document` da turma
(`LiveCohort.recordingPolicy`) e a decisão no da inscrição (`LiveEnrollment.recordingConsent`).
A régua é do Core (`live/recording-policy.ts`).
- **Desligada por padrão.** `createCohort` só grava `recordingPolicy` quando a equipe escolhe;
  turma presencial com política = 400 "Encontro presencial não tem gravação."; prazo fora de 1 a
  90 dias = 400 (`liveRecordingPolicyIssue`). O PATCH aceita `recordingPolicy` (`null` desliga);
  mudar a finalidade ou o prazo invalida as autorizações (a decisão guarda a política que
  autorizou) e chama `onPermissionsChanged` de cada ocorrência.
- **Quem decide é a conta do assento**: `POST /members/parents/live/enrollments/:id/recording-consent`
  `{granted, termsVersion}` → `decideRecordingConsent`. Equipe, perfil da criança e outra conta =
  404; texto antigo (`termsVersion` ≠ `LIVE_RECORDING_TERMS_VERSION`) = 409; turma sem política =
  409. Auditado (`enrollment.recording-consent-granted|withdrawn`). Retirar com o encontro no ar
  chama `onPermissionsChanged`.
- **Portão** (`liveRecordingGate`): `off`, `onsite`, `missing-consent {missing}` ou `allowed`
  (todos os assentos ativos com a autorização válida). `OwnRecordingProvider.syncOccurrence` não
  cria gravação sem `allowed` e para a captura em andamento quando o portão fecha; `resume` recusa
  com 409 `RECORDING_OFF` dizendo quantas famílias faltam. A sala só leva `recordingGate` para a
  PROFESSORA (nunca quem falta).
- **Prazo**: ao ir para `review`, a gravação ganha `retainUntil` (fim do encontro + dias da
  política, fixado uma vez). Depois dele a gravação some da sala, do resumo
  (`recordingPublished`) e do `recording()` para todos.
- **Remoção dos arquivos depois do prazo** (05/12, régua no Core `live/recording-purge.ts`, sem
  migration: o estado mora em `recording.purge` do `document` da ocorrência).
  - `OwnRecordingProvider.runCycle` roda `runPurgeCycle` no máximo 1×/min.
  - `duePurges` lê os encontros com `retainUntil` vencido, estado ≠ `purged` e fora da espera
    (SQL sobre o jsonb, 20 por vez).
  - `purgeOccurrence` não segura trava durante HTTP:
    1. `DELETE {LIVE_RECORDER_URL}/occurrences/:id/recordings`: o gravador apaga
       `live/recordings/<encontro>/` inteiro e responde 409 se ainda captura;
    2. zera `manifestKey`/`replayKey`/`segments` do job;
    3. apaga o vídeo no Vimeo pela porta `vimeo-video-deleter.ts` (`VIMEO_ACCESS_TOKEN` opcional,
       o mesmo do Admin; 404 conta como apagado).
  - `LiveService.recordRecordingPurge` grava o resultado numa transação da sala:
    - os dois lados feitos = `purged` (sem `storageKey`, `vimeo`, capítulos ou publicação);
    - falha = `attempts` + `nextAttemptAt` (1 min dobrando até 6 h), **nunca desiste**;
    - sem o token do Vimeo, o armazenamento sai e o Vimeo fica `pending` com o motivo em
      `lastError`.
  - Evento atrasado do gravador não ressuscita `purged` (`setRecordingState` ignora).
  - ⚠️ Operação: criar `VIMEO_ACCESS_TOKEN` no serviço members (referência à do Admin) e só então
    pô-la em `.railway/variables.ts`.
  - ⚠️ A credencial R2 do gravador precisa de permissão de apagar no bucket dele.
- Testes:
  - `tests/unit/live-recording-consent.test.ts` e o caso no fim de
    `tests/integration/live.test.ts`;
  - `tests/unit/live-recording-purge.test.ts`, `tests/unit/vimeo-video-deleter.test.ts` e
    `tests/db/live-recording-purge.test.ts` (Postgres 16 real, 05/12).

## Matriz de qualificação por ferramenta e aparelho (proposta Família, Etapa 4, 05/12/2026)

Decisões preservadas 5 e 6. Sem migration.
- **Conferências de aparelho:** o editorial do curso ganha `tablet_estudio`, `tablet_pinta` e
  `tablet_molda` (Core `DEVICE_QUALIFICATION_CHECKS`).
  - Ficam FORA da lista obrigatória da publicação.
  - Podem ser marcadas depois de publicado: `EditorialService.setCheck` passa
    `{ allowPublished: true }` e o repositório não exige `stage <> 'publicado'` só para elas.
- **A matriz:** `readLiveQualificationMatrix` (`live-qualification.reader.ts`) cruza as ferramentas
  usadas pelas aulas PUBLICADAS do curso com essas conferências (Core
  `live/qualification.ts`).
- **Turma presencial (tablet primeiro):** `createCohort` recusa com 409 e a lista do que falta
  (`liveOnsiteQualificationIssue`). Online não depende do tablet.
- **Admin:** Publicação › conferências do curso › "Aparelhos para a oficina presencial".
- ⚠️ Conferir em tablet físico continua sendo a evidência humana que a marca representa (não se
  prova por código).
- **Testes:**
  - Core `live-qualification.test.ts`;
  - `tests/unit/live-delivery-mode.test.ts`;
  - `tests/unit/editorial-service.test.ts`;
  - `tests/db/editorial.repository.test.ts` (Postgres real).

## Voz e chat da criança nas oficinas: chaves dos pais no servidor (Etapa 4, 05/12/2026)

Decisão preservada 19.
- **As chaves:** `ParentControls` ganhou `liveVoice` e `liveChat` (padrão ligadas). Colunas
  `parent_controls.live_voice`/`live_chat`, migration gerada `0263_salty_magik`. A tela é Família ›
  Minha família › limites › "Oficinas ao vivo".
- **Leitura pela sala:** `LiveServiceOptions.parentControls.liveControls(perfil)` (delegado para
  `ParentControlsService.liveControls`). A equipe e a educadora nunca são consultadas.
- **Voz desligada:** no `join`, o participante ganha `parentVoiceOff` e `microphoneLocked`.
  - A professora recebe `LiveAccessError` ao destrancar o microfone (`unlock-microphone`) ou dar a
    vez (`grant-turn`).
  - Ligar de novo tira a trava do responsável na próxima entrada.
- **Chat desligado:** conferido a cada mensagem da criança, vale na hora.
- **Já existiam:**
  - a publicação no Mural depende da autorização `social_publication`;
  - o tempo por dia (`dailyLimitMinutes`) encerra a sessão de estudo da criança no Kids.
- **Testes:**
  - `tests/unit/live-parent-controls.test.ts`;
  - `tests/db/parent-controls.repository.test.ts` (aplica a 0263; Postgres real);
  - Core `parent-controls`.

## Instrução mediada no encontro ao vivo (proposta Família, Etapa 4, 05/12/2026)

Decisão preservada 4.
- **A regra:** a parte da aula que a professora abriu (`open-section`) num encontro `live`/`ended`,
  com a criança ADMITIDA na sala (a marca depois de ela entrar), dispensa o VÍDEO daquela parte.
  - O requisito aparece completo com "Explicação feita pela professora no encontro".
  - Nunca inventa segundos assistidos.
  - Quiz, construção, objetivos e certificado continuam exigidos.
  - Presença sozinha não conclui nada.
- **Leitura:** `readLiveMediatedSections` (`live-mediation-store.ts`), dentro da transação do leitor
  de fatos (`learning-section-facts.reader.ts`), só em curso `live` ainda não concluído; vira
  `facts.mediatedSectionIds`.
- **Uso:**
  - `calculateSectionProgress` passa `mediatedBlockIds` por parte;
  - `learningLessonRequirements` faz o mesmo no formato antigo;
  - o Core (`lessonCompletionRequirements`) só troca a trava de vídeo.
- **Curso GRAVADO como fonte de turma (em andamento, 08/12/2026):** decisões dela (07/12): a equipe
  marca no Admin; a família ganha só as aulas dos encontros, nunca o curso inteiro; a parte aberta
  pelo educador conta como vista (quiz e construção seguem exigidos).
  - Parte 1 (feita): marcação `metadata.liveCohortEligible` (Core `recordedCourseLiveCohortEligible`
    e `cohortCourseSource` em `core/course/modality`), sem migration. Só no gravado: ausente preserva,
    virar ao vivo apaga, e desmarcar com turma do curso dá 409 `COURSE_COHORT_SOURCE_LOCKED` sob a
    mesma trava da troca de modalidade (`updateCourse`). `CourseView.liveCohortEligible`; caixa
    "Pode ser usado em turma ao vivo" no formulário do curso do Admin.
  - Parte 2 (feita): `createCohort` aceita o gravado marcado (`LiveCourseRecord.cohortSource`).
    Cada intervalo do `schedule` diz a aula (`lessonId`): subconjunto das publicadas, em ordem
    crescente do curso, sem repetir, até 24 (`cohortEncounterLessons`). No ao vivo segue uma data por
    aula publicada (`lessonId` ausente ou igual à da posição). A turma guarda `courseSource:
    'recorded'` (ausente = ao vivo) e o repositório confere a origem de novo sob a trava do curso
    (`createCohort` em `live.repository.ts`; recados "não é mais ao vivo" / "não pode mais ter
    turma"). ⚠️ Bun: `expect(promessa).rejects` com esse `LiveConflictError` travou o teste de banco;
    use `.catch((e) => e)`.
  - Parte 3 (feita): acesso. Sem matrícula, o gravado marcado abre pela vaga com a régua do ao
    vivo: no caminho antigo (`CheckAccessService.requireRecordedCohortSeat`) a vaga basta, como no
    `assertLive`; no nativo (`LearningCourseAuthorization`/`LearningLessonAuthorization`) o
    `recorded.read` recusado cai na licença positiva E na vaga. Só as aulas dos encontros
    (`liveLessonIds`, `LIVE_LESSON_CLOSED` nas outras), entitlement virtual `virtualLiveSeat`, nada
    gravado. As aulas abrem pela data do encontro: o curso devolvido pela vaga vem com
    `sequentialLock: false`, e a tela da aula respeita (`sequenceSettled` em
    `LearnerLessonViewService.read`, que substituiu o `sequenceByAssignment` da escola).
  - Parte 4 (feita): instrução mediada. `learning-section-facts.reader.ts` lê as partes abertas
    pela professora em todo curso de turma (`cohortCourseSource` ≠ `null`, ainda não concluído); a
    ordem das partes cai no gravado marcado só quando a aula foi dada num encontro
    (`cohortSectionsFreeOrder`). A sala (start, admit, open-section) roda igual com a turma do
    gravado (`tests/db/live-mediation.test.ts`).
  - Parte 5 (feita): `listLiveCourses` passou a devolver os cursos DE TURMA (ao vivo e gravados
    marcados; a oficina da escola segue filtrando `modality === 'live'`). O resumo
    `LiveCourseSummary.cohortSource: 'recorded'` leva a origem ao Admin, que mostra "Curso gravado"
    e, no diálogo da turma, a lista "Aulas dos encontros" (os encontros saem na ordem do curso,
    cada um com o `lessonId`). O catálogo das famílias mostra a turma aberta dele como as outras.
  - Parte 6: a sala do Família/Kids não confere modalidade (a aula vem pela rota de sempre e a
    vaga decide). O projeto da sala (`learning-live-project.reader.ts`) passou a aceitar o curso de
    turma (`cohortCourseSource`), não só o ao vivo. ⚠️ A aula de curso gravado pode ter Estúdio com
    entrega (a régua `liveLessonCompletionIssues` só vale na publicação do ao vivo): na sala o projeto
    fica salvo sem entrega, e a parte com "envio em dia" se completa em casa, pela própria aula, que
    a vaga abre. ⚠️ No caminho nativo vale a régua do ao vivo: a vaga sozinha não abre sem licença
    positiva do curso. Falta conferir na staging com uma turma de verdade.
- **Testes:**
  - Core `lesson-requirements.test.ts`;
  - `tests/db/live-mediation.test.ts` (Postgres real, encontro de verdade).

## Ajuda no projeto com autoria registrada (proposta Família, Etapa 4, 05/12/2026)

Decisão preservada 13. Régua no Core (`live/workspace.ts`: `LiveAssistanceRecord`,
`liveAssistanceRecord`, `appendLiveAssistanceLog`, `liveRevisionWrittenWithHelp`).
- **O registro:** toda ajuda que chegou a acontecer (aceita pela criança) fica no histórico
  durável do projeto, `live_workspaces.assistance_log` (migration gerada `0262_hot_king_cobra`, só
  a coluna; as 50 mais recentes).
  - Guarda quem operou, quando pediu e quando foi aceita.
  - Guarda as versões `(fromRevision, toRevision]` escritas pela professora.
  - Guarda como terminou: `returned`, `revoked` (a criança retomou), `canceled` (a professora
    encerrou) ou `replaced` (outro aparelho assumiu).
  - Pedido recusado antes de aceitar não entra.
- **Onde é gravado:** `LiveWorkspaceService.endAssistance`, antes de limpar `assistance`, nos
  quatro fins. O aceite grava `acceptedAt`.
- **Para que serve:** `liveRevisionWrittenWithHelp(log, versão)` diz se uma versão foi escrita
  pela professora. Essas versões nunca viram autoria da criança, e receber ajuda não é penalidade.
- **Visibilidade:** o histórico sai na vista do projeto (`assistanceLog`), para a criança e para a
  equipe da turma.
- **Testes:**
  - `tests/unit/live-workspace.test.ts` (ida e volta e recusa);
  - `tests/db/live-workspace.repository.test.ts` (Postgres real; o `prepareLiveTestSchema` acrescenta
    a coluna).

## Educadora com escopo por oficina (proposta Família, Etapa 4, 05/12/2026)

Decisões preservadas 11 e 13. Régua no Core (`live/educator-scope.ts`). Sem migration: o escopo
mora no `document` da turma (`LiveCohort.educatorScopes`).
- **Ações e vigência:** cada pessoa da turma tem `conduct`, `assist` e/ou `review_recording` e
  `validUntil`. Professora, tutora e monitora são só rótulos. Quem está na turma sem escopo faz tudo
  (turma de antes).
- **Educadora fora da equipe interna:** `LiveActor.educator` (papel `professor`, sem `staff`).
  - Entra na sala da turma como professora quando tem escopo vigente (`contextFor`).
  - O roster, o plano e as inscrições seguem `seesRoster`.
  - Nunca vira `staff` nem edita curso.
- **Cada ação confere o escopo:**
  - `control` exige `conduct`;
  - o pedido de ajuda no projeto (`LiveWorkspaceService.requestAssistance`) exige `assist`;
  - a gravação (`assertRecordingManager`) exige `review_recording`, ou administração.
- **Mudança:** `PATCH /members/admin/live/cohorts/:id {educatorScopes|null}`, só da administração.
  - Validada por `liveEducatorScopesIssue`: só quem está na turma, ao menos uma ação e alguém que
    conduza.
  - Auditada como `cohort.educator-scopes-changed`.
  - Chama `onPermissionsChanged` de cada encontro: a revogação corta a mídia na hora.
  - `null` volta ao padrão.
- **Gateway:** as rotas de ajuda, cursor, gravação e reposição aceitam também o papel
  `professor`, porque o members confere o escopo. `/members/live/*` já era de qualquer conta ativa.
- **Admin:**
  - `TEACHER_ROLES` inclui `professor`;
  - Editar turma › "O que cada pessoa faz nesta turma" (`educator-scopes-fields.tsx`);
  - os BFFs `/api/live` e `/api/admin/live` aceitam a professora.
- **Testes:**
  - `tests/unit/live-educator-scope.test.ts`;
  - o bloco "escopo da educadora" em `tests/unit/live-workspace.test.ts`;
  - Core `live-educator-scope.test.ts`;
  - Admin `live-teachers.test.ts`;
  - gateway `config.test.ts`.

## Vaga da oficina vendida: reservada na compra, confirmada no pagamento (Etapa 4, 05/12/2026)

Decisões preservadas 8, 10 e 21. Régua no Core (`live/seat-hold.ts`). Migration gerada
`0261_watery_lightspeed`: o CHECK de `live_enrollments.status` aceita `held` e `released`, e o
índice único `live_enrollments_hold_operation_uq` fixa uma reserva por operação de cotação.
- **Reservar:** `LiveService.holdSeat`, pela rota interna `POST /members/internal/commerce/workshop-holds`
  (só o funil: token de entrega + consumer `funnel`; mesma autenticação das `/fulfillments`).
  - Sob a trava da turma, cria a vaga `held` com `hold.expiresAt` (5 min a 24 h; padrão 30 min),
    origem `purchase` e sem acesso.
  - Repetir a operação devolve a mesma reserva.
  - Recusa turma fechada, turma completa, criança já com vaga e encontros já começados.
  - O perfil passa por `assertOwnership` da conta: o pagador escolhe só os próprios filhos.
  - `POST …/workshop-holds/:id/release {operationId}` desfaz.
- **Lotação:** `liveOccupiedSeats` conta as confirmadas mais as reservas que ainda não venceram.
  Vale também para o `enroll` da equipe.
- **Confirmar:** o funil entrega o componente pago em `/fulfillments`; `WorkshopTicketFulfillment`
  (quando `duration.kind = 'workshop_occurrences'`) chama `confirmPurchasedSeat` sob a trava da
  turma.
  - **Componente válido:** a vaga em `official_workshop_participation.participantId`, uma por
    encontro comprado, `offeringId` = a turma.
  - **Reserva vigente, ou vencida com lugar livre:** a vaga vira `active`, com `purchase`
    (pedido, componente, operação, prazos).
  - **Acesso do ingresso:** grants só dos encontros comprados, até `continuationEndsAt` da compra
    (decisão 10, sem assinatura).
  - **Reentrega da mesma operação:** o mesmo recibo.
  - **Vão para `needs_review` com o motivo, sem gravar nada** (fila de atenção do funil):
    - outra compra sobre a mesma vaga;
    - reserva vencida com a turma cheia;
    - perfil diferente;
    - encontro de fora.
  - Recibo `completed` com a fonte `purchase` e os ids dos grants.
- **Expiração:** `reconcileDeadlines` roda `releaseExpiredHolds` no máximo 1×/min
  (`cohortsWithExpiredHolds`): `held` vencida vira `released`. Vencida já não ocupava lugar.
- **Ainda não:** formação mínima e cancelamento.
- **Testes:**
  - `tests/unit/live-seat-hold.test.ts`;
  - `tests/db/live-seat-hold.test.ts` (Postgres real; o `prepareLiveTestSchema` aplica a 0261 uma
    vez).

## Venda do ingresso da oficina oficial (proposta Família, Etapa 4, 05/12/2026)

A oferta oficial mora na TURMA (proposta técnica 08, seções 10 e 11), não no Catalog: o Catalog
não cota `workshop_participation`. Régua no Core (`live/workshop-sale.ts`). Sem migration (fica no
`document` da turma).
- **Preço:** `cohort.sale = {occurrencePriceCents}` (R$ 1,00 a R$ 10.000,00, `liveCohortSaleIssue`),
  definido pela equipe no Admin ("Venda às famílias" na criação e nas configurações da turma);
  `null` tira da venda. Mudar é auditado (`cohort.sale-changed`). Sem tabela inventada.
- **Ingresso:** `liveTicketPrice` = todos os encontros da turma, rateio igual por encontro,
  `preparationStartsAt` = a compra, continuar até 30 dias e consultar/exportar até 90 dias depois
  do último encontro (no fuso da turma). `liveTicketTermsText` é o texto aceito (o hash vai no
  pedido; mudou o texto, suba `LIVE_TICKET_TERMS_VERSION`). Assinar o pacote não compra vaga (D06).
- **Reserva:** `holdSeat` recusa turma sem `sale` ("Esta turma não está à venda.") e devolve
  `timeZone` e `occurrencePriceCents` para o funil montar o pedido.
- **Vitrine da família:** `catalog(…, 'parents')` devolve `offers` (`LiveCohortOffer`): turmas
  `open`, com `sale`, curso publicado e algum encontro ainda por começar, com os encontros, o preço
  e `full` (as reservas em andamento contam). Fica FORA de `sessions`, que é a agenda de quem tem
  vaga. Aluno e Admin não recebem `offers`.
- **Testes:** `tests/unit/live-cohort-offers.test.ts`, `live-seat-hold.test.ts` (unit e db) e o
  Core `live-workshop-sale.test.ts`.

## Turma exclusiva com convidados de outras famílias (proposta Família, Etapa 4, 05/12/2026)

- **Troca excepcional depois do início (07/12/2026, decisão da direção):** `recoverGroupSlot`
  (`POST /members/admin/live/cohorts/:id/group/slots/:slotId/recover`, só a administração,
  auditada também no gateway). Exige o motivo (10 a 500 caracteres, Core
  `liveGroupRecoveryReasonIssue`), gravado em `group.recoveries` com quem e quando. A criança sai
  como na liberação, e o lugar ganha `reopenedUntil` = o começo do encontro seguinte: o comprador
  convida e a família aceita até lá (Core `liveGroupInvitationDeadline`); ocupado, volta à regra de
  sempre. Antes do início quem libera é o comprador; sem encontro pela frente, recusa. O texto da
  turma exclusiva cita a exceção (`oficina-turma-exclusiva-2026-12-v2`). Admin: o painel "Turma
  exclusiva" no editor da turma (`oficinas/group-slots.tsx`); Família: o lugar reaberto mostra o
  convite. Teste: `tests/unit/live-group-booking.test.ts`.

**Desistência no prazo (06/12/2026, CDC art. 49, decisão da direção):** `withdrawGroupBooking`
(`POST /members/internal/commerce/workshop-groups/:cohortId/withdraw`, só o funil) libera a turma
inteira em até 7 dias do pagamento e antes do primeiro encontro (régua `liveGroupWithdrawalIssue`
no Core): todos os lugares se esvaziam (`emptyGroupSlot`: convite, vaga, acesso e sala), o grupo
vira `withdrawn` com a marca `withdrawal`, a turma volta à venda e `onPermissionsChanged` roda em
cada encontro. Repetir devolve o mesmo resultado; outra compra, prazo vencido ou turma começada
respondem `refused` com a frase (sempre 200). A devolução do dinheiro é do funil. `groupsOfBuyer`
traz `withdrawUntil` (o prazo, ou `null`) e lista também as turmas desistidas.

Decisão preservada 9; proposta técnica 08. Régua no Core (`live/group-booking.ts`); o segredo do
convite e o hash ficam no members (`domain/live/group-invitation.ts`, `node:crypto` não entra no
índice do Core, que vai ao navegador). Sem migration: o grupo mora em `cohort.group` e a vaga do
convidado é `live_enrollments` com `source: 'group'` e `groupSlotId`.
- **Preço:** `sale.groupOccurrencePriceCents` (opcional, mesma régua; `liveCohortSaleOf` guarda só o
  que existe). Sem ele a turma não é vendida inteira.
- **Reserva** (`holdGroup`, S2S `POST /members/internal/commerce/workshop-groups`): turma aberta,
  com preço de grupo, NENHUM lugar tomado e antes do primeiro encontro. Cria o grupo `held` com um
  slot por vaga da turma. A mesma operação devolve a mesma reserva. Enquanto vale (ou depois de
  pago), `occupiedSeats` = a lotação: vaga avulsa, outro grupo e matrícula manual recusam, e a
  vitrine mostra a turma cheia; confirmada, ela sai da vitrine. `releaseGroupHold`
  (`…/workshop-groups/:cohortId/release`) desfaz; a varredura (`cohortsWithExpiredHolds`, que
  também lê `document->'group'`) libera a vencida.
- **Pagamento:** `WorkshopTicketFulfillment` com um recurso `official_workshop_group` →
  `confirmGroupBooking` (todos os encontros da turma). Reentrega da mesma operação = o mesmo
  resultado; outra compra, encontros incompletos ou atraso com a turma já tomada = `needs_review`.
  Recibo `completed` sem grants: as vagas nascem dos convites.
- **Comprador** (rotas dos pais, `/members/parents/live/…`, conta adulta própria):
  `GET groups` (`groupsOfBuyer`: as turmas confirmadas dele, com `empty`/`invited`/`accepted` por
  slot, sem nome nem perfil da criança), `POST groups/:id/slots/:slotId/invite` (link novo de uso
  único até o primeiro encontro, no máximo 14 dias; o anterior deixa de valer) e
  `…/release` (antes do início: o convite cai e a vaga aceita é retirada, com os grants; sem
  devolução). Depois do início, convidar e liberar = 409.
- **Família convidada:** `POST invitations/preview` (a oficina e os encontros, sem o comprador) e
  `POST invitations/accept` com a PRÓPRIA criança: `parentAuthority.session` + `profile` (o
  responsável atual com autoridade sobre o perfil; na turma adulta, o próprio adulto), segredo
  conferido em tempo constante, convite não vencido e antes do início. Cria a vaga ativa com os
  grants até a continuidade da compra do grupo e consome o convite. O comprador não vira
  responsável e não vê a criança.
- **Testes:** `tests/unit/live-group-booking.test.ts`, o caso do grupo em `tests/db/live-seat-hold.test.ts`
  (Postgres real) e Core `live-group-booking.test.ts`.

## Evidência por vaga da oficina (proposta Família, Etapa 4, 05/12/2026)

Decisões preservadas 10 e 18. `liveEnrollmentEvidence` (Core `live/evidence.ts`): por vaga, os
encontros em que a criança esteve e as partes conduzidas com ela na sala. Vai em `evidence` só na
vitrine da família (o cartão do encontro mostra "Esteve no encontro"). A conclusão e o XP continuam
únicos por aula, curso e encontro: duas oficinas do mesmo curso não duplicam. Testes: Core
`live-evidence.test.ts` e o bloco da evidência em `tests/unit/live.service.test.ts`.

## Ajuda pedida numa oficina ao vivo (proposta Família, Etapa 4, 05/12/2026)

Decisão preservada 20 ("ajuda segue a origem").
- **Origem `workshop_occurrence`:** sai do `workshopUnavailable` e é conferida por
  `LiveService.workshopHelpOrigin(perfil, encontro)`, ligado como `workshops` em
  `createSupportRouting`.
  - Precisa de turma aberta, vaga ativa da criança e acesso atual ao encontro (grant não revogado
    e dentro da janela).
  - O educador é quem conduz o encontro, ou, na falta, a primeira professora da turma.
  - Sem vaga = `HELP_ORIGIN_INVALID`, sem gravar nada.
- **Rota:** mediador `platform_educator`, dono `platform`, motivo `origin_owner` e
  `help_routes.responsible_adult_id` = o educador. A conversa nasce com
  `contextType = 'workshop_occurrence'` e `contextRef` = o encontro.
- **Banco:** migration gerada `0260_windy_steve_rogers` (valor novo no enum
  `teacher_thread_context`). ⚠️ Colide em número com a 0260 da Escola na `staging` local; quem
  publicou primeiro fica com o número.
- **Telas:**
  - Kids: a sala da oficina liga `helpRouting` com `helpOrigin` = o encontro (slot
    `occurrenceId`, só a criança, fora do replay);
  - rótulo "Oficina ao vivo" na Caixa da equipe, nos Recados do Kids e do Família e no resumo dos
    filhos.
- **Testes:**
  - `tests/unit/live-workshop-help-origin.test.ts`;
  - o caso "oficina ao vivo" em `tests/db/support-routing.test.ts`
    (`ACCESS_RIGHTS_TEST_DATABASE_URL`, Postgres 16 real com todas as migrations);
  - Kids: `lesson-sections.test.tsx`.

## Estado único de salvamento na sala (proposta Família, Etapa 4, 05/12/2026)

Decisão preservada 12. Régua no Core (`live/save-state.ts`).
- O batimento aceita `saveState` = `not-open | saving | saved | pending | offline | conflict`
  (`isLiveSaveState`; a rota valida os mesmos valores). Pendente, sem conexão e conflito são
  distintos e nunca contam como salvo. A transmissão não entra no estado.
- No member-shell, `live-workspace.tsx` guarda o estado explícito e não compara mais o texto do
  aviso. O relato vem de `liveReportedSaveState`: recuperação por conexão = `offline`, por troca
  de autoria = `conflict`. A sala reenvia o rascunho do aparelho ao voltar (`visibilitychange`,
  `online`, `pageshow`), sem depender de `beforeunload`.
- O cartão da professora usa `LIVE_SAVE_STATE_TEACHER_LABELS`.

## Plano de conteúdo por encontro (proposta Família, Etapa 4, 05/12/2026)

Decisão preservada 3. Régua no Core (`live/content-plan.ts`). Sem migration: o plano mora no
`document` da sessão (`LiveSession.contentPlan`).
- **O que o plano guarda:** a aula, a `structureRevision` de `lesson_structures` e as partes na
  ordem da publicação, cada uma `required` ou `enrichment`, com o título. É o mesmo padrão de
  fixação do manifesto da Jornada (`journey_executions`): revisão da estrutura, não cópia dos
  blocos.
- **`createCohort`:** fixa o plano de cada encontro pela porta `lessonSections`, que agora traz
  `structureRevision` e `sectionTitles`.
  - Sem `schedule[i].parts`, entram todas as partes, obrigatórias.
  - Recorte sem parte obrigatória, com parte de fora ou repetida = 400.
  - Aula fora do ar = 400.
- **A sala segue o plano:** `start`, `open-section` e o batimento usam as partes do plano
  (`sessionSections`), não a publicação de agora.
  - Parte fora do plano = 404, como antes.
  - Turma antiga sem plano segue a aula publicada (comportamento anterior).
- **Aula publicada de novo:**
  - a sala da professora recebe `contentPlanStale: true` (cache de 30 s das partes publicadas);
  - a criança nunca recebe o campo;
  - `GET /members/admin/live/sessions/:id/content-plan` (equipe da turma) devolve o plano, a aula
    de agora e `stale`.
- **Revisão explícita:** `POST …/content-plan {parts|null}`.
  - Só a administração; rota própria no gateway, auditada como `session.content-plan`.
  - Fixa a publicação de agora.
  - Recusa com o encontro em `lobby` ou `live` (409).
- **Reposição:** mantém o plano (é a mesma sessão).
- **Admin:** Oficinas › Plano do encontro (`content-plan-dialog.tsx`).
- **Família:** o cartão do encontro mostra as partes (`LiveContentPlanParts`).
- **Testes:**
  - `tests/unit/live-content-plan.test.ts` e o caso "a sala segue o plano fixado" em
    `tests/unit/live-course-cohorts.test.ts`;
  - `tests/db/live-course.repository.test.ts` (revisão e títulos, Postgres real).

## Turma ao vivo presencial e capacidade por modalidade (proposta Família, Etapa 4, 05/12/2026)

Sem migration: a modalidade mora no `document` jsonb da turma (`LiveCohort.deliveryMode`, regra no
Core `live/delivery.ts`). Decisões preservadas 1 e 7 da proposta.
- `createCohort` grava `deliveryMode` (ausente = `online_live`) e confere a capacidade pelo teto da
  modalidade (`liveCapacityIssue`: online 1–8, presencial 1–20); saiu o 1–8 fixo. O DTO aceita
  `deliveryMode` opcional e `capacity` até o maior teto; quem decide é o serviço. A modalidade não
  muda depois (o PATCH não a aceita).
- **Presencial** (`liveDeliveryUsesMedia` falso): `start` NÃO exige `LIVE_MEDIA_READY`;
  `mediaAccess` recusa (503 "Encontro presencial não tem transmissão.", vale para join/publish/
  subscribe da mídia); controles de voz e câmera (`ONSITE_REFUSED_CONTROLS`: speaking-mode, turnos,
  mãos, mute, travas) = 409; a sala devolve `mediaReady: false` e `canJoinMedia: false` mesmo com a
  mídia verificada; `OwnRecordingProvider.syncOccurrence` não cria gravação e o `command` de
  gravação responde 409 `RECORDING_ONSITE`. Partes, chat, admissão e o workspace seguem.
- Turma antiga sem o campo é online (era a única forma). Online sem mídia verificada continua
  recusando o início.
- As salas da criança e da professora no member-shell têm a versão presencial (CLAUDE.md de lá,
  "Sala ao vivo presencial"): só escondem o que este serviço já recusa.
- ⚠️ Ainda não feito: oferta, cotação e tela de compra do ingresso e turma exclusiva (a vaga
  `held → active` e o educador por escopo estão nas seções acima). (A gravação com
  autorização das famílias e o plano de conteúdo por encontro estão nas seções acima.)
- Testes: `tests/unit/live-delivery-mode.test.ts` e o bloco da Etapa 4 em
  `tests/integration/live.test.ts`.

## Medição agregada do Jogo de Treino (Etapa 3, 05/12/2026)

`ActivityMeasurementService` (`application/activity-attempts/activity-measurement.service.ts`,
composto no `activity-player.composition.ts`), regra pura `domain/activity-measurements/
measurements.ts` (`measurementCounters`) e `DrizzleActivityMeasurementRepository`.
- **Gravar**: ação `measurements` da rota genérica `POST /members/activity-attempts/:id/:action`.
  Passa pelo `ActivityAttemptService.get` (sessão de estudo, dona da tentativa, licença atual);
  cada etapa precisa ser da revisão fixada; rodada só em etapa `playtest` (400). Soma por
  (revisão, variante, etapa, dia de São Paulo, `after_completion` = tentativa concluída) com
  upsert aditivo. NUNCA grava perfil, tentativa ou família.
- **Ler**: `GET /members/admin/library-activities/:activityId/measurements` (equipe,
  `activityLibraryActor(headers, 'read')`), últimos 90 dias, com o número da revisão.
- **Banco**: migration gerada `0259_hot_thaddeus_ross` (só `activity_measurements`, PK, índice
  `(activity_id, day)` e CHECKs). ⚠️ Nova: precisa do `db:migrate` no preDeploy. Sem dado pessoal:
  a exclusão de conta não muda.
- Testes: `tests/unit/activity-measurements.test.ts` e `tests/db/activity-measurements.test.ts`
  (`ACCESS_RIGHTS_TEST_DATABASE_URL`, rodado num Postgres 16 local em 05/12/2026).

### Resultado agregado do simulado (17/12/2026, sem migration)

`GET /members/admin/library-activities/:activityId/assessment-results` (equipe, mesma guarda da
medição: `activityLibraryActor(headers, 'read')`), `ActivityAssessmentResultsService`
(`application/activity-attempts/activity-assessment-results.service.ts`, composto no
`activity-player.composition.ts`) e `DrizzleActivityAssessmentResultsRepository`. Lê as tentativas
`state = 'completed'` cuja variante é `interactionPolicy.mode = 'assessment'`, nas 50 revisões mais
novas com entrega e, em cada uma, as 2000 mais recentes por `completed_at`
(`ASSESSMENT_RESULTS_MAX_*` no port); de cada entrega, só a última `interactive_response` de cada
etapa (resultado, enviada, escolha e `support.readAloud`/`activeSeconds`; o texto livre não é lido).
As questões vêm uma vez por (revisão, variante) da revisão fixada e viram o mesmo
`ActivityAssessmentStepFact` do relatório da família (helper puro
`domain/activity-attempts/assessment-step-facts.ts`); o Core agrega por revisão
(`activityAssessmentResultsRevision`) e a resposta é `ActivityAssessmentResultsSchema` (sem perfil
nem tentativa). ⚠️ O recorte SQL das questões está duplicado do `assessmentReports`: mudou lá,
mude aqui. ⚠️ Sem índice em `activity_attempts(activity_id)`: a leitura varre as tentativas (painel
da equipe, prazo de 10 s, transação só leitura). Testes: `tests/unit/activity-assessment-results.test.ts`
e `tests/db/activity-assessment-results.test.ts` (opt-in).

### Correção coordenada da medição (05/12)

`ActivityAttemptService.readAuthorized` reutiliza a leitura literal do player e entrega
cap nominal + view apenas a consumidores internos. `get` continua devolvendo só view.
`record` leva a mesma cap ao INSERT: `withLearningStorageWrite`, locks de publicação,
sessão compartilhada/tentativa, ownership, prazo original, restrições imediatas e guarda
DB antes do commit. Nenhum HTTP sob lock. Falha na gravação não expõe query privada.
A fase vem de cada item; true exige tentativa concluída e false admite lote anterior
atrasado. O contador anônimo não decide acesso, conclusão, XP ou certificado.

SUM dos90dias é texto PostgreSQL decodificado em inteiro seguro não negativo, validado
pelo contrato; não usar castint32, clamp ou zero em erro. `timeReports` conta fatias,
não visitas. A tela usa o tempo total visível. Não existe dedupe por criança/batch novo,
nem retentativa automática; a telemetria é declarada/best effort.0259 permanece intacta.
PG6/27 qualifica rollback antes do INSERT e em trigger diferido e soma2,4bilhões;
a fonte Auth do harness é sintética. Reutilizado lock canônico de retirada, sem nova
prova concorrente de retirada nesta rodada. Nenhum banco/cliente de produção usado.

## Ficha da atividade no catálogo (Etapa 3, 05/12/2026)

Sem migration: a ficha mora no `content` jsonb da revisão (regra no Core, `activity-library/record.ts`).
O leitor do catálogo (`activity-catalogue.reader.ts`, `activities`) seleciona
`r.content->'record'->'levels'` e devolve `levels` (ou `null` na revisão sem ficha) em cada item;
o conteúdo da criança e o guia vêm das projeções do Core sem mudança no serviço. Nenhuma regra de
acesso lê o nível: ele só orienta a escolha.


## "Experimentar como adulto": a demonstração do responsável (proposta Família, Etapa 3, 05/12/2026)

O responsável abre e guarda a SUA demonstração de uma atividade da biblioteca de um filho
(`ActivityDemoService`, `application/activity-guidance/activity-demo.service.ts`, composto no
`activity-player.composition.ts`). A demonstração é um agregado próprio
(`domain/activity-demos/demo.ts`, porta `activity-demos.port.ts`, `DrizzleActivityDemoRepository`):
NUNCA cria tentativa, evidência, conclusão, XP nem registro em nome da criança.
- **Régua única** (`GuardianActivityAccess`, extraída para o guia, a sugestão e a demonstração):
  `organize_activities` no Auth, cobertura ATUAL da licença da biblioteca para aquele filho e a
  revisão vigente com versão `home`. Só a variante `home` e só o material `learner`.
- **Uma demonstração por (conta, revisão, variante)** (`demoIdFor`, único
  `activity_guardian_demos_target_uq`): abrir de novo devolve a mesma. Reabrir depois que a revisão
  deixou de ser a vigente segue, com `revisionCurrent: false` (retirada por `safety` bloqueia).
- **Projeto**: a mesma regra da tentativa da criança, extraída para
  `domain/activity-attempts/project-source.ts` (`resolveProjectSource`, `projectStepOf`,
  `latestRevisionOf`, `citedLearnerMaterial`), com o dono trocado. Chave
  `activityDemoProjectKey` (`activity-demos/<demo>/<etapa>/<sha>.json`, do Core); a escrita usa o
  ledger do responsável (`inGuardianOperation`): mesma operação repete, revisão velha = 409
  `ATTEMPT_PROJECT_CONFLICT`. Demonstração de outra conta = 404 `ACTIVITY_DEMO_NOT_FOUND`.
- **Rotas** (`activity-guidance.routes.ts`, `resolveParentActor`): `POST
  /members/parents/children/:profileId/activity-demos`, `GET …/activity-demos/:demoId`, `GET|POST
  …/:demoId/projects/:stepId`, `GET …/:demoId/projects/:stepId/key/:sha256` e `GET
  …/:demoId/materials/:materialId`. Sem DELETE.
- **Banco**: migration gerada `0255_sharp_drax` (só `activity_guardian_demos` e
  `activity_guardian_demo_revisions`, CHECKs, únicos e FK `restrict`). ⚠️ Nova: precisa do
  `db:migrate` no preDeploy antes das telas.
- **Exclusão de conta**: a purga legada (`user-data-purge.repository.ts`) e a remoção V2
  (`adult-removal-peer.repository.ts`) apagam as revisões e as demonstrações da conta. ⚠️ Os
  objetos do R2 privado (`activity-demos/…`) não têm prefixo por conta e ficam órfãos, como os das
  tentativas: limpeza pendente.
- Teste: `tests/db/activity-guardian-demos.test.ts` (Postgres real,
  `ACCESS_RIGHTS_TEST_DATABASE_URL`).

## Bibliotecas no Família: catálogo, guia e sugestões (proposta Família, Etapa 3, 05/12/2026)

`ActivityGuidanceService` (`application/activity-guidance/`), composto no
`activity-player.composition.ts`; rotas em `interfaces/http/routes/activity-guidance.routes.ts`.
- **Responsável** (`resolveParentActor`, os dois portadores): `GET
  /members/parents/children/:profileId/activity-libraries` (`?libraryId=` = as atividades; a página
  da dupla com um perfil só, `guardian-catalogue.ts` extraído do `SharedLearningService`), `GET
  …/activity-libraries/:libraryId/activities/:activityId/guide` (`toActivityMediationGuide` do Core:
  só variantes `home`, nunca solução, projeto base nem regra), `GET|POST …/activity-suggestions` e
  `POST …/activity-suggestions/:suggestionId/withdraw`. Catálogo, guia e sugestão conferem
  `organize_activities` no Auth e a cobertura atual da licença (P1-03); a lista confere
  `read_progress`. Sem biblioteca coberta = recusa; sem versão para casa = recusa.
- **Sugerir**: só a revisão VIGENTE, não retirada, com versão `home` (e a variante pedida, se
  houver). Uma aberta por criança e atividade (índice único parcial): sugerir de novo devolve a que
  existe. Escrita pela operação do responsável da dupla (`inGuardianOperation`, ampliada para o
  ledger `suggestion.create|withdraw`): mesmo `operationId` repete; outro pedido com ele = 409.
  Retirar vale para qualquer responsável do filho e repetir não muda nada; sugestão de outro perfil
  = 404 `ACTIVITY_SUGGESTION_NOT_FOUND`. O andamento (`not_started|in_progress|completed`) é lido
  das tentativas da criança, nunca gravado; `mine` separa quem sugeriu sem expor o outro adulto.
- **Criança**: `GET /members/activity-suggestions/mine` ("Para fazer"): só abertas cuja biblioteca
  a licença atual cobre (`readLicense`, extraído do `ActivityAttemptService`), apontando para a
  revisão vigente; atividade retirada some; sem quem sugeriu.
- **Banco**: migration gerada `0254_giant_expediter` (só `activity_suggestions`, CHECKs, índice
  único parcial `(profile_id, activity_id) where state = 'open'` e índice por perfil). ⚠️ É nova:
  precisa do `db:migrate` no preDeploy antes das telas.
- Testes: `tests/db/activity-suggestions.test.ts` (Postgres real,
  `ACCESS_RIGHTS_TEST_DATABASE_URL`; rodado em 05/12/2026) e o harness
  `tests/support/activity-player-harness.ts`.


## Criança extra na mensalidade: renova com a base (proposta Família, 04/12/2026)

Sem rota nova: a cada período novo da base mensal que a família paga com a extra na mensalidade,
o funil entrega a extra de novo como a GERAÇÃO seguinte da mesma fonte
(`purchaseSourceId(pedido, componente)`), com o componente derivado do Core
`riderCycleComponent` (período novo, versão da base depois da renovação, preço cheio aceito). As
guardas de sempre valem: base confirmada na versão pedida, período da base terminando junto, teto
de extras (o período anterior termina onde o novo começa e não conta), `current.version ===
generation - 1`. A criança escolhida na compra continua na vaga (só a geração 1 aloca). A base
precisa ser entregue ANTES: sem o período novo da base a resposta é `needs_review`, que não fica no
ledger (a mesma operação pode ser repetida depois). Teste: "a extra na mensalidade renova com a
base" em `tests/db/commerce-fulfillment.test.ts` (rodado no Postgres 16 local em 04/12/2026).

## Saída antecipada do anual: encerrar por componente (proposta Família, 04/12/2026)

`POST /members/internal/commerce/license-early-ends` (só o funil, `LicenseEarlyEndCommandSchema`)
→ `endLicenseEarly` no repositório de entrega. Encerra NA DATA a fonte comprada do componente
(`purchase_source_periods.period_ends_at` = saída e grants limitados pelo mesmo corte de
`capSourceAtPaidEnd`, rótulo `purchase-early-end-source`) e devolve, por fonte, o período
ORIGINAL comprado (`purchasedStart`/`purchasedEnd`), que é a base da memória de cálculo no
funil. A base também encerra as extras vigentes ligadas a ela (`baseSourceId`); a extra sozinha
não toca a base. Saída retroativa (mais de 5 min no passado) é recusada; assinatura mensal e
nada vigente na data respondem `not_active` (o mensal só não renova). Recibo idempotente pela
operação (`purchase-license-early-end-v1`). Limite conhecido: uma renovação já paga que começa
depois não é encerrada aqui (o funil recusa a saída nesse caso).

## Cursos avulsos dos adultos: a origem do crédito do curso (proposta Família, 04/12/2026)

`POST /members/internal/commerce/standalone-courses` (`commerce-fulfillment.routes.ts`, a mesma
guarda das rotas da entrega: só o funil pelo Gateway, credencial da entrega, sem identidade do
navegador). Corpo `StandaloneCoursePurchasesRequestSchema` do Core (`{accountIds}`, 1 ou 2 contas:
os adultos confirmados da família, que o funil já conferiu no Auth). `StandaloneCoursePurchasesService`
devolve um item por conta e pagamento (`paymentId` = `source_id` da matrícula): o fim é o maior
entre as matrículas do pagamento e `null` se alguma é vitalícia. O leitor SQL
(`DrizzleStandaloneCoursePurchaseReader`) só considera matrícula ATIVA em `now` (status e
`expires_at`), `source_kind = payment`, sem `subscription_id`, produto e acesso `course` e origem
que não começa com `institution:` (`left()`, nunca LIKE). Quem decide se o pagamento vira crédito
(quitado, não devolvido, não usado, dentro do acesso) é o Payments com a regra do Core
(`familyCourseCredit`); esta rota só lista candidatos. Sem o leitor composto, 503. Testes:
`tests/unit/standalone-course-purchases.service.test.ts`, o bloco do crédito em
`tests/commerce-fulfillment-routes.test.ts` e o SQL em `tests/db/standalone-course-purchases.test.ts`.

## Renovação do plano de 12 meses: entrega e cobertura (proposta Família, 04/12/2026)

- Cobertura (`family-commerce-coverage.repository.ts`, `currentPlanBase`): `base.renewed` = existe
  um período de base confirmado da mesma família começando no fim do atual (outra fonte). É o que
  fecha a janela de renovação na cotação.
- Entrega (`purchase-fulfillment.repository.ts`): componente com aquisição `renew_license` passa por
  `readRenewedFamilyBase` (trava a fonte renovada, confere o período que termina no início pedido e
  conta outros sucessores) e por `renewalReview` (`domain/commerce/purchase-delivery.ts`) antes do
  plano de entrega: só o plano principal renova, a fonte existe, na mesma versão e família, o início
  é o fim dela e não há outra renovação; qualquer falha vira `needs_review` com o motivo. A entrega
  grava o período [fim atual, fim + 12 meses] como uma base nova (o replay é idempotente).
- Testes: o bloco "renovação do plano de 12 meses" de `tests/unit/purchase-delivery-existing-base.test.ts`
  e o caso real de `tests/db/commerce-fulfillment.test.ts` (`ACCESS_RIGHTS_TEST_DATABASE_URL`).

## Cancelar o mensal a pedido: acesso até o fim pago (proposta Família, 04/12/2026)

`POST /members/internal/commerce/subscription-ends` (mesma guarda da entrega: funil pelo Gateway,
credencial exclusiva) recebe `SubscriptionEndCommand` (`{operationId, orderId, componentId}`, Core)
e devolve `SubscriptionEndReceipt` (`completed` com as fontes encurtadas, ou `not_delivered`).
`DrizzlePurchaseFulfillmentRepository.endSubscription`, numa transação: ledger da operação (o
mesmo comando repete o recibo; outro comando com a mesma operação = 409), trava a BASE e depois
cada criança extra ligada a ela (`purchase_source_periods.base_source_id`, por id) e, em cada uma,
`paidEndRevisionGrants` (domínio puro): nova versão da fonte com as mesmas concessões terminando
no fim PAGO (o maior `period_ends_at` da fonte), ids novos (`purchase-grant-paid-end`), concessão
que só começaria depois sai. Fonte sem período gravado, não confirmada ou já no fim pago fica
como está. Isso avança a versão da fonte.
- **Ciclo pago que chega depois do encerramento (MP-56, migration 0348).** O encerramento grava
  `purchase_subscription_ends` (a base, mesmo antes de ela chegar; nunca apagado). Depois do
  Payments a assinatura cancelada não cobra mais: toda notícia de ciclo que chega depois do
  encerramento é de dinheiro pago ANTES dele (reentrega fora de ordem). Essa entrega não confere
  mais a geração contra a versão da fonte (o encerramento já criou revisões próprias): grava o
  período pago e refaz a cobertura de TODOS os períodos pagos (`stoppedSubscriptionGrants`,
  domínio puro: carência entre ciclos, corte no maior fim pago, ids `purchase-grant-stopped`),
  publicando revisão só se mudar. Antes, o ciclo caía em conflito de versão (409, revisão no
  funil) e o mês pago se perdia; e o encerramento que chegava antes da base virava
  `not_delivered` e a carência voltava. Prova: `tests/db/hosting-lifecycle-order.test.ts` (todas
  as ordens e reentregas) e `tests/unit/purchase-delivery-stopped.test.ts`.
- Testes: o bloco "cancelar o mensal a pedido" em `tests/unit/purchase-delivery-existing-base.test.ts`
  e o caso "proposta Família: cancelar o mensal a pedido…" em `tests/db/commerce-fulfillment.test.ts`
  (rodado no Postgres 16 local em 04/12/2026). Os casos do mesmo arquivo que conferiam o fim do
  acesso por ciclo passaram a esperar fim pago + 7 dias (a carência); na carência o plano segue
  ativo, sem base para cotar criança extra.

## Carência de 7 dias no acesso da família (proposta Família, 04/12/2026)

`purchaseDeliveryPlan` (`domain/commerce/purchase-delivery.ts`): o grant de componente
`billing_cycle` termina em `familyGraceAccessEnd(fim pago)` (fim pago + 7 dias, Core), para a família
não perder nada enquanto a renovação recusada se regulariza. `purchase_source_periods` continua com
o fim PAGO (pró-rata, extras e renovação leem dele; `purchaseSourceTerm` não mudou). A criança
extra numa base vigente termina junto do acesso da base (`existingBaseTemplates`: nunca depois do
fim pago + carência). Teste: o bloco "proposta Família: carência de 7 dias após o fim pago" em
`tests/unit/purchase-delivery-existing-base.test.ts`.

## Oferta completa da Comunidade Kids nas bibliotecas (24/12/2026)

Nas famílias antigas, o Auth identifica a conta que sustenta o direito (`family_legacy`).
Na ausência de cobertura específica (`not_covered`), o player consulta uma vez por operação
a oferta mensal ou anual da Comunidade Kids dessa conta. A matrícula de todos os cursos Kids
e a oferta precisam coincidir no snapshot, estar vigentes e sem revogação. Vale igualmente para
concessão manual, pagamento e assinatura. Apenas o SKU ou a chave de cursos não basta.

A listagem, a ficha e o início e a retomada individuais usam a mesma prova. A chave de
abertura é específica da matrícula, perfil e biblioteca. Não gera licença adicional nem
prorrogação. No instante do vencimento, ou se revogada antes, a oferta deixa de valer inclusive
para tentativas abertas. O histórico continua guardado. Sem vencimento registrado, vale até
revogação. Outros direitos independentes conservam as próprias datas. A auditoria da consulta de
licença específica pode registrar `not_covered` antes da verificação da oferta completa.

Não se aplica a contas de instituição, duplas, nem substitui os controles do responsável,
a alocação por perfil ou a retirada de conteúdo. Antes da promoção, conferir com
`tests/db/activity-attempts.test.ts` e os fluxos do mapa no Kids.

## Catálogo digital da assinatura familiar (04/12/2026)

O pacote familiar emite um grant `{kind:'digital_catalog', audience:'family'}`
(`family-benefit-grants.ts`, ações de aprendizagem) em vez de um grant por curso ou biblioteca.
- Desde 24/12/2026, o fim da oferta encerra também a retomada de tentativas de biblioteca
  pelo catálogo digital. O recibo permanece, sem criar mais 30 ou 90 dias de acesso à atividade.
  A regra das criações próprias e de outras fontes independentes continua separada.
- `licenseCoverage` (decisão), a continuidade 30/90 (`work-continuity.ts`, que aceita o kind) e a
  cobertura comercial (`family-commerce-coverage.repository.ts`) casam pela regra do Core
  `grantResourceCovers`; os filtros SQL (`access-rights.repository.ts` e
  `native-own-course-reward-license.ts`) buscam `resourcesCovering(recurso)`. ⚠️ Leitor novo de
  `access_grants.resource` precisa do mesmo `or`, senão a assinatura não abre o curso.
- `activeFamilyPlan.includesDigitalCatalog` = algum grupo de plano com o grant do catálogo; o plano
  antigo (só jornada, jogo e ferramentas) responde false.
- Provado em Postgres 16 local descartável em 04/12/2026 (`ACCESS_RIGHTS_TEST_DATABASE_URL`):
  biblioteca publicada depois da compra conta como coberta, sem grant próprio.

## Período da base familiar e das crianças extras (proposta Família, 04/12/2026)

Migration gerada `0248_uneven_revanche` (só CREATE TABLE, FK e índice): `purchase_source_periods`,
PK `(source_kind='purchase', source_id, period_starts_at)`, FK para `access_grant_sources`,
`pricing_mode` (`one_time`|`subscription`), `base_source_id` + `additional_profiles` só na linha da
criança extra (CHECK), índice `(base_source_id, period_ends_at)`.
- **Escrita:** `DrizzlePurchaseFulfillmentRepository.fulfill`, na mesma transação da fonte, grava o
  período de `purchaseSourceTerm` (`domain/commerce/purchase-delivery.ts`): base = família como
  beneficiária, capacidade, jornada Kids e sem biblioteca; extra = `family_profile_extension` com
  pai no mesmo pedido (`base_source_id = purchaseSourceId(pedido, pai)`). `billing_cycle` →
  subscription; o resto → one_time. Mesmo início repetido com o mesmo conteúdo é idempotente;
  conteúdo diferente = `EntitlementConflictError`. A extra do mesmo pedido pode ser entregue antes
  da base (sem FK na base). Fontes anteriores à tabela não têm linha: a cotação recusa o extra até
  a renovação.
- **Leitura:** `family-commerce-coverage.repository.ts` (`currentPlanBase`, mesmo snapshot)
  devolve `activeFamilyPlan.base` com a única base de compra vigente (`start <= agora < fim`) e a
  soma das extras confirmadas ligadas a ela no período; nenhuma ou mais de uma base = `null`.
- **Criança extra numa base vigente** (pai `existing_family_license`, duração `co_termed`): o
  `fulfill` trava a fonte da BASE antes da própria (`readExistingFamilyBase`, sempre nessa ordem;
  duas extras da mesma base entram uma de cada vez) e lê no mesmo snapshot a versão, as concessões
  ativas, a linha de período que contém o início da extra e as extras já ligadas.
  `purchaseDeliveryPlan(command, base)` exige base confirmada na versão cotada, da mesma família,
  término igual ao fim do período da base e `extras + novas <= FAMILY_EXTRA_PROFILES_MAX` (3, do
  Core); senão `needs_review` com o motivo. Copia os recursos/ações da base válidos no início da
  extra até o fim pago, com `capacity = additionalProfiles`. O período grava `base_source_id` =
  `licenseId`. Base renovada entre a cotação e a entrega (outra versão) vai para revisão.
- Testes: os casos "proposta Família" no fim de `tests/db/commerce-fulfillment.test.ts`
  (`ACCESS_RIGHTS_TEST_DATABASE_URL`, rodados num Postgres 16 local descartável em 04/12/2026) e
  `tests/unit/purchase-delivery-existing-base.test.ts` (roda no CI).

## Minha lista (proposta Família 1.8) (04/12/2026)

Marcador PRIVADO de curso do aluno. Guardar NÃO matricula, não concede acesso, não toca progresso e
ninguém mais vê. Modelado na classificação nativa (`learning_course_ratings`), sem
`LearningCourseAuthorization` (essa exige direito de acesso): usa a identidade própria
(`LearningOwnIdentityService`) e a visibilidade do curso.
- **Tabela** `learning_saved_courses` (migration gerada `0240_material_legion`, só CREATE TABLE,
  FK e índice): PK `(subject_kind, subject_id, course_id)`, `creator_account_snapshot_id`, `saved_at`,
  FK do curso em cascata, CHECK de sujeito igual ao da classificação, índice
  `(subject_kind, subject_id, saved_at desc, course_id)`. Namespace por sujeito: adulto e perfil com
  UUID igual ficam separados.
- **Camadas:** porta `domain/ports/learning-saved-course-repository.port.ts`, regra pura
  `domain/learning/saved-course.ts` (`isSavedCourseVisible`: curso acessível e gravado; perfil de
  estudo só curso Kids para crianças; adulto nunca esse; sessão de responsável só `learner: parents`),
  `DrizzleLearningSavedCourseRepository` (`withLearningStorageRead/Write`; `save` trava o curso FOR
  SHARE e reconfere a visibilidade pelo espaço; `onConflictDoNothing` mantém o PRIMEIRO `saved_at`),
  `LearnerSavedCoursesService` (`application/learning`), composto em
  `learning-course-execution.composition.ts` como `courseExecution.saved`.
- **Rotas** (`members.routes.ts`, `private, no-store`): `GET /members/courses/saved` →
  `{courses:[{courseId,courseSlug,savedAt}]}` (mais novo primeiro, até `SAVED_COURSES_LIMIT` 200;
  lê até 1000 linhas e OMITE o curso que ficou invisível, sem apagar a linha);
  `PUT /members/courses/:slug/saved` (sem corpo) → `{saved:true,savedAt}`, idempotente;
  `DELETE` → `{saved:false}`, idempotente. Curso invisível ou inexistente = 404 (como a
  classificação). Suporte (`x-auth-impersonator-id`/modo readonly) e equipe (prévia ou papel de equipe
  em sessão regular) = 403; sem identidade = 401. Schemas em `@sistemazero/core/learning-identity`
  (`saved-course.ts`). ⚠️ A rota literal `/courses/saved` vem antes de `/courses/:slug`: um curso com
  slug literal `saved` ficaria sombreado no GET.
- **Ciclo de vida:** `adult-removal-peer.repository.ts` (passo `learning_saved_courses`, só
  `adult_account` exato) e `user-data-purge.repository.ts` (adulto) apagam as linhas. ⚠️ Linhas de
  `learner_profile` ainda não têm apagador, como os demais fatos nativos (classificação incluída): entra
  na remoção V2 do perfil. Não entra em histórico do Admin nem em indicadores (é marcador, não
  aprendizagem).
- Testes: `tests/unit/learner-saved-courses.service.test.ts`, `tests/integration/saved-courses.test.ts`
  (fake `tests/fakes/learning-saved-courses-in-memory.ts`) e o opt-in
  `tests/db/learning-saved-courses.test.ts` (`ACCESS_RIGHTS_TEST_DATABASE_URL`).

## Jornada única em implantação (04/12/2026)

A frente "Jornada única + Sistema Zero Escola" (`docs/implantacao/escola/README.md`) está
mudando a Jornada de duas cópias (Kids e `-adulto`) para uma autoria só, com fatos de aula
chaveados por sujeito (`subject_kind`), distribuição explícita por app e V1 + sombra
preservadas. Antes de mexer em autorização, leitores de aula, Jornada, gamificação ou cópia de
curso, ler o documento da frente e `docs/implantacao/admin-melhoria/jornada-compartilhada.md`.

## Publicação e leituras do Admin (revisão, 04/12/2026)

- `withEditorialPublicationInTransaction` mantém qualificação, efeito de conteúdo e fechamento
  do cartão na mesma transação. Publishers e metadados compartilham travas ordenadas por alvo;
  os avisos do serviço não autorizam a escrita. Não recriar fechamento tolerante após o commit.
  Remover autor invalida revisão final; trocar alvo invalida conferências anteriores.
- Saúde usa fatos nativos de download obrigatório da revisão atual, entre os mesmos concluintes,
  com binding imutável e namespace por sujeito. Sem marco de coleta comprovado, `downloadsSince`
  é nulo. Fonte de conversas em hold afeta somente dúvidas, com estado explícito.
- Trilhas também qualificam bindings e distinguem adulto/perfil de UUID igual. Dado sem
  classificação não vira contagem zero. Piso de privacidade protege grupos e complementos;
  número oculto pode ser maior que dez, portanto não rotulá-lo automaticamente como 'menos de dez'.
- `editorialTrackAudience` no Core define o destinatário: curso parental já cadastrado no Kids
  pode ser referenciado na trilha adulta. Nenhum curso, progresso ou direito é duplicado ou
  movido; cursos parentais continuam fora da vitrine infantil e oficinas ao vivo ficam separadas.
- Dúvidas das aulas usam paginação por segundo de vídeo, timestamp PostgreSQL com seis casas e
  ID, com nulos no fim. Preservar os microssegundos; não converter cursor via Date. A leitura
  exige a fonte canônica de conversas, e a UI oferece páginas anteriores/próximas.

## `adult_profiles.display_name` deixou de ser nome público (04/12/2026)

O nome público do adulto é o apelido do Auth (`adult_public_identities`, proposta Família). O Hub
não lê mais o `displayName` da jornada adulta (`/members/internal/adult-creator-state`: só
`publicEnabled` e as capacidades valem). A coluna e o `PUT /members/adult/profile` continuam por
compatibilidade até as telas do Família (1.8) passarem a gravar só no Auth; não acrescente novo
leitor de `display_name` como nome público.

## Responsável pelos dois portadores de sessão (04/12/2026)

A área dos responsáveis está saindo do Kids para o app Família, onde o adulto age com a sessão
REGULAR própria. `resolveParentActor` (`interfaces/http/parent-actor.ts`) lê o ator pela regra
única do core (`guardianSessionFromGatewayHeaders`, `@sistemazero/core/security`, a mesma do
Auth): a sessão adulta do Kids (`x-auth-kids-*`) OU a regular (`x-auth-regular-session-id`),
nunca as duas, nunca perfil, aluno, suporte (`x-auth-impersonator-id` ou
`x-auth-impersonation-mode`) ou desktop. O `sessionId` do `ParentProfileActor` é o id da família
de refresh nos dois casos, e o Auth (`guardian-authorization`) confere guarda, permissão e sessão
atuais: sessão regular sem guarda recebe 404, sem dado da criança.
- As três cópias inline (`family-access`, `family-profile-sources`, `scholarship` da família)
  passaram a chamar `resolveParentActor`. ⚠️ Rota nova da área dos pais chama `resolveParentActor`;
  não volte a comparar `x-auth-kids-context === 'parent'`.
- `ParentReportPrefsService` aceita só `sessionKind` `regular` (sempre `adult_account`); a rota já
  exigiu o portador. A sessão de estudo nunca configura o relatório.
- A aprendizagem adulta (`learning-*-request.ts`, `courseRequest`) usa só `own_regular_session`.
  **Camada 3b do corte (07/12/2026):** saíram o `parentSessionId`, o ator `parent_account` do
  download de material, o ator `own_parent` das criações de aula (`OwnParentLessonCreationOrigin`),
  o `OwnParentLearningContext` (ninguém o criava) e o `sessionKind 'parent'` (Core
  `LearningOwnReadAuthority`, live, cursos salvos). O header `x-auth-kids-context: parent` agora é
  recusado como qualquer contexto desconhecido (armazenamento nativo 401, prévia da equipe 403).
  A porta `OwnParentSessionAuthority` FICA: o Auth a responde com a sessão regular do responsável
  (live do responsável). As origens `own_parent_learning_v1`/`own_parent_lesson_creation_v1`
  ficam no Core e no CHECK de `subject_domain_origins` só para ler linhas antigas.
- Testes: `tests/parent-actor-carriers.test.ts` (matriz do ator, as três rotas e o 404 sem guarda).

## Player de atividades, dupla e Jornada (P1-11, 03/12/2026)

- Módulo próprio: `activity-player.composition.ts` (1 linha no `composition-root`), serviços em
  `application/activity-attempts`, `shared-learning` e `journey-executions`, repositório
  `activity-attempts.repository.ts`, rotas `activity-player.routes.ts`. Guia:
  `docs/implantacao/fase-1/player-atividades.md`.
- Tabelas novas em `schema.ts` (`activity_attempts`, `attempt_project_revisions`,
  `participation_evidence`, `activity_attempt_operations`, `shared_learning_*`,
  `journey_executions`) criadas pela migration gerada `0234_activity_player` (só as sete tabelas,
  FKs e índices delas). As correções de proveniência pedidas na revisão
  (`docs/implantacao/fase-1/revisao-entrega-p1-11-2026-12-03.md`) entram por migration nova,
  nunca editando a 0234.
- Toda ação confere a sessão de estudo e a licença atual (`LearnerAccessService.decide`); fora da
  licença, a continuidade 30/90 (`activity_attempt`). A biblioteca só premia na conclusão:
  a tentativa `completed` rende `activity_complete` (10 XP e 5 moedas, uma vez por atividade) na
  mesma transação (`awardCompletion`, trilhas por faixa G2); nenhuma outra ação dela premia.
- O Members não lê nem grava R2: autoriza e deriva a chave; o BFF grava/lê e confere o SHA-256.
- **Conferência automática (F3, 05/12/2026):** o `ruleRef` do critério `native_check` é
  `studio-objective:<id>` e aponta para um objetivo de `variant.studioObjectives` da revisão
  FIXADA na tentativa. `PinnedRevisionActivityRules` (`application/activity-attempts/
  studio-objective-rules.ts`, composto no `activity-player.composition.ts`) lê
  `pinnedRevision` e chama `resolveActivityStudioObjective` do Core; sem objetivo (revisão
  antiga, outro `ruleRef`, outra variante) = `null` = `technical_unavailable`. A conferência usa
  `SectionProgressionService.evaluateObjectives`, sem editar o arquivo. `RULE_REF_UNRESOLVED`
  (422) é a falta da prévia. ⚠️ Revisões publicadas antes com `ruleRef` fora da convenção ficam
  `technical_unavailable` até uma revisão nova. Teste: `tests/unit/activity-studio-objective-rules.test.ts`.

## Ajuda, recados e roteamento (P1-14, 02/12/2026)

Migration `0208_kind_angel`: `help_requests` (pedido da criança, `UNIQUE (profile_id,
operation_id)`, texto só enquanto `route_pending`/`delivering`), `help_routes` (uma rota por
conversa, ligada pelo id do recado, sem FK ao núcleo de recados) e `help_route_events` (só
acréscimos, `sequence` identity para ordem dentro do mesmo instante).
- `HelpRequestService` (`/members/help-requests`): sessão de estudo atestada, origem conferida
  (`LearningService.helpOrigin`; atividade pela P1-03), vínculos pelo claim `x-auth-institutions`
  conferido um a um em `/auth/internal/institution-links/check`, decisão `decideHelpRoute` do Core.
  Sem vínculo → recado do Sistema Zero; vínculo sem principal → `route_pending` só com a família.
- A criança é recusada no `section-help` antigo; adulto e cursos para pais seguem nele.
- Escrita pelo `TeacherThreadsService.studentPostByContext` (consumido): id de mensagem
  determinístico e lease curto do pedido, sem transação aberta durante a escrita (segurar a
  conexão enquanto o núcleo pede outra travava o pool); recado geral não duplica após queda. Ciclo de
  recuperação a cada 5 min (lock `30792292938117762`).
- Responsável: `/members/parents/children/:profileId/{conversations,help-requests}` com
  `communicate` atual no Auth (recusa = 404, queda = 503); só leitura, sem marcar lido.
- Equipe: `/members/admin/teacher-threads/:id/route` (o parâmetro TEM de ser `:id`: o roteador
  recusa outro nome na mesma posição e derruba a composição) e `/members/admin/help-routing/summary`.
Guia: `docs/implantacao/fase-1/ajuda-recados-moderacao.md`.

## Biblioteca de atividades: autoria, publicação e venda (P1-10, 02/12/2026)

Diretório comercial selecionado: `POST /members/internal/activity-libraries/commercial-directory`
é privado, exige `INTERNAL_API_TOKEN` e `x-consumer-id: catalog`, sem ator humano nos headers.
Consulta `{by:'id'|'slug',values:[...]}` até100 referências explícitas, nunca inventário global.
Uma instrução SQL lê cabeçalho e existência de atividade vigente; `metadataVersion` é a versão
do cabeçalho, e o fingerprint cobre somente id/slug/título/versão. Publicação de atividade nova
não altera o fingerprint; retirar a última vigente suspende vendabilidade. Janela2s desde antes
da consulta, não renovada por espera. Não concede licença, não publica preço nem altera `/published`.

Migration `0206_milky_microbe`: `activity_libraries` (slug único e imutável, state, version,
curriculum_framework), `activity_library_operations` (ledger do `requestId`: ator, tipo,
impressão, resultado), `activities`, `activity_drafts`, `activity_draft_authors` (quem salvou:
base do `SELF_REVIEW`), `activity_previews`, `activity_materials` (sha256, público, licença),
`activity_editorial_reviews`, `activity_revisions` (imutáveis, `UNIQUE (activity_id, number)`) e
`activity_revision_withdrawals` (CHECK: `blocks_execution` só em `safety`).
- `DrizzleActivityLibraryRepository`: replay só do mesmo comando e ator; travas operação →
  biblioteca → atividade → rascunho. Publicar confere versão do rascunho, ponteiro vigente,
  prévia atual pelo hash e aprovação de outra pessoa da mesma prévia. Biblioteca só publica com
  atividade vigente (`LIBRARY_NOT_PUBLISHABLE`), e só ela responde id para a venda.
- `activity-library.composition.ts` (só variáveis existentes) → rotas da equipe
  `/members/admin/activity-*` e `/library-activities/:id/revisions` (equipe lê; escrita de
  `TEAM_ADMIN_ROLES` com sessão própria regular; `private, no-store`) e internas HMAC:
  `/members/internal/activity-libraries/materials/confirm` (consumidor `admin-bff`) e
  `/published` (consumidor `funnel`). A rota confere `x-consumer-id`.
- `ActivityLearnerService` está composto SEM rota (player é P1-11): decisão de acesso por pedido,
  revisão fixada, só variantes `home` e materiais `learner`; `safety` bloqueia.
- Entrega comercial (`purchase-fulfillment.repository.ts`) recusa concessão `activity_library` de
  biblioteca não publicada (FOR SHARE depois das travas do ledger); replay mantém o recibo.
- Testes: `tests/proposta/p1-10.test.ts` (SQL real, `ACCESS_RIGHTS_TEST_DATABASE_URL`),
  `tests/db/activity-library-delivery-lock.test.ts`, `tests/activity-library-routes.test.ts`.
  `tests/support/activity-library-fixture.ts` publica uma biblioteca pelo fluxo real (usada também
  pelo probe da P1-05). Guia: `docs/implantacao/fase-1/bibliotecas.md`.

### Manifestos editoriais V1 (08/12/2026)

- `ActivityManifestService` usa a porta `domain/activity-library/activity-manifest-repository.ts`;
  `DrizzleActivityManifestRepository` é composto em `activity-library.composition.ts`. Contratos,
  limites e conversores estão em `@sistemazero/core/activity-manifests` (puro, reutilizado no Admin).
  O arquivo pode representar biblioteca completa ou atividade individual, com chaves portáveis.
  V1 aceita somente conteúdo interativo inline, sem projetos, materiais ou configuração do Estúdio.
  Biblioteca mista recusa a exportação inteira e identifica a atividade não portátil; não omite itens.
- Rotas administrativas com sessão própria regular e `private, no-store`:
  `POST /members/admin/activity-manifests/preview` (TEAM_ROLES),
  `POST /members/admin/activity-manifests/apply` (TEAM_ADMIN_ROLES),
  `GET /members/admin/activity-libraries/:libraryId/manifest` e
  `GET /members/admin/library-activities/:activityId/manifest` (TEAM_ROLES).
  Corpo: manifesto até 2 MiB, comando até 2 MiB + 64 KiB, máximo 50 atividades. Cada conteúdo
  materializado deixa 4 KiB de margem no limite normal de 1 MiB do editor de rascunhos.
- Prévia/exportação usam transação `REPEATABLE READ READ ONLY`. A prévia compara conteúdo atual,
  última importação e arquivo: create/update/unchanged/conflict. Metadados da biblioteca também
  entram na comparação. Conflitos exigem keep/replace explícito; slug nunca escolhe implicitamente
  uma biblioteca existente. Biblioteca arquivada bloqueia; rascunho arquivado permite só keep.
  Atividade publicada sem rascunho pode criar um novo explicitamente; não há recibo com draftId
  inexistente. O aviso da prévia informa que mudar metadados de biblioteca já publicada muda o
  catálogo imediatamente, embora as revisões publicadas das atividades permaneçam iguais.
  Os conteúdos atuais usados na comparação têm orçamento agregado de 2 MiB. Acima dele,
  `currentContent:null` vem com motivo explícito para exportar o item antes de decidir; não
  significa conteúdo vazio e não altera o conteúdo que será aplicado.
- `0312_activity_manifests` (gerada por Drizzle) acrescenta somente vínculos editoriais:
  `activity_manifest_libraries` e `activity_manifest_activities`, com origem namespace/key,
  versão, hash da última importação e mapa estável de IDs de objetivos/critérios/variantes/etapas.
  A identidade é por biblioteca de destino. Não renomear chaves para atualizar um item existente.
  Exportação manual usa `sistema-zero.manual` e chaves prefixadas com UUID; GET não cria vínculo.
  Roundtrip na mesma biblioteca reconhece o item original. Nós criados depois no editor conservam
  seus UUIDs, inclusive etapas novas em variantes já importadas, sem aliases redundantes no mapa.
- Aplicação é uma transação com ledger `activity_library_operations` e operationId exclusivo.
  Mesmo comando/ator devolve o recibo original; reuso diferente é 409. Depois da trava de operação
  e origem, a ordem é biblioteca → atividade → rascunho (a mesma do saveDraft/publicação).
  O fingerprint cobre metadados, estado/versão, revisões vigentes, todos os rascunhos da biblioteca
  e versões de vínculos; alteração posterior à prévia exige nova conferência. Todas as decisões
  são validadas antes da primeira escrita. Falha no segundo item reverte o lote inteiro.
  Duas origens tentando criar o mesmo slug são resolvidas pela UNIQUE: o rollback da perdedora
  vira `ACTIVITY_MANIFEST_PREVIEW_STALE`, sem ocultar outras falhas SQL como conflito de slug.
- O resultado é rascunho normal editável; o importador entra em `activity_draft_authors`, mantendo
  os autores anteriores e o bloqueio `SELF_REVIEW`. Não publica, aprova, exclui itens ausentes,
  concede acesso, cria tentativa ou premia. Hash de conteúdo usa o mesmo `canonicalJson` da autoria
  normal. IDs de revisões e tentativas já fixadas continuam intactos.
- Erros: `ACTIVITY_MANIFEST_PREVIEW_STALE` (409), `ACTIVITY_MANIFEST_CONFLICT` (409),
  `ACTIVITY_MANIFEST_OPERATION_CONFLICT` (409), `ACTIVITY_MANIFEST_NOT_PORTABLE` (422 com issues).
  Rede/5xx exige repetir o comando idêntico com o mesmo operationId; prévia vencida pede nova
  conferência. Não trocar operação silenciosamente depois de resposta ambígua.
- Provas: `tests/db/activity-manifests.test.ts` (PostgreSQL real, migrations oficiais duas vezes,
  atomicidade, concorrência, roundtrip, publicação/tentativa fixada e recuperação sem draft),
  `tests/activity-manifests-routes.test.ts` (fronteira de acesso/erros). Rodar com
  `ACCESS_RIGHTS_TEST_DATABASE_URL` local descartável e `ACCESS_RIGHTS_TEST_REQUIRED=1`;
  teste pulado não qualifica o banco. Regressão: `tests/proposta/p1-10.test.ts` e
  `tests/db/activity-library-delivery-lock.test.ts`.

## A1+A2 etapa 2, área E0: seções e action-check nativos (02/12/2026)

Sujeito por requisição: createLearnerSubjectFactory (learner-subject.ts) sobre
createLearningStorageRequest, uma vez e fora de lock; deps.learnerSubject nas rotas
de aula e de membros. Sem fallback adulto/pagador/curso; suporte 403 com
LEARNING_SUPPORT_REFUSAL; equipe privilegiada = prévia (lê, não grava nem tranca).
LessonSectionGate(native, legacy) é o único gate de seção dos serviços; o ramo
legado ({legacy, privileged}) só serve S2S transitório (showcase-eligibility) e sai
em E8. SectionProgressionService.read NÃO grava mais; PlatformActionService saiu.
action-check exige {revision, operationId}; replay devolve o recibo, outro id na
mesma operação é 409. Contrato público preservado: bloco fora das partes abertas
(inclusive inexistente) 423; parte inexistente 404. Testes HTTP: fakes nativos em
tests/fakes/native-learning-in-memory.ts e withLearnerTestHeaders (helpers) que
completa x-internal-token (só sem internalToken próprio), status active, contexto
student para sessão de perfil e kids-session-id. Evidência nativa fica em
{perfil, criador histórico}, não no autorizador. Guia persistencia-sujeito.md.

## A1+A2 etapa 1: classificação dos fatos de aula antigos (02/12/2026)

0204_naive_sphinx (db:generate) cria só learning_history_plans/items/decisions/heads.
Sujeito físico = user_id das 11 fontes; decisão imutável por sujeito, head com CAS
replaces, nonce = id com replay só idêntico. Preview Auth learning-history-identities
(≤200, janela2s) propõe learner_only/adult_only; same_uuid/inativo/removal/cerca/
divergente = needs_review. Bloqueios por aula: already_bound, facts_changed,
course_mismatch, divergent_provenance. Aplicação: cerca contas → nonce → plano →
lockCanonicalLearnerProfile (gate confirmLearnerHistory, senão409
HISTORY_LEARNER_GATE_REQUIRED) ou creation-quota+cerca adulta → advisory sujeito →
item FOR UPDATE → head CAS → courses SHARE; binding + preenche só account_id NULL
de lesson_evidence/studio_submissions, hash antes/depois e segunda leitura após a
decisão. Writers antigos não tomam essas travas: a etapa 2 precisa retirá-los.
Lote: uma inspeção Auth POR ITEM (janela própria); ForbiddenError vira FORBIDDEN e
erro inesperado vira HISTORY_ITEM_FAILED + restantes not_attempted, sem perder os
gravados. Proposta ≤1000 aulas (lessonHistoryProposal); canônica excluída =
learner_conflict; cerca adulta da coorte num statement (unnest).
Rotas /members/admin/learning-history (requireAdmin, sessão regular, sem perfil/
suporte/desktop, no-store, decisions1MiB); DI learning-history.composition.ts só
com Auth configurado. Coverage é varredura completa na janela2s: pode dar503 em
escala. SQL10/91, HTTP5+serviço7+proposta2+journal3; revisão de 3075ad251 com RED/GREEN. Nenhuma rota de aluno mudou; staging
e etapa 2 com a coordenação. Guia docs/implantacao/fase-1/classificacao-aprendizagem.md.

## Members completo para o probe da P1-02 (02/12/2026, só teste)

tests/support/serve-members-for-p102.ts sobe createApplication real (banco openAccessRightsDatabase
+ publishKidsSeedForTest) ligado ao Auth do probe e imprime P102_MEMBERS_READY {port,databaseUrl};
SIGTERM/fim do stdin encerra e apaga o banco. Quem o roda é packages/auth/tests/proposta/p1-02.test.ts.
Env nova de loadEnv obrigatória em teste precisa entrar aqui, senão o probe da P1-02 reprova no CI.

## Cerca local adulta e captura coletiva (02/12/2026, aceite integrado pendente)

adult-namespace-lifecycle reúne cerca global e recibo terminal apenasadult_account.
Storage nativo, adult-profile.save e adult-journey.freezeGranted usam o predicado;
não aplicá-lo ao criador de learner_profile. Captura filtra encerrados antes da
paginação e toma SHARE dos recibos PRIMEIRO, sem conta por participante. Purga
toma ROW EXCLUSIVE dos recibos ANTES de conta/quota/dados. Inverter cria ciclo.
RED4/GREENpeer12/80, storage274/1220 e Jornada14/76; revisão independente limpa.
Outros046002/046003/A1+A2/P1-02 abertos; sem V2 ou purga remota homologada.

## Preflight do journal com linhagem comprovada (02/12/2026)

classifyJournal foi extraído literalmente para scripts/journal-state e continua
reexportado pelo CLI. journal-historical-lineage só reconhece tuplas exatas0059
original/carimbo corrigido e0091 retirada, com .raw/âncoras/hash/tamanho conferidos.
0091 antiga não substitui registro atual. Leitor journal-historical-facts mantém
journal e pg_catalog no mesmo RRreadonly/8s; information_schema não prova ausência
por filtrar privilégios. Comparar default inteiro, sem apagar parênteses. strict
preserva diagnóstico bruto, appliedKnown não ganha aplicações sintéticas.
Unit16/53 e SQL5/26: CLI real, role restrita, sentinelaZappy e195–202+migrate2x,
sem reexecutar0059 ou mudar journal real. DoisP2 corrigidos com RED2SQL/GREEN5/26;
re-review limpo. Docker/smoke incluem CLI/helpers/.raw. Tipos/imagem/operação real
ainda necessários. Gate0177 produção e gates de remoção/backfill permanecem.

## Dashboard local público composto (02/12/2026)

GetGuardianDashboardService e GET parents/children/:profileId/dashboard usam
Auth read_progress atual, mesmo snapshot do reader e prazo até projeção final.
ParentDashboardSchema omite origem/conta/SID/ator/prova; gamif ausente permanece
not_recorded, com currículo e recortes explícitos. Lookahead2001/501 entrega
2000/500 e informa limited; passedBefore recebe a fatia anterior. Wrappers
legados preservam saída, tópicos desempateIDs estável. SQL conjunto17/57,
HTTP7/61, BFFSSR12/89, revisão final limpa. Fonte pública local não concede
licença nem substitui cobertura/ranking/jogos. UI/corte/048003/P1-02 pendentes.

## Fatos locais do dashboard por guarda preparados (02/12/2026, sem DI/HTTP)

DrizzleGuardianDashboardReader usa withGuardianLearningRead e só executores do
mesmo tx. readKidsJourneySnapshot extraído, projeção KidsJourneyQueryService
reusada; getters de gamificação/skills/tópicos compartilhados com wrappers antigos.
learning-report-subjects particiona por binding histórico, recusa desconhecido e
proveniência divergente antes das somas; não classifica por courses.audience atual.
IDs qualificados filtram skills/tópicos antes do limite. Agregado ausente=null,
sem adulto fallback/registro XP fictício; entrega persiste no relatório após retag.
Numerador/denominador usam publishedLessonPredicate (joinmodules/semarquivados),
também corrigidos os dois contadores publicados legados. RED2/2 +GREEN15/40,
legadoSQL2/22, projeção10/45, revisão final limpa. Guia progresso-parental.md.
DTO público não pode serializar origem do agregado. Limites2000/500 herdados
precisam recorte explícito na apresentação. Ferramentas/cobertura/jogos/ranking,
dashboardUI/corte/048003 e P1-02 ainda pendentes.

## Progresso parental por guarda composto (02/12/2026)

GET /members/parents/children/:profileId/courses/:courseId/progress usa Auth
read_progress atual e DrizzleGuardianCourseProgressReader/withGuardianLearningRead.
Namespace infantil persistido, RRreadonly/proveniência/prazo até projeção, sem
licença presumida ou Study fictício. DI compartilha gateway de guarda com controles;
identidade parental extraída literalmente em parent-actor. DTO Core estrito com
perfil/curso, sem blocos/prova/origem/SID; query extra recusada na URL original,
pois normalização podia removê-la. SQL6/20, HTTP+controles17/85, review limpo.
Guia progresso-parental.md; dashboard/páginas/048003/A1+A2 ainda pendentes.

## Histórico Pinta: referência congelada na listagem

learning-evidence-store seleciona candidato project somente kindPinta e o
valida pelo Core/ForOwner antes de acrescentar pintaDocument ao resumo. Não
selecionar payload inteiro nem gerar download na lista. Se bloco foi apagado
(SET NULL), usar itemId do snapshot já validado e ainda conferir owner atual.
Campo intermediário nunca sai; inline, extra, versão inválida e owner/bloco
divergentes ficam sem referência. Detalhe autorizado preservado. SQL6/33,
RED do CI reproduzido e review independente limpo; sem migration/autorização
nova ou qualificação do restante da frente CT.

## P1-02: seleção paginada de fonte e janela D2 (01/12/2026)

Fonte familiar informativa inclui grant presente ou futuro, nunca vencido ou
de versão/beneficiário diferente. Elegibilidade no SQL ANTES de limit+1; cursor
kind:UUID preserva namespace. GET profile-sources recebe limit1..100 (default50)
e cursor; resposta page.limit/nextCursor, percorrer até null. Não antecipar uso
por mostrar fonte futura. D2 usa eco exato, clock antesRPC/futuro/recuo/prazo,
guard depois do reader+DTO; gateway recebe clock real na DI. Token da rota
configurado em todos os ambientes; private no-store nas recusas. SQL6/24 e
transporte4/37; revisão independente limpa. SemDDL/aceite de P1-02 inteira.
Guia ajustes-fontes-perfis.md; qualificação/deploy remotos ainda necessários.

## P1-05: entrega comercial atômica e cobertura financiada (01/12/2026)

`commerce.composition.ts` compõe PurchaseFulfillment, com o comando integral,
recibo histórico validado no ledger existente e uma TX por entrega/seleção.
Migration oficial0201 adiciona somente access_rights_operations.result JSONnullable.
Não reconstituir recibo a partir de versão/capacidade atuais. Replay precede
pendências; nonces diferentes não convertem o mesmo comando em outra compra.
Renovação conserva os intervalos pagos; só coalescer recurso/ações/política
iguais e períodos adjacentes/sobrepostos. Lacunas não pagas e revogação terminal
continuam preservadas. Alocações têm identidade da operação; reentrada conserva
o histórico ended. Perfis já ativos em uma lista não consomem outra vaga.
SQL dirigido78/351, revisão independente do delta limpa. Não fecha D1–D4,
financiamento/checkout inteiro/P1-05. Guia ajustes-entrega-comercial.md; promoção
do journal Members continua condicionada ao runbook de reconciliação.

## P1-02: fonte do propósito adulto preparada (01/12/2026)

AdultRemovalPurposeSource/domain/account-removal/purpose-source/gateway HTTP
preparadosSEM DI. SóAuthactualconfirmedledger+targetadult viaS2S: sourceframe
minimal/noSID-reason-childlist/correlation/hash/window<=2s/finalclock/frozenfacts.
HTTP/network/JSON/hash/future-expired-backwardclock falham503, nuncaabsenceougrant.
Confirmationnulléfactualausência, nãopermissão. Consumerfuturoexigeownjobdurável
operationId+purposeHash/políticaadultnamespace; nuncaORaccountcreator paraapagar
criança/UUIDigual. Sócomporapósconfirmarprodutorimplantado; Railwayaindad560,
semesteendpoint. Core+gateway20/104, AuthSQL252/1306/HTTP140/563/reviewlimpo;
semDDL/migration/MembersDI/worker/purga. HeldP102WIP/Gatewayintactos, P103outrafrente.
Guiafonte-proposito-remocao-adulta.md; P102/021001/consumidores/corteabertos.


## P1-02: consultas nativas dos broadcasts preparadas (01/12/2026)

SystemTeamBroadcastService/Repository list/detail usam ownstaffread Auth atual e
withSystemTeamConversationRead: RRreadonly/fence/timeout/prazo final. Confirmados
globais; drafts/cancelados sem confirmação só autor. Manage continua independente
porautor; isAuthor é fatoUI. Cursor SQLUTC6/UUID desc, destinatáriosUUID/status/
1..100, resumo e matchingRecipients antescursor/filtro. Count emlote semN+1,
regra compartilhada prévia/list/detail exige mensagem estável real/namespace/seq.
DTO sem prova/SID/custódia/origem/pagador. validateBroadcastRecord puro extraído
sem mudar worker. SQL288/1286 em2 arquivos (envios26/106; novos6/39), unit28/119
em10 arquivos (envios8/38; novos2/15), reviewindependente limpo. SemDDL/DI/rotas/
cron/cutover; P102/021001/journalgate e licença/roteamento/consumidores/V2/UX ainda
abertos. Guia `docs/implantacao/fase-1/consultas-envios-equipe.md`. Novos checks
remotos não são presumidos.


## P1-02: ledger e worker de broadcasts nativos preparados (01/12/2026)

SystemTeamBroadcastService/repositório obtêm autoridade própria/diretório e
fatos lifecycle antes de SQL. Migration oficial0197_cuddly_mysterio cria só
envio/destinatários, FK curto/índices próprios, sem alteração de tabela anterior.
Comando imutável/nonce completo, append <=50 sem teto total, prévia RRreadonly
com manifesto SQL, confirmação própria manage/CAS/30min. Worker confere propósito
confirmado real/manifesto sob contas→perfis/quota→ledger; grava conversa nativa
learner_profile/kids/profile +mensagem purpose própria+recibo atomicamente.
Fonte indisponível mantém pendência; terminal/custódia/origem cancela, sem
materialização. SID histórico não autoriza fonte atual; cercaA ou adultoUUIDigual
nãoapagamcriança. Replay não adota PK nem recria destino apagado. Read exige
mensagem estável e sequência infantil. SQL282/1247 (novos20/67), serviços/journal
26/104 (novos6/23), revisão independente inicial/delta limpa. SEM DI/rotas/cron:
política comercial de público, licença, roteamento, producersAuthimplantados,
consumidores/V2/UX/corte ainda necessários; P102/021001 abertos. Guia
`docs/implantacao/fase-1/envios-duraveis-equipe.md`. Promoção do journal Members
continua bloqueada pelo runbook próprio. Tipos/globais deste SHA no GitHub.


## P1-02: fonte de ciclo dos destinatários para worker preparada (01/12/2026)

ConversationDeliveryLifecycleSource/gateway/capture exige purpose/op/IDs atuais,
confereCore/eco/hashrequest+records/clock/lease/deepfreeze e503próprio, semfallback.
SemSID/pessoa/role/nome nosfatos; nãoéaprovação dejob ougrant. Futuro worker deve
validarpropósito confirmado real/lease/nonce/namespace/lifecycle soblocks antes
efeito; só lêAuthantesTX. GatewaySEM DI atéproducerAuthconfirmadoimplantado.
Core3/19/gateway5/16, regressão8files34/168, AuthSQL208/1009 HTTP137/536, review
independente limpo; semDDL/job/envio/materialização/cutover. Review031fixtures
dircorrigido:75e045 lanesGHTypesaprendizagem/identidade verdes46658085737,
interfacespendentes. P102/021001/broadcasts/V2/UX/corteabertos. Guia
ciclo-destinatarios-jobs.md.

## P1-02: consumidor do diretório atual preparado (01/12/2026, sem DI)

staff-recipient-directory gateway envia sórequest/tokenprivado, confereCoreSchema/
ator/SID/consulta/operadorread/hash/prazo, deepfreeze/cópia antesretorno. Captura
não renova janela por mutação e não aceita outra respostacoerente válida. Fonte
Authreal compõeproducer; confirmá-loSUCCESS antesDI. Perfil não dependecreator
loginativo, origemnãoéguardião/pagador; nomeprivado não éfallbackpúblico. Fatos
status/admission/custodyNULL/familyState nãoelegibilidade/grant/ausênciadevínculo.
Gateway6/19+Core4/23, regressãoCore/3gateways26/133; AuthSQL202/973 HTTP136/530,
reviewindependente limpo. SemDDL/DI/rota/envio/materialização; broadcasts/jobs/
efeitos/licença/V2/UX/corte eP102/021001 abertos. Guia destinatarios-atuais.md.

## P1-02: leitura da equipe em lote preparada (01/12/2026, sem DI)

MarkSystemTeamConversationsReadService usa Authread próprio/TEAM_ROLEglobal.
Comando1..50 únicos porconversationId, subjectkind/UUID e throughSequence observado;
profile/vitrine fixos, semcreator/prova nocorpo. TXúnica: contas sorted→perfis/
quota sorted/deduporigemconsistente→conversas sorted, relêproveniência e lifecycle
apóslocks, não materializa. Adulto cercado nega; cercaA/contaUUIDigual nãoexclui
criança. Seq precisaexistir/ou0 e<=última; upsertGREATEST staffreal conservaµsSQL,
mensagensnovas continuam não lidas. Nada altera aluno/workflow/mensagens/outros
staff. Repetição éestado monotônico, não noncefalso; resultado id/seq/changed por
UUID. Guardglobal extraído literalmente para conversation-history-import-fence,
inboxusaigual. SQL262/1180 foco11/34, serviço2/11/regressão10arquivos23/90; review
independente limpo. SemDDL/DI/rota/cutover. Broadcasts/jobs/efeitos/licença/V2/UX/
corte eP102/021001 abertos. Guia leitura-equipe-em-lote.md.

## P1-02: caixa global da equipe e workflow preparados (01/12/2026, sem DI)

GetSystemTeamConversationInboxService consulta Authstaffread próprio/TEAM_ROLE
global real; NÃO é grant institucional. ReaderRRreadonly escopofixo profile,
kind/UUID explícitos, lifecycle pornamespace, semORcriador/pagador. Filtroscurso/
contexto/workflow/unread; preview140/contagens e cursordataUTC6/UUID; totaisantes
cursor, leituraindividual staff/seq. Broadcastsemresposta fora, cursovivo não
reclassifica sujeito. Histórico semimportação bloqueiacaixa na preparação.
setWorkflow usa manage/targetexistente/lock e CASseq+status observados, semtocar
watermarks; timeoutpósUPDATE reverte. SQL251/1146, caixa10/34, serviço2/8 e unit
9arquivos21/79. Reviewfuncional limpo;030corrige corrida doensaioclose/reopen:
waitForKidsJourneyTestDatabaseDisconnect local/2s consulta pg_stat_activity até0,
semkill/force/retryDDL; guardopen mantido, prova real comclienteexterno. Três
upgrades usam barreira. Falhainicial249/1 preservada, final251/0. SemDDL/DI/rota/
cutover. Marcaçãoemlote/broadcasts/jobs/efeitos/licença/V2/UX/corte aindaabertos.
Guia caixa-equipe-conversas.md; P102/021001 continuamabertos.

## P1-02: reconciliação atual das coortes preparada (01/12/2026, sem DI)

ReconcileConversationHistoryService exige Authstaffmanage próprio/admin atual.
Reader RRreadonly verifica captura/head/recibo/backup/identidade local/conteúdo;
helpers backup/import aceitam access=snapshot semlocks, default locked mantido.
EsperadoSQL recompõe transformação da fonte independentemente doINSERT/destino:
campos/µs/NULL/seq/watermarks/leitores. Baseline regravado não esconde cópiaerrada.
Intervalo(after,upperBound], extras<=201/truncamento/cauda; vazio verifica cauda.
cohortMatches sófrozenversão/semextras/pendências; wholeSourceMatches ainda exige
inícioNULL/semcauda. activationAllowed semprefalse: diagnóstico não é capacidade
de corte. Semtexto/SID/GETefeitos/materialização/DDL. SQL240/1106, novos17/46,
serviço2/9 e regressão7arquivos16/62; revisãoindependente semnovoachado. SemDI/
rotas/aplicação real. Manifesto/corte, consumidores/jobs/efeitos/licença/V2/UX e
P102/021001 continuam abertos. Guia reconciliacao-conversas.md.

## P1-02: importador transacional preparado (01/12/2026, sem DI)

0196_wet_machine_man oficial cria sóledger/FKs/uniqueconversa, semFKcanônica.
Authsource atual antesSQL; coorte/headclassified/frozenversão/backupretido,
identidade real revisada. Qualificador compartilhado combackup; lockExisting
extraiestado comum a lockCanonical sem alterar materialização e recusa criar.
INSERTSELECTpreserva IDs/µs/autoriaNULL/requestNULL. Sequencepor data/id;
watermarkmaxseq<=timestamp (empatesincluídos), leitoresstaffindividuais; shared
teacherdate sósnapshot. Vazio preservado, nãofinito/preepoch exige revisão.
Destino/PK/contexto ocupado nãoadota. Rollbackincluileituras/recibo, guardBackup
atédepoisINSERTrecibo. Targethashprojeçãov1 +resultHashcanonicalJson doefeito;
ACKhistórico não lêdestino mutável, não reimporta apósappend/delete/purgeBackup.
SQL223/1060 foco16/77 serviço2/10/regressão14/53. Review0291corrigidoRED0/1→GREEN,
deltaindependente confirmado; snapshot1tabelanova. SemDI/rota/apply/XP/licença.
Reconciliação/coorte/consumidores/V2/ativação eP102abertos. Guiaimportador-conversas.

## P1-02: backup privado da migração preparado (01/12/2026, sem DI)

0195_silky_toro oficial cria sóbackups+FKnova/índice próprio. Authsource real antes
SQL, fatos/operador atuais e janela; nova cópia exige origem/data/intent infantis
revisados, perfilcanônico ativoexistente, sem materializar. Adulto não depende
da criançaUUIDigual. Contas/lifecycle antesglobalsharedFrozen/convid/item/head.
INSERTSELECT copia JSONBintegral comµs/hash; DTOsempayload/SID. Replaycomandointeiro
não renovaTTL1..30dias explícito; relógio apósSQL/locks calculaavailability.
Retenção internaSKIPLOCKED1..200 apagasópayload expirado; replaynãoressuscita.
ErasuretemopV2referência, métodoainda nãoexposto. Backupépara rollbackmigração,
NÃOdesastreexterno. SQL207/983, foco12/45, serviço2/11/regressão12/43. Review028:
3corrigidos (RED0/2+0/1→GREEN), deltaindependente confirmado; snapshot1tabelanova.
SemDI/rota/cron/applyreal. Importador/V2/retençãooperacional/corte eP102abertos.
Guiabackup-conversas.md. d560tipos46633020179/SQL46633020123 aprovados.

## P1-02: pausa/drenagem da fonte preparada (01/12/2026, sem DI)

193_past_santa_claus oficial cria source_operations/controls;194_custom CLI
inicializa legacy0 e triggers BEFORESTATEMENT CRUD/TRUNCATE das3tabelas antigas.
VOLATILE +advisoryshared atéfimTX +controleFORSHARE: RR antigo falha40001;
controle ausente falhafechada. Freezeadmin atual/conta antesglobalexclusive,
CAS/nonce/recibo e prazo atéfim; drena writers e bloqueia posteriores. Legacy
wrappers sótraduzem PZ001/PZ002/40001; broadcast pausa antes failed, purge rollback
inteiro. Nãoadquirir novascontas apósglobal. Semfreeze real/DI/rota/importação.
SQL195/938, foco9/51, snapshotRR RED0/1 semFORSHARE→GREEN, unidade2/9, regressão
10/32 e fixturespurga1/23+Jornada1/1.193só2tabelas;194custom estruturalmenteigual.
Restauração docontrole apósTRUNCATE sófixture, nunca reparo runtime. Sem thaw/
ativação canônica antes backup/importador/V2/reconciliação. P102aberta. Guia
pausa-fonte-conversas.md. f056 tipos46630238455/SQL46630238499/SSH46630238775 verdes.

## P1-02: leitura administrativa do caso preparada (01/12/2026, sem DI)

GetConversationHistoryCaseService captura ator/consulta antes da rede Auth. Reader
RRreadonly confere coorte/item/sujeito/hash antes do conteúdo. Missing/changed sem
payload/fatosAuth; current pagina1..100 em ASC com cursorSQLUTC6dígitos existente
na própria conversa. Metadados explícitos, mensagens originais, fatos mínimos e
headglobal com recibo verificado/motivo; sem SID/prova/diretório. GET não marca
lido/criaidentidade/decisão/licença. Prazo até projeção; timeoutSQL. SQL186/887,
novo5/27 e unidade2/6; regressão serviços/gateway11/52. Review independente limpo.
SemDDL/DI/rota. UI deve tratar body/contexto/links como evidência não confiável.
Backup/importador/freeze/drain/consumidores/V2/cutover pendentes; P102aberta.
Guia leitura-caso-historico.md. Authcf6 confirmadoSUCCESS1317f247 noRailway;
contém contratoverifiedActor98, ainda não produtor histórico5b16.

## P1-02: classificação histórica preparada (01/12/2026, sem DI)

0192_cooing_master_chief oficial cria só decisões/cabeça global por conversa.
Serviço captura comando/ator antes da rede; Auth real fornece fatos/operador.
Escolha explícita de namespace; needs_review sem identidade. Origem infantil
real concorda com intenção quando presente, nunca guardião/pagador. CAS global
entre coortes, nonce completo com replay histórico sem restaurar cabeça. INSERT
SELECT confere fonte e outra instrução reconfere após espera; prazo/CAS/fonte
desfazem decisão/cabeça/perfil. Sem licença/importação. CHECK nullable e contexto
vazio corrigidos com RED/GREEN; SQL181/860, foco12/49, review independente sem
outros achados. Snapshot191→192 só2tabelas novas. Sem DI/rota/apply real. Leitura
do caso/importador/backup/jobs/V2/UX/cutover continuam obrigatórios; P102/021001
abertos, journalprodgateP120 separado. Guia classificacao-conversas.md.

## P1-02: consumidor de fontes históricas preparado (01/12/2026, sem DI)

HistoryIdentitySourceHttpGateway consulta Auth privado por operação e correlaciona
ator/SID/seleção/operador/IDs, recalcula hash e confere janela. captureHistoryIdentitySource
captura uma cópia e congela os fatos estritos; coexistência/divergência não
viram classificação. Mutação externa não muda origem/prazo. Falha não simula
ausência; guard usa LEARNING_HISTORY_SOURCE_UNAVAILABLE503 inclusive após captura.
Gateway6/32, regressão três gateways37/99, review independente limpo. SemDDL/DI/
rota/importação; confirmar Auth5b16 implantado antes de compor. Classificação,
importador/V2/UX e P102/021001 seguem abertos. Guia fontes-identidade-historica.

## P1-02: coorte histórica durável preparada (01/12/2026, sem DI)

0191_clever_sentinels oficial cria só conversation_history_plans/items e FKnova.
Captura<=200 referências/hashes em um SELECT, plano/itens/prova do operador
atômicos. Guarda conta/SID/users.version reais, origemNULL intacta. Nonce exige
mesmo comando/operador; nova sessão repete captura original, inclusive vazia,
sem atualizar pela fonte. Read reconfere integridade/limites/contagens. Fonte/
contexto administrativo compartilhados com preview; readonly RR, escrita com
cerca de conta e prazo até final. Não é classificação, cópia ou backup de payload.
SQL169/807, foco9/54, journal3/3 e review independente limpo. Snapshot190→191:
2tabelas novas, existentes intactas. Sem DI/rotas/apply real; classificação/
importador/corte e P102/021001 abertos. Journalprod continua gateP120 separado.

## P1-02: conferência histórica de conversas preparada (01/12/2026, sem DI)

ConversationHistoryReader.preview exige prova staff manage atual e admin/superadmin,
cerca do ator, readonly RR e janela/timeout. SHA256 integral no PostgreSQL/UTC de
thread+mensagens ordenadas+staffReads conserva µs e todos campos; retorno só tem
referências/origem nullable/count/hash, sem conteúdo privado. Paginação UUID e
upperBound delimitam trabalho, NÃO congelam coorte nem classificam identidade.
Não materializa/copia/preenche origem. SQL164/779, foco histórico/equipe12/67,
review independente limpo. Sem DDL/DI; ledger/classificação/importação/corte
continuam obrigatórios. Guia importacao-conversas.md; P102/021001 abertos.

## P1-02: armazenamento de conversas da equipe preparado (01/12/2026, sem DI)

StaffConversationRepository tem read/reply/markRead por prova atual Auth própria,
sem StudySID. Target seleciona sujeito/vitrine/escopo; NÃO é grant de atendimento.
Identidade infantil vem de canonicalLearnerProfiles, sem materialização; escrita
trava contas ordenadas/perfil/quota/conversa e reconfere terminalidade/origem.
Autor teacher é conta staff real, não criança/guardião. Mensagem/seq/workflow/
watermark staff atômicos, nonce integral; replay não lê mensagem nova do aluno.
Watermark infantil não muda com leitura/resposta staff. Helper puro de paginação
compartilhado com learner; JSON request tem union TS de comandos, sem DDL.
Gateway privado correlaciona SID/conta/finalidade/prazo; SQL160/753, gateway/HTTP
29/118, review independente limpo. Sem DI/rotas; roteamento real/importador/jobs/
V2/UX/cutover continuam pendentes. P102/021001 abertos.

## P1-02: progresso do responsável preparado (01/12/2026, sem DI)

GetGuardianCourseProgressService usa autorização Auth read_progress real existente
e sessão própria do responsável. authorizeGuardianAction compartilha correlação
exata request/decision com ParentControlsService; não aceita pagador como guarda.
withGuardianLearningRead lê identidade canônica persistida em snapshot readonly,
timeout SQL até prazo restante e guard pósconsulta; GET não cria perfil/namespace.
Criador histórico cercado não impede criança; ator atual cercado/perfil terminal
recusam. Compartilha apenas query de progresso, sem StudySID sintético ou licença.
Projeção mínima sem conteúdo/URLs, com guard final. SQL152/712, público exato24/77,
review independente limpo. Sem DDL/DI/rotas/UI; P102 e021001 continuam abertos.

## P1-02: inbox canônica preparada (01/12/2026, sem DI)

LearningConversationRepository.list readonly usa sujeito/vitrine/scope, preview,
papel/contagem e unread por sequência. Inboxcursor conserva SQLtimestamp6dígitos
e UUID, não Date truncada. Última mensagem por JOIN; contadores/subqueries usam
builder/$count: SQL cru no SELECT de uma única tabela pode perder qualificação
dos Column chunks e correlacionar id da tabela errada. Dois testes de µs/totais/
unread passaram; SQL147/695, review independente limpo. Sem DDL/DI/rotas. Inbox
pública/badges/staff/importador e demais consumidores continuam pendentes.

## P1-02: conversas canônicas preparadas (01/12/2026, sem DI)

0190_thankful_baron_strucker CLI cria learning_conversations/messages/staff_reads,
índices somente dessas tabelas. Não altera recados antigos. Chavecompleta
kind/id/audience/scope/type/ref no UNIQUE/advisory/lookup; adulto responsável no
Kids não vira criança. Post/read/markRead com janela Auth e origem, sem fallback.
Sequência por conversa dá paginação/unread sem confundir horários iguais. Replay
não toca watermark; apresentação fica no primeiro snapshot. Cerca de migração
exige ID+sujeito+vitrine correspondentes, sem inferir kind;027 corrigidoRED0/1,
SQL145/684 e journal3/3, confirmação independente. Upgrade populado189→190 conserva
legado/origemNULL/microssegundos/índices. Não classifica dados reais.
ADR008/plano2026-12-01-p1-02-conversas-por-sujeito/guia conversas-por-sujeito.md.
Importador, staff/jobs, inbox, todos consumidores/V2/UX/cutover ainda abertos.
Nenhuma ativação antes do corte conjunto;021001/P102 e journalprodgateP120 abertos.

## P1-02: publicação e prazo da cópia de galeria (01/12/2026, sem DI)

LearningGalleryCopyRepository reserve/assertActive exigem publicação completa.
Reserve confere sob locks; assertActive usa readonlysnapshot. Não basta revisão
do bloco isolado. Geração existente compara expiresAt com clock depois da espera,
não com o início da operação; sessão Auth válida não reabre geração expirada.
RED0/5 real→SQL135/631; review independente limpo. Sem DDL/DI/rotas. Ownership
de fonte/chavesR2/cópias/jobs ainda requerem composição nativa.021001/P102 abertos.

## P1-02: documento da entrega compartilhado (01/12/2026)

submission-document extrai validação/canonicalização/recado do SubmitStudioProject
existente, que já usa os helpers. Pinta/Molda e EstúdioV3 mantêm regras; formato2
preserva semântica anterior. Não confundir estrutura com permissão de runtime ou
admissão de galeria. maxTriangles opcional prepara documento para ACK histórico;
aplicar assertSubmissionTriangleLimit na entrega NOVA após consulta de recibo.
Documento undefined agora ValidationError explícito. Unit5/18 e HTTP público
EXATO110/442 em7arquivos passaram; review independente limpo. Sem DDL/DI nova.
Nativecoordenação e efeitos continuam pendentes; não encerra021001/P102.

## P1-02: recibo e publicação das entregas (01/12/2026, sem DI)

LearningSubmissionRepository.findReceipt é readonly, não classifica nem grava.
Correlaciona mesmo corpo/metadados/sujeito/origem/revisão que save; UUID canônico,
fingerprint opaco intacto. Save exige LearningLessonPublication completa, mas
reconhece nonce aceito antes de conferir publicação atual. Não usar save para
sondar replay: validar documento novo na aplicação antes do efeito. Seis corridas
de catálogo reproduzidas RED0/6 e corrigidas; SQL129/615 e review independente
limpo. Sem DDL/DI; validação de documentos/cópias/recados/XP seguem pendentes.
Não encerra021001/P102. Ver conferencia-de-atividades-por-sujeito.md.

## P1-02: vínculo nativo do Estúdio (01/12/2026, sem DI)

LearnerStudioBindingService prepara/confirmar via LearningStudioBindingRepository.
Prepare é readonly: não cria perfil/namespace/baseline. Confirm exige hash e
ambiente compatível, lê seed do servidor sob publicação, classifica/insere junto.
Baseline vinculado é imutável após republicação; origem não muda com guardião.
Não chamar lockStudioAccount no fluxo nativo: cerca de login não apaga criança.
Confere hash/coordenadas/origem, recusa liveworkspace e curso/aula divergentes.
Proveniência compartilhada agora inclui a sétima fonte, studioLessonBindings.
SQL119/564, baseline/runtime local8/105; review independente limpo. Sem DDL/DI.
Integração de runtime/entregas/efeitos e021001/P102 seguem pendentes. Guia
conferencia-de-atividades-por-sujeito.md.

## P1-02: projeção nativa da aula (01/12/2026, sem DI)

LearnerLessonViewService usa curso/sequência/fatos qualificados e projeção
compartilhada com GetLessonService em lesson-detail-projection. Não fabrica fonte
comercial nem aceita privileged; o legado preserva sua fonte real. Regras e
gabaritos continuam privados, blocos futuros ocultos, retomada preservada.
learning-storage-window extrai capture do SQL sem alterar prazos e permite
conferência final após projetar a resposta. Controle RED0/1 ao remover esse guard;
restaurado SQL111/533, HTTP público exato123/589; review independente limpo.
Sem DDL/DI/UI nova. Composição com licença real, entregas/objetivos e demais
consumidores continuam pendentes; não encerrar021001 ouP102 por este recorte.


## P1-02: progresso de curso por sujeito (01/12/2026, sem DI)

LearningCourseProgressReader usa um snapshot de curso/grade publicada em módulos
ativos/conclusões e última atividade combinada. Numerador/denominador/atividade
usam os mesmos IDs; courseId histórico não muda ao mover aula. Não infere licença
ou namespace pelo catálogo. readLearningLessonSubjects qualifica lote pelas11
fontes, assertLearningFactProvenance compartilha6cercas com o helper individual.
Um binding em outra aula não regulariza fato desconhecido. GET não cria estado.
SQL107/516 e review independente limpo; sem DDL/DI/reporting parental ou equipe.
Guia conferencia-de-atividades-por-sujeito e ADR007.021001 permanece pendente.


## P1-02: coordenação de conclusão e retomada (01/12/2026, sem DI)

LearnerLessonStateService usa requisitos/erros compartilhados com o legado em
lesson-completion.ts. Conclusão settleall, primeiro instante preservado, inclusive
concorrência/edição posterior. FactsReader devolve lessonState no snapshot e lê
certificado também em layout antigo; não limitar a critério de seção. Resume
não conclui partes; savePosition devolve o clock real da escrita. Portas exigem
publicação completa. SQL101/485, HTTP167/696; revisão independente limpa. Sem
DDL/DI/agregados/recompensas fictícios. Guia conferencia-de-atividades-por-sujeito.
021001 e consumidores/curso/entregas/efeitos/V2/UX continuam abertos.


## P1-02: publicação inclui todos os blocos (01/12/2026)

LearningLessonPublication exige conjunto completo de blocos ativos: ID, revisão,
tipo e ordem. FactsReader confere a ordem do serverLesson; helper SQL compara
o conjunto sob locks existentes. Não basta lesson_structures.revision: outro
bloco pode ter mudado. Review026 resolvido com RED0/1→GREEN1/3, confirmação
independente; SQL96/465. Quiz ausente/retirado mantém erro específico antes da
checagem geral. Sem DDL/DI; não confundir snapshot com licença ou origem.


## P1-02: coordenação nativa de quizzes (01/12/2026, sem DI)

LearnerQuizService mantém contexto/aula/pedido capturados e corrige no servidor.
LearningQuizAttemptRepository exige publicação obrigatória, conferida sob locks
antes de gravar/devolver gabarito. Recibo aceito antes de cooldown preserva
reenvio da reprovação; novo pedido pode ser bloqueado. Critério formativo é só
seção autoral, como a regra anterior. gradeQuizPrediction compartilha observação
sem tentativa/evidência/conclusão, sempre passed=false. SQL 95/462 e legado
quiz 93/376; revisão independente limpa. Sem DDL/DI/nonce público/recompensa.
Guia conferencia-de-atividades-por-sujeito.md. Não fechar021001 ouP1-02.


## P1-02: atividades e snapshot de publicação (01/12/2026, sem DI)

LearnerActivityService mantém contexto Auth nas guardas/efeitos de leitura,
navegação, save e tentativa. activity-preparation compartilha validação e cenas
com o legado. Não duplicar CAS/replay/correção da pergunta anexa. Snapshot de
publicação é OBRIGATÓRIO nas escritas nativas de atividades/seções/ações: curso,
modalidade, revisão bruta da estrutura, curso acessível e aula publicada
revalidados sob locks; não confundir com licença ou autoria. FactsReader também
recusa curso draft. Archived preserva semântica existente. Shared gates usam o
mesmo snapshot. SQL 91/436, HTTP público exato 120/645; review025 resolvido com
RED/GREEN e confirmação. Sem DDL/DI. Não ativar antes de conversão completa,
produtor Auth READY e autorização de recurso até o efeito. Guia
docs/implantacao/fase-1/conferencia-de-atividades-por-sujeito.md.021001 aberto.


## P1-02: coordenação nativa de seções (01/12/2026, sem DI)

LearnerSectionProgressionService captura contexto e conteúdo antes de awaits;
facts, aparência/cor, evidência/progresso e reidratação usam a mesma janela.
LearningSectionFactsReader usa snapshot único e confere aula/blocos/origem.
LearningPlatformActionRepository grava nonce, evidência e progresso juntos;
replay devolve resultado original após republicação, nova tentativa exige revisão
atual. Schema comum normaliza UUIDs de pedido, nunca fingerprints opacos.
Cálculo de seções e checks puros compartilhados com legado, sem nova DI pública.
SQL 81/396; regressão pública exata 61/307; WIP local 65/330. Review024 resolvido
com RED/GREEN e confirmação independente. Sem DDL.021001 reproduzido no legado
local real; permanece pendente até corte completo dos consumidores. Não ativar
sem produtor Auth READY com verifiedActor e decisão de licença até o efeito.
Guia docs/implantacao/fase-1/conferencia-de-atividades-por-sujeito.md.



## P1-02: aparência e rascunhos por sujeito (01/12/2026, leitores preparados)

LearningAppearanceReader exige contexto Auth, deriva espaço do kind e valida
accountId como origem histórica. Quarto/inventário no mesmo snapshot. O
LearningLessonDraftReader exige aula, blocos ativos do tipo e origem; lê só
índice confirmado/vivo, não pending*. Canonicaliza UUIDs antes do Set e usa os
IDs retornados do conteúdo na coluna textual item_id.023001 corrigidoRED0/1→
GREEN3/21 e confirmado. Shared appearance-store/creation-draft-state-store
preservam leitores legados e sua projeção. Leitura não materializa/corrige dados.
SQL73/355; criações SQL1/39; HTTP73/648. SemDDL/DI/escritores/jobs novos.
Inventário readonly05:04Z staging21/prod25 rascunhos canônicos, sem duplicatas;
consultar evidencias/p1-02/appearance-draft-preflight.json. Não é prova de posse
por catálogo nem autorização de cutover. Writers/R2/jobs e021001 permanecem
abertos; não religar autorizador atual como origem em outros caminhos.


## P1-02: certificados por sujeito (01/12/2026, preparados)

LearningCertificateRepository exige contexto Auth; DTO sem userId/accountId.
0189_harsh_peter_quill CLI adiciona subject_kind nullable+CHECK, sem índices ou
backfill. NULL é histórico não classificado; não inferir por UUID/catálogo. Nova
emissão grava kind/origem e snapshots do curso travado, prazo até pósSQL. Mantém
único físico(user,course): slot de outro namespace é recusado, nunca adotado.
Consulta de certificado próprio é histórica e conserva snapshot após alterar ou
excluir curso; não autoriza executar conteúdo. certificate-store compartilha
leitura/escrita com legado; QR/serial/carga e23505 de serial preservados. Sem DI.
SQL66/313, upgrade188→189 populado1/6, legado3/12, unit/HTTP44/176; duas revisões
independentes limpas. Preflight04:34Z produção18/staging15; campo ausente, índices
originais. Não classificar registros reais automaticamente. Retirar todos writers
antigos e qualificar histórico antes de NOTNULL/cutover. Após ativação, não voltar
a emissor que grava proveniência pelo autorizador. Journal produção ainda exige
reconciliação P1-20; não confundir prova de DDL com ensaio dessa reconciliação.
Guia certificados-por-sujeito.md. Elegibilidade/nome confirmado/licença,021001 e
restanteP102 continuam abertos.


## P1-02: entregas e cópias de galeria por sujeito (01/12/2026, preparadas)

LearningSubmissionRepository exige contexto+aula/bloco/revisão/nonce, sem DI.
Metadados do recibo incluem recado, fala e fingerprint; aplicação valida projeto
no servidor. Replay compara evidência antes da revisão atual: confirma ACK de
uma entrega aceita sem regravar último projeto/backup após nova publicação. Nova
entrega exige revisão atual. Retenção da geração, evidência e upsert/backup na
mesma TX; relógio injetado na retenção (legado usa relógio real). Sixth provenance
check do helper inclui studioSubmissions, null/divergência não é adotada.
LearningGalleryCopyRepository prepara reserva ANTES de cópias, com binding188,
origem/TTL do servidor e quota por namespace; desconhecido exige classificação.
Retorna reserved/existing/retained; assertActive recusa retained. Geração e nonce
correlacionados, gallery nativa requer geração. SharedSQL preserva legados; erros
de colisão tipados. SemDDL/DI/jobs/R2/BFF novos. SQL58/269; legacy8/41+1/4;
HTTP/lifetime14/97.022001 corrigidoRED0/1→GREEN1/4 e confirmado pelo revisor.
021001, demais consumidores eP102 abertos; job não pode fabricar StudySID.


## P1-02: quizzes por sujeito (01/12/2026, preparados)

LearningQuizAttemptRepository exige contexto+aula/bloco/revisão, grade e retry
calculados pela aplicação. Deriva curso/origem/horário no TX qualificado; SEM DI.
Nonce estável é correlacionado a tentativa+evidência/respostas/nota/revisão; replay
não duplica reprovação nem consome cooldown. Resumo por aula sob o mesmo snapshot,
sem gabarito na porta. quiz-attempt-store compartilha SQL com legado: conflito de
ID da evidência agora recusa e desfaz tentativa, em vez de ignorar inconsistência.
RED0/1 reproduzido; SQL45/200 e quizunit/HTTP93/376 verdes, revisão independente
limpa. SemDDL. Não aceitar grade/política da criança em futura rota. Nonce ainda
não ligado ao player; reportings/cutover/021001 e restanteP102 abertos.


## P1-02: conclusão e retomada por sujeito (01/12/2026, preparadas)

LearningLessonStateRepository exige contexto+aula, sem DI. O helper entrega o
curso bloqueado, sem courseId/pagador/horário escolhidos pelo consumidor. Read
usa o mesmo snapshot para conclusão e posição. Retry mantém primeira conclusão;
posição pode retroceder e exige inteiro não negativo no limite PostgreSQL.
lesson-state-store compartilha SQL com os dois repositórios legados, sem alterar
os seus contratos. Binding188/lifecycle/prazo final protegem também esses fatos
sem coluna accountId; não adota fatos sem classificação. SQL36/156, vídeo legado
1/9 e regressão17/28 aprovados. Revisão independente limpa; nenhuma DDL nova.
Não confundir com licença ou critérios de conclusão. Leitores de curso, quiz,
consumidores,021001 e restanteP102 continuam abertos.

## P1-02: ator atestado no scope de estudo (01/12/2026)

Core exige verifiedActor readonly e correlacionado no scope Auth. O consumidor
nunca o fabrica de headers ou troca a custódia pela família financeira. O
resolvedor por requisição conserva também custodyFamilyId ao renovar a prova;
mudança encerra a requisição. LearningStorageProvider é contrato de application,
implementado pela borda HTTP, sem depender de DTO HTTP nas aplicações. Ator só
acompanha a janela e não concede licença/guarda/consentimento reutilizáveis.
Core13/17, AuthSQL46/173, Membersrequest/transporte58/112 e SQL28/111 passaram;
revisão independente limpa. Mesmo endpoint privado ainda sem consumidor composto,
sem resposta antiga como fallback. Confirmar SHA produtor com verifiedActor
implantado antes da DI; existir o contrato anterior não basta. CutoverLOCAL/001
e restanteP1-02 permanecem abertos.

## P1-02: atividades por sujeito (01/12/2026, preparadas)

LearningActivityRepository exige contexto+aula para navegação, respostas,
materiais, tentativas e evidências. SEM DI. learning-lesson-context compartilha
binding/lifecycle/namespace/proveniência/prazo com SectionProgress. Locks na ordem
curso SHARE→advisory COMPARTILHADO→aula SHARE; editor mantém exclusivo no mesmo
hash. Escritas individuais de alunos não serializam a turma, sujeito mantém CAS.
Primitivas learning-activity/evidence-store compartilhadas com legado, sem
fallback de contexto. Busca/replay novos correlacionam tentativa com aula;
evidência filtra origem e omite userId/accountId na visão. Emptysection save não
classifica. SQL28/111; extração8/47; histórico1/5; HTTPlocal28/167. REDconcorrência
0/1→GREEN2/6(alunos/editor), não é homologação40. Revisão independente limpa.
0188 publicada imutável; nenhuma DDL nova. Guia progresso-por-sujeito.md. Antes
da ativação, converter consumidores e qualificar fatos antigos sem binding.
CutoverLOCALpreferências/001 e restanteP1-02 continuam abertos.

## P1-02: progresso por sujeito e binding histórico (01/12/2026, preparado)

DrizzleLearningSectionProgressRepository exige contexto em toda read/save, sem
fallback. Coordenadas físicas usam sujeito+criador histórico, nunca autorizador.
0188_dry_solo CLI cria learning_lesson_subjects, PK(subjectId,lessonId), kind e
proveniência imutáveis. Sem FKlesson: evidence/attempts/completions preservam
histórico quando o catálogo some. Catálogo atual editável não reclassifica fatos.
Onze fontes legadas sem binding exigem classificação qualificada409, sem inferir
por UUID ou copiar dados. GET não classifica. Novo repo SEM DI; todos os writers
dessas coordenadas precisam ser convertidos antes da ativação, com migração
qualificada dos fatos antigos. Não ligar só o escritor e manter leitores por
autorizador B. SQLprimitivas section-progress-store compartilhadas com legado.
Ordem de escrita: sujeito→curso SHARE→advisory estrutura→aula SHARE, courseId
revalidado e prazo até pósSQL. Os dois callers adquirem advisory explicitamente.
Purga legada só apaga bindings adultosexatos depois de recusar canônico.
SQL22/83, conjunto78/329; regressão milestones/mapa/paleta3/26. Review021:002/003
corrigidos com RED/GREEN;001 continua aberto no cutover LOCAL de preferências.
Guia docs/implantacao/fase-1/progresso-por-sujeito.md. Não publicar esse cutover
enquanto não conservar janela e proveniência até progresso/evidência e alinhar
leitores; produtor Auth precisa estar implantado antes do consumidor.

## P1-02: contexto por requisição (01/12/2026, preparado)

createLearningStorageRequest captura os headers confiáveis e exige token interno
configurado inclusive em dev. Student é classificado antes de comparar UUIDs;
autor atual, SID e perfil são conferidos pelo Auth. Preferência própria de
responsável usa namespace adulto, sem convertê-lo em aluno. Não há cache global:
prova vencida é renovada fora dos locks, com ator e proveniência fixos; falha é
terminal na requisição. Relógio inválido/recuado e resposta vencida/futura falham.
LearningPreferencesService e learningPreferencesRoutes estão preparados SEM DI
ou registro. Ao integrar, retirar GET/PUT antigos e trocar também o leitor de cor
do PlatformActionService no mesmo corte. Não montar rotas duplicadas nem ativar
consumidor antes de confirmar o produtor Auth implantado. Foco unidade/HTTP e
transporte56/109, revisão independente sem achado. Guia persistencia-sujeito.md.

## P1-02: persistência por sujeito (01/12/2026, preparada)

Core LearningStorageContext distingue adulto de perfil com scope Auth resolvido.
withLearningStorageRead/Write conferem lifecycle e prazo até pósSQL, sem HTTP sob
locks. LockCanonicalLearnerProfile compartilhado com materialização preserva
origem histórica; não confundir cerca do login com encerramento infantil. Erros
de lifecycle ficam em domain/learning, sem reexport antigo.0187_perpetual_energizer
CLI cria apenas learning_preferences, PK(kind,id), sem copiar tabela antiga ou
ativar caller. UUID igual entre adulto/criança fica separado. Purga legada só
remove novas preferências adultas exatas, após recusar escopo canônico. SQLnovo
12/40, foco68/286, legado49/256, Core7/10 e revisão limpa. Sem DI/rotas novas.
Guia docs/implantacao/fase-1/persistencia-sujeito.md; tabela antiga só se retira
após writers saírem em TODOS ambientes, com preflight de dados no cutover.

## P1-02: materialização canônica infantil (01/12/2026, produtor preparado)

RPC privado `/members/internal/kids-journey/materializations`, mesma credencial
dedicada de admissão e DI real. Não existe no Gateway. Learner pendente/família,
nonce e snapshot histórico do criador; nenhum produto/conquista recebida.0186
third_fabian_cortez gerada oficialmente cria classificação/cerca infantil própria
e vínculo imutável operationId/perfil/hash inclusive enquanto seed indisponível.
Login removido não exclui criança. Inicializador/purga legados recusam canônico;
purga reconfere após esperar quota, antes de qualquer DELETE, conservando cerca de
captura antes das quotas. SQL14/60, legado SQL49/256 e HTTP5/18 aprovados localmente.
Consumidor Auth, demais LearningOwner writers, arquivo e remoçãoV2 ainda abertos.
Guia: docs/implantacao/fase-1/materializacao-infantil.md. Não ativar famílias por
esse produtor isolado; journalprodução exige reconciliação antes da promoção.

## P1-02: reserva familiar por fonte (30/11/2026, em integração)

Cancelamento privado `/members/internal/profile-admission/reservations/cancel`
integrado à mesma DI/guarda. Operação própria+reserva original; ledger existente e
cerca terminal nova0185_heavy_prima gerada, semcontadorparalelo. Helperscompartilhados
impedem reusar operationId/allocationId inclusiveentre fontes; ordem opsordenadas→
fonte→alocaçãoglobal. CASencerramento compartilhado comreleasecomum. Nãofabricarrecibo
de reserva; limpezafunciona comfonteexpirada/revogada, semmexer noutrasvagas/grants.
SQLfinal40/178, revisãoP2corrigidaRED0/2 (reviews-017) confirmada.
Authconsumidor/worker/UX não ligados. Gateprodução porwatermarkdivergente:
docs/implantacao/fase-1/reconciliacao-journal-members.md. Nãoalterarmigrationspublicadas.
Reserva retorna conferência checkedAt/validUntil até2s e limitada ao fimdagrant;
não solta vaga com o prazo. Replay revalida e renova só a conferência mantendo IDs
e ledger; cancelamento terminal não temTTL. SQL42/186 passou apósessecontrato,
semnovaDDL;185publicadaéimutável. ConsumerAuthaindasemDI/worker.

`ProfileCapacityService`/`DrizzleProfileCapacityRepository` têm DI real em produção.
POST exato privado `/members/internal/profile-admission/reservations` exige
MEMBERS_PROFILE_ADMISSION_TOKEN configurado e recusa Bearer/x-auth-*; sem Gateway.
Core/profile-admission valida corpo estrito. Reserva não é acesso ao conteúdo.
Ledger e alocação usam helpers extraídos compartilhados com access-rights.repository:
operação→fonte, mesmo contador, replay com fonte/família/alocação atuais, rollback ao
vencer janela/vigência. TimeoutSQL vira503; conflito409. Nenhuma migração nova.
SQL29/118 e revisão independente sem novos achados. Authworker/UX ainda não consomem:
confirmar produtor implantado antes da integração. Ver docs/implantacao/fase-1/admissao-por-fonte.md.


## Certificado: carga horária, empresa emissora e ministrante (30/11/2026, migration `0184`)

Pedido da dona: o certificado precisa ser aceito para abater horas (faculdade, trabalho). Régua e
textos no core (`@sistemazero/core/course/certificate`).
- **Curso:** `courses.workload_hours smallint NOT NULL DEFAULT 1` + CHECK 1..200 (`Course.workloadHours`,
  `CourseFields.workloadHours`, DTO `workloadHours` inteiro 1..200 ou `null`). Mesma régua do
  `videoBeforeActivity`: create sem o campo = 1; PATCH sem o campo (ou `null`) PRESERVA; o serviço
  recusa fora da faixa (`assertWorkloadHours`, 400). `updateCourse().set`, `createCourse`, `cloneCourseTree`
  e o `PublicationSourceSchema` (`default(1)`) levam a coluna.
- **Certificado:** `certificates_issued.workload_hours smallint NULL` + CHECK. Emissão nova grava a do
  curso (`insertCertificate`). NULL = certificado de antes do campo: as leituras do
  `DrizzleCertificateRepository` fazem `left join courses` e devolvem a carga ATUAL do curso (decisão
  da dona: os antigos também passam a mostrar). `CertificateRecord.workloadHours` é o valor resolvido;
  o falso em memória imita o join pela função do construtor (ligada em `tests/helpers.ts`).
- **Assinaturas:** `CertificateSignature.role?: 'company' | 'instructor'` e `credentials?` (até 2 linhas,
  200 caracteres e 60 por linha; `assertBlockCoherent` recusa o resto). Declarados no `CertificateSignatureSchema` (sem
  isso o Elysia descartaria). Sem `role` = só o nome, como sempre.
- **Validação pública:** `CertificateValidationView.workloadHours` e `instructor: {name, credentials[]} | null`,
  lido da config VIVA do bloco de certificado do curso (`CourseRepository.findPublishedCertificateBlock`,
  a primeira aula publicada com o bloco), pela assinatura com `role: 'instructor'`. Views do aluno e do
  Admin (`CertificateView`, `MemberCertificateView`) ganharam `workloadHours`.
- **O PDF e a validação seguem a config VIVA do bloco** (decisão da dona no full review, 30/11/2026): editar o
  ministrante ou as assinaturas muda também os certificados já emitidos. A carga gravada na emissão não muda.
- ⚠️ **Promover curso para a produção só DEPOIS do deploy deste members na produção.** O
  `PublicationSourceSchema` é `z.strictObject`: a produção antiga recusa a fonte inteira por causa do
  `course.workloadHours` que a staging nova manda.
- Formação: até 2 linhas, 200 caracteres e 60 por linha (`signatureCredentialsIssue` do core).
- Testes: `tests/integration/course-workload.test.ts`, o fim de `tests/integration/certificate.test.ts`,
  `tests/integration/certificate-manifest-import.test.ts` (papel e formação até a publicação) e, no
  Postgres, `tests/db/journey-readiness.test.ts` ("a carga horária passa pelo SQL") e
  `tests/db/certificate-workload.test.ts` (o `left join` nas três leituras: segue o curso sem valor
  gravado, não segue com valor gravado, curso apagado = sem carga; rodado num Postgres 16 descartável em
  30/11/2026). DDLs à mão de `tests/db/*` ganharam `workload_hours`.

## Fase 1: janela da autoridade parental na persistência (em integração)

O serviço conserva `validUntil` e a versão retornada pelo Auth até a escrita dos controles.
`DrizzleParentControlsRepository` usa o mesmo relógio da aplicação, uma transação local,
lock_timeout limitado pela janela, advisory lock por perfil e lock da linha. Verifica o prazo
depois dos locks e depois do UPSERT, antes da confirmação. Expiração ou timeout não conserva
escrita parcial nem muda updatedBy. Nenhuma HTTP roda sob lock. Leituras parentais de controles
e uso revalidam o prazo antes de devolver dados. O erro de domínio fica em
`domain/parent-controls/errors.ts`; o HTTP responde indisponibilidade.

O corte depende da implantação prévia de `/auth/internal/guardian-authorization` na staging.
Não publicar o consumidor antes dessa prova. Migração183 e os arquivos desse corte ainda estão
em integração no checkout de fase1; a presença deste texto não declara rollout concluído.

## P1-03: decisão de acesso ligada, continuidade 30/90 e sombra (01/12/2026)

Guia: `docs/implantacao/fase-1/direitos-acesso.md`. DI própria em `src/access-rights.composition.ts`
(o `composition-root` só chama `createAccessRights`, espalha `accessRightsHttpDeps` no
`createServer`, passa `direito` ao jogo e a sombra às rotas de membros, e liga `start/stop`).
- Camadas: identidade atual do Auth (`access-identity`; ator da criança pelo `learner-storage` com
  `verifiedActor`), política (`MembersAccessPolicyAuthority`: chaves dos pais, limite diário, posse
  do trabalho; só retira ações), licença (`licenseCoverage`, união positiva) e auditoria. Sem Auth
  configurado a identidade responde `null` (indisponível), nunca liberado.
- `licenseCoverage` é só a camada de licença: serve à decisão, ao responsável, ao Admin e à sombra.
  Não use para autorizar uso.
- Migration 0198: `access_source_endings` (primeiro encerramento, gravado na mesma transação da
  revogação; `endCause` do comando, padrão `commercial_end`), `access_work_starts`,
  `access_work_continuity`, `access_manual_sources`, `access_shadow_observations` e índice de
  retenção da auditoria. `applyAccessSourceInTransaction` aplica a fonte dentro da transação do
  chamador (concessão manual e continuidade).
- Worker (60 s, no `start`, sob `withSessionAdvisoryLock` com a chave
  `ACCESS_RIGHTS_ADVISORY_LOCK_KEY`): `WorkContinuityService.runCycle` repete lotes cheios e emite
  `work_continuity` por TRECHO (concessão × alocação, recibo único por início+concessão+alocação),
  com o fim real = menor entre fim da concessão, `access_grants.revoked_at` (migration 0199, gravado
  em toda revisão/revogação) e fim da alocação; trecho com sucessor contínuo da mesma fonte não gera.
  Retenção (30 dias da sombra, 180 da auditoria) drena em lotes até esvaziar, com teto por ciclo.
- Rotas: privadas `/members/internal/access/*` (token `MEMBERS_ACCESS_RIGHTS_TOKEN`, ausente =
  401); jogo `/members/internal/arquipelago/{direito,cobertura,cobertura-das-casas}` (a `/degrau`
  saiu); equipe `/members/admin/access-rights/*` (escrita só `superadmin|admin`, sem suporte);
  responsável `/members/parents/family-access`.
- ⚠️ Testes de banco: no Bun 1.3.11, `expect(promessa).rejects` sobre transação Drizzle/postgres-js
  deixa a transação parada depois do BEGIN. Use `promessa.then(() => null, (e) => e.message)`.

## Fase 1: concessões positivas em sombra (30/11/2026, em integração)

P1-03 acrescenta `access_grant_sources`, `access_grants`, `profile_allocations`,
`access_rights_operations` e `access_decision_audit` (migrations geradas 181/182).
`DrizzleAccessRightsRepository` recebe somente comandos internos já autorizados pelo
caso de uso. Ordem das travas: operação, depois fonte. Revisão substitui o conjunto
explícito completo, inclusive direitos restantes do período; não presume renovação.
Grant antigo e alocação encerrada têm IDs terminais. Mesma operação/payload repete o
recibo; payload diferente conflita. Família financeira não concede acesso sem alocação.
Capacidade é serializada por fonte; redução não expulsa perfis silenciosamente.

Revogação encerra todos os grants e alocações na mesma transação. Se o evento antecede
uma alocação concorrente, esta termina com intervalo vazio no seu início; o instante
original permanece na fonte. Esse intervalo vazio não comprova cobertura para 30/90 dias.
O CHECK de capacidade familiar/institucional exige valor não nulo explicitamente.

`AccessDecisionService` consulta identidade por ação no Auth, política parental/pedagógica
e evidência atual; registra a decisão. Indisponibilidade não vira falta de plano nem
autorização pelo SKU. Auditoria indisponível impede resposta autorizadora. Sem registro
público/DI nem cutover ainda: `familyTier` continua em uso até resolver conteúdo,
política, migração/comparação em sombra e a integração dos guards. A continuidade pura
30/90 ainda depende de recibos persistidos, dono do conteúdo e worker.

## O posto guardado e a linha do tempo das evidências (29/11/2026, Famílias e Escolas, lote 19)

Contrato: `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 6 e 15.2. Sem migration e
sem escrita: tudo é `select` pelos índices de sempre.
> ⚠️ HISTÓRICO: a rota `journey-levels` abaixo, o `JourneyLevelsService`, o leitor e o teste
> `tests/integration/journey-levels.test.ts` saíram junto com a área de clínica e parceira (E1a). As
> evidências (`timelineSince`, `skillsSince`) seguem valendo.

- **`POST /members/internal/journey-levels`** (`lesson-sets.routes.ts`, a guarda das leituras do
  `institutions`: token interno e `x-consumer-id === 'institutions'`, `private, no-store`; sem o
  serviço, 424): corpo `JourneyLevelsBody`, régua `parseJourneyLevelsRequest` do core (1 a 60 uuids
  sem repetir; senão 400 `LESSON_EVIDENCE_INVALID` "Peça de 1 a 60 perfis."). `JourneyLevelsService`
  + `DrizzleJourneyLevelsRepository` (porta `JourneyLevelsReader`) leem `user_id, level` de
  `kids_journey_earned` pela PK; perfil sem linha → `level: null`, na ordem pedida. O
  `KidsJourneyProfilesService` NÃO entra (ele pode gravar o posto ganho). Log
  `members.journey_levels.read` só com `{profiles}`.
- **Os campos novos das evidências:** ⚠️ `LessonEvidenceBody` declara `timelineSince` e
  `skillsSince` (sem declarar, o Elysia apaga em silêncio). A régua é a do core
  (`ParsedLessonEvidenceRequest`: os dois `null` quando ausentes; só com UM perfil; nunca depois do
  `until` nem mais de 40 dias antes). Sem os dois, o pedido e a resposta são os do lote 18 byte a byte
  (`buildLessonEvidence` só acrescenta chaves quando pedidas).
  - `timelineSince` → `profiles[0].timeline` + `timelineTruncated`: o leitor
    (`DrizzleLessonEvidenceRepository.timeline`) faz três leituras do perfil nas aulas NO AR do
    pedido, de `since` a `until`, cada uma com os 201 mais novos: as verificações `section_project`
    (`passed` = `bool_and` de `jsonb_typeof(r) = 'object' and r ->> 'passed' = 'true'` sobre o `case
    jsonb_typeof(payload -> 'results')`; sem resultado, `false`), as conclusões
    (`lesson_completions`) e o quiz dos blocos ativos. A montagem pura (`lessonEvidenceTimeline`)
    junta, ordena (no mesmo instante: verificou, concluiu, quiz) e guarda os 200 mais novos;
    `timelineTruncated` quando cortou ou quando uma leitura passou do teto. Só data, aula, tipo e o
    booleano saem: nunca o projeto, as respostas, as regras ou a dica.
  - `skillsSince` → `profiles[0].skills`: `DrizzleLearningRepository.skillFactsInLessons` (a mesma
    leitura do `skillFacts` do lote 6, só nas aulas pedidas e SEM o filtro da conta e da audiência;
    as duas dividem o fim em `skillFactsFrom`) e a soma de sempre (`childSkillsView`, com
    `monthFrom = skillsSince`). Só as habilidades com pelo menos uma vez, da mais praticada.
  - O log `members.lesson_evidence.read` ganhou `timeline` e `skills` (booleanos; nunca ids).
- Testes: `tests/integration/journey-levels.test.ts`, o bloco do lote 19 em
  `tests/integration/lesson-evidence.test.ts` (as chaves uma a uma, os 400, o teto, o byte a byte) e
  em `tests/unit/lesson-evidence-build.test.ts`, e o caso do lote 19 em
  `tests/db/lesson-evidence.test.ts` (as três leituras com o `results` torto, o corte do teto, o
  `skillFactsInLessons`, o `journey-levels` e as contagens iguais antes e depois). Falsos:
  `InMemoryLessonEvidenceReader.timeline/skillFacts` e `InMemoryJourneyLevelsReader`. O
  `tests/helpers.ts` aceita `journeyLevels` no `lessonSets`. Rodados num Postgres 16 descartável em
  29/11/2026 (com o caso `skill facts` de `tests/db/learning-migrations.test.ts`, que prova o
  `skillFacts` de sempre depois da divisão).

## Conjuntos de aulas e as evidências de vários perfis (29/11/2026, Famílias e Escolas, lote 18)

Contrato: `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2, 3, 7.1, 8.1 e 15.2.
⚠️ Não confundir com `conjuntos.repository.ts` (`cenario_conjuntos`, do Molda Cenários).
- **Banco (migration gerada `0180_lesson_sets`, `when` 1795966503690):** `lesson_sets` (curso em
  cascata, `title` varchar(120) com CHECK `char_length(btrim) >= 3`, `description` varchar(300),
  `meetings` 1 a 20, `status` texto com CHECK de `LESSON_SET_STATUSES` do core, `created_by`,
  `updated_by`) e `lesson_set_items` (PK `(set_id, lesson_id)`, único `(set_id, position)`,
  `position` 1 a 12, FK da aula EM CASCATA: apagar a aula pelo `deleteLesson` de hoje leva o item
  junto e nunca é recusado). Nenhuma tabela de hoje mudou; sem dado de criança (a exclusão de conta
  não muda). O `db:generate` saiu limpo (só as duas tabelas, as FKs e os índices).
- **Domínio:** `domain/lesson-sets/lesson-set.ts` (erros `LESSON_SET_NOT_FOUND` 404,
  `LESSON_SET_INVALID` 400 com a frase do core, `LESSON_SET_STATE` 409, `LESSON_EVIDENCE_INVALID`
  400; e as vistas PURAS: `lessonNumbers` = módulos e aulas em ordem, fora do arquivo, de 1;
  `lessonSetView`, `lessonSetCourseOption`, `lessonSetOption`) e `lesson-evidence.ts`
  (`buildLessonEvidence`, `lessonEvidenceObjectives`, `lessonEvidenceCourseAllowed`). Portas
  `lesson-set-repository.port.ts` e `lesson-evidence-reader.port.ts`.
  - A régua ÚNICA da aula no ar é `lessonPublished` (publicada, fora do arquivo e num MÓDULO fora do
    arquivo; revisão do lote 18): a vista, o publicar, o usável e as evidências (`lessonOnAir`, que
    soma o curso publicado) leem a mesma; a leitura das evidências traz o `moduleArchived` (left join
    em `modules`).
  - Na vista do CONJUNTO, o `available` da aula diz só dela (publicada e fora do arquivo); o curso
    fora do ar é o aviso próprio `curso-fora-do-ar`. Nas EVIDÊNCIAS, `available` inclui o curso
    publicado (3.3).
- **Autoria** (`LessonSetAdminService`, `requireAdmin`; a borda separa leitura e escrita):
  `GET|POST /members/admin/lesson-sets` (`?courseId=&status=`, status como união de literais),
  `GET /members/admin/lesson-sets/courses` (Kids, para crianças, gravados, fora do arquivo; as aulas
  com número), `GET|PATCH|DELETE /members/admin/lesson-sets/:id`. Criar exige o curso elegível e
  fora do arquivo e as aulas DO curso, fora do arquivo (a despublicada entra, com "fora do ar");
  publicar (do rascunho ou de volta do arquivo) exige ao menos uma aula, todas publicadas e o curso
  publicado; apagar só o rascunho. O `created_by` vem do `x-auth-user-id`.
- **Leituras do `institutions`** (`LessonSetCatalogService`; guarda do `code-plan-payers`: token
  interno configurado e `x-consumer-id === 'institutions'`, senão 403; `private, no-store`):
  `GET /members/internal/lesson-sets` (só os usáveis, por curso e nome) e `GET
  /members/internal/lesson-sets/:id` (`{set, usable}`; o rascunho e o inexistente são 404).
- **Evidências** (`POST /members/internal/lesson-evidence`, mesma guarda; `LessonEvidenceService` +
  `DrizzleLessonEvidenceRepository`, SÓ `select`): o pedido pela régua do core (1 a 12 aulas, 1 a
  60 perfis, `until` ausente ou no futuro = agora); as aulas que existem precisam ser de UM curso
  Kids de crianças, gravado (senão 400). Só as aulas no ar têm os fatos lidos: conclusões, as
  verificações `section_project` agregadas no SQL (quantas, a última, e por parte e objetivo a
  primeira aprovação e as tentativas até ela, inclusive; sem cumprir, todas as da parte), o quiz por
  bloco ativo (melhor nota, aprovação, primeira aprovação, tentativas) e a navegação ("abriu", sem
  corte). Do `payload` só sai `payload -> 'results'` (o `case jsonb_typeof` do `skillFacts`); o
  projeto, as regras, as dicas e as respostas nunca saem. ⚠️ O driver do drizzle não converte datas
  no SQL cru: as datas agregadas vão por `.mapWith(coluna)` ou `to_char` ISO. O log
  `members.lesson_evidence.read` leva só `{institutionId, profiles, lessons}`.
- Sem os serviços montados (`HttpDeps.lessonSets` ausente), as rotas respondem 424
  `LESSON_SETS_UNAVAILABLE`, com as mesmas guardas.
- Testes: `tests/unit/lesson-evidence-build.test.ts`, `tests/integration/lesson-sets-admin.test.ts`,
  `tests/integration/lesson-evidence.test.ts` (falsos em `tests/fakes/lesson-sets-in-memory.ts`, o
  leitor guarda as linhas cruas e agrega como o SQL) e `tests/db/lesson-evidence.test.ts`
  (`TEST_DATABASE_URL` só aponta o servidor local: o arquivo cria o banco próprio
  `members_lesson_sets_test`, aplica o histórico real até a 0179, grava cursos e evidências e roda a
  0180 pelo migrador; confere o SQL das leituras, a cascata do `deleteLesson`, a aula arquivada como
  a sincronização faz e o ledger, as conquistas e as matrículas com a mesma contagem). Rodados num
  Postgres 16 descartável em 29/11/2026.

## A chave dos pais do Clube no access-check (29/11/2026, Famílias e Escolas, lote 17)

Contrato: `docs/familias-e-escolas/contratos/lote-17-mural.md`, seções 7 e 10.4. Sem migration.
- `POST /members/internal/access-check` aceita `profileId?` (uuid; `AccessCheckBody`). Com ele,
  `AccessCheckService.execute(conta, refs, profileId)` lê `ParentControlsService.forChild(perfil)` e
  a resposta ganha `clube: boolean` (sem linha guardada = `true`, o padrão do core). Sem
  `profileId`, a resposta é a de antes, sem o campo. Falha ao ler as chaves SOBE (5xx): o hub fecha
  ("não consegui verificar"), nunca abre. Quem lê é o hub, no servidor do Clube Kids, com a sessão
  de perfil da criança (o hub trata a ausência do campo como ligada: members antigo).
- O `AccessCheckService` recebe as chaves como 3º argumento OPCIONAL (`AccessCheckParentControls`,
  só o `forChild`): os usos no processo (Molda, Estúdio livre) nunca passam `profileId`. Sem o
  leitor, o pedido com `profileId` falha em vez de responder ligada. No `composition-root` o
  `accessCheck` nasce antes do `parentControls` (que depende do `authGateway`): a leitura vai por
  uma função que só roda por requisição.
- Testes: `tests/unit/access-check-clube.test.ts` (o serviço) e o bloco "lote 17" de
  `tests/integration/access-check.test.ts` (a rota, o DTO e o campo desconhecido).
- Revisão do C4 (06/12/2026): a chave só é lida com `profileId` E uma ref do Clube pedida em
  `courseRefs` (`clube-dos-criadores` ou `adult-clube-dos-criadores`), ou com
  `executeQualified(..., { clube: true })`, que a consulta do hub por espaço
  (`hub-access-check.service.ts`) passa para todo perfil. Sem a ref do Clube, a resposta não tem o
  campo e uma falha das chaves não derruba a posse simples (a publicação do Estúdio livre na sessão
  de perfil Kids, as ferramentas, as estatísticas dos filhos).
- As missões pedem a ref do Clube como POSSE do produto (`resolveMissionAccess`, com o perfil Kids
  desde o acesso por perfil): passam `execute(..., profileId, { clube: false })`, que nunca lê a
  chave (o `options.clube` vale `true` = lê sempre, `false` = nunca, ausente = pela ref). Sem isso
  a lista e o resgate das missões dependiam das chaves dos pais, que eles não usam (run 47664514443).

## O plano de cortesia: a origem da matrícula e os pagantes pelo código (29/11/2026, Famílias e Escolas, lote 16)

Contrato: `docs/familias-e-escolas/contratos/lote-16-cortesia.md` (seções 7 e 3.6 a 3.8). Sem migration.
- **`origin` no `/members/commerce/access`** (e na interna do funil, a mesma função
  `AccessCheckService.commerceAccess`): `institutionEntitlementOrigin(sourceId)` do core,
  `institution-courtesy` (a cortesia), `institution` (outra origem `institution:`, as vagas do
  lote 29) ou `null`. Só acréscimo: o `kind` NÃO ganha valor novo (o zod do funil é
  `z.enum(['gift','manual','paid'])` e um valor novo derrubaria toda leitura).
- **`POST /members/internal/families/code-plan-payers`** `{accountIds}` (1 a 500 uuids; 400 fora
  disso) → `{payers}`: o subconjunto pedido que paga o plano pelo código AGORA. Guarda do
  `/internal/commerce/access`: o token interno configurado e `x-consumer-id === 'institutions'`
  (403 senão; sem o token no pedido, 401 do `onTransform`). `CodePlanPayersService` →
  `EntitlementRepository.listCodePlanPayerAccounts`. ⚠️ O SQL é o espelho do
  `isPaidCodePlanEntitlement` do core (matrícula ATIVA por status e validade, `payment` ou
  `subscription`, `source_id` sem `institution:`, `snapshot->'offerSlug'` em TEXTO igual ao SKU ou
  com o prefixo `plano-familia-codigo-`, conferido por `left()`, `distinct`); o falso em memória
  aplica a própria função do core. Mudou lá, mude aqui. Sem índice novo (`entitlements_user_idx`).
- **O members não muda para a cortesia:** o `institutions` libera cada mês pelo `grant-manual` modo
  `offer` (a oferta `plano-familia-codigo-mensal`, `sourceId`
  `institution:<inst>:cortesia:<cortesia>:<AAAA-MM>`, `x-delivery-id` por mês). Teto 2, degrau
  `instituicao` (o prefixo vem primeiro), fora dos pagantes e sem `code-plan-ended` (não é assinatura
  nem os 6 meses). Os lembretes e os avisos de fim também não a alcançam.
- ⚠️ **Revogar a matrícula de um mês da cortesia pelo Admin do members NÃO é o caminho:** corta o
  acesso no meio do mês, a mesma liberação repetida dá 409 `ENTITLEMENT_CONFLICT` (o
  `institutions` marca o mês como recusa definitiva, com alerta) e a cortesia continua `ativa` e
  renovando nos meses seguintes (cada mês é outro `sourceId`). Para tirar a cortesia, use "Parar a
  renovação" no bloco "Plano de cortesia" do Admin das instituições (vale até o fim do mês, nada é
  cortado no meio).
- Testes: `tests/integration/code-plan-payers.test.ts`, `tests/integration/grant-courtesy.test.ts`
  (teto, degrau, origem, dedupe do `x-delivery-id` e fora dos pagantes), o caso do lote 16 em
  `tests/integration/access-check.test.ts`, o caso novo em `tests/fixtures/family-tier-cases.ts`
  (a cortesia com o `sourceId` real é `instituicao`) e, no Postgres (`TEST_DATABASE_URL`, rodados
  num banco descartável em 29/11/2026), `tests/db/code-plan-payers.test.ts`, o caso da cortesia em
  `tests/db/access-ended-messages.repository.test.ts` e `tests/db/ranking-sql.test.ts`.

## Conta e Planos: renovação, lembrete e fim do plano pelo código (29/11/2026, Famílias e Escolas, lote 15)

Contrato: `docs/familias-e-escolas/contratos/lote-15-planos.md` (seção 8.4). Sem migration.
- **Período que começa no fim do atual:** `GrantEntitlementCommand.stackOnActiveSameOffer?`
  (corpo do `POST /members/webhooks/grant`, declarado no `GrantWebhookBody`; sem isso o Elysia
  descarta). Com política `fixed`, o `execute` calcula UMA vez (antes de gravar qualquer item)
  `âncora = max(grantedAt, EntitlementRepository.latestActiveFixedExpiry(conta, oferta, grantedAt,
  paymentId))`: a maior validade ATIVA de COMPRA (`sourceKind: 'payment'`, nunca assinatura) da
  mesma `snapshot.offerSlug` e de prazo fixo, sem as matrículas do próprio pagamento (a reentrega
  e a falha parcial não empilham sobre si mesmas). A validade conta da âncora e o snapshot grava
  `accessStartsAt`. O acesso vale desde a compra (as matrículas se sobrepõem). Sem o pedido, ou
  fora do prazo fixo, tudo como antes. É a renovação antecipada dos 6 meses do plano pelo código.
- **`commerceAccess`** (`/members/commerce/access` e a interna do funil): cada item ganha
  `grantedAt` (ISO), só acréscimo (os 7 dias de arrependimento na tela Planos).
- **Link do lembrete** (`renewalLink` em `send-renewal-reminders.service.ts`): oferta do plano
  pelo código (`isCodePlanOfferSlug`) → `${KIDS_COMMUNITY_URL}/login/responsavel?next=%2Fpais%2Fconta%2Fplanos`
  (`kidsPlansLink`, em `send-access-ended-messages.service.ts`); o `/renovar` do funil recusa essa
  oferta e caía na home. As outras ofertas seguem no `/renovar?oferta=`. O template não muda.
- **Nada de lembrete para quem já renovou** (regra adotada 41): o CTE `eligible` do
  `listExpiringTermEntitlements` ganhou o `not exists` de outra matrícula ATIVA da mesma conta e
  mesma `snapshot->>'offerSlug'` que vá mais longe (`expires_at` maior, ou vitalícia). Vale para
  todo prazo fixo (inclusive a Comunidade anual no Pix com a anual no cartão ativa). As irmãs da
  mesma compra têm o mesmo fim e não se cortam.
- **Fim do plano pelo código** (`code-plan-ended`, `nome` + `link` da tela Planos):
  `AccessEndedMessagesRepository.listEndedCodePlans` (no mesmo ciclo dos avisos de fim do acesso,
  janela de 72 h) com os kinds `code_plan_subscription_ended` (assinatura
  `plano-familia-codigo-mensal` que virou `expired`) e `code_plan_ended` (compra `fixed` de
  `plano-familia-codigo-6-meses` vencida, sem outra compra ativa da mesma oferta mais longa). Pula
  a conta com a chave-mestra Kids ativa FORA daquela origem (`source_id` diferente: a Comunidade,
  outra assinatura, outra compra). Um e-mail por conta + origem; dedupe em
  `entitlement_lifecycle_messages_sent` (coluna text). Sem `KIDS_COMMUNITY_URL`, o grupo espera o
  próximo ciclo (nada marcado).
- Testes: `tests/integration/grant-stack.test.ts`, o fim de `tests/unit/renewal-reminder.test.ts`
  e de `tests/unit/access-ended-messages.test.ts`, `tests/unit/message-templates-contract.test.ts`
  e, no Postgres (`TEST_DATABASE_URL`, rodados num banco descartável em 29/11/2026),
  `tests/db/renewal-reminder.repository.test.ts` (quem já renovou), o fim de
  `tests/db/access-ended-messages.repository.test.ts` (os kinds novos) e de
  `tests/db/expire-lapsed.test.ts` (a âncora). `tests/unit/profile-allowance.test.ts` sem mudança.

## Perfil extra soma ao teto e é neutro no degrau (29/11/2026, Famílias e Escolas, lote 13)

- `FulfillmentSpec.extraProfiles?` (`domain/entitlement/fulfillment.ts`, `extraProfilesOf`): vem do
  catálogo (`content.extraProfiles` da oferta `perfil-extra-mensal`, injetado no item primário) e o
  `catalog-http.gateway` só guarda inteiro positivo. Congelado no snapshot como o `maxProfiles`.
- `GetProfileAllowanceService`: as matrículas ativas COM `extraProfiles` saem da regra de sempre
  (MAX dos `maxProfiles`, padrão legado, curso para pais, assentos vivos) e SOMAM por cima:
  `teto = base + Σ extraProfiles`. Comunidade (2) + um perfil extra = 3; dois = 4; legado 3 + 1 = 4;
  perfil extra sozinho = 1 (a base sem matrícula Kids é 0). Expirada não conta.
  `tests/unit/profile-allowance.test.ts` segue travando o teto da Comunidade.
- Degrau: o SKU `perfil-extra` é neutro (`FAMILY_TIER_NEUTRAL_PRODUCT_SKUS` do core). O espelho SQL
  do ranking (`countsAsOtherEntitlement`, `gamification.repository.ts`) ganhou o
  `notInArray(sku, ...)`. Casos novos em `tests/fixtures/family-tier-cases.ts` (só perfil extra,
  e junto do plano pelo código, da instituição e da Comunidade), conferidos também no Postgres real
  por `tests/db/ranking-sql.test.ts`.
- Comprar o SEGUNDO perfil extra hoje esbarra na trava de "mesmo produto" do mini checkout: a
  quantidade é decisão do lote 15.

## O degrau da família e as travas (29/11/2026, Famílias e Escolas, lote 12)

A régua é a do core (`@sistemazero/core/family-tier`), sempre pela CONTA (o perfil Kids herda a
conta responsável). Trava NEGATIVA: só a conta com APENAS matrículas da instituição
(`sourceId` `institution:...`) e/ou do plano pelo código (oferta `plano-familia-codigo*`) perde o
Arquipélago, o ranking/liga gerais e a publicação no Mural dos Criadores; qualquer outra matrícula
ativa mantém tudo. A visita ao Mural (`mural-dos-criadores-visitante`) é neutra.
- `domain/entitlement/family-tier.ts`: `familyTierEntitlementOf` (matrícula → o que a régua lê:
  `accessType`, `sourceId`, `courseRef`, `snapshot.sku`, `snapshot.offerSlug`) e
  `familyTierOfEntitlements`.
- `AccessCheckService.execute` devolve também `familyTier` e `fullPlan` (o hub lê no
  `/members/internal/access-check`; campos novos, opcionais no tipo) e ganhou `familyTier(conta)`.
- `GET /members/internal/arquipelago/degrau?accountId=` (token `ARQUIPELAGO_MEMBERS_TOKEN`, dep
  `degrau`; sem ela, 424) → `{degrau, planoCompleto}` (`DegrauDosMembrosSchema`). Rota nova, e não
  campo no `/jogador`: aquele formato é estrito no serviço do jogo.
- Coorte do ranking e da liga GERAIS (`activeAudienceAccessPredicate`, usado por `getRanking`,
  `listRanking`, `rankProfiles`, `hasActiveAudienceAccess` e `listLeagueCohort`): além da matrícula
  da audiência, `accountHasFullPlan` (EXISTS sobre `entitlements` com o apelido
  `full_plan_entitlements`; ⚠️ dentro do `sql` cru o apelido sai só com o nome, por isso o FROM
  escreve a tabela e o apelido). `countsAsOtherEntitlement` espelha `familyTierOrigin`: SKU e
  oferta só valem quando o valor no snapshot é TEXTO (`jsonb_typeof(...) = 'string'`, como o
  `typeof` do TypeScript; snapshot antigo com outro tipo, ou que nem é objeto, conta como outra). O
  falso em memória (`accountHasActiveAudienceAccess`) aplica a mesma régua do core.
- **Motivo próprio da recusa (revisão do lote):** `GetLeagueService` e
  `GetRankingLeaderboardService` (dep nova `familyTier`, o `AccessCheckService`) respondem **403
  `RANKING_NOT_IN_PLAN`** (`RankingNotInPlanError`) quando a conta está fora da coorte por causa do
  degrau (`generalRankingRefusal`, `application/gamification/general-ranking-access.ts`); sem
  matrícula segue `ACCESS_DENIED`. A tela da criança mostra um recado neutro em vez de "Placar em
  pausa" (CLAUDE.md do Kids). Teste: `tests/integration/ranking-not-in-plan.test.ts`.
  - ⚠️ `RANKING_NOT_IN_PLAN` só quando a conta TERIA acesso àquela vitrine sem a trava
    (`outsideRankingByFamilyTier`: degrau não completo E `hasActiveAudienceAccess(..., {
    ignoreFamilyTier: true })`, o predicado de sempre sem o `accountHasFullPlan`). A conta do plano
    pelo código (Kids) pedindo o ranking adulto segue `ACCESS_DENIED` (revisão da chave do ranking).
  - **"Meu perfil" (`/gamification/me?ranking=true`):** sem posição por causa do degrau, a leitura
    devolve `rankingNotInPlan: true` (`GetGamificationService`, dep nova `familyTier` = o
    `AccessCheckService`; só consulta quando pediu o ranking e ele veio nulo; falha = sem o campo).
    A tela mostra o recado do `/ranking` em vez do convite a praticar.
- Não regressão: `tests/fixtures/family-tier-cases.ts` grava cada tipo de matrícula de hoje pelos
  serviços de produção (compra, assinatura, equipe, presente, legado) e os casos novos;
  `tests/unit/family-tier-regression.test.ts` (rota do degrau, access-check e coorte em memória) e
  o SQL real no fim de `tests/db/ranking-sql.test.ts` (`TEST_DATABASE_URL`).
- **A chave dos pais "Deixar <nome> aparecer no ranking"** (`parent_controls.ranking`, do lote 2;
  sem linha = aparece). Desligada, o PERFIL sai do ranking e da liga GERAIS para os outros:
  `shownInRanking` (`gamification.repository.ts`, subconsulta sem correlação
  `user_id not in (select user_id from parent_controls where ranking = false)`) entra em
  `getRanking` (coorte E o próprio perfil: `null`), `listRanking`, `rankProfiles` e
  `listLeagueCohort`; não aparece na lista de ninguém e não ocupa posição (quem estava atrás sobe).
  ⚠️ Só no Kids: o perfil-padrão das contas antigas tem o id da conta, e a chave dele não pode tirar
  o adulto do ranking adulto. O falso em memória espelha (`hiddenFromRanking`, lê o
  `InMemoryParentControlsRepository` passado em `sources.parentControls`).
  - Para a própria criança, `GetLeagueService` e `GetRankingLeaderboardService` (dep nova
    `parentControls`, o `ParentControlsService`) respondem **403 `RANKING_HIDDEN_BY_PARENT`**
    (`RankingHiddenByParentError`, `assertShownInRanking` em `general-ranking-access.ts`), depois da
    conferência de acesso e, na liga, ANTES do `ensureTier` (o perfil fora não ganha lugar na liga).
    Falha ao ler as chaves sobe (a tela tenta de novo), como na gamificação.
  - Onde mais a posição some (decisão do lote): o perfil público e o "Meu perfil"
    (`/gamification/me?ranking=true`) recebem `ranking` nulo (o `getRanking`); a área dos pais
    (`children-stats`) devolve `rankingPosition: null` para essa criança. O ranking do Admin
    (`/admin/gamification/ranking`) mostra o mesmo placar das crianças, sem ela. XP, sequência,
    conquistas e moedas continuam iguais; ligar de novo devolve a posição na hora.
  - **Liga: só a semana CORRENTE.** O `listLeagueCohort` aplica a chave só quando a semana pedida
    é a corrente de `now` (`weeklyPeriodKey(localDateSaoPaulo(now))`). A semana já fechada, que o
    `ensureTier` refaz sob demanda para promover/rebaixar, não muda quando os pais mexem depois
    (quem resolvesse antes e depois da troca veria tamanhos e posições diferentes). O perfil que
    estava na liga daquela semana conta nela; a matrícula da conta continua lida no `now`, como
    antes do lote (deriva antiga, aceita).
  - **Paginação do ranking geral: deriva aceita.** O cursor amarra o XP ao instantâneo MVCC da
    primeira página, mas a coorte (matrículas, degrau e esta chave) é lida a cada página: os pais
    ligarem ou desligarem entre a página 1 e a 2 desloca as posições, como uma matrícula que vence
    no meio. Amarrar a visibilidade ao instantâneo pediria o histórico de `parent_controls`; não
    vale o custo para uma lista que a criança relê ao voltar.
  - Testes: `tests/integration/ranking-hidden-by-parent.test.ts` (inclui a semana fechada) e o
    SQL real em `tests/db/ranking-sql.test.ts` ("chave dos pais no ranking e na liga gerais", com a
    semana corrente e a anterior; o `ensureTables` aplica a `0177` e cria `league_membership`
    quando faltam; no "degrau da família", `ignoreFamilyTier` = a régua de antes em cada caso).

## O Mapa de habilidades: a soma e a cobertura (28/11/2026, Famílias e Escolas, lote 6)

- **Soma por criança:** `LearningRepository.skillFacts` lê as partes concluídas
  (`lesson_section_progress.completed_at`), as verificações do projeto (`lesson_evidence`
  `section_project`, só `payload -> 'results'` sai do banco) e a estrutura PUBLICADA das aulas
  citadas, dos cursos publicados da vitrine. `childSkillsView` (`domain/learning/skill-practice.ts`)
  soma por habilidade: cada parte concluída e cada objetivo cumprido pela PRIMEIRA vez (`passedBefore`:
  o que já tinha passado antes das verificações lidas não conta de novo, consulta com
  `jsonb_array_elements` só para as partes com aprovação lida); as leituras ficam com as 2.000 linhas
  MAIS NOVAS; quiz
  não entra (post-it da B6). A marcação vem da estrutura de AGORA. O `GetChildrenStatsService`
  devolve `skills` (semana, mês civil de SP e o fato da habilidade da semana); falha vira `null`.
  O e-mail semanal (`childSummary`) diz "Praticou …", a habilidade da semana e a dica.
- **Cobertura:** `GET /members/admin/skills/coverage?audience=` (equipe; borda
  `members-admin-skills-coverage`; sem a leitura montada, 424) → `{courses}` com partes, objetivos e
  questões marcados das aulas publicadas (`DrizzleSkillsCoverageRepository` +
  `buildSkillsCoverage`, cursos `learner = child` fora do arquivo).
- Testes: `tests/unit/skill-practice.test.ts`, `tests/unit/skills-coverage.test.ts`, o fim de
  `tests/integration/children-stats.test.ts` e de `tests/unit/parent-report.test.ts`, e o SQL dos dois
  em `tests/db/learning-migrations.test.ts` (`LEARNING_QA_DATABASE_URL`).

## Habilidades nas aulas (28/11/2026, Famílias e Escolas, lote 5)

`skills` (ids de `@sistemazero/core/skills`) declarado nos DTOs da parte, dos dois objetivos e da
questão do quiz (sem isso o `normalize` do Elysia apagaria o campo do rascunho e a promoção para a
produção o recusaria); a importação do manifesto leva o da parte; `validateQuizAuthoring` confere o
da questão. ⚠️ As revisões não dependem da marcação: `quizGateFingerprint`, `blockRevisionFingerprint`
(quiz) e a revisão da parte (`completionWithoutSkills` no `SectionProgressionService`) tiram
`skills`, então marcar não apaga tentativas nem resultados guardados; sem marcação o JSON é o de
antes. A view do aluno não leva o campo. Teste: `tests/integration/skills-marking.test.ts`.

## Tempo de uso da área da criança (28/11/2026, Famílias e Escolas, lote 4)

Tabelas `usage_time_days` (segundos por perfil e dia de São Paulo, teto 86400) e
`usage_time_clocks` (o relógio de cada perfil: a hora do último batimento de qualquer aba e a aba
que o mandou, `last_tab_id`; a linha também é a trava `FOR UPDATE`), migration `0178`. O batimento
leva `tabId` (uma por página): só a pausa da aba que bateu por último para o relógio. A regra é pura no core
(`advanceUsageClock`, `usageStatus`, `childUsageView` em `@sistemazero/core/usage-time`).
`UsageTimeService`:
- `POST /members/usage/heartbeat` `{action: beat|pause}` → `UsageStatus` (`todaySeconds`,
  `limitMinutes`, `remainingSeconds`, `warn`, `blocked`, `counted`). Só conta a criança na sessão
  dela (`x-auth-kids-context: student`, sem `x-auth-impersonator-id`, sem papel da equipe); o resto
  recebe o estado neutro (nunca fecha). O limite e o aviso vêm de `parent_controls`.
- `GET /members/usage/today`: o mesmo estado, sem contar (o layout do Kids).
- `GET /members/parents/children/:profileId/usage` → `{usage: ChildUsageView}` (hoje e os 7 dias),
  com a posse das chaves dos pais (`ParentControlsService.read`); sessão de perfil 403.
- A exclusão de conta apaga as duas tabelas e `parent_controls` (por conta e por perfil).
- Testes: `tests/integration/usage-time.test.ts` e o SQL em `tests/db/usage-time.repository.test.ts`
  (`TEST_DATABASE_URL`) e no teste de purga.

## O protetor de sequência não é mais vendido (28/11/2026, Famílias e Escolas, lote 3)

O ECA Digital veda mecanismo pago que force o retorno da criança. `POST
/members/gamification/streak-freeze/buy` responde **410 `STREAK_FREEZE_RETIRED`** para todos os
públicos (a rota fica para o app antigo receber uma recusa clara); saíram o
`BuyStreakFreezeService`, o `buyStreakFreeze` do repositório e do falso, o `STREAK_FREEZE_PRICE`
e o `MaxFreezesError`. Os protetores já guardados seguem valendo e as moedas NÃO voltam (decisão
registrada em `docs/familias-e-escolas/CONTROLE.md`). O protetor grátis do mês, o teto
`MAX_STREAK_FREEZES` e as férias continuam. O enum `spend_streak_freeze` fica (histórico do
extrato). A chave dos pais `streak` (de `parent_controls`) só esconde a sequência na tela; a
contagem continua sendo gravada. Testes: `tests/integration/gamification.test.ts` e
`tests/integration/privileged-coins.test.ts`.

## Chaves dos pais por criança (28/11/2026, Famílias e Escolas, lote 2)

Tabela `parent_controls` (migration `0177`): uma linha por PERFIL com as chaves da aba Limites da
área dos pais (conversa com o Zappy, sequência, Clube, ranking, limite por dia, aviso antes do fim).
Sem linha vale `DEFAULT_PARENT_CONTROLS` (`@sistemazero/core/parent-controls`): tudo ligado e sem
limite, a plataforma de antes. `ParentControlsService`:
- `GET|PUT /members/parents/children/:profileId/controls`: só a CONTA (sessão de perfil e
  `x-auth-kids-context: student` recebem 403; suporte só lê); a posse é conferida em
  `kids_journey_earned` (perfil + conta); perfil de outra família = 404. O perfil-padrão das contas
  antigas (id = conta) também tem chaves.
- `aiChatAllowed(actor)`: equipe e adulto passam; no Kids lê a chave do perfil. Aplicada em
  `/ai-usage/consume` (recusa 200 `{allowed:false, scope:'parent'}`, sem consumir; revisão da E6:
  `aiChatBlock` responde `scope:'school'` e `message` quando a escola desligou), na pergunta
  nova ao Zappy (`/internal/zappy/questions`, 403), na reserva/despacho de `studio-ai/usage` (403)
  e no `canGenerate` do Pensa Kids. Frase única `AI_CHAT_OFF_MESSAGE`.
- `GetGamificationService` (Kids, não equipe) devolve `parentControls` junto e NÃO mexe nas
  conquistas: o Zappy conquistado continua conquistado na Jornada (o review mostrou que tirar `ai`
  das capacidades fazia a Jornada pedir de novo um prêmio já ganho). Quem usa IA confere a chave.
  Falha ao ler as chaves derruba a leitura (nunca libera a IA por engano).
- Posse do perfil: `kids_journey_earned` e, sem a linha (perfil criado sem a política publicada),
  a reserva `AuthGateway.verifyProfileOwnership` (`POST /auth/internal/profiles/ownership`).
- Testes: `tests/integration/parent-controls.test.ts`, `tests/unit/studio-ai-usage-parent-controls.test.ts`
  e o SQL em `tests/db/parent-controls.repository.test.ts` (`TEST_DATABASE_URL`).

## Bloco de aula do Molda (29/11/2026, migration `0179_molda_block`)

Espelho do bloco `pinta`, para modelagem 3D. Forma e régua no core (`MoldaLessonBlock`,
`moldaLessonBlockIssue`): `{kind:'molda', start:{kind:'empty'}|{kind:'template',templateId},
modelName, purpose?, allowTools?: 'basic'|'intermediate'|'professional', maxTriangles?, artSlot?:
{name}}`. Sem documento autorado, sem galeria e sem cadeia.

- **Migration**: `ADD VALUE IF NOT EXISTS 'molda'` (`lesson_block_kind`) e `'lesson-molda'`
  (`creation_tool`), os dois no FIM do array do schema. O `db:generate` re-propôs o `pinta_recovery`
  da 0176 e ele foi tirado. Aplicada num Postgres 16 descartável (histórico real até a 0176, depois
  `db:migrate` só com a 0179) e conferida por `pg_enum`.
- **Entrega**: `POST /members/lessons/:lessonId/blocks/:blockId/molda-submission`
  `{scene (sceneToJson, formatVersion 2), message?, messageSpoken?, fingerprint?}` →
  `{submittedAt}`; `GET` → `{scene | null}`. Mesma tabela/service do Estúdio e do Pinta
  (`SubmissionBlockKind` com `molda`, `SUBMISSION_LIMITS.molda` = `MAX_MOLDA_LESSON_CHARS`
  1.800.000). O service passa o modelo pelo `readSceneDocument` de `@sistemazero/molda/scene-document`,
  confere `maxTriangles` (`sceneTriangleCount`) e guarda o JSON canônico. Erros: 404
  `MOLDA_BLOCK_NOT_FOUND`, 400 (modelo inválido, outra geração, acima do teto), gate da conclusão 409
  `MOLDA_GATE_NOT_SUBMITTED`. Projeção: `moldaState` (forma do `studioState`). Ficha 360:
  `molda_submission`. Rascunho na conta: tool `lesson-molda` (`itemId` = bloco).
- **Vaga de arte**: o Molda preenche vagas como o Pinta (`ArtSlotCourseBlock` `molda`); o modelo
  entra nos MATERIAIS do jogo (só `add`; `replace` é o problema `replace-model:…`). Colisão em
  modo `add` (`add-collision:…`) é contra imagem OU modelo 3D do jogo, para o Molda e para o Pinta
  (review de 29/11/2026: o member-shell acha o material pelo nome em todos os tipos). `studioGameModelNames` (domínio) e o `modelNames` do SQL
  de `listArtSlotBlocks` (`asset->>'kind' = 'model3d'`) se espelham. `GET …/art-slots` traz
  `assetKind: 'image' | 'model3d' | null` por vaga.
- **Review de 29/11/2026**: o DTO só exige `formatVersion` INTEIRO (a geração é do leitor, então
  outra geração recebe "Atualize a página e abra o modelo no Molda antes de enviar."); o uso das
  ferramentas conta as entregas de bloco `molda` (`molda.deliveries`); o restauro
  (`studio-submission-restore.ts`) confere também o `maxTriangles` do bloco e o
  `MAX_MOLDA_LESSON_CHARS`.
- Testes: `tests/unit/molda-block.test.ts`, `tests/integration/molda.test.ts` (outra geração, 413,
  POST da rota do Pinta), o bloco Molda de `lesson-drafts.test.ts` (rascunho `lesson-molda`,
  `MOLDA_GATE_NOT_SUBMITTED`, "modelo 3D" desatualizado), os blocos Molda de
  `art-slots-course`/`art-slots-read` e, contra Postgres, `tests/db/{art-slots-sql,gating-block-sql,
  block-update-preserves-submissions,studio-submission-restore,tool-usage-sql}.test.ts`.

## Política aceita no resgate de presente (27/11/2026)

`POST /members/webhooks/grant-manual`, `mode: offer` e `useOfferAccessPolicy: true`, aceita
`accessPolicy` opcional, no mesmo formato da compra. Quando presente, o prazo e o snapshot usam
essa política, congelada no claim do referrals, com `anchorAt` do resgate. Sem o campo, continua
usando a oferta atual para compatibilidade. Isso evita que uma retomada ganhe o prazo que o
catálogo passou a ter depois. Publicar o Members compatível antes do referrals que envia o campo.


## "Começaram o curso do presente" (25/11/2026, Admin)

`POST /members/admin/course-starts` `{courseSlug, userIds (até 500)}` → `{started}` (staff+, rota
`members-admin-course-starts` no gateway; curso inexistente 404). A régua de progresso por CONTA
saiu dos lembretes para `loadCourseAccountProgress` (`course-reminders.repository.ts`: perfil→conta
pelo `loadOwnerClaims` + a própria conta), que `DrizzleCourseStartsRepository` e os lembretes usam.
Teste da rota: `tests/integration/course-starts.test.ts`; SQL em `tests/db/course-reminders.repository.test.ts`.

## Oferta de venda do curso para pais (25/11/2026, Lote 6)

`metadata.salesOfferRef` (jsonb, sem migration): o slug da oferta de venda no catálogo que a área
dos pais vende no curso fechado, pelo mini checkout. DTO do curso `salesOfferRef` (slug ou vazio);
no PATCH AUSENTE preserva (régua do `studioUnlockBlocks`), `null`/vazio limpa; o create grava pelo
`buildCourseMetadata`. `CourseView.salesOfferRef` e `CatalogCourseView.salesOfferRef` +
`description`; o catálogo dos pais (`learner=parents`) traz também `lessonsCount` (aulas publicadas,
`countPublishedLessonsByCourseIds` numa consulta). O preço NÃO é resolvido aqui: o member-shell lê
a oferta no catálogo. Testes: fim de `tests/integration/parents-course.test.ts`.



## Lembretes do curso (25/11/2026)

`SendCourseRemindersService` (`application/renewal-reminder/send-course-reminders.service.ts`) roda
no MESMO ciclo e advisory lock dos avisos de fim do acesso, com o mesmo quarteto de envs +
`FUNNEL_URL`. Candidatos (`DrizzleCourseRemindersRepository`): matrícula ATIVA de curso
(`access_type='course'`), sem `subscription_id`, fora do Desafio (`CHALLENGE_COURSE_REFS`), não
vencida, de compra única (`source_kind='payment'`) ou presente (`manual` + `scholarship:%`), sem o
lembrete de conclusão em NENHUMA matrícula da conta para o curso, das mais novas para as mais
antigas, em páginas de 500 por cursor (o ciclo lê todas, teto de 200 páginas: a matrícula antiga
não fica sem a vez). O progresso é por CONTA com a posse
perfil→conta do Desafio (`loadOwnerClaims`, agora exportada) + a própria conta (o guia dos pais).
Regra pura (`domain/entitlement/course-reminders.ts`, janela de 72 h a partir de quando passa a
valer; cada lembrete uma vez por matrícula):
- `course_not_started`: nenhuma atividade nas aulas publicadas, 2 dias depois de `granted_at`;
- `course_stalled`: começou, não concluiu, 7 dias depois da atividade mais recente (navegação,
  partes, blocos, tentativas, entregas, posição de vídeo, conclusões);
- `course_completed`: algum perfil concluiu TODAS as aulas publicadas; logo depois da conclusão.
Cada lembrete sai uma vez por CONTA e CURSO: `sentKinds` junta os enviados de qualquer matrícula do
curso (ativa ou não) e o ciclo usa só a primeira matrícula vista de cada conta e curso, mesmo em
páginas diferentes (`oneCandidatePerCourse` dentro da página).
Dedupe em `entitlement_lifecycle_messages_sent` (coluna text, sem migration) com
`expires_on` = a data da concessão. Templates `course-not-started|stalled|completed[-adult]`
(`nome`, `curso`, `link`; a conclusão também `comunidade` = continuidade com
`utm_campaign=curso-concluido`). Link: Kids `<KIDS_COMMUNITY_URL>/login/responsavel`, guia dos pais
`<KIDS_COMMUNITY_URL>/pais/cursos/<slug>`, adulto `<COMMUNITY_URL>/cursos`. SQL conferido no histórico
real de migrations em `tests/db/course-reminders.repository.test.ts` (`COURSE_REMINDERS_TEST_DATABASE_URL`,
banco local `kids_journey_*`, declarada no CI). ⚠️ O cursor volta como Date do JS (ms) e `granted_at` tem
µs: o keyset compara e ordena por `date_trunc('milliseconds', granted_at)`, senão as matrículas do mesmo
milissegundo da fronteira da página eram PULADAS (achado do banco real, 25/11/2026).

## Lembretes dos cursos para pais (25/11/2026)

Curso para pais (`learner: 'parents'`, Kids) NÃO usa os lembretes da criança: cada um tem os seus
três e-mails, escritos para o conteúdo dele (`PARENTS_COURSE_TEMPLATES` em
`send-course-reminders.service.ts`; o guia usa `course-{not-started,stalled,completed}-vilao-em-aliado`).
Curso para pais novo sem os próprios cai nos neutros `course-*-pais`. Curso novo para pais =
escrever os três no seed do Messaging e acrescentar o slug no mapa.
O curso da Vivianne (`como-ajudar-seu-filho-autista-nas-frustracoes`) usa
`course-{not-started,stalled,completed}-autismo-frustracoes` (25/11/2026).

## Dias de surpresa do prazo divulgado (25/11/2026)

A oferta pode divulgar menos dias que o prazo real (`advertisedAccessDays` no topo de
`/catalog/offers/:ref/entitlements`). O grant por política de oferta (presente `useOfferAccessPolicy`)
e o grant de compra gravam `snapshot.advertisedAccessDays` só abaixo de um prazo real em dias
(`advertisedDaysFor`); o acesso continua o real. `listBonusDaysEntitlements` acha a matrícula de
CURSO ativa cujo fim divulgado (fim real menos os dias a mais) passou há até 72 h, e o
`SendAccessEndedMessagesService` manda uma vez `gift-bonus-days` (Kids, ao responsável, link
`<KIDS_COMMUNITY_URL>/login/responsavel`) ou `gift-bonus-days-adult` (`<COMMUNITY_URL>/cursos`), com
`nome`, `curso`, `dias` ("8 dias") e `data` (fim real). Dedupe no mesmo
`entitlement_lifecycle_messages_sent` com `message_kind = 'gift_bonus_days'` (coluna text, sem
migration). O grant grava também `snapshot.advertisedEndsAt` (fim divulgado calculado do fim
real DAQUELA concessão): a consulta usa essa data, então estender o acesso depois não move o
e-mail; os `dias` são os que faltam dela ao fim real de agora. Matrícula sem o campo cai na conta
antiga (fim real menos a diferença de prazos). Vale para presente e compra de prazo fixo. SQL conferido em
`tests/db/course-reminders.repository.test.ts` (fim gravado e calculado, janela, dedupe, público).
## Aquecer o contêiner do "Verificar projeto" (23/11/2026)

`POST /members/lessons/:lessonId/sections/:sectionId/project-check/warm` `{revision}` →
202 `{warming}` (`LearningService.warmProjectCheck` → `SectionProgressionService.warmProjectCheck`):
a mesma conferência da verificação (`requireLesson`, parte aberta fora da equipe, revisão de agora)
e, se a parte tem objetivo de execução JavaScript, `ProjectExecutionChecker.warm` (opcional na
porta). O adaptador manda `POST /v1/check/warm` com o MESMO `executionId` do `check`
(`check-<sha256(requester)>`; o executor coordena uma vaga por perfil/classe com posse exclusiva;
abas sobrepostas usam máquinas diferentes), sem esperar,
e no máximo uma vez por criança a cada 3 min (`warmIntervalMs`); falha só vai ao log e libera a
próxima tentativa. O 3D sai de `executionNeeds3dNavigation` (core), a mesma conta do Worker.
Python não aquece. Testes: o fim de `tests/integration/section-objectives-execution.test.ts` e de
`tests/unit/studio-runtime-checker.test.ts`.

## Molda Cenários: versões de cada ilha e "Voltar para esta versão" (21/11/2026)

- `GET /members/cenarios/publicacoes/perfis/:ilha/versoes` (JWT) → `VersoesPublicadas` do core:
  até `LIMITE_DE_VERSOES_LISTADAS` (20) versões, da mais nova à mais antiga, `atual` lido do
  apontador na MESMA consulta (`listarVersoes`). Autor = só o `autorId`.
- `POST /members/internal/cenarios/publicacoes/voltar` (HMAC do `member-shell`, `{ator, pedido}`,
  `PedidoDeVoltaSchema`: `operacaoId`, `perfil`, `versaoEsperada`, `publicacaoId`): copia manifesto,
  fonte e arquivos da versão escolhida numa versão NOVA (`versaoEsperada + 1`). Mesma autorização
  (`exigirEquipe`), mesmo CAS e mesmas travas da publicação (espaço, depois perfil); repetição por
  `operacaoId` precede o CAS (digest próprio, `digestDoPedidoDeVolta`). Arquivo sem confirmação ou
  com lápide em `cenario_blobs_saindo` → 409 `PUBLICACAO_CENARIO_SEM_ARQUIVOS`. Sem migration.
- ⚠️ Não existe poda de versões: TODAS guardam referências aos blobs (o jogo só LÊ a atual e a anterior).
- Testes: `tests/unit|integration|db/cenarios-publicacoes.test.ts` (o de banco com `CENARIOS_TEST_DATABASE_URL`).

## Meus testes no Pro do Estúdio Completo (20/11/2026)

`POST /members/studio/student-tests?audience=` (`StudioStudentTestsService`,
`application/studio/studio-student-tests.service.ts`): os testes que a criança escreve na aba
"Meus testes" do Pro em JavaScript, `{project, tests}`. Confere o acesso ao Pro do Estúdio Completo
(`FreeStudioAccessService.execute(actor, 'existing-pro', 'javascript')`), o projeto Pro com modelo
conhecido, cada teste pela régua do Pro (`isRunnableStudentTestRule(rule, 'javascript', 'pro')`:
texto, mensagens, estado do kit ou função exportada de `src`) e roda no MESMO
`ProjectExecutionChecker` do "Verificar projeto" (`requester` = o perfil). UM lote por pedido
(`studentTestServerBatches` do core: até 8 testes e 40 s de espera); mais que isso é 400 (o
Estúdio manda em sequência). O projeto que NÃO COMPILA não é recusa: o executor responde 200 com
nada passando ("O projeto não compilou: …"), e o Estúdio mostra "o jogo deu erro durante o teste",
a frase do JavaScript clássico e do Python (22/11/2026). A recusa de verdade (projeto grande
demais, forma que o executor não aceita) volta como 400 com o motivo; fora do ar e ocupado seguem
424/429. Nada é guardado. Corpo até o teto do Estúdio
(`bodyLimitForPath`). Teste: `tests/unit/studio-student-tests.service.test.ts`.

## Identidade pública e certificado (full review da Aula 7, 19/11/2026)

O emissor recebe `profileSession` obrigatório da fronteira autenticada: `kids-context=student`,
claim de nome de perfil ou IDs distintos. Perfis legados podem ter UUID igual à conta.
Primeira emissão infantil exige nome completo confirmado no Auth; replay mantém o certificado
imutável e não depende de nova consulta de identidade.

`PublicLiveIdentities` projeta os apelidos completos atuais de participantes, mensagens antigas e
mídia Kids, sem usar nomes antigos das inscrições. As consultas em lote ao Auth ocorrem DEPOIS
que a transação libera a conexão. A projeção redige UUIDs de colegas depois de resolver os nomes.
Professoras e turmas adultas mantêm seus nomes. Falha/ausência de perfil usa `Criador(a)`.
A composição real precisa passar `publicIdentities` ao `LiveService`.
Regressões: `live-public-identities`, `live-contract-1410`, `certificate` e `public-author-identities`.


## Recursos de relevo do Molda Cenários (17/11/2026, migration `0157`)

- `POST /members/cenarios/cenarios/:id/recursos/reservar`: reserva até 50 peças por chamada no espaço autorizado do cenário. Papel `terreno`, MIME `application/octet-stream`, 8.474 bytes, mesma cota e PUT imutável dos modelos.
- O BFF confere SHA-256 e cabeçalho SZHT e chama `POST /members/internal/cenarios/lotes` por HMAC de `member-shell`. Ator, cenário, espaço, lote e provas são conferidos; uma chamada JWT comum não confirma arquivos.
- `gravarLote` confirma recursos e grava a edição na mesma transação, depois do CAS/idempotência, sob a trava do espaço. A base precisa referir todas as peças confirmadas, com mínimo/máximo iguais ao cabeçalho. Falhas fazem rollback.
- Histórico, fotografias e cópias protegem os hashes de terreno. Apagar mundo/cenário devolve `{apagar: chaves[]}` só dos arquivos sem referências, para a limpeza do BFF. Outra conta nunca divide o mesmo objeto de armazenamento.
- `ehImagemDeCenario` enumera os papéis de imagem explicitamente; um terreno não pode servir de capa. O núcleo e os testes de fronteira continuam sem Three/React/IO.

## Molda Cenários: abertura pronta, faixas e mundos por criança (20/11/2026, lote 10)

- **Abertura com o Molda.** Nos modos `lista` e `aberto`, quem não é da equipe precisa também do
  Molda (`AberturaDosCenarios.produto`, `application/cenarios/molda-dos-cenarios.ts`): o produto
  pela conta (`creativeToolAccessRef('molda', público)`, o cache curto da posse das criações, que a
  revogação de matrícula apaga) e a capacidade `molda` na jornada de quem pede (Kids: a do perfil;
  adulto: a jornada adulta). Sem a conferência ligada, só a equipe. O "pode" fica 60 s na memória.
- **Faixas de ferramentas.** O catálogo é `FAMILIAS_DA_OFICINA` de `molda-cenarios-core/v2`
  (`faixas.ts`), com as três faixas do Molda. `aplicarMudanca` compara o documento antes e depois
  (`familiasTrancadas`) e recusa com 403 `CENARIO_FERRAMENTA_TRANCADA` (`details.familias`) o lote
  de quem não é da equipe que cria ou muda uma família fora das faixas
  (`AberturaDosCenarios.faixas`, a régua do Molda: no adulto sem currículo, `molda` dá todas).
  Desfazer, refazer e voltar a uma versão (`restaurarRevisao`) não passam pela conferência.
  Criar, editar e publicar conjuntos exigem `objetos.conjuntos` (intermediário). O relevo
  esculpido não diz qual ferramenta o fez: rampa, platô, ruído e erosão só a tela tranca.
- **Mundos por criança.** Numa sessão de perfil, o espaço da família lista e abre só os mundos que
  o perfil criou (`podeNoMundo`); o de um irmão responde "não existe". Bibliotecas e os rascunhos
  de conjunto delas seguem da família; fora de sessão de perfil, a conta vê todos.
- **Cota da conta.** `CENARIOS_COTA_DA_CONTA_MB` (opcional, padrão 2048; criar no Railway antes de
  pôr no `.railway/variables.ts`). Vale também para os espaços que já existem: a cota guardada é
  trocada no próximo uso (`definirLimiteDaConta`). O espaço da equipe não muda.

## Molda Cenários: bibliotecas, mundos e cenários 3D (16/11/2026, migration `0151`)

Os dados da oficina de cenários 3D (`@sistemazero/molda-cenarios`). Plano da reforma em
`docs/plans` ainda não existe; o desenho está no pacote `molda-cenarios-core` (`src/v2`).

```
Espaço (a conta, ou o da equipe) → Bibliotecas → Modelos
                                 → Mundos → Cenários (documento v2 + registro de lotes)
```

- **Dono é o ESPAÇO** (`cenario_espacos`). O da conta tem **o id da própria conta** (no Kids a
  família compartilha; `criado_por` guarda o perfil); o da equipe é um só, com id sorteado, e vale
  para `isPrivilegedActor` fora de sessão de suporte (`podeNoEspaco`). O acervo licenciado mora nele
  e nunca aparece para outra conta. Biblioteca `restrita` só existe no espaço da equipe.
- **Abertura**: `CENARIOS_MODO` = `desligado` (padrão) | `equipe` | `lista` | `aberto`, e
  `CENARIOS_LISTA` (contas, separadas por vírgula). `GET /members/cenarios/acesso` responde
  `{aberto}`; toda outra rota recusa com 403 `CENARIOS_FECHADOS`. ⚠️ Variável nova: criar no painel
  do Railway antes de entrar em `.railway/variables.ts`.
- **Arquivos** (GLB do modelo, miniatura, capa): bucket UGC, `cenarios/<espaço>/blobs/<sha256>`,
  por conteúdo e sem dividir entre espaços. O navegador pede a RESERVA (`…/modelos/reservar`, até
  50 por chamada, conta na cota por 1 h), sobe direto por URL assinada pelo BFF e o **BFF** afirma
  que chegou nas rotas internas (`POST /members/internal/cenarios/modelos` e `/capa`, HMAC,
  `x-consumer-id: member-shell`, ator no corpo). O navegador nunca confirma arquivo. Cota: 2 GB por
  conta, 20 GB na equipe, separada do 1 GB das criações.
- **Cenário**: o documento é o `molda-cenario` v2 inteiro num jsonb; `POST …/cenarios/:id/lotes`
  `{revisaoEsperada, comandos, operacaoId}` roda o `executarLote` do core no servidor, troca só na
  revisão esperada (409 `CENARIO_DESATUALIZADO` com `details.revisaoAtual`) e guarda o lote em
  `cenario_lotes`. O mesmo `operacaoId` de novo devolve a revisão já gravada, sem aplicar outra
  vez. Lote recusado: 422 com `details.problemas`. Modelo citado no documento precisa de arquivo
  confirmado NO MESMO espaço (409 `details.digests`). Corpo do lote até 1 MB (`bodyLimitForPath`).
- **Apagar** modelo ou biblioteca solta o arquivo só quando nenhum modelo nem cenário do espaço o
  usa (a consulta olha `documento -> 'modelos'`). Quem apaga o objeto no bucket é o BFF, com os
  digests que a rota devolve.
- **Exclusão de conta**: a purga apaga o espaço da conta (FK em cascata leva o resto) e o job de
  limpeza ganha o prefixo `cenarios/<conta>/`; o Admin tenta o mesmo prefixo na hora.
- ⚠️ **Subconsulta numa seleção de uma tabela só**: o drizzle escreve a coluna de fora sem a tabela
  (`"id"`) e o Postgres a resolve na tabela de DENTRO quando ela também tem `id`. A contagem de
  cenários por mundo dava sempre zero. Use `deFora(tabela, 'id')` (`cenarios.repository.ts`).
- ⚠️ **Ordem dos nomes**: listas pequenas são ordenadas em JS (`Intl.Collator('pt-BR')`); a de
  modelos, paginada, usa `busca collate "C"`. A ordenação padrão do banco depende de como o
  servidor foi criado ("Árvore" ia para depois de "Pedra").
- Testes: `tests/unit/cenarios.service.test.ts` e `tests/integration/cenarios.test.ts` (repositório
  em memória); SQL real em `tests/db/cenarios.repository.test.ts` (`CENARIOS_TEST_DATABASE_URL`,
  banco local `cenarios_*`, aplica o DDL da `0151`; sem a variável é pulado) e o caso dos cenários
  em `tests/db/user-data-purge.test.ts`.

## Presente por oferta: curso nomeado e Mural nos avisos (15/11/2026)

- `GET /members/webhooks/gift-course/:slug` devolve `{available, title, learner}` (`giftCourse` no
  `GrantManualEntitlementService`; título e `learner` só quando disponível, senão nulos). O
  referrals nomeia o curso no e-mail e manda o curso para pais à área dos pais.
- `POST /members/webhooks/grant-manual` `mode:'offer'` responde só `{ok, granted}` (sem prazo): o
  fim do presente é conta do referrals, a partir dos dias gravados no resgate.
- Avisos de fim do presente (`gift-expiry-2d[-adult]`, `gift-expired[-adult]`) levam também
  `curso` (título do curso do grupo, via `members.courses` no SQL) e `mural` (frase pronta quando o
  grupo inclui o Mural completo, vazia se não). Deploy do members ANTES do seed do messaging.

## Casa Morada: vários por encaixe e troféu único (01/12/2026)

O serviço não mudou de forma: grava e lê pela régua do core (ver o CLAUDE.md de lá). Agora
aceita vários objetos no mesmo encaixe (sem encostar), recusa troféu ou vitrine repetidos na casa
toda ("troféu repetido", também quando o outro está num cômodo que o PUT `scope: 'room'` não
mandou) e, na leitura, `reconcileMoradaHouse` deixa um de cada sem mudar a revisão. ⚠️ A regra de
vários por encaixe é mais permissiva: este serviço precisa estar no ar antes do quarto e do jogo
que gravam isso. Testes: os três casos de 01/12/2026 em `tests/unit/morada-house.service.test.ts`.

## Casa Morada (14/11/2026, implementação local)

- **Revisão de 26/11/2026 (full review do modo construção):**
  - `moradaBehaviorProblems`: uma instância por função do jogo (`behavior`) na casa inteira ("Um
    projeto funcional só pode estar em um lugar.") e, com `scope: 'room'`, nenhuma função que a casa
    guardada não tenha ("Esta função chega pelo jogo, não pelo quarto."): o Duplicar do quarto
    copiava a geladeira do jogo;
  - `presenceOwnedRemoved`: a peça paga que só era da criança por estar na casa guardada (fora do
    inventário, sem ser função) e que a casa nova não tem mais ENTRA no `room_inventory` antes da
    troca. Sem isto, tirar a peça (o salvar sozinho grava em 1 s) e desfazer a recusava para sempre
    ("Peça ainda não comprada"). Não dá nada novo: a peça já tinha sido aceita;
  - ⚠️ o Arquipélago compila o motor do core (`moradaPlace`) no bundle dele: mudar as regras do
    core/members exige publicar o bundle do jogo junto (ver o CLAUDE.md do arquipelago).

- Revisão de ownership: leitura e CAS usam a mesma chave de dados `(userId, audience)`.
  O `accountId` vem do contexto autenticado, não do documento, e é reparado na escrita para
  recuperar registros históricos que guardavam o id da criança no lugar do responsável.
  Perfil, público e revisão continuam obrigatórios no filtro de atualização.
- Uma atualização do catálogo pode retirar modelos, pets, slots e texturas. A leitura usa
  `reconcileMoradaHouse`: omite recursos retirados e descendentes órfãos, sem mutar o documento
  guardado ou avançar revisão. Escrita continua estrita; JSON/estrutura corrompidos não são ocultados.
- `house.migrations` aceita o marcador `arquipelago-functions-v1`, conservado por união nas
  escritas da casa e do quarto. Ele registra importação idempotente, sem conceder progresso.

- `GET /members/house` entrega `{house, revision, owned}`; `PUT` recebe
  `{house, revision, scope?: 'room'|'house'}`. Revisão vencida responde 409 com `current`.
  O escopo `room` preserva o lote, os outros cômodos e suas instâncias. Não depende do acesso ao jogo.
- `morada_houses` (migration gerada `0149_morada_house`) é a fonte canônica. `room_state`
  permanece como leitura histórica. Cliente antigo não grava nem compra depois de existir casa nova.
  A carteira também confere a retirada sob a trava usada pelo reembolso, cobrindo compras em voo.
- **Preço (14/11/2026, a dona):** a Morada tem preço pela régua do avatar (`core/morada/pricing.ts` e
  `prices.generated.ts`, editorial, fora do catálogo gerado; proposta por `scripts/morada/propor-precos.ts`).
  Construção, a casa inicial e os canteiros são grátis; troféus e a estante de troféus
  (`MORADA_TROPHY_SHELF`, dada a quem tem a `estante-trofeus`) são por conquista. `owned` = troféus +
  estante + compradas (`room_inventory`) + as peças que já estão na casa (ninguém perde o que já pôs).
  `save` recusa peça paga ou bichinho sem posse; as funções do jogo (`behavior: objeto:`) passam.
  Compra: `POST /house/buy {pieceId}` (`BuyMoradaPieceService`, o mesmo `spendCoins` do quarto antigo,
  chave `morada-buy:<user>:<peça>`). `scripts/conceder-morada.ts` (ensaio; `--confirm`) grava no
  inventário as pagas que já estavam nas casas quando o preço chegou.
  Preços conferidos pela dona em 14/11 (sem `review`). `adultOnly` (as duas peças de cassino): no
  Kids não aparece no Meu quarto e a compra responde 404, como o chapéu de cerveja do avatar.
  A projeção `state.house` do quarto e do perfil público contém somente o cômodo do quarto.
  A porta interna `/casa` e o `house` do `/quarto` interno entregam a casa completa para visitas autorizadas.
- O contrato puro está em `core/morada/schema`: 600 instâncias e 512 KB, sem truncar.
  Posição local, ids estáveis, pais/slots, ciclos, dimensões, texturas e referências são validados.
  UGC continua no salvamento do jogo; a casa aceita vínculos `behavior`, sem bytes ou URLs de criações.
- `bun scripts/swap-morada.ts` faz somente ensaio. `--confirm` aplica a conversão e o reembolso
  histórico uma vez por perfil/público (`morada-refund-v1`). Galeria e troféus são preservados;
  pets mantêm a espécie quando há equivalente, e o pássaro é omitido. Não apagar o extrato nem conquistas.
  Publicação em 14/11/2026: migration e conversão aplicadas em staging e produção. Em produção,
  oito quartos Kids foram convertidos e seis perfis receberam 750 moedas; novo ensaio retornou
  zero pendências. Backups privados verificados precederam a escrita. Evidências e SHA publicado:
  `docs/operations/2026-11-14-morada-publicacao.md` (na raiz do repositório).
- SQL real: `MORADA_TEST_DATABASE_URL` deve apontar para banco local descartável `kids_journey_*`;
  sem ela, os dois testes de banco são pulados. Os testes de serviço e HTTP não precisam de Postgres.
  Evidência local: os dois testes SQL passaram em Postgres 16 descartável, incluindo CAS
  concorrente, públicos separados, ensaio, valor histórico, Galeria, troféus e repetição idempotente.

## Avatar do pack: a troca (13/11/2026)

`scripts/swap-avatar.ts` (regras em `infrastructure/persistence/drizzle/avatar-swap.ts`): devolve as
moedas gastas no avatar antigo (`avatar-refund-v3`, uma vez), tira do inventário o que não é do pack
e troca cada avatar antigo por um dos 200 sorteados de menino (`bankAvatar`, pelo id do perfil), com
a foto do banco `scripts/avatar-swap-bank.json` (foto no bucket público + as peças). Sem `--confirm`
é dry-run. ⚠️ Recusa rodar se o catálogo de agora sortear outra coisa para algum índice (a arte mudou
as peças grátis): gere o banco de novo (`member-shell/qa/avatar-banco-client.tsx`). O teste
`tests/db/avatar-swap.test.ts` confere o banco contra o catálogo (este caso roda sem banco de dados).

## Publicação de cursos pelo Admin (01/11/2026)

`application/course-publication` reúne o serviço, o worker e o processador da promoção.
`copy-adult` copia dentro do ambiente; `promote-kids` parte de staging e tem um único trabalho
persistido em produção. Não executar shell na requisição nem copiar bancos de alunos.
O operador `scripts/publish-course.ts` reutiliza o serviço canônico, com entrada JSON limitada.

Prévia e aprovação usam versão e hashes de origem/destino. Recursos ficam em tarefas duráveis;
publicação de grade, fontes do tutor e conclusão do trabalho são atômicas. Lease de 90 segundos,
renovação a cada 20, prazo de duas horas e adiamento de recurso por 30 segundos. Cancelamento,
perda de posse e edição concorrente impedem a publicação. Migrations 0145 a 0148.

As portas privadas de mídia vivem no Admin; Members continua sem domínio público. Promoção e
leitura da origem atravessam relays de Admin com destino fixo, tokens distintos e limites de
corpo. A origem só sai para um trabalho aprovado e atual. Nunca expor capturas, transcrições,
credenciais ou respostas do professor no DTO do navegador. Configuração parcial deve falhar.
Os testes de banco recusam destinos fora dos bancos locais nomeados explicitamente.
Guia operacional e variáveis: `docs/operations/publicar-cursos.md`.

## Sincronizar curso Kids para adulto (01/11/2026)

Operador em `scripts/release/sync-course-audiences.ts`; a entrada Railway em
`packages/members/scripts/course-audience-sync/run.ts` só carrega conexão e política. A regra pura
fica em `src/domain/course-publication/course-sync.ts`, sem Drizzle, e o executor transacional em
`src/infrastructure/persistence/drizzle/course-sync.ts`, com parser e política injetados. A cópia
de extratos fica em `course-knowledge-sync.ts`. CLI e serviço reutilizam essas regras, sem shell
na aplicação nem uma segunda cópia do publicador. Guia: `docs/operations/sincronizar-curso-kids-adulto.md`.
Cria o adulto ausente ou atualiza o existente e publica pela autoria canônica numa transação,
preservando identidade e dados dos alunos. A grade ativa é substituída: módulos e aulas excedentes
são arquivados (`archivedAt`, migration 0145), com os blocos das aulas, nunca apagados por cascata.
Leituras e contagens da grade excluem esses registros; o histórico e as conclusões ficam guardados.
Um retorno da aula recupera seu ID pelo mapa ou slug. Reordenar usa posições abaixo também do
histórico (`curriculumParkingPositions`). A cópia exige extratos atuais do Zappy e confere os
trechos reais, além dos cabeçalhos; `verify` não escreve. Preparação de mídia no Admin do mesmo ambiente, backup e plano com hashes,
recusa de edição concorrente, remapeamento persistido em `metadata.contentMirror`. Não transformar
essa operação explícita em sincronização automática ou chamar o composition root completo.

## Referência neutra de animação dos módulos, 31/10/2026

O módulo usa `animation: ModuleAnimation | null`, validado no contrato do core. POST/PATCH
aceitam o objeto completo, omissão preserva e null remove. Repositórios, views de equipe/aluno
e clones preservam a mesma referência. Não conferir só a extensão de uma URL.
A migration 0143 adiciona jsonb nullable. Ela não apaga a coluna anterior: a migração de mídia e
a retirada do consumidor antigo precedem o DROP operacional, conforme o plano da migração
ediSVG. O ORM novo deixa de ler a coluna anterior. Não regenerar snapshots históricos.
Testes de contrato/HTTP usam repositório em memória; DDL só em Postgres local descartável.


## Vaga de arte: o desenho do Pinta da aula no jogo do Estúdio (29/10/2026, etapa 1)

Design em `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`. Contrato PURO no core
(`@sistemazero/core/learning`, `art-slots.ts`): `PintaBlock.artSlot?: {name, replaces?}` (o desenho
preenche a vaga) e `StudioBlock.artSlots?: {name, mode: 'add'|'replace'}[]` (até 8; o jogo importa).
O nome da vaga tem a régua de um nome de imagem do Estúdio (`ART_SLOT_NAME_PATTERN`, até 48), porque
VIRA o nome da imagem. DTO TypeBox nos dois blocos; `assertBlockCoherent` recusa a vaga no Pinta de
galeria ou de exploração (precisa da entrega do próprio desenho) e as vagas no Estúdio de galeria.
A criança recebe só os NOMES (`STUDIO_MEMBER_CONTENT_KEYS` + `toMemberFacingStudioContent`; o Pinta
já ia inteiro). Testes: `tests/unit/art-slots-blocks.test.ts`, os de vaga em
`tests/integration/pinta.test.ts` e `core/src/learning/art-slots.test.ts`.

**Etapa 2, a conferência do CURSO (29/10/2026).** A régua é pura no core
(`artSlotCourseIssues`): vaga preenchida por dois desenhos; jogo importando vaga que nenhum desenho
preenche; vaga preenchida DEPOIS do jogo (ordem módulo → aula → PARTE da aula → bloco); `replace`
sem `replaces` ou com imagem que o jogo não tem; e `add` com o nome de uma imagem que o jogo já tem
(a quinta, fora da lista do design: o desenho colidiria com a imagem nos materiais). Cada problema
tem uma `key` estável, e quem grava compara antes × depois (`newArtSlotCourseIssues`): só recusa o
que a gravação CRIOU, **409 `ART_SLOT_CONFLICT`** com a frase da régua (nomeia aula e vaga).
- **Onde roda**, sempre com o repositório da transação da trava do curso (`withStudioAuthoringLock`,
  o `FOR UPDATE` da linha do curso): `guardArtSlots` em reordenar e excluir aula e módulo, e no
  `BlockAdminService` (criar, editar, excluir, reordenar; ele não tem rota, só os testes de banco o
  usam); `startArtSlotGuard` na publicação do rascunho (lê antes de trocar os blocos, confirma
  DEPOIS de gravar as partes, porque a ordem dentro da aula vem delas). A publicação só paga a
  leitura quando a aula tem vaga antes ou depois (`hasArtSlots`). A importação de manifesto vai ao
  rascunho e passa pela mesma publicação.
- **O "Conferir"** (`POST …/draft/validate`) simula: as vagas de agora com os blocos da aula
  trocados pelos do rascunho (`draftArtSlotIssues`), e devolve o problema como item da conferência.
- **A leitura** é `listArtSlotBlocks` (`art-slots.repository.ts`): blocos não arquivados do curso
  (aula rascunho inclusa) com vaga, e os NOMES das imagens do jogo tirados no banco (o projeto tem
  até 1,5 MB). ⚠️ Esse SQL espelha `studioGameImageNames` (`domain/course/art-slot-course.ts`); o
  falso em memória usa a função de domínio, então só `tests/db/art-slots-sql.test.ts` alcança o SQL.
- ⚠️ O falso de `withStudioAuthoringLock` agora é REENTRANTE (`AsyncLocalStorage`, como o `FOR
  UPDATE` na mesma transação) e DESFAZ módulos, aulas e blocos no erro (a conferência recusa depois
  de escrever). Testes: `tests/integration/art-slots-course.test.ts` e o SQL acima.

**Etapa 3, a leitura da criança (29/10/2026).** `GET /members/lessons/:lessonId/blocks/:blockId/art-slots`
(`GetArtSlotsService`, rota de gateway `members-art-slots`) → `{slots: [{name, mode, replaces, asset}]}`
na ordem das vagas do bloco de Estúdio. Régua do carryover: aula publicada e liberada, bloco numa
parte aberta, acesso pela CONTA e entrega pelo PERFIL (`getOne(userId, …)`, nunca de outra
criança). O desenho de cada vaga vem do bloco de Pinta em aula PUBLICADA do curso que a preenche
(`CourseRepository.findArtSlotFillers`, o primeiro em ordem de curso; `replaces` sai dele). Vaga sem
desenho publicado ou sem entrega volta com `asset: null`; vagas ilegíveis valem como nenhuma; bloco
que não é Estúdio é 404. Testes: `tests/integration/art-slots-read.test.ts` e o SQL em
`tests/db/art-slots-sql.test.ts`.

**Full review das vagas (29/10/2026).** (1) A busca do desenho da criança (`findArtSlotFillers`)
passou a usar a MESMA leitura da conferência (`listArtSlotBlocks`) com `artSlotFillers` do domínio:
sem bloco arquivado (antes pegava o bloco de Pinta arquivado por uma publicação) e na ordem com a
PARTE da aula; vaga ilegível vale como nenhuma. (2) `ArtSlotCourseBlock.published`: um Estúdio de
aula publicada que importa uma vaga preenchida só em aula NÃO publicada é o problema
`unpublished` ("Publique essa aula antes"); despublicar uma aula (rascunho `/unpublish` e
`LessonAdminService.update`) passa pela conferência, e o "Conferir" trata o rascunho como
publicado. (3) As chaves dos problemas não dependem da ordem dos blocos (`duplicate:<vaga>:<bloco>`
por bloco repetido, `order:<jogo>:<vaga>`, `replace-missing:<jogo>:<vaga>`): reordenar vagas
repetidas de antes não vira 409. (4) Vaga de arte em Pinta de MAPA é recusada (`tilemap` não vira
imagem sozinho). Testes: `tests/integration/art-slots-course.test.ts` (§review),
`tests/db/art-slots-sql.test.ts` e `core/src/learning/art-slots.test.ts`.

**Texto dos materiais na publicação (29/10/2026).** O item `text` do bloco `materials` aceitava
até 2000 caracteres no DTO de publicação (`MaterialsBlockSchema`), enquanto o core
(`isLearningManifest`) aceita 50000: a importação dos cursos do Faísca passava e a PUBLICAÇÃO
recusava ("Preencha os campos obrigatórios deste bloco"), porque o Passo a passo do projeto vai
inteiro num item de texto com a prévia em livro (3 a 15 mil caracteres). Hoje
`MATERIALS_TEXT_MAX_CHARS` = 50000, igual ao core. Teste: `tests/unit/materials-text-publish.test.ts`
(todo bloco de materiais com itens dos manifestos do Faísca passa no `parsePublishedLessonBlock`).
Achado pelo ensaio de ponta a ponta da vaga de arte (`community-kids/e2e-art-slots`).

## Leituras internas do Arquipélago (27/10/2026)

`interfaces/http/routes/arquipelago-internal.routes.ts`, prefixo `/members/internal/arquipelago`
(o mesmo da porta de moedas), S2S, nunca pelo gateway. Token PRÓPRIO
`ARQUIPELAGO_MEMBERS_TOKEN` no `x-arquipelago-token` (quem lê não move moeda; o das moedas não abre
estas rotas, teste em `tests/arquipelago-internal.routes.test.ts`). Sem o token, recusa tudo.

- ~~`GET /jornada`~~: saiu em 07/12/2026 (trilhas por faixa, T9), com a conferência do mapa das
  ilhas do lado do jogo.
- **Porta de moedas** (`arquipelago-coins.routes.ts`, token `ARQUIPELAGO_COINS_TOKEN`): teto
  SEMANAL de **100** moedas do jogo por pessoa (`ARQUIPELAGO_TETO_SEMANAL_DE_MOEDAS`, segunda a
  domingo em São Paulo, tudo ou nada, `WEEKLY_LIMIT`), separado do teto diário dos cursos. A conta
  que levou ao número está em `docs/arquipelago-regras.md`. Teste: `tests/db/arquipelago-coins.test.ts`
  (`ARQUIPELAGO_COINS_TEST_DATABASE_URL`, banco local `kids_journey_*`).
- **Roupas do jogo** (31/10/2026, §6.28 A21): `POST /members/internal/arquipelago/avatar/pecas` na
  mesma porta e token das moedas. Concede peças não grátis (pagas e da faixa `festa`) do catálogo do
  avatar no `avatar_inventory`
  (idempotente pela chave única), confere o dono como nas moedas, nunca cobra. Quem decide o que foi
  conquistado é o serviço do jogo. Teste: `tests/db/arquipelago-avatar.test.ts` (mesma variável).
  **B16 (31/10/2026; peças do pack desde 13/11/2026):** as oito roupas das festas são da faixa
  `festa` do catálogo do pack (`@sistemazero/core/avatar`, preço 0): comprar dá 409
  `AVATAR_PART_FESTA`, a tela as mostra com "Da festa" e vestir exige a posse. Só esta porta as entrega. `tests/unit/avatar-festa-conformance.test.ts` lê o
  `vestuario-festas.ts` do contrato pelo caminho e confere que a faixa é a `conquista` das festas.
- ⚠️ Railway: `ARQUIPELAGO_MEMBERS_TOKEN` é nome novo; criar no painel (members e arquipelago-api)
  antes de entrar no `.railway/variables.ts`.
- `GET /jogador?userId&accountId&audience` (`ArquipelagoReadsService.jogador`): posição na jornada
  (Kids: `earned.level`; adulto: `adultJourneyPosition`) e os blocos conquistados pela leitura SÓ
  de leitura `GetStudioUnlocksService.read` (a mesma união do Estúdio livre, sem congelar nada).
  Jornada do Kids indisponível → 424 `JORNADA_INDISPONIVEL`.
- `GET /aulas-concluidas?usuarios=a,b&de=ISO&ate=ISO` (29/10/2026,
  `ArquipelagoCourseActivityService` + `ArquipelagoCourseActivityRepository`, dep `aulas`): a hora
  de cada aula concluída (`lesson_completions.completed_at`) dessas pessoas (o id do PERFIL no
  Kids) na janela, uma linha por pessoa pedida (mesmo sem aula), da mais antiga para a mais nova.
  Até 20 pessoas, janela de até 9 dias, até 500 aulas por pessoa (espelhos dos tetos do contrato
  `AulasConcluidasDosMembrosSchema`); fora disso, 400 `INVALID_QUERY`; sem a dep, 424. É a "volta
  ao curso" do cartão dos pais: quem decide de quais crianças perguntar é o serviço do jogo (só as
  ligadas à conta do responsável). Testes: `tests/unit/arquipelago-course-activity.service.test.ts`,
  `tests/db/arquipelago-course-activity.test.ts` e as rotas em `tests/arquipelago-internal.routes.test.ts`.
- `GET /saldo?userId&accountId&audience` (29/10/2026, dep `saldo` = o repositório da gamificação,
  `getBalance`): as moedas Zappy de quem joga, para o cartão da galeria do Arquipélago
  (`SaldoDosMembrosSchema`). Só leitura: gastar é pela porta de moedas (`operation: 'debit'`, que já
  existia e usa a mesma carteira, trava e livro da loja do quarto). Sem a dep, 424.
- `GET /quarto?userId&audience` (29/10/2026, dep `quartos` = `ArquipelagoRoomService`): o quarto de
  UM perfil, como o Meu quarto dele mostra (`canonicalizeRoomState` contra o inventário dele, sem
  catálogo nem saldo), no formato `QuartoDosMembrosSchema`. É a visita de um irmão no Arquipélago:
  quem pode ver é o serviço do jogo, que confere conta, permissão dos pais e acesso antes. Sem a
  dep, 424. Testes: `tests/unit/arquipelago-room.service.test.ts` e as rotas em
  `tests/arquipelago-internal.routes.test.ts`.
- `GET /curriculo-de-blocos?audience`: cursos GRAVADOS publicados com `studioUnlockBlocks`, com o
  posto mais cedo no currículo (`lugarNoCurriculo`; política sem currículo = posto nulo) e o
  catálogo do Estúdio (tipo, rótulo, categoria).
- `tests/unit/arquipelago-cartas-conformance.test.ts` lê `arquipelago-contracts/src/cartas-lumi.ts`
  PELO CAMINHO (o contrato não é dependência do Members) e confere que todo bloco de cartão existe
  no `SERVER_BLOCK_CATALOG`.
- **Objetivos dos desafios** (plano `docs/plans/2026-10-27-arquipelago-desafios.md`,
  `ArquipelagoObjectivesService` em `application/arquipelago/arquipelago-objectives.service.ts`,
  injetado como `deps.objetivos`): o MESMO verificador das aulas,
  `SectionProgressionService.evaluateObjectives({checks, project, initialProject, requester,
  screenshots})` (o `testObjectives` virou um invólucro com `screenshots: true`; o jogo usa
  `false`, então o cache de 10 min do executor vale). Nada é guardado. Corpo até 4 MB
  (`ARQUIPELAGO_OBJECTIVES_BODY_BYTES` no `bodyLimitForPath`: são dois projetos).
  A análise Python inicia gabarito e inicial em paralelo, cada qual com seu sandbox e
  prazo de 150 s, dentro dos 160 s da porta do jogo. Aguarda ambos inclusive em falha
  inesperada, sem aprovar resultados incompletos. JavaScript mantém a sequência existente.
  Recusas de formato do projeto viram `PROJETO_INVALIDO`, bloqueando a publicação.
  - `POST /objetivos/analisar` `{audience, projetoInicial, gabarito, objetivos}` →
    `AnaliseDosMembrosSchema`. Só corpo malformado é 400; o resto vira `problemas`: Python Pro
    (`PROJETO_PYTHON_PRO`), gabarito em outro ambiente (`GABARITO_DE_OUTRO_AMBIENTE`: outra
    linguagem ou tipo, outra release Python ou outro modelo Pro), `bridgeCodeAhead`
    (`PROJETO_SINCRONIZANDO`), mais de 20 objetivos ou de 8 que rodam o jogo, regra inválida
    (`isSectionCompletion`), a régua da publicação das aulas com o inicial do desafio
    (`sectionProjectChecksEnvironmentIssue`, `projectCheckAuthoring({initialProject}).issues`,
    espera somada acima de `EXECUTION_LIMITS.maxSectionWaitMs`), só extras (`SEM_OBRIGATORIO`) e
    `GABARITO_NAO_PASSA` (obrigatório em que o gabarito falha). Com problema de autoria, nada vai
    ao executor e `gabarito`/`inicial` saem vazios. `blocosDoGabarito` = tipos acrescentados,
    retirados, alterados ou reordenados por `blocosACompletar`, conhecidos no catálogo e sem
    moldura (`contract.domain === 'frame'`). `blocosDesconhecidos` inclui inicial e gabarito
    e gera `BLOCO_DESCONHECIDO` impeditivo. Executor fora → `EXECUTOR_INDISPONIVEL`
    (ocupado: `EXECUTOR_OCUPADO`; recusa: `EXECUTOR_RECUSOU`), a estrutura segue conferida e os
    que rodam o jogo saem `passou: false` sem acusar o gabarito. O limite do executor da análise
    é um só (`arquipelago-admin`).
  - `POST /objetivos/verificar` `{requester, audience, objetivos, projetoInicial, projeto}` →
    `{passou, resultados}` (`passou` = todos os obrigatórios; sem obrigatório, `false`). Projeto
    copiado como nas entregas (`copyStudioProjectJson` + `MAX_STUDIO_PROJECT_CHARS`), linguagem e
    tipo iguais aos do inicial, mesmo modelo Pro e, no Python, mesma continuidade de ambiente
    (`studioProjectContinuityIssue`); Python Pro recusado (400 `VALIDATION_ERROR`),
    `bridgeCodeAhead` 409 `STUDIO_PROJECT_SYNCING`, recusa do executor 400
    `PROJECT_CHECK_REJECTED`, executor fora (ou análise incompleta, ou o Python fora:
    `STUDIO_PYTHON_PROJECT_CHECK_UNAVAILABLE`) 424, ocupado 429 `PROJECT_CHECK_BUSY`. O
    `requester` (quem joga) é o limite por pessoa do executor.
  - **C02 (30/10/2026): Python, JavaScript em texto e Pro.** Python clássico vai ao
    `SectionProgressionService.evaluatePythonObjectives` (o MESMO `PythonProjectCheckerService.grade`
    do "Verificar esta parte", sem vínculo de aula) com `CURADORIA_DO_DESAFIO_PYTHON` (vazia: a
    política de runtime confere release, modo e extensões; o projeto precisa de uma release do
    catálogo do ambiente). Erro de política vira `PYTHON_RECUSOU` na análise e 400 na
    verificação. Python e Pro não derivam blocos (o catálogo do servidor não tem blocos Python e o
    Pro não tem blocos). O JavaScript em texto é o clássico na Ponte, sem mudança. A rota guarda
    `profileId` e `stdin` do objetivo (o `z.object` os descartava). Testes:
    `tests/unit/arquipelago-objectives-c02.test.ts` e `tests/unit/arquipelago-c02-pacotes.test.ts`
    (os quatro pacotes de `docs/desafios-do-jogo` pela análise de verdade).
    `tests/unit/arquipelago-c02-ambiente.test.ts` confere os projetos Python contra o catálogo
    PUBLICADO (`022e5b54…`, o seletor de staging e produção).
  - **C02b (30/10/2026): o ambiente Python do Estúdio de desafio.** `POST /ambiente`
    `{requester, accountId, audience, projetoInicial, pedido}` → `ArquipelagoRuntimeService`
    (`application/arquipelago/arquipelago-runtime.service.ts`, ligado só com a política de
    runtime; sem ela, 424). O pedido é um `StudioArquipelagoRuntimeRequest` (core); passa só o
    mesmo projeto aberto, Python clássico, no ambiente do INICIAL (`studioProjectContinuityIssue`;
    extensão a mais é recusada pela política) e o público de quem joga. Autoriza pela política com
    `CURADORIA_DO_DESAFIO_PYTHON` e as extensões do inicial, capacidades editar, executar e
    pausar. Não depende do Estúdio Completo. 400 pedido inválido, 403 recusa. Testes:
    `tests/unit/arquipelago-runtime.service.test.ts` (catálogo publicado e política de verdade) e
    as rotas em `tests/arquipelago-internal.routes.test.ts`.
  - Testes: `tests/unit/arquipelago-objectives.service.test.ts` (verificador de verdade, executor
    falso, saídas conferidas contra o contrato lido PELO CAMINHO) e as rotas em
    `tests/arquipelago-internal.routes.test.ts`.

## Jornada com par 2D/3D e Maestrias (25/10/2026)

Contrato em `docs/jornada-do-criador.md`; seed em `docs/jornada-criador-seed.md`.
`policy.curriculum` seleciona a regra compartilhada para os dois públicos. Notas antigas de
49 posições/showcase/tierAccess abaixo só governam políticas históricas sem currículo.

- Promoção: par + missão nas duas dimensões + Poderes distintos aplicados (1 no Faísca, 2 nos outros).
  Pós-par abre missão, Poderes e extras. Cada conclusão concede blocos sem publicação no Mural,
  inclusive em cursos arquivados ainda acessíveis. O predicado comum de leitura/concessão/revisão
  aceita published/archived e exclui draft; blocos já congelados não são revogados.
- `independent-course-access.ts` reconhece Farol/Cadê e Nave Contra Asteroides por concessão específica ativa independente.
  Nave preserva a promessa do Desafio anterior após a mudança para o Construtor (07/11/2026).
  O slug sozinho não concede acesso: ainda exige a matrícula ativa, com sua validade original;
  uma assinatura sem compra específica continua seguindo os requisitos da jornada.
  Consultar todas as concessões; a mais forte pode esconder a compra avulsa. Assinatura específica
  não é compra. Presentes explícitos e concessões independentes mantêm seu prazo.
- `creator_journey_course_grants` preserva acesso pedagógico por UUID; não substitui licença.
  Kids captura no protocolo existente. Adulto captura a política saindo em lotes na mesma transação
  antes do CAS, incluindo quem nunca abriu a página de progresso.
- `MasteryService` e `mastery.repository.ts`: evidência própria por conta/perfil/público, snapshot de
  projeto e rubrica, revisão imutável por entrega e selo monotônico. `studio_submissions.reviewedAt`
  continua sendo conferência, sem valor de aprovação pedagógica.
- Núcleo + duas oficinas distintas + critérios aprovados + predecessor concedem o selo. Créditos
  precisam de justificativa. Rubrica enviada é preservada no reenvio; capacidades do selo vêm do
  snapshot, sem inventar capacidades adicionadas depois à política.
  Uma única entrega suficiente testemunha cada conquista. A primeira definição persistida sob lock
  da conta governa os reenvios; o recibo de envio preserva admissão somente no nível iniciado.
  `award(record, {policyVersion})` retorna saved/existing/deferred. Pausa ou versão concorrente
  adiam a conquista sem desfazer uma revisão já gravada; só resultados persistidos entram na view.
- `/members/journey/masteries` e `/evidence` leem o próprio aluno; envio exige assinatura.
  Revisão em `/members/admin/journey/masteries/submissions/:id/review` exige conta própria da equipe,
  sem suporte/perfil/autoaprovação. O backend repete a autorização.
- Migration gerada `0139_creator_journey_masteries`. Gravações usam lock/cerca de exclusão da conta;
  purga insere a fence antes de qualquer delete e remove entregas/revisões/selos. Respeitar ordem
  de locks da captura adulta (fence antes de awards, awards antes da policy) para evitar ciclos.
  Kids cerca o award com shared advisory de policy; adulto reserva ROW EXCLUSIVE em awards antes
  de ler/travar a política. Listas de evidências/progresso não carregam payloads de projetos.
- `journey:seed-creator` resolve slugs, preserva UUID/conteúdo e cria apenas drafts com outlines.
  Não publica gravações inexistentes nem escreve política ignorando preparação/versionamento.
  `creatorSeed.requiredLessonIds` exige cobertura completa na publicação; deletes/despublicação
  de partes obrigatórias usam a mesma trava do curso. DELETE de identidade planejada é recusado
  também em rascunho (editar título/conteúdo preserva o ID); despublicar a aula exige curso fora
  de publicação. Clone remapeia esses IDs. Cursos existentes
  sem esse metadata mantêm sua estrutura; o seed só reporta revisão editorial de textos antigos.
- Runtime de revisão Python usa `mastery-review`, snapshot da entrega e conta própria da equipe.
  O cliente envia submissionId e operação execute/analyze; o servidor resolve projeto/digest.
  O BFF deriva as referências da galeria do detalhe imutável; Members confere chaves/origem e
  materializa assets antes de autorizar. `analyze` permite somente o parser visual do snapshot.
  Esse contexto não concede publicação, edição, LSP, REPL ou acesso de aluno.
- Revisões e selos Kids reconciliam earned/UUID na mesma transação, na ordem conta → perfil →
  gamification → política. Isso preserva créditos e cursos abertos após o lote de preparação.
  `mastery-journey-facts` transporta definições, admissões, créditos e selos sem payload de projeto
  para os mesmos gates de cursos/ferramentas e para captura da política que está saindo.


## Presente adulto: curso + Mural adulto de 7 dias (20/10/2026)

O presente (bolsa do @sistemazero/referrals) ganhou público: `kids` (o de sempre) ou `adult`
(curso `cade-todo-mundo-adulto` + Mural adulto por 7 dias). Sem migration.

- **Contrato (campo opcional, ausente = `kids`, chamadas antigas idênticas):**
  `GET /members/webhooks/gift-course/:slug?audience=kids|adult` (`isPublishedGiftCourse`:
  publicado + gravado + da audiência pedida; valor inválido → 400) e `audience` em
  `POST /members/webhooks/grant-manual` nos modos `course` (`requirePublishedAudience`; curso de
  outro público → 503 `COURSE_UNAVAILABLE`) e `mural_trial`. Respostas inalteradas. O HMAC assina o
  pathname sem a query (régua do gateway).
- **`mural_trial` adulto = as MESMAS guardas do Kids** (`sourceId` `scholarship:`, matrícula manual
  ativa do curso da mesma origem, mesmo `expiresAt`, no máximo 7 dias), mas o curso precisa ser
  adulto e a matrícula precisa ter nascido do presente adulto (`snapshot.giftAudience='adult'`;
  snapshot sem o campo só vale para o Kids). Concede `adult-mural-dos-criadores` (sentinel `…0004`) até `expiresAt` + a visita
  PERMANENTE `adult-mural-dos-criadores-visitante` (sentinel `…0005`), num `saveMany`
  idempotente. Constantes em `domain/entitlement/mural-visitor.ts` (`MURAL_GIFT_ACCESS`,
  derivadas de `creatorCommunityAccessRef`). Pedir o Mural Kids com curso adulto (ou o inverso) é
  409. Presente Kids e adulto da mesma conta convivem (sentinels e `sourceId` distintos).
- **Depois dos 7 dias, paridade com o Kids:** o jogo publicado fica na Mostra e o `/jogar` segue
  abrindo (o Hub nunca olhou o acesso do autor); a visita adulta lê a Mostra sem interagir (Hub
  `readConfig`, ver o CLAUDE.md do hub). A assinatura adulta NÃO ganhou visita permanente (o Kids
  ganha pelo `subscription-visitor`): fora do escopo do presente.
- **Público no snapshot:** o curso concedido pelo S2S grava `snapshot.giftAudience`
  (`EntitlementSnapshot.giftAudience?`). Avisos de fim do presente leem o público do RESGATE
  (qualquer linha do mesmo `source_id` com `giftAudience='adult'` ou chave do Mural adulto); linha
  antiga sem nada disso é Kids.
- **Avisos:** adulto manda `gift-expiry-2d-adult` (`nome`,`data`,`link`) e `gift-expired-adult`
  (`nome`,`link`), link `accessEndedLink(…, 'adult', 'fim-do-presente', '2-dias'|'no-dia')`
  (`/pro/comunidade-dos-criadores/oferta/continuar` + as mesmas UTMs), nome reserva `Aluno(a)`.
  "Acesso mais forte" adulto = `all_courses`, assinatura `comunidade-dos-criadores-adulto-*` ou o
  mesmo curso/Mural por outra via; Kids continua exatamente como antes (as chaves Kids e adultas
  não se seguram entre si). Os templates são do Messaging (agente de referrals).
- Testes: `tests/integration/adult-gift.test.ts`, `tests/unit/access-ended-messages.test.ts`,
  `tests/db/access-ended-messages.repository.test.ts` ("presente adulto…").

## Jornada Kids configurável — modelo canônico isolado (18/10/2026)

`kids-journey-repository.port.ts` e o adapter Drizzle adicionam snapshot read-only/batch,
freeze monotônico por perfil+conta, preparação keyset e CAS com histórico. As cinco tabelas
Kids vêm da migration **gerada** `0136_kids_journey_policy`, regenerada antes de qualquer
publicação compartilhada. Seed canônico persistido: initializing V0→published V1, auditado
por system sem UUID humano fictício. Ausência/corrupção não é regra/fallback. Leitores normais
exigem published. Código antigo de progressão fica somente até migrar todos os consumidores;
não ligar um segundo autorizador nem adaptar ABI de protótipo não implantado.
Capacidades pedagógicas não substituem matrícula, paleta curricular ou autorização JS/Python.

O namespace advisory `kids-journey-policy` também protege v0: conta → owner (`creation-quota`)
→ gamification → política compartilhada → preparação. Publicação final toma SHARE NOWAIT nas três tabelas do catálogo como primeira operação
de TX READ COMMITTED, depois política exclusiva/preparação, sem percorrer contas.55P03
recusa e libera TX antes do erro ao autor; sem retry automático. Preview mantém RR read-only. Pausa retém gates, congela posto/app capabilities e permite
expansão de aulas pela conclusão real da base sob posto congelado. Earned preserva também
21 direitos limitados entry/expanded/reward por tier, com expanded⇒entry e reward independente.
O catálogo captura tags cruas para fallback campo a campo e deriva `graduationOnly` de `level`.

**Migração de consumidores em WIP isolado.** CheckAccess, catálogo, meus cursos, gamificação e
relatórios Kids usam a view canônica. Configuração e preview explícito de equipe estão montados;
o Admin tem BFF/editor com provas locais, sem integração de autenticação/banco ou rollout. Não
expor publicação antes de completar consumidores/rollout e sua qualificação. Uma
preparação bounded sozinha não protege um novo perfil que aparece atrás do cursor. O serviço
tem retomada por preparação durável; retention/qualificação operacional seguem pendentes. Não
inferir entrega da feature pelo DDL. O GET global expõe canEdit pela mesma guarda de mutação;
é apenas metadata visual e não dispensa a autorização de cada escrita. O cálculo fixo de levels
e ferramentas restante atende Adult; nenhum ramo Kids normal deve chamá-lo.
Coorte inicial vem de TODOS os pares Auth (inclusive sem XP/arquivados) mais históricos
com owner comprovado; captura Auth≤20 por avanço com envelope0137/owner+cursorCAS em TX individual, Members1/TX, hash50/TX e
baseline1/TX. Publicação recorrente captura todos earned. `initializeProfile` persiste noob/[]
antes de visibilidade Auth, com handshake/worker Auth escritos e SQL19/77/tipos0 no snapshot de qualificação anterior.
Hook award/replay/coorte qualificado por SQL44/206 e purge3/25. Query/configuração/HTTP e
consumidores de cursos/FreeRuntime têm focados verdes; tipos globais dessas edições, CLI e
integração das aplicações ainda pendentes. Não inferir entrega completa. Ver specs em
`.compozy/tasks/kids-configurable-journey/` na raiz. Não inferir escala dos fixtures SQL.

SQL opt-in em `tests/db/kids-journey.repository.test.ts` exige
`KIDS_JOURNEY_TEST_DATABASE_URL` local com nome `kids_journey_*`; não usa `DATABASE_URL` como
fallback. Aplica histórico real em banco descartável explícito. Skip não qualifica SQL.

## Prévia da equipe no Kids também no perfil da PRÓPRIA conta (20/10/2026)

O Kids obriga toda conta logada (equipe inclusive) a escolher um perfil antes da área de aprender
(`requireProfileSelectPath` do member-shell), então a equipe em Pinta/Molda/Pensa/Estúdio está
SEMPRE numa sessão de perfil da própria conta. O checkpoint de 19/10 recusava qualquer privilegiado
com perfil (`Use a conta da equipe, sem perfil de aluno`): `gamification/me?audience=kids` dava 403
e toda ferramenta caía no "Não consegui verificar agora…". Regra atual, numa fonte só
(`resolveKidsStaffPreviewActor`, `interfaces/http/auth.ts`):
- **Prévia (todas as capacidades, read-only como antes)** para `isPrivilegedActor` (papel
  superadmin/admin/staff + status active, do gateway) **sem** `x-auth-impersonator-id`/
  `x-auth-impersonation-mode`, em duas formas: a conta sozinha (sem headers de perfil; contexto
  ausente ou `parent`) OU uma sessão de perfil (`x-auth-account-id` presente; contexto ausente ou
  `student`). Headers de uma sessão de aluno da equipe (gateway, claims `kids.student` + `pfl`):
  `x-auth-user-id`=perfil, `x-auth-account-id`=`pfl.accountId`, `x-auth-profile-name`,
  `x-auth-profile-public`, `x-auth-user-role`/`-status` da CONTA, `x-auth-kids-context: student`,
  sem e-mail/nome. "Própria conta" é por construção: o Auth assina `role`/`status` da conta dona do
  `pfl.accountId` depois de `profile.belongsTo(account)` (`study-access.enter`/`select-profile`), e
  todo `x-auth-*` é stripado da entrada.
- **Suporte/impersonação continua recusado** (403), também dentro de um perfil: `act` carrega o papel
  do ALVO e pode estar olhando a criança de um cliente, que precisa ver o estado real. Perfil com
  contexto `parent` (qualquer sessão, desde a camada 3b), `student` sem `x-auth-account-id`, ou
  nome/visibilidade de perfil sem conta → 403 (cabeçalhos inconsistentes).
- Os serviços (`GetGamificationService`, `GetMissionsService`, `FreeStudioAccessService`) não recusam
  mais `userId !== accountId` com `privileged`: quem admite é a borda HTTP. XP/streak/badges seguem
  no PERFIL (`userId`), escritas de XP inalteradas (`privileged=true` gravado como antes), ranking
  omitido, moedas ∞. Não-privilegiado: sem mudança.
- **Pensa (contexto da equipe, `pensa-team.repository.ts`)**: a mesma regra, mas o `PensaActor` do
  BFF (rota interna HMAC) não diz se há impersonação. Por isso o perfil da equipe só recebe a prévia
  quando o member-shell AFIRMA `staffSession: 'own-account'` no corpo de
  `POST /members/internal/pensa/projects/:id/context` (vira `{ownStaffProfile}` no
  `PensaTeamService.context`/port). Sem a afirmação (BFF antigo, suporte) o perfil lê a jornada real,
  como antes; a conta da equipe sem perfil segue com a prévia sem afirmação; colegas de equipe nunca
  recebem a prévia. O member-shell envia o campo e aceita a prévia no perfil da própria conta
  (`server/pensa/context.ts`, ver o CLAUDE.md de lá). Teste:
  `tests/unit/pensa-team-staff-preview.test.ts`.
- Testes: `tests/integration/kids-staff-profile-preview.test.ts`, `tests/unit/kids-journey-staff-preview.test.ts`,
  os casos de equipe em `tests/{unit,integration}/studio-free-runtime.test.ts` e o adulto da equipe com
  política vazia em `tests/integration/adult-staff-creative-tools.test.ts` (adulto não tem portão de
  perfil e já funcionava; o teste trava isso).

## A etapa da jornada adulta nas listas e o seed inicial (19/10/2026)

- **Posição na jornada** (`adultJourneyPosition`, core): a etapa atual é a PRIMEIRA não concluída;
  com todas concluídas, a posição é `stages.length + 1` (a Lenda, `title: null`). `total` =
  etapas + 1. `AdultJourneyService.positions(userIds)` calcula em LOTE (uma leitura da política e
  `listMilestonesForUsers`, UMA consulta `inArray` em `xp_events`); sem política, mapa vazio.
- **Nas listas** (`AdultJourneyBadgeView {position, total, title}`): `RankingEntryView.journey`,
  `LeagueEntryView.journey` e `AdultProfileService.publicIdentities` (agora com `photoUrl` e
  `journey`). ⚠️ Privacidade: no ADULTO, etapa E FOTO só de quem mostra o perfil e da própria
  pessoa; a foto de quem não mostra sai `null` no ranking e na liga (antes ia ao navegador e só a
  tela a escondia). Best-effort: falha da jornada não derruba a lista.
- **`courseId` em `CatalogCourseView` e `MyCourseView`** (aditivo): a jornada fala em `courseId`,
  e a página da etapa e o Seu progresso adultos casam por ele.
- **Seed inicial da jornada adulta** (`application/adult-journey/adult-journey-seed.ts` +
  `scripts/seed-adult-journey.ts`, `bun run journey:seed-adult`): as 7 etapas do Kids, uma por
  nível (Primeiros passos 2D … Avançado 3D), com os cursos ADULTOS, GRAVADOS e PUBLICADOS de cada
  nível (`lenda` fora); para na primeira etapa sem curso. Libera ao concluir: Aprendiz → Estúdio e
  Pinta; Inventor(a) → Molda; Arquiteto(a) de Mundos → Ponte, IA e Pensa (IA só depois de curso
  avançado, regra do `configure`); Gênio da Criação → Pro. Marco por curso, como o Kids: terminar
  E publicar no Mural no curso que tem a atividade de publicar (`listCourseIdsWithShowcaseBlock`),
  senão só terminar; `--milestone=complete|showcase` força um só (com `--once` é ERRO explícito,
  `parseAdultJourneySeedArgs`: o modo automático usa sempre o marco por curso). **Mostra o plano e não grava**
  sem `--apply`; com jornada já configurada, só troca com `--force`. Grava pela MESMA validação do
  Admin (`configure` com a versão atual). Testes: `tests/unit/adult-journey-seed.test.ts`.
  ⚠️ **Seed automático, uma vez só (decisão da dona, 20/10/2026; substitui o "não rodar em
  staging/produção sem confirmação"):** o boot do Members (`start()` no composition-root, sem
  bloquear a subida) roda `runAdultJourneySeedOnce` (`adult-journey-seed-once.ts`; o mesmo
  caminho de `journey:seed-adult -- --once`). Grava SÓ se `adult_journey_policy` não tem linha
  (versão 0), pela validação do Admin, sob `pg_advisory_xact_lock('members-adult-journey-seed')`
  + insert ON CONFLICT DO NOTHING (`AdultJourneyService.seedIfAbsent` →
  `insertPolicyIfAbsent`); várias réplicas gravam uma vez. Política existente (Admin ou seed
  anterior) → no-op para sempre, log `adult_journey_seed.skipped` com
  `detail: 'política já configurada, seed ignorado'`; nunca usa `--force`. Sem curso no
  primeiro nível, plano recusado ou erro → `adult_journey_seed.skipped` (warn, `reason`
  `no-courses`/`invalid`/`error`), boot segue e tenta no próximo. Gravou →
  `adult_journey_seed.applied` (etapas, `stoppedAt`, `excluded`). **Plano parcial é gravado**:
  a política exige ao menos um curso por etapa e o seed para antes do primeiro nível vazio,
  então não existe etapa vazia que se conclua sozinha; as ferramentas das etapas que faltam
  (Ponte/IA/Pensa/Pro, Molda se parar antes de iniciante-3d) continuam fechadas, e o piso
  (abaixo) segura quem terminou as etapas existentes quando a equipe completar no Admin. O
  pre-deploy do Railway (`.railway/services/members.json`, fora do pacote) roda só `db:migrate`,
  por isso o gatilho é o boot. Testes (histórico; o seed saiu no lote FA e o repositório no FC2):
  `tests/unit/adult-journey-seed.test.ts` e `tests/db/adult-journey.repository.test.ts`.
- **Produto avulso fora do seed** (`ADULT_JOURNEY_STANDALONE_COURSE_SLUGS`, hoje
  `no-comando-da-ia`): nunca vira requisito de etapa pelo seed (quem compra só o curso não pode
  travar a etapa, e a assinatura não inclui o curso). Sai em `plan.excluded` e no dry-run como
  "Excluídos". A equipe ainda pode pô-lo numa etapa pelo Admin, de propósito.

## Piso da jornada adulta, fim do acesso e avisos de vencimento (20/10/2026)

- **Piso (`adult_journey_reached`, migration `0138_adult_journey_reached`)**: `user_id` PK,
  `position`, `policy_version`, `reached_at`, `updated_at`. `AdultJourneyService.get` sobe o piso
  (upsert com `greatest`, só sobe) na MESMA transação/versão/cerca de exclusão do
  `freezeGranted` (que ganhou o parâmetro `reachedPosition`). A leitura passa o piso a
  `projectAdultJourney(..., frozen, reached)` (core): etapas abaixo dele aparecem concluídas sem
  `missing`, a posição é `max(calculada, piso)` e o piso NÃO concede capacidade (etapa nova
  inserida abaixo do piso não libera ferramenta). `positions()` (listas) lê os pisos em lote,
  só leitura. Purga de conta apaga a tabela. Sem linha = sem piso (quem nunca abriu a jornada).
- **Fim do acesso não tira conquista**: `tests/integration/journey-after-access-ends.test.ts`
  (adulto: `expireLapsed` e webhook `expired` mantêm etapa, capacidades, piso e paleta
  `/studio/unlocks`, e o upload do Estúdio volta a 403; Kids: posto e capacidades iguais depois
  do vencimento) e `tests/db/journey-survives-access-end.test.ts` (SQL real de `expireLapsed`,
  `expireBySubscriptionId` e `revokeBySubscriptionId`: `adult_journey_grants`,
  `adult_journey_reached`, `kids_journey_earned` e `studio_block_grants` byte a byte iguais).
- **Avisos de fim do acesso** (`SendAccessEndedMessagesService`, porta
  `AccessEndedMessagesRepository` implementada por `DrizzleRenewalReminderRepository`; roda no
  MESMO ciclo/advisory lock do lembrete anual e do Desafio; precisa de authGateway + GATEWAY_URL +
  MEMBERS_HMAC_SECRET + FUNNEL_URL).
  - **Quando roda:** um ciclo ~15 s depois do `start()` (`BOOT_CYCLE_DELAY_MS`, sem bloquear a
    subida: primeiro a retenção com o `expireLapsed`, depois os avisos, que leem esse `expired`) e
    a cada `RENEWAL_REMINDER_INTERVAL_MS` (6 h). Sem o ciclo de boot, deploys mais frequentes que
    6 h nunca rodavam o job. Um ciclo por vez por réplica; `stop()` limpa os timers antes de
    esperar o seed e os ciclos em voo.
  - **Lock de SESSÃO** (`withSessionAdvisoryLock`, `infrastructure/persistence/drizzle/session-advisory-lock.ts`,
    porte do Auth; chave `30792292938117749`) numa conexão reservada, não xact: os senders fazem
    HTTP e a transação-portão ficava `idle in transaction`, derrubada pelo timeout de 30 s do pool.
    Unlock + release em todos os caminhos (teste `tests/db/session-advisory-lock.test.ts`).
  - **Janela de 72 h** (`ACCESS_ENDED_WINDOW_MS`) para `gift_expired` e `subscription_ended`:
    cobre ciclos perdidos (deploys, serviço fora) e continua sem spam histórico na estreia; o
    dedupe por matrícula + data + tipo impede reenvio. Dedupe em `entitlement_lifecycle_messages_sent` (kinds
  `gift_expiry_2d`, `gift_expired`, `subscription_ended`), mark-after-send, idempotency key por
  grupo. Links: `${FUNNEL_URL}/kids|pro/comunidade-dos-criadores/oferta/continuar` + UTMs
  (`utm_source=email&utm_medium=email`, `utm_campaign=fim-do-presente` com `utm_content=2-dias`/
  `no-dia`, ou `assinatura-encerrada`).
  - Presente de 7 dias: `source_kind='manual'` + `source_id LIKE 'scholarship:%'` + validade.
    `gift-expiry-2d` (`nome`,`data`,`link`) quando faltam até 2 dias no calendário de São Paulo e
    a matrícula segue `status='active'`; `gift-expired` (`nome`,`link`) quando venceu nas últimas
    72 h. Um e-mail por resgate (curso
    + Mural temporário). Pula quem tem acesso mais forte e duradouro (chave-mestra Kids,
    assinatura Kids ou o mesmo curso por outra via). Presente adulto: templates `-adult` e régua
    adulta (ver "Presente adulto" no topo).
  - Assinatura da Comunidade (`subscription_id` + snapshot `offerSlug` em
    `COMMUNITY_SUBSCRIPTION_OFFER_SLUGS`): `status='expired'` com `updated_at` nas últimas 72 h
    (nunca avisa vencimentos antigos quando o job estreia), um e-mail por conta + assinatura,
    `subscription-ended-kids` ou `-adult` (`nome`,`link`), só sem outro acesso ativo à Comunidade
    da mesma audiência (outra assinatura/renovação ou a chave-mestra da audiência). Cancelada
    (`revoked`) não entra.
  - Testes: `tests/unit/access-ended-messages.test.ts`, `tests/db/access-ended-messages.repository.test.ts`.
- **`POST /members/webhooks/subscription` com `canceled` revoga na hora** (contrato antigo,
  ver "Pendente"). Hoje nenhum serviço chama essa rota: o Payments entrega
  `subscription.canceled` ao `webhook_url` do consumer dono (o funil, via gateway
  `/webhooks/payments`), e o funil só trata `payment.paid`/`payment.failed`. O acesso termina
  pela validade + carência (`expireLapsed`). Não ligar um chamador de `canceled` sem antes trocar
  a revogação imediata por "mantém até `expires_at`".

## Contratos conciliados do Estúdio JS/Python (18/10/2026)

`SectionProjectCheck` distingue objetivos JavaScript e Python. Python usa inspeção estrutural autorizada pelo servidor, vinculada ao perfil de runtime do inicial, ao vínculo durável da aula e, ao vivo, ao bloco/workspace/geração de escrita. A lista canônica da seção decide obrigatórios, extras e progressão; a simulação de autoria não registra conclusão ou XP. Entregar projeto/recado não recupera a antiga nota do bloco.

A audiência vem da autenticação e do host. Adulto usa sua política de jornada e identidade real; Kids preserva seus portões. Descoberta de ambientes não substitui autorização na operação. Aulas e salas usam seus próprios vínculos; o inicial admitido permanece estável após mudanças na autoria. Leituras e persistência revalidam acesso/revisão, sem transformar análise incompleta em reprovação.

As adições Python estão na migration gerada `0135_freezing_madripoor`: baselines/vínculos, cadeias, tentativas de cópia da galeria e linguagem do histórico Zappy. Não reutilizar números do histórico remoto nem editar SQL/snapshots gerados à mão. Fixtures SQL devem fornecer timestamps obrigatórios e respeitar os novos FKs. As provas opt-in precisam de bancos descartáveis explícitos; um skip não qualifica SQL.

## Objetivos da parte: o sistema único do Estúdio (18/10/2026)

Decisão da dona ([`docs/plans/2026-10-18-objetivos-do-estudio.md`](../../docs/plans/2026-10-18-objetivos-do-estudio.md)): a "Atividade (auto-correção)" do bloco Estúdio SAIU e os objetivos da
parte viraram o único jeito de conferir o projeto, sempre no servidor.

- **Saiu**: `content.activity` (DTO, validação, `domain/course/studio-activity.ts`, nota e pesos),
  o `STUDIO_GATE_NOT_PASSED` e a nota nas views da equipe (`studio-submissions-admin`, atividade
  da ficha 360). As colunas `score/results/checked_at/passed_at` de `studio_submissions` FICAM no
  banco com os dados antigos, mas nada lê nem escreve (o port documenta isso). O upsert não tem
  mais `preservePassedAt`; o `lesson_evidence` do envio é `{project, definition}`.
- **Entrou**: `SectionProjectCheck.hint?` (até 300) e `optional?: true` (o EXTRA). A parte fecha
  quando todos os OBRIGATÓRIOS passam numa mesma verificação (`projectPassed`, pegajoso na
  revisão); extra nunca tranca. A criança recebe só a vista (`projectObjectiveView`): a regra não
  sai do members.
- **Memória**: `lesson_section_progress.objective_results` (jsonb, migration `0129`) guarda o
  último resultado por objetivo da revisão; volta em `savedResults` e a lista se lembra ao reabrir.
- **XP**: obrigatórios cumpridos pela 1ª vez pagam `studio_passed` do bloco Estúdio da parte (mantém
  as conquistas do Estúdio); cada extra cumprido pela 1ª vez paga `objective_extra` (5 XP, sem
  moedas, uma vez por objetivo). ⚠️ A migration `0129` faz `ALTER TYPE … ADD VALUE` e NÃO usa o
  valor na mesma transação (o Postgres proíbe).
- **Conferir no servidor** (`SectionProgressionService.checkProject`): o projeto de outro tipo
  que o do bloco é 400; o projeto com `bridgeCodeAhead` (a Ponte ainda lendo o código) é 409
  `STUDIO_PROJECT_SYNCING`; as ideias de programação contam só o que mudou desde o
  `initialProject` do bloco (baseline).
- **Gabarito**: `content.solutionProject` do bloco Estúdio (validado no create/update como o
  `initialProject`), retirado da aula do aluno. A publicação exige gabarito para objetivos de
  execução e confere objetivos de estrutura (`studioSectionCompletionIssues` do studio).
  Ainda não exige evidência persistida de execução aprovada; a equipe deve conferir o resultado
  de "Testar agora" antes de publicar.
- **Objetivos que RODAM o jogo** (etapa 3, `behavior`/`functionReturns`): a porta
  `ProjectExecutionChecker` (`domain/ports/project-execution-checker.port.ts`) e o adaptador
  `createStudioRuntimeChecker` (`infrastructure/gateways/studio-runtime-checker.ts`): monta o pedido
  com o `@sistemazero/studio/server-check` e chama `POST /v1/check` do studio-runtime. O TIPO e o
  modelo Pro saem do `initialProject` do bloco, nunca do projeto enviado. Resultado reaproveitado
  por 10 min para o mesmo projeto e as mesmas regras (impressão), e pedidos iguais simultâneos
  dividem uma ida. Executor fora, lento, 5xx ou resposta incompleta: **424**
  `PROJECT_CHECK_UNAVAILABLE` e NADA é guardado (nunca aprova por falha); 429 vira
  `PROJECT_CHECK_BUSY`. ⚠️ 424 e não 503 (review da etapa 3): o disjuntor do gateway conta todo
  5xx contra o MEMBERS, e uma queda do executor fecharia todas as rotas. Recusa do executor (400,
  413) é `ProjectCheckRejectedError` (subclasse do indisponível): a criança lê a frase de sempre e
  o "Testar agora" recebe o `reason` como 400. Sem `STUDIO_PRO_RUNTIME_URL` +
  `STUDIO_PRO_RUNTIME_TOKEN` (os mesmos nomes do Kids/Admin; o token é o `INTERNAL_TOKEN` do
  Worker; declarados em `.railway/variables.ts`), toda parte com esses objetivos responde 424. O
  "Testar agora" da autoria é `POST /members/admin/project-checks/test` (`testObjectives`:
  estrutura + execução, com o motivo e as capturas, sem guardar). A CAPTURA só vai quando o
  "Testar agora" pede (`screenshots: true`) e nunca entra no cache (até 3 MB por entrada). ⚠️ `server.listen` ganhou `idleTimeout: 170`: o padrão de
  10 s do Bun cortava a conexão com a resposta ainda sendo preparada. ⚠️ O `tsconfig` ganhou
  `DOM`/`DOM.Iterable` (só tipos): a prévia do Estúdio cita tipos do navegador.

## Cursos ao vivo: a modalidade do curso (14/10/2026, migration `0113`)

Decisão da dona: um curso é GRAVADO ou AO VIVO, nunca os dois (desenho em
`docs/plans/2026-10-14-cursos-ao-vivo-design.md`). O ao vivo só existe em Oficinas: é "uma coisa a
mais, para vender mais", então fica fora de tudo o que é da Jornada.

- **Coluna** `courses.modality` (`text` + CHECK `courses_modality_check`, padrão `recorded`) e o
  CHECK `courses_live_off_journey_check` (ao vivo nunca tem `career_slot`). Texto e não enum do
  Postgres: valor de enum não pode ser usado na transação que o cria. A `0113` é idempotente (`IF NOT EXISTS` e os CHECKs em `DO … duplicate_object`) e também
  acrescenta `live_encounter` e `live_course_complete` ao `xp_source_type`. Provada num banco
  descartável simulando produção antes dela: o `db:migrate` aplicou só o que faltava.
  ⚠️⚠️ **Renumeradas na integração (14/10/2026):** as três do lote nasceram como 0108 (gravação),
  0109 (modalidade) e 0110 (turmas) e colidiram com as 0108–0111 do Pensa v2, commitadas antes na
  staging. Viraram **0112** (`0112_live_recording_terminal_states`), **0113**
  (`0113_course_modality`) e **0114** (`0114_live_course_cohorts`), com `when` do relógio REAL acima
  da 0111 (as antigas 0109/0110 tinham sido carimbadas no FUTURO, 15/10 e 17/10: tudo o que outra
  sessão gerasse antes disso seria pulado). Só a 0114 tem snapshot (o schema inteiro, `prevId` = o
  da 0111), como as 0036–0038; o `db:generate` responde "No schema changes" e a diferença que ele
  gerou contra a 0111 é exatamente a soma das três.
- **Autoria**: `modality` no POST/PATCH (declarado no `CourseBody`: o `normalize` do Elysia
  descarta o resto), `CourseView.modality` e `?modality=` na listagem do Admin. Ausente no PATCH
  preserva; o Admin manda o valor em TODO PATCH, e o MESMO valor nunca é troca. Curso ao vivo
  recusa posição (`careerSlot`) e papel ENVIADO na Jornada (`positioned`/`extra`); o papel antigo
  GUARDADO é limpo para `reward` (o neutro que o CHECK da Jornada exige com posição vazia). Trocar
  a modalidade só sem turma (`CourseModalityLockedError`, 409), conferido no `updateCourse` sob a
  trava do curso, contando `live_cohorts` pelo `document->>'courseId'`. ⚠️ A frente das oficinas,
  ao criar turma, deveria travar a mesma linha do curso para fechar a corrida.
- **Clone**: o corpo aceita `modality` (ausente = a da origem). Vale para a OUTRA plataforma ou
  para a OUTRA modalidade (a versão ao vivo do mesmo tema na mesma plataforma, slug
  `<origem>-ao-vivo`); igual nos dois é só duplicar e segue recusado (`CLONE_SAME_AUDIENCE`, com
  recado novo). Clone preserva `studioUnlockBlocks` também ao mudar para ao vivo (22/10/2026).
- **Acesso** (`CheckAccessService.assertLive` + `LiveLessonAccessPort`, implementação
  `DrizzleLiveLessonAccessRepository`): matrícula e chave-mestra NÃO abrem curso ao vivo. Abre para
  a equipe (inclusive o curso em rascunho; a professora atribuída é equipe, o `LiveService` exige
  `staff` para conduzir) e para a criança com grant ATIVO da sessão daquela aula (vaga ativa, grant
  não revogado, `starts_at <= agora < ends_at`, turma fora de rascunho, aula ligada pelo
  `live_sessions.document->>'lessonId'`). `requireById/BySlug` ganharam o 5º parâmetro
  obrigatório `scope` (`{ lessonId }` ou `'course'`): toda rota de AULA passa o `lessonId`, senão
  uma vaga aberta na aula 1 abriria a aula 2 por aquela rota. Aula fechada → `LIVE_LESSON_CLOSED`
  (403). A trava sequencial (`usesSequentialLock`) e a da Jornada não valem no ao vivo; o detalhe
  do curso marca como travada a aula que a vaga ainda não abriu. O prazo vai num entitlement
  virtual (`EntitlementAggregate.virtualLiveSeat`, nunca persistido).
- **Onde o ao vivo NÃO entra**: `listPublishedCourses` (catálogo, "meus cursos" pela chave-mestra,
  painel dos pais), `findAccessibleCoursesBySlugs` ("meus cursos" por matrícula),
  `hasPublishedFoundationCourse` e a base do Zappy inteira (busca, reindexação, relatório,
  a faxina do reconcile e a SINCRONIZAÇÃO: o Admin sincroniza ao publicar qualquer aula, e a fonte
  de curso ao vivo responde 200 `{ status: 'skipped' }` e apaga o que já estivesse indexado). Marco da Jornada: o `award` DESCARTA `course_complete`/`course_showcased`
  de curso ao vivo (régua única para a conclusão, o certificado e o webhook do Mural); a conclusão
  do curso ao vivo vira `live_course_complete`. As consultas da Jornada seguem pelo snapshot do
  ledger, de propósito: um curso que já foi gravado e virou ao vivo não tira posto de ninguém.
  `grantByCourse` recusa curso ao vivo (a vaga é na turma). ⚠️ O resumo semanal dos pais
  (`learning.repository`: `weeklyTopics` e afins) CONTA a oficina ao vivo de propósito: é atividade
  real da criança, não listagem.
- **Anotações da professora** (`LessonSection.teacherNotes`, até `TEACHER_NOTES_MAX`): o core valida
  (seções e manifesto), o DTO declara, rascunho e publicação guardam. A view do aluno
  (`GetLessonService`) monta as partes campo a campo e nunca as leva. Rota
  `GET /members/admin/live/lessons/:lessonId/teacher-notes` → `{ notes: { [sectionId]: texto } }`
  da versão publicada (`LiveTeacherNotesService`, `live-course.routes.ts`): administração ou staff
  atribuída a uma turma do curso; aula de curso gravado → 404.
- **Manifesto**: numa aula de curso ao vivo, `plannedVideo` e `pendingMedia` são recusados
  ("Aula ao vivo não tem vídeo gravado: a transmissão do encontro faz esse papel.") e
  `teacherNotes` por seção viaja ao rascunho.
- **Recompensas** (`LiveRewardsPort` em `domain/ports/live-rewards.port.ts`, implementação
  `LiveRewardsService` na gamificação): `encounterAttended` grava o marco `live_encounter` (amount
  0, sourceId = ocorrência, idempotente) → conquista `live-first-encounter` e a missão semanal
  `weekly-encontro-ao-vivo` (goal `live_encounter`, gate `LIVE_ACCESS_REF`, só para quem tem vaga
  ATIVA na vitrine: `hasActiveSeat`, resolvido em `mission-access.ts` para leitura e resgate). Sem
  XP de presença; o XP vem das rotas de aula. "Oficina completa" = `live-course-complete` com o
  troféu `trofeu-oficina-completa`. ⚠️ A ligação no `LiveService` (`liveRewards`) é da integração.
  Lockstep: `BADGE_SLUGS` + `BadgeSlug` (member-shell) + `BADGE_INFO`, `room-catalog` e
  `furniture-models` (kids).
- Testes: `tests/integration/live-course.test.ts` (HTTP com os fakes) e
  `tests/db/live-course-modality.test.ts` (migrations reais, `LEARNING_QA_DATABASE_URL`).

## Cursos ao vivo: a oficina vira turma de um curso (14/10/2026, migration `0114`)

Desenho: `docs/plans/2026-10-14-cursos-ao-vivo-design.md`. O roteiro (`LiveProgram`, etapas,
materiais do roteiro, modelos, demonstração, `LiveLearningService`, `/programs*`, `/templates`)
SAIU do serviço; os tipos ficam no core até a limpeza final e as tabelas (`live_programs`,
`live_project_templates`, `live_learning_*`, `live_materials`) ficam sem uso.

- **Turma de curso**: `POST /members/admin/live/courses/:courseId/cohorts` (admin; curso ao vivo,
  não arquivado, uma data por aula PUBLICADA na ordem do curso, até 24). A turma guarda `courseId`
  e o resumo `course` no documento; cada sessão guarda `lessonId` (o `plan` vira só o título de
  reserva; `programId: ''`). Criar trava a linha do curso (`for update`) e confere a modalidade de
  novo: a troca de modalidade da frente curso confere "sem turma" sob a mesma trava.
- **Modalidade**: lida num ponto só, `courseModality(row)` em `live-course.repository.ts` (coluna
  `modality` quando existe, senão `metadata.modality`). O filtro de cursos ao vivo é em JS enquanto
  a coluna pode faltar. A porta é `LiveCoursePort` (curso, aulas publicadas, partes, bloco Estúdio).
- **Turma antiga do roteiro**: a 0114 a arquiva; `contextFor` e as listagens a ignoram (404).
- **Catálogo**: Admin com `?audience=` (plataforma do curso, lida do resumo na turma) e TODOS os
  cursos ao vivo dela (inclusive sem turma e sem aula); criança e pais com os cursos das turmas
  visíveis. Descoberta (turma `open` sem vaga) só de curso ao vivo PUBLICADO
  (`discoverableCourseIds`, filtrado no SQL antes da paginação). Títulos e resumo do curso vêm
  frescos da porta.
- **Sala**: `lesson: { courseId, courseSlug, lessonId }` no lugar de `plan`/`planRevision` (null
  com o acesso fechado). A aula abre pelas rotas de aula de sempre (acesso: frente curso).
- **Partes conduzidas**: `start` abre a PRIMEIRA parte da aula publicada (`lesson_structures`; sem
  estrutura, a parte única com o id da aula) e marca; `open-section` (professora, só `live`, parte
  da aula publicada) abre e torna atual; reabrir só muda a atual, sem marca nova. As partes são
  lidas ANTES da trava da turma (frescas no comando; o batimento usa cache de 30 s).
- **Relato**: o batimento aceita `sectionId` e `completedSectionIds` (até 60, sem repetir, só partes
  da aula publicada); `stepId` só `null`.
- **Gravação**: ao publicar, `recording.chapters` sai das `marks` sobre a linha do tempo dos
  trechos (`domain/live/recording-chapters.ts`: marca na pausa cai no começo do trecho seguinte;
  depois do último trecho fica de fora). A linha do tempo vem do gravador (`timeline()`: o
  manifesto guardado nele, senão `live_recording_jobs.segments`, gravado a cada confirmação). Sem
  linha do tempo, publica sem capítulos. `GET …/occurrences/:id/recording/source` →
  `{ storageKey, bucket, title }` (equipe da turma; `LIVE_RECORDING_BUCKET` = o `R2_BUCKET` do
  gravador; sem ele, 503) e `PUT …/recording/vimeo` (embed estrito do player, só o `h=`; trocar um
  vídeo em processamento ou pronto por OUTRO id é 409; não muda a versão da gravação). A criança só
  vê `vimeo`/`chapters` de gravação publicada, no prazo.
- **Projeto por bloco**: `GET /members/live/workspaces?sessionId&blockId[&learnerId]` abre ou cria
  o projeto do bloco Estúdio da aula PUBLICADA (`project_key` = curso + `chain`, ou curso + bloco;
  único por criança). Semente = `initialProject`; `studio` (curadoria) vem na resposta. O acesso é
  julgado nas sessões das aulas em `lesson_ids` (a aula entra quando o projeto abre nela). Aula
  fechada: projeto existente só para ver (`readOnly`), nenhum projeto novo. Turma NOVA do mesmo curso
  leva o projeto junto (nunca durante uma ajuda). Sem `blockId`, a rota lista a biblioteca.
- **Recompensas**: `LiveServiceOptions.liveRewards` (`LiveRewardsPort`) é chamado depois do commit
  para cada criança que passa a estar recebida num encontro `live` (start com quem já estava
  recebido, ou receber depois); falha vai para `onRewardsError`, nunca derruba o comando. A ligação
  no composition-root é da integração.
- **Desempenho (medido)**: a sala, o batimento, a mídia e o gravador leem SÓ o encontro
  (`findRoom`: uma consulta com a sessão, as ocorrências dela, as vagas, os grants dela e a
  presença); as escritas da sala travam a turma mas carregam e gravam só o encontro
  (`roomTransaction`). Presença é linha pequena (`live_presence`) sobreposta em toda leitura
  (`overlayPresence`: professoras ainda atribuídas, `seenAt`, `activity.reportedAt`); o batimento
  sem novidade grava só ela (e nada se a última tem menos de 4 s) e a ocorrência só é regravada
  quando o relato muda. O gravador atualiza a sala DEPOIS do commit da trava do trabalho; a consulta
  de publicações só lê e dispara a varredura. Medido em `tests/db/live-room-performance.test.ts`
  (9 participantes): sala p50 ~27 ms → ~5 ms e, com 24 encontros, ~385 ms → ~5 ms; batimento p50
  ~90 ms → ~5 ms e ~680 ms → ~5 ms. ⚠️ Não volte a usar `findBySession`/`transaction` (turma
  inteira) em caminho de sala: o custo cresce com os encontros e com as conversas antigas.
- ⚠️ `tests/db`: o porto de cursos em memória grava a linha do curso no primeiro uso
  (`tests/db/live-course-rows.ts`, colunas aditivas sem padrão). Com o cliente do `createDbConnection`
  o JSON vai como `${JSON.stringify(x)}::jsonb` (o drizzle deixa o serializador transparente);
  num cliente `postgres` cru isso vira string escalar.

## Pensa: planejamento funcional (16/10/2026)

Contrato vigente: [docs/pensa-planner.md](../../docs/pensa-planner.md) e
[especificação](../../docs/plans/2026-10-16-pensa-reestruturacao-spec.md).
A criança define o jogo completo; missões descrevem resultados, regras e conferências.
Preparação recomenda extensões oficiais; cursos e tutor ensinam a implementação.

- Core/pensa concentra schemas, capacidades por pessoa, cobertura, ordem, impacto e próxima ação.
- Aplicação depende de pensa-project-repository.port e pensa-team-repository.port. Adaptadores
  Drizzle aplicam locks, CAS, autorização e comandos atômicos. Não recriar a regra em fakes.
- Projeto, revisões aceitas imutáveis, draft, progresso e eventos são separados. IDs de missões
  e critérios sobrevivem a revisões. Reabrir ou mudar regra invalida somente a parte afetada.
- Rotas públicas /members/pensa; fatos e comandos dependentes de capacidades ficam em
  /members/internal/pensa, HMAC exclusivo do member-shell. Navegador não determina actor,
  capabilities, instalação verificada, lease nem storageKey.
- Aceitar compara base/draft/progresso afetado. Concluir exige criação/revisão salva e
  conferência; setup verifica configuração pelo BFF. Arte usa entregas por slot.
- Operações preservam ator/pagador, orçamento por fase/unidade, contador externo e reserva.
  Marco e intenção de prêmio são atômicos; ledger deduplica, inclusive após excluir projeto.
- Conta/pagadores são travados em ordem antes dos projetos. Purga relê o conjunto para
  recusar corrida; exclusão de plano preserva criações independentes e dados financeiros.
- Checkpoints usam prepare/copy/commit/abort e restore com CAS. Cópia falha ocupa cota
  até o job cleanupId do manifesto ser confirmado; tentar novamente exige novo pedido.
- **O jogo segue a fonte das criações (virada, lote V6b).** A carga, a cópia, as missões, as artes
  e o contexto da equipe leem o V1 em `legacy` e `frozen` e o canônico em `canonical`; a
  restauração grava no V1, recebe a pausa em `frozen` e usa `canonical-pensa-game-writer.ts` em
  `canonical`. O modo sai de um leitor só (`readPensaCreationSourceMode`; em `canonical` ele
  confere o registro da ativação com `assertCreationSourceActivation`, a mesma função da régua dos
  transportes). ⚠️ As travas do Pensa: `ai-usage` → projeto → `creation-quota` → fonte
  → item → linha; o lote não acrescentou `members-account` nem `learner-profile`. Há um ciclo
  antigo com a exclusão da criança (o projeto antes da cota no Pensa, a cota antes dos projetos na
  etapa do Pensa da exclusão, quando a conta de quem pede não está entre as travadas); a correção é
  na exclusão (frente Família). No canônico, a revisão da restauração é `max(reservada, viva,
  pendente) + 1` e os destinos canônicos nunca vão para `pensa_deletion_jobs`. No V1, as chaves do
  jogo levam o público (o adulto em `creations/adult/`). Detalhes, limites e riscos: seção "Virada,
  lote V6b" em `docs/implantacao/escola/README.md`.
- Operação falha SEM orçamento (`pensaOperationRetryable`, `domain/pensa/operation-budget.ts`)
  sai com `retryable: false` e o app esconde "Tentar de novo"; o retry dela responde
  `QUOTA_EXCEEDED`. ⚠️ O campo só é emitido quando é `false` (26/10/2026): o Kids valida a view
  com `z.strictObject`, e um app ainda sem o campo, na janela do deploy, recusaria toda falha.
- Migrations 0126–0128 substituem os dados operacionais anteriores, preservando criações,
  XP, contadores, reservas e outbox. DDL é gerada; não editar SQL/snapshots gerados.
- Verificação: test:pensa-db exige PENSA_TEST_DATABASE_URL local/pensa_*, aplica migrations
  reais e cobre concorrência, créditos, equipe, restore, purga e manutenção. pg_dump/psql
  ficam em PATH ou em PENSA_PG_DUMP/PENSA_PSQL. Não usar DATABASE_URL como fallback de teste.
- pensa:maintenance prepara manifesto/backup e dry-run. Publicação e migrations remotas
  exigem janela coordenada; os scripts não cercam serviços externos automaticamente.

## Sala da criança: quantos colegas chegaram (23/10/2026)

`LiveRoomView.presentCount` (opcional no core): só na visão da criança e só com a sala aberta para
ela, quantos OUTROS participantes estão na sala (não removidos, vistos nos últimos 15 s,
`classmatesPresent` em `domain/live/presence.ts`). Contado ANTES de os participantes virarem só a
linha dela: o número vai, quem são nunca. A professora não recebe o campo. ⚠️ O próximo encontro NÃO
entra na sala: o `findRoom` carrega só o próprio encontro (a sala não cresce com a turma), e o front o
busca na agenda. Testes no fim de `tests/unit/live.service.test.ts`.

## Oficinas ao vivo (14/10/2026)

`application/live` mantém oficinas reutilizáveis, snapshots das aulas por turma, matrículas
manuais, grants por aula e ocorrências separadas para reposições. Migrations geradas
`0102`–`0106` acrescentam as tabelas do módulo, gravação, posição de replay, materiais e atividades.
Turmas limitadas a oito vagas; pendentes também ocupam vaga. Todas as mutações da turma
tomam o mesmo lock no PostgreSQL. A identidade combina conta responsável e perfil; o Auth
confirma o vínculo antes de matricular ou atribuir uma reserva. Uma professora precisa ser
equipe ativa **e** estar atribuída à turma. O gateway continua responsável pelo RBAC.

- O prazo é de dias civis no fuso da turma, contado da data original de cada aula.
  Publicar replay, reenviar matrícula e criar reposição não reiniciam esse prazo. Ampliá-lo
  exige uma extensão explícita e auditada. Replay só abre publicado, dentro do grant; a
  posição é isolada por perfil, aula e versão da gravação.
- `live_workspaces` é a fonte canônica do projeto, com revisões, lease, epoch e checkpoint
  anterior à assistência. Um projeto existente pode continuar com acesso ao Estúdio depois
  do grant; isso não abre a aula vencida nem cria projetos de aulas futuras. Não copiar esse
  workspace para `creations`: permitiria gravações antigas contornarem o epoch.
- Publicação no Mural usa o snapshot salvo e uma prova HMAC curta vinculada à conta, perfil,
  workspace, revisão e playId gerado no servidor. O Hub revalida a revisão e o acesso. Não
  conceder entitlements genéricos, conclusão de curso ou desafio por essa publicação.
- Benefícios de oficinas são específicos: vagas ativas permitem criar os perfis contratados;
  apenas o perfil matriculado recebe interação no Mural durante a janela da oficina. Esse
  direito nunca entra no cache de entitlement da conta, para não liberar seus irmãos.
- Materiais vêm do upload BFF privado `/api/media/live-materials`, com máximo de 8 MiB.
  O registro interno exige consumer HMAC `member-shell`; o roteiro só aceita id/key/filename
  já registrados em `live_materials`. Catálogo e sala não devolvem as chaves privadas.
- Etapas opcionais reutilizam `InteractiveBlock` e os avaliadores de Learning, com IDs e revisões
  UUID congelados no snapshot da turma. Progresso e tentativas usam a identidade real da aula
  ao vivo; não inventar IDs de curso. Cada escrita verifica o grant sob o lock da turma, e cenas
  reaplicam comandos no servidor. A prévia docente não grava progresso infantil. Gabaritos só
  saem em `learning-preview` para a professora atribuída; a sala usa `PublicInteractiveBlock`.
  `planRevision` permite omitir o roteiro inalterado no polling, mas acesso vencido sempre retorna
  `plan: null`. A sugestão de etapa da professora não muda a navegação da criança automaticamente.
- Exclusão de conta usa a mesma cerca e ordem de locks, removendo matrículas, grants,
  mensagens, participações, posições e workspaces sem recriar dados após a purga.
  `LIVE_MEDIA_READY=false` mantém o início da transmissão fechado até a validação operacional.

### Oficinas: contrato de 14/10 e correções da revisão (migration `0112`)

Revisão: `docs/plans/2026-10-14-oficinas-ao-vivo-full-review.md`. Todo campo novo está declarado
no schema da rota (o `normalize` do Elysia descarta o que não está).

- **Contrato** (`@sistemazero/core/live`): `LiveLessonPlan.studio` (curadoria do Estúdio: `level`
  até 40, `allowBlocks` até 3000 itens de 1 a 160, `allowCategories` até 80, `allowedModes` de 1
  a 3 sem repetir, `allowLevelReveal`; vive no JSON do roteiro, sem migration; `null` limpa;
  `sanitizeLiveStudio` repete a validação). Controles `cancel` (scheduled ou lobby para
  cancelled, idempotente), `admit-all` (só quem está `waiting`) e `lower-hands.before` (ISO: só
  mãos com `handAt <= before`). `expectedVersion` é opcional e só é conferido nas transições
  (start, end, open-lobby, cancel); o resto é idempotente e vale também na recepção.
- **Recepção antecipada**: `LIVE_LOBBY_EARLY_MS` (15 min antes de `occurrence.startsAt`). Com a
  recepção aberta, a criança de grant ainda `scheduled` entra e manda batimento; a sala devolve a
  ocorrência (sem chat) e `access.canEnterLobby`. Roteiro, chat, mãos e mídia seguem só no horário.
  `planRevision` só acompanha um `plan` não nulo (antes a criança que esperava na página nunca
  recebia o roteiro).
- **Turma**: `teacherNames` (id para nome, 1 a 80, só ids de `teacherIds`; mescla e poda).
  `PATCH /members/admin/live/cohorts/:id` aceita `{status?, teacherIds?, teacherNames?}`, só
  admin (`LiveActor.admin` no serviço, guarda da borda e rota auditada no gateway). Professora
  removida sai do mapa de batimentos (não "supervisiona" mais) e dispara `onPermissionsChanged`.
  `LiveOccurrence.conductorId` = quem deu `start`; a gravação segue essa professora.
  `LiveSessionSummary.occurrenceState`/`recordingPublished` para o catálogo.
- **Projeto vencido**: `LiveWorkspaceView.readOnly`. Sem assinatura do Estúdio, a dona (pela
  biblioteca, sem `sessionId`) e a professora atribuída leem e exportam; `listOwned` traz
  `readOnly`; claim, renew, commit, ajuda e publicação continuam recusados.
- **Privacidade**: na sala da criança, `messages[].authorId` é `null` nas mensagens de outras
  crianças; `LiveMediaPublication.displayName` é o primeiro nome (participação da criança,
  `teacherNames` ou o nome do header da professora). Equipe não atribuída não vê matrículas
  (nomes e contas) de outras turmas no catálogo admin nem em `enrollments`; admin vê tudo.
- **S1 (pool)**: nenhuma escrita abre segunda conexão segurando trava. Sala: `mutateRoom` acha a
  turma por `cohortIdForSession` e autoriza no snapshot travado; atividades leem progresso e
  tentativas por `LiveTransactionReads` do mesmo `tx`. Projeto: a transação trava conta e linha do
  projeto, NÃO a turma, e lê a turma por `tx.loadCohort()` (uma vez por transação); a consulta da
  assinatura roda fora das travas (`ContinuationCheckRequired` refaz a transação). Prova em
  `tests/db/live.repository.test.ts`, com pool de UMA conexão.
- **S2 (carga)**: publicações de mídia autorizam todos numa leitura (`authorizeMediaMany`); a
  consulta de 1 s do projeto sem revisão nova reaproveita a autorização por 5 s; sala e batimento
  carregam a turma uma vez. ⚠️ Pendente: a sala ainda relê a turma inteira (roteiros de até 2 MB)
  a cada 3 s; o batimento regrava o JSON da ocorrência a cada 5 s; `acceptEvent` do gravador chama
  `setRecordingState` com a linha do job travada (raro); `publications()` aposenta conexão vencida
  dentro da consulta. Medir no ensaio com 8 aparelhos antes de mexer.
- **Gravação (S3/A10)**: sem job para ocorrência que nunca foi ao vivo; `empty` quando encerra sem
  trechos; depois do fim, falha espera de 5 s a 10 min e vira `failed` na 8ª; ao vivo, 30 s sem
  confirmação mostram `unavailable`. Colunas `attempts`, `next_attempt_at`, `confirmed_at`,
  `recording_lease_ends_at` e `finished_at` (0112). A ajuda aceita a confirmação do gravador OU o
  contrato do lease: passado o último lease de `recording` mais 15 s, o gravador já se pausou; sem
  job, sem comando enviado ou sem gravador configurado, nada grava. O sync do gravador não segura
  comando da professora nem entrada da criança (sai do `await` do `onPermissionsChanged`).
- **Prazos (A5)**: `reconcileDeadlines` roda em laço próprio de 5 s no composition-root,
  independente do gravador e da config de mídia; cancela `scheduled` vencido
  (`room.deadline-cancelled`, aceita reposição), do mais antigo, até 100 por ciclo.
- **Mídia (A9)**: reconcile um por vez por encontro no processo (pedidos no meio viram uma rodada
  a mais) e entre réplicas pelo lease `live_media_reconcile_leases` (relógio do banco, 60 s).
  Negociação recente espera o próximo ciclo; silenciar fecha só a trilha proibida; só negação de
  política (`isDefinitiveDenial`) aposenta, nunca erro transitório.
- **Suporte (S4)**: `assertNoLiveSupportWrite` recusa toda escrita das oficinas (sala, pais,
  admin, projeto, atividades, mídia, gravação e preparo do Mural) quando o gateway marca
  `x-auth-impersonator-id`. Leitura segue livre. O BFF recusa antes (`SUPPORT_SESSION`).
- **Reposição (S7)**: `extendAccessUntil` só para admin; a professora agenda dentro do prazo.
  **Inscrição (S9)**: repetir a mesma criança (ou a mesma reserva pendente da conta, mesmo nome,
  em até 10 min) devolve a vaga existente. Mensagens para a criança falam em encontro, não em aula.
- ⚠️ `tests/db`: use try/catch em vez de `expect(...).rejects` (ver "Como fazer");
  `live-test-schema.ts` aplica a 0108 sempre (é idempotente).

> **Quiz antes do certificado (03/10/2026):** o rascunho pode publicar quiz obrigatório em seção anterior à emissão, com o quiz e o certificado selecionados nos respectivos critérios. `certificateLessonIssues` mantém a restrição para outros blocos obrigatórios e recusa quiz misturado, posterior ou sem critério. A primeira emissão verifica a seção no servidor; o GET informa `eligible: false` enquanto ela estiver trancada. Certificados já emitidos seguem acessíveis sem reavaliar requisitos novos. Quiz selecionado como critério permite corrigir imediatamente. O CRUD legado sem estrutura mantém a restrição antiga.
>
> **Certificado em preparação (07/11/2026):** a autoria por rascunho permite `coming_soon` junto ao certificado, preservando a validação das atividades obrigatórias. Enquanto esse bloco existir, o GET informa `eligible: false` e a primeira emissão responde `LESSON_COMING_SOON` (inclusive para equipe). Certificados já emitidos continuam disponíveis. O bloqueio da aula e das demais rotas de conteúdo permanece vigente.


> **Contrato vigente das aulas (26/09/2026):** rascunho e publicação aceitam
> `experimentation`, `html` e `project-play` como atividades interativas. O DTO preserva o
> snapshot do jogo, o palco, os alvos e `completion?: 'participation' | 'targets'`;
> o core valida a combinação e avalia a tentativa. Campo ausente mantém a conclusão por alvos
> dos manifestos existentes. Participação admite zero alvos, sem exigir Jogo 2D; o modo por
> alvos exige a extensão e pelo menos um alvo válido. Perguntas isoladas usam o bloco
> `quiz`. Sessões de cena só têm comandos e avaliação de experimentação; não há migração de
> demonstrações antigas. Notas históricas abaixo sobre esses formatos não se aplicam.

## Voz para texto: a marca `spoken` (14/10/2026, migration `0107`)

A criança pode FALAR o recado em vez de escrever: o member-shell transcreve e o app envia TEXTO
normal. O members só guarda e devolve a marca de que a mensagem foi falada, para a equipe ler com
boa vontade um erro de transcrição no Admin.

- **Colunas** (`0107_teacher_message_spoken`, `ADD COLUMN IF NOT EXISTS`, `boolean NOT NULL DEFAULT
  false`): `teacher_messages.spoken` e `studio_submissions.message_spoken`.
- **Entrada SEMPRE opcional** (ausente = `false`; app antigo segue igual): `LearningHelpBody.spoken`
  (pedido de ajuda da fase → `LearningService.help(…, { requestId, spoken })`),
  `TeacherThreadReplyBody.spoken` (resposta nos Recados → `studentReply(…, { spoken })`; a rota da
  EQUIPE usa o mesmo DTO e ignora o campo) e `messageSpoken` em `StudioSubmissionBody`,
  `PintaSubmissionBody` e no corpo da galeria (`gallery-prepare` e o commit assinado;
  `GalleryDeliveryRequest` = `GalleryDeliveryInput` do core + o campo).
- **Regras:** a marca é do ALUNO (`postByContext` grava `false` em turno `teacher`). Na entrega,
  sem recado ela vira `false`; o reenvio a sobrescreve junto com o `message` e o `restorePrevious`
  preserva os dois. O turno espelhado (`mirrorSubmitNote`) leva `spoken`; a idempotência dele não
  compara a marca (retry com o mesmo texto devolve o turno original).
- **Saída:** `TeacherMessageView.spoken`; `messageSpoken` nas views de entrega do Admin
  (`StudioSubmissionSummaryView`, `…CourseView`/`…GlobalView`, `…DetailView`) e no item de entrega
  da ficha 360 (`MemberActivityItemView`). Nenhuma view do aluno expõe o recado da entrega.
- `SubmitStudioProjectService.execute(userId, lessonId, blockId, project, options)`: os argumentos
  opcionais viraram o objeto `SubmitStudioProjectOptions` (rotas do Estúdio/Pinta e galeria).
- ⚠️ **Teto do recado da entrega = 1000, em TODA borda** (`MAX_SUBMISSION_MESSAGE_CHARS`, em
  `domain/course/lesson-block.ts`, = `studio_submissions.message varchar(1000)`). A galeria
  (`gallery-prepare` e o commit assinado, mesmo `Input`) aceitava 2000: o upsert estourava
  "value too long" (500) DEPOIS de o turno já ter sido espelhado na conversa. Agora os três DTOs
  (`StudioSubmissionBody`, `PintaSubmissionBody`, galeria) usam a constante e o
  `SubmitStudioProjectService` recusa (`ValidationError`, 400) recado aparado acima dela ANTES de
  qualquer efeito, para quem chamar o serviço por outro caminho. Testes em
  `tests/integration/gallery-delivery.test.ts` (1001 → 400 no preparo e no commit, sem entrega e
  sem turno; 1000 passa inteiro; o serviço recusa direto). O BFF e as telas do member-shell/kids
  acompanham o teto do lado deles.
- **`0107` vem depois do lote das oficinas ao vivo (0102 a 0106).** No merge de 14/10/2026 a
  migration foi GERADA de novo sobre a 0106 (`db:generate --name teacher_message_spoken`): `idx`
  107, `when` 1792000899277 (acima da marca d'água da 0106), snapshot com `prevId` = o da 0106, e o
  SQL mantém o `ADD COLUMN IF NOT EXISTS` (banco de teste que já tinha a versão anterior não quebra).
  `db:generate` responde "No schema changes".
- Testes: os "voz para texto" de `tests/integration/{teacher-threads,learning,studio,pinta,
  gallery-delivery}.test.ts` e, contra Postgres, `tests/db/teacher-thread.repository.test.ts` e
  `tests/db/studio-submission-previous.test.ts`. Os DDL à mão de `tests/db` ganharam as colunas.

## Rascunho da fase guardado na conta + "envio em dia" (10/10/2026)

Plano: `~/.claude/plans/wise-drifting-pelican.md` (resumo aqui). O rascunho do Estúdio e do Pinta
DENTRO da fase sobe sozinho para a conta; o envio virou só a entrega à equipe.

- **Dois tipos de criação novos**, `lesson-studio` e `lesson-pinta` (migration **0100**, só os
  `ADD VALUE IF NOT EXISTS`, sozinhos por causa do 55P04), com `itemId` = id do BLOCO. Não são um
  `kind` dos tipos antigos de propósito: vazariam para "Meus Jogos", para a galeria de entrega e
  para o portão de produto. `LESSON_CREATION_TOOLS`/`isLessonCreationTool`; `isStudioFormatTool`
  faz as regras de formato do Estúdio valerem também para `lesson-studio`. ⚠️ Contam na cota de
  1 GB por perfil (risco aceito).
- **Identificador do rascunho**: `CreationItemParams` exige UUID para os dois tipos de aula;
  `LessonDraftAccessService` também valida antes de consultar o repositório. As ferramentas livres
  mantêm os identificadores genéricos. Identificador inválido retorna 400, nunca erro SQL 500.
  As listas vêm de `PRODUCT_CREATION_TOOL` e `LESSON_CREATION_TOOL` (o `CREATION_TOOL` é a união).
- ⚠️ **Reverter o members para antes da 0101 com o Kids no ar**: o código antigo não grava nem zera
  `content_fingerprint` (reenvio, `restorePrevious`, promoção no commit). Depois da janela, rode
  `update members.studio_submissions set content_fingerprint = null where submitted_at >= <início>`
  e o mesmo nas `creations` dos tipos de aula; impressão nula deixa o critério passar.
- **Quem pode reservar** é `LessonDraftAccessService` (`application/creations/`), a régua da FASE e
  não a da posse: aula publicada sem "Em breve", curso liberado à conta, aula destravada, bloco
  numa parte já aberta, do tipo da ferramenta e fora da galeria. Cache de 60 s por
  (conta, perfil, tipo, bloco), nunca além do `expiresAt` da matrícula, e APAGADO na hora quando a
  matrícula da conta é revogada ou expirada (11/10/2026): o serviço ouve a mesma
  `invalidateToolOwnership` do cache de posse (`onToolOwnershipInvalidated`, em
  `tool-ownership-cache.ts`). Antes a reserva seguia aceita por até 60 s depois da revogação.
  ⚠️ Uma checagem EM VOO quando a invalidação chega não regrava o cache (full review de
  11/10/2026): os dois caches leem `toolOwnershipGeneration()` antes das consultas e só guardam se
  ela não mudou (`rememberToolOwned` recebe a geração lida). Sem isso a revogação que chegava entre
  o `requireById` e o fim da checagem era desfeita por mais 60 s
  (`tests/unit/tool-ownership-race.test.ts`).
  Só a RESERVA passa por ele; listar, baixar e apagar seguem abertos.
  `CreationsService` recebe o serviço como 4º argumento e escolhe entre ele e `assertToolOwned`.
- **Impressão do conteúdo** (migration **0101**, colunas `varchar(70)` nulas, `IF NOT EXISTS`):
  `creations.pending_content_fingerprint` na reserva, promovida a `content_fingerprint` no commit;
  `studio_submissions.content_fingerprint` gravada no envio (Estúdio e Pinta; nula na galeria).
  Restaurar a versão anterior de um envio zera a impressão. `getDraftStates(userId, tool, itemIds)`
  lê impressão e hora de cada rascunho num SELECT só. ⚠️ Os DDL dos `tests/db` precisam das colunas
  em CADA arquivo (o banco de teste é compartilhado).
- **O critério**: `SectionProgressionService` (8º argumento `drafts?`) junta envio e rascunho das
  partes com `submissionUpToDate` e pergunta ao `submissionFreshness` do core; `outdated` vira a
  pendência `submission-outdated`.
- ⚠️⚠️ **Assentar só ao avançar** (`read(owner, lesson, {settle})`, `SectionSettle = 'all' |
  {before}`): até aqui toda leitura gravava a parte concluída (até o progresso do vídeo) e a
  congelava. Uma parte com o critério só é GRAVADA quando a criança navega para depois dela
  (`learning.service` manda `{settle: {before: alvo}}`) ou conclui a fase (`mark-lesson-complete`
  manda `'all'`); numa leitura passiva ela aparece concluída na tela e nada depois dela é gravado.
  Sem isso, a última mudança ainda na fila do navegador deixaria a parte fechar sem o reenvio.
  O player sobe o rascunho (`flushAll`) logo antes de navegar.
- `get-lesson.service.ts` devolve `submittedAt` (ISO) e `contentFingerprint` do envio; os DTOs
  (`CREATION_TOOL`, `fingerprint` na reserva e nos envios, `submissionUpToDate` no
  `SectionCompletionSchema`) declaram tudo (o Elysia descarta o que não está no schema).
- Testes: `tests/integration/lesson-drafts.test.ts` (acesso, impressão, critério, leitura passiva
  não grava e navegação grava) e os DDL de `tests/db`.

## A cor do perfil — 17/09/2026

O alternador de dois temas (`padrao` ⇄ `pink`) virou um CATÁLOGO de cores escolhido pela pessoa.
O vocabulário (ids, rótulos em português, cor da casa) mora em **`@sistemazero/core/palette`**; o
Members guarda a escolha e serve a rota.

- **Migração `0088_profile_palette`** (escrita À MÃO — `db:generate` proporia DROP + ADD no lugar
  do rename, e o RENAME pede prompt interativo): dropa o CHECK antigo, `RENAME COLUMN kids_theme →
  palette`, `varchar(32)` ANULÁVEL sem default, `UPDATE … SET palette = NULL WHERE palette =
  'padrao'` e só ENTÃO um CHECK **de forma** (`palette is null or palette ~ '^[a-z0-9-]{1,32}$'`).
  ⚠️⚠️ O CHECK vem DEPOIS do UPDATE de propósito: todas as migrações pendentes correm numa
  transação só, e um `ADD CONSTRAINT CHECK` valida as linhas existentes.
- ⚠️ **A régua de quais cores existem NÃO está no banco.** Ela é de forma, então uma cor nova é
  uma linha no core — nunca uma migração — e um seletor livre um dia só afrouxa o que já existe.
- ⚠️⚠️ **`'padrao'` é ANULADO, nunca apagado.** Ele era o "desligado", não uma escolha; a LINHA
  guarda a relação perfil↔conta, lida em SQL cru pelo `challenge-lifecycle.repository`. Pelo mesmo
  motivo a tabela `profile_preferences` NÃO pode ser renomeada. Coberto em
  `tests/db/profile-palette-migration.test.ts`, que roda o DDL de verdade sobre dados de verdade.
- **Rota `GET|PUT /members/preferences`** (`learning.routes.ts`), união derivada de `PALETTES`.
  ⚠️ A rota LEGADA `/members/preferences/kids` — que mapeava `padrao ↔ null` — foi REMOVIDA em
  17/09/2026, uma release depois dos apps. **Ordem de deploy: members → gateway → apps**; uma
  versão antiga de app apontando para a rota morta recebe 404 no alternador de tema.
- **Critério de aula:** a ação de plataforma `change-theme` passou a valer por `palette !== null`
  ("escolheu uma cor"). ⚠️ O ID `change-theme` NÃO muda — ele viaja dentro de conteúdo de aula
  publicado; o que mudou foi o rótulo ("Escolher a minha cor").

## Recados e evidências Kids — 11/09/2026

Migrações `0084_kids_recados_evidence` e `0085_explicit_section_criteria`: envios com destinatários
persistidos, workflow de conversas, contexto de ajuda e evidências por revisão. O worker de recados
retoma lotes confirmados a cada 5s, com entrega transacional/idempotente e conversa privada por perfil.
Prévia expira em 30min; público vem do Auth + acesso efetivo no Members, nunca da lista de conversas.
Exclusão de conta coordena as entregas e limpa snapshots/evidências usando o mesmo advisory lock.
Critérios de seção são explícitos; a migração incorpora exigências anteriores e mantém rascunhos
publicáveis por uma revisão alternativa válida somente para a transformação exata da migração.
`lesson_evidence` preserva projetos/resultados de quiz, Estúdio e checkpoints através da publicação;
relatório lista resumos e o endpoint admin de evidência individual recupera o snapshot completo.
Verificador estrutural é compartilhado no Core. Quiz obrigatório da seção permite nova tentativa
imediata; quiz avulso mantém cooldown. Detalhes: [plano](../../docs/plans/2026-09-11-kids-recados-progresso-implementacao.md).

Correções da revisão (12/09): checkpoint, quiz e entrega obtêm `lockLearningOwner` antes dos
locks de bloco/aula. A purga obtém os locks dos perfis antes de apagar evidências; novas gravações
exigem a conta responsável e verificam a cerca de exclusão. Restrições de autoria são aplicadas
na publicação, preservando a correção híbrida das aulas existentes durante a leitura do aluno.
O Members consome `@sistemazero/studio/server-project-checks`, composto somente por contratos
JSON e pelo avaliador Core, sem Blockly/React/DOM. O histórico admin tem páginas de 100 registros,
cursor por evidência (ordenação data + id) e snapshot completo sob demanda.

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Elysia, Drizzle, Zod, jose,
> Bun, etc.) — não confie só na memória; APIs mudam. Para **pesquisa, exploração e entender padrões**,
> use o **MCP do Octocode** em repositórios GitHub relevantes. Faça certo e atualizado — não "de cabeça".

Guia operacional para trabalhar neste package. Leia antes de editar.

## O que é

**Área de membros** (só back-end/API; o front-end do aluno é o
**[@sistemazero/familia](../familia)**, que consome via api-gateway).
Dois bounded contexts no mesmo serviço: **acesso** (matrícula/entitlement — visão
materializada de "o que o aluno PODE acessar agora") e **conteúdo+progresso**
(cursos → módulos → aulas polimórficas/compostas + conclusão por aluno). Runtime:
**Bun**. Linguagem: **TS (ESM)**. Porta **3004**.

> Estado: **Fatia 1 feita e testada** (motor de acesso por webhook + consumo do aluno)
> + **gestão de acesso admin** (listar membros, detalhe, conceder manual, revogar/
> expirar/estender) + **autoria de conteúdo admin** (CRUD de cursos/módulos/aulas/blocos/
> anexos + reordenação) + **posição de vídeo/continuar de onde parou** + **quiz validado
> no servidor** + **catálogo "Todos os cursos"** + **publicação por aula**
> (`lessons.is_published` + guard de publicação do curso) + **resolução de download de
> anexo** (rota `/resolve`; view do aluno SEM url) + **classificação do curso**
> (`course_ratings`, estilo Udemy — ver rota abaixo) + **bloco e-book** (kind `ebook`:
> PDF privado que vira livro 3D no community; view do aluno SEM url + rota
> `/ebook/resolve`) + **chave-mestra `all_courses`** (06/2026: 1 matrícula cobre TODOS
> os cursos publicados, atuais e futuros — ver Conceito central) + **full review
> 06/2026 com todos os achados corrigidos** (prod-readiness `HOST ::`/`/readyz`/cron
> de retenção/timeout do catálogo; retry da extensão de assinatura; progresso sem
> conclusões de aulas despublicadas; token interno também no admin; guards de
> "última aula publicada"; reativação via extend; oferta vazia → 502; validações
> de quiz/sandbox; cooldown atômico) + **2º full review (prod-readiness, 06/2026) com
> TODOS os achados implementados** (Dockerfile + railway.json — preDeploy `db:migrate`
> APENAS, o seed é de DEV e não vai a prod; índice `processed_at` + prune em LOTES;
> **uuid validado nas bordas** — params TypeBox + `userId` dos webhooks/grant manual,
> id lixo → 400 e nunca 22P02→500; URLs do admin exigem `http(s)` —
> `r2priv:` permitido em anexo/ebook — barrando `javascript:` na borda; cap de 200
> chars no `x-delivery-id`) + **gamificação kids COMPLETA — XP/streak/badges + Zappy Coins
> + avatar + quarto + missões + streak-freeze/férias + ligas + perfil público/ranking
> (06/2026, ver §Gamificação; fonte DETALHADA em
> [`docs/gamificacao.md`](../../docs/gamificacao.md))** — **~600 testes (57 arquivos)**.
> Migrations `0000` (schema `members`), `0001` (`lesson_progress`), `0002`
> (`quiz_attempts`), `0003` (`lessons.is_published`), `0004` (`course_ratings`), `0005`
> (enum `lesson_block_kind` + `'ebook'`), `0006` (enum `access_type` + `'all_courses'`),
> `0007` (índice `processed_webhooks_processed_at_idx`), `0008` (enum
> `course_audience` + coluna `courses.audience`, default `adult` — plataforma kids),
> `0009` (gamificação: enum `xp_source_type` + `gamification_profiles`/`xp_events`/
> `user_badges`), `0010`/`0011` (marcos pelo ledger `course_complete`/`quiz_perfect` +
> coluna `privileged`), `0012` (coluna `audience` — segregação por vitrine),
> `0013` (bloco `studio`), `0014`/`0015` (`gamification_profiles.account_id` +
> índices de ranking), `0016` (auto-correção do studio), `0017` (`access_type`
> `'all_kids_courses'`), `0018` (Zappy Coins: enum `coin_source_type` +
> `coin_events` + carteira em `gamification_profiles`), `0019` (avatar:
> `avatar_configs`/`avatar_inventory`), `0020` (quarto: `room_state`/`room_inventory`),
> `0021` (missões + freeze/férias: `mission_claims` + `streak_freezes`/
> `freeze_granted_month`/`vacation_from`/`vacation_to`), `0022` (ligas semanais:
> `league_membership`), `0023` (avatar 3D: `avatar_configs.photo_url` — a foto/snapshot),
> `0024` (índices únicos de `sort_order` em módulos/aulas/blocos/anexos) e `0025`
> (**certificados**: enum `lesson_block_kind` + `'certificate'` + tabela `certificates_issued`)
> — **aplicadas** no Postgres compartilhado (`sistemazero`, :5433); **`0026`**
> (`studio_submissions.account_id` — conta RESPONSÁVEL da entrega, p/ o admin mostrar
> criança+responsável; nullable, legado `null`), **`0027`** (`courses.sequential_lock`
> boolean NOT NULL DEFAULT `true` — trava sequencial estilo Duolingo, ver Conceito 10) e
> **`0028`** (`studio_submissions.message` varchar(1000) nullable — recado OPCIONAL do aluno
> ao professor no envio do Estúdio; o cap de 1000 chars no DB espelha o `maxLength` do DTO,
> como backstop) e **`0029`** (`0029_daffy_plazm`: enum `course_level`
> [`iniciante`|`intermediario`|`avancado`] + coluna `courses.level` NOT NULL DEFAULT `iniciante`
> — dificuldade do curso, alimenta o NÍVEL DO ALUNO; + `ALTER TYPE xp_source_type ADD VALUE
> 'course_showcased'` — marco "publicou no Mural") e **`0030`** (`0030_watery_martin_li`:
> `xp_events.source_level` `course_level` NULLABLE — SNAPSHOT da dificuldade gravado nos marcos
> de curso p/ o RANK NUNCA REGREDIR se o curso for re-nivelado/apagado; ver Conceito 11) e
> **`0034`** (`0034_thick_misty_knight`: `ALTER TYPE xp_source_type ADD VALUE 'challenge_entry'`
> — Desafio do mês, Fase 5 07/2026) e **`0035`** (`0035_glorious_black_cat`: report semanal dos
> pais — `parent_reports_sent` UNIQUE (account_id, week_key) + `parent_report_prefs` (account_id
> PK, `disabled`)) **APLICADAS — EM PRODUÇÃO (PR #68, `d0eb3ef`, 10/07/2026; 0029–0035 juntas)** e **`0036`**
> (`0036_clube_activity`: `ALTER TYPE xp_source_type ADD VALUE 'clube_thread'`/`'clube_comment'`
> — atividade do Clube dos Criadores, full review 07/2026; espelha a `0032` do Pensa — dois
> valores idempotentes `IF NOT EXISTS`) **APLICADA — EM PRODUÇÃO** e **`0037`**
> (`0037_mission_markers`: `ALTER TYPE xp_source_type ADD VALUE IF NOT EXISTS` de `studio_submitted`/
> `course_rated`/`room_item_buy`/`avatar_part_buy`/`mural_comment` — reforma das missões 07/2026, novas
> fontes como MARCOS amount 0; SEM tabela nova, a cadência mensal reusa `mission_claims.period_key` text)
> **APLICADA — EM PRODUÇÃO (PR #68, `d0eb3ef`, 10/07/2026)** e **`0038`** (`0038_studio_retention`: `ALTER TYPE
> xp_source_type ADD VALUE IF NOT EXISTS` de `studio_published`/`studio_publish_day`/`studio_remix`/
> `play_milestone_10`/`play_milestone_100` + `coin_source_type` + `'studio_publish_day'` — retenção
> pós-cursos do Estúdio 07/2026, ver §Missões "Retenção pós-cursos"; SEM tabela nova) **APLICADA —
> EM PRODUÇÃO (PR #68, `d0eb3ef`, 10/07/2026)** e **`0039`** (`0039_needy_rhino`: **canal de retorno professor↔aluno** —
> enums `teacher_thread_context` [`studio_submission`|`mural_publication`|`general`] +
> `teacher_message_role` [`teacher`|`student`] + tabelas `teacher_threads` (índice ÚNICO PARCIAL
> `WHERE context_type <> 'general'` + índices por aluno/vitrine e por data) e `teacher_messages`
> (FK cascade → threads); ver §Conversas com o professor) **APLICADA — EM PRODUÇÃO (PR #68, `d0eb3ef`, 10/07/2026)**.
> ⚠️ Ao gerar a PRÓXIMA migration: o `db:generate` re-adiciona os `ALTER TYPE ADD VALUE` das 0036–0038
> (hand-authored, SEM snapshot próprio) — o snapshot `0039` já os inclui, então limpe do SQL gerado
> qualquer `ALTER TYPE` que já exista (mantenha só o DDL novo).
> E **`0040`** (`0040_solid_drax`: `teacher_messages.body` alargado p/ `varchar(8000)` — corpo das
> mensagens do canal professor↔aluno maior que o padrão) **APLICADA — EM PRODUÇÃO (PR #68,
> `d0eb3ef`, 10/07/2026)** e **`0041`** (`0041_free_wendell_vaughn`: **quota de IA por conta** — tabela `ai_usage_daily`
> (account_id, day date SP mode:'string', feature varchar(40), used, privileged; PK composto +
> índice por day); `POST /members/ai-usage/consume` (JWT via gateway, `resolveAccountId` +
> `isPrivilegedActor` — equipe NUNCA é recusada mas o consumo é GRAVADO com `privileged=true`) →
> `{allowed, scope?: 'day'|'month', usedDay, usedMonth, unlimited?}` (limites env
> `AI_LIMIT_DAILY`=50 / `AI_LIMIT_MONTHLY`=500; mês = SUM do mês; transação + advisory lock
> `'ai-usage:'+accountId`, upsert atômico — provado contra Postgres real em
> `tests/db/ai-usage-atomicity.test.ts`) + `GET /members/admin/ai-usage?month=` (staff+ — totais,
> por feature, por dia, top 20 contas); consumidor = member-shell (Pensa chat/sínteses + describe
> do Mural, FAIL-OPEN lá) **APLICADA — EM PRODUÇÃO (PR #68, `d0eb3ef`, 10/07/2026)** e **`0042`**
> (`0042_known_yellowjacket`: `renewal_reminders_sent` — dedupe do lembrete de renovação do anual
> à vista, ver §Fluxo de integração) **APLICADA — EM PRODUÇÃO (PR #68, `d0eb3ef`, 10/07/2026)** e
> **`0043`** (`0043_bouncy_the_renegades`: `challenge_custom_themes` + `challenge_month_overrides`
> — Desafio do mês gerenciável pelo admin, ver §Desafio do mês GERENCIÁVEL) e **`0044`**
> (`0044_huge_ezekiel`: **eixo 2D/3D — reforma da jornada 07/2026** — enum `course_track`
> [`2d`|`3d`] + `courses.track` NOT NULL DEFAULT `2d` + `xp_events.source_track` NULLABLE
> **SEM backfill DE PROPÓSITO** — a contagem usa `coalesce(source_track, courses.track, '2d')`,
> então re-taggear um curso 3D no admin corrige os marcos legados sozinho; congelar '2d' no
> backfill impediria isso. Ver Conceito 11).
> E **`0045`** (`0045_strange_marvel_apes`: `ALTER TYPE xp_source_type ADD VALUE IF NOT EXISTS
> 'studio_activity_day'` — XP DIÁRIO de CRIAR no Estúdio Completo, ver §Missões "Retenção pós-cursos";
> SEM tabela/coin-enum novos — é XP puro que MOVE o streak, sem moeda).
> E **`0046`** (`0046_light_runaways`: `ALTER TABLE challenge_custom_themes DROP COLUMN suggested_kit`
> — a "dica do kit" saiu do Desafio do mês (as sugestões confundiam mais que ajudavam; decisão da
> usuária). O card kids não mostra mais dica; o tema agora é só emoji/título/descrição).
> E **`0061`** (`0061_clammy_salo`: `ALTER TYPE "members"."lesson_block_kind" ADD VALUE IF NOT EXISTS
> 'coming_soon'` — bloco "Em breve" da aula em produção, ver Conceito 6; carimbo `when`
> **1786184793918**, acima da marca d'água da `0060`. SEM tabela/coluna nova) — **APLICADA em
> LOCAL**, PENDENTE em staging/prod. ⚠️ Três consultas comparam a coluna enum ao literal
> `'coming_soon'` (uma delas no caminho do ALUNO, o `search` do Zappy): subir o código ANTES da
> migration dá `invalid input value for enum` — a mesma forma do incidente 03/08. O `preDeployCommand`
> roda `db:migrate` primeiro, então a ordem está garantida; confirme que ela entrou antes de dar o
> lote por no ar.
> E **`0065`** (`0065_pinta_block`: `ALTER TYPE "members"."lesson_block_kind" ADD VALUE IF NOT
> EXISTS 'pinta'` — bloco do ateliê de desenho, ver Conceito 6; carimbo `when` **1786790416110**,
> acima da marca d'água da `0064`; SEM tabela/coluna nova) — **APLICADA em LOCAL e CONFERIDA por
> `pg_enum`**, pendente em staging/prod. ⚠️ Consultas comparam a coluna ao literal `'pinta'` (o
> espelho SQL `lessonHasGatingBlock`, entre outras): subir o código ANTES dá `invalid input value
> for enum`. ⚠️ **O array do `schema.ts` põe `'pinta'` no FIM**, espelhando a física do banco
> (`ADD VALUE` anexa) — inserir no meio faz um `db:generate` futuro enxergar enum divergente e
> propor RECRIÁ-LO, levando a coluna junto. Conferido rodando `db:generate` (propôs só o ADD
> VALUE, nada destrutivo) e descartando a migration duplicada.
> E **`0066`** (`0066_wide_randall`: `studio_submissions.previous_project` jsonb +
> `previous_submitted_at` timestamptz, ambas NULLABLE — backup da versão anterior da entrega,
> ver §Entregas; carimbo `when` do relógio real, acima da `0065`; o `db:generate` re-propôs o
> `ALTER TYPE … ADD VALUE 'pinta'` e ele foi TIRADO do SQL — regra deste arquivo; a geração
> também CUROU o snapshot `0065` ausente na linhagem `meta/`, criando o `0066_snapshot.json`).
> ⚠️ As migrations `0029`/`0030` têm 55P04 LATENTE num banco ZERADO (enum ADD VALUE + uso no mesmo
> lote) — os testes de banco criam o DDL direto em vez de rodar `migrate()` do zero.
>
> 🚨 **INCIDENTE 03/08/2026 — migration PULADA EM SILÊNCIO (aulas fora do ar em staging E prod).**
> O drizzle aplica só o que tem `when` **acima da marca d'água** (`created_at` do último aplicado).
> As `0055`–`0058` foram carimbadas À MÃO com datas no FUTURO (`1785800000000`–`1785800300000` =
> 03/08 23:33–23:38); a `0059`, gerada pelo `db:generate` com o relógio REAL (02/08 21:17), nasceu
> ~26h ABAIXO dessa marca → o `preDeploy` rodou, disse **`Exited with code 0` e não aplicou nada**.
> O código novo foi ao ar consultando `lesson_blocks.content_revision`, que não existia: **toda**
> consulta de blocos passou a falhar → `GET` da aula 500 → Server Component do kids quebrado.
> Corrigido subindo o `when` da `0059` para `1785800400000` (+ `ADD COLUMN IF NOT EXISTS`).
> ⚠️ **REGRA:** carimbo de migration é **relógio, não numeração** — NUNCA escreva `when` à mão no
> futuro. Enquanto a marca d'água estiver adiantada (hoje 03/08 23:40), TODA migration nova gerada
> antes desse instante nasce abaixo dela e será pulada: confira o `_journal.json` e suba o `when`
> à mão. Sintoma a reconhecer: `db:migrate` verde + `column ... does not exist` no runtime.
>
> 🚨 **SEGUNDA regra, aprendida na `0063` (14/08):** `ALTER TABLE … ADD CONSTRAINT … CHECK`
> **VALIDA as linhas que já existem**. Apertar um CHECK (a `0063` baixou o Iniciante 2D de 8 para 7
> posições) ABORTA a migração se uma única linha violar — e, como o drizzle roda **todas as
> migrações pendentes numa transação só** (`dialect.migrate` → `session.transaction` envolvendo o
> laço), o lote inteiro volta atrás e o preDeploy falha. **Aperto de CHECK exige NORMALIZAR antes**,
> com a negação exata do CHECK novo (precedente: a `0048`). Medido contra Postgres. ⚠️ Na mesma
> família: o Postgres proíbe **ESCREVER** um valor de enum adicionado na mesma transação — literal,
> cast explícito e subquery do `pg_enum`, os três recusados; só a **COMPARAÇÃO `::text`** passa.

## Conceito central (decisões travadas com o usuário)

> 📖 A explicação CONCEITUAL do modelo comercial (produto × oferta × matrícula, chave-mestra,
> bônus) está em [`docs/catalogo-e-entitlements.md`](../../docs/catalogo-e-entitlements.md) —
> voltada ao OPERADOR. **Mudou regra de acesso aqui? Atualize o manual também.**

1. **Entitlement = direito de acesso, GENÉRICO por tipo de produto** (`course |
   community | download | …`), separado do "o que comprou" (isso é do payments). É
   uma **tabela materializada** alimentada pelos eventos do payments. Padrão Stripe
   Entitlements + "pedido imutável" do e-commerce.
2. **Checagem de acesso = leitura LOCAL** (`status='active' AND (expiresAt IS NULL OR
   expiresAt > now)`). Sem chamar ninguém no caminho quente. Vitalício → `expiresAt`
   null; assinatura → `expiresAt` estendido a cada ciclo + carência. Curso **`archived`
   mantém o acesso** de quem já tem matrícula (só `draft` bloqueia) — `isCourseAccessible`.
   Havendo >1 matrícula ativa p/ o mesmo curso, o detalhe escolhe a **mais forte**
   (vitalícia > validade mais distante). **Chave-mestra** (`accessType='all_courses'`,
   `courseRef` null): acesso = "matrícula do curso OU chave-mestra ativa"
   (`findActiveForCourse`, query única com OR); cobre cursos publicados DEPOIS do grant
   sem reprocessamento. ⚠️ **Desde 06/2026 a chave-mestra cobre só cursos `adult`**:
   curso `kids` (ver Audiência, item 9) exige matrícula ESPECÍFICA — o
   `CheckAccessService` (ponto único) passa `masterCovers: course.audience === 'adult'`
   ao `findActiveForCourse`, que tira o braço `all_courses` do OR. "Meus cursos" lista
   todos os publicados da VITRINE (+ archived com matrícula específica) com o acesso
   mais forte por curso; o catálogo destrava tudo (`hasAccess`) — na vitrine adult.
   **Equipe interna = chave-mestra VIRTUAL** (06/2026): `superadmin`/`admin`/`staff`
   (header `x-auth-user-role` injetado pelo gateway — confiável pelo `x-internal-token`)
   recebem `EntitlementAggregate.virtualAllCourses()` em memória (NUNCA persistida) em
   TODAS as rotas do aluno — `isPrivilegedActor` resolvido na ROTA e propagado como
   param `privileged` aos services (CheckAccessService + list-catalog + list-my-courses).
   Rascunho continua 404 (check ANTES do bypass); rating de equipe CONTA em
   `course_ratings` (trade-off aceito — a fatia só coleta; se um dia houver média
   pública, filtrar staff na agregação).
   O union `AccessType` local é **mirror TOLERANTE de leitura** (mantém
   download/external/none legados p/ snapshots antigos carregarem) — o catálogo só
   escreve `course`/`all_courses`.
3. **Snapshot congelado no grant**: resolve no catálogo o que a oferta dá direito e
   **grava** (offer/product/sku/fulfillment/courseRef) na matrícula. Mudar a oferta
   depois NÃO altera quem já comprou.
4. **Aluno = usuário do auth** (`userId` = `x-auth-user-id` injetado pelo gateway).
   Sem identidade duplicada.
5. **Convenção**: `entitlement.courseRef === course.slug` (e === `fulfillment.courseRef`
   do produto no catálogo). É o elo oferta→curso.
6. **Aula = lista ordenada de BLOCOS** (`lesson_blocks`, união discriminada por
   `kind`: rich_text/video/image/audio/quiz/embed/ebook/**studio**/**pinta**/certificate/**coming_soon**).
   Aula composta (vídeo +
   interativo + texto) = vários blocos. Comunidade só modelada (feature é fatia
   seguinte).
   **`coming_soon` — "Em breve" (08/2026, migration `0061`):** marca a aula como EM
   PRODUÇÃO. Conteúdo `{kind, message?}` (≤500 chars; vazio → o recado padrão de cada
   renderizador, kids ≠ adulto). Enquanto o bloco existir: (a) `toLessonDetailView`
   devolve ao ALUNO **só** os blocos `coming_soon` e **zera `attachments`** — o portão
   começa aqui, na projeção, senão o conteúdo inacabado viajaria no payload e seria lido
   no devtools; ⚠️ **mas NÃO pode parar aqui** (full review 08/2026): um id de bloco/anexo
   visto ANTES sobrevive na aba aberta, no histórico e num HAR, e as rotas laterais
   resolvem o conteúdo direto de `lesson.blocks`. O `hasComingSoonBlock` é aplicado nas
   **CINCO portas** que carregam a aula pelo id — `get-attachment-download`,
   `get-ebook-download`, `submit-quiz-attempt` (que ainda devolveria o **GABARITO** e
   creditaria XP), `submit-studio-project` (cujo upsert último-vence SOBRESCREVERIA a
   entrega boa) — todas com 404 — e **`get-showcase-payload`** com `eligible:false`, a
   única com efeito **PÚBLICO** (o HUB revalida por ela no publish; sem o portão, uma
   aba velha publicaria no Mural um projeto de aula não-servida, gravando marco/badge/
   troféu). FORA de propósito: `get-studio-carryover` e `get-own-studio-submission`, que
   devolvem o projeto do PRÓPRIO aluno; (b) `mark-lesson-complete` lança
   `LessonComingSoonError` → **409
   `LESSON_COMING_SOON`** (gate ANTES dos de quiz/estúdio, cujos blocos estão
   escondidos; dentro do `if (!completedIds.includes(...))`, então aula JÁ concluída não
   regride); (c) `isCompletionGatingBlock` devolve `true` → a autoria já recusa misturar
   com certificado (⚠️ o espelho SQL `lessonHasGatingBlock` precisa acompanhar — o fake
   in-memory usa a função do DOMÍNIO, então **nenhum teste de integração alcança o
   SQL**; quem o trava é `tests/db/gating-block-sql.test.ts`, que roda o predicado real
   contra Postgres e compara com o domínio caso a caso);
   (d) a aula sai da base didática do **Zappy** por DOIS filtros: o `search` barra na
   LEITURA (o que vale, e vale no instante em que a autora adiciona o bloco) e o
   `listPublishedKidsBlocks` para de REINDEXAR. ⚠️ O `reconcilePublishedBlockSources`
   NÃO filtra, de propósito: ele APAGA, e `video-vtt`/`student-notebook` não se
   reindexam sozinhos (o backfill é manual e devolve `pending[]` para o painel
   re-extrair) — ligar "em breve" por 5 minutos com um backfill na janela custaria a
   aula inteira na base, sem nada restaurar. Defesa em profundidade cara e inútil, já
   que quem barra a leitura é o `search`. **EQUIPE vê a aula
   inteira** (`privileged` chega do `GetLessonService` ao mapper) — é o "Ver como aluno"
   da autoria; mas nem a equipe conclui. Tirar o bloco devolve tudo ao normal. Testes:
   `tests/integration/coming-soon.test.ts`.
   **Autoria v3 (06/2026):** `embed` aceita SÓ `{html, sandbox?}` no DTO
   (sempre iframe sandbox no front; `embedType`/`src`/`height` são legado tolerado no
   TYPE mas rejeitado na escrita); `ebook` = `{url: 'r2priv:<key>', title?}` — PDF no
   bucket R2 privado que o community renderiza como livro 3D com marca d'água.
   **`studio` (06/2026, migration `0013`):** editor `@sistemazero/studio` embarcado e
   pré-configurado pelo admin — `{initialProject (snapshot Project, JSON opaco — o front
   sanitiza, teto `MAX_STUDIO_PROJECT_CHARS` 1.5M), level?, allowBlocks?, allowCategories?,
   allowedModes?, allowLevelReveal?}`. ⚠️ **`allowBlocks` é RESTRITIVO** (06/2026): lista
   NÃO-vazia = a paleta do aluno mostra SÓ esses blocos (+ as 🗂️ Áreas do projeto, sempre
   visíveis), ignorando nível/categoria; vazia = curadoria por nível. (Era aditivo "sempre
   visível"; sem UI, ninguém usava o sentido antigo.) A config NÃO é segredo (vai inteira ao aluno). O aluno
   ENVIA o projeto (`POST …/blocks/:blockId/studio-submission` `{project, results?, message?}`) → tabela
   `studio_submissions` (1 linha/aluno+bloco, upsert — reenvio último-vence)
   (**`message`** = recado OPCIONAL do aluno ao professor, ≤1000 chars, trim→null, coluna
   `studio_submissions.message` migration `0028`; volta nas views admin `StudioSubmissionSummaryView`/
   `DetailView` p/ o professor ler nas Entregas) e isso
   ⚠️ **As rotas que carregam o projeto** (entrega do aluno + autoria do bloco:
   `POST /admin/lessons/:id/blocks` e `PATCH /admin/blocks/:id`) têm teto de CORPO próprio
   `MAX_STUDIO_BODY_BYTES` no server (default **2 MB**, `bodyLimitForPath` em `server.ts`),
   separado do teto pequeno de 64 KB das demais rotas — 06/2026: antes o teto global de 64 KB
   barrava **413 toda entrega não trivial** (era 100% quebrado em prod, onde a env não é setada).
   Corpo acima do teto → **413 em TODAS as rotas** (`onTransform` global; antes só os webhooks
   barravam o oversize, as rotas de aluno caíam em 422 confuso com `{}`).
   **bloqueia a conclusão da aula até enviar** (`STUDIO_GATE_NOT_SUBMITTED`→409, espelha o
   gate do quiz — ver mark-lesson-complete). A projeção member-facing anexa
   `studioState {submitted, submittedAt, lastScore?, passed?}` (como o `quizState`). Admin
   acompanha em `GET /members/admin/blocks/:id/studio-submissions[/:userId]` (lista + projeto
   inteiro + nota/resultado p/ abrir no Estúdio do professor) e, **por CURSO**, em
   `GET /members/admin/courses/:id/studio-submissions` (07/2026 — aba "Entregas" do curso no admin:
   TODAS as aulas/blocos num só lugar, `listByCourse` join lessons/modules ordenado por
   módulo→aula→data + `blockId`/`lessonTitle`/`moduleTitle`; o detalhe reusa a rota por-bloco) e,
   **GLOBAL**, em `GET /members/admin/studio-submissions` (07/2026 — página "Entregas" da Sala do
   Professor no admin: fila de TODOS os cursos, `listAll` com join `courses` → `courseId`/
   `courseTitle`/`audience` + **`answered`** derivado de `teacher_threads` [EXISTS de mensagem
   `teacher` com `created_at >= submitted_at` no contexto da entrega — um REENVIO do aluno REABRE a
   pendência] **+ `reviewed`** (ver abaixo), PENDENTES primeiro + `submitted_at desc`, filtros
   `courseId/audience/status pending|answered|reviewed`, paginação com `total` e teto 100; query DTO
   local em `content.routes.ts`; testes HTTP em `tests/integration/studio-global-submissions.test.ts`).
   ⭐ **"Já conferi esta entrega" (08/2026, migration `0055`, colunas `reviewed_at`/`reviewed_by`):**
   até aqui "fechada" era SÓ "respondi um recado" — e a conversa só nasce quando a criança escreve
   algo no envio, então **a entrega sem recado ficava pendente para sempre** (não havia o que
   responder). Agora **FECHADA = `answered` OU `reviewed`**: `reviewed = reviewed_at is not null and
   reviewed_at >= submitted_at` (a MESMA régua do recado → **um reenvio reabre sozinho**, sem apagar
   o carimbo), o filtro `pending` é a negação das DUAS e o `orderBy` de pendentes-primeiro acompanha.
   Os dois campos vão SEPARADOS na linha (o painel distingue "respondi" de "só conferi"). Escrita:
   **`POST /members/admin/studio-submissions/:blockId/:userId/review`** `{reviewed: boolean}`
   (`false` desfaz; entrega inexistente → 404) — `markReviewed` no port/repo (UPDATE pela chave única,
   sem advisory lock) + `StudioSubmissionsAdminService.markReviewed` (recebe o `clock` no construtor).
   ⚠️ O `upsert` do reenvio NÃO lista `reviewed_at` no `set` — o carimbo sobrevive e é a COMPARAÇÃO
   que o invalida. Não dispara NADA (sem XP, sem recado, sem sino, sem desbloqueio de aula): a
   criança só passa a ver o selo — `studioState.reviewed` na projeção da aula
   (`summarizeByBlockIds` traz `reviewedAt`; `get-lesson` compara com o `submittedAt`).
   Gateway: entrada nova `members-admin-studio-submissions-write` (a de leitura é GET-only).
   ⭐⭐ **Backup "versão anterior" da entrega (08/2026, migration `0066` — fecha a janela do
   reenvio último-vence):** colunas `previous_project` jsonb + `previous_submitted_at`
   timestamptz em `studio_submissions`. O `upsert` copia a versão ANTIGA para elas nos DOIS
   caminhos do `onConflictDoUpdate` — no SET, `` sql`${studioSubmissions.project}` `` (coluna
   QUALIFICADA lê o valor VELHO da linha; ⚠️ NÃO é `excluded.*`, que seria o valor novo). Assim
   a criança que reenvia o template por cima do jogo entregue tem UMA versão de volta.
   - ⚠️ **`getOne` devolve SÓ `previousSubmittedAt`**, nunca o `previous_project`: o `getOne`
     também serve o seed do aluno e o carryover — dois jsonb de até 1,5 MB dobrariam o payload
     das rotas quentes. O projeto anterior tem endpoint dedicado:
     **`GET /members/admin/blocks/:id/studio-submissions/:userId/previous`** →
     `{project, submittedAt}`, 404 `ContentNotFoundError` sem backup (cabe no wildcard
     `members-admin-blocks-read`).
   - **`POST /members/admin/studio-submissions/:blockId/:userId/restore-previous`** (sem body;
     wildcard `…-studio-submissions-write`): **UM UPDATE atômico** em que todas as expressões do
     SET leem a linha ANTIGA — `project↔previous_project`, `submitted_at↔previous_submitted_at`,
     `score/results/checked_at = null` — TROCA reversível (restaurar 2× volta ao que era).
     **Preserva `passed_at`** (sticky: restauração do professor não pune a criança),
     `reviewed_at/by` e `message`. `WHERE … previous_project IS NOT NULL` → sem backup = 404.
     ⚠️ Efeito na FILA: restaurar move `submitted_at` para TRÁS, então as réguas
     `reviewed`/`answered` (`>= submitted_at`) podem fechar a pendência — coerente (o professor
     está mexendo nela). Provado contra Postgres real em
     `tests/db/studio-submission-previous.test.ts` (upsert copia nos dois caminhos, swap
     atômico, reversibilidade, restore sem backup = false).
   - **`GET /members/admin/courses/:id/submission-counts`** → `{total, byLesson, byBlock}`
     (`countByCourseGrouped`: GROUP BY block_id, lesson_id — colunas da própria tabela, sem
     join; cabe no wildcard `members-admin-courses-read`). Alimenta os confirms de EXCLUSÃO do
     admin: as FKs em cascata apagam as entregas junto do bloco/aula/módulo/curso, e o confirm
     passa a dizer QUANTAS vão embora.
   A entrega grava **`account_id`**
   (conta responsável; no kids = o pai, ≠ do `user_id` que é o PERFIL da criança — no adulto são
   iguais; migration `0026`) → o BFF do admin hidrata a CRIANÇA (nome do perfil) + o RESPONSÁVEL.
   ⚠️ **REMOVIDO em 18/10/2026** (ver "Objetivos da parte" no topo); histórico: **AUTO-CORREÇÃO (fase 2, migration `0016`):** o `StudioBlock` ganha `activity?`
   (enunciado + `checks[]` união `structure`/`behavior`/`testcase`/`code` + `passingScore?`)
   — `domain/course/studio-activity.ts` (PURO: `gradeStudioActivity`/`evaluateStructureRule`/
   `validateStudioActivityAuthoring`, espelha `quiz.ts`). **Correção HÍBRIDA:** o cliente
   (@sistemazero/studio) roda TUDO e manda `results` no submit; o servidor **RECALCULA só
   `structure`** andando o IR submetido (`verifiedBy:'server'`) e REGISTRA o reportado p/
   behavior/testcase/code (`verifiedBy:'client'`) — só `structure` é à prova de fraude.
   Colunas novas em `studio_submissions`: `score`/`results`/`checked_at`/`passed_at` (STICKY).
   Award `studio_passed` (XP = quiz, idempotente por bloco). Gate: `activity.passingScore`
   exige aprovação (`STUDIO_GATE_NOT_PASSED`→409); sem nota = só envio. ⚠️ as definições
   (esperados/`code`) VÃO ao aluno (feedback instantâneo) — plataforma formativa; o gate
   confiável é o `structure` server-side. As fixtures do `evaluateStructure*` PRECISAM casar
   com as do `structure.ts` do studio. ⚠️ Como behavior/testcase/code são REPORTADOS pelo
   cliente (burláveis), `validateStudioActivityAuthoring` EXIGE ≥1 checagem `structure` quando
   há `passingScore` (gate gated sem structure seria forjável) — espelha "quiz gated precisa
   de ≥1 questão". Atividade FORMATIVA (sem nota) aceita só checagens client-trusted.
   **PROJETO CONTÍNUO (cadeia, carryover):** o `StudioBlock` tem `chain?: string` (campo no
   jsonb `content` — SEM migration). Aulas com o MESMO `chain` no mesmo curso formam uma
   sequência que constrói um único projeto (ex.: um jogo). `GET /members/lessons/:lessonId/
   blocks/:blockId/studio-carryover` → `{project|null}` devolve a ÚLTIMA entrega do aluno no
   bloco studio `chain`-igual da aula PUBLICADA imediatamente anterior (ordem do curso:
   `module.sortOrder`, depois `lesson.sortOrder` — `CourseRepository.findPrecedingChainBlock`,
   que recebe também o tipo de bloco). O Estúdio prioriza um rascunho ou envio da aula atual.
   Na primeira abertura, o leitor `DrizzleLearningLessonAssetsReader` procura a entrega
   anterior do mesmo perfil, inclusive se ela ainda não atingiu a nota de corte.
   Na Cena Viva em blocos, as etapas de experimentação não têm entrega. A última parte
   que usa o editor precisa de um objetivo obrigatório. A próxima aula retoma o projeto
   da última verificação aprovada dessa parte na revisão vigente, guardado em
   `lesson_evidence`. A leitura confere curso, cadeia, publicação, dono, conta de origem
   e ambiente, sem criar outra entrega nem publicar no Mural. Sem antecedente válido,
   o editor usa o projeto inicial da aula. Um ambiente incompatível interrompe a abertura.
   **CARREGAR O PRÓPRIO ENVIO (save na nuvem, 06/2026):** `GET /members/lessons/:lessonId/blocks/
   :blockId/studio-submission` (MESMO path do POST, distinção pelo método) → `{project|null}` via
   `GetOwnStudioSubmissionService` (`getOne(userId, blockId)` — o ENVIO deste bloco/perfil; espelha
   o carryover: acesso pela CONTA, projeto pelo PERFIL). É a **2ª prioridade** de seed no front
   (depois do rascunho LOCAL por perfil, antes do carryover): num navegador NOVO, sem rascunho
   local, a criança retoma o que enviou em vez do template. Lazy (projeto pesado, fora do GET da aula).
   **VITRINE (Mural dos Criadores, 06/2026):** o `StudioBlock` ganha `showcase?` (`{enabled,
   title?, summary?, defaultCoverUrl?}`, no jsonb `content` — SEM migration). O admin liga
   `enabled` no bloco da ÚLTIMA aula do projeto; ao concluí-la, o `LessonCompleteView` traz
   `showcase: {blockId, title}` (aditivo) → o front kids mostra o botão "Publicar no Mural". O
   conteúdo AUTORITATIVO (a criança não escreve) vem de `GET /members/lessons/:lessonId/blocks/
   :blockId/showcase-payload` (`GetShowcasePayloadService`, espelha o carryover — acesso pela CONTA,
   entrega pelo PERFIL): `{eligible, title, summary, defaultCoverUrl, chain, courseId, audience}`,
   `eligible:false` se o bloco não é vitrine/desabilitado/sem entrega. O BFF re-busca isso no
   clique e publica no hub (`POST /hub/internal/showcase-thread`). ⚠️ O **HUB também re-valida** a
   elegibilidade via `GET /members/internal/showcase-eligibility?accountId=&userId=&lessonId=&blockId=&privileged=`
   (rota S2S, MESMO `GetShowcasePayloadService`) — a rota de publicação é alcançável na borda por
   qualquer conta ativa, então o hub não confia no corpo (full review 18/06). ⚠️ **`privileged` agora
   HONRADO (07/2026 — reversão):** o hub repassa `?privileged=true` quando o ator é EQUIPE (o papel vem
   do gateway) e o members o passa ao `execute(...)` — admin/staff PUBLICA no Mural p/ testar o fluxo
   (chave-mestra virtual; a rota de aluno `showcase-payload` já honrava `isPrivilegedActor`). Antes era
   `privileged:false` fixo (equipe não ia ao Mural) — a trava impedia testar. Aluno comum é sempre `false`.
   **`pinta` — o ateliê de desenho na aula (15/08/2026, migration `0065`):** o irmão do bloco
   `studio`, para DESENHO. `{initialAsset (snapshot PintaAsset, JSON defensivo aqui), allowTools?,
   chain?}`. A professora cria o desenho (tipo + tamanho) no editor embutido do admin; a criança
   desenha na aula e ENVIA — e isso **bloqueia a conclusão** (`PINTA_GATE_NOT_SUBMITTED`→409),
   como o Estúdio. Sem auto-correção (não existe régua de "desenho certo").
   ⭐ **REUSA `studio_submissions` inteira**, e é isso que fez a fatia caber: a fila global do
   professor, o status pendente/respondida/conferida e a conversa de Recados (contexto
   `studio_submission`, com copy neutra) funcionaram sem uma linha nova. A ficha 360 agora
   resolve `lesson_blocks.kind` e discrimina `studio_submission` de `pinta_submission`; o
   resumo dos pais chama o total compartilhado de **entregas**, nunca de projetos.
   `SubmitStudioProjectService` e
   `GetOwnStudioSubmissionService` ganharam o param `kind: SubmissionBlockKind` (`'studio'` |
   `'pinta'`, default studio), definido uma única vez no domínio (`lesson-block.ts`) — o que muda
   é o kind exigido, o teto e o nome no erro. Na ficha 360, `passed` é **`null` sem correção**
   (`checkedAt=null`); `false` significa reprovação real, nunca apenas ausência de `passedAt`.
   ⚠️ Dívida assumida: o nome da tabela passa a mentir um pouco (é "entrega de aula").
   Rotas: `POST|GET /members/lessons/:lessonId/blocks/:blockId/pinta-submission` (o GET devolve
   `{asset}`, não `{project}` — quem consome é o bloco de desenho) e
   `GET …/pinta-carryover`. Projeção: **`pintaState`** em
   campo PRÓPRIO (mesma forma do `studioState`; os dois blocos coexistem na mesma aula e o front
   escolhe pelo `kind`, não por qual estado veio preenchido).
   🚨 **Editar um bloco NUNCA apaga `studio_submissions` (regra REVERTIDA 08/2026 — incidente de
   produção).** A régua antiga (`shouldInvalidateBlockProgress`: QUALQUER mudança de conteúdo de
   bloco quiz/studio/pinta apagava as entregas do bloco) destruiu entregas reais: o snapshot do
   `initialProject` re-serializado pelo admin quase nunca é byte-igual ao salvo (normalizações/
   migrações do editor embutido), então TODO salvar de bloco Estúdio descartava os projetos
   enviados de TODOS os alunos — o aluno via "você ainda não enviou nenhum projeto" no
   Sincronizar, o seed do "save na nuvem" e o carryover da cadeia voltavam null, e a fila do
   professor perdia o registro (caso real: aluno do Desafio do Primeiro Jogo, 08/2026). A regra
   atual (`quizGateFingerprint`/`studioActivityFingerprint` no `updateBlock`): quiz com
   questões/nota mudadas → apaga as TENTATIVAS (histórico de respostas, não trabalho autoral);
   Estúdio com a ATIVIDADE mudada → zera SÓ a correção (`score`/`results`/`checked_at`/
   `passed_at` — o `passed_at` sticky cai e o gate re-trava por `STUDIO_GATE_NOT_PASSED` até o
   aluno reenviar; o projeto FICA); Pinta → edição não toca a entrega (o gate segue aberto para
   quem já enviou — se um dia "mudou a proposta, peça de novo" for necessário, o caminho é um
   marcador de reenvio com migration, nunca apagar o desenho da criança). SQL provado em
   `tests/db/block-update-preserves-submissions.test.ts` (o fake espelha os fingerprints).
   ⭐ **Recuperação das entregas apagadas (18/08/2026) — o kit fica no repo.** A regra antiga valeu de
   21/06 (`c10ebf0f`) a 18/08 (`2a690495`); em prod não havia backup do Postgres (0 backups, 0
   agendamentos, sem PITR). O que trouxe as entregas de volta, e vale como runbook: (1) congelar
   `alter table members.studio_submissions set (autovacuum_enabled=false, toast.autovacuum_enabled=false)`;
   (2) **`bun run submissions:audit-lost`** (`scripts/audit-lost-studio-submissions.ts`, só leitura,
   cross-schema members/hub/auth): cruza a EVIDÊNCIA de que a criança tinha entrega — ledger
   `studio_submitted`/`studio_passed`, `lesson_completions` da aula com bloco gating, `teacher_threads`
   — com as linhas vivas, e lista as fontes de cópia (posts do Mural = snapshot jogável INTEIRO em
   `studio/play/<playId>.json`, público em `GET /api/studio/play/:id` do kids; entregas sobreviventes
   da mesma cadeia); (3) forense com `pageinspect` (contrib, superuser): `heap_page_items` +
   `tuple_data_split` do heap e do `pg_toast_<oid>` trazem as tuplas MORTAS (metadados inline: quem,
   qual bloco, quando, recado) e os chunks do `project`; remontar por `chunk_id/chunk_seq`,
   descomprimir pglz e decodificar o jsonb binário num Postgres LOCAL via `create cast (bytea as jsonb)
   without function` — recuperou 5 dos 11 projetos deletados que ainda tinham storage (o toast dos
   outros já tinha sido reciclado pelo autovacuum de 29/07); (4) **`bun run submissions:restore
   --manifest <json> [--confirm]`** (`studio-submission-restore.ts`): `INSERT … ON CONFLICT DO NOTHING`
   (sem alvo desde a J2b-1: cobre a chave antiga e a com o tipo do sujeito) — nunca sobrescreve linha viva, lê `lesson_id/course_id` do BLOCO, herda
   `account_id`, dry-run por padrão; provado em `tests/db/studio-submission-restore.test.ts`. Decisão
   da usuária para aula intermediária sem cópia exata: restaurar com a versão MAIS RECENTE do jogo
   (Mural/aula seguinte). Depois: `reset (autovacuum_enabled, toast.autovacuum_enabled)` + `drop
   extension pageinspect`. ⚠️ Ligar backups + PITR no Postgres do Railway (dashboard) — não existiam.
   **Cadeia entre aulas (`chain`)** — mesmo mecanismo do Estúdio: `GetStudioCarryoverService`
   ganhou o param `kind` e `CourseRepository.findPrecedingStudioBlockInChain` virou
   **`findPrecedingChainBlock(courseId, lessonId, chain, kind)`**. O kind entra na BUSCA: cadeia de
   desenho e cadeia de código nunca se cruzam, mesmo com o mesmo nome (semear o editor de desenho
   com um projeto de código quebraria o bloco em silêncio).
   ⚠️⚠️ **A armadilha que o Estúdio não tem: aqui o TIPO é load-bearing.** Um projeto do Estúdio é
   um projeto; um desenho `pixel-sprite` 32×32 não encaixa num bloco configurado como
   `vector-background`. E como o carryover VENCE o `initialAsset`, o bloco abriria calado com outra
   coisa. Por isso a AUTORIA **recusa ao salvar**: `BlockAdminService.create/update` entra em
   `ContentAdminRepository.withPintaChainLock(courseId, chain, callback)`; no Drizzle o callback
   roda na MESMA transação de `pg_advisory_xact_lock(hashtextextended(...))`, consulta e escreve
   pelo repositório transacional. Só então chama
   `assertPintaChainTypeMatches` → `ContentAdminRepository.listPintaChainBlocks(courseId, chain,
   {excludeBlockId})` → **409 `PINTA_CHAIN_TYPE_MISMATCH`** com uma mensagem que NOMEIA a aula que
   já usa a cadeia e o tipo dela (o `PINTA_ASSET_KIND_LABELS` existe só para essa frase). Decisão
   da usuária (15/08): recusar > avisar — depois de salvo, o estado quebrado só apareceria para a
   criança. O `update` exclui o PRÓPRIO id (senão trocar o tipo de um bloco sozinho na cadeia seria
   impossível: ele brigaria consigo mesmo) e snapshot ILEGÍVEL (`assetKind: null`) não conflita dos
   dois lados — recusar por causa de um bloco quebrado prenderia o autor justamente ao consertá-lo.
   ⚠️ `canonicalizeBlockContent` grava `chain.trim()` (ou remove a chave vazia). Os SQL de
   `listPintaChainBlocks` e carryover ainda aplicam `btrim` com a mesma tabela de whitespace do JS
   para ler linhas legadas, e o primeiro também espelha `pintaAssetKindOf`
   (`content->'initialAsset'->>'kind'`) — mexeu num, mexa no outro. Aulas RASCUNHO entram na
   checagem de propósito (a cadeia é da autoria). O lock fecha a corrida de dois creates/updates
   concorrentes que antes podiam ler a cadeia vazia e gravar tipos distintos. A ordem dos blocos
   tem um segundo lock por aula; cada tentativa de INSERT roda em transação/savepoint próprio para
   que uma colisão `23505` nunca deixe a transação externa em `25P02`.
   ⚠️ Nenhum teste de
   integração alcança esses dois SQL (o fake in-memory os reimplementa em JS, então lá não podem
   divergir) — quem os roda de verdade é **`tests/db/pinta-chain-sql.test.ts`**, mesma régua do
   `gating-block-sql.test.ts`.
   ⭐ Como o invariante é POR CURSO (e não "só a aula anterior"), reordenar aulas/módulos pode
   mudar QUAL bloco o carryover pega, mas nunca torna o desenho incompatível. E aula não muda de
   curso (`LessonFields` não tem `moduleId`), então não há porta lateral para o estado quebrado.
   ⚠️⚠️ **O teto `MAX_PINTA_ASSET_CHARS` (1,8 M) é ditado pelo GATEWAY, não pelo formato.** O teto
   global de corpo da borda é 2 MB e rota nenhuma pode subir acima dele. MEDIDO contra o codec
   real: personagem 128x128 com ruído = 42 k · mapa 128x128 cheio = 246 k · cenário 512x512 com 4
   camadas denso = **1,5 M** · o mesmo com ruído por pixel = **2,6 M**, que NÃO passa. Por isso a
   AUTORIA oferece no máximo **256x256** de cenário (`PINTA_LESSON_ASSET_OPTIONS`, no pacote): o
   pior caso ali cai a ~650 k e nenhuma tela configurável produz um desenho que a criança não
   consegue enviar. Telas maiores = Pinta solto, onde o desenho não trafega.
   Os 7 tipos de desenho continuam ESPELHADOS aqui (`PINTA_ASSET_KINDS`) para o domínio manter seu
   contrato próprio, enquanto as bordas HTTP usam apenas o subpath puro `@sistemazero/pinta/assets`
   (sem React/lucide no grafo). A guarda é `packages/pinta/src/assets/members-conformance.test.ts`,
   que trava tanto os tipos quanto os gatilhos de deploy do consumidor. Testes:
   `tests/integration/pinta.test.ts` + `tests/unit/pinta-block.test.ts`.
7. **Quiz é corrigido NO SERVIDOR** (`quiz_attempts` guarda o histórico; score 0–100 por
   conjunto EXATO de choices). O GET da aula **NUNCA envia o gabarito** — a projeção
   member-facing (`toMemberFacingQuizContent`) remove `correctChoiceIds`/`explanation`
   e anexa `quizState` (lastScore/passed/attemptsCount/retryAvailableAt); correções/
   explicações só chegam na RESPOSTA do submit. Quiz **com `passingScore`**: reprovar
   → **cooldown de 90s** (`QUIZ_COOLDOWN`→429; era 5 min — reduzido 07/2026, lente
   infantil: a janela dá tempo de ler a correção sem desmotivar) e bloqueia o complete da aula até
   aprovar (`QUIZ_GATE_NOT_PASSED`→409). Quiz **SEM `passingScore` = fixação**: não
   reprova (`gradeQuizAttempt` → `passed:true` ao enviar) — **sem cooldown** e o XP é
   creditado uma vez (ledger idempotente); nunca bloqueia o complete. Aula já concluída
   nunca regride; aprovado uma vez = destravado para sempre. ⚠️ Quiz **com nota de
   corte EXIGE ≥1 questão** (`validateQuizAuthoring` → 400; e o gate ignora quiz gated
   vazio): um quiz gated sem questões não é respondível → travaria a aula para sempre.
8. **Posição de vídeo + last-accessed** (`lesson_progress`, 1 linha por aluno+aula,
   upsert): `positionSeconds` retoma o vídeo de onde parou; `updatedAt` alimenta o
   `continueLessonId` (prioridade: última acessada não concluída > 1ª não concluída >
   1ª aula — `resolveContinueLesson`, puro) devolvido no detalhe e em "meus cursos".
9. **Audiência do curso = plataforma** (06/2026, migration `0008`): coluna
   `courses.audience` (`adult` | `kids`, default `adult`) — é COLUNA (não metadata)
   porque participa da AUTORIZAÇÃO (chave-mestra, item 2). Segmenta as VITRINES:
   `GET /members/courses` e `/catalog` aceitam `?audience=adult|kids` (ausente →
   `adult`, zero regressão no community; inválido → 400 via `AudienceQuery`) e os
   services filtram `listPublishedCourses(audience)` + descartam matrícula específica
   de curso da outra vitrine na resposta (o ACESSO segue válido — só não aparece ali).
   O DETALHE/aula/quiz/anexos/ebook NÃO filtram por audiência (plataforma é descoberta;
   acesso é matrícula — e a equipe precisa navegar as duas). Autoria: `CourseBody.audience`
   opcional — ausente no CREATE → `adult`; ausente no UPDATE → **PRESERVA a atual**
   (≠ do `salesPageUrl`, que limpa: um PATCH de build antigo do admin não pode rebaixar
   curso kids em silêncio). Views (`MyCourseView`/`CatalogCourseView`/`CourseDetailView`/
   `CourseView` admin) expõem `audience`. `PATCH /members/admin/courses/:id` exige a
   `version` devolvida pelo GET/POST anterior; versão divergente → `409 COURSE_CONFLICT`
   (nunca sobrescreve uma edição concorrente). O front kids é o
   `@sistemazero/community-kids`.
10. **Trava sequencial das aulas (estilo Duolingo)** (06/2026, migration `0027`): coluna
   `courses.sequential_lock` (boolean, default `true` — backfill LIGADO p/ os cursos
   existentes; toggle por curso no admin, decisão da usuária). Ligada → uma aula só fica
   ACESSÍVEL quando TODAS as aulas publicadas ANTERIORES (ordem do curso: módulo.sortOrder →
   aula.sortOrder) estão concluídas; a 1ª publicada nunca trava. **Domain puro
   `domain/progress/locking.ts`** (`isLessonLocked`/`lockedLessonIds`) REUSA o
   `precedingPublishedLessonIds` do certificado (mesma ordem dos 3 gates). Dois pontos:
   (a) o **outline** (`GetMyCourseService` → `LessonOutlineView.locked`) marca as travadas
   p/ a UI esconder/desabilitar; (b) o **gate em profundidade** no `GetLessonService` lança
   `LessonLockedError`→**423 `LESSON_LOCKED`** ao abrir uma aula travada por URL direta/mini-
   trilha. **Equipe interna (privileged) IGNORA** a trava (lockedSet vazio + gate pulado,
   espelha a chave-mestra virtual); curso com a trava desligada idem. **Aula JÁ concluída
   NUNCA trava** (espelha "conclusão nunca regride"). Autoria: `CourseBody.sequentialLock`
   opcional — ausente no CREATE → `true`; no UPDATE **PRESERVA a atual** (régua do `audience`).
   `false` é mantido. Os fronts (community + community-kids) leem `locked` por aula e renderizam
   o nó/linha travado (cadeado, não clicável) + página de "aula bloqueada" no 423.
11. **DEGRAU do CURSO + jornada do ALUNO (rank; posições na migration `0047`, normalização
   `0048` e restrição final `0049`):** o curso tem `courses.level`
   (`primeiros-passos`|`iniciante`|`intermediario`|`avancado`|`lenda`, default
   `iniciante`) **+ `courses.track`** (`2d`|`3d`, default `2d`) — o PAR é o DEGRAU pedagógico
   ("Iniciante 2D" … "Avançado 3D"). Colunas dedicadas, autoradas no admin (régua do
   `audience`/`sequentialLock`: ausentes no CREATE → defaults, no UPDATE **PRESERVAM** as atuais).
   Expostas em `CourseView` (admin) + `Catalog/My/Detail` (aluno). Com isso o ALUNO tem uma
   **jornada de 8 níveis** (`noob`→`coder`→`hacker`→`explorer`→`elite`→`architect`→`champion`→`god`
   = Faísca→Construtor(a)→Inventor(a)→Explorador(a) de Mundos→Mestre dos Jogos→Arquiteto(a) de
   Mundos→Gênio da Criação→Lenda) **DERIVADA na leitura** (sem coluna/backfill, como o
   ranking/missões): catálogo central em `@sistemazero/core/journey`, espelhado por
   `domain/gamification/levels.ts`. A régua usa POSIÇÕES ESPECÍFICAS: slot 1 de **Primeiros Passos** →
   + slots 1..8 ini-2d → + slots 1..8 ini-3d → +1..8 int-2d → +1..8 int-3d → +1..8 av-2d →
   +1..8 av-3d (**49 obrigatórios**; eram 48 enquanto o ini-2d teve 7, entre 14/08 e 15/08).
   ⚠️ **`primeiros-passos-2d` é o degrau de ENTRADA (14/08, migration `0063`)** — 1 posição só, o
   curso que a Faísca faz, mais os bônus dela. Antes o curso-base morava no `iniciante-2d` e a
   divisão Faísca × Construtor(a) era só APRESENTAÇÃO no kids, então a Faísca não podia ter bônus.
   O número de posições tem UMA exceção: use `careerSlotsForTier(tier)` do core (1 na entrada, 8 nos
   demais), nunca um 8 solto — o degrau de entrada tem 1. `courseTier(level, track)` passou a devolver `CourseTier | null` — nem todo par
   é degrau (só existe `primeiros-passos-2d`, nunca o `-3d`), e quem chama trata `null` como fora da
   jornada, igual ao `lenda`.
   🚨 **O rollout exige MANUTENÇÃO.** Os marcos guardam um retrato congelado do degrau, e o
   retrato de quem já concluiu o curso-base aponta `iniciante-2d` slot 1 — a régua nova exige
   `primeiros-passos-2d`, então a criança CAIRIA para Faísca. A `0063` solta esse retrato (os três
   campos viram NULL) para o marco voltar a seguir a etiqueta ATUAL do curso, mesmo remédio da
   `0044`. ⚠️ Mas o Postgres proíbe ESCREVER um valor de enum adicionado na mesma transação
   (medido: literal, cast explícito e subquery do `pg_enum`, os três recusados; só a COMPARAÇÃO
   `::text` passa) e o drizzle roda TODAS as migrações pendentes numa transação só — logo a
   migration não consegue re-etiquetar o curso sozinha. **Passo obrigatório do deploy:** com o kids
   em manutenção e depois do commit da `0063`, executar (o script saiu no lote FC2) `career:finalize-first-steps --course-slug
   <slug> --confirm`. O comando move o curso e RECONGELA os dois marcos na mesma transação; não use o
   admin para separar as duas operações. Sem a finalização, o curso-base vira etapa futura e pode dar
   423, portanto a janela não é cosmética. Era provado contra Postgres em
   `tests/db/journey-snapshot-release.test.ts` (apagado no lote FC2, com o script); runbook em
   `docs/jornada-do-criador.md` (histórico).
   Não é contagem genérica: um slot repetido ou fora da jornada não substitui outro.
   🚨 **RETRATO LEGADO É PARCIAL — não teste o trio, teste campo a campo (14/08, achado no banco
   de staging).** Os três campos nasceram em migrations diferentes (`source_level` na `0030`,
   `source_track` na `0044` — que deliberadamente NÃO fez backfill — e `source_career_slot` na
   `0047`), então marco premiado ENTRE elas é legitimamente parcial. Em staging os do curso-base
   eram `('iniciante', null, null)`: o `UPDATE` da `0063` exige o trio completo e por isso soltou
   **ZERO** linhas, e o guarda do finalizador, que exigia o mesmo trio, ABORTAVA o rollout justo
   nos marcos que ele existe para consertar. Pior: passar batido faria `level` congelado em
   `iniciante` + `track`/`slot` do curso vivo contarem num `iniciante-2d` slot 1 que, após a
   re-etiquetagem, não existe mais — a criança perde a entrada e cai para Faísca. O guarda agora
   verifica CADA campo isolado (nulo, ou o valor esperado); um retrato de OUTRO degrau
   (nível/trilha/posição divergente) continua barrando para revisão manual. ⚠️ Regra geral: ao
   escrever SQL contra colunas de snapshot adicionadas em épocas distintas, assuma a combinação
   parcial — o `is not distinct from` sobre um trio é um filtro bem mais estreito do que parece.
   ⭐ **Os mesmos dois marcos SEM cruzar, por curso (15/08):**
   `GamificationRepository.listJourneyCourseState(userId, audience)` devolve, numa ÚNICA consulta ao
   ledger, a qualificação da jornada e um `Map<courseId, {completed, showcased}>` no mesmo
   snapshot. O mapa alimenta `CatalogCourseView.milestones`/`MyCourseView.milestones` (kids-only —
   não há Mural no adulto), e com isso o kids monta o SELO do card ("Publique no Mural" × pronta) e
   o contador da trilha. Não existe uma segunda API para os marcos: duas implementações da mesma
   derivação poderiam divergir, e duas consultas permitiriam que um evento gravado entre elas
   deixasse a trava e o selo discordarem na mesma resposta.
   ⚠️ **A condição NÃO é a do `careerLock`:** os dois serviços buscam com `audience === 'kids'`,
   **sem** `!privileged`. Aquele `privileged` é bypass de TRAVA; este é o histórico do PRÓPRIO ator,
   e escondê-lo só apagaria o selo de quem testa a vitrine. ⚠️ Como o fake in-memory reimplementa a
   consulta em JS, nenhum teste de integração alcança o SQL — quem o roda é
   **`tests/db/course-milestones-sql.test.ts`** (audiência, perfil-irmão, e o estado torto
   "publicou sem concluir").
   Um curso "qualificado" = tem AMBOS os
   marcos no ledger `xp_events` — `course_complete` ∩ `course_showcased` (gravado pelo webhook
   abaixo) — agrupado pelo DEGRAU e pela posição (`listQualifyingJourneySlots`, INTERSEÇÃO via
   self-join no ledger, GROUP BY level+track+careerSlot). A versão em lote é
   `listQualifyingJourneySlotsForProfiles`. ⚠️ **RANK NUNCA REGRIDE POR RE-NIVELAMENTO (migrations
   `0030`/`0044`):** o degrau contado vem do **SNAPSHOT congelado** `xp_events.source_level` +
   `source_track` + `source_career_slot` (gravados nos marcos de curso no momento do award),
   NÃO do curso ao vivo. O `courses` entra só como **LEFT join** p/
   FALLBACK de linhas legadas sem snapshot (`coalesce(showcased.source_*, complete.source_*,
   courses.*)`; track legado sem curso → `'2d'` literal). Assim re-nivelar OU apagar o curso depois
   não muda o rank de quem já qualificou. ⚠️ O `source_track` NÃO foi backfillado (deliberado): o
   fallback ao `courses.track` vivo é o mecanismo de correção retroativa — a usuária re-tagueia os
   cursos 3D no admin e os marcos legados mudam de balde sozinhos. ⚠️ A REFORMA em si aceitou
   regressão de rank (decisão da usuária 17/07): a régua nova exige o degrau 3D no meio da escada —
   quem era Inventor+ sem cursos 3D desceu. `GET
   /gamification/me` e `PublicProfileView` devolvem `level: {slug, next, remaining}` (o `me` calcula
   SEMPRE — barato, por-aluno; o shell kids mostra a insígnia/aura em toda página, ≠ do ranking caro
   que fica atrás de `?ranking=true`). ⚠️ O nível só muda quando um curso é PUBLICADO no Mural (não na
   conclusão) → NÃO está no delta de `LessonCompleteView` (seria query inútil no caminho quente).
   **Webhook `POST /members/webhooks/showcase`** (HMAC + dedupe `x-delivery-id`, mesmo padrão do
   `/grant`): o HUB avisa `{userId, accountId, courseId, audience}` ao publicar a vitrine → grava o
   marco `course_showcased` (idempotente, amount 0) via `AwardGamificationService.awardCourseShowcased`.
   Como é amount 0, **NÃO toca `gamification_profiles`** (o ramo que grava `privileged`/`accountId` só
   roda com `amount > 0`) → marco de showcase não rebaixa o `privileged` de equipe. Kids-only por ora
   (o Mural é kids); a estrutura é por audiência (extensível ao adulto).
12. **TRAVA PEDAGÓGICA ENTRE CURSOS (curso-base):** separada da matrícula comercial. Cada curso Kids
   tem `careerSlot` (`courses.career_slot`, migrations `0047`–`0049`): **posição 1 = curso-base** da
   etapa (`level`+`track`), 2+ = demais; **`null` = bônus-RECOMPENSA da etapa (24/07)** — não abre
   de cara: destrava quando a etapa do bônus COMPLETA (todos os slots dela qualificados = o momento
   do level-up; reason `tier-reward`, com `requiredLevel` = o nível que completa a etapa). Bônus
   segue FORA da contagem de nível. A política PURA é
   `resolveJourneyCourseLock(qualified, tier, slot, foundationAvailable)` (core `@sistemazero/core/journey`):
   curso de etapa FUTURA → `future-tier`; na etapa atual, se não é o slot 1 e o slot 1 ainda não
   qualificou → `foundation-first`. ⚠️ **Fail-open (fix 23/07; estendido ao bônus 24/07):** sem um
   curso-base PUBLICADO na etapa não há como destravar (concluir+publicar os obrigatórios é a única
   chave), então tanto `foundation-first` quanto `tier-reward` são IGNORADOS — senão a etapa inteira
   (e, no Iniciante 2D, a jornada toda) congelaria; no bônus isso também protege o ROLLOUT em prod
   (catálogo nasce todo-bônus antes de as etapas serem montadas → nada tranca no deploy). `foundationAvailable` = `foundationByTier.has(tier)` na projeção da listagem
   (`careerLocksForCourses`) e `CourseRepository.hasPublishedFoundationCourse(audience, level, track)`
   no gate em profundidade (`CheckAccessService`, que lança `CourseJourneyLockedError` → **423
   `COURSE_CAREER_LOCKED`**). LISTA e gate usam a MESMA política (mesmo `qualified` do PERFIL). Flag
   liga só p/ `audience==='kids' && !privileged` (equipe ignora). Autoria admin valida o slot em
   `assertJourneySlot` (kids-only, máximo POR DEGRAU via `careerSlotsForTier` — CHECK da migration
   `0063`; conflito → 409 `CAREER_SLOT_CONFLICT`).
   ⚠️ **Armadilha:** curso-base sem bloco de Estúdio com vitrine (`showcase.enabled`) conclui mas
   nunca publica → slot 1 nunca qualifica → demais da etapa presos. **Aviso automático (24/07):** a
   listagem admin (`CourseAdminService.list`) anexa `hasShowcaseBlock` aos cursos-base kids
   (`ContentAdminRepository.listCourseIdsWithShowcaseBlock` — EXISTS de aula PUBLICADA com bloco
   `studio` `showcase.enabled`) e o painel do admin mostra ⚠️ "Sem vitrine". O 423 `foundation-first`
   NÃO carrega `requiredLevel` (a chave é o curso-base, não um nível — só `future-tier` o traz).
   Doc: `docs/jornada-do-criador.md`.

## Arquitetura (DDD + Hexagonal — espelha auth/catalog)

```
src/
├── domain/           # núcleo puro
│   ├── shared/          # re-export de erros do core
│   ├── course/          # course (tipos de leitura) + lesson-block (união) + errors
│   ├── entitlement/     # entitlement.aggregate (máquina de estados) + status/snapshot/fulfillment/errors
│   ├── progress/        # computeProgress (puro)
│   ├── rating/          # course-rating (chaves de feedback + isValidRatingHalf)
│   └── ports/           # entitlement/course/progress/course-rating/processed-webhook repos + catalog-gateway
├── application/      # grant/revoke-entitlement, access/check-access, list-my-courses,
│   │                 #   list-catalog (todos os published + hasAccess), get-my-course,
│   │                 #   get-lesson, mark-lesson-complete, get-course-progress,
│   │                 #   save-course-rating/get-course-rating (classificação do curso),
│   │                 #   get-attachment-download/get-ebook-download (resolve p/ o BFF)
│   └── mappers/         # views.ts (DTOs de saída + Date→ISO)
├── infrastructure/
│   ├── config/env       # Zod fail-fast
│   ├── persistence/drizzle/  # schema (pgSchema('members')), db, repos, migrations
│   └── gateways/        # catalog-http.gateway (resolve /catalog/offers/:slug/entitlements)
├── interfaces/http/  # server, routes/{members(aluno),webhooks(grant/subscription),health}, dtos (TypeBox), auth, webhook-auth, error-handler, raw-body
├── composition-root.ts  # injeção de dependências (ÚNICA) — async
└── index.ts             # loadEnv → createApplication → start (+ sinais)
```

## Comandos (de dentro de `packages/members`)

| Comando | O quê |
|---------|-------|
| `bun run dev` / `start` | servidor (watch / produção), porta **3004** |
| `bun run typecheck` | `tsc --noEmit` |
| `bun test` | testes (rode com **sandbox off** — gotcha do monorepo) |
| `bun run db:generate` / `db:migrate` | migrations (Drizzle) |
| `bun run db:seed [--slug <s>] [--grant-user <userId>]` | popula curso (idempotente) + matrícula de teste |
| `bun run check` / `check:fix` | Biome |

**Sempre** rode `typecheck` + `bun test` + `check` antes de concluir.

## Fluxo de integração (como o acesso é concedido)

```
COMPRA: payments emite payment.paid → gateway → funil /api/webhooks/payments
  funil: markPaid → registra comprador no auth (obtém userId) → DEPOIS chama:
  funil → gateway POST /members/webhooks/grant (HMAC borda 'funnel' + resign 'gateway')
          { userId, offerRef, paymentId, paidAt, accessPolicy?, subscription? }
  members: resolve snapshot no catálogo (offerRef) → upsert matrícula(s)

ACESSO: browser logado → Bearer JWT → gateway (injeta x-auth-user-id) → members
        lê matrícula local (status + validade)

ASSINATURA cancelada/expirada → funil → POST /members/webhooks/subscription { subscriptionId }
        members acha as próprias matrículas por subscriptionId e revoga/expira.
```

- **Webhooks de entrada** verificam HMAC sobre a mensagem canônica
  `"<MÉTODO>.<path>.<corpo BRUTO>"` (06/2026 — método+path impedem replay
  cross-endpoint) com `GATEWAY_HMAC_SECRET` (= segredo de resign do gateway),
  header `x-signature: t=,v1=`. HMAC é checado no hook `transform` (**antes** da
  validação do corpo → 401 antes de 422). `x-delivery-id` é **obrigatório**; dedupe por
  ele (tabela
  `processed_webhooks`): checa ANTES, marca só DEPOIS do sucesso. Falha de concessão → o
  funil devolve 502 e o gateway re-entrega (members é idempotente pela `idempotencyKey`).
  ⚠️ **Marcar-após-sucesso é DELIBERADO** (não trocar por "claim-first"): duas entregas
  concorrentes da MESMA delivery podem ambas processar, mas é INÓCUO (grant/revoke
  idempotentes). Um "claim antes de processar" fecharia essa corrida benigna, mas REGREDIRIA
  a crash-safety — um crash entre o claim e a conclusão deduparia para sempre uma concessão
  que nunca completou (comprador sem acesso). A idempotência cobre a corrida; o
  marcar-após-sucesso cobre o crash. (Full review 06/2026.)
- **Notifica o HUB (comunidade) no GRANT** (06/2026): após uma concessão por webhook
  (`/webhooks/grant`, caminho do funil) E no grant manual do admin, o members chama
  `POST /hub/webhooks/grant` `{userId, event:'grant'}` — assinado com HMAC (mesmo canônico
  `<MÉTODO>.<path>.<corpo>` + `GATEWAY_HMAC_SECRET` que o hub verifica) + `x-delivery-id`
  (uuid) p/ dedupe — DIRETO na rede interna (`HUB_BASE_URL`). É **best-effort** (o
  `HubGateway`/`createHubHttpGateway` engole erro/timeout e LOGA `hub.notify_*` — a
  concessão NUNCA falha por causa do hub) e faz o hub invalidar o micro-cache de acesso
  NA HORA, liberando espaços `community_gated`/`course_gated` sem esperar o TTL (~30s).
  Sem `HUB_BASE_URL` (dev/local) → `noopHubGateway` (não notifica). ⚠️ **REVOKES** (admin
  manage + cancel/expire de assinatura) NÃO notificam o hub hoje — a `AdminEntitlementView`
  não traz `userId` e o revoke de assinatura é set-based (sem userIds); a perda de acesso
  na comunidade ocorre dentro do TTL do hub (rede de segurança aceita).
- **Grant de oferta não resolvida** (catálogo 404) → `/webhooks/grant` devolve **502
  `OFFER_UNRESOLVED` e NÃO marca a entrega** (auto-cura uma corrida; uma divergência
  de slug permanente aflora como falhas repetidas em vez de sumir). Oferta resolvida
  **sem nenhum item** (drift de contrato — itens malformados são descartados COM LOG
  no parse do gateway do catálogo) → **502 `OFFER_EMPTY`**, mesma régua. `granted:0`
  por idempotência (já concedido) continua sendo **200** (sucesso) — o sinal é
  `offerFound`/`itemsResolved`, não a contagem.
- **Política comprada (`accessPolicy`, 09/2026):** o contrato imutável da cobrança tem
  precedência sobre os campos legados: `lifetime` → validade nula; `fixed/days` → blocos
  exatos de 24h desde a aprovação; `fixed/months` → mês-calendário UTC; `billing_cycle`
  → intervalo da assinatura + carência. Compra única fixa NÃO recebe a carência da
  assinatura. A política fica congelada também no `EntitlementSnapshot` (campo opcional
  para snapshots antigos). Combinação incoerente responde 422 antes de persistir.
  `accessPeriodMonths` permanece temporariamente para eventos antigos e vira
  `fixed/months`; `subscription` sem política continua no caminho legado; sem nenhum dos
  três campos continua sendo vitalício. Renovar compra fixa = NOVO paymentId/matrícula,
  sem encurtar uma matrícula vitalícia ou com validade mais distante já existente.
- **Desafio adulto (21/10/2026):** a oferta `desafio-primeiro-jogo-adulto-30-dias` segue a MESMA regra
  abaixo com as chaves adultas (`MURAL_GIFT_ACCESS.adult`: item `adult-mural-dos-criadores`, visita
  `…0005`); o público vem da OFERTA (`DESAFIO_30_DIAS_OFFERS` em `grant-entitlement.service.ts`), e a
  oferta adulta com o Mural Kids não ganha visita nenhuma. O curso `desafio-primeiro-jogo-adulto` entra
  nos avisos do Desafio nas versões `-adult` (ver "Ciclo do Desafio de 30 dias").
- **Desafio de 30 dias + Mural visitante:** no grant pago da oferta resolvida
  `desafio-primeiro-jogo-30-dias`, com política comprada explícita `fixed/30/days` e item de Mural
  pleno, concede também uma matrícula permanente de visitante (`product_id` sintético
  `00000000-0000-0000-0000-000000000002`, `courseRef: mural-dos-criadores-visitante`,
  `sourceKind: payment`). A matrícula usa a chave de idempotência pagamento+produto e snapshot
  vitalício; falha parcial retorna erro para o webhook reentregar. `itemsResolved` continua sendo a
  quantidade de itens do catálogo. No vencimento, a matrícula plena deixa de estar ativa e a de
  visitante permanece: não há job de rebaixamento. A oferta histórica vitalícia e outras ofertas
  não recebem esse direito adicional.
- **`POST /members/webhooks/grant-manual` (bolsa do @sistemazero/referrals):**
  concessão manual S2S SEM pagamento. `GrantManualWebhookBody` aceita a oferta legada
  `{userId, mode:'offer', offerRef, expiresAt?, sourceId?}` ou o presente novo
  `{userId, mode:'course', courseRef, expiresAt?, sourceId?}`; os demais modos seguem
  SÓ no admin JWT. No braço S2S de curso, o members exige curso `published` da audiência
  pedida (`audience`, padrão `kids`; ver "Presente adulto" no topo) (caso contrário, 503
  `COURSE_UNAVAILABLE` sem marcar a entrega). A leitura assinada
  `GET /members/webhooks/gift-course/:slug` devolve `{available:boolean}` com a mesma
  regra, para o referrals bloquear o resgate antes de criar conta. Reusa o
  `GrantManualEntitlementService`, que ganhou `sourceId?` em TODOS os
  braços do command: `sourceKind` FICA `'manual'` (enum INTOCADO — regra do monorepo) e a
  procedência vai em `sourceId` (ex.: `scholarship:<redemptionId>`); ausente → `'manual'`
  (admin como sempre). Idempotência: `manual:userId:productId` — e com `sourceId` próprio
  (≠ 'manual') a chave ganha o sufixo `:sourceId` (full review 08/2026): origens distintas
  não colidem (cortesia admin revogada/expirando ≠ bolsa — viram 2 matrículas; o acesso
  efetivo é o mais forte), e o replay da MESMA origem segue idempotente. Régua de erros
  da rota: oferta não resolvida/vazia → **502 SEM marcar** a entrega (re-entrega);
  `EntitlementSaveRaceError` (corrida de escrita esgotou retries) → **502 `GRANT_RETRY`
  SEM marcar** (transitória); `EntitlementConflictError` (manual revogada/expirada da MESMA
  origem) → **409 SEM marcar** — terminal para o CHAMADOR (o referrals marca a bolsa
  `failed grant_conflict`), mas a entrega fica destravável: o operador reativa a matrícula
  (estender) e o retry seguinte conclui. ⚠️ NÃO voltar a marcar no 409: entrega marcada +
  retry pós-conserto → `{ok:true, deduped}` SEM conceder nada — sucesso FALSO no chamador.
  Sucesso marca + notifica o hub (mesma régua do `/grant`). Mesmo HMAC + `x-delivery-id`
  obrigatório do router.
  Gateway: rotas `members-webhook-grant-manual` e `members-webhook-gift-course` (HMAC
  restrito ao consumer `referrals` + `upstreamAuth: 'resign'`). Testes:
  `tests/integration/grant-manual-webhook.test.ts`.
- **Extensão de assinatura re-tenta sob conflito otimista** (até 3×, recarregando a
  matrícula): sem isso, a renovação que perdesse a corrida p/ um cancel/ação admin
  respondia 200 e a extensão do ciclo se perdia de vez. Conflito persistente → lança
  (5xx → re-entrega). Reentrega do mesmo ciclo (validade já cobre o alvo) = no-op.
  `extendTo` avalia a REATIVAÇÃO de uma `expired` independentemente do avanço da validade
  (06/2026): renovação cujo alvo não move o `expiresAt` (ex.: `expire` marcou o status sem
  mexer numa validade ainda futura) ainda reativa — antes o early-return monotônico engolia
  o caso e a renovação se perdia.
- **API do aluno E rotas admin = defesa em profundidade**: o gateway injeta
  `x-internal-token` (`header-inject`, sobrescreve qualquer valor do cliente) e o
  members o exige nas rotas do aluno **e em `/members/admin/*`** (06/2026 — sem ele,
  qualquer processo que alcançasse o members direto na rede interna forjaria um admin
  via `X-Auth-User-*`) (`INTERNAL_API_TOKEN`, ver §env). Vazio em dev (sem gateway);
  **OBRIGATÓRIO em produção** (boot falha sem ele). É o que torna o
  `x-auth-user-id`/`X-Auth-User-*` confiáveis (só valem se passaram pelo gateway).
  Webhooks NÃO usam (já têm HMAC). O guard `assertInternalCaller` é **fail-CLOSED em
  produção** (06/2026): token `expected` vazio → no-op SÓ se `NODE_ENV !== 'production'`;
  em produção rejeita (401) — defesa em profundidade que não depende SÓ do refine do env
  (um deploy que perdesse o token jamais aceita `X-Auth-*` forjado da rede interna).
- **Catálogo** é chamado DIRETO (S2S, `CATALOG_BASE_URL`), fora do caminho quente. A rota
  de entitlements devolve o **manifesto de entrega** e (06/2026) **exige `x-internal-token`** —
  o members envia `CATALOG_INTERNAL_TOKEN` (= `INTERNAL_API_TOKEN` do catalog; opcional em
  dev/local, **OBRIGATÓRIO em produção** — boot falha sem ele). **Timeout por chamada**
  (`CATALOG_REQUEST_TIMEOUT_MS`, default 10s) — catálogo travado não pendura o webhook.
- **`GET /members/catalog`** (rota do aluno, JWT + `x-internal-token`): "Todos os
  cursos" — TODO curso `published` (**ordenado por CRIAÇÃO, mais antigos primeiro** —
  decisão da usuária 13/07; era por título. O `listPublishedCourses` e o
  `findAccessibleCoursesBySlugs` usam `asc(created_at)`, então "meus cursos" segue a
  mesma régua; A→Z virou opção do seletor no front) com `hasAccess` (matrícula
  ativa de curso do `x-auth-user-id`), `createdAt` (ISO — alimenta o seletor por data
  do catálogo) e `salesPageUrl` (de `course.metadata.salesPageUrl`,
  string não-vazia; senão `null` → o community cai no fallback `FUNNEL_URL`). Sem
  progresso (catálogo é descoberta/venda). `ListCatalogService` faz 2 queries na vitrine adulta e
  3 na Kids (cursos + matrículas + snapshot único do ledger), sempre sem N+1.
  O `salesPageUrl` é editável pela autoria admin (06/2026): `CourseBody` aceita
  `salesPageUrl` (nullable) → vira a chave `metadata.salesPageUrl` — o service atualiza
  SÓ essa chave preservando as demais do jsonb (`withSalesPageUrl`: vazio remove a
  chave; objeto vazio volta a `null`); `CourseView` da autoria devolve `salesPageUrl`.
- **`GET /members/access?refs=<csv>`** (rota do aluno, JWT + `x-internal-token`): "esta
  CONTA tem acesso a estes produtos?" — gate de produtos que NÃO são curso de trilha
  (ex.: o **Estúdio Completo** vendável da vitrine kids). Resolve pela CONTA
  (`resolveAccountId`), reusa o `AccessCheckService` (mesmo motor do `/internal/access-check`
  S2S do hub) e devolve `{ access: { ref: boolean } }` aplicando a regra POR REF:
  `grants.includes(ref) || communities.includes(ref)`. ⚠️ **A chave-mestra NÃO conta aqui**
  (decisão 06/2026: `all_courses`/`all_kids_courses` cobre SÓ CURSOS): esta rota gateia
  PRODUTOS NÃO-CURSO vendidos à parte (Estúdio, comunidade), que exigem o PRÓPRIO acesso —
  a chave-mestra de cursos não os destrava. (O `?audience` é tolerado mas não muda o veredito;
  o acesso a CURSO honra a chave-mestra, mas pelo caminho do curso — `CheckAccessService` —,
  não por esta rota.) **TODA ref pedida volta no mapa** (06/2026):
  `splitRequestedRefs` mantém as pedidas (trim/não-vazias, teto 50) e as de formato
  inválido recebem `false` EXPLÍCITO (em vez de sumir — chamador não distinguia "negado"
  de "descartado"); só as válidas (`parseAccessRefs`, regex de slug) vão ao motor/DB.
  **Equipe interna = passe livre de PRODUTO** (06/2026): se `isPrivilegedActor(headers)`
  (`superadmin`/`admin`/`staff`), a rota curto-circuita e devolve TODAS as refs pedidas como
  `true` (sem tocar matrícula) — é o que destrava o **Estúdio Completo** (`estudio-completo`)
  p/ a equipe testar o Kids sem comprar, espelhando a chave-mestra virtual dos cursos. Travado
  por `tests/integration/privileged-coins.test.ts`.
- **`GET /members/avatars?ids=<csv>&audience=`** (rota do aluno, JWT + `x-internal-token`;
  **peer-viewable** como o perfil público — só dado de JOGO, NUNCA PII): avatar + nível em
  LOTE por perfil. Devolve `{ avatars: { [profileId]: { photoUrl: string|null, level:
  StudentLevelSlug } } }` (todo id pedido volta no mapa: sem foto → `photoUrl:null`; sem
  marcos → nível `noob`). Serve o BFF do **Clube/Mural kids** para pintar rosto+aura de cada
  autor de tópico/comentário numa ida (sem N+1). `GetAvatarsByProfilesService` (avatar +
  gamification) roda 2 queries em `Promise.all`: `AvatarRepository.listPhotoUrlsByProfileIds
  (profileIds, audience)` + `GamificationRepository.listQualifyingJourneySlotsForProfiles
  (profileIds, audience)` (versão em LOTE do `listQualifyingJourneySlots`, com o mesmo self-join
  de marcos e posições) → `computeStudentLevel` por perfil. DTO `AvatarsBatchQuery`
  (`ids` csv, cap **50** via `parseProfileIds` — uuid validado na borda; `audience` ausente →
  **`kids`**, único consumidor é a vitrine kids). **SEM migração** (`avatar_configs.photo_url`
  já existe, migration `0023`). Gateway: rota `members-avatars-batch`.
- **`PUT /members/courses/:slug/lessons/:lessonId/position`** (aluno): salva a posição
  do vídeo — body `{positionSeconds: int 0..100000}` (TypeBox), valida matrícula + aula
  pertencer ao curso; upsert em `lesson_progress`. Devolve `{lessonId, positionSeconds,
  updatedAt}`. O GET da aula devolve `positionSeconds` e o detalhe/lista devolvem
  `continueLessonId`.
- **`POST /members/lessons/:lessonId/blocks/:blockId/quiz-attempts`** (aluno): corrige
  o quiz no servidor — body `{answers: {questionId: choiceIds[]}}`. Resposta:
  `{score, passed, passingScore, attemptsCount, retryAvailableAt, questions:[{questionId,
  correct, correctChoiceIds, explanation}]}` (gabarito SÓ aqui). 429 `QUIZ_COOLDOWN` no
  retry < 90s após reprovar (`QUIZ_RETRY_COOLDOWN_MS`); 404 `QUIZ_BLOCK_NOT_FOUND` se o bloco não é quiz. O
  `POST /complete` devolve 409 `QUIZ_GATE_NOT_PASSED` se houver quiz com `passingScore`
  sem aprovação.
- **`GET|PUT /members/courses/:slug/rating`** (aluno): classificação do curso estilo Udemy —
  1 linha por (aluno, curso), tabela `course_ratings`. PUT = upsert com **overwrite puro**:
  cada passo do fluxo de modais do community manda o estado ACUMULADO — body
  `{rating: 1..5 passo 0.5 (union de literais TypeBox), comment?: ≤5000|null,
  feedbackAnswers?: {6 chaves fixas: 'yes'|'no'|'unsure'}|null}`. A nota é armazenada como
  `rating_half` = nota×2 (smallint 2..10; conversão SÓ na rota/entrada e no mapper/saída).
  Chave de feedback desconhecida é REMOVIDA pelo `normalize` default do Elysia (exact mirror);
  valor inválido → 400. GET devolve `{rating: CourseRatingView|null}`. Guard: matrícula ativa
  (`requireBySlug` — 403 sem matrícula, 404 draft). O detalhe do curso
  (`GET /members/courses/:slug`) devolve `myRating` (a UI esconde o link "Deixe uma
  classificação" quando não-nulo) e `salesPageUrl` (mesma lógica do catálogo — modal
  Compartilhar). `SaveCourseRatingService`/`GetCourseRatingService` +
  `CourseRatingRepository` (port) + `DrizzleCourseRatingRepository`.
- **`GET /members/courses/:slug/lessons/:lessonId/attachments/:attachmentId/resolve`** (aluno,
  mas consumida SÓ pelo SERVIDOR do community/BFF): devolve a localização REAL do anexo —
  `AttachmentDownloadView {label, fileType, sizeBytes, storageRef}` onde `storageRef` é
  `r2priv:<key>` (bucket R2 privado) ou URL http(s) externa/legada. Mesma régua do GET da aula
  (matrícula ativa + aula publicada + anexo pertencer à aula; `ATTACHMENT_NOT_FOUND`→404).
  **A `LessonAttachmentView` member-facing NÃO traz `url`** — a referência nunca chega ao
  browser; o community baixa do bucket privado e aplica a marca d'água (e-mail do aluno)
  antes de servir. `GetAttachmentDownloadService`.
- **`GET /members/courses/:slug/lessons/:lessonId/blocks/:blockId/ebook/resolve`** (aluno,
  consumida SÓ pelo SERVIDOR do community/BFF): devolve a localização REAL do PDF do bloco
  e-book — `EbookDownloadView {title, storageRef}`. Mesma régua do resolve de anexo
  (matrícula ativa + aula publicada + bloco da aula com `kind:'ebook'`;
  `EBOOK_BLOCK_NOT_FOUND`→404). A view member-facing do bloco `ebook` sai **SEM `url`**
  (só `{kind, title?}`). `GetEbookDownloadService`.
- **Certificado de conclusão** (bloco `kind:'certificate'`; migration `0025`):
  `GET /members/lessons/:lessonId/blocks/:blockId/certificate` → estado `{eligible, issued,
  revoked, serial?, issuedAt?, revokedAt?}` (`GetCertificateService`); `POST` na mesma rota EMITE
  (idempotente por aluno+curso — `IssueCertificateService`): GATE de elegibilidade = **todas as
  aulas publicadas ANTES da aula do certificado** (ordem do curso: módulo.sortOrder → aula.sortOrder)
  concluídas **E ≥1 aula anterior existir** (`eligibleForCertificate` + `precedingPublishedLessonIds`,
  domain; piso de 1 — um certificado na 1ª aula NÃO emite diploma por zero trabalho;
  `CERTIFICATE_NOT_ELIGIBLE`→409; cobre transitivamente quiz/estúdio das aulas anteriores). ⚠️ **O
  certificado NÃO precisa ser a última aula** (decisão da usuária 26/06): pode haver aulas DEPOIS dele
  (não entram no gate); só as ANTERIORES travam. Emitir congela `certificates_issued` (id público +
  `serial` `SZ-<ano>-XXXXXXXX` + snapshot nome/título) e **conclui a aula do certificado** (→ se for a
  última pendente, fecha o curso 100% + badge `course-complete`; com aulas DEPOIS dele o curso segue
  incompleto; award fail-open). **Config de autoria (26/06):** imagem base por
  CURSO (`baseImageUrl`, fundo A4 paisagem) + `introLine` (default "Certificamos que o aluno") +
  `coursePhrase` (frase curta) + `bodyText` (parágrafo) + `signatures[]` (até 2: imagem + nome) +
  `accentColor` (cor do texto). O members só guarda/devolve a config; o BFF desenha por cima da imagem
  base (campos antigos `title`/`logoUrl`/`issuerName`/`signatureImageUrl`/`message` = deprecados,
  tolerados). ⚠️ A aula do certificado aceita **conteúdo livre** (vídeo/texto/imagem de
  encerramento, quiz de FIXAÇÃO) mas **NÃO blocos que TRAVAM a conclusão** — quiz com nota de corte
  ou estúdio (`isCompletionGatingBlock`, domain): a autoria recusa criar/virar um certificado numa
  aula com bloco travante, e recusa adicionar/virar um bloco travante numa aula de certificado
  (`VALIDATION_ERROR`→400). Razão: a emissão conclui a aula DIRETO, sem passar pelos gates de
  `mark-lesson-complete` — um gate ali seria pulado (o aluno emitiria o diploma sem fazer a
  atividade). Antes a aula era EXCLUSIVA (só o bloco); relaxada em 06/2026 p/ o caso "encerramento
  com vídeo + certificado" (repo: `lessonHasGatingBlock`). O **nome** vem dos headers
  CONFIÁVEIS do gateway (`x-auth-profile-name` kids ?? `x-auth-user-name`; URI-decodado — 1º
  consumidor a ler o nome), NUNCA do corpo. `certificates_issued.course_id` é **SNAPSHOT (SEM FK p/
  `courses`)** — o diploma é credencial PERMANENTE (QR público); apagar o curso NÃO o destrói (a
  validação roda só sobre `course_ref`/`course_title`/`student_name`/`serial`). A config do
  bloco (emissor/assinatura/cor/logo) volta na resposta p/ o BFF montar o PDF (o members NÃO gera
  PDF). Validação PÚBLICA: `GET /members/internal/certificates/:id/validate` (rota S2S, exposta
  no gateway como `public` — o BFF da página `/validar/:id` chama; só dados não-sensíveis
  `{valid, studentName, courseTitle, issuedAt, serial}`). Admin: `POST /members/admin/
  certificates/:id/revoke` (→ `valid:false` na validação; revogação é TERMINAL — reemissão devolve
  410 `CERTIFICATE_REVOKED`; a aula/curso PERMANECEM concluídos, revoke só invalida a credencial).
  `ValidateCertificateService`/`RevokeCertificateService`; helpers PUROS `eligibleForCertificate`/
  `generateSerial` (domain).
  ⚠️⚠️ **Sem progresso por seção, o certificado entra pelo ESTADO dele (02/10/2026).** A conta da
  EQUIPE não recebe `sectionProgress` (`get-lesson` com `privileged`) e uma aula de layout antigo
  também não; os requisitos então saem bloco a bloco, e o bloco `certificate` chegava sem
  `certificateState`: o "Concluir aula" ficava apagado para sempre, mesmo com o certificado pego.
  Hoje `SectionProgressionService.certificateIssued(userId, lesson)` (só consulta quando a aula tem
  o bloco) alimenta `certificateState.issued` no `get-lesson` (só sem `sectionProgress`: com ele,
  quem decide é a seção) e no `mark-lesson-complete`. Testes em
  `tests/integration/certificate.test.ts` (equipe e aula legada).
- Cancelar/expirar assinatura é um **UPDATE atômico set-based** por `subscription_id`
  (sem load-mutate-save por linha → sem lost-update sob corrida com renovação).
- **Lembrete de RENOVAÇÃO do anual à vista (07/2026, migration `0042` =
  `renewal_reminders_sent(entitlement_id, expires_on)` PK composto):** job periódico
  (`RENEWAL_REMINDER_INTERVAL_MS`, default 6h, + um ciclo logo após o boot) sob advisory lock
  de SESSÃO PRÓPRIO `30792292938117749` (conexão reservada; o ciclo faz HTTP) — matrícula ATIVA de compra por período (`source_kind='payment'`
  + `expires_at` + `subscription_id IS NULL`; assinatura recorrente fica FORA, a Efí
  renova sozinha) vencendo em ≤ `RENEWAL_REMINDER_DAYS_BEFORE` (7) dias → e-mail
  template `renewal-reminder` (via gateway, consumer HMAC `members` — mesmo
  quarteto de envs do report dos pais + **`FUNNEL_URL`**, base do link
  `/renovar?oferta=<slug do snapshot>`). `SendRenewalRemindersService`
  (`application/renewal-reminder/`) agrupa por (usuário, oferta, vencimento) — 1
  e-mail por COMPRA, não por item de bônus — e marca APÓS enviar (crash-safety; o
  dedupe do messaging por `renewal-reminder:<entitlementId>:<expiresOn>` absorve o
  retry). Keyar na DATA faz um EXTEND admin gerar lembrete novo (desejado). O
  anti-join do "ainda sem lembrete" é no SQL (`DrizzleRenewalReminderRepository`).
- **Ciclo do Desafio de 30 dias (09/2026, migration `0087`):**
  `entitlement_lifecycle_messages_sent(entitlement_id, expires_on, message_kind)` permite avisos
  independentes de 7 dias, 3 dias, expiração, ativação e progresso. `fixed/days` usa templates
  `challenge-*`; `fixed/months` continua no lembrete anual e vitalício é ignorado. Outra matrícula
  específica ou a chave-mestra do público (`all_kids_courses` no Kids, `all_courses` no adulto) que cubra o mesmo curso até pelo menos o fim do Desafio suprime
  os avisos de prazo. O serviço comportamental usa `AccountIdentity.activated` (booleano do Auth) e
  só atribui progresso a perfis ligados à conta por colunas `account_id` do próprio Members; uma
  relação ambígua é descartada. Envia: 24h sem ativar, 48h ativado sem começar, Dia 1 concluído e
  curso concluído. Envio e marcação são mark-after-send; o idempotency key do Messaging absorve o
  crash intermediário. O mesmo timer/advisory lock do lembrete anual executa os dois serviços.
  Quando `FUNNEL_URL` e `FUNNEL_INTERNAL_TOKEN` estão configurados, esses quatro marcos também são
  enviados em lote para `POST /api/internal/challenge-events`; falha de analytics é best-effort e
  nunca bloqueia acesso ou mensagem. O token deve ser o mesmo do Funnel e é opcional apenas quando
  a integração está deliberadamente desligada em desenvolvimento.
  **Kids e adulto (21/10/2026):** `domain/entitlement/challenge-courses.ts` lista os dois cursos
  (`CHALLENGE_COURSES`: `desafio-primeiro-jogo` → `kids`, `desafio-primeiro-jogo-adulto` → `adult`) e a
  chave-mestra de cada público (`all_kids_courses` × `all_courses`); os dois repositórios filtram por
  essa lista e escolhem a chave-mestra por linha com `CHALLENGE_MASTER_KEY_FOR_ROW`
  (`drizzle/challenge-master-key.ts`), então `all_kids_courses` não encobre o curso adulto. O candidato
  traz `audience`. No adulto, a chave é a mesma com o sufixo `-adult` (mesmas variáveis), o nome
  reserva é `Aluno(a)` e os links são do app adulto (env opcional **`COMMUNITY_URL`**): não ativou →
  `/login` (no Kids, `/login/responsavel`, que abre no código; a senha é opcional desde 15/11/2026 e
  "ativou" = criou senha OU já entrou); não começou, Dia 1 e 3 dias → `/cursos/desafio-primeiro-jogo-adulto`; 7 dias →
  `/progresso`; concluiu e expirou → `accessEndedLink(funnelUrl, 'adult', 'desafio-concluido' |
  'desafio-encerrado')` (continuidade adulta do funil, com UTM). Sem `COMMUNITY_URL`, os avisos que levam
  ao app não saem nem são marcados (log `challenge_lifecycle.adult_url_missing` /
  `renewal_reminder.adult_url_missing`, nova tentativa no ciclo seguinte; o de 7 dias se perde quando a
  matrícula passa para a faixa dos 3 dias); os que levam ao funil saem. O lote do ciclo comportamental
  não inclui quem já recebeu o aviso de conclusão, e um Desafio sem o curso importado no ambiente gera
  `challenge_lifecycle.course_missing`.
- **Retenção de `processed_webhooks` roda SOZINHA** (06/2026): `setInterval` no
  composition-root (`RETENTION_CLEANUP_INTERVAL_MS`, default 6h, + um ciclo ~15 s após o boot,
  antes dos avisos de fim do acesso) chama
  `pruneProcessedBefore(now - PROCESSED_WEBHOOKS_RETENTION_DAYS)` gateado por
  **advisory xact-lock** (chave `30792292938117747` = 'members' ASCII int8 — o espaço
  é GLOBAL ao banco compartilhado, não colida com a do payments) → só 1 réplica
  limpa por ciclo. Fora do hot path.
- ⭐ **A varredura de matrículas VENCIDAS pega carona nesse MESMO ciclo** (08/2026):
  `EntitlementRepository.expireLapsed(now, EXPIRE_LAPSED_BATCH_SIZE)` marca `expired`
  onde `status='active'` e `expires_at <= now`. Escolhi a carona porque este é o único
  ciclo periódico do serviço que só faz trabalho de BANCO — o advisory lock (que morre
  com a transação) serve sem risco de `idle in transaction`, e não nasce timer nem chave
  de lock nova.
  ⚠️⚠️ **Por que precisava existir:** o acesso é `status='active' E (vitalícia OU dentro
  da validade)`, mas NADA marcava vencida por TEMPO — só o webhook de assinatura (por
  `subscriptionId`) e a ação manual do admin. Então compra por período e validade manual
  ficavam `'active'` para sempre, e o painel dizia **"Ativo"** ao lado de uma data
  vencida. Foi o que escondeu o incidente de 17/08/2026 (assinante pagou, a notificação
  se perdeu, o acesso caiu e a ficha seguia verde).
  ⭐ Seguro por desenho: `extendTo` **REATIVA** uma `expired` quando a renovação chega
  (`entitlement.aggregate.ts`) — marcar não fecha porta. Nunca toca em `revoked`
  (cancelamento é mais forte que fim de prazo). O UPDATE é no-op na 2ª volta, então não
  bumpa `version` à toa. ⚠️ A régua `status='active' AND expires_at <= now` é repetida
  no UPDATE EXTERNO, não só na subquery do lote: no READ COMMITTED o Postgres a reavalia
  depois de esperar o lock e, se a renovação já gravou validade futura, o sweep vira
  no-op em vez de sobrescrevê-la como `expired`.
  Provado contra Postgres real em `tests/db/expire-lapsed.test.ts`.
  ⚠️ **Sem índice em `(status, expires_at)`, por medição e não por esquecimento**: em
  produção (08/2026) a tabela tem 37 linhas e o `EXPLAIN ANALYZE` do predicado dá **seq
  scan em 0,037 ms**. Como a varredura roda DENTRO da janela do lock de retenção, se a
  tabela crescer para a casa dos milhares vale um índice parcial
  (`where status='active' and expires_at is not null`) — re-medir antes.
  ⚠️⚠️ **Gotcha do teste**: o banco de `tests/db` é COMPARTILHADO entre os arquivos e esta
  varredura é GLOBAL. O teste ancora o cenário em **1999/2000** de propósito: com um relógio
  em 2029, as matrículas de 2027 de OUTRO fixture também estavam vencidas e entravam na
  conta (o CI reprovou com "esperado 1, recebido 5" enquanto local passava, porque eu havia
  rodado só o arquivo). Rode `bun test tests/db` INTEIRO, não o arquivo.
- **`AdminEntitlementView.activeNow`** (08/2026): a projeção admin passou a mandar o
  resultado de `isActiveAt` junto do `status` cru. A regra sai de QUEM É O DONO dela em
  vez de ser recalculada na UI (o painel usa isso para mostrar "Vencida"). ⚠️ Campo NOVO
  e o `status` continua sendo a coluna — o teste-contrato do detalhe segue valendo.
  ⚠️ `toAdminEntitlementView` ganhou 2º parâmetro (`now`), então **não passe a função
  direto para `.map()`**: o `map` manda o ÍNDICE como 2º argumento (foi erro de
  typecheck, não bug silencioso, mas custa um minuto).
- **Liveness/readiness**: `/health` (estático) + **`/readyz`** (probe `select 1` no
  banco; 503 sem ele) — aponte o healthcheck do Railway para `/readyz`. Bind
  **dual-stack `::`** (env `HOST`) — obrigatório p/ `members.railway.internal`
  (private networking é IPv6). Espelha o payments.
- **Cooldown do quiz é atômico** (06/2026): além da pré-checagem (429 com
  `retryAvailableAt`), o `save` da tentativa re-checa o cooldown DENTRO de uma
  transação serializada por (aluno, bloco) via `pg_advisory_xact_lock(hashtextextended)`
  — dois submits simultâneos não furam a janela (o perdedor leva 429 sem gravar).

## Gamificação (kids — fatia 06/2026, vitrine v1 = community-kids)

> 📖 **Fonte DETALHADA (valores exatos de cada subsistema, regras e gotchas):**
> [`docs/gamificacao.md`](../../docs/gamificacao.md). Esta seção é o resumo operacional;
> mudou regra de XP/moeda/missão/streak/loja? Atualize o manual também.
>
> A expansão 06/2026 (6 fases) somou ao núcleo XP/streak/badges os subsistemas:
> **Zappy Coins** (moeda, migration `0018`), **avatar** 3D (`0019`+`0023`), **quarto**
> virtual (`0020`), **missões** diárias/semanais + **streak-freeze/férias** (`0021`) e
> **ligas semanais** (`0022`), além de **badges de maestria do Estúdio** + **perfil
> público com `getRanking`**.

**TUDO é SEGREGADO POR VITRINE** (decisão do usuário 12/06: XP/streak/badges/ranking kids
e adult NÃO se misturam; a audiência vem do CURSO no momento do award — migration `0012`).
Estado em `gamification_profiles` (1/aluno **POR AUDIÊNCIA** — UNIQUE user+audience: xp,
streak, `last_activity_date` = **data civil de São Paulo** `YYYY-MM-DD`, + carteira Zappy
`coin_balance`/`coins_earned_today`/`coins_earned_date`/`lifetime_coins_earned` e
freeze/férias `streak_freezes`/`freeze_granted_month`/`vacation_from`/`vacation_to`), `xp_events`
(ledger **idempotente por UNIQUE (user_id, source_type, source_id)** — re-complete/replay
NUNCA duplica XP; source_id é snapshot SEM FK; coluna `audience` segmenta as CONTAGENS —
um source pertence a um curso, logo a uma audiência) e `user_badges` (UNIQUE
user+audience+slug — a "1ª aula" do kids é independente da do adult). Domain puro em
`domain/gamification/` (XP_VALUES, `quizPassedXp`, `localDateSaoPaulo`/`advanceStreak`/
`effectiveStreak` — timezone FIXA America/Sao_Paulo, cálculo SEMPRE no backend; o "dia"
vira às 03:00Z). Decisões travadas com o usuário (06/2026): **SEM corações/vidas**;
XP = aula 10 · quiz aprovado 20 + bônus `round(score/10)` cap +10 · baú de unidade 25
(⚠️ esses números aparecem na página do Ranking kids, `community-kids/src/lib/xp-sources.ts`,
junto com o `STUDIO_PUBLISH_DAY`; o `community-kids/tests/xp-conformance.test.ts` lê o
`gamification.ts` PELO CAMINHO — mudou um valor, mude lá; moveu o arquivo, o teste quebra);
**catálogo de badges EM CÓDIGO** (`BADGE_SLUGS`, **30** com as expansões: first-lesson,
**first-showcase** (1º jogo publicado no Mural — universal, ledger `course_showcased`, Fase 5),
**plays-10/plays-100** (jogadas recebidas, ledgers `play_milestone_*`),
streak-7/30/60/180/365, course-complete/-2/-3, quiz-perfect/-10/-30, **studio-first/
studio-master-3/studio-master-10** (maestria do Estúdio, ledger `studio_passed`),
**pensa-first-idea/pensa-first-launch/pensa-creator-3** (Pensa 07/2026, ledgers
`pensa_stage_complete`/`pensa_cycle_complete` — ver §Pensa), **challenge-first/challenge-3**
(1ª/3ª participações no Desafio do mês, ledger `challenge_entry`), **clube-primeiro-post**
(1ª conversa APROVADA no Clube, ledger `clube_thread` — full review 07/2026; SÓ thread
destrava, comentário não), **coins-saver-300/coins-saver-1000** (poupador, por
`lifetime_coins_earned`) e as do **full review 24/07**: **remix-first** (`studio_remix`),
**room-decorator-5** (`room_item_buy` ≥5), **avatar-style-5** (`avatar_part_buy` ≥5),
**mural-commenter-10** (`mural_comment` ≥10) — sem
tabela/seed: preDeploy de prod roda só `db:migrate` e o catálogo muda junto com o código que
o detecta). **Marcos são contados pelo LEDGER** (migrations `0010`/`0011`):
curso 100% gera `course_complete` (sourceId = courseId) e quiz com nota 100 gera
`quiz_perfect` (sourceId = blockId) — eventos-marco de **amount 0**, dedupe por source;
o repo deriva as badges do count (1/2/3 cursos; 1/10/30 notas mil). ⚠️ **Marco NÃO move
streak**: o avanço de streak/lastActivityDate é gateado em evento novo de `amount > 0`
(regra "só atividade que rende XP conta" — um re-pass com nota 100 destrava a badge sem
estender o streak). Atividade ANTERIOR às migrations não tem marco retroativo
(regra geral de não-backfill).

- **Award DENTRO das ações existentes**, devolvendo o delta NA RESPOSTA (a UI celebra sem
  round-trip): o complete devolve `LessonCompleteView` = progresso + `gamification:
  {xpAwarded, totalXp, streak:{current,best,extended}, badgesUnlocked[], unitCompleted}`
  (ADITIVO — o community adulto ignora); o quiz devolve o mesmo campo SÓ quando aprovado.
  Streak conta qualquer atividade que rende XP; sem evento novo no ledger, streak/
  lastActivityDate ficam INTOCADOS (mas badge candidata do caller ainda concede — ex.:
  `quiz-perfect` num re-pass com nota 100).
- **`AwardGamificationService` é FAIL-OPEN por design**: erro → log
  `gamification.award_failed` (Sentry via espelho) + `gamification: null` — a gamificação
  NUNCA derruba complete/quiz (rotas usadas também pelo adulto); o ledger idempotente se
  auto-cura na próxima chamada do mesmo source. NÃO remover o try/catch.
- **Baú de fim de unidade**: o complete detecta módulo 100% via
  `listPublishedLessonIds(moduleId)` (só PUBLICADAS, consistente com o progresso) →
  evento `unit_complete` (sourceId = moduleId, dedupado). `markComplete` do progresso
  agora devolve `boolean` (conclusão nova?).
- **`DrizzleGamificationRepository.award`** roda numa transação serializada POR ALUNO via
  `pg_advisory_xact_lock(hashtextextended('gamification:'+userId, 0))` (namespace distinto
  do lock de quiz); o RETURNING do `onConflictDoNothing` separa eventos novos de replays.
  `last_activity_date` é `date` com **`mode: 'string'`** — `mode: 'date'` deslocaria o dia
  via round-trip `Date` UTC.
- **`GET /members/gamification/me?audience=adult|kids`** (rota do aluno, JWT +
  `x-internal-token`; sem CheckAccess — recurso do próprio usuário; `audience` ausente →
  `adult`, como nas listagens — o shell SEMPRE manda a do app): perfil DA VITRINE —
  `{xp, streak:{current,best,activeToday}, badges:[{slug, unlockedAt|null}]}` — catálogo
  COMPLETO na ordem do domain (bloqueada = null); `current` é o streak de EXIBIÇÃO (0
  quando a última atividade foi antes de ontem). **`?ranking=true`** inclui
  `ranking: {position, totalStudents}` da MESMA vitrine: coorte = usuários com ≥1
  matrícula (QUALQUER status — histórico é permanente, como o XP) em curso daquela
  audiência; posição = competition ranking ("1224") por `profiles.xp` da audiência — XP
  estritamente maior fica à frente, empate divide, aluno sem perfil conta com XP 0.
  **SÓ CLIENTE ranqueia** (decisão do usuário): equipe (superadmin/admin/staff) fica fora —
  o members não conhece roles (vivem no auth), então o award grava o snapshot
  `gamification_profiles.privileged` (do `isPrivilegedActor` da rota, migration `0011`) e o
  ranking filtra `privileged = false`; equipe sem perfil (nunca pontuou) ainda conta na
  coorte por presunção — irrelevante na prática (0 XP, não fica à frente de ninguém).
  Cálculo do ranking só quando o param vem (a página de perfil pede; widgets não); as 3
  leituras (membro/total/à-frente) rodam numa transação (snapshot consistente sob award
  concorrente). **Requester FORA da coorte** (sem matrícula na audiência pedida, ou equipe)
  → `getRanking` devolve `null` e o service **OMITE** o `ranking` (06/2026): sem isto vinha
  "1º de 0" ou ranqueava o aluno entre pares dos quais não faz parte — e o front kids
  renderiza `ranking.position` direto (só checa o objeto inteiro nulo, não o campo).
- **Impersonação/equipe**: XP credita no aluno do `x-auth-user-id` — consistente com as
  completions (que já são gravadas); suporte "fazendo aula" pelo aluno gera XP real
  (trade-off aceito, igual ao rating de equipe).
- **Zappy Coins** (moeda, migration `0018`): enum `coin_source_type` + ledger `coin_events`
  (UNIQUE user+audience+source) + carteira em `gamification_profiles` (`coin_balance`,
  `coins_earned_today`/`coins_earned_date`, `lifetime_coins_earned`). Faucets ganham moeda
  junto com o XP (aula/quiz/studio) **com TETO DIÁRIO**, menos o baú do curso e o da trilha, que
  entram inteiros e não gastam o teto (`contaNoTeto`, 25/12/2026) (`DAILY_COIN_CAP` = 100, dia civil
  SP; `applyDailyCap` em `domain/gamification/coins.ts`); **marcos de streak** dão bônus
  one-time EXEMPTO do teto (7→20, 30→50, 60→80, 180→150, 365→300, `sourceId streak:<dias>`).
  Gastos via `spendCoins` (`spend_cosmetic`/`spend_room`/`spend_streak_freeze`) com
  `idempotencyKey` — saldo insuficiente → `InsufficientCoinsError` (402). A verdade do saldo é
  `gamification_profiles.coin_balance` (`coin_events.balanceAfter` é auditoria).
  **Equipe interna = moedas VIRTUAIS ilimitadas** (06/2026): `isPrivilegedActor` propagado como
  `privileged` às lojinhas (`Buy{AvatarPart,RoomItem,StreakFreeze}Service`) → `amount/price: 0`
  no `spendCoins`/`buyStreakFreeze` (concede o item SEM debitar; saldo real fica 0, nada no
  ranking) e as leituras (`get-avatar`/`get-room`/`get-gamification`) marcam `balanceUnlimited`/
  `coins.unlimited` → a UI kids mostra ∞. Espelho da chave-mestra virtual; ver `docs/gamificacao.md`
  §4 e `tests/integration/privileged-coins.test.ts`.
- **Streak-freeze + férias** (migration `0021`, colunas `streak_freezes`/
  `freeze_granted_month`/`vacation_from`/`vacation_to` em `gamification_profiles`): a sequência
  só QUEBRA quando NEM férias NEM protetores cobrem o gap. Janela de férias é INCLUSIVA
  `[from, to]` (`setVacation` — valida DIA DE CALENDÁRIO real, não só o formato `\d{4}-\d{2}-\d{2}`:
  full review 06/2026, `2026-02-30`/`2026-13-45` faziam `inclusiveDaysBetween` virar `NaN` →
  `NaN > 30` falso → o teto de 30 dias era bypassado e a janela bizarra persistia como "férias
  quase eternas"); **+1 freeze GRÁTIS por mês civil** (lazy/idempotente na 1ª
  atividade do mês via `freeze_granted_month`) — concedido **só quando há espaço no teto**
  e o mês **só é marcado quando o grátis ENTRA** (06/2026): aluno no teto (5) na 1ª
  atividade não tem o mês queimado — o grátis continua disponível numa atividade futura em
  que haja espaço (antes o marcador avançava com o +1 descartado pelo teto, perdendo o
  benefício do mês). A compra de freeze com moedas SAIU em 28/11/2026 (410, ver o topo); o teto
  `MAX_STREAK_FREEZES` = 5 segue valendo para o grátis do mês. `advanceStreak`/`effectiveStreak`/
  `freezesNeeded`/`inVacation` no domain puro consomem/projetam os protetores; `effectiveStreak`
  é o streak de EXIBIÇÃO (projeta 0 quando a cobertura acabou, sem zerar o persistido) — usado
  no `GET /gamification/me` E na área dos pais (`GetChildrenStatsService`, full review 06/2026:
  antes mostrava o `streakCurrent` CRU, exibindo ao pai um streak "vivo" que já quebrou).
  `freezesNeeded` conta os dias-perdidos não-cobertos APÓS o filtro de férias (gap > cap de
  varredura = quebra), sem deixar uma janela de férias enorme "engolir" o cap.
- **Avatar 3D** (migrations `0019` `avatar_configs`/`avatar_inventory` + `0023`
  `avatar_configs.photo_url`): personagem por CATEGORIAS (`domain/avatar/avatar3d-catalog.ts`:
  **14 categorias** — head/hair/eyes/eyebrows/nose/**faceDecor**/facialHair/glasses/hat/top/bottom/
  **outfit**/shoes/accessory —, **~96 peças (89 com GLB + 7 "nenhum")**, paletas de COR por categoria,
  defaults grátis, oclusão `hat→hair` + **`outfit→[top,bottom]`** (vestido/roupa única cobre as duas).
  A categoria **`outfit` (Vestido)** veio da mineração do pack (mesma arte Quaternius CC0): vestido grátis
  tintável (`outfit-01`) + 4 looks pagos, + cabelos longos `hair-08..11` — opções unissex/de menina (22/06).
  **Aproveitamento TOTAL do pack (22/06):** auditoria por md5 achou que `eyes-09..12`/`eyebrow-07..10`/
  `hair-09` eram BYTE-IDÊNTICOS a peças já existentes (re-apontados p/ a arte distinta Eyes/EyeBrow.001-004
  + Hair.004); + peças novas (`head-04`, `beard-06/07`, `hat-07`, `shoes-03`, `acc-07/08`) e a categoria
  nova **`faceDecor` (Pintura de Rosto)** — removível, SEM paleta (cor embutida, igual a hat/accessory):
  `face-none`/`face-01..07` (pintura) + `face-08` (máscara). Só ficou de fora o sazonal PumpkinHead + o
  corpo-base nu. `canonicalize`/`assert` são genéricos (iteram `AVATAR_CATEGORIES`) → categoria nova sem
  código novo.
  `AvatarConfig` v2 (`{version:2, style, slots: cat→{asset,color?}}` em `equipped` jsonb):
  `canonicalize` TOLERANTE (config DiceBear legada/null → default 3D, sem migração) +
  `assertEquippableConfig` ESTRITO (peça existe/categoria certa/grátis OU possuída + cor ∈
  paleta). Cor é GRÁTIS (possuir a peça libera a paleta); compra de peça charge-first
  idempotente (`BuyAvatarPartService`, `reason:'spend_cosmetic'`) — **ATÔMICA** (full review
  06/2026): a posse é gravada na MESMA transação do débito via `spendCoins({grantInventory})`,
  nunca cobra sem entregar; o grant roda também no caminho `ALREADY_SPENT` (recupera retry).
  Idem o quarto (`BuyRoomItemService`). A FOTO (snapshot do canvas
  3D) é a imagem do avatar em todo o app: o BFF sobe o PNG p/ o R2 e grava a URL via
  **`PUT /members/avatar/photo`** (`SetAvatarPhotoService`, valida http(s)); `AvatarStateView`
  traz `equipped`/`parts`/`palettes`/`hideGroups`/`removable`/`photoUrl`/`balance` e
  `PublicProfileView` traz `avatarPhotoUrl` **+ `games` (07/2026: jogos publicados no Mural — o
  `GetPublicProfileService` chama `hub.listShowcaseByAuthor(profileId, 24)` best-effort no
  `Promise.all`; `null`/hub fora → `games: []`; cada item `{title, playId, coverUrl, publishedAt}`
  → cards "Jogos publicados" no perfil público kids, link `/jogar/<playId>`)**. Members é a fonte da verdade de existência/preço/
  posse/paleta; a APRESENTAÇÃO (rótulo PT) vive no community-kids (`lib/avatar3d-catalog.ts`),
  travada por `tests/unit/catalog-conformance.test.ts`. Cosmético puro; kids-only (v1). O
  render 3D (GLB real — Quaternius CC0 via pack do WawaSensei — R3F) vive no community-kids; os
  ids casam 1:1 com `public/avatar3d/parts/<id>.glb` — aqui é só o portão.
  **26/10/2026:** categoria nova `hairAccessory` (Enfeite: removível, paleta das roupas, o chapéu
  esconde), paleta também no `accessory` (default `#e74c3c`; config antiga sem cor ganha a padrão na
  leitura) e 32 peças próprias (lista em `docs/gamificacao.md` §6). Rosto delicado e `hair-12` grátis.
- **Quarto virtual** (migration `0020`, `room_state` jsonb last-write-wins + `room_inventory`):
  grade 12×8, tema + móveis/decoração/plantas/luzes posicionáveis + 1 pet. **Visual 3D no kids
  (06/2026)** — o members ganhou catálogos À PARTE `ROOM_FLOORS` (pisos) e `ROOM_LIGHTINGS`
  (iluminação/clima) + paleta `ROOM_WALL_PALETTE` (pintar paredes, grátis), e o estado JSONB ganhou
  campos OPCIONAIS `placedItems[].rot` (0–3), `wallColors`, `floor`, `lighting` (SEM migração).
  Sink cosmético de moedas. `canonicalizeRoomState` (domain) é o ÚNICO portão — leitura
  (`GetRoomService`, que projeta `items/themes/floors/lightings`) E escrita (`SaveRoomService`):
  descarta não-possuído/fora-da-grade (footprint GIRADO), `rot`→0..3, cor fora da paleta e piso/luz
  não-possuído omitidos. Compra via `BuyRoomItemService` (`roomThing` resolve item/tema/piso/luz;
  charge-first idempotente, `reason:'spend_room'`). DTO `RoomStateBody` + rota alargados p/ os campos
  novos. Endpoints BFF kids: `GET|PUT /api/members/room` + `POST /api/members/room/items/:id/buy`.
  **Superfícies (24/07):** `RoomItemDef.surface` (nichos: mesa 2/mesa-estudo 1/estante 3/
  `estante-trofeus` 6) + `stackable` (troféus de CHÃO + ursinho/globo/bola/vela);
  `PlacedItem.on` (itemId do pai posicionado) + `slot` — filho valida numa 2ª PASSADA do
  canonicalize (stackable+posse, pai no chão com surface, slot < nichos, 1 filho/nicho, NÃO
  ocupa célula; pai inválido → colocação cai, posse fica; `on` ambíguo → 1ª instância). O item
  `estante-trofeus` (furniture 3×2, tier trophy SEM badge) é concedido pelo award junto com o
  1º troféu (`TROPHY_SHELF_ITEM_ID`, mesma tx, `onConflictDoNothing`). Offsets 3D dos nichos =
  `SURFACE_SLOTS` no kids (conformância trava nº de slots).
- **Missões diárias/semanais/mensais** (migration `0021`, `mission_claims`): estilo Duolingo,
  content-driven — catálogo EM CÓDIGO (`DAILY_MISSIONS`/`WEEKLY_MISSIONS`/`MONTHLY_MISSIONS` em
  `domain/gamification/missions.ts`; sem seed, igual badges). Atribuição DETERMINÍSTICA por
  (userId, período) via FNV-1a → embaralho parcial de **Fisher–Yates semeado** (`pick`,
  06/2026: alcança QUALQUER subconjunto; `DAILY_SET_SIZE` 3, `WEEKLY_SET_SIZE` 3, `MONTHLY_SET_SIZE` 2;
  semana começa na SEGUNDA). Progresso é DERIVADO na leitura contando eventos do ledger `xp_events`
  (`countEventsInPeriod`, SEM hook no award); o prêmio (XP + moedas) é resgatado por
  `claimMission` IDEMPOTENTE (UNIQUE user+audience+slug+período) que **REVALIDA a conclusão no
  servidor** (`count >= target`), credita XP direto no perfil + moedas COM o teto diário, reavalia
  badges de **poupador** se `lifetime_coins_earned` cruzar 300/1000, e **NÃO move o streak**.
  `GET /members/gamification/missions/me` (devolve `{daily, weekly, monthly}`) + `POST …/missions/:slug/claim`.
  ⚠️ **O claim EXIGE que a missão esteja ATRIBUÍDA ao perfil no período** (`assignDaily/Weekly/MonthlyMissions`):
  o catálogo tem muitas missões mas o aluno só recebe 3+3+2 (podadas por posse), e várias compartilham
  `goalType` com alvos diferentes — sem o guard, a não-oferecida cujo alvo o aluno batesse era resgatável
  por POST direto (farm de XP) → `MISSION_NOT_FOUND`.
  - **Reforma 07/2026 (cadências coerentes + mensal + novas fontes + gating do Clube):** as cadências
    foram recalibradas pela premissa **~1 aula/dia** — eventos frequentes/repetíveis (aula/quiz/enviar-ao-
    professor/comentar) são DIÁRIOS; fechar módulo/projeto/publicar/decorar são SEMANAIS; metas grandes
    (20 aulas/3 projetos/classificar curso) são MENSAIS. Antes "abra um baú"/"crie um projeto" eram
    DIÁRIAS e ficavam travadas em 0 (eventos one-shot fora da janela do dia). A cadência **mensal**
    (`m:YYYY-MM`, mês civil SP — reusa a régua do Desafio do mês) NÃO exigiu migração (`mission_claims.
    period_key` é text). `periodBoundsFor`/`periodKeyFor` ganharam o braço `monthly`
    (`monthlyPeriodKey`/`monthBoundsUtc`).
  - **Novos goalTypes = MARCOS (amount 0, migration `0037`):** `studio_submitted` (enviar ao professor —
    gravado no `SubmitStudioProjectService`, idempotente por bloco; distinto do `studio_passed`, sem XP
    dobrado), `course_rated` (classificar curso — no `SaveCourseRatingService`, idempotente por curso),
    `room_item_buy`/`avatar_part_buy` (comprar cosmético — no `Buy{Room,Avatar}…Service`; sourceId = uuid
    DETERMINÍSTICO do slug via `domain/gamification/source-id.ts`, pois o ledger é uuid; a missão dá SÓ XP
    p/ não fazer loop de moeda) e `mural_comment` (comentar no Mural — webhook `/members/webhooks/mural-comment`,
    ver §Clube). `course_showcased` (publicar jogo) reusa o marco já existente. Todos amount 0 → só CONTAM
    p/ a missão; o prêmio vem do claim (não movem XP/streak, não refarmam).
  - **Gating de produto (`MissionDef.requiresAccess`):** as missões de Clube (`clube_thread`) só entram
    no pool de quem tem `clube-dos-criadores`, e as do Estúdio (`studio_published`/`studio_remix`, ver
    abaixo) de quem tem `estudio-completo` — `GetMissionsService`/`ClaimMissionService`
    resolvem a posse pela CONTA via `AccessCheckService` (as DUAS refs numa ida) e passam um predicado
    aos `assign*` (equipe/privileged libera tudo). Antes apareciam travadas em 0 p/ quem não tinha o
    produto. `requiresAccess` ausente = universal. **Default seguro** dos `assign*` é `() => false`
    (sem posse informada, missão gated NÃO entra — não vaza produto).
  - **Retenção pós-cursos (07/2026, migration `0038` — quem terminou os cursos volta pelo ESTÚDIO):**
    fontes novas do fluxo standalone — `studio_published` (marco por playId, webhook do hub
    `/webhooks/showcase-standalone`) + **`studio_publish_day` (XP REAL 25 + 15 moedas, 1×/dia pelo
    sourceId determinístico do dia SP `studioPublishDaySourceId` — a âncora de streak/liga de quem só
    cria; spam de republicação não infla)**; `studio_remix` (marco por playId do ORIGINAL — rota de
    aluno `POST /members/gamification/remix`, `RecordStudioRemixService`: posse + **play-check S2S no
    hub** `POST /hub/internal/play-check` + recusa self-remix — anti-farm de POST direto);
    `play_milestone_10/100` (marcos por playId, webhook `/webhooks/plays-milestone` no crossing exato
    do plays_count) → badges `plays-10`/`plays-100` (universais; a de 100 dá o troféu
    `trofeu-estrela-do-mural`). Missões novas gated: `weekly-lancar-jogo`/`weekly-remix`/
    `monthly-lancar-2`/`monthly-remix-3`. **Sorteio 2 fases** (`pickWithGuaranteedStudio`): quem tem o
    Estúdio SEMPRE recebe ≥1 missão do estúdio no set semanal e no mensal (semente derivada
    `:studio`) — sem isso o sorteio uniforme dava semana só de missão de aula, travada p/ quem já
    terminou tudo. Detalhes/tabelas: `docs/gamificacao.md` §8 "Retenção pós-cursos".
  - **CRIAR no Estúdio segura o foguinho (07/2026, migration `0045`):** `studio_activity_day` (XP REAL
    **10**, SEM moeda) — a criança que terminou os cursos e fica CRIANDO no Estúdio Completo (sem publicar)
    também mantém a sequência. 1×/dia pelo `studioActivityDaySourceId(dayKey civil SP)` (mexer/salvar de
    novo no dia = inerte); `amount > 0` → move o streak. Rota de ALUNO `POST /members/gamification/activity`
    (sem corpo — só "criou hoje"), `RecordStudioActivityDayService` = portão anti-farm (exige posse do
    Estúdio pela CONTA via `AccessCheckService`; equipe/privileged libera), espelha o
    `RecordStudioRemixService` SEM o playId/hub. O beacon vem do AUTOSAVE do editor (member-shell/kids,
    best-effort, 1×/sessão) — o dedupe do dia cuida do resto.
- **Ligas semanais** (migration `0022`, `league_membership`): coorte competitiva semanal por
  audiência. O XP efetivamente ganho ao resgatar missão (`mission_reward`) conta na liga e no
  relatório semanal, mas não move streak. (Detalhes de tiers/promoção/rebaixamento em
  `docs/gamificacao.md`.) **Board ENRIQUECIDO
  na vitrine kids (07/2026):** o `GetLeagueService` recebe o `GetAvatarsByProfilesService` + um
  `AuthGateway | null` e, best-effort, hidrata cada `LeagueEntryView` com `photoUrl`/`levelSlug`
  (avatar 3D + rank, dos repos LOCAIS) + `firstName` (auth S2S) + `profileId` — este SÓ p/ perfil
  PÚBLICO (opt-in dos pais) → habilita o link p/ `/crianca/[id]` (mesma decisão do Clube/Mural:
  rosto+1º nome de TODOS, link só p/ público). Falha do avatar/auth degrada p/ a linha base
  (`position`/`weeklyXp`/`isMe` — front cai em "Colega"/boneco padrão); sem `AUTH_BASE_URL` (dev)
  não há nome/link, mas avatar+aura seguem. O `AuthGateway` ganhou **`getProfileIdentities(ids)`**
  (`Map<id, {firstName, public}>`, superset do `getProfileNames`) sobre o MESMO
  `POST /auth/internal/profiles/batch` — que agora devolve `publicProfileEnabled` por perfil.
- Sem backfill: histórico anterior ao deploy não gera XP retroativo (script manual se um
  dia for pedido). Aluno com tudo 100% não tem fonte de XP p/ estender streak ("revisão
  conta?" = decisão futura, fora da v1).

### Fase 5 (07/2026): troféus no quarto + Desafio do mês

- **Troféus no quarto (Lote A):** `room-catalog.ts` ganhou o tier **`'trophy'`** (helper
  `trophy()` — categoria decor, preço 0, NÃO comprável: `BuyRoomItemService` recusa com
  `ROOM_ITEM_NOT_PURCHASABLE`→400) e 6 itens (`trofeu-primeiro-jogo`/`-diploma`/`-chama`/
  `-medalha-mil`/`-foguete`/`-console`). **`TROPHY_FOR_BADGE`** (no room-catalog) mapeia
  badge → troféu; o `award` do repo, ao conceder uma badge NOVA mapeada, insere o item em
  `room_inventory` NA MESMA transação (`onConflictDoNothing`). `GetRoomService` marca
  `locked` p/ tier ≠ free não possuído; a apresentação kids trava por conformance test.
- **Badge `first-showcase`** ("1º jogo publicado", universal): detecção no award quando o
  1º `course_showcased` entra (mesmo padrão dos demais marcos); concede o troféu dourado.
- **Desafio do MÊS (game jam, Lote D):** catálogo de temas EM CÓDIGO em
  `domain/gamification/challenges.ts` — tema DETERMINÍSTICO e GLOBAL por `monthKey`
  `m:YYYY-MM` (mês civil SP, `currentChallengeKey`; FNV-1a → índice no pool). Decisão da
  usuária: MENSAL (1 semana é pouco p/ criança criar um jogo) e SÓ p/ quem tem
  `clube-dos-criadores` + `estudio-completo` (posse validada NO HUB no publish; o kids só
  gateia a UI). Rota do aluno **`GET /members/gamification/challenge?audience=`** →
  `{challenge: {key, slug, emoji, title, description}, entered}` (`entered`
  via `hasXpEvent` com o sourceId determinístico). **Webhook
  `POST /members/webhooks/challenge`** (HMAC + dedupe `x-delivery-id`, padrão do
  `/showcase`): o hub avisa `{userId, accountId, audience, challengeKey}` → REVALIDA o mês
  (mismatch → **200 `ignored`**, nunca 5xx — retry martelaria) → `awardChallengeEntry` =
  **XP 50** (`challenge_entry`, sourceId = **uuid determinístico do monthKey**
  `challengeSourceId`, namespace fixo — o UNIQUE do ledger deduplica 1 marco/mês mesmo com
  2 jogos publicados; XP real → move streak) + badge `challenge-first`. ⚠️ Risco aceito
  v1: o webhook não carrega role → `privileged:false` (equipe testando entra no ranking).
- **`GamificationRepository.hasXpEvent(userId, audience, sourceType, sourceId)`** —
  leitura pontual do ledger (novo, alimenta o `entered`).

### Desafio do mês GERENCIÁVEL pelo admin (07/2026) — sorteio vira fallback

- **Resolução do tema** (`resolveChallengeTheme` em `challenges.ts`): override do mês no
  banco → tema DEFINIDO (builtin por slug OU custom por FK); sem override → `challengeForMonth`
  intocado (fallback: todo mês sempre tem tema). `builtinSlug` que sumiu do catálogo em código
  cai DEFENSIVAMENTE no sorteio (o caminho do aluno nunca 500a por dado velho). Decisão da
  usuária: temas custom NUNCA entram no pool do sorteio (módulo % 12 estável).
- **Tabelas (migração `0043_bouncy_the_renegades`)**: `challenge_custom_themes` (biblioteca
  do professor; emoji/título/descrição — a coluna `suggested_kit` foi REMOVIDA na `0046`, ver
  abaixo; `archived` esconde da ESCOLHA mas segue valendo em mês que o referencia) e
  `challenge_month_overrides`
  (pk `month_key`, XOR `builtin_slug`/`custom_theme_id` via CHECK, FK RESTRICT → custom não é
  deletável, só arquivável; `updated_by_user_id` = auditoria leve via `resolveOptionalUserId`,
  a trilha real é o `audit` do gateway). Port `challenge-config-repository.port.ts` + repo
  `challenge-config.repository.ts`.
- **Rotas admin** (`/members/admin/challenge/*`, staff+, `ChallengeAdminService`):
  `GET /months` (janela corrente+11 com tema RESOLVIDO + `source: sorteio|definido`),
  `PUT|DELETE /months/:month` (`:month` = `YYYY-MM` SEM o prefixo `m:` — evita `:` na URL;
  valida janela: passado → `CHALLENGE_MONTH_PAST` 400, além de +11 → `CHALLENGE_MONTH_INVALID`
  400; tema inexistente → 404; custom arquivado → 409; DELETE idempotente volta ao sorteio),
  `GET|POST /themes` + `PATCH /themes/:id` (slug do custom é DERIVADO: `custom-<id8>`).
- **Tela**: admin → Sala do Professor → "Desafio do mês" (`/admin/professor/desafio`).
- **Invariante**: trocar o tema NÃO afeta participação/XP — hub, webhook e ledger validam só
  a CHAVE do mês; o tema é apresentação.

### Fase 5 Lote E (07/2026): report semanal dos pais (tela + e-mail)

- **Tela ("Esta semana")**: o `GET /members/parents/children-stats` ganhou, por filho,
  `week: {xpEarned, lessonsCompleted, quizzesPassed, badgesUnlocked, submissionsSubmitted}`
  + `submissionsCount` no resumo. Os aliases legados `projectsSubmitted`/`projectsCount`
  seguem temporariamente no payload para rollout sem quebra, mas consumidores e copy usam
  **entregas** porque a tabela reúne Estúdio e Pinta.
  (janela = segunda 03:00Z → agora, `weeklyPeriodKey`/`weekBoundsUtc` das missões) e
  `games: [{title, playId, publishedAt}] | null` — os jogos publicados no Mural na semana,
  buscados no HUB via a rota S2S **`POST /hub/internal/showcase-by-authors`**
  (`HubGateway.listShowcaseByAuthors`, HMAC com `GATEWAY_HMAC_SECRET`, direto por
  `HUB_BASE_URL`; **best-effort** → `null` degrada a tela sem os jogos). ⚠️ Essa rota do hub
  NUNCA vai ao gateway (vazaria playIds entre famílias) — o portão de família é ESTE service,
  que só consulta os profileIds da conta autenticada. Repo novo:
  `countBadgesUnlockedInPeriod` (por `unlocked_at`) + `countSubmittedInPeriodByAudience`
  (studio, por `submitted_at`).
- **Opt-out**: `GET|PUT /members/parents/report-prefs` (`ParentReportPrefsService`, keyado na
  CONTA via `resolveAccountId`; tabela `parent_report_prefs`, migration `0035`) — o kids gateia
  atrás do portão de senha. É tabela PRÓPRIA, NÃO a supressão do messaging (aquela é semântica
  de bounce e mataria transacionais).
- **E-mail semanal** (`application/parent-report/send-parent-reports.service.ts`): job horário
  no composition-root (`PARENT_REPORT_INTERVAL_MS`, molde do retention) sob **advisory
  xact-lock NOVO `30792292938117748`** (não colide com retention/payments — espaço global do
  banco compartilhado). `isDue` = sexta 17h SP em diante DENTRO da semana corrente
  (`PARENT_REPORT_DOW`/`HOUR`, defaults 5/17; índice Monday-based `(dow+6)%7` — DOMINGO é o
  ÚLTIMO dia da semana, um `dow > 5` cru falharia; catch-up: sábado/domingo ainda envia se o
  serviço estava fora na sexta). `runCycle`: enumera contas = XP kids na janela
  (`listActiveAccountsInPeriod`) **∪ studio_submissions** (fecha o buraco de atividade sem XP)
  → filtra `parent_reports_sent` + opt-out → identidade no AUTH (S2S
  `POST /auth/internal/users/emails` + `/profiles/batch`, `x-internal-token` =
  `AUTH_INTERNAL_TOKEN`) → monta o resumo por criança (reusa o `GetChildrenStatsService`) →
  envia via **gateway como consumer HMAC `members`** (`gateway-messaging-client.ts`, cópia do
  padrão do auth — NUNCA messaging direto: o `x-consumer-id` só o gateway injeta) com template
  `weekly-report` e `idempotencyKey = weekly-report:<accountId>:<weekKey>` → **marca
  `parent_reports_sent` APÓS o envio** (crash-safety; o dedupe do messaging absorve o retry =
  at-most-once efetivo). Conta sem e-mail/perfis → marca sent (não re-tenta pra sempre); falha
  de auth/messaging → NÃO marca (re-tenta no próximo ciclo), contabilizada em `failed`.
  Teto por ciclo `PARENT_REPORT_BATCH_LIMIT` (200). O sender só é construído quando
  `AUTH_BASE_URL` + `AUTH_INTERNAL_TOKEN` + `GATEWAY_URL` + `MEMBERS_HMAC_SECRET` existem
  (dev sem eles = feature desligada, tela continua). Link do e-mail = `KIDS_COMMUNITY_URL`
  + `/pais` (Área dos pais desde o acesso infantil por aparelho, 10/10/2026; os avisos
  `challenge-not-started` e `challenge-expiry-7d`/`-3d` também apontam para `/pais`). Envs novas (todas com default/opcionais fora de prod): `AUTH_BASE_URL`,
  `AUTH_INTERNAL_TOKEN`, `AUTH_REQUEST_TIMEOUT_MS` (8s), `GATEWAY_URL`, `MEMBERS_HMAC_SECRET`
  (= o do consumer `members` no gateway), `KIDS_COMMUNITY_URL`, `PARENT_REPORT_*`.
  Testes: `tests/unit/parent-report.test.ts` (isDue calendário + ciclo/dedupe/opt-out/retry).

### Full review do Clube dos Criadores (07/2026, EM PRODUÇÃO): atividade recompensada

Recompensa a criança por participar do fórum do Clube — mas **só quando a EQUIPE APROVA** o
tópico/comentário (não no envio): premiar na aprovação bloqueia farm e conteúdo rejeitado.
A **avaliação de avatar+aura dos autores** do fórum é servida pela rota em lote
`GET /members/avatars` (ver §rotas acima — mesma leva, mata o N+1 do BFF).

- **Webhook `POST /members/webhooks/clube`** (hub→members, HMAC + dedupe `x-delivery-id` —
  mesmo padrão de `/showcase` e `/challenge`, canal `'clube'` no `processed_webhooks`): o hub
  avisa que a equipe aprovou → `awardClubeContribution`. DTO `ClubeWebhookBody { userId,
  accountId, audience, kind: 'thread'|'comment', contentId }`. **XP puro, SEM moeda** (`XP_VALUES.
  CLUBE_THREAD` **+5** / `CLUBE_COMMENT` **+3** — não entra em `coin_source_type`: nenhuma
  torneira de moeda p/ farmar). **Idempotente pelo `contentId`** no ledger (sourceId; re-aprovar
  hide→approve é INERTE). XP `amount > 0` → **move o streak** (voltar ao Clube conta como dia
  ativo, regra "só atividade que rende XP conta"). `privileged: false` (o webhook do hub não
  carrega role → equipe testando pontua; risco aceito v1, como o `/challenge`). Award falhou →
  **502 `CLUBE_AWARD_FAILED` SEM marcar a entrega** (o hub re-entrega; idempotente).
- **Webhook `POST /members/webhooks/mural-comment`** (hub→members, reforma das missões 07/2026 —
  mesmo padrão do `/clube`, canal `'mural-comment'`): o hub avisa que a equipe aprovou um comentário
  no MURAL (post de vitrine) → `awardMuralComment` = marco `mural_comment` (amount 0, idempotente pelo
  `commentId`). DTO `MuralCommentWebhookBody { userId, accountId, audience, commentId }`. Só alimenta a
  missão "comentar no Mural" (o prêmio vem do claim). ⚠️ No hub, o `rewardOnApprove` RAMIFICA pelo
  tópico-pai: comentário em post `isShowcase` → `mural_comment`; senão → `clube_comment` (antes tudo
  virava clube). Award falhou → 502 `MURAL_COMMENT_AWARD_FAILED` sem marcar a entrega.
- **Badge `clube-primeiro-post`** (1ª conversa APROVADA — **só thread**, comentário NÃO
  destrava): `clubeBadgeSlugs(approvedThreads)` em `gamification.ts` (conta o ledger
  `clube_thread`); derivação no `award` do repo, bloco após o `challenge_entry`. Espelhada no
  member-shell `BadgeSlug` e no community-kids `BADGE_INFO` (título "Voz da turma", ícone
  `MessagesSquare`) — travada por `community-kids/tests/badge-conformance.test.ts`.
- **Missões de comunidade** (`missions.ts`): `daily-clube` (1 thread), `weekly-clube-3` (3) e
  `monthly-clube-10` (10), `goalType: 'clube_thread'`. Contam o ledger, que só entra na APROVAÇÃO →
  anti-farm por construção (progresso derivado na leitura). ⚠️ **GATED por posse** (reforma 07/2026):
  `requiresAccess: 'clube-dos-criadores'` — só entram no pool de quem tem o produto (ver §Missões).
- **Migration `0036_clube_activity`** (aplicada, ver enumeração no topo): dois valores no
  `xp_source_type` — `clube_thread` + `clube_comment` (espelha a `0032` do Pensa; `XpSourceType`
  port + enum do schema atualizados). SEM tabela/coluna nova.

## Paleta do Estúdio pelo CURRÍCULO (08/2026, migration `0062`)

O Estúdio livre deixou de liberar blocos **por NÍVEL** e passou a liberar **por CURSO**: cada curso
declara `metadata.studioUnlockBlocks` (jsonb, **sem migração** — mesma régua do `salesPageUrl`, mas
**AUSENTE PRESERVA** como `audience`/`level`, para um PATCH de build antigo não apagar currículo) e o
aluno recebe a UNIÃO dos cursos ELEGÍVEIS. Gravado Kids com posição exige `course_complete` +
`course_showcased`; bônus Kids (`careerSlot: null`) e Adult exigem só `course_complete`.
Desde 22/10/2026, oficina publicada da mesma audiência concede os blocos ao concluir com
`live_course_complete`, sem Mural. Presença e conclusão parcial não bastam. O award congela a
recompensa na mesma transação, inclusive no replay, antes de qualquer GET ou compra do produto.
Conquista não concede Estúdio Completo, Ponte/Pro, posição ou capacidade de Jornada. A licença
e as capacidades continuam sendo verificadas pelas autoridades existentes no acesso ao produto.

- **A lista é dos blocos que o curso USA** (fluxo da autora), então repetir fundamentos de cursos
  anteriores é o NORMAL, não erro. Quem acumula é o ALUNO: a paleta é a união deduplicada dos cursos
  conquistados, e o diff da comemoração compara com o que o ALUNO tem — não com a lista do curso.
  Logo ele recebe/festeja só o pedaço inédito. ⚠️ Corolário: curso cujos blocos o aluno já tem por
  INTEIRO não rende ferramenta nem festa de gaveta (a do Mural segue).
- **Rota** `GET /members/studio/unlocks?audience=` → `{blocks: string[]}` (`GetStudioUnlocksService`).
  À PARTE do `/gamification/me` de propósito: a lista pode ter centenas de ids e o `me` é buscado em
  toda página do kids. Gateway: `members-studio-unlocks`.
- **Currículo atual** = `GamificationRepository.listStudioUnlocksByCourse` (pareia modalidade e
  evento de conclusão, LEFT join do Mural + metadata, curso publicado **da mesma audiência**).
  Oficina, bônus e `lenda` Kids e Adult entram só pela conclusão; gravado Kids com posição entra pela
  interseção. Só a JORNADA ignora bônus e `lenda`.
- ⭐⭐ **`studio_block_grants` (migration `0062`) = o "não revoga".** Regra da usuária: bloco liberado
  nunca é retirado. A união ao vivo sozinha NÃO garante isso (editar o JSON, despublicar ou apagar o
  curso tiraria a ferramenta de quem já a tinha, inclusive de projetos que a usam). O snapshot é
  gravado **NA LEITURA, como UNIÃO** com o que já estava lá — então "não perde" significa
  exatamente "não perde o que já lhe foi servido", que é a promessa cumprível, e não há hook nos dois
  caminhos de marco. Mesmo remédio do `xp_events.source_level` (que existe p/ o rank não regredir).
  A escrita só ocorre quando a união CRESCE (abrir o Estúdio não vira UPDATE por visita), e o
  UPSERT faz a união FINAL atomicamente para um escritor atrasado nunca apagar um grant concorrente.
  É **best-effort**: falhar em congelar não nega a paleta de agora. Testes:
  `tests/unit/studio-unlocks.test.ts` + `tests/db/studio-unlock.repository.test.ts`.

## Perfis kids (allowance — fatia 06/2026, PR1)

Os perfis "estilo Netflix" vivem no **auth** (`auth.profiles`); o members é só a
**fonte da verdade do TETO**: `GET /members/internal/profile-allowance?accountId=`
(rota S2S interna, exige `x-internal-token`; consumida pelo `auth` ao criar perfil)
devolve `{ maxProfiles }` = MÁXIMO de `snapshot.fulfillment.maxProfiles` entre as
matrículas ATIVAS da conta (`GetProfileAllowanceService` sobre `listActiveByUser`).
O campo `maxProfiles` (kids) entra no `FulfillmentSpec` do catálogo e **congela no
snapshot** no grant — para isso o `parseFulfillment` do `catalog-http.gateway` passou
a preservá-lo (antes descartava campos desconhecidos). Conta sem matrícula ativa → 0;
matrícula ativa SEM o campo (legado) → `DEFAULT_KIDS_MAX_PROFILES` (env, default 1).
Produtos adultos (sem o campo) contribuem 0 → o teto é naturalmente "kids-only" sem
join de audiência.

**Acesso por CONTA em sessão de perfil (PR3):** em sessão de perfil (estilo Netflix) o
gateway injeta `x-auth-account-id` (a CONTA do responsável) além do `x-auth-user-id`
(o PERFIL de criança). O `userId` segue identificando os DADOS (progresso/XP/conclusões/
rating — keyados no perfil); o ACESSO/matrícula resolve pela CONTA. `resolveAccountId`
(`interfaces/http/auth.ts`) = `x-auth-account-id ?? x-auth-user-id` (ausente → compat,
a conta É o id). As rotas passam `accountId` aos casos de uso de conteúdo, que o usam
SÓ no `CheckAccessService` (param opcional `accountId`, default → userId — zero
regressão no community adulto); `ListMyCourses`/`ListCatalog` resolvem `hasAccess`/
"meus cursos" pela conta e o PROGRESSO pelo perfil. O XP/streak/badges de
`GET /gamification/me` são do PERFIL (keyados no userId); só a COORTE do ranking usa o
accountId.

**Ranking por PERFIL (PR3b):** `gamification_profiles.account_id` (migration `0014`,
backfilled = user_id nas linhas legadas) é o elo perfil→conta. O award grava o
account_id **só no INSERT** (é IMUTÁVEL por perfil — nunca no update; sobrescrever a
cada award re-keyaria o perfil p/ si mesmo se uma chamada de sessão de perfil chegasse
sem `x-auth-account-id`); threading accountId em mark-complete/submit-quiz → AwardInput.
A coorte de `getRanking(userId, accountId, audience)` = PERFIS (não-equipe) da audiência
cuja CONTA tem matrícula na audiência (`account_id IN contas-com-matrícula`). Conta sem
matrícula na audiência → `null` (ranking omitido). Perfis-irmãos da MESMA conta competem
juntos; requester sem perfil (XP 0) ainda é contado. Migration `0015`: `account_id` vira
**NOT NULL** (com backfill defensivo) + índices `gamification_profiles_ranking_idx`
(`audience, privileged, xp`) e `_account_idx` (`account_id`) — sem eles o cálculo do
ranking varria a tabela inteira da vitrine.

**Ranking geral paginado (full review 06/09/2026):** o endpoint público usa `cursor` opaco no
lugar de `offset`. O cursor AES-GCM é vinculado ao perfil e à audiência e guarda o snapshot MVCC
`pg_snapshot` da primeira página + a keyset `(xp DESC, userId ASC)` sem expor ids internos. Nas
páginas seguintes, `listRanking` parte do XP total materializado no perfil e subtrai os `xp_events`
cujo `transaction_id xid8` não era visível naquele snapshot; isso cobre até transação iniciada antes
da captura e confirmada depois, sem duplicar ou saltar participante durante a travessia. Página,
totais e linha própria saem de um único statement com CTE ranqueado materializado uma vez; o índice
`xp_events(audience, transaction_id, user_id)` torna o replay seletivo. Desde a migration
`0074_mission-reward-xp-snapshot`, cada novo claim registra `mission_reward` com o id do claim,
sem passar pelo motor de award nem mover streak (mas contando como XP ganho em liga/report semanal).
Prêmios históricos sem ledger seguem corretos por já estarem no perfil. Cursor inválido/adulterado
é 400; o endpoint administrativo continua com offset e não captura snapshot.

## Pensa: contrato vigente

Ver a seção de planejamento funcional acima e docs/pensa-planner.md. Os contratos de ciclos,
artefatos, jornadas e tarefas anteriores foram substituídos integralmente em 16/10/2026.

## "Guardado na sua conta" — criações do Estúdio Completo, do Pinta e do Molda (18/08/2026, migration `0067`; Molda em 04/09/2026, migration `0072`)

**Guard de formato (06/09/2026, migration gerada `0075_creation-format-version`):**
`formatVersion` opcional na reserva, inteiro 1..65535, default legado 1. É diferente
da revisão de upload. `format_version` é visível só após commit;
`pending_format_version` fica na reserva. Sob o lock existente, reserva recusa
formato menor que o confirmado OU pendente. Commit revalida formato e mata reserva
legada incompatível sem tocar no blob corrente. Erro HTTP 409
`CREATION_CLIENT_OUTDATED`, `details.requiredVersion`; retry não resolve.
Listas/download/commit expõem o formato do documento confirmado. Aplicar migration
antes do backend e terminar o rollout dos guards antes de novos escritores.
Rollback da UI não remove essas colunas. Plano: `../../docs/plans/2026-09-06-molda-evolution.md`.

**Pinta, dependências entre itens (22/11/2026).** As migrations 0166 e 0167 acrescentam e
preenchem o piso de leitura da galeria por perfil/público/ferramenta. Reservas aprovadas de
mapas, folhas e conjuntos com formato ≥7 elevam esse piso ao formato integral. Reserva, commit
e DELETE usam o lock da quota do perfil. Uma aba incompatível mantém a revisão confirmada na
conta, inclusive quando já fez PUT de outro item. O ticket carrega `inventoryFloor` e, quando
declarada, a capacidade `maxReadFormatVersion` da reserva. O commit usa a capacidade persistida.
A escrita/leitura pública do Pinta continua em 6. Ordem de rollout, ensaios e limites em
`docs/pinta-cenarios/missao-completa-2026-11-18/qa/piso-de-leitura-do-inventario-2026-11-22/`
na raiz. A causalidade de alterações em várias criações por um escritor compatível segue aberta.

**Galeria da aula × Pinta causal (23/11/2026): liberada pela cabeça confirmada.** Num perfil
antigo nada muda (`listCreations`/`get`, cópia de `storageRef` + partes). Num perfil adotado, a
listagem antiga responde `protocol-required` e o seletor (`member-shell/src/lib/gallery-choices.ts`)
passa a listar por `GET /api/pinta/causal/gallery` → `graph/page` com `mode: 'gallery'`: o MESMO
`readPage` do inventário (cerca de QA, conta + perfil dono, sem piso de leitor) com a miniatura da
cabeça confirmada (`PintaCausalGalleryPageSchema`). Cada escolha leva `causalSha256`; o preparo lê
`galleryItem` (o `readItem` do inventário pela revisão, sem época) e só copia o selo imutável
cujo hash confere (`parts: []`; o hash cobre o arquivo inteiro). O BFF confere que o plano manteve
o hash e o sha256 dos bytes da cópia antes de confirmar. Recusas: `GALLERY_PINTA_DRAWING_CHANGED`
(outra revisão/hash, apagado, de outro perfil, ou lista antiga num perfil que virou causal) e
`GALLERY_PINTA_DRAWING_UNCERTIFIED` (cobertura `unknown`: o desenho aparece bloqueado com "Abra
este desenho no Pinta uma vez para poder enviar."; a sincronização do Pinta adota a unidade por
backfill e o hash passa a existir). `GALLERY_PINTA_CAUSAL_UNSUPPORTED` fica só para perfil causal
sem a leitura causal (o serviço montado sem ela, como nos testes; em produção ela existe para todo
perfil desde 23/11/2026, sem flag nem lista de perfis). A página da
galeria (só ela; o inventário e o arquivo seguem pelo id) vem do mais novo para o mais antigo
ATRAVÉS das páginas: `date_trunc('milliseconds', item_updated_at) desc, item_id collate "C" desc`
(a data ao milissegundo é a do fio, e o schema confere essa ordem). O cursor continua sendo o id
da última entrada; a linha do cursor é relida na mesma época e, se não está viva, `epoch-changed`
(a lista recomeça, nunca encurta em silêncio). Prova com 231 desenhos em `tests/db/pinta-causal.test.ts`.

**Sem flag (23/11/2026).** `PINTA_CAUSAL_CANDIDATE`, `PINTA_PALETTE_WRITE_CANDIDATE`,
`PINTA_CAUSAL_QA_PROFILES`, `STUDIO_SEALED_PARTS_CANDIDATE` e `STUDIO_SEALED_QA_PROFILES` saíram do
`env.ts`: a composição monta sempre o inventário causal (rotas + galeria da aula), a paleta negociada e
o gravador selado. As rotas internas continuam exigindo `INTERNAL_API_TOKEN` e o consumidor
`member-shell`, e o teto de 2 MiB das provas vale sempre. Sem a lista, o dono é o par conta + perfil
do envelope HMAC: o inventário filtra por conta (`wherePersonal`) e `checkEpoch`/`paletteGeneration`
recusam um par trocado. A cerca do cliente antigo não mudou: num perfil adotado, lista, download,
reserva, commit e DELETE individuais de um desenho respondem 409 `PINTA_CAUSAL_CONFLICT`/
`protocol-required` sem tocar na linha (prova em `tests/db/pinta-causal-http.test.ts`). Adoção de
um perfil grande e antigo, retomada no meio: `tests/db/pinta-causal-adocao.test.ts`. Inventário:
`docs/superpowers/plans/2026-11-23-pinta-sem-flags.md` (raiz).

**Reserva (07/09):** ticket inclui `formatVersion` validada, independente da revisão.
BFF e cliente conferem essa confirmação antes de PUT; omissão confirma só legado 1.
Essa confirmação não substitui o rollout de todos os guards.

**Exclusão (07/09):** `maxFormatVersion` opcional, default 1, número inteiro real
1..65535. Sob o lock da revisão, compara máximo confirmado/pendente e devolve
`CREATION_CLIENT_OUTDATED` antes de qualquer mutação incompatível. Repetir delete
cancela restauro pendente compatível, mantendo `deletedAt` original e `deleted: false`.
DTO de versões usa `t.Number({ multipleOf: 1, ... })`: `t.Integer` do Elysia instalado
converte strings e não satisfaz o contrato estrito de número no corpo JSON.

⭐ **Ferramenta nova = `CREATION_TOOLS` + enum + migration própria (04/09/2026, `molda`).** O
union vive em `domain/creations/creation.ts` (`CREATION_TOOLS`, `CREATION_ACCESS_REF`,
`CREATION_TOOL_NAMES`, `emptyCountByTool()`), e o enum `creation_tool` do Postgres o espelha:
valor novo SEMPRE no FIM + migration só com `ALTER TYPE … ADD VALUE IF NOT EXISTS`
(`0072_molda_creation_tool.sql`, gerada pelo `db:generate` e editada para o `IF NOT EXISTS` + o
cabeçalho da `0065`). Espelhos derivados da lista (nunca literais à mão): o cache de posse
(`invalidateToolOwnership` percorre `CREATION_TOOLS` — listado à mão, uma matrícula revogada
seguia reservando por 60 s na ferramenta esquecida), a contagem por ferramenta do repositório e
do fake (`emptyCountByTool()`; o literal `Record<CreationTool, number>` parava de compilar), o
DTO `CREATION_TOOL` e o DDL de `tests/db` (que também roda o `add value if not exists` no banco
compartilhado). Fora do members o union está em `@sistemazero/core/creations`
(`CreationStorageTool`), no member-shell (`z.enum` da rota + `CreationToolView`) e no kids
(`CreationTool` da fila) — `community-kids/tests/molda-conformance.test.ts` trava os seis
espelhos + a migration. Deploy: **members (com a migration) ANTES do kids** — sem o valor, a
reserva `molda` dá `invalid input value for enum` e a fila do navegador retenta.

Os editores LIVRES (Estúdio Completo, Pinta, Molda) guardavam só no IndexedDB do navegador; a criança
que trocasse de computador (ou cujo navegador apagasse) perdia tudo. Agora cada jogo/desenho SOBE
sozinho depois do autosave e DESCE sozinho onde falta. O members guarda só o **ÍNDICE**
(`members.creations`: perfil, ferramenta, `item_id` PRESERVADO — é o vínculo com o IndexedDB e o
`pensa-<id>` —, nome, kind, `item_updated_at` do cliente, `revision`, `bytes`, `storage_ref`,
`thumb`, `deleted_at`, mais a RESERVA em voo em `pending_revision/pending_bytes/pending_name/
pending_kind/pending_item_updated_at/pending_thumb` e o contador `last_reserved_revision`); o
**BLOB** (gzip do `Project`/`.pinta.json`) vai DIRETO ao R2 UGC privado por URL pré-assinada do BFF
(`member-shell/src/routes/creations.ts`), fora do teto de 2 MB da borda.

- **Fluxo:** `POST /members/creations/:tool/:itemId/upload` (reserva: gate de POSSE
  `estudio-completo`/`pinta` pela CONTA, quota, devolve `{revision, storageKey, bytes}`) → o
  navegador PUTa no R2 na chave `creations/<perfil>/<tool>/<item>/<rev>.json.gz` → `POST
  …/commit` `{revision}` (só a revisão RESERVADA confirma: `pending_revision = ?` — dois navegadores
  no mesmo item disputam de forma honesta, o velho perde o commit e reenvia; devolve `{item,
  previousStorageKey}` e o BFF apaga a revisão anterior do R2) → `GET /members/creations/:tool`
  lista por cursor (vivos confirmados + lápides mínimas com `itemId`, `revision` e `deletedAt`) →
  `GET …/download` devolve a chave corrente → `DELETE` é lixeira
  lógica condicionada a `baseRevision` (SOLTA o blob: devolve `storageKey` para o BFF apagar do R2 e zera `storage_ref`/`bytes`
  — apagado não ocupa espaço fora da quota; a linha fica para um restauro futuro do índice; cancela
  a reserva em voo). Listar/baixar/apagar o que é seu NÃO
  exige assinatura ativa (a criança sempre traz de volta o que guardou); ownership mismatch = 404.
- **⚠️ Regra de ouro (revisão de 18/08):** NADA do que a lista mostra (nome, kind,
  `item_updated_at`, thumb, `deleted_at`, `bytes`, `storage_ref`) muda na RESERVA — só no COMMIT,
  que PROMOVE os `pending_*`. Um PUT que não terminava deixava metadados novos apontando para o
  blob velho, e o reconciliador perdia a referência do último estado confirmado. Corolários: os
  BYTES da quota são os da reserva (o commit não recebe bytes);
  a ressurreição de um item apagado só acontece no commit; a revisão é `last_reserved_revision +
  1`, contador que NUNCA volta (duas reservas concorrentes, ou apagar e ressuscitar, nunca dividem
  chave no R2); o commit da revisão já corrente é idempotente (200); a reserva roda sob
  `pg_advisory_xact_lock` por PERFIL (quota) e por `(perfil, tool, item)` (revisão). A quota é
  conferida na reserva e REVALIDADA no commit sob o lock do perfil — vários tickets emitidos antes
  dos PUTs nunca conseguem confirmar acima do teto. A primeira reserva de um item novo não tem
  linha para o `FOR UPDATE`; duas abas reconciliando o mesmo item
  batiam na unique com 500); `usage` e o teto de itens contam só o que já commitou; as respostas
  saem por `toCreationSummary` (nunca o `CreationRecord` — vazaria `userId`/`accountId`/
  `storageRef`).
- **Revisão-base (2ª revisão de 18/08; delete otimista em 05/09):** a reserva aceita
  `baseRevision` (a revisão da nuvem que o APARELHO conhece; 0 = nunca viu). Presente e diferente
  da corrente, inclusive em lápide ou linha já compactada →
  `CREATION_STALE_BASE` (409, `CreationStaleBaseError` com `currentRevision`; desde 06/09/2026 o
  corpo do 409 traz `details: { currentRevision }` — o `error-handler` o expõe para o cliente
  decidir entre reenviar o DELETE com a revisão autoritativa e restaurar a versão da nuvem SEM
  baixar o item): um aparelho
  atrasado nunca sobrescreve nem apaga às cegas o que outro subiu depois. Linha ausente aceita
  somente base 0; o `DELETE` exige a base. O cliente kids resolve o 409 preservando/restaurando a
  revisão autoritativa. Lápides com mais de 90 dias são compactadas em lotes de 500 pelo cron,
  apoiado no índice parcial `creations_tombstone_cleanup_idx` (migration `0073`).
- **Quota** (`CREATION_LIMITS`): 40 MB comprimidos por item, 1 GB por perfil (as três
  ferramentas; era 300 MB, subiu em 18/08 — bytes no R2 custam ~US$ 0,015/GB-mês, o teto é
  freio de abuso), 2000 itens vivos por ferramenta (só freio de abuso: nem o Pinta nem o Estúdio
  têm teto de quantidade; o que governa é o de bytes). A quota é conferida na RESERVA e DE NOVO no
  COMMIT (reservar vários itens antes de confirmar não fura o teto). Reenviar TROCA os bytes do
  item (não soma). ⚠️ **Só a identidade exata da biblioteca de paletas do Pinta fica FORA da
  CONTAGEM de itens (26–27/08)** — `tool=pinta` + itemId `sz-pinta-palettes` + kind
  `palette-library`, classificados pelo contrato em `@sistemazero/core/creations`. `count(*)
  FILTER` no `usageWith` + projeção nas cláusulas da reserva E do commit deixam um perfil com
  2000 desenhos subir a biblioteca sem abrir isenção para um kind isolado. Marcadores parciais e
  transições criação↔biblioteca são 400; o commit revalida defensivamente. Os BYTES dela
  CONTAM: `totalBytes` é o retrato do R2 e a aritmética `totalBytes - currentBytes + novos` assume
  a própria linha dentro do total. Fake espelha; SQL provado em
  `tests/db/creations.repository.test.ts`.
  Nome/kind acima do teto são CORTADOS no BFF (o DTO ainda barra 120/40 como rede de segurança);
  miniatura acima de 12 k chars é DESCARTADA pelo serviço (acima de 20 k o DTO recusa — nenhum
  adaptador manda thumb na v1); `bytes` acima de 1 GB cai na validação (nunca 500).
- **Partes (19/08/2026, migration `0070`):** um projeto do Estúdio COM assets não sobe mais
  inteiro a cada autosave. O blob principal vira um MANIFESTO (programa + hashes dos assets) e cada
  asset uma PARTE endereçada por conteúdo (SHA-256 do JSON canônico), na chave
  `creations/<perfil>/<tool>/<item>/parts/<hash>.<rev>.gz` (`creationPartStorageKey` — definida
  UMA vez em `@sistemazero/core/creations`, re-exportada pelo domínio e usada também pelo BFF
  no HEAD do commit; `rev` = a revisão da reserva em que essa cópia subiu — parte conhecida
  mantém a sua; uma chave NUNCA é reutilizada, então o apagar best-effort atrasado de uma parte
  solta jamais alcança a cópia nova da mesma parte que voltou). Colunas JSONB `parts` (corrente: `[{hash, bytes, rev}]`) e `pending_parts` (da reserva);
  `bytes`/`pending_bytes` = TOTAL (manifesto + Σ partes); `maxPartsPerItem = 128`. A reserva aceita `parts: [{hash, bytes?}]`
  (hash `[a-f0-9]{64}`, sem repetidos) e devolve `missingParts` (só as que o item ainda NÃO tem,
  com `storageKey`); parte faltante SEM `bytes` → 409 `CREATION_PARTS_NEED_BYTES` com
  `details.hashes` (e NADA reservado — o cliente comprime só essas e reserva de novo); bytes
  declarados para hash já conhecido são ignorados (valem os do servidor); total > 40 MB → 409 de
  quota. O commit aceita `uploadedParts` e exige `uploadedParts ⊇ (pending_parts − parts)` senão
  409 `CREATION_PART_MISSING` com `details.hashes` (a reserva FICA); promove `parts` e devolve
  `releasedStorageKeys` (manifesto anterior + partes que a revisão nova não referencia — o BFF
  apaga em lote); `previousStorageKey` continua por compat. O download lista `parts` com
  `storageKey`; a lixeira zera `parts` e devolve `storageKeys` (tudo). Cliente antigo (sem
  `parts`) sobe o item inteiro e isso SOLTA as partes no commit; linhas antigas `parts=[]`. Sem
  dedupe entre itens (v2). `resolveParts` no repositório é a única regra de "faltante/sem bytes"
  (o fake em memória a importa).
- **Desempenho (19/08):** índice parcial `creations_usage_idx` (migration `0069`: `(user_id,
  tool, bytes) WHERE deleted_at IS NULL AND storage_ref IS NOT NULL`, `bytes` como coluna de chave
  — index-only scan da `usageWith` confirmado com `EXPLAIN`); `list` projeta só os campos do
  resumo (inclui `thumb`, que É campo do resumo e hoje é sempre null; fora `pending_*`);
  `assertToolOwned` tem cache de 60 s por processo (`tool-ownership-cache.ts`;
  `resetToolOwnershipCacheForTests` no `buildApp` dos testes) — e quem rebaixa a matrícula
  (`RevokeEntitlementService.cancel/expire`, `ManageEntitlementService` revogar/expirar) chama
  `invalidateToolOwnership(contas)`: a reserva seguinte já é 403.
- Camadas: `domain/creations/*` (tipos, tetos, `creationStorageKey`, `creationPartStorageKey`,
  `toCreationSummary`, erros `CREATION_*` → 404/409 no error-handler, os de partes com
  `details.hashes`), port `creations-repository.port.ts`,
  `application/creations/creations.service.ts` (5 serviços pequenos), `DrizzleCreationsRepository`
  (lock + quota + reserva numa transação; commit que promove), rotas
  `interfaces/http/routes/creations.routes.ts` (prefixo `/members/creations`), gateway
  `members-creations-*`. Na exclusão de conta, migration `0068` instala uma cerca por conta,
  serializada com os mesmos locks de quota das reservas/commits, e agenda um job durável na
  mesma transação que apaga o índice. O worker do member-shell só varre os prefixos da conta e
  de **todos** os perfis depois dos 10 min de TTL do PUT + 5 min de margem. Testes:
  `tests/integration/creations.test.ts` (fake `creations-in-memory.ts`, espelho fiel das regras),
  `tests/db/creations.repository.test.ts` (Postgres real: recria a tabela do zero, porque a
  `user-data-purge.test.ts` a cria com DDL mínimo) e `tests/db/user-data-purge.test.ts` (linha de
  `creations` somada).
- ⚠️⚠️ **A fila do worker também leva a limpeza restrita de planos do Pensa**
  (`pensa_deletion_jobs`, `scope: 'pensa'`), que NUNCA finaliza a conta. Duas travas, porque um
  worker antigo (rollback do Kids) ignora `scope` e chamaria o finalize com a conta da família:
  (a) `POST /members/internal/creation-cleanups/claim` aceita corpo OPCIONAL `{scopes?: string[]}`
  e só entrega job de plano a quem declarou `'pensa'` (sem corpo = só exclusão de conta; escopo
  desconhecido é ignorado, nunca 422); o worker do member-shell manda `{scopes: ['pensa']}`.
  (b) `POST /members/internal/account-deletion/finalize` (`PurgeUserDataService.finalize`) só
  purga conta com a cerca de `account_deletion_fences` (gravada na MESMA transação da 1ª purga e
  do job; nunca apagada) — sem cerca, **409 sem apagar nada**. ⚠️ O finalize do HUB não tem a
  segunda trava (e ainda INSTALA a cerca dele). Testes: `tests/db/creation-cleanup.repository.test.ts`,
  `tests/db/user-data-purge.test.ts` e `tests/integration/creation-cleanup-routes.test.ts`.
- **Virada, lote V2:** a purga também apaga as criações canônicas de cada sujeito e as linhas V1 em
  qualquer modo da fonte, e o job da conta leva as pastas canônicas. Ver a seção do lote V2, no
  topo.

## Admin (painel `@sistemazero/admin`)

Gestão de acesso pelo operador. Caminho `/members/admin/*` (distinto da API do aluno).
RBAC real no gateway (LEITURA → superadmin/admin/staff; ESCRITA → superadmin/admin); o
serviço confere os headers `X-Auth-User-*` via `requireAdmin` (defesa em profundidade,
`env.REQUIRE_ADMIN`, default `true`) **e exige o `x-internal-token`** (06/2026 — o
gateway injeta via `membersInternalTransforms`; sem ele os `X-Auth-User-*` seriam
forjáveis por quem alcançasse o serviço direto). `requireAdmin` trata `x-auth-user-status`
**AUSENTE como inativo** (06/2026 — o gateway SEMPRE injeta `active`; a falta indica chamada
que não passou pela borda → 403). Rotas em `interfaces/http/routes/admin.routes.ts`:

- `GET /members/admin/members` (`?status&courseRef&limit&offset`) → membros distintos
  (1 linha = 1 usuário com matrícula) com sumário (`activeCount/totalCount`, cursos,
  último grant). Identidade (nome/email) **não** vive aqui — o BFF hidrata do auth
  (`POST /auth/admin/users/batch`). `total` = nº de GRUPOS (subquery sobre o `GROUP BY`,
  nunca contar linhas); ordenação `max(granted_at) desc, user_id` (paginação estável).
- `GET /members/admin/members/:userId[?profileIds=<csv>]` → todas as matrículas (qualquer
  status) + progresso por curso. **v2 (08/2026 — progresso por TIPO de produto):** o progresso
  de cada aprendiz é a UNIÃO de (a) matrículas ESPECÍFICAS de curso (`accessType==='course'`)
  cujo curso é da plataforma do aprendiz (conta→adult, perfil→kids; inclui nunca-aberto, 0% e
  `lastActivityAt:null`) e (b) cursos com ATIVIDADE real (`lastCompletionByCourse` +
  `lastAccessByCourse`, max dos dois — é o que faz a CHAVE-MESTRA aparecer). ⚠️ Produto que NÃO
  é curso (accessType `community` — Pensa/Pinta/Estúdio/Clube/Mural) fica FORA do progresso DE
  PROPÓSITO (era o bug "pensa 0%"): uso de ferramenta sai pela rota `tool-usage` abaixo.
  `MemberCourseProgressView` ganhou `courseId`/`audience`/`lastActivityAt` (aditivos; linha
  degradada de ref órfã segue com nulls) e `AdminEntitlementView` ganhou `sku` (snapshot).
  Ordenação: atividade mais recente primeiro, nunca-abertos por último. **Perfis (estilo
  Netflix):** com `?profileIds=` devolve TAMBÉM `profilesProgress` por perfil. Ausente → só o
  progresso da conta (compat). Conclusões, último acesso e totais são agregados em lotes únicos
  para conta + perfis; a quantidade de consultas não cresce por aprendiz/curso. `parseProfileIds`
  valida uuid + capa em 50 na borda. Testes:
  `tests/integration/admin-member-detail.test.ts`.
- **`GET /members/admin/members/:userId/tool-usage[?profileIds=<csv>]` (08/2026)** → USO das
  ferramentas por aprendiz da FAMÍLIA (cartões da ficha; 1 chamada por família):
  `pensa {projects, projectsCompleted, lastActivityAt}` (projetos e marcos funcionais) · `pinta`/`estudio`/`molda`
  {drawings|creations, deliveries, lastActivityAt}` (o `molda.deliveries`, entregas de bloco `molda`,
  desde 29/11/2026) (creations VIVAS E CONFIRMADAS — predicado do
  `creations_usage_idx`: `deleted_at is null AND storage_ref is not null` — e **nega somente a
  identidade exata** da biblioteca (tool+itemId+kind; 27/08). Um kind reservado isolado continua
  contando como desenho e como atividade. A fonte das três constantes e do classificador é
  `@sistemazero/core/creations`; `src/domain/creations/palette-library.ts` só re-exporta o contrato
  ao domínio — + studio_submissions
  com o kind AUTORITATIVO do BLOCO, inner join) · `clube {posts, comments, lastActivityAt}` e
  `mural {published, plays, lastPublishedAt}` via **hub S2S best-effort**
  (`HubGateway.listActivityByAuthors` → `POST /hub/internal/activity-by-authors`, HMAC direto,
  NUNCA no gateway) — hub fora → `clube`/`mural` = **null** (≠ zero; a rota NUNCA 500a).
  `GetMemberToolUsageService` + port read-model `tool-usage-repository.port.ts`
  (`DrizzleToolUsageRepository`, GROUP BY em lote, nunca N+1). Gateway:
  `members-admin-member-tool-usage` (staff+, 120/min). ⚠️ O SQL do join de kind e o predicado de
  criações vivem só aqui — `tests/db/tool-usage-sql.test.ts` os roda contra Postgres real (o fake
  espelha em JS; foi esse teste que pegou o `storage_ref` faltando no drizzle).
- **Ficha 360 do aluno (LEITURA, 06/2026):** 4 rotas read-only por APRENDIZ (o `:userId` é o
  aprendiz — a CONTA no adulto, o PERFIL no kids; o painel chama 1× por aprendiz). Reusam
  repos/serviços existentes; nenhuma toca dados.
  • `GET …/:userId/gamification?audience=adult|kids` → reusa `GetGamificationService`
    (XP/nível/streak/badges/coins); `withRanking:false` + `privileged:false` (a ficha mostra o
    estado REAL, sem passe de equipe). `audience` ausente → `adult`.
  • `GET …/:userId/activity?limit&offset` → `GetMemberActivityService` mescla 4 fontes keyadas por
    `userId` (lesson_progress=acesso, lesson_completions=conclusão, quiz_attempts, studio_submissions),
    ordena por data desc e pagina (`{items, hasMore}`). Cada fonte traz `offset+limit+1` linhas
    (join de bloco/aula/curso p/ título); a entrega é discriminada como `studio_submission` ou
    `pinta_submission` pelo kind autoritativo do bloco; a mescla/fatia é em memória.
  • `GET …/:userId/certificates` → `ListMemberCertificatesService` (inclui revogados).
  • `GET …/:userId/ratings` → `ListMemberRatingsService` (classificações dadas; join `courses`).
  Novos métodos de repo: `CertificateRepository.listByUser`, `CourseRatingRepository.listByUser`
  (+ `MemberCourseRating`), `QuizAttemptRepository.listRecentByUser`,
  `StudioSubmissionRepository.listRecentByUser`, `ProgressRepository.listRecentCompletions`,
  `VideoPositionRepository.listRecentAccessed`. Views em `mappers/admin-views.ts`.
- **Analytics de aprendizado (LEITURA, 06/2026):** `GET /members/admin/analytics/courses`
  (overview: por curso não-rascunho → `publishedLessons`, `started` [concluiu ≥1 aula publicada],
  `completed` [concluiu TODAS], `completionRate`) e `GET …/analytics/courses/:courseId` (funil por
  aula na ordem do curso: conclusões distintas por aula → detecta o gargalo). `GetCourseAnalyticsService`
  + `AnalyticsRepository`/`DrizzleAnalyticsRepository` (tudo derivado de `lesson_completions` ×
  `lessons` publicadas — SEM tocar matrícula/chave-mestra; `completed` via subquery `done >= total`).
  O funil usa `startedAndCompletedForCourse(courseId)` (filtrado por courseId, índice-friendly — NÃO
  recomputa os agregados GLOBAIS de todos os cursos) e, como o overview, **exclui curso rascunho**
  (`ne(status,'draft')`; funil de draft/inexistente → `{started:0, completed:0, lessons:[]}`).
  Staff+ no gateway. A LÓGICA é testada via fake (`InMemoryAnalyticsRepository`).
- `POST /members/admin/entitlements` (body `{mode:'offer',offerRef}` | `{mode:'course',courseRef}`
  | `{mode:'all_courses'}`, + `userId`, `expiresAt?`) → concessão MANUAL. Reusa o agregado
  (`sourceKind:'manual'`, `sourceId:'manual'`, key `manual:${userId}:${productId}`; curso usa
  `productId=course.id`; `all_courses` usa o uuid-sentinela `MANUAL_ALL_COURSES_PRODUCT_ID`
  (nil uuid) — grants de chave-mestra via OFERTA usam o productId real do produto "acesso
  total" do catálogo), NÃO o motor de webhook. Idempotente; re-conceder ATIVA devolve a
  existente; revogada/expirada → 409 (use estender). `GrantManualEntitlementService`.
- `PATCH /members/admin/entitlements/:id` (body `{action:'revoke'|'expire'|'extend', expiresAt?}`)
  → carrega por id, aplica a transição no agregado, persiste com concorrência otimista
  (conflito → 409). **`extend` numa REVOGADA reativa** (`reactivate`: status→active,
  revokedAt→null, validade = a enviada) — é o caminho "use estender" documentado acima;
  o `extendTo` do ciclo de assinatura segue NUNCA ressuscitando `revoked`.
  `ManageEntitlementService`. Erros novos: `ENTITLEMENT_CONFLICT`→409,
  `OFFER_NOT_FOUND`→404. Oferta resolvida sem itens no grant manual → 400.
- **`DELETE /members/admin/users/:id/data[?profileIds=<csv>]` (purga, endurecida em
  19/08/2026):** parte da
  EXCLUSÃO de usuário pelo painel — purga TODOS os dados do aprendiz numa transação
  (`PurgeUserDataService` + `DrizzleUserDataPurgeRepository`): entitlements/lesson_completions/
  lesson_progress/quiz_attempts/course_ratings/xp_events/user_badges/coin_events/avatar_inventory/
  mission_claims/room_inventory (por `user_id IN (conta, ...perfis)`) + studio_submissions/
  gamification_profiles/avatar_configs/league_membership/room_state/certificates_issued (por
  `user_id IN (...)` **OU** `account_id = conta` — cobre os dados kids dos perfis), incluindo o
  índice `creations`. Antes dos DELETEs, sob os mesmos advisory locks das reservas, grava
  `account_deletion_fences` (novas reservas falham) e `creation_cleanup_jobs` (retry durável da
  limpeza R2 pós-TTL); cerca e job sobrevivem à purga. NÃO toca
  conteúdo (cursos/aulas) nem `processed_webhooks`. Idempotente; sucesso → **204**. Gateway:
  `members-admin-user-purge` (DELETE, `roles:['superadmin']`). O painel chama ANTES de apagar a
  identidade no auth. O worker consome por `POST /members/internal/creation-cleanups/{claim,
  :id/complete,:id/fail}` via gateway HMAC; claim usa lease + `FOR UPDATE SKIP LOCKED`.
- **Multiplayer na exclusão (MP-55, 24/12/2026):** as três exclusões chamam o serviço de salas
  (`MultiplayerSubjectPurge`, `infrastructure/gateways/multiplayer-subject-purge-http.gateway.ts`,
  contrato `@sistemazero/core/multiplayer/subject-purge`) com o MESMO endereço e token do aviso
  imediato (`MULTIPLAYER_REVOCATION_URL`/`_TOKEN`; sem URL = ambiente sem Multiplayer, nada é
  chamado). A purga legada chama ANTES dos DELETEs (conta + perfis; falhou → 503
  `MULTIPLAYER_PURGE_UNAVAILABLE`, nada apagado aqui); a `finalize` repete. Os pares V2 (adulto:
  só a conta, as crianças NÃO entram) e da criança (só o perfil) chamam DEPOIS da purga daqui
  (fora da janela de 2 s do propósito): falhou, o recibo não sai e o Auth repete o par (a purga
  daqui devolve o recibo gravado). Teste: `tests/unit/multiplayer-subject-purge.test.ts`.

**Autoria de conteúdo** (`interfaces/http/routes/content.routes.ts`, prefixo `/members/admin`,
coexiste com `admin.routes`). Porta de escrita SEPARADA (`ContentAdminRepository` +
`DrizzleContentAdminRepository`) do `CourseRepository` (leitura do aluno); o fake in-memory
implementa as DUAS sobre os mesmos arrays. 5 serviços (`content-admin/content-admin.service.ts`):
`CourseAdminService`/`Module…`/`Lesson…`/`Block…`/`AttachmentAdminService`. Endpoints:
- Cursos: `GET /courses` (lista, qualquer status), `POST /courses`, `GET /courses/:id` (ÁRVORE
  = curso + módulos + aulas), `PATCH/DELETE /courses/:id`. `delete` poda `lesson_completions`.
  **`POST /courses/:courseId/clone` (08/2026 — clonar p/ a OUTRA plataforma, SEM migration):**
  body `{audience: 'adult'|'kids', slug?, title?}` → `CourseAdminService.clone` +
  `ContentAdminRepository.cloneCourseTree` copia numa transação ÚNICA a árvore inteira (módulos/
  aulas/blocos [com `contentRevision`]/anexos, sortOrders preservados; anexos apontam para os
  MESMOS storageRefs do R2 — nada é apagado por cascade do clone). O clone é um FORK independente:
  nasce `draft`, `audience` = destino, `careerSlot: null` (ela etiqueta depois),
  `sequentialLock`/`videoBeforeActivity`/`level`/`track` copiados, `metadata.clonedFrom = <slug de origem>`
  (a `CourseView` devolve `clonedFrom` — badge no painel), `is_published` das aulas copiado (o
  draft do curso segura a visibilidade). NÃO copia dados de aluno (completions/ratings/
  submissions/threads). Slug default = `<slug>-adulto|-kids`; colisão → 409 `DUPLICATE_SLUG`.
  Clonar p/ **adult** remove `metadata.studioUnlockBlocks` (currículo do Estúdio é conceito
  kids); p/ kids preserva. Decisão da usuária (24/08): clone em vez de audiência "ambas" — o
  enum `course_audience` é compartilhado por ~15 colunas (NUNCA adicionar 'both') e um curso
  fora da jornada "não vale a pena pro Kids". ⚠️ A rota usa `:courseId` (não `:id`): o Elysia
  exige o MESMO nome de param quando o segmento tem filhos (`/courses/:courseId/modules`).
  A transação revalida versão e audiência da origem antes de copiar; mudança concorrente devolve
  `409 CONCURRENCY_CONFLICT`, impedindo clone de snapshot diferente do que o serviço validou.
  Testes: `tests/integration/clone-course.test.ts`. Gateway: coberto por
  `members-admin-courses-write`.
- Módulos: `POST /courses/:courseId/modules`, `PATCH/DELETE /modules/:id`,
  `POST /courses/:courseId/modules/reorder`.
- Aulas: `POST /modules/:moduleId/lessons`, `PATCH/DELETE /lessons/:id`,
  `GET /lessons/:id/content` (blocos + anexos, p/ o editor), `POST /modules/:moduleId/lessons/reorder`.
- Blocos: `POST /lessons/:lessonId/blocks`, `PATCH/DELETE /blocks/:id`, `…/blocks/reorder`.
  Conteúdo = **união discriminada por `kind`** (DTO TypeBox `LessonBlockContentSchema`).
  **Quiz é validado semanticamente** na escrita (`validateQuizAuthoring`, 06/2026):
  ids únicos, ≥2 alternativas/questão, ≥1 correta e toda correta ∈ alternativas → 400;
  quiz SEM questões segue aceito (rascunho do builder). **`sandbox` do embed é
  allowlist** (`allow-scripts|forms|modals|popups|pointer-lock|downloads|presentation|
  orientation-lock`) — `allow-same-origin`/top-navigation → 400 (srcDoc na origin do
  community = XSS). `sortOrder` dos creates é `max+1` DENTRO do INSERT (+RETURNING).
- Anexos: `POST /lessons/:lessonId/attachments`, `PATCH/DELETE /attachments/:id`, `…/attachments/reorder`.

Slug duplicado (curso global, aula por curso) → 23505 → `DUPLICATE_SLUG`(409). Reordenar exige os
ids EXATOS dos filhos atuais (senão 400). Cursos têm `version` (concorrência otimista): o
`PATCH /members/admin/courses/:id` DEVE enviar a versão recebida no curso; versão ausente ou
desatualizada → `CONCURRENCY_CONFLICT` (409), sem sobrescrever a edição concorrente.
Módulos/aulas/blocos/anexos não têm version. Erros novos: `CONTENT_NOT_FOUND`→404,
`DUPLICATE_SLUG`→409, `CONCURRENCY_CONFLICT`→409.

**Publicação por aula** (`lessons.is_published`, migration `0003`): `LessonBody` aceita
`isPublished` opcional — **ausente → `false`** (aula nova nasce RASCUNHO; aulas pré-existentes
foram backfilled `true` pelo default do DDL). Guard: criar/publicar curso com `status:'published'`
exige **≥1 aula publicada** → `NO_PUBLISHED_LESSON`(409) — e o invariante vale **pelo avesso**
(06/2026): despublicar/excluir a ÚLTIMA aula publicada, ou excluir o módulo com as últimas,
num curso `published` → 409 (`countPublishedLessons` com `excludeLessonId/excludeModuleId`).
**Vitrine do curso-base (24/07):** o PATCH que TRANSICIONA um curso kids para
`published`+`careerSlot=1` sem aula publicada com bloco de Estúdio `showcase.enabled` →
**409 `NO_SHOWCASE_BLOCK`** (`NoShowcaseBlockError`; reusa `listCourseIdsWithShowcaseBlock`) —
fecha a armadilha "aluno nunca qualifica o slot e a etapa trava". SÓ na transição (curso JÁ
preso segue editável — rollout pré-career_slot); ⚠️ o caminho INVERSO (remover a vitrine de
curso-base publicado) é desguardado DE PROPÓSITO — o aviso ⚠️ "Sem vitrine" da listagem cobre
a detecção (follow-up se doer). Testes em `tests/integration/content.test.ts` (describe
"vitrine do curso-base", 6 casos).
Visão do ALUNO filtra rascunhos em tudo: outline (`findOutline(..., {publishedOnly:true})`),
GET da aula/complete/posição de vídeo/quiz-attempt → 404 em aula rascunho, e o progresso usa
numerador E denominador sobre publicadas (`countCompletedPublished*` × `countPublishedLessons*`
— conclusão de aula DEPOIS despublicada não conta/infla; o detalhe deriva ambos do outline).
O ADMIN vê tudo (árvore com rascunhos; `countLessons`/`countCompleted` cruas no member-detail).

## Conversas com o professor (canal de retorno — fatia 07/2026)

O aluno sempre falou com o professor (entrega do Estúdio, publicação no Mural, "avisar
professor") mas **nada voltava**. Este é o canal de VOLTA: UMA **conversa** (`teacher_threads`)
entre a EQUIPE e um aluno, com turnos (`teacher_messages`) `teacher`/`student`, ancorada num
CONTEXTO — `studio_submission` (a Entrega), `mural_publication` (moderação do Mural) ou
`general` (recado solto). `TeacherThreadsService` (application/teacher-threads) reusa o MESMO
repo para o aluno, o professor e o webhook do Mural.

- **Tabela À PARTE de `studio_submissions`** (migration `0039`): o upsert da entrega ("último
  vence") sobrescreve o projeto a cada reenvio — a conversa em tabela própria SOBREVIVE.
  `context_ref` é **snapshot SEM FK** (blockId / threadId do hub / null no geral) → a conversa
  sobrevive a apagar o bloco/curso/post (como certificados/xp_events). `title`/`course_id`/
  `lesson_id` denormalizados renderizam mesmo sem a origem.
- **Dedup por contexto**: entrega/Mural = 1 conversa por `(user_id, context_type, context_ref)`
  (índice ÚNICO PARCIAL `WHERE context_type <> 'general'`; `general` fica FORA porque NULL é
  distinto no UNIQUE do Postgres → cada recado geral é sua própria conversa). `ensureThread`
  serializa a criação concorrente por advisory lock (padrão do submit do Estúdio).
- **Não-lido por WATERMARK** (`student_last_read_at`/`teacher_last_read_at`), não flag por
  mensagem. Aluno: há mensagem `teacher` após o watermark do aluno; professor: há mensagem
  `student` após o watermark do professor. `appendMessage` toca `last_message_at` E marca o
  lado do AUTOR como lido na MESMA transação. O resumo da caixa vem de 2 queries + merge em JS
  (subquery-correlata-no-SELECT do drizzle NÃO correlacionava contra o Postgres real).
- **Rotas do ALUNO** (`members.routes`, JWT + `x-internal-token`, `?audience`): `GET
  /members/teacher-threads` (caixa), `GET …/unread-count` (badge do sino — vem ANTES de `:id`),
  `GET …/:id`, `POST …/:id/messages` (responder), `POST …/:id/read`. O aluno só RESPONDE a
  conversas SUAS (posse + vitrine conferidas → **404 sem vazar**); INICIAR é do professor/sistema.
- **Rotas do PROFESSOR** (`admin.routes`, `requireAdmin`): `GET /members/admin/teacher-threads`
  (filtros audience/context/course/unread + **`userIds` csv, 24/07** — uuids válidos teto 20 via
  `parseUserIds`, casa `user_id` OU `account_id`: accountId pega a família, profileId estreita),
  `GET …/by-context` (`?userId&contextType&contextRef` —
  o viewer da Entrega abre a conversa direto; `{thread:null}` = ainda não há; vem ANTES de `:id`),
  **`GET …/unread-count`** (badge da Sala do Professor — count POR STAFF sobre o MESMO EXISTS do
  `unreadForStaff`; estática ANTES de `:id`), **`POST …/read-all`** (marca TODAS as não-lidas
  lidas p/ ESTE staff; escopo opcional audience/context/courseId; devolve `{updated}`; watermark
  = `last_message_at` da própria thread — mensagem nova volta a contar; 24/07),
  `POST /members/admin/teacher-threads` (ABRIR/continuar por CONTEXTO — `studio_submission` exige
  `blockId`; `general` sem ref; o Mural entra por webhook), `GET …/:id`, `POST …/:id/messages`,
  `POST …/:id/read`. O `author_name` = nome do professor (header do gateway; vazio → a UI kids
  mostra "Professor(a)"). A fila GLOBAL de entregas (`GET /members/admin/studio-submissions`)
  também aceita **`userIds` csv** (mesma semântica user_id OR account_id; 24/07).
- **Webhook do Mural** `POST /members/webhooks/mural-message` (hub→members, HMAC + dedupe
  obrigatório por `x-delivery-id`, canal `mural-message`): a equipe escondeu/recusou um jogo COM motivo → mensagem
  `teacher` numa conversa `mural_publication`. `context_ref` = id do tópico no HUB (**texto, NÃO
  uuid**). **Idempotente** por id determinístico do turno (`deterministicSourceId(namespace,
  deliveryId)` + `onConflictDoNothing`) — retry da mesma entrega não duplica o recado (o
  `appendMessage` não é naturalmente idempotente). Falha → NÃO marca a entrega (retry).
- **Texto CRU**: o members guarda o corpo cru; o front/BFF sanitiza (`renderUgcMarkdown`
  restrito). Cap 1000 chars (coluna + DTO). Segregado por `audience` em TODA query do aluno.

## Convenções

- `verbatimModuleSyntax: true` → `import type` para tipos. Imports relativos sem extensão.
- **Não anote** `: Elysia` no retorno das factories de rota.
- Erros de domínio estendem `DomainError` (do core); mapeamento → HTTP no `error-handler`
  (ACCESS_DENIED→403, COURSE/LESSON_NOT_FOUND→404, VALIDATION_ERROR→400).
- DTOs de entrada (webhooks) em **TypeBox**. Saída via mappers (`Date`→ISO).
- Concorrência otimista na matrícula (`version` + `UPDATE … WHERE version = ?`).
- **Sem FK cross-schema**: `user_id`/`product_id`/`offer_id`/`subscription_id` são snapshots.

## Banco (schema `members`)

1 Postgres compartilhado (`sistemazero`, Docker porta **5433**), schema próprio via
`pgSchema('members')` + `schemaFilter:['members']`. **Journal próprio**
(`migrations: { table: 'members_migrations' }`) — NÃO compartilhe `__drizzle_migrations`
entre pacotes (a dedupe por `created_at` pularia migrations). A migration faz
`CREATE SCHEMA "members"`. Tabelas: `courses`, `modules`, `lessons`, `lesson_blocks`,
`lesson_attachments`, `entitlements`, `lesson_completions`, `lesson_progress` (posição
de vídeo/last-accessed — migration `0001`), `quiz_attempts` (histórico de quiz —
migration `0002`), `course_ratings` (classificação do curso, UNIQUE user+course —
migration `0004`), `processed_webhooks`, `studio_submissions` (entrega do Estúdio,
migrations `0013`/`0016`/`0026` — `0026` add `account_id` = conta responsável da entrega),
`certificates_issued` (certificado de conclusão, UNIQUE
user+course + serial — migration `0025`) e a **gamificação**: `gamification_profiles`/`xp_events`/
`user_badges` (`0009`–`0015`), `coin_events` (Zappy Coins, `0018`), `avatar_configs`
(`0019` + `photo_url` no `0023`)/`avatar_inventory` (`0019`), `room_state`/`room_inventory`
(`0020`), `mission_claims` (`0021`) e `league_membership` (ligas, `0022`), o **Pensa**
(`0126`–`0128`, substituição funcional): `pensa_projects`/`pensa_project_revisions`/
`pensa_plan_drafts`/`pensa_mission_progress`/`pensa_project_messages`/`pensa_execution_events` (ver §Pensa), e as **conversas com o professor**
(`0039`): `teacher_threads`/`teacher_messages` (ver §Conversas com o professor).

## Sentry (monitoramento de erros)

`@sentry/bun`, ligado por `SENTRY_DSN` (ausente = no-op; projeto **`sistema-zero-members`**
na org `informach-nucleo-de-aprendizag`, us.sentry.io). Espelha o padrão do payments/auth
(3 camadas, `infrastructure/observability/sentry.ts`):
1. **Espelho de logs** (`withSentryMirror`, no composition-root): TODO log ERROR vira
   evento (fingerprint = nome do evento; contexto = extras) — cobre `grant.offer_empty`/
   `retention.cleanup.failed` etc. `MIRROR_SKIP` evita duplicar o que já é capturado
   como exceção.
2. **`captureException` no error-handler** (500 `unhandled.error`) — evento canônico com stack.
3. **Process handlers/boot** (`index.ts`): init no TOPO (após `loadEnv`), captureException +
   `flushSentry()` no shutdown. `release` = `RAILWAY_GIT_COMMIT_SHA`, `sendDefaultPii: false`
   (PII-free — userId em vez de e-mail nos logs), `tracesSampleRate: 0` (só erros).

## Deploy (Railway)

Serviço próprio no projeto `sistema-zero` via **`packages/members/railway.json`** (config-as-code:
Dockerfile `oven/bun:1` com build context = RAIZ do repo, watchPatterns members/core/pinta/lockfile,
healthcheck **`/readyz`**). `preDeployCommand` roda **`db:migrate` APENAS** — diferente do catalog
(`db:deploy` = migrate+seed). O seed de exemplo do No Comando da IA foi removido em 23/10/2026;
o curso real é autorado pelo painel admin. **SEM domínio público por design** — members só é alcançado pelo gateway
e recebe webhooks re-assinados por ele via private networking (`members.railway.internal:3004`).

Envs de prod: `NODE_ENV=production` (liga os refines fail-closed), `PORT=3004`,
`DATABASE_URL=${{Postgres.DATABASE_URL}}`, `GATEWAY_HMAC_SECRET` (= o do gateway; obrigatório
SEMPRE — boot falha sem ele), `INTERNAL_API_TOKEN` (= `MEMBERS_INTERNAL_TOKEN` do gateway;
obrigatório em prod), `CATALOG_INTERNAL_TOKEN` (= `INTERNAL_API_TOKEN` do catalog =
`CATALOG_INTERNAL_TOKEN` do gateway — 1 token, 3 hosts; obrigatório em prod) e
**`CATALOG_BASE_URL=http://catalog.railway.internal:3003`** (default `localhost:3003`; em
**produção o boot FALHA** se ainda apontar p/ localhost — refine 06/2026, antes quebrava só o
grant em runtime) e `SENTRY_DSN` (projeto
`sistema-zero-members` — ver §Sentry). **`HUB_BASE_URL`** (opcional; ex.:
`http://hub.railway.internal:3010`) liga a notificação ao hub no grant (best-effort, assina
com o `GATEWAY_HMAC_SECRET`; ausente = não notifica, o TTL do hub cobre; em prod, se setado,
NÃO pode ser localhost — refine) + `HUB_REQUEST_TIMEOUT_MS` (default 4s).
**`AVATAR_PHOTO_URL_PREFIXES`** (csv de prefixos aceitos no `PUT /members/avatar/photo` —
**OBRIGATÓRIA em produção**, refine 24/07: a foto é renderizada p/ outras crianças; setar a base
pública do R2 de cada ambiente, ex. prod `https://cdn.sistemazero.com.br/` · staging = base
pública do bucket `testes`; fora da allowlist → 400 `AVATAR_INVALID`). Opcional:
`MAX_STUDIO_BODY_BYTES` (default 2 MB — teto
de corpo das rotas de Estúdio; ver §Conceito 6) e `DATABASE_SSL` (default `false`; `true` →
`ssl:'require'` se o Postgres passar a exigir TLS — hoje rede privada sem TLS). No GATEWAY:
`MEMBERS_URL=http://members.railway.internal:3004` + `MEMBERS_INTERNAL_TOKEN`. Ler tokens dos
irmãos com `railway variables --kv`.

## Pendente (fatias seguintes)

- ~~Upload de assets~~ **resolvido fora daqui**: o painel admin sobe p/ R2/Vimeo (`/api/media/*`)
  e a autoria do members segue guardando só URLs (sem storage próprio — por design).
- Feature de comunidade (fórum/feed) — hoje só modelada como kind/accessType.
- ~~Concessão p/ comprador RECORRENTE~~ **RESOLVIDA**: o funil usa `POST /auth/internal/ensure-buyer`
  (create-or-get por e-mail → SEMPRE devolve `userId`) antes do grant.
- Drip/`fulfillment.release`; "acesso até o fim do período" no cancelamento (hoje corta na hora).
- **Estorno → revogação automática** (hoje estornar no payments e revogar a matrícula são 2 passos
  manuais separados no admin — gap vs Hotmart/Kajabi) e **reconciliação de combo alterado**
  (adicionar curso a combo já vendido não re-concede; a chave-mestra cobre o caso "todos os cursos").
- `course_progress` materializado; fan-out direto payments→members (hoje passa pelo funil).
- ~~`metadata.salesPageUrl` editável pelo admin~~ **RESOLVIDO 06/2026**: campo "Página de
  vendas (URL)" no form de curso do painel (ver `GET /members/catalog` acima).
- Visualização das classificações do curso (listagem no admin e/ou média de estrelas no
  catálogo) — esta fatia SÓ coleta/guarda (`course_ratings`), decisão do usuário 04/06/2026.

## `tests/db` — o banco é COMPARTILHADO entre os arquivos

Os testes de `tests/db` rodam contra Postgres real e **se auto-pulam** (`describe.skipIf`) quando não
há banco. Duas armadilhas que custaram caro em 15/08/2026:

1. 🚨 **O CI rodava UM único arquivo** (`bun test tests/db/studio-unlock-eligibility.test.ts`), então
   os outros 10 — justamente os documentados como *"o único teste que alcança este SQL"*, porque o
   fake in-memory reimplementa a consulta em JS — **nunca rodaram lá**. Pulavam em silêncio no `bun
   test` geral e o passo verde parecia cobri-los. Hoje o `ci.yml` roda a **pasta inteira**, como o
   fiscal sempre fez. Arquivo novo em `tests/db` entra sozinho; não há lista a manter.
2. ⚠️⚠️ **Cada arquivo escreve o DDL de que precisa, e com `TEST_DATABASE_URL` (o caso do CI) todos
   compartilham UM banco.** `create table if not exists` é "quem chega primeiro vence": se outro
   arquivo criou a tabela com menos colunas, o seu `create` vira no-op e a tabela fica capenga —
   e **a ordem dos arquivos não é contrato**. Duas regras:
   - toda coluna usada precisa estar no `create table` **e** num `alter table … add column if not
     exists` (com `default` quando for `not null`, senão falha em tabela já populada);
   - `truncate` de tabela referenciada por FK precisa de **`cascade`**, porque a tabela que
     referencia pode ter sido criada por outro arquivo.

   Foi assim que `user-data-purge` × `teacher-thread.repository` quebrava conforme a ordem, em três
   camadas: FK no truncate, `teacher_threads` sem `audience`/`context_type`, e o bloco aditivo de
   `teacher_messages` pela metade. **Valide num banco NOVO** (`createdb` + `TEST_DATABASE_URL`), nas
   duas ordens — no banco de dev local as tabelas já existem completas e tudo passa por acidente.

## Checklist antes de finalizar

- [ ] `bun run typecheck` limpo · `bun test` verde (sandbox off) · `bun run check` limpo.
- [ ] Sem `any` novo fora de testes; entradas validadas (TypeBox/Zod).
- [ ] Mudou schema? Gerou a migration (`db:generate`) e commitou.
- [ ] Mudou contrato de rota/webhook/config? Atualizou este `CLAUDE.md`.

## Zappy do Studio (08/2026)

- Migration `0054_studio_zappy`: conversas privadas por `user_id + project_id`, mensagens
  idempotentes e fontes/trechos da base didática. O ciclo de retenção apaga conversas com
  `expires_at` vencido; o purge integral da conta também as remove.
- Rotas do aluno: `/members/zappy/history`, `/questions`, `/feedback` e
  `/knowledge/search`. Toda rota revalida `estudio-completo`; a busca deriva no servidor os
  cursos kids adquiridos e as aulas publicadas/liberadas.
- Rotas internas de autoria: `/members/admin/zappy/knowledge/*` e `/zappy/metrics`.
  Fontes aceitas: VTT, texto rico e PDF marcado como caderno do aluno; o snapshot do projeto
  nunca é persistido.
- A busca devolve também o `courseSlug` autoritativo. O relatório considera a aula pendente se
  qualquer vídeo estiver sem VTT pronto; a janela de métricas é semiaberta `[from, to)` e usa
  comparadores tipados (`gte`/`lt`) para ambos os timestamps.

### Lote "Zappy mais inteligente" (08/2026) — SEM migration

`zappy_messages.outcome`/`scope` são varchar sem CHECK e o resto vive no jsonb `response`, então
nada de DDL. Três mudanças de contrato:

- **`reserveQuestion` devolve `recentMessages`** (últimos 6 turnos da conversa) no MESMO SELECT
  que já rodava — é a memória de 3 pares do member-shell, a custo ZERO de roundtrip. O campo é
  OPCIONAL no consumidor (tolera members antigo durante o skew de deploy).
- **`outcome:'rejected'`** (resposta reprovada pela validação → fallback gentil) entra no DTO do
  `PUT …/response`, no `StoredResponseJson` (junto com `rejection` e `suggestions` — sem eles o
  histórico/replay perderia os chips) e vira um bucket próprio em `metrics()`.
- **`GET /members/admin/zappy/questions`** (staff+, paginada, `?month=&filter=all|rejected|error|
  not-useful&limit&offset`) → `{items: [{question, answerText, rejection?, outcome, useful,
  createdAt}], total}`. ⚠️ **SEM `userId`/`projectId` de propósito** (decisão da usuária: mostrar
  só o que falhou, sem identificar a criança ou o projeto) — as perguntas já são PII-redigidas na
  gravação, então a listagem é dado de produto, não de aluno. `listFailedQuestions` no port/repo.

A busca da base didática (`zappy-knowledge.repository.ts`) passou a juntar os termos com `or`
antes do `websearch_to_tsquery` — o `ts_rank` vira rank-merge natural em vez do AND implícito,
que devolvia zero aula sempre que a criança escrevia uma frase inteira.

## Evolução da Jornada do Criador — 07/09/2026

Contrato e implantação: `../../docs/plans/2026-09-07-creator-journey-evolution.md` e
`../../docs/plans/creator-journey-rollout.md`. A política de ferramentas/próxima ação
vive em `@sistemazero/core/journey`; os oito ranks e 49 posições permanecem.

- `GetMyCourse` inclui ID, marcos permanentes e `showcaseLessonId` alcançável.
- Autoria impede perder a última atividade publicada de vitrine nos cursos obrigatórios;
  alterações de bloco/aula/módulo tomam o lock do curso na mesma transação.
- `award` congela concessões de blocos junto ao marco; leitura ainda concilia o legado.
- Missões Kids filtram DEPOIS da atribuição, por ferramenta liberada e eventos de conteúdo
  ainda possíveis nos cursos acessíveis. Aulas em breve e barreiras sequenciais são excluídas;
  eventos já premiados não viram novas oportunidades. Prêmios completos/recebidos permanecem.
- Pensa usa missões de arte com destination=molda e slots model/texture/sky. Handoff,
  vínculos e conclusão revalidam a pessoa responsável, ferramentas atuais e criação salva.

## Sessão e tentativa de cena

O members não confia no que o player diz ter visto: ele rejoga os comandos da cena com o motor do
core e avalia a tentativa pelo que ELE guardou (`learning.service.ts`). ⭐⭐ Player e servidor rodam o
MESMO motor, e a funcionalidade nasce na PRIMEIRA versão (decisão da dona, 17/09/2026): não há marcador
de versão das regras, flag de compatibilidade nem tolerância a player anterior — a única precaução é a
ORDEM de deploy (members antes de kids e community), em
[`docs/aulas-interativas-legado/raio-x-implantacao.md`](../../docs/aulas-interativas-legado/raio-x-implantacao.md),
e só lá.

- ⚠️⚠️ **A cena abre no CASO do professor também aqui** (`sceneStartOf` usa `sceneStart` do core, a
  mesma régua do player). A versão montada à mão esquecia o `setup`, e o servidor rejogava a
  experimentação no mundo de fábrica enquanto a criança via o caso (Dia 1 do Desafio: concluía na
  tela e gravava `passed:false`). Trava: `tests/integration/learning-scene-setup.test.ts` (todo bloco
  com caso dos manifestos v6 abre igual no servidor e no player).
- **O segmento** chega achatado nas respostas (`readSceneSegment`) e é validado ANTES de aplicar: a
  demonstração só aceita `isDemonstrationCommand`, a experimentação só `isExperimentCommand`. Comando
  que a cena não aceita é pedido mal formado (400). O mesmo `segmentId` reenviado devolve o que já foi gravado
  (`segmentHash`); hash diferente, ou `baseSequence` que não é a guardada, é 409 `LEARNING_CONFLICT`
  (duas abas, pedido fora de ordem).
- ⚠️⚠️ **A linha guardada que NÃO hidrata vale como sessão INEXISTENTE** (17/09/2026): a cena recomeça
  limpa e a gravação nova substitui a linha, presa por `expectedExperienceSequence` à sequência que ESTE
  pedido leu. Antes ela era conflito (`saved && !guardado` → 409), e isso trancava o bloco para sempre:
  recarregar não adiantava, a linha continuava no banco e reimportar o mesmo manifesto não muda a revisão.
  O conflito de VERDADE (sessão válida de outra aba) continua 409. Trava:
  `tests/integration/learning-scene-sessao-ilegivel.test.ts`.
- ⚠️⚠️ **O `advance` da criança pede no máximo 1 s e 30 quadros** (`SESSION_LIMITS.advanceSeconds` e
  `advanceFrames`, no `isExperimentCommand` do core): com o relógio de quadro fixo, um segmento hostil
  de 100 × 30 s custava ~0,25 s de CPU por requisição na `spawn`. O caso e o roteiro do professor
  seguem com `SCENE_LIMITS`.
- ⚠️⚠️ **A tentativa usa a sessão do SERVIDOR e a resposta da CRIANÇA.** `sceneSequence`,
  `sceneSessionId` e `sceneSegmentId` do corpo têm de bater com o guardado (senão 409), e o avaliador
  recebe as respostas guardadas com, por cima, só `checkpoint` e `prediction` do corpo. Trocar o objeto
  inteiro jogava fora a escolha da pergunta anexa, e nenhuma cena com pergunta fecharia. ⚠️ A lista é
  explícita: aceitar tudo o que vier do corpo devolveria ao cliente o poder de reescrever a sessão.

## O DTO das cenas (`learning.dtos.ts`)

A borda é a porta de entrada, não o juiz: quem decide se uma ação vale NESTA cena, se o caso é legal ou
se o `revealOn` é meta da cena é o core na publicação (`isSceneAction`, `isSceneSetup`,
`isInteractiveBlock`). O contrato entre os dois está em `tests/unit/learning-dto-conformance.test.ts`: a
borda TEM de aceitar tudo o que o domínio aceita, e o que ela deixa passar e o domínio recusa fica
listado ali.

- ⚠️ **Limites e listas vêm do core, nunca literais**: `SCENE_LIMITS`, `SCENE_PORTS`, `SETUP_LIMITS`,
  `SCENE_IDS`, `MAP_TILES`, `MIRROR_MODES`, `SYMMETRY_PIECES`, `SHEET_CROP_WIDTHS`, `MESH_LEVELS`,
  `SCENE_FIGURES`. Já houve três cópias da mesma regra (motor, editor e DTO) e elas divergiram. O
  `place` usa `addressX`/`addressY` (a maior tela de um caso, 800 × 480), e não `placeX`/`placeY`.
- ⚠️ **Ação que entra ou SAI do core mexe no `SceneActionSchema` no mesmo commit.** A ficha `panel` da
  `once-vs-always`, por exemplo, precisa atravessar tanto a ação quanto as uniões `id`/`kind` do preset no
  `SceneSetupSchema`. Porta nova entra sozinha (`SCENE_PORTS`); tipo ou ficha nova não. Sem isso o members
  recusa a gravação do player ou a importação do manifesto novo, e é por isso que o members sobe antes do
  kids (ordem no `raio-x-implantacao.md`).
- ⚠️⚠️ **Campo que o `normalize` do Elysia apagaria fica DECLARADO**, porque numa rota de corpo tipado o
  campo não declarado some em silêncio (o bloco salva e o campo nunca mais existe): `figure` do elenco
  (`SceneActorSchema`); `revealOn` e o `shows` de cada escolha da previsão (schema PRÓPRIO, não o
  `Choices` da pergunta); e o `setup` inteiro também na demonstração, com `goals`, para quem recusa a
  missão ser o `isSceneSetup(..., { goals: false })` com a mensagem certa. Hoje nenhuma rota tipa o
  corpo com o `InteractiveBlockSchema` (importação `t.Unknown()`, rascunho com propriedade a mais,
  publicação por `safeParse`): a declaração guarda o dia em que uma tipar, e o teste mede por uma rota
  tipada de verdade (o `Check` aceita propriedade a mais e não prova nada).

## Aulas por seções (09/2026)

`lesson_structures` organiza os blocos existentes da aula. Progresso e tentativas são por perfil, conta, bloco e revisão; gabaritos nunca entram na view do aluno. Conclusão exige atividades essenciais e entregas, mantendo jornada e quizzes. Experimentos não produzem entregas. Importação é transacional em rascunhos, com prévia e controle de concorrência. `mode: preserve` continua sendo o padrão. ⭐⭐ **Desde 07/10/2026 o manifesto manda no que ele criou nos DOIS modos:** bloco omitido cujo id é de importação (`isImportedLearningId`, o formato versão 5 do `importedLearningId`) sai do rascunho, inclusive vídeo já vinculado (a prévia o nomeia como "Vídeo vinculado (Vimeo N) · Seção"; o vídeo segue no Vimeo e o publicado só muda ao publicar). Isso revogou a proteção de 06/10 que recusava aposentar vídeo vinculado e mantinha no fechamento os blocos de importações anteriores: o Dia 2 do Desafio importado sobre o Dia 1 deixava o vídeo do Dia 1 grudado na última parte. A diferença entre os modos é só o bloco criado à mão no Admin (id versão 4): `preserve` o recoloca no fim da última seção, `replace` o remove. As seções vêm sempre inteiras do manifesto, então `removedSections` é informado nos dois modos. `retireBlockKeys` virou só o rótulo da prévia (a chave em vez do tipo). Trava: `tests/integration/manifest-reimport-source-of-truth.test.ts`. Nos dois modos, chaves mantidas preservam IDs; o `initialProject` do Estúdio vem sempre do manifesto, sem alterar entregas ou rascunhos dos alunos, e a versão publicada não muda. Mídias pendentes impedem publicação. As migrations 0078–0080 acrescentam o modelo, removem a antiga prática e agrupam aulas legadas em uma seção sem mudar IDs. A migration histórica 0076 permanece aplicada.

## Assistir ao vídeo antes da atividade (03/10/2026, migration `0099`)

A opção por curso `courses.video_before_activity` vem desligada por padrão. Quando ligada,
em qualquer faixa, o painel de jogo, experiência ou editor aguarda 95% do vídeo da parte.
A conclusão das partes com vídeo obrigatório usa o mesmo percentual, independentemente da opção.

- **O members só guarda e entrega.** Não há checagem no servidor: é guia de interface, e a régua
  da tranca mora no member-shell (`lib/video-gate.ts`). Nenhuma rota recusa nada por causa dela.
- Molde do `sequential_lock`: `CourseBody.videoBeforeActivity` opcional — ausente no CREATE →
  `false`; no UPDATE **PRESERVA** a atual; o `courseFields` da rota copia o campo (sem isso o
  Elysia o derruba calado); o clone leva a opção junto. `CourseView.videoBeforeActivity`.
- **O que chega à aula:** `LessonDetailView.videoBeforeActivity = course.videoBeforeActivity &&
  !privileged` (`get-lesson.service.ts`): a EQUIPE nunca vê a tranca (o "Ver como aluno" confere
  a aula inteira). O campo é opcional no espelho do member-shell, então app novo tolera members
  antigo.
- **Ordem de deploy: members antes do admin** — o members antigo NÃO recusa o campo novo: o
  `normalize` do Elysia o DESCARTA calado (medido no full review). Com o admin na frente, a
  autora marcaria a caixa, leria "Curso atualizado." e nada seria guardado.
- O SQL das três escritas (`createCourse`, `cloneCourseTree`, `updateCourse`) só é alcançado em
  `tests/db/journey-readiness.test.ts` ("a opção vídeo antes da atividade…"): o fake copia o
  objeto inteiro e por isso o teste de integração não pegaria uma linha esquecida no Drizzle.
- Testes: `tests/integration/video-before-activity.test.ts` (create/PATCH preserva/clone/aluno ×
  equipe × opção desligada). DDL à mão dos `tests/db` ganhou a coluna (`add column if not exists`).

## Materiais complementares (19/09/2026, migrations `0090` e `0091`)

O kind **`materials`** — o 14º — e o FIM do `support_block_ids`. O que era um LUGAR fora das
seções (em posição fixa no pé de toda seção, e cuja ordem NUNCA chegava ao aluno) virou um bloco
com uma lista ordenada de itens: `file`, `image`, `text`, `link` e `video`. Decisão da dona:
substituir na raiz, sem compatibilidade.

- **`validateLessonSections` ficou mais simples:** todo bloco pertence a UMA seção, ponto. A
  checagem "atividade obrigatória no apoio" saiu junto com o lugar. O bloco não entra em
  `isCompletionGatingBlock` por si: somente arquivos explicitamente selecionados em
  `SectionCompletion.materialItems` exigem download para avançar.
- A seleção por item é cumulativa com vídeo a 95%. A evidência do arquivo nasce após a rota do
  BFF preparar a entrega válida (incluindo marca d'água), passa pela rota HMAC exclusiva do
  `member-shell` e é salva em `lesson_block_progress.answers.downloadedMaterialItemIds` sob lock
  de perfil e revisão. O POST genérico de progresso não aceita bloco `materials`.
- ⚠️⚠️ **O item de arquivo guarda `attachmentId`, nunca a URL.** Quem preenche rótulo, tipo e
  tamanho é o `toLessonDetailView`, lendo `lesson_attachments`; o `storageRef` continua sem sair do
  servidor e o download segue pela rota de anexo, que é quem aplica a marca d'água. O
  `LessonBlockContentSchema` do DTO **não declara** `fileType`/`sizeBytes` de propósito — o
  `normalize` do Elysia os descarta, então eles nunca envelhecem gravados no banco. Item cujo anexo
  foi apagado SOME da projeção, e o `inspect` do rascunho NOMEIA o bloco antes de publicar.
- ⚠️⚠️ **As duas migrations sobem em RELEASES SEPARADAS.** A `0090` acrescenta o valor do enum e
  faz o backfill (cada id de `support_block_ids` vai para o fim da última seção, dentro do jsonb
  `sections`) e **deixa a coluna viva**; a `0091` a derruba. **A `0091` foi retirada do journal e
  dos artefatos desta primeira release para não ser aplicada junto com a `0090` em produção.**
  Seus artefatos originais estão recuperáveis no commit `77195b9f` e só devem voltar ao journal
  na segunda release, após o Members novo estar estável em produção. O `getStructure` do código ANTIGO lê
  essa coluna em TODA carga de aula, e durante a troca de pods os dois códigos convivem — derrubar
  junto quebraria a leitura de aula na janela do deploy (mesma classe do incidente de 03/08).
- ⚠️ A `0090` muda a `revision` da estrutura das aulas afetadas. Isso é correto e não perde
  progresso: a conclusão de seção é reavaliada a cada leitura a partir de `completion.blockIds`
  (que o backfill não toca) e volta a ser gravada sozinha.
- **`bun run materials:backfill`** (`--dry-run` por padrão, `-- --apply` para valer) cria, em cada
  aula PUBLICADA com anexo e sem bloco de materiais, um "Materiais da aula" no fim da última seção
  com um item por anexo. Sem ele, os anexos das aulas que já existem sumiriam da tela junto com o
  card do pé — o arquivo continuaria íntegro no R2, só invisível. É idempotente (aula que já tem
  bloco de materiais é pulada) e só mexe no PUBLICADO; aula sem seção é NOMEADA no log e sai com
  código 1, em vez de ganhar uma seção inventada.

**Ordem de implantação:** migration `0090` → members → gateway → admin/community/kids →
`materials:backfill --apply` → `drafts:rebase-revisions` se necessário → (release seguinte)
migration `0091`. Procedimento completo: `docs/runbooks/promocao-producao-aulas-2026-09-19.md`.

**Reconciliação das revisões de rascunho após a primeira release (19/09/2026):** retirar
`supportBlockIds` do código também mudou o hash do publicado; não depende do DROP físico da `0091`.
Rascunhos abertos antes da mudança
continuavam com o hash antigo e `draft/publish` respondia 409, mesmo sem outra aba. Rode
`bun run drafts:rebase-revisions` para conferir e `bun run drafts:rebase-revisions -- --apply`
para atualizar somente as linhas cujo hash antigo confere exatamente com o publicado atual
mais o campo removido vazio. Não mexe no documento nem na revisão de edição; hash inesperado
é conflito real ou caso para análise individual e não sofre rebase automático. Repita o dry-run:
o esperado é zero pendentes e zero conflitos.

## Trazer a versão publicada de volta para o rascunho (18/09/2026, migration `0089`)

O rascunho (`lesson_drafts.document`) e o publicado (`lesson_blocks`/`lesson_structures`) sempre
foram documentos separados — apagar um bloco no percurso da edição nunca tocou a aula no ar —, mas
faltava o caminho de volta: quem apagava sem querer só tinha como refazer à mão.

- **A regra é PURA e mora no core**: `restoreFromPublished(rascunho, publicado, ids | 'all')`
  (`@sistemazero/core/learning`). O servidor decide com ela e o painel do admin a espelha só para
  MOSTRAR o que vai mudar. `'all'` devolve o publicado inteiro; com a lista, cada peça (bloco ou
  material) volta sozinha: para a seção e a posição de onde saiu, para o fim da ÚLTIMA seção se a
  de origem não existir mais (não há mais lugar fora das seções), e o vínculo da seção (critério,
  oficina) só volta quando o rascunho ainda não tem um — a autora pode ter escrito outro depois.
- **Rotas** (admin, `learning.routes.ts`): `GET /members/admin/lessons/:id/draft/published` (o
  publicado no formato do rascunho — a MESMA conversão que nasce um rascunho do zero,
  `initialDocument`), `POST …/draft/restore-published` `{expectedRevision, operationId, ids?}` e
  `POST …/draft/undo-restore`. **Gateway:** os dois POST caem na
  `members-admin-lesson-draft-publication` (`:action`, já com audit); o GET tem entrada PRÓPRIA
  (`members-admin-lesson-draft-published`) porque o matcher exige o número EXATO de segmentos.
- **Migration `0089`**: `lesson_drafts.previous_document` (o "Desfazer"). Uma coluna só — a data
  do guardado seria redundante com o `updated_at` da própria linha, que é o da restauração.
  ⚠️ **O desfazer vale só até a PRÓXIMA alteração**: o `write` grava a coluna na restauração e a
  LIMPA em qualquer outra operação (change/replace/publish/unpublish/import).
  Desfazer horas depois devolveria um documento velho por cima de trabalho novo — o acidente que
  esta rede existe para consertar. `LessonDraft.canUndoRestore` é o que a UI lê.
- ⚠️ A restauração ALINHA `publishedRevision` ao snapshot atual (como publish/unpublish). Sem
  isso o rascunho restaurado nasceria "em conflito" e o publish seguinte falharia.
- ⚠️⚠️ **O limite real da rede**: o `publish` ARQUIVA (`archivedAt`) o que não está no documento e
  a leitura do publicado usa a view `active_lesson_blocks` — depois de publicar o rascunho
  quebrado, o bloco apagado não volta mais por aqui. (Uma "lixeira da aula" lendo `archived_at`
  resolveria esse caso; fora do escopo por ora.) A UI do admin diz isso no painel.
- Testes: `tests/integration/lesson-draft-restore.test.ts` (7 casos HTTP sobre o fake) e, contra
  Postgres REAL, dois casos em `tests/db/lesson-draft-cases.ts` — as colunas novas e o UPDATE que
  as grava e limpa só existem lá (o fake os reimplementa em JS).

## "Como fazer": a biblioteca de ajuda do Kids (26/09/2026, migration `0097`)

- **Tipo do tutorial (16/12/2026, Mesa da família, lote 6):** `kind?: 'passo_a_passo' |
  'pergunta'` no documento (core `HELP_TUTORIAL_KINDS`), no JSON do rascunho/publicado, sem coluna
  e sem migration. `HelpDocumentSchema` declara o campo (sem isso o `normalize` apagaria). A lista
  publicada (`HelpTutorialEntry.kind`) e o resumo do admin sempre trazem o tipo, com
  `helpTutorialKindOf` (ausente = `passo_a_passo`). Vale para o Kids e o adulto. Testes: o último
  caso de `tests/integration/help.test.ts` e o segundo de `tests/db/help.repository.test.ts`.

⭐⭐ Tutoriais curtos por tarefa, FORA dos cursos: `members.help_collections` e
`members.help_tutorials` (`src/domain/help`, `application/help/help.service.ts`,
`infrastructure/persistence/drizzle/help.repository.ts`, `interfaces/http/routes/help.routes.ts`).
O modelo é separado de `lessons` de propósito: guardar como aula puxaria XP, contagem de aulas,
trava de matrícula e a reconciliação do Zappy. Regras de documento, busca e validação moram no
core (`@sistemazero/core/help`), e o `publish` roda o MESMO `validateHelpTutorial` que o admin
mostra na revisão.

- **Leitura da criança** em `/members/help` (`GET /collections`, `GET /tutorials`,
  `GET /tutorials/:slug`): só o PUBLICADO, para qualquer conta ativa com JWT, sem
  `CheckAccessService`. Ler nunca toca progresso, XP nem entitlements. O gateway limita a 120/min.
- **Admin** em `/members/admin/help` (`requireAdmin`): coleções (CRUD, `PUT /collections/order`,
  archive/restore, ⚠️ arquivar coleção com tutorial publicado → 409 `HELP_COLLECTION_IN_USE`) e
  tutoriais (`GET|POST /tutorials`, `GET /tutorials/export`, `POST /tutorials/import` ANTES de
  `:id`, `GET|PATCH /tutorials/:id`, `POST /tutorials/:id/publish|unpublish|archive`).
  ⚠️ **Todo write leva `expectedRevision`**: defasado → 409 `HELP_TUTORIAL_CONFLICT` com
  `details.currentRevision` (o serviço relê a revisão atual antes de responder). Publicar com
  documento inválido → 400 `HELP_TUTORIAL_INVALID` com `details.issues`.
- **Rascunho × publicado** são duas colunas JSON na mesma linha. `publish` copia `draft` →
  `published` e grava `published_search_text` (`buildHelpSearchText`), que alimenta o índice GIN
  `help_tutorials_fts_idx` (`to_tsvector('portuguese', …)`, escrito à mão na `0097`) e a lista
  da criança (`searchText` pré-achatado, a busca é no cliente). CHECK
  `help_tutorials_published_pair`: `status='published'` ⇔ `published IS NOT NULL`.
- **Import/export** (`HelpImportBody`): upsert por SLUG, coleções antes dos tutoriais, e SÓ no
  rascunho (`upsertDraftsBySlug`) — nada é publicado pelo import; `rejected[]` nomeia o que não
  entrou. O lote inicial e o formato estão em `docs/como-fazer/`.
- ⚠️ `HelpDocumentSchema` declara TODO campo do documento (`additionalProperties: false`): o
  `normalize` do Elysia apaga campo não declarado, e um campo novo no core sem espelho aqui some
  em silêncio no PATCH.
- **Zappy**: `ZappyKnowledgeService.search` devolve `[...hitsDeAula, ...hitsDeTutorial]`
  (`HELP_HITS_MAX = 3`, best-effort, SEM gate de matrícula: o tutorial é de todo mundo). O hit é
  `{ kind: 'help-tutorial', slug, title, collectionTitle, content }` (`buildHelpZappyText`, ≤ 1500
  chars) e a resposta guardada ganhou `helpReferences?: [{ slug, title }]` (DTO + repositório).
  `zappy_knowledge_sources` NÃO foi tocada (FK em aula, índice único, reconciliação).
- **Links de aula**: o item `link` do bloco `materials` aceita `/como-fazer/<slug>`
  (`LESSON_LINK_URL_PATTERN`); o member-shell abre em nova aba com `?voltar=<aula>`.
- Testes: `tests/unit/help.service.test.ts`, `tests/integration/help.test.ts`,
  `tests/db/help.repository.test.ts` (skipIf sem Postgres), fakes em `tests/fakes/help-in-memory.ts`.
- ⚠️⚠️ **`tests/db`: NUNCA `await expect(repo.x()).rejects.toBeInstanceOf(...)` com o driver
  `postgres`** (full review 26/09/2026): o servidor devolve o 23505 e fica em `ClientRead`
  esperando um `Sync` que o driver não manda; o teste morre no timeout com `CONNECTION_DESTROYED`.
  A MESMA chamada num try/catch (`lanca()` em `help.repository.test.ts`) ou num `bun -e` lança o
  erro de domínio em 12 ms. Medido com `pg_stat_activity`. `rejects.toThrow` TAMBÉM trava
  (23/11/2026, `pinta-palette-writes.test.ts`: conexão `idle in transaction` logo após o `begin`,
  Bun 1.3.11 + postgres 3.4.9); capture o erro com try/catch (`failure()` ali, `rejection()` em
  `pinta-causal.test.ts`).
- **Regras que o full review fechou (26/09/2026):** o `PATCH` recusa slug reservado/inválido
  (400) e **slug de tutorial PUBLICADO (409 `HELP_SLUG_LOCKED`)**: `/como-fazer/<slug>` é contrato
  de URL das aulas e do `helpReferences` do Zappy; despublique para trocar. O `export` NÃO leva
  arquivados (coleção arquivada nasceria ativa no destino). O `import` valida o lote inteiro antes
  de gravar coleção alguma, recusa slug repetido no lote, coleção arquivada/inexistente e tutorial
  arquivado (`rejected[]` nomeia o motivo), e 23505 dentro da transação vira 409. A busca do
  Zappy é SÓ tsquery (o `OR ilike` anulava o GIN). A data do `HelpTutorialEntry` é a do
  PUBLICADO. ⚠️ Pende: corrida arquivar-coleção × publicar (check-then-act sem lock) e
  `helpReferences` guardadas em respostas antigas do Zappy apontando para tutorial despublicado.

## Composição administrativa da jornada Kids (19/10/2026)

composition-root compõe KidsJourneyConfigurationService sobre o mesmo DrizzleKidsJourneyRepository dos leitores/admissão; server monta kidsJourneyRoutes. GET nunca cria seed nem converte initializing em published. As sete rotas exatas usam token interno e guard canônico de equipe ativa; preparação/advance/publicação exigem conta própria admin/superadmin sem perfil/contexto/impersonação. Gateway e BFF têm allowlists concretas. A persistência conserva CAS, baseline, cursor e auditoria próprios; a composição não implementa motor paralelo nem altera licença, matrícula ou paleta curricular. Focados do servidor composto e regressão Adult passaram; tipos e integração gateway→Members/SQL operacional seguem nos recibos do lote, sem presumir deploy.

## Renovação paga com atraso (24/10/2026)

O grant S2S aceita `subscription.billingPeriod` com início/fim ISO canônicos. Valida o
período e sua coerência com `intervalMonths` antes de consultar catálogo ou persistir.
A validade usa o fim confirmado mais a carência existente; `grantedAt` mantém o instante
financeiro. Extensão nunca reduz validade já maior nem ressuscita acesso revogado.
Sem esse campo, o contrato anterior continua para compras e eventos históricos.
Na liberação, Members e Funnel precisam aceitar esse contrato ANTES do Payments emitir
`cycleAccess` ou `payment.subscription_period_confirmed`.

## Repertório dos desafios alterados, C01c (30/10/2026)

`ArquipelagoObjectivesService.analisar` deriva requisitos com `blocosACompletar`: compara
conteúdo, multiplicidade, ordem e área, incluindo contêineres cujo corpo foi completado.
Não usar só diferença de tipos: um laço vazio já pede repertório quando a pessoa o completa.
Apoio intacto, IDs e apresentação do editor não contam. `data`, campos e estado extra contam.
Travessia iterativa limitada pelo leitor do Estúdio e pelos limites de JSON; ciclos e IDs
duplicados continuam recusados. Tipos desconhecidos no inicial ou gabarito geram problema
impeditivo, não apenas uma lista informativa. Sem alteração de contrato ou persistência.
Testes em `arquipelago-blocos-a-completar`, `arquipelago-objectives.service` e
`arquipelago-repertorio-local`. O último confere o relatório editorial de 108 entradas,
sem importar Members no jogo ou nos contratos.

## Posse compartilhada da galeria, L04 (30/10/2026)

`ArquipelagoInventoryRepository` usa `room_inventory`, perfil/público e a transação
`spendCoinsInTransaction` da loja. Trava da conta antes da carteira. Preço e identidade
compatível vêm do contrato puro `posse-da-galeria.ts`; nenhuma importação do jogo.
GET `/internal/arquipelago/galeria` e POST `/galeria/compras` usam o token de MOEDAS,
nunca o token de leitura. Preço e privilégio público não entram no corpo do navegador.
A compra atômica e a posse preexistente impedem débito repetido entre os dois destinos.

Adoção é somente operacional, sem rota: `scripts/adopt-arquipelago-gallery.ts`, arquivo
versionado exportado pelo serviço do jogo e SHA conferido. Confronta o débito histórico
e a identidade; gratuita exige compra paga e identidade confiável. A migration gerada
0142 acrescenta `arquipelago_gallery_adoption` (evento de valor zero). Sem moeda/XP novo.
Ver `docs/operations/arquipelago-galeria-unica.md` antes do corte: pausar e drenar compras
NOS DOIS destinos, adotar, conferir e só depois reabrir. Testes de banco em
`tests/db/arquipelago-inventory.test.ts`, somente URL local `kids_journey_*`.

## Fase1: controles parentais com autorização atual (em integração)

`ParentControlsService` consulta `/auth/internal/guardian-authorization` em toda leitura/gravação parental. `manage_consents` permite administrar preferências; uso diário exige `read_progress`. O SID parental é obrigatório; papel da equipe, suporte, matrícula antiga e pagador não substituem guarda. Falha/recibo expirado ou fora do usuário/SID/perfil/permissão responde indisponibilidade, sem fallback. IDs são canônicos antes de consultar, conferir ou persistir.

`parent_controls` pertence ao perfil, sem proprietário financeiro. A migration183 apenas torna a coluna histórica account_id opcional durante a transição; novas gravações não a preenchem nem a mudam. A purga não seleciona controles por esse campo. updated_by identifica o autor de cada alteração. As chaves são preferências operacionais, **não são aceite nem revogação de consentimento**: profile_consent_decisions no Auth continua a fonte canônica, com negativas vigentes e retirada pelo próprio autor. Uma chave ligada não pode substituir a consulta da finalidade na política de execução P1-03, ainda em construção. Não liberar convites/novas ofertas antes dessa integração.

Qualificação local do recorte: unidade7/23, transporte4/13, HTTP12/40, uso8/29, migraçãoSQL4/10, regressão de concessões com migração18312/47 e access-check13/36+5/8. Tipos globais/build/E2E continuam no GitHub. Publicar o consumidor apenas depois de comprovar a API Auth aditiva implantada; o rollout coordenado existente inicia Members antes de Auth. Não altera essa ordem nem equivale a concluir P1-02/03/18.

## Entrega de componentes comprados (P1-05, 01/12/2026)

Guia: `docs/implantacao/fase-1/checkout-entrega.md`. DI em `src/commerce.composition.ts`; serviço
`src/application/commerce/fulfill-purchased-components.service.ts`; leitura
`purchase-source.reader.ts`; rotas `POST /members/internal/commerce/{fulfillments,profile-selections}`
só com token interno e `x-consumer-id: funnel`, recusando `x-auth-*`.

- Transação, recibo durável, seleção em lote e cobertura financiada: ver a nota da coordenação no
  topo deste arquivo e `ajustes-entrega-comercial.md`, que prevalecem sobre este resumo.
- Uma fonte `purchase` estável por (pedido, componente), com versão = geração. O Funnel só envia uma
  geração depois que as anteriores do componente foram concluídas; um 409/422 aqui vira
  `needs_review` lá, sem nova tentativa.
- Perfil extra vira fonte própria, com os recursos do plano principal e capacidade
  `additionalProfiles`. Perfil extra sobre licença já existente responde `needs_review` (P1-06).
- Oficina responde `awaiting_dependency` (P1-16) sem gravar nada.
- Escolha tardia de perfis aloca na versão atual da fonte, até a capacidade, sem cobrança. A
  autoridade do responsável (`manage_family`) é da P1-02 e fica na porta do Funnel.
- Provas: `tests/db/commerce-fulfillment.test.ts` e `tests/commerce-fulfillment-routes.test.ts`. O
  script `tests/support/serve-members-for-p105.ts` sobe o Members completo para o probe do Funnel.

## Bolsas próprias do Sistema Zero (P1-09, 02/12/2026)

Guia: `docs/implantacao/fase-1/bolsas.md`. Módulo próprio: `domain/scholarships`,
`application/scholarships` (serviço e ciclo), `scholarship.repository.ts`,
`routes/scholarship.routes.ts` e `scholarships.composition.ts` (ganchos de 1 a 2 linhas no
`composition-root`, no `server.ts` e no mapa de erros). Migration 0203.

- A aprovação é uma transação só: orçamento com `FOR UPDATE`, reserva única por concessão e
  período, `applyAccessSourceInTransaction` (fonte `scholarship`, id = id da concessão) e
  `allocateProfileInSource`. Nunca use `entitlements`, o grant-manual nem o prefixo
  `scholarship:`: esse prefixo é o presente de indicação do Referrals e vira `gift`.
- Quem indicou não aprova nem recusa (serviço e `CHECK` no banco). Revogação é `commercial_end`
  e devolve ao orçamento só períodos não iniciados. O término natural não revoga a fonte.
- A família vem do Auth (`/auth/internal/legacy-family-bridge`, cliente
  `scholarship-family-directory-http.gateway.ts`); a equipe é atestada pela finalidade
  `access_rights_admin`. Sem Auth configurado, indicar, aprovar e a leitura da família dão 503.
- Justificativa e motivos só em `scholarship_award_notes` e na rota `/restricted`; logs só com ids.
- Provas: `tests/db/scholarships.test.ts` (Postgres real, `ACCESS_RIGHTS_TEST_DATABASE_URL`),
  `tests/proposta/p1-09.test.ts`, `tests/scholarship-routes.test.ts` e
  `tests/scholarship-family-directory-contract.test.ts` (rota real do Auth).
- `tests/db/journal-historical-lineage.test.ts` deriva a cadeia pendente do journal: migration nova
  não quebra mais essa prova.


## Complemento da revisão das sugestões — FAM76/77/78/81 (05/12/2026)

Leituras parentais conservam o JWT e o orçamento originais até a guarda final, na mesma transação
RR. Writers verificam constraints diferidas antes dessa guarda; uma recusa final reverte também
sugestão e ledger. Listas de sugestões são paginadas20 por padrão, cursor `(created_at,id)` UTC6
vinculado ao perfil; não retornar um prefixo de200 como se fosse a lista inteira. A continuação
acompanha a varredura bruta, mesmo com página filtrada vazia. Progresso e última tentativa são
consultados por atividade da página, sem o prefixo global de50 tentativas. Sem nova DDL além da0254
já recebida. As provas SQL usam Auth controlado e não constituem integração Auth implantada.


## Duplas: leitura parental e prova real da fonte (FAM88,05/12/2026)

`SharedLearningService.listForGuardian` recebe a expiração original do Gateway e cria a capacidade
`read_progress` antes do RPC Auth. Sessões, participantes e títulos são lidos na mesma RR por
`inGuardianRead`, com Tx/beforeSql repassados, incluindo a verificação após TX. Não descartar
validUntil nem usar o executor global na projeção. O probe `tests/integration/activity-guardian-auth-postgres.test.ts`
usa dois GUIDs e Auth/Login/JWT/Gateway/Members reais (password hasher sintético do helper),
com concessões explícitas e sem R2, pagamento ou Study infantil. Ele usa só as variáveis
ACCESS_RIGHTS_TEST_DATABASE_URL/ACCESS_RIGHTS_TEST_REQUIRED já existentes e integra os gates SQL.
O limite50 da lista de duplas está em correção FAM89; não tratá-lo como quota do produto.


## Duplas paginadas (FAM89,05/12/2026)

Os readers sharedSessionsForProfile/sharedSessionsOf devolvem páginas limitadas20+sentinela,
com UTC6 direto do SQL e desempate porID. Finalidade e perfil são conferidos antes da leitura.
Pai mantém todo histórico; criança conserva filtro de participação atual. Não repor o prefixo50
nem hidratar por executor global: mesmaTX/beforeSql/cap original88. Home não transmite outro
array cru de duplas; mine é a lista própria. As provas51 são criadas pelaAPI em banco GUID.


## Demonstração adulta: continuidade e remoção privada (05/12/2026)

Owner adulto e perfil beneficiário são distintos no workStart (0256). Usar a
projeção WorkContinuity nativa; não fabricar origem, nem registrar demo pelo
recordStart genérico. Nova associação começa agora. Novo grant do perfil já
admitido conta pela fonte factual, sem exigir clique adicional.

0257 exige corte explícito de emissão e permissão antes do PUT. Members não
possui credenciais R2. Limpeza V5 só confirma após ACK privado completo; V2/legado
reusam seus workers. Exclusão seletiva inclui aviso/ledgers, preservando criança
com UUID igual e compra. Não remover o bloqueio de namespace ou a ordem
account→quota→source para resolver concorrência. Guia:
docs/implantacao/fase-1/demonstracoes-adultas.md.


## Fachada adulta nominal sobre o store legado (revisão115,05/12/2026)

CurrentOwnedLessonService e currentOwnedLessonCreationStore usam fonte Auth atual e
as tabelas/keys/CAS/quota existentes, sem corte canonical. Operação/tool/bloco seguem
objeto nominal; SQL conserva janela original, constraints immediate e clock DB antes
COMMIT. Read/list não adotam histórico. Cercas JWT cobrem sujeito adulto mesmo sem
query/audiencekids; Pinta S2S exige sujeito learner e ticketKids, sem inferência por UUID.
Prova Authreal3/21 e PG4/16 são separadas dos dublês de codecs; dados staging47sem
binding continuam hold. Política V1 não é30/90adultlesson: não representar novo acesso
com grant FREE/child fictício. Nova fonte comercial continua dependente dessa entrega.

## Suporte na área da criança (08/12/2026)

`interfaces/http/learning-storage-request.ts` aceita a sessão `kids.support` (ator do suporte em
leitura) como a do aluno e exige que o Auth devolva o escopo com `verifiedActor.supportCaseId`
igual à própria sessão; qualquer outra sessão de suporte segue recusada. Ela só chega por GET (o
Gateway barra o resto) e o Auth só a autoriza a `read`. Desenho:
`docs/propostas/sistema-zero-familia-2026-12-03/suporte-na-crianca-2026-12-08.md`.


## Objetivos semânticos: consumidor privado de namespaces Python (10/12, isolado)

`application/studio/python-objective-namespace.service.ts` compõe o serviço de fontes
com a curadoria S2S do SDK original. Está na branch de objetivos, sem composição nas
rotas públicas e sem ativação. Não é um avaliador: devolve candidatos de declaração.

Exige compilador ativo com `python-public-namespace-v1`, captura lote/relatório e
confere o digest contra o comprovante vivo. Cada aluno/inicial/solução conserva
SDK/revisão próprios; o contexto conjunto vincula o lote e o comprovante de fontes.
Imports alcançados pedem inventário incremental; arquivos próprios não são enviados
nem executados no curador. Pastas namespace exigem prova da precedência SDK.

O consumidor usa `resolve(id, paths)`, guarda o resultado completo, depois
`attest(results)`, e SEMPRE `retire()` em finally. O digest não é autorização. A
atestação verifica o mapeamento efetivo e as sessões atuais, sob a mesma exclusão de
novas consultas; expansão aposenta mapeamentos anteriores do snapshot. Cancelar ou
retirar acesso invalida uso, mas não impede limpar. Retirada aguarda a operação
pendente; ACK de limpeza perdido pode ser repetido sem reautorizar acesso.

Limites:32 imports únicos por snapshot,1024 consultas/retornos, quotas Core e RPC
existentes. Várias capturas podem ser necessárias; não ativar nem anunciar ganho de
desempenho antes de consolidar arranques e medir o fluxo completo. Caminhos de
objetos/sprites, injeções tardias, matching/fluxos, julgamento/destinos e migração
permanecem no plano `docs/superpowers/plans/2026-12-06-objetivos-semanticos.md`.
QA pesada só no GitHub. Testes novos no arquivo `python-objective-source-analysis`;
as provas de semântica Python/SDK real são separadas dos dublês de transporte.


Reuso exato no mesmo consumidor (10/12, alavanca isolada): `capturePool` é local a
`analyze` e usa o requestSha256 verificado do pedido SDK inteiro, incluindo contexto,
curador, alvo completo e imports ordenados. Não compartilhar por pin/revisão só,
nem entre análises/contas. Na reutilização, atestar novamente e reconferir acesso.

Imports e mapeamentos continuam POR ID. A expansão invalida resultados só do ID
que avançou; irmãos podem conservar a captura anterior imutável. Não retirar esse
lease enquanto outro ID o usa. O pool guarda no máximo `batch.inputs.length` capturas
(até3), incluindo ociosas; evictar a mais antiga SEM consumidores, confirmar retirada
e só então admitir outra. Toda captura bem-sucedida já destruiu o sandbox: cache é
inventário/comprovante, nunca kernel aquecido. `retire` inclui também ociosas e pode
repetir ACK perdido; não remover cercas para viabilizar cache.

Baseline/benchmark de SDK real e limites da medição estão no plano e QA. Continua
sem rotas/ativação; ganho no cenário de3 alvos idênticos não é o tempo público de
verificar um projeto nem prova da meta15s. Amostras e golden rodam só no GitHub.


Sondas privadas do namespace (10/12, candidata isolada): `resolve` aceita receita
opcional `projectValue`/`projectFunctionReturns` por consulta. Receitas têm só ID/
argumentos, nunca respostas esperadas ou endereços fornecidos. O metadata conferido
DO SDK ORIGINAL precisa declarar `python-project-module-probes-v1`; a capacidade do
compilador não supre o projeto legado. Falta dessa prova é erro técnico e acontece
antes de iniciar curadoria fria. Cache de metadata é local ao lease e por pin completo.

`resolveSymbols([{symbol,probe?}])` usa os grafos já verificados dos modelos privados
para resolver papéis file-local e consultar o nome/storage efetivo do learner.
Faz uma projeção e um preparo em lote, não duas travessias por objetivo. Papel,
lookupIndex e alvo entram no mesmo digest das sondas. Ambiguidade, papel ausente,
import sem origem comprovada ou duas instâncias do módulo não usam nome do modelo
como fallback. O chamador continua obrigado a atestar e retirar em finally.

`prepareStudioPythonNamespaceProbes` confere snapshot/deployment uma vez por lote
e usa trace O(path) para provar cada dono do endereço. Copiar um escalar entre
módulos exige ler a cópia, não sua declaração de origem. Não importa módulos para
observar. Caminhos por SDK/objetos/namespace seguem pendentes. Arquivos renomeados usam
o mapeador privado descrito abaixo. Sonda preparada não é execução nem aprovação pedagógica.


Imports na resolução privada (10/12, isolado): `resolveSymbols` aceita papel
`import` para valor/função explicitamente ligado no módulo. Projeta as referências
com seus próprios SDKs; compara a origem canônica efetivamente curada (inclusive
aliases de exportação do SDK) ou o papel da declaração própria. Observa o storage
do learner, inclusive cópia de função importada. Não desempatar pelo nome do modelo,
pelo mesmo valor escalar ou por importação nova. API diferente, origem opaca e
múltiplos aliases candidatos são indisponibilidade técnica.

`NamespaceResult.sdkDependencies` sela inputId+recibo de cada referência realmente
usada. Atestação exige que esses recibos ainda sejam os atuais; expansão posterior
da solução invalida o resultado derivado mesmo se learner/irmão conservarem seus
leases. O digest continua sem valor de autorização; acesso/recibos atuais e finally
retire permanecem obrigatórios. O metadata do SDK de execução é conferido antes
de curadoria fria quando há receita. Arquivos/módulos/símbolos são indexados uma
vez por lote; evitar matriz objetivo×binding ou scans por prefixo. Os limites de
1024 consultas/candidatos e2 dependências privadas são explícitos.

O storage exige correspondência por papel entre arquivos, conforme o mapeador
descrito abaixo. Importado pode vir de outro módulo próprio; caminhos físicos
podem ser diferentes. Não cobre module como valor final, star/nomes implícitos
sem binding comprovado, objetos/sprites ou injeções tardias. Não ativar como grader.


## Identidade de arquivos dos objetivos Python (10/12, candidata isolada)

`resolveSymbols` relaciona arquivos pelo `prepareStudioPythonFileRoles`. O entrypoint
vem da configuração imutável de cada snapshot; sua correspondência dispensa curar
os SDKs das referências. Para outro arquivo, a demanda explícita de namespace
carrega projeções verificadas dos três inputs e usa os imports já alcançados.
`namespaceProjections` é privado ao lease, vinculado ao recibo do SDK, invalidado
na troca de captura e limpo na retirada. Não serializar funções/projeções em DTO.

O mapeador propõe correspondências em rodadas com bijeção. Assinaturas independentes
da grafia separam dependências distintas; uma única dependência pode ser candidata
mesmo com outro algoritmo. Isso não aprova comportamento. Filename, ordem da fonte
e arquivos não importados não desempatam a identidade. Empate/instância duplicada
ou papel sem prova são falha técnica. Modelos e projetos conservam paths, bytes,
revisões e configurações originais; a normalização só existe no resolvedor privado.

Imports e papéis de declaração usam os mesmos arquivos lógicos. O storage final
continua o arquivo REAL do learner: uma cópia importada é observada nela. Os SDKs
de referência usados para identificar arquivos entram em `sdkDependencies`; expansão
posterior invalida o resultado derivado. O SDK do learner também deve continuar o
mesmo entre projeção e emissão. Não atualizar um digest sem refazer a identidade.

Cobertura: entrypoint e dependências renomeados, cadeia/ciclo, vizinhos de assinaturas
distintas, empate apesar de filename igual e arquivo antigo não alcançado. Não cobre
reorganização arbitrária de funções entre arquivos, módulos/objetos como valor final,
nomes implícitos/star sem binding, injeções tardias ou julgamento em todos os destinos.
Continuam a atestação atual e `retire()` em finally, sem rotas públicas/ativação.


Imports canônicos nas assinaturas (10/12): `resolveSymbols` fornece o callback de
origens ao resolvedor de símbolos. Namespace ainda ausente gera demanda explícita;
o consumidor prepara as projeções autorizadas, limpa os caches e tenta o mesmo
caminho com a prova. Não há reentrada no mecanismo nominal. Quando uma assinatura
usa imports, as referências podem exigir capturas SDK adicionais; manter o gate de
medição/consolidação antes de ativar. O caminho sem imports conserva a raiz pela
configuração, sem iniciar curadoria extra para essa correspondência.

O cache de origens é local à resolução e por input. Preserva cada ocorrência de
import e separa identidade da declaração do storage da cópia. As dependências de
recibos atuais continuam seladas. Alias igual ao nome de módulo SDK não o torna SDK:
a origem deve confirmar se ele é SDK ou arquivo próprio. SDK alterado antes de um
import não ganha origem antiga. Conceitos/fluxos, bindings implícitos/star, objetos
e integração do julgamento ainda pendentes; nenhuma nova rota pública ou ativação.


Caminhos privados de membros (10/12): `resolveMemberPaths` recebe de1 a1024
caminhos de2 a32 segmentos e receitas sem respostas esperadas. Copia os dados
antes de aguardar, prepara namespaces autorizados, deduplica declarações finais
e usa `resolveSymbols` em lotes de até1024 (máximo2048 referências distintas).
Revalida os recibos depois de eventual descoberta SDK, prepara os papéis de
arquivos e usa o resolvedor puro de membros. Nenhum nome do modelo entra como
atalho para desempate de aliases/instâncias. Só módulos próprios concretos
podem ser intermediários; objetos/sprites e SDK/namespace exigem prova própria.

O resultado sela `memberRoles` com os caminhos original/atual, os lookups/sondas,
o contexto e os SDKs atuais das referências. `attest()` rejeita caminho editado
mesmo se lookups/sondas permanecerem iguais. A receita observa o storage original
do learner, inclusive após substituir a função nesse storage. Reatestar as
evidências raiz e o resultado derivado; erro durante composição retira os leases.
Chamador continua obrigado a `retire()` em finally. Sem rota pública/ativação
ou julgamento novo. Fonte e índices são compartilhados com `resolveSymbols`;
curadorias podem continuar separadas por input e não há ganho de latência declarado.


Acessos nativos nos corpos (10/12): o coordenador exige `memberEvidence: true`
do serviço de fontes. O serviço seleciona um compilador ativo da mesma versão
CPython com a capacidade de membros e confere a distribuição/relatórios; uma
capacidade anunciada sem tabela de acessos é recusada e o lease é retirado.
Essa exigência é do compilador, não do runtime de execução do projeto.

`resolveSymbols` fornece `accessIdentity` a partir da projeção autorizada, dos
papéis de arquivos e dos bindings atuais. A demanda de namespace segue o mesmo
percurso de imports; ao refazer projeções, também limpa o cache de acessos.
Nenhuma literal de atributo vira origem e os recibos dos modelos continuam
selados no resultado. Raízes locais/objetos ainda sem prova retornam ausência
de assinatura, não aprovação. Persistem as guardas contra reentrada e a
obrigação de `attest`/`retire`; sem rota pública nem alteração de progresso.


Handles de sprites (10/12): `resolveSymbols`/`resolveMemberPaths` podem preparar
receitas projectSprite, mantendo o storage próprio mapeado, a prova do módulo
e os recibos de fonte/SDK. O preparo não devolve objectId nem passed. O resultado
de execução deve ser verificado pela sonda e ainda ligado ao frame antes de
julgar; reconhecer o tipo via adaptador não aprova objetivo ou conceito.

A admissão verifica a capacidade de sprite no runtime original do snapshot,
independentemente do compilador. SDK sem a capacidade falha explicitamente;
não reescrever pin nem usar a leitura legacy como alternativa. Atuação continua
privada, sem rota pública, dado de aluno ou ativação do motor. A prova real com
Turtle é separada dos contratos de transporte controlado deste serviço.


Pose por módulo (10/12): as duas entradas privadas, resolveSymbols e
resolveMemberPaths, exigem também `python-project-sprite-frame-v1` no SDK original
antes de preparar projectSprite. A prova do compilador continua separada.
O SDK anterior pode continuar servindo aos recursos que suporta; não atualizar
seu pin, substituir seus bytes ou cair na sonda nominal para fornecer uma pose.
O serviço continua preparando alvos privados, sem coordenadas/modelos esperados
na sonda e sem publicar veredito. O consumidor deve verificar o endereço e o
frame aplicado, além das cercas já existentes de contexto, lease e revisão.

A admissão comum probeDeployment também ocorre no início de resolveMemberPaths,
antes de capturar namespaces dos três snapshots. SDK sem a capacidade deve
falhar sem criar uma sessão de curadoria. A guarda final no preparo continua
como verificação de contexto, usando metadata verificada e o cache do lease.


A guarda comum também confere a família gráfica do snapshot alvo original.
Python-pygame exige `python-pygame-group-draw-evidence-v1`; o compilador ativo
não fornece essa capacidade em nome do SDK antigo. A regra é a função pura
compartilhada supportsPythonSpriteDrawEvidence, igualmente usada no preparo
Core e na admissão da sessão. Os caminhos de autoria, acesso, fonte, contexto,
lease e aposentadoria não mudam; sem atualização automática de pins/dados.
## Bloco Conheça a aula (11/12/2026)

Tipo `conheca` no fim do enum (migration `0320_conheca_block`, só `ADD VALUE IF NOT EXISTS`; o
members sobe com ela antes de qualquer gravação do tipo). DTO estrito (só `tema`) e
`assertBlockCoherent` pela régua do core; `isCompletionGatingBlock` devolve `false`. O progresso do
bloco (`learning-progress`) aceita SÓ `answers: { conheca: <tema do bloco> }`: guardar o tema (e não
"feito") é o que deixa `readConhecaTemasFeitos` ler "já fez este tema" em qualquer aula sem cruzar
com `lesson_blocks`. A leitura só roda quando a aula tem o bloco e marca `conhecaJaFeito` no bloco
nos DOIS caminhos da aula (`LearningService.read` e os fatos do `LearnerLessonViewService`).

## Pedido do Mural com o jogo publicado (24/12/2026)

`vistaDoPedido` devolve `playId` só quando o pedido está `publicado` (é o que liga "Ver no Mural" ao jogo);
antes disso o campo é nulo. O irmão continua sem ver nem usar o pedido da irmã. Cobertura:
`tests/unit/mural-pedidos.test.ts`.

## "Trazer de volta" pela criança (24/12/2026)

A rota de marcas aceita `restored` (a criança tira a criação da caixa "Tirei daqui" dentro dos 30 dias), sem migration.

## O caminho da parte (25/12/2026)

`calculateSectionProgress` (`domain/learning/section-progress-calculation.ts`) monta `steps` junto com as pendências:
o vídeo, as atividades e os objetivos na ordem dos blocos, e o envio por último, uma vez só. O passo feito
continua na lista com `done: true`. Cobertura: `tests/integration/section-objectives.test.ts` ("o caminho da parte…").

## Ferramentas de curso na Família

A configuração courseTools viaja com o curso. A tabela adult_course_tools guarda só a ficha privada por conta e curso. CourseToolService confere o adulto, o acesso e as chaves declaradas no bloco publicado. Use o repositório com contexto de aprendizagem e trava da conta e curso. O mapa antigo só sobrepõe a leitura da primeira ficha. Nunca transfira fichas nem grave desempenho. Preserve jogos por versão e a cobertura de exclusão.
