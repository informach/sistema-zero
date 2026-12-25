# CLAUDE.md — @sistemazero/hub

## Comunidade da assinatura familiar no Kids (24/12/2026)

O Members pode devolver `familyCommunity` na prova curta de um aluno. O Hub só aplica esse
benefício ao Mural e ao Clube dos Criadores pessoais do Kids, com slug e referência oficiais.
Não vale para uma cópia da sala, canal com outra licença, escola ou área de adultos. A chave do
responsável continua fechando o Clube. A Faísca joga, reage, usa as frases prontas e mostra o
próprio jogo no Mural; no Clube ela só lê (`cohortAllows`). Em toda faixa infantil, o envio ao Mural
exige aceite vigente. No piloto de staging, o servidor pode liberar um jogo aprovado na triagem
sem novo pedido ao responsável, inclusive na Faísca. Fora do piloto, o fluxo anterior exige
aprovação por projeto abaixo de 13 anos ou sem data confiável. Atualizar o Hub antes do Members.
Veja [Jogos no Mural do Kids em staging](../../docs/implantacao/explorador-visual/mural-staging.md).

## Apagar a própria resposta e "Mais recentes" (16/12/2026, Mesa da família, lote 5, migration 0045)

- `DELETE /hub/comments/:id` (`ThreadService.deleteComment`): só o AUTOR (vínculo de sujeito); outra
  pessoa e a equipe recebem 403 `ACCESS_DENIED` (a equipe apaga pela moderação). Apagamento lógico:
  `status = deleted`, `comments.author_deleted_at` (`0045_comment_author_deleted`), `version + 1`; o
  texto fica no banco (denúncias e moderação seguem com a evidência). `comment_count` desce 1 só se
  estava `visible` (pendente não conta); `last_activity_at` não muda. Repetir devolve a mesma marca;
  inexistente, oculta, movida ou já apagada pela equipe = 404. Responde 200 com o `CommentView`
  apagado (`deleted: true`, `body: ''`, `status: 'deleted'`, sem reações nem anexos).
  SQL em `comment-author-delete.ts` (trava o post, `FOR UPDATE` no comentário, canal conferido =
  409). O repositório Root recusa (`HubLegacyOperationRetiredError`); só o geral apaga.
- `GET /hub/threads/:id/comments`: `?apagadas=1` inclui a resposta que o AUTOR apagou quando ainda
  há resposta visível com `replyToId` para ela (a tela mostra "Resposta apagada"); a apagada pela
  equipe nunca aparece. `?order=desc&before=<nextCursor>` = "Mais recentes" (mesmo cursor opaco);
  `after` com `desc`, `before` sem `desc` ou `order` torto = 400 `VALIDATION_ERROR`. Sem os
  parâmetros, a lista de sempre (o Kids não muda).
- `GET /hub/showcase/family`: cada item traz `playsCount` (as jogadas do post).
- Testes: `tests/integration/familia-lote5-respostas.test.ts`, o caso novo de
  `family-showcase.test.ts` e o SQL em `tests/db/familia-lote5-respostas.test.ts`
  (`HUB_TEST_DATABASE_URL`, loopback).

## Conversas da Comunidade: reações curadas, Sem resposta, não lidos e total do tema (16/12/2026, Mesa da família, lote 5, sem migration)

- **Reações curadas no fórum adulto** (`CREATOR_CLUB_SLUGS.adult`, `clube-dos-criadores-adulto`): só
  as chaves `ADULT_FORUM_REACTIONS` do core (`ajudou`, `obrigado`, `tambem-passo`), em tópico e
  comentário; outra = 400 `EMOJI_NOT_ALLOWED` "Esta reação não existe na Comunidade." (conferida
  antes do combinado). `isAllowedEmoji(emoji, audience, spaceSlug)` em `domain/reactions/emoji.ts`;
  a leitura do fórum adulto (lista, detalhe, comentários) passa por `readableReactions` e devolve só
  as curadas. O Mural adulto e o Kids não mudam. Reação antiga (ex. 👍) fica no banco, só não aparece.
- **`GET /hub/channels/:id/threads?semResposta=1`**: só tópicos com `comment_count = 0`
  (`ListThreadsOpts.unansweredOnly`); combina com `mine=1`, `sort` e o cursor. Outro valor = 400.
- **`unreadCount`** em cada canal de `GET /hub/spaces/:slug/channels`: tópicos visíveis com
  `last_activity_at` depois do `lastSeenAt` da pessoa no canal (sem ele, os dos últimos 7 dias),
  teto `CHANNEL_UNREAD_CAP` 99. Uma consulta agrupada (`unreadCountByChannel`), só quando algum canal
  tem novidade. O `ReadCommunityService` recebe o relógio (5º argumento).
- **`challengeTotal`** na resposta da lista quando a consulta traz `challenge`: o total do tema no
  canal (com a mesma visibilidade), não só a página (`ListThreadsOpts.countTotal`).
- Testes: `tests/integration/familia-lote5-conversas.test.ts`; Postgres real:
  `tests/db/familia-lote5-conversas.test.ts` (`HUB_TEST_DATABASE_URL`).

## "De onde veio" como dado do post (Construtor, 11/12/2026, migration 0043)

- `threads.origem` (jsonb, `0043_whole_frog_thor`): `[{tipo, quantidade}]` com os tipos de
  `@sistemazero/core/mural/origem` (`TIPOS_DE_ORIGEM`, os sufixos das chaves `share.origin.*` do
  Estúdio). `[]` = tudo feito no Estúdio; nulo = post antigo ou de outra faixa (o antigo guarda a
  frase no fim do `body`, e a UI mostra o `body` como sempre).
- Entra pelas quatro rotas `showcase-thread-studio*` (criar e atualizar, aula e Estúdio livre; o
  prepare herda o campo). A borda (TypeBox) recusa tipo desconhecido; o service normaliza com
  `normalizarOrigem` (soma repetidos, ordem fixa). Atualizar troca a origem inteira.
- Vai no hash semântico da reserva SÓ quando existe: reserva preparada antes desta coluna mantém o
  mesmo hash. A view só traz `origem` quando a coluna não é nula.
- Dado da criança na linha do post: sai com o post na remoção, anda com ele na junção (o inventário
  conta linhas de `threads`), sem tratamento à parte.

## Primeiro comentário no cartão do Mural (Construtor, 11/12/2026, sem migration)

- `GET /hub/channels/:id/threads?primeiroComentario=1`: cada post com comentário traz
  `primeiroComentario` ({id, authorId, authorKind, authorDisplayName, authorPublic, isOwn, texto}).
  Sem o parâmetro a lista é a de sempre e nada é lido a mais.
- Uma leitura só por página (`firstVisibleComments`, `DISTINCT ON (thread_id)`, usa o índice
  `comments_thread_status_created_idx`): só `visible`, fora da troca de mural (`moved_at`), e na
  clínica só de participantes. O pendente do próprio viewer não entra.
- O nome passa pela `PublicAuthorIdentities.project` como os comentários; o BFF redige o comentário
  de dentro com a mesma régua (`hub-redact.ts`, `comComentarioDentro`). `texto` sem markdown, até
  160 caracteres (`trechoDoComentario`, core `mural/primeiro-comentario`).

## Suporte na área da criança: o Hub só para olhar (09/12/2026, sem migration)

- A sessão de suporte que olha a área de uma criança (`x-auth-kids-context: support`, com o operador
  e fora do modo escrita, `isSupportChildView` em `interfaces/http/auth.ts`) lê como a criança:
  `resolveLearningActor` devolve o ator da criança e `assertKidsProfileSession` (`GET /hub/my-walls`)
  aceita. A sessão, a guarda e a autorização `support_access` são do Auth (as mesmas fontes do
  resolvedor de atores).
- ⚠️ A trava `assertSupportReadOnly` roda no `onRequest` global (antes da leitura e da validação do
  corpo): qualquer método que não seja GET ou HEAD com o contexto `support`, e o `support` em modo
  escrita, recebe 403 `ACCESS_DENIED`. Não depende só da borda, que também só deixa o suporte ler.
- Teste: `tests/integration/support-child-view.test.ts`.

## A junção do perfil da escola no da família (lote M do Sistema Zero Escola, 08/12/2026, migration 0041)

`POST /hub/internal/profile-merge/{preview,apply,revert}` (`profile-merge.routes.ts`, o token
interno, só o Auth). `ProfileMergeHubPeerService` relê o propósito no Auth. O repositório
(`DrizzleProfileMergeHubRepository`) move `school_wall_posts` de S para F com a revisão, a impressão
digital, a situação e a decisão da professora; o jogo vivo no mesmo bloco nos dois é item
(`hub:wall_post:<escola>.<bloco>`; "Escola" troca os dois de dono passando pela situação
`substituido` dentro da transação, por causa do índice único dos vivos). A autoria no mural comum vai
com o sujeito de F e o hash do sujeito recalculado (`sha256(canonicalJson(...))`): tópicos,
comentários e só os vínculos de sujeito deles (`general_content_subjects` com `target_kind` em
`thread`/`comment`, `learning_publication_subjects` com `thread`). ⚠️ Os vínculos de anexo, denúncia e
recurso e as reservas de publicação ficam em S com o dono deles (`attachments.owner_id`,
`reports.reporter_id`, `appeals.author_id`, `studio_publication_reservations.author_id`): o leitor do
anexo exige o mesmo dono nos dois. Reações, leitura, silenciamentos, participação, moderação vista,
denúncias, recursos, anexos e reservas ficam em S, só contados (`kept`). Itens para escolher acima de
`PROFILE_MERGE_ITEM_MAX`: 409 `PROFILE_MERGE_TOO_MANY_ITEMS` (nunca um corte calado).
- **Repetição:** a aplicação e a volta pegam a trava da junção (`hub-profile-merge-run:<runId>`) e
  depois as do sujeito, e releem o recibo com `for update`: o mesmo pedido (também em paralelo)
  devolve o recibo gravado (`replay: true`); outro consentimento é `PROFILE_MERGE_CHANGED`.
- **O livro** (`profile_merge_receipts`, 0041, gerada; linhas em `profile-merge-ledger.ts`): cada
  linha com a entidade (`wall:<id>`, `wall_swap:<escola>.<bloco>`, `thread:<id>`, `comment:<id>`), a
  chave, a de antes e a de depois. A volta anda por entidade, do fim para o começo: volta inteira só
  quando todas as linhas ainda têm o dono que a junção deixou (compara só as colunas de dono,
  `PROFILE_MERGE_OWNERSHIP`) e devolve só essas colunas (a edição depois da junção fica); senão fica
  inteira em F (`preserved`). A troca "Escola" volta junta num ponto de salvamento, com a situação de
  agora de cada jogo; um conflito de unicidade (F mandou outro jogo vivo no mesmo bloco) deixa o par
  onde está.
- **Apagamento:** o par da exclusão da criança (política `hub-learner-v2`) e a purga da conta
  (`DrizzleUserDataPurgeRepository`) apagam as linhas do livro em que o perfil é S ou F.
- Provas: `tests/unit/profile-merge-peer.service.test.ts`, `tests/unit/profile-merge-ledger.test.ts`;
  Postgres real: `tests/db/profile-merge.test.ts` e o caso do livro em
  `tests/db/learner-removal-peer.test.ts`.

## Mostra adulta pela faixa Realizador (07/12/2026, lote FA)

- `getAdultCreatorState` (`GET /members/internal/adult-creator-state`) valida as capacidades pelo
  vocabulário inteiro (`CreatorCapabilitySchema`, com `pinta-complete`): são as ferramentas da faixa
  Realizador ∪ o que a conta já tinha ganhado, não mais a Jornada adulta. A identidade continua
  estrita (`{ publicEnabled }`). Publicar projeto sem a ferramenta: "Sua conta ainda não tem a
  ferramenta deste projeto". Teste: `tests/unit/members-gateway.test.ts`.

## Exclusão definitiva do perfil da criança: o par Hub (lote 6, 06/12/2026)

- **Rota:** `POST /hub/internal/learner-removal/peer` (`learner-removal-peer.routes.ts`), S2S do
  Auth com o token interno. Recusa `authorization` e `x-auth-*`.
- **Serviço:** `LearnerRemovalPeerService` relê o propósito no Auth antes da transação. O
  repositório (`learner-removal-peer.repository.ts`, política `hub-learner-v2`) apaga numa
  transação, com orçamento de tempo até o fim da janela de 2 s do propósito.
- **Trava:** `hub-learning-subject:learner_profile:<P>`.
- **O que some:** posts e jogos da criança (em cascata: comentários de outros, anexos e entregas),
  os comentários dela em posts de outros (o `comment_count` acompanha), reações, leituras,
  silenciamentos, recursos, eventos de publicação, vínculos (menos os de denúncia), participação
  e envios ao mural da escola.
- **O que fica, sem apagar:** denúncias e decisões/ações de moderação, contadas em `held`
  (evidência, P1-14).
- **Perfil-padrão legado com o UUID da conta de quem pediu:** só sai o que tem vínculo
  `learner_profile`; o resto vai a `retained` e a operação vai à revisão.
- **Recibo:** `learner_removal_peer_receipts`. Repetir devolve o mesmo recibo.
- **Anexos no R2:** `learner_attachment_cleanups` (migration `0039_loving_raider`) guarda o prefixo
  `hub/<P>/`.
  - O member-shell drena pelo `creation-cleanup`, com as rotas
    `/hub/internal/learner-attachment-cleanups/{claim,complete,fail}` (HMAC `member-shell`).
  - O `attempts` é o arrendamento: confirmar ou falhar uma tentativa velha não vale.
- **Anexos de OUTRAS pessoas nos jogos e comentários da criança:** as linhas caem em cascata com o
  jogo; antes disso, a chave exata (`hub/<dono>/<uuid>.<ext>`) vai para `attachment_object_cleanups`
  (migration `0040_fine_brood`). O member-shell drena por
  `/hub/internal/attachment-object-cleanups/{claim,complete,fail}` (HMAC `member-shell`) e apaga o
  objeto no R2 UGC. O recibo conta em `queued.other_attachments`.
- **Testes:** `tests/db/learner-removal-peer.test.ts` (Postgres real) e
  `tests/unit/learner-removal-peer-routes.test.ts`.

## Mural da escola: envio e aprovação (06/12/2026, Sistema Zero Escola C4)

`hub.school_wall_posts` (migration `0037_school_wall_posts`) guarda o envio do aluno e a decisão da
equipe. Um envio vivo por jogo (escola, perfil e bloco; índice parcial nas situações vivas); a
versão nova vira `substituido` na anterior; o mesmo `requestId` devolve o mesmo envio. Rotas
`POST /hub/internal/school-wall/{submit,query,count,decide,withdraw}` (`school-wall.routes.ts`), só
do consumidor HMAC `institutions`, sem `authorization` nem `x-auth-*`. Revisão do C4: o cursor torto
é 400 (`isSchoolWallCursor` do core, no serviço e no repositório); `latestPerGame` traz só o envio
mais novo de cada jogo (a aba "Meus"); `/count` é a conta exata por autor com o mesmo filtro da
consulta (o P1 e o número da aba do P2). O hub não decide quem vê: toda
consulta e decisão filtra pela escola e pela lista `authors` que o serviço das escolas manda.
Aprovar e não aprovar prendem a revisão e a impressão (`SCHOOL_WALL_SOURCE_CHANGED`). A publicação
do Estúdio livre (`showcase.service.ts`, `checkAccess`) passa o `profileId` na sessão de perfil Kids.
Sem a ref do Clube (publicação sem desafio), o Members não lê a chave dos pais (revisão do C4).
Detalhes: `docs/implantacao/escola/README.md`, seção C4.

## ⚠️ CHECK em tabela existente: NOT VALID e VALIDATE depois (revisão final da Escola, 06/12/2026)

`ADD CONSTRAINT ... CHECK` numa tabela que já existe varre a tabela inteira sob ACCESS EXCLUSIVE, no
preDeploy (o `db:migrate` roda todas as pendentes numa transação só). Em `reactions` e `read_state`
isso para o Hub. Regra: a CHECK entra `NOT VALID` e uma migration custom seguinte
(`db:generate --custom`) faz `SET LOCAL lock_timeout` e `VALIDATE CONSTRAINT` (SHARE UPDATE
EXCLUSIVE: leituras e escritas seguem). Assim são a 0034 e a 0035 (`subject_provenance`,
`showcase_deliveries_origin_ck`) com a `0038_school_hub_origin_validate`. ⚠️ Na mesma rodada do
`db:migrate`, a VALIDATE ainda roda dentro da transação que já tem as travas da 0035: o ganho vale
quando a 0038 sobe num deploy depois do Hub com a 0035 a 0037. Provas: `tests/unit/migration-safety.test.ts`
(da 0034 em diante, a remota incluída) e o caso "revisão final" de `tests/db/school-wall.test.ts` (`convalidated`).

## Mural da família: paginação e identidade atuais (FAM-90, 05/12/2026)

`GET /hub/showcase/family` aceita `limit` de 1 a 48 e `after` JSON fechado. A sessão é
regular própria, sem perfil, suporte ou desktop. Toda página captura um roster Auth V2 novo,
com a janela original limitada pelo JWT, e responde `private, no-store`.

- O reader escolhe a publicação mais recente por `playId` ANTES do keyset e do limite,
  depois busca página + sentinela. Cursor usa viewer, hash estável das tuplas de visibilidade,
  timestamp UTC6 original do PostgreSQL e ID. Não é prova de autoridade.
- Roster diferente produz 409 `FAMILY_SHOWCASE_CHANGED`; não misturar páginas de guardas
  diferentes. O hash exclui nonce, clocks e validade do atestado; é calculado somente no servidor.
- Mesmo RR e orçamento para SQL/projeção; guard também depois da transação, nomes e resposta.
  Namespaces distinguem adulto/criança com UUID igual. Nome privado nunca substitui apelido.
- Contrato de página tem `items`, `hasMore`, `nextCursor`; o acervo não tem teto de 48 jogos.
  Nenhuma nova tabela ou migration foi necessária.
- Provas: `tests/db/family-showcase-pagination.test.ts` e `family-showcase-v2.test.ts` usam
  PostgreSQL real e fonte Auth de protocolo declarada. `tests/integration/family-showcase-v2-actual.test.ts`
  usa Auth/Hub/TCP e dois bancos próprios; não confundir esse recorte com paginação totalmente
  integrada ao login humano ou com a conferência de nomes, cuja fonte é dublê nesse probe.

## Nome público adulto = apelido do Auth (04/12/2026, proposta Família)

- Porta `AdultPublicIdentitySource` + `createAdultPublicIdentityHttpGateway`
  (`POST ${AUTH_BASE_URL}/auth/internal/adult-public-identities`, `x-internal-token`, lotes de 200,
  resposta validada pelo core e filtrada pelos ids pedidos). `AdultAuthorNames`
  (`application/adult-author-names.ts`) é o único uso: composto no `composition-root.ts` e injetado
  em `ThreadService` e `ShowcaseService`.
- **Publicar** (tópico, comentário, Mostra adulta e equipe sem perfil no Mural): a sessão adulta
  (`isAdultAccountActor`: sem perfil e sem Kids) grava o apelido atual; sem apelido → 409
  `ADULT_NICKNAME_REQUIRED` ("Escolha seu apelido em Minha família antes de publicar."); a equipe
  sem apelido assina `TEAM_AUTHOR_LABEL`; Auth fora do ar ou não configurado → 503 (ninguém
  publica sem a prova). O perfil infantil continua com o nome do cabeçalho, projetado pelo Members.
- **Ler** (`PublicAuthorIdentities`): linha `adult_account` mostra o apelido ATUAL; sem apelido,
  moderado ou fonte fora do ar → `Criador(a)` (o snapshot antigo com o primeiro nome nunca volta;
  só o rótulo da equipe é mantido quando não houve moderação). Sem fonte composta, mantém o snapshot.
- `resolveDisplayName` não cai mais no `x-auth-user-name`: fora da sessão de perfil é `Criador(a)`.
  O recado da moderação usa `resolveStaffFirstName` (nome da equipe, não do autor). A jornada adulta
  do Members (`getAdultCreatorState`) passou a dar só `publicEnabled` e as capacidades.
- Testes: `tests/integration/adult-nickname.test.ts`, `tests/unit/adult-public-identity-gateway.test.ts`,
  o último caso de `adult-showcase.test.ts`; dublê `tests/fakes/adult-public-identities.ts`
  (apelido padrão "Apelido Teste" em toda conta, `buildApp({ adultNicknames })`).

## Suíte reconciliada com o corte por sujeito e o mural contido (03/12/2026)

- **Mural de instituição CONTIDO** (código do lote 17 dormente; a seção dele abaixo descreve o que
  NÃO vale hoje): `AccessResolutionService.wallAccess` lança `HubInstitutionAuthorityUnavailableError`
  (503 `HUB_INSTITUTION_AUTHORITY_UNAVAILABLE`). Servidor/canais = 404 `SPACE_NOT_FOUND`; lista,
  detalhe, comentar, editar, reagir, visto e anexo = 503; publicar/trocar para lá = 503 com o
  vínculo de aluno e 403 `WALL_CLOSED` sem ele; `my-walls` só lista o Mural dos Criadores; a rota
  `/hub/institution/...` responde 503 para qualquer sessão. A sincronização segue aceita.
  Os testes `institution-*`, `showcase-one-wall` e o bloco do lote 17 de `showcase-family-tier`
  provam a contenção; conteúdo "que já estava no mural" entra por `seedWallGame`/`seedWallComment`
  (`tests/institution-walls.ts`), nunca pela API. Ainda sai de lá: o próprio autor troca o jogo
  para os Criadores (`showcase-move` não exige acesso à origem) e vê o próprio jogo em
  `my-playable-showcase`/estatísticas; o `/jogar` público do jogo segue pelo `playId`.
- **Equipe × instituição:** a fronteira real é SQL (`general-moderation-boundary.ts`); os dublês
  `systemModerationReads`/`protocolModerationDecisions` (`tests/fakes/general-moderation-protocol.ts`)
  só a espelham para o contrato HTTP. A prova de verdade é `tests/db/general-subjects.test.ts`.
- **Nome público = vínculo de sujeito.** A linha que o repositório de PUBLICAÇÃO devolve não leva
  `authorSubject`: a resposta de publicar mostra `Criador(a)`; as leituras gerais e o `/jogar`
  projetam o vínculo da prova da aula. **Achados 1 e 2 (06/12/2026):** o Estúdio livre e a oficina
  passaram a gravar quem publicou. Na finalização, `executeStandaloneShowcase` qualifica o ator com a
  sessão de agora (`accessActor`) e leva `generalSubject`; `finalizeStudioPublication` grava em
  `general_content_subjects` na MESMA transação que cria o tópico (`recordPublicationGeneralSubject`,
  só quando o tópico nasce), e a resposta já leva o `authorSubject` (o nome sai certo). Com isso o
  autor do jogo escondido pede revisão (`ownsGeneralContent`) e o jogo aparece em
  `listModeratedByAuthor`. Sem sessão no pedido, publica como antes, sem vínculo. Os posts antigos:
  a `0034_general_subjects_studio_backfill` (custom) grava o vínculo dos ADULTOS com a prova da reserva
  finalizada (autor = conta) e o hash do serviço (provado em `tests/db/studio-reservations.test.ts`).
  ⚠️ Os das crianças ficam sem vínculo: a CHECK exige a data de criação do perfil, que o Hub não tem.
  Para listá-los (pendência, sem inventar vínculo): `select t.id, t.author_id from hub.threads t join
  hub.studio_publication_reservations r on r.thread_id = t.id where r.audience = 'kids' and not exists
  (select 1 from hub.general_content_subjects g where g.target_kind = 'thread' and g.target_id = t.id)
  and not exists (select 1 from hub.learning_publication_subjects p where p.target_kind = 'thread' and
  p.target_id = t.id)`. O fake guarda o `generalSubject` no tópico, como o Postgres.
- **Sem cache de permissão:** `resolveCourseAccess` consulta a fonte qualificada a cada leitura. O
  cache de acesso a cursos da `AccessResolutionService`, o `invalidate` e o webhook de concessão
  (`POST /hub/webhooks/grant`) SAÍRAM (05/12/2026, achado 5), junto com as chamadas do members
  (`notifyAccessChanged`). Fica o cache do participante do mural de instituição (`wallCache`,
  contido; é da frente da Escola, lote S03). A tabela `processed_webhooks` só é drenada pela
  retenção. A licença e a chave dos pais do Clube vêm da MESMA consulta: com ela fora, a lista
  fecha tudo.
- **Papel da equipe** vem da conta adulta atestada, não do cabeçalho numa sessão de perfil (a
  chave dos pais vale para a equipe dentro do perfil). Mute/ban pedem `subject` qualificado.
- **Mostra adulta:** o `ShowcaseService` qualifica o ator (`qualifyActor`, composição) antes do
  `canInteractChannel`; sem isso toda publicação adulta em Mostra `community_gated` dava 403.
  `POST /hub/internal/adult-community-access` (achado 3, corrigido em 06/12/2026): o Members manda
  junto `learningActor`, a sessão da conta adulta que ele recebeu
  (`NativeOwnGamificationService.community`). O Hub confere a forma, a conta e a sessão de agora
  (`qualifyActor`), e a licença da Mostra `community_gated` decide. Sem a sessão, ou com a de outra
  conta, uma Mostra fechada continua respondendo `false`. As missões adultas de publicar voltam a
  aparecer para quem tem o Mural pleno.

## Histórico de denúncias protegido (03/12/2026)

`GeneralModerationService` conserva os gates atuais e responde503 `HUB_LEGACY_REPORT_HISTORY_HELD` antes de ler/repetir/resolver `hub.reports`, inclusive Admin. O intake protegido novo do Helpdesk continua separado. `my-moderation` não consulta relatos: devolve `reportsState:protected_hold`, reports vazio e unseen somente de remoções/decisões de recursos. O estado é genérico, nunca confirma relato por perfil. Plano/inventário readonly: `docs/superpowers/plans/2026-12-03-historico-denuncias-protegido-p1-14.md`; contenção não é migração/aceite do legado.


## Autorização da família para o Mural (24/12/2026)

`ShowcaseService` consulta `social_publication` no Auth a cada envio infantil ao
Mural dos Criadores. Só o aceite vigente permite enviar à moderação. A recusa e
a pendência resultam em 403 `SOCIAL_PUBLICATION_REFUSED`. Sem integração com o
Auth ou durante indisponibilidade, o Hub responde 503. O mural institucional e
a entrega privada seguem regras próprias. Prova de moderação pelo dono: `moderation-owner.test.ts`.
Guia: `docs/implantacao/fase-1/ajuda-recados-moderacao.md`.

## Hub completo para o probe da P1-02 (02/12/2026, só teste)

tests/support/serve-hub-for-p102.ts cria banco p102_hub_* com as migrations oficiais, sobe
createApplication real ligado ao Auth do probe (par da remoção adulta V2) e imprime
P102_HUB_READY {port,databaseUrl}; SIGTERM/fim do stdin encerra e apaga o banco. Quem o roda é
packages/auth/tests/proposta/p1-02.test.ts. Env nova obrigatória do loadEnv precisa entrar aqui.

## Correções da revisão dos lotes1–19 (29/11/2026)

- A autorização lida fora da transação acompanha a escrita como escopo esperado. Mudar o canal
  entre leitura e mutação não transfere autoridade de uma instituição para outra. O helper
  `content-lock.ts` aplica a cerca e a ordem conta/reserva→post→comentário→interações.
- Migration `0029_condemned_thunderball`: comentários novos guardam `origin_channel_id`;
  `moved_at` marca deslocamento independentemente do motivo de moderação. O backfill não inventa
  o canal de origem do legado. Excluir o canal de origem não permite restaurar comentário movido.
- Comentário oculto/rejeitado ANTES da troca mantém o motivo e o histórico do recurso, mas não
  pode ser republicado no novo contexto. Aceitar recurso exige escopo e ausência de deslocamento.
- Provas PostgreSQL: `tests/db/moderation-wall-races.test.ts`, com variável exclusiva
  `HUB_MODERATION_TEST_DATABASE_URL` apontando para banco loopback `hub_review_*`. O CI cria esse
  banco explicitamente; teste pulado não comprova concorrência.

## O mural de cada instituição (29/11/2026, Famílias e Escolas, lote 17)

Contrato: `docs/familias-e-escolas/contratos/lote-17-mural.md` (seções 2 a 7, 9.1, 10.1 e 10.2).
Tipos e réguas do core em `@sistemazero/core/institutions` (`walls.ts`).
- **Migrations:** `0026_institution_walls` (gerada e reescrita com `IF NOT EXISTS`/`DO ... duplicate_object`;
  sem drift) e `0027_walls_mark` (`--custom`, idempotente: marca `mural-dos-criadores` Kids e
  `mural-dos-criadores-adulto` com `wall_kind = 'criadores'`). Colunas novas: `spaces.wall_kind`,
  `institution_id|kind|name|status`, `wall_open`, `institution_sync_version` (CHECKs escritos das listas
  do core pelo `sqlLiterals` do `schema.ts`, único parcial `spaces_institution_uq` e o
  `spaces_institution_wall_check`), `channels.segment`, `threads.author_grade`,
  `threads|comments.moderation_source` e a tabela `wall_participants` (PK espaço+perfil).
  `0028_comment_move_source` (gerada, reescrita com `DROP CONSTRAINT IF EXISTS` + `DO`): o CHECK de
  `comments.moderation_source` aceita também `troca` (vocabulário do hub, `COMMENT_MODERATION_SOURCES`
  no `domain/thread/thread.ts`: os do core + `troca`; as linhas de hoje passam).
  ⚠️ Antes do push: `select slug, wall_kind from hub.spaces where wall_kind is not null` na staging.
- **A marca substitui a lista:** `SHOWCASE_WALL_SLUGS`/`showcaseWallSlugs` saíram. O destino Kids da
  vitrine exige `space.wallKind` (`resolveShowcaseDestination`, FONTE ÚNICA da publicação e da troca):
  `criadores` → `parede` + `assertNotVisitorOnly` (a guarda MUDOU para dentro do ramo; antes rodava
  antes do destino e fecharia o mural da escola para o plano pelo código); `instituicao` → a regra do
  vínculo (403 `WALL_CLOSED` igual para tudo, `WALL_GRADE_MISSING` na escola sem ano; slug de mural que
  não existe também é `WALL_CLOSED`). A oficina ao vivo e a auto-publicação antiga só vão aos Criadores.
  O `ShowcaseService` recebe o `AccessResolutionService` e `{channelSlug, adultWalls}`. O seed grava
  `wallKind` e o fake da estrutura marca os dois slugs do Mural (espelho da `0027`).
- **Um servidor por instituição** (`InstitutionWallService.sync`, `PUT /hub/internal/institution-walls/:id`,
  `institution.routes.ts`): só o consumidor `institutions` pela borda (`x-consumer-id` + token interno).
  Trava por instituição (`pg_advisory_xact_lock` + `FOR UPDATE`), versão menor ou igual ignorada,
  nasce em `em_uso`/`pausada` (acesso gravado `role_gated` sem papel = ninguém; escola: três canais por
  segmento; clínica/parceira: `parede`; todos `staff_only`), `encerrada` arquiva, `wall_open` = interruptor,
  `wall_participants` trocada inteira (só clínica). Depois do commit apaga o micro-cache do participante.
- **Acesso** (`domain/space/institution-wall.ts`, função pura; `AccessResolutionService.wallAccess`):
  com `space.institution`, TODOS os pontos (`resolveSpaceVisibility`, `canAccess/InteractSpace`,
  `decideSpaceAccess`, `canAccess/InteractChannel`, `filterVisibleChannels`) desviam para a regra do
  vínculo ANTES do `accessConfig`. `Actor.institutions` vem do `x-auth-institutions`
  (`parseInstitutionLinksHeader`); o vínculo precisa do tipo certo. Participante da clínica com o
  micro-cache `wall:<espaço>:<perfil>`. Sem acesso, o detalhe e os canais do servidor = 404
  `SPACE_NOT_FOUND`. Clínica: lista, detalhe, comentários, reação, denúncia e anexo só do participante
  de agora (`participantsFilter`/`isAuthorVisible`; a equipe vê tudo). ⚠️ O comentário da equipe num
  mural de clínica também some para as crianças (o filtro é por participante, como no contrato).
- **`GET /hub/my-walls`** (`ReadCommunityService.myWalls`, só sessão de perfil Kids, senão 403
  `KIDS_ONLY`): `creators` `open|not-in-plan|locked` (o `familyTier` do access-check), os murais e o
  `defaultWall` do core. O detalhe do servidor ganha `wall` (anos com jogo pelo `distinct author_grade`).
  A leitura do Mural e a guarda (`accountCommunityAccess`) pedem as MESMAS refs, em sequência, pelo
  micro-cache do acesso: o layout do Kids lê `my-walls` em toda página (uma ida ao members por TTL).
- **Lista de posts:** `grade` (só escola; fora, 400) e `mine=1`; `sort=plays` no mural da instituição = 400.
  ⚠️ O `grade` é união de literais, NÃO `t.UnionEnum`: opcional na query, o `UnionEnum` do Elysia
  preenche o PRIMEIRO valor quando o campo não vem (provado; o filtro `ef1` ligaria sozinho).
- **Um jogo, um mural:** `existing` e `showcase-source` trazem `wall: {slug}`; `asNewPost` com o post
  em outro mural = 409 `SHOWCASE_OTHER_WALL` (prepare e finalização); `POST /hub/internal/showcase-move`
  (`moveShowcase` + `moveShowcaseThread`, na ordem de trava do `setThreadStatus`): o MESMO registro
  muda de canal, `author_grade` do destino, sem desafio, sem fixado, `created_at`/`last_activity_at` =
  agora, `comment_count = 0`; comentários `visible|pending` → `hidden` com `moderation_source = 'troca'`
  e SEM `moderated_at` (`Comment.hiddenByMove`); reações do post e dos comentários apagadas; nada vai à
  limpeza. Só post `visible` do próprio autor. A tag do desafio cai fora dos Criadores.
  ⚠️ O comentário da troca NÃO é moderação: fica fora de "Avisos da equipe" (`listModeratedByAuthor`
  filtra `troca`, mesmo com um `moderated_at` antigo) e o recurso é recusado na criação
  (`ModerationFeedbackService.appeal`) e no aceite (`resolveAppeal`): voltar ao ar o poria no mural novo,
  onde quem o escreveu pode não estar. O comentário que a EQUIPE já tinha escondido antes da
  troca mantém o motivo/recurso no histórico, com restauração cercada por `moved_at`.
- **Moderação da instituição** (`POST /hub/institution/:institutionId/{threads|comments}/:id/hide`,
  `institutionWallStaff` no `auth.ts`: conta ativa sem perfil, Kids, computador ou suporte, e o vínculo
  de `INSTITUTION_WALL_STAFF_ROLES`): só esconder, alvo do próprio mural (senão 404), grava
  `moderation_source = 'instituicao'`, sem recado. A equipe grava `equipe`. `removedBy` em
  `GET /hub/my-moderation` e `GET /hub/admin/appeals`.
- **Fora da vitrine pública:** `listShowcaseByAuthor(..., 'public')` (o perfil público) só lê murais sem
  instituição; `listActiveSpaces` tira os murais de instituição. O Admin do hub responde 409
  `INSTITUTION_WALL_MANAGED` a PATCH/DELETE do servidor e dos canais (e, acréscimo, a criar ou
  reordenar canais nele).
- **Clube (chave dos pais):** no `clube-dos-criadores` Kids, sessão Kids fora da equipe, o access-check
  vai com o `profileId` (na chave do micro-cache); só `clube === false` fecha (detalhe = teaser com
  `lockReason: 'parent'`, canais e escrita 403, `my-threads` sem o Clube); members fora = indisponível.
  ⚠️ Na LISTA de espaços a chave vai numa ida À PARTE (`clubeClosed`, só as refs do Clube com o
  perfil), nunca no lote: a falha ao ler as chaves dos pais fecha só o Clube, e o Mural dos Criadores
  e os outros seguem com o access-check de sempre.
- Testes: `tests/integration/institution-walls-{isolation,clinic,filters,admin}.test.ts`,
  `showcase-one-wall`, `institution-moderation`, `clube-parent-control`, o bloco novo de
  `showcase-family-tier`, `tests/unit/members-gateway.test.ts` e `tests/db/institution-walls-repository.test.ts`
  (`TEST_DATABASE_URL`). Montagem comum em `tests/institution-walls.ts`.

## O degrau da família no Mural dos Criadores (29/11/2026, Famílias e Escolas, lote 12)

`CourseAccessResult.fullPlan?` (o adaptador lê do access-check do members; só o `false` explícito
fecha, members anterior sem o campo = `true`). `assertNotVisitorOnly` do `ShowcaseService` recusa
(403 `PostingNotAllowedError`) a publicação Kids da conta com APENAS matrículas da instituição e/ou
do plano pelo código, nas três rotas de vitrine (aula, Estúdio com aula e Estúdio livre, inclusive
`prepare` e `update`). A equipe (`privileged`) passa; a publicação da oficina ao vivo
(`liveWorkspace`) e a Mostra adulta não passam por esta guarda. Ler, comentar e reagir seguem o
`accessConfig` do espaço. Testes: `tests/integration/showcase-family-tier.test.ts` e o caso novo em
`tests/unit/members-gateway.test.ts`.

## Retorno da moderação e pedido de revisão (28/11/2026, Famílias e Escolas, lote 7; ECA Digital)

- Migration `0025_moderation_feedback`: `moderated_at`/`moderation_reason` em `threads` e `comments`
  (índices parciais por autor), tabela `appeals` (um por publicação, `appeals_target_uq`; `status` em
  texto com CHECK `open|accepted|denied`, nota da equipe) e `moderation_seen` (a última vez que a pessoa
  abriu os avisos); índice `reports_reporter_created_idx`.
- Esconder, recusar ou apagar (tópico ou comentário) grava a data e o motivo no conteúdo e FECHA as
  denúncias abertas dele (`afterRemoval`, best-effort). O motivo vem do corpo (`reasonFromBody`) em todas
  essas rotas, até 1000.
- `ModerationFeedbackService`: `GET /hub/my-moderation` (as denúncias da pessoa com o desfecho, que sai do
  status e do estado de agora do conteúdo: `open|removed|handled|kept`, sem mostrar o conteúdo de outra
  pessoa; as publicações dela moderadas, com o motivo e o pedido; `unseen` desde `moderation_seen`),
  `POST /hub/my-moderation/seen` e `POST /hub/{threads,comments}/:id/appeal` (só o autor; só escondida ou
  recusada, e post de vitrine recusado não, porque a recusa aposentou o jogo; 409 `APPEAL_EXISTS`/
  `APPEAL_NOT_ALLOWED`).
- Equipe: `GET /hub/admin/appeals` e `POST /hub/admin/appeals/:id/resolve` `{action: accept|deny, note?}`;
  aceitar volta o conteúdo a `visible` (de `hidden`/`rejected`).
- Testes: `tests/integration/moderation-feedback.test.ts` e o caso do lote 7 em
  `tests/db/moderation-repository.test.ts` (`TEST_DATABASE_URL`).

## Identidade pública Kids (full review da Aula 7, 19/11/2026)

Toda leitura Kids de autor consulta a identidade pública atual em lote, inclusive quando
`authorId === authorAccountId` (perfil-padrão legado). UUID igual não identifica equipe.
O Members resolve perfis primeiro e somente nomes de equipe ativa pelo diretório interno do
Auth para os demais IDs. Sem identidade ou durante falha, mostrar `Criador(a)` e não ligar
perfil público; nunca voltar ao nome privado do snapshot. Adultos seguem a projeção existente.
Regressões: `tests/unit/public-author-identities.test.ts` e integração de showcase.


> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Elysia, Drizzle, Zod,
> Bun, etc.) — não confie só na memória; APIs mudam. Para **pesquisa, exploração e entender padrões**,
> use o **MCP do Octocode** em repositórios GitHub relevantes. Faça certo e atualizado — não "de cabeça".

Guia operacional para trabalhar neste package. Leia antes de editar.

**Mural visitante (09/2026):** o entitlement `mural-dos-criadores-visitante` concede
somente leitura do space `mural-dos-criadores` (canais, jogos, comentários e anexos
visíveis). `AccessResolutionService` expõe `canInteract` no detalhe/listagem do
space. Publicar, editar, comentar e reagir exigem a chave completa
`mural-dos-criadores`; a checagem é feita nas rotas de escrita, não só na UI.
As três rotas de publicação de vitrine (automática, kid-driven e Estúdio livre)
também recusam a conta que tenha somente a chave visitante, mesmo que conclua um
curso elegível ou possua o Estúdio separadamente.
Assinantes com ambas as chaves interagem normalmente; após perder a assinatura,
voltam à leitura. Não adicionar a chave visitante ao `accessConfig` persistido:
isso ampliaria a autorização de escrita por acidente.

**Mural adulto visitante (20/10/2026, presente adulto):** mesma regra do Kids na Mostra
`mural-dos-criadores-adulto` (space `adult`, `community_gated` com `adult-mural-dos-criadores`):
`readConfig` acrescenta só na LEITURA a chave `adult-mural-dos-criadores-visitante`. A visita lê
canais, jogos e comentários; publicar (o `canInteractChannel` do destino adulto), comentar e reagir
usam o `accessConfig` persistido e exigem o pleno. Visita Kids não abre a Mostra adulta e
vice-versa. Jogo publicado e `/jogar` não dependem do acesso do autor (nos dois públicos). Teste:
`tests/integration/adult-mural-visitor.test.ts`.

## O que é

L05 do Arquipélago: `GET /hub/my-playable-showcase`, autenticado pelo gateway e token interno,
lista as 24 publicações recentes visíveis do próprio ator. A comunidade vem de `kidsContext`,
nunca da query; reusa `listShowcaseByAuthor`. Resposta sem cache, só `{jogos: [{playId, titulo}]}`,
sem capa ou dados de identidade. Abertura continua usando `studio-play` e a moderação vigente.
Testes de isolamento, limite e retirada em `tests/integration/my-playable-showcase.test.ts`.

**Comunidade em FÓRUM** (só back-end/API; os front-ends são o **[@sistemazero/familia](../familia)**
e o **[@sistemazero/community-kids](../community-kids)**, que consomem via api-gateway). Modelo de
fórum (NÃO chat): **servidores (`spaces`) → canais (`channels`) → tópicos (`threads`) →
comentários (`comments`)** + **reações** (emoji) + **moderação** (pré-moderação + reativa).
Tudo segregado por **audiência** (`adult` | `kids`), espelhando as duas vitrines. Runtime: **Bun**.
Linguagem: **TS (ESM)**. Framework HTTP: **Elysia**. Porta **3010**.

> Estado: **back-end COMPLETO e testado** (estrutura admin de spaces/canais + leitura do aluno
> com resolução de acesso + tópicos/comentários com pré-moderação + reações + badge de novidades +
> denúncias + fila de aprovação + ocultar/apagar/fixar/trancar + silenciar/banir + **anexos UGC**
> + **webhooks de concessão/revogação**) — **49 testes** (9 arquivos de integração, incl.
> `attachments`, `webhooks`, `hardening`). Migration `0000_luxuriant_krista_starr` (schema `hub` +
> 11 tabelas).
> **Anexos UGC + webhooks (06/2026): MONTADOS e testados.** O `server.ts` monta `attachmentsRoutes`
> (`POST /hub/attachments` registra o metadado `pending_upload`; `GET /hub/attachments/:id/resolve`
> autoriza e devolve o `storageRef` ao BFF) e `webhooksRoutes` (`POST /hub/webhooks/grant`, HMAC
> sobre o corpo BRUTO + dedupe por `x-delivery-id` → invalida o micro-cache de acesso do usuário).
> O presign/upload/serve direto browser↔R2 vive no BFF (`@sistemazero/member-shell` →
> community/community-kids). **PENDENTES:** a **UI admin de moderação** (a fila e as ações já
> existem na API) e o **deploy no Railway**. Os front-ends `/comunidade` (community + kids) já
> consomem tudo via gateway.

## Conceito central (decisões travadas)

1. **Hierarquia fórum:** `space` (servidor, ex.: "Comunidade do Curso X") → `channel` (fórum
   temático dentro do space) → `thread` (tópico/postagem, corpo em **Markdown**) → `comment`
   (resposta cronológica). Sem chat ao vivo; o "novidades" é um badge calculado na carga
   (`read_state.lastSeenAt` × `max(thread.lastActivityAt)`), não tempo-real.

2. **Acesso = `accessConfig` (jsonb, snapshot)** em space e canal —
   `domain/access/access-config.ts`. Três visibilidades:
   - `public` → qualquer aluno com **conta ativa**.
   - `course_gated` → quem tem **matrícula ativa** em ALGUM dos `courses` (slugs no members) **OU**
     a chave-mestra `all_courses` (só vitrine adult). Resolvido por **S2S ao members** (ver Acesso).
   - `role_gated` → quem tem um dos `roles` (RBAC do auth: superadmin/admin/staff/…).
   No **canal**, `accessConfig = null` **HERDA** o do space; quando definido, o veredito é feito em
   **AND** com o do space — **o canal só ESTREITA o acesso, nunca amplia** (invariante de segurança).

3. **Pré-moderação:** conteúdo (tópico/comentário) de **não-staff** em recurso com
   `requiresApproval=true` nasce `pending` — some para os colegas até um staff **aprovar**; o **autor
   vê o próprio pendente**. Staff publica `visible` direto. Resolução de `requiresApproval`: canal
   `null` herda do space. **Kids nasce com pré-moderação ligada por default** (`requiresApproval ??
   audience === 'kids'` na criação do space — decisão de segurança).

4. **Concorrência otimista:** `spaces`/`channels`/`threads`/`comments` têm coluna `version`; update
   confere a versão e bate → **`ConcurrencyConflict` (409)** se outra escrita venceu. Reorder de
   spaces/canais idem.

5. **Sem FK cross-schema:** o `hub` é dono do schema `hub` no Postgres compartilhado; `author_id`/
   `user_id`/`reporter_id`/`courses[]`/`roles[]` são **snapshots** do auth/members (sem FK para fora).

6. **Reação = toggle idempotente** por (alvo, usuário, emoji) — unique
   `reactions_target_user_emoji_uq`. Emoji limitado a ≤16 chars; **kids** tem **allowlist curada**
   (`domain/reactions/emoji.ts`, 12 emojis); adulto aceita qualquer emoji curto.

7. **Mute × Ban** (`mutes_bans`): **mute** = não posta (mas pode reagir); **ban** = não posta NEM
   reage. Escopo por **canal** (`channelId` preenchido) ou **servidor inteiro** (`channelId = null`);
   `expiresAt = null` = permanente. O `ThreadService`/`ReactionService` vetam na escrita
   (`UserMuted`/`UserBanned` → 403).

9. **Vitrine "Mural dos Criadores" (06/2026):** posts de PROJETO auto-publicados pela criança ao
   concluir a última aula de uma cadeia do Estúdio. São THREADS com `is_showcase=true`,
   `author_display_name` (snapshot do PRIMEIRO NOME — a vitrine EXIBE o autor, ao contrário do
   fórum que redige terceiros), `cover_image_url` (capa pública) e `showcase_idempotency_key`
   (UNIQUE = hash perfil:curso:cadeia; NULLs distintos → posts normais não colidem). Rota INTERNA
   `POST /hub/internal/showcase-thread` (`ShowcaseService` + `showcase.routes`): chamada pelo BFF em
   nome da criança (exige `x-internal-token`; `authorId` vem dos `X-Auth-User-*`), é criação de
   SISTEMA → **ignora `postingPolicy: 'staff_only'`** do canal do Mural. O CORPO só diz QUAL projeto
   (`lessonId`/`blockId`) e a capa; ver/comentar/reagir no Mural exige o produto. Nasce `visible`
   (decisão: aparece na hora; admin oculta/edita-corpo/exclui pela moderação). Idempotente:
   re-publicar devolve o existente (`deduped`). O Mural = 1 space kids `course_gated` + 1 canal
   `staff_only` (criança não posta livre, só comenta moderado + reage). ⚠️ **Defesa em profundidade
   — a rota é alcançável por QUALQUER conta ativa na borda (o BFF publica sem role → o
   `x-internal-token` NÃO é fronteira de confiança aqui; full review 18/06), então o CORPO não é
   confiável:** o `ShowcaseService` (1) **re-valida a ELEGIBILIDADE no members** via
   `getShowcaseEligibility` (S2S `GET /members/internal/showcase-eligibility`, fail-closed) — só
   publica quem REALMENTE concluiu o projeto. ⚠️ **`privileged` HONRADO (07/2026 — reversão):** o
   `ShowcaseService` REPASSA `actor.privileged` (`ShowcaseEligibilityArgs.privileged` → query
   `?privileged=true`) e o members honra — **EQUIPE (superadmin/admin/staff) PUBLICA no Mural p/
   TESTAR o fluxo inteiro** (chave-mestra virtual; consistente com a rota de aluno `showcase-payload`
   que já honrava `isPrivilegedActor` e com o passe-livre de produto). O papel vem do GATEWAY (aluno
   comum é sempre `privileged=false`; a rota S2S é inalcançável por quem forjaria o param), então NÃO
   é um furo. Antes: `privileged:false` fixo (equipe não ia ao Mural) → 403 → `eligible:false`; a
   trava impedia o admin de testar. O adapter ainda mapeia **403/404 → `eligible:false`** (resposta
   GRACIOSA: `PostingNotAllowedError`→403 limpo, NUNCA 500 "Erro interno") e mantém 401/5xx/timeout
   como throw fail-closed. Aluno comum publica de verdade só com conta REAL + matrícula + entrega;
   (2) usa título/resumo/audiência/curso/cadeia
   AUTORITATIVOS de lá (o corpo não dita conteúdo); (3) tira o `authorDisplayName` do header confiável
   **`x-auth-profile-name`** (claim `pfl.name` do gateway), nunca do corpo; (4) DERIVA a idempotência
   (`autor:curso:cadeia`); e EXIGE `space.audience === 'kids'` E canal `postingPolicy === 'staff_only'`
   (senão `PostingNotAllowedError`→403 — barra injeção cross-vitrine e em canal de postagem livre).
   `coverImageUrl` é **https-only** no DTO (parede infantil). NÃO afrouxar esses guards.
   **Variação KID-DRIVEN — "Compartilhar" do Estúdio (06/2026):** rota irmã
   `POST /hub/internal/showcase-thread-studio` (`ShowcaseThreadStudioBody` + `ShowcaseService.createFromStudio`)
   onde a CRIANÇA escreve a **descrição** (rascunho da IA, editado → vira o `body`) e o projeto ganha um
   **link público de jogar** (coluna `threads.play_id`, UUID do artefato → o card mostra "Jogar" →
   `/jogar/<play_id>`). REUSA TODAS as guardas do `create` (elegibilidade S2S fail-closed, destino kids +
   parede `staff_only` + allowlist, autor do header `x-auth-profile-name`) — NÃO afrouxar. Duas divergências
   DELIBERADAS: o `body` é a descrição da criança (não o `summary` do admin), mas o **TÍTULO continua
   AUTORITATIVO do members** (defesa em profundidade — a parede é curada); e a idempotência inclui o
   `clientIdempotencyKey` (duplo-clique/retry dedup-a). ⚠️ Desde 20/11/2026 republicar o MESMO projeto
   ATUALIZA o post (ver "Republicar atualiza o post do projeto" logo abaixo); a chave de idempotência
   segue valendo só para a 1ª publicação. Rota NOVA em
   `showcase.routes.ts` (mesma guarda de `x-internal-token`, mesmo `showcaseService`); gateway
   `hub-showcase-create-studio`.
   **Variação STANDALONE — Estúdio Completo (produto vendável, SEM aula, 06/2026):** rota
   `POST /hub/internal/showcase-thread-studio-standalone` (`ShowcaseThreadStudioStandaloneBody` +
   `ShowcaseService.createStandaloneShowcase`) para o "Compartilhar" do estúdio-produto da comunidade
   kids, onde NÃO há `lessonId`/`blockId` nem payload autoritativo do members. Logo `title` E
   `description` vêm da CRIANÇA (sanitizados/limitados — sem admin para ditar o título). A
   ELEGIBILIDADE deixa de ser "concluiu a aula" e vira **"a CONTA possui o produto do Estúdio"**:
   `members.checkAccess(accountId, ['estudio-completo'], ['estudio-completo'])` (fail-closed) exige
   `granted` OU `communities` OU `hasMasterKids` — o ref fixo `STUDIO_STANDALONE_ACCESS_REF` casa com o
   slug do produto no catálogo. ⚠️ **`actor.privileged` (equipe) faz BYPASS da posse (07/2026):**
   `owns=ownsClub=true` sem chamar o members — admin/staff publica (e testa o desafio) sem comprar o
   produto, espelhando o passe-livre da elegibilidade por aula e da rota `/members/access`. Demais
   guardas IDÊNTICAS (destino kids + parede `staff_only` + allowlist,
   autor do header de perfil, capa https-only). Idempotência = `autor:studio-standalone:clientKey`
   (sem curso/cadeia). Com `sourceProjectId` o projeto ganha identidade e republicar ATUALIZA o post. Gateway `hub-showcase-create-studio-standalone` (segmento
   literal distinto de `showcase-thread-studio` — sem colisão de prefixo).
   **Republicar atualiza o post do projeto (20/11/2026, migration `0024`):** cada post de vitrine guarda
   a identidade do PROJETO em `threads.showcase_source_key` (hash derivado no `ShowcaseService`, índice
   único parcial): aula = autor + curso + cadeia (ou bloco); oficina = autor + workspace; Estúdio livre =
   autor + audiência + `sourceProjectId` (o id do projeto, vindo do BFF; sem ele, cliente antigo, cada
   publicação segue criando um post). O `prepare` devolve **`{state:'existing', playId, thread}`** quando o
   projeto já tem post (sem reserva) e o BFF chama `POST /hub/internal/showcase-thread-studio[-standalone]/update`
   (`updateFromStudio`/`updateStandaloneShowcase`): MESMAS guardas da criação; troca `body`, capa (só
   quando vem), `title` (no livre; na aula o do members) e `studio_meta`, e carimba **`game_updated_at`**
   (selo "Atualizado", `ThreadView.gameUpdatedAt`). Mantém id, `play_id`, `created_at`,
   `last_activity_at` (a ordem do Mural não muda), `challenge_key` (o desafio fica no mês da 1ª
   publicação), jogadas, comentários e reações, e NÃO dispara `notify*` (sem XP/marco/desafio repetido).
   Devolve `previousCoverUrl` para o BFF apagar a capa trocada. `asNewPost` ("Publicar como jogo novo")
   cria outro post e a chave passa a ele (o `createShowcaseInTransaction` tira a chave de quem a tinha).
   `deleted`/`rejected` zeram a chave (a próxima publicação cria um post); `hidden` mantém e a
   atualização vale, oculta. **Adoção** de posts antigos: na aula pela reserva finalizada do mesmo
   `{lessonId, blockId}`; no livre pelo `adoptPlayId` (o link local Pro/Python), sempre do próprio autor.
   `POST /hub/internal/showcase-source` (status do botão) e `POST /hub/internal/showcase-thread-studio/touch`
   (restaurar versão carimba `game_updated_at`). Testes: `tests/integration/showcase-update.test.ts` e
   `tests/db/showcase-source-repository.test.ts`.
12. **Plays + jornada + Desafio do mês (Fase 5, 07/2026):**
   - **Contador de jogadas:** `threads.plays_count` (vaidade, best-effort). O incremento é
     FUNDIDO no resolve do link público: `GET /hub/internal/studio-play/:playId?count=1` vira
     `UPDATE ... SET plays_count = plays_count + 1 WHERE play_id AND is_showcase AND
     status='visible' RETURNING id` (1 round-trip; o RETURNING responde o "visível?").
     **NÃO bump-a `version`** (jogar não é edição — um play concorrente não pode 409-ar a
     moderação). O DEDUPE por `ip:playId` (TTL 30min) é do BFF (member-shell) — o hub não
     conhece o IP real. Sem `count` → SELECT puro (revalidações não inflam).
   - **Gamificação do standalone + marcos de plays (retenção pós-cursos, 07/2026):** o
     `createStandaloneShowcase` dispara `members.notifyStandaloneShowcase({userId, accountId,
     audience:'kids', playId})` (fire-and-forget best-effort, `POST /members/webhooks/
     showcase-standalone` via `postSignedWebhook` — marco `studio_published` + XP diário de
     publicar no members; notifica mesmo no `deduped`). E o RETURNING do plays_count agora devolve
     também `playsCount` novo + `authorId`/`authorAccountId` (snapshots): quando o hit CRUZA
     exatamente **10 ou 100**, o `isPlayable` dispara `members.notifyPlaysMilestone(...)`
     (`POST /members/webhooks/plays-milestone` → badges plays-10/plays-100 + troféu; crossing 1×
     garantido pelo UPDATE atômico). Rota S2S nova **`POST /hub/internal/play-check`**
     (`internal.routes.ts`, HMAC — members→hub): `{playId}` → `{visible, authorId}` — validação
     anti-farm do marco de REMIX do members (SELECT puro, validar não é jogar; `authorId` NUNCA sai
     na rota pública do /jogar, que segue projetando só visible+1º nome).
   - **Jornada:** `GET /hub/my-showcase-stats` (rota de ALUNO, JWT no gateway) →
     `{published, plays}` agregado NO banco (`showcaseStatsByAuthor`, usa o
     `threads_author_status_idx`) — "seus jogos já foram jogados N vezes" do kids.
   - **Limpeza de R2 na moderação (07/2026):** ocultar/apagar um post do Mural já revoga o
     `/jogar` (o resolve exige `is_showcase AND status='visible'`), mas os artefatos R2 do jogo
     ficavam órfãos. Agora, ao **APAGAR** (delete TERMINAL; `hide` é reversível e NÃO limpa) uma
     thread `is_showcase` com `play_id`, o `ModerationService.deleteThread` dispara
     `StudioArtifactGateway.cleanupShowcaseArtifacts({playId, coverUrl})` — adapter HTTP S2S
     `createStudioArtifactHttpGateway` (`infrastructure/gateways/studio-artifact-http.gateway.ts`,
     espelha o `postSignedWebhook`: HMAC canônico + retry, **best-effort, NUNCA lança**, fire-and-
     forget) → `POST {KIDS_BFF_BASE_URL}/api/studio/cleanup`. O R2 é do BFF do kids (member-shell),
     que apaga o snapshot jogável (privado) + a capa (pública). Sem `KIDS_BFF_BASE_URL` →
     `noopStudioArtifactGateway`. Port em `domain/ports/studio-artifact-gateway.port.ts`.
   - **Desafio do MÊS (game jam):** `threads.challenge_key` (`m:YYYY-MM`). No
     `createStandaloneShowcase`, a tag do corpo é VALIDADA: formato + mês CORRENTE
     recomputado em SP (`currentChallengeKey` local, mesma régua do members) + posse de
     `estudio-completo` E `clube-dos-criadores` (as DUAS refs na MESMA chamada
     `members.checkAccess`). Reprovada → o post é gravado **SEM a tag (drop SILENCIOSO)** —
     a publicação da criança NUNCA falha por causa do desafio. Thread com a tag →
     `members.notifyChallengeEntry` (fire-and-forget best-effort, webhook direto
     `POST /members/webhooks/challenge` HMAC + retry — helper `postSignedWebhook`
     compartilhado com o notify do showcase); o members deduplica por mês. Filtro
     `?challenge=m:YYYY-MM` no `GET /hub/channels/:id/threads` (prateleira do Mural, índice
     parcial). `ThreadView` expõe `playsCount` + `challengeKey`.
   - **Report dos pais (Lote E):** rota S2S **`POST /hub/internal/showcase-by-authors`**
     (`interfaces/http/routes/internal.routes.ts`, HMAC canônico `GATEWAY_HMAC_SECRET` no hook
     `transform` — mesmo padrão dos webhooks de entrada; consumida SÓ members→hub via
     `HUB_BASE_URL`): body `{authorIds ≤50, from, to}` (janela ≤45 dias) → threads de vitrine
     VISÍVEIS desses autores no período (`listShowcaseByAuthors` no repo) com
     `{authorId, title, playId, publishedAt}` — alimenta os "jogos da semana" do e-mail/tela dos
     pais. ⚠️ **NUNCA expor no gateway**: a rota devolve playIds de QUALQUER autor — na borda
     vazaria jogos entre famílias; o portão de família é do members (só manda os profileIds da
     conta autenticada).
   - **Perfil público kids (07/2026):** rota IRMÃ **`POST /hub/internal/showcase-by-author`**
     (mesmo hook HMAC, NUNCA no gateway): body `{authorId, limit?≤50 (default 24)}` → TODOS os
     posts de vitrine VISÍVEIS de UM autor, mais recentes primeiro, **com a CAPA**
     (`{title, playId, coverImageUrl, createdAt}`; `listShowcaseByAuthor` no repo — a variante do
     report OMITE a capa e tem janela ≤45 dias, esta NÃO tem janela). Alimenta a seção "Jogos
     publicados no Mural" do perfil público (`/crianca/[id]`). O members só monta a seção num
     perfil PÚBLICO (opt-in dos pais); os jogos já são públicos no `/jogar`.
   - **Uso por ferramenta do admin (08/2026):** rota S2S **`POST /hub/internal/activity-by-authors`**
     (mesmo hook HMAC, NUNCA no gateway): body `{authorIds 1..50}` (duplicados dedup-ados) → UM item
     por id `{authorId, clubThreads, clubComments, lastClubActivityAt, showcasePublished,
     showcasePlays, lastShowcaseAt}` — Clube = conteúdo `visible` NÃO-vitrine (comentário conta pelo
     TÓPICO-PAI não-vitrine; mesma régua do XP), Mural = vitrines visíveis + soma de plays; TODO id
     pedido volta (sem atividade → zeros/nulls). `ThreadRepository.activityByAuthors` dispara os 3
     GROUP BY independentes em paralelo, em lote e nunca N+1; comentário só conta quando o tópico
     pai também está visível. Testes em `internal-activity.test.ts` + Postgres real no `tests/db`.
13. **Snapshot de autor + nomes clicáveis (06/2026):** todo tópico/comentário guarda no CREATE um
   snapshot do **primeiro nome** (`author_display_name`) e da **flag pública** (`author_public`) do
   autor — alimenta os **nomes clicáveis** do Mural e do fórum kids (clube). A fonte é SEMPRE
   confiável (headers do gateway), nunca o corpo: `resolveDisplayName` tira o nome de
   `x-auth-profile-name` (claim `pfl.name` — nome da CRIANÇA em sessão de perfil) com fallback em
   `x-auth-user-name`, e fica só o 1º token (default `'Criador'`); `resolveProfilePublic` lê
   `x-auth-profile-public === 'true'` (claim `pfl.pub` — opt-in dos pais), default `false`
   (segurança infantil). Ambos viram `Actor.displayName`/`Actor.profilePublic` (em `auth.ts`),
   gravados pelo `ThreadService` em `authorDisplayName`/`authorPublic` na criação de thread E de
   comment. As views (`thread-views.ts`) e os tipos de domínio (`thread.ts`) expõem
   `authorDisplayName`/`authorPublic`; **o hub só transporta o snapshot — quem decide se o nome
   vira LINK p/ o perfil público é o BFF** (expõe o link só quando `authorPublic === true`). É
   SNAPSHOT no create: renomear/trocar a privacidade depois NÃO reescreve posts antigos (histórico
   imutável, como `authorId`).

14. **Full review do Clube dos Criadores (07/2026, EM PRODUÇÃO):** lote de contrato que promove o
   Clube a fórum kids de 1ª classe — recompensa, cross-link com o Mural e notificações de resposta.
   - **Snapshot da CONTA no autor (`author_account_id`):** todo tópico/comentário grava no CREATE —
     além de `authorId`/`authorDisplayName` — o `authorAccountId` (`Actor.accountId`), a **chave de
     coorte** da gamificação. Nullable (legado/vitrine). É o dono ORIGINAL do conteúdo, necessário
     porque a recompensa do Clube é dada na APROVAÇÃO (o ator ali é o moderador, não a criança).
     Domain `Thread`/`Comment` + `CreateThreadInput`/`CreateCommentInput` ganharam `authorAccountId`;
     `ThreadService.createThread`/`createComment` passam `actor.accountId`.
   - **Cross-link Mural↔Clube — `playId` no `createThread` ("Mostrar meu jogo no Clube"):**
     `CreateThreadInput.playId?` + DTO `CreateThreadBody.playId: t.Optional(UUID|Null)`. A criança
     referencia um `/jogar/<id>` REAL; o `ThreadService.createThread` **VALIDA** via
     `hasVisibleShowcasePlayId(playId)` (recusa `PostingNotAllowedError`→403 se não for post de
     vitrine VISÍVEL) e grava em `threads.play_id`. ⚠️ A **fronteira de segurança é o HUB** — a
     autoria no app é só filtro de UX; NÃO afrouxar a validação.
   - **Notificações "novas respostas" — `GET /hub/my-threads` (rota de ALUNO, JWT + `x-internal-token`):**
     `ThreadService.listMyThreads(actor)` → `{items:[{id,title,slug,channelId,commentCount,
     lastActivityAt,playId}]}`, SÓ do PRÓPRIO autor via `ThreadRepository.listByAuthor(authorId,
     limit)` (usa `threads_author_status_idx`; NUNCA vaza autor de terceiro). O literal
     `/hub/my-threads` (2 segmentos) não colide com `/hub/threads/:id`. Gateway `hub-my-threads`.
     Alimenta o sino "novas respostas nas suas conversas" (o app diffa `commentCount` contra um
     baseline local).
   - **Recompensa na APROVAÇÃO (webhook hub→members):** XP/badge do members disparados no
     `approveThread`/`approveComment` SÓ p/ kids — ver Acesso & integrações.

10. **Teaser "visível mas bloqueado" (06/2026):** `spaces.teaser_when_locked`. Quando ligado, um
   servidor que o aluno NÃO acessa aparece na listagem/detalhe com `locked:true` (só nome/ícone/
   descrição) em vez de sumir — `AccessResolutionService.resolveSpaceVisibility` ANOTA em vez de
   filtrar; `listSpaces`/`getSpace` mostram o teaser. O CONTEÚDO segue gated: `canAccessSpace`/
   `canAccessChannel`/`listChannels` NÃO mudam (403 em `/channels` quando locked — backstop à prova
   de vazamento). Default `false` = comportamento clássico (some sem acesso) → zero regressão adulta.
8. **Estados de conteúdo** (`content_status`): `pending` → `visible` (aprovar) / `rejected` (recusar);
   `visible` → `hidden` ou `rejected` (recusa do Mural auto-publicado + recado ao aluno);
   qualquer estado NÃO-deleted → `deleted` (apaga, auditado). As transições
   são condicionais/atômicas no repositório; ação repetida ou incompatível →
   `INVALID_MODERATION_STATE` (409), sem reabrir `rejected`/`deleted`. `pin`/`unpin` e
   `lock`/`unlock` são flags ortogonais (`is_pinned`/`is_locked`). Toda ação de moderação grava
   auditoria em `moderation_actions` (**best-effort** — falha de log não derruba a ação).

## Arquitetura (DDD + Hexagonal — espelha members/catalog/auth)

```
src/
├── domain/                      # Núcleo puro (sem framework)
│   ├── shared/errors.ts         #   DomainError base
│   ├── hub-errors.ts            #   erros tipados (404/403/400/409 — ver error-handler)
│   ├── access/access-config.ts  #   Visibility, AccessConfig, normalizeAccessConfig
│   ├── space/space.ts           #   tipos Space/Channel/Audience/PostingPolicy
│   ├── thread/thread.ts         #   tipos Thread/Comment
│   ├── reactions/emoji.ts       #   isAllowedEmoji() + KIDS_EMOJI_ALLOWLIST
│   ├── moderation/mute-ban.ts   #   MuteBanKind
│   └── ports/                   #   PORTAS (interfaces): community-admin/community-read/
│                                #     thread/reaction/moderation/read-state repos + members-gateway
├── application/                 # Casos de uso (orquestram as portas)
│   ├── read-community/          #   listSpaces/getSpace/listChannels (com acesso + novidades)
│   ├── threads/                 #   create/list/get/edit thread + comment (pré-moderação, vetos)
│   ├── reactions/ read-state/   #   react/unreact (toggle) + markSeen (badge)
│   ├── moderation/              #   moderation.service (fila/hide/delete/pin/lock/mute/ban) + report.service
│   ├── community-admin/         #   SpaceAdminService + ChannelAdminService (CRUD + reorder)
│   ├── access/                  #   AccessResolutionService (RBAC + course_gated S2S + micro-cache)
│   ├── mappers/                 #   domain → views HTTP (public/admin/moderation/thread)
│   ├── cursor.ts  slug.ts       #   paginação opaca + threadSlug(title, id)
├── infrastructure/
│   ├── config/env.ts            #   Zod fail-fast (ver Config)
│   ├── cache/micro-cache.ts     #   K→V TTL com invalidateUser()
│   ├── persistence/drizzle/     #   schema.ts + db.ts + pg-errors.ts + migrations/ + 7 repos
│   ├── gateways/members-http.gateway.ts  #  S2S → POST /members/internal/access-check
│   └── observability/sentry.ts  #   initSentry/withSentryMirror
├── interfaces/http/
│   ├── server.ts                #   app Elysia (teto de corpo + raw-body p/ HMAC + erro central + Swagger fora de prod)
│   ├── routes/                  #   health/spaces/threads/reactions/report/admin/moderation
│   ├── dtos.ts                  #   TypeBox (params/query/body) — uuid validado na borda
│   ├── auth.ts                  #   requireAdmin/assertInternalCaller/resolveUserId
│   ├── error-handler.ts  raw-body.ts  webhook-auth.ts
├── composition-root.ts          # injeção de dependências (ÚNICO lugar que instancia adapters) + retenção
└── index.ts                     # loadEnv → createApplication → start (SIGINT/SIGTERM, graceful)
```

**Regra de ouro:** `interfaces → application → domain`; `infrastructure` implementa as portas do
domínio. O domínio NUNCA importa de infra/app. `composition-root.ts` é fábrica pura (sem container DI).

## Comandos (de dentro de `packages/hub`)

| Ação | Comando |
| --- | --- |
| Dev (watch) | `bun run dev` |
| Start | `bun run start` |
| Testes | `bun test` (rode com **sandbox off** — ver gotchas dos demais pacotes) |
| Typecheck | `bun run typecheck` (ou da raiz: `bun run --filter '@sistemazero/hub' typecheck`) |
| Lint (Biome) | `bun run check` / `check:fix` |
| Migrations | `bun run db:generate` / `db:migrate` / `db:push` |

## HTTP (todas as rotas são consumidas via api-gateway)

O gateway autentica (JWT/HMAC), aplica RBAC + rate limit e injeta os headers confiáveis
(`X-Auth-User-*` + `x-internal-token`). O serviço **exige o `x-internal-token`** (defesa em
profundidade) em TODAS as rotas de aluno e admin; o RBAC real é do gateway, o serviço confere os
`X-Auth-User-*` (`requireAdmin`, controlável por `REQUIRE_ADMIN` em dev). Os rate limits abaixo são
os do gateway (`gateway.config.ts`).

**Saúde** (sem auth): `GET /health` (liveness), `GET /readyz` (banco alcançável — healthcheck Railway).

**Aluno** (JWT + conta ativa + `x-internal-token`):

| Método | Path | O quê | Rate (gw) |
| --- | --- | --- | --- |
| GET | `/hub/spaces` | lista servidores visíveis (`?audience=adult\|kids`) | 300/min |
| GET | `/hub/spaces/:slug` | detalhe do servidor | 300/min |
| GET | `/hub/spaces/:slug/channels` | canais do servidor (com badge de novidades) | 300/min |
| GET | `/hub/channels/:id/threads` | tópicos do canal (cursor `?cursor=&limit=`; ordem `?sort=activity\|recent\|plays`, ver "Filtros do Mural") | 300/min |
| POST | `/hub/channels/:id/threads` | cria tópico `{title, body, playId?}` (pré-moderação; `playId` = cross-link Mural↔Clube, valida vitrine visível) | 60/min · 64KB |
| GET | `/hub/threads/:id` | detalhe do tópico | 300/min |
| PATCH | `/hub/threads/:id` | edita tópico (autor ou staff) `{body}` | 60/min · 64KB |
| GET | `/hub/threads/:id/comments` | comentários (cursor cronológico) | 300/min |
| POST | `/hub/threads/:id/comments` | comenta `{body, replyToId?}` | 60/min · 64KB |
| PATCH | `/hub/comments/:id` | edita comentário (autor) | 60/min · 64KB |
| POST/DELETE | `/hub/threads/:id/reactions[/:emoji]` | adiciona/remove reação | 120/min |
| POST/DELETE | `/hub/comments/:id/reactions[/:emoji]` | idem comentário | 120/min |
| POST | `/hub/channels/:id/seen` | marca canal como visto (badge) | 120/min |
| POST | `/hub/threads/:id/report` · `/hub/comments/:id/report` | denúncia `{reason}` | 120/min |
| GET | `/hub/my-threads` | minhas conversas (SÓ do próprio autor) → `{items:[{id,title,slug,channelId,commentCount,lastActivityAt,playId}]}` p/ o sino "novas respostas" | 300/min |

**Admin** (`/hub/admin/*` — JWT + RBAC: LEITURA staff+, ESCRITA admin+; `x-internal-token`).
Estrutura (`admin.routes.ts`): `GET/POST /hub/admin/spaces`, `POST /hub/admin/spaces/reorder`,
`GET/PATCH/DELETE /hub/admin/spaces/:id`, `POST /hub/admin/spaces/:id/channels`,
`POST /hub/admin/spaces/:id/channels/reorder`, `PATCH/DELETE /hub/admin/channels/:id`. Moderação
(`moderation.routes.ts`): `GET /hub/admin/pending[?audience=kids|adult&limit&offset]`, `POST /hub/admin/threads/:id/{approve,reject,
hide,delete,pin,unpin,lock,unlock}` e `…/comments/:id/{approve,reject,hide,delete}`,
`GET /hub/admin/reports[?audience=kids|adult&limit&offset]` + `POST /hub/admin/reports/:id/resolve` `{action}`,
`GET /hub/admin/attachments/:id/resolve` (anexo privado para investigação, inclusive alvo oculto),
`POST /hub/admin/{mutes,bans}` + `POST /hub/admin/{mutes,bans}/remove`, `GET /hub/admin/mutes-bans`.
> ⚠️ Mute/ban são `/mutes` e `/bans` (não `/mute`/`/unmute`); remoção é `POST …/remove`, não DELETE.
> A audiência é filtrada no repositório antes do `limit/offset`; denúncias devolvem a
> audiência canônica do servidor mesmo quando o conteúdo denunciado já foi removido.

**Exclusão de usuário (purga, 06/2026):** `DELETE /hub/admin/users/:id/data[?profileIds=<csv>]`
(`PurgeUserDataService` + `DrizzleUserDataPurgeRepository`) — parte da exclusão de usuário pelo
painel: apaga o ESTADO DE INTERAÇÃO do usuário (reações, `read_state`, `mutes_bans`) por
`user_id IN (conta, ...perfis)` numa transação. Conteúdo autorado (threads/comments) é PRESERVADO
(histórico imutável; `author_id` é snapshot). Idempotente; sucesso → **204**. Gateway:
`hub-admin-user-purge` (DELETE, `roles:['superadmin']` — rota EXPLÍCITA vence o wildcard
`hub-admin-write` por especificidade, fixando superadmin-only).

**Anexos + webhook (MONTADOS — `server.ts` usa `attachmentsRoutes` e `webhooksRoutes`):**
`POST /hub/attachments` (registra o metadado `pending_upload`; JWT + `x-internal-token`),
`GET /hub/attachments/:id/resolve` (autoriza pelo acesso ao conteúdo-pai e devolve o `storageRef`
ao BFF — NUNCA ao browser), `GET /hub/admin/attachments/:id/resolve` (staff+, política
EXCLUSIVA da moderação: continua lendo anexos de conteúdo oculto/rejeitado sem abrir esse acesso
ao aluno) e `POST /hub/webhooks/grant` (HMAC sobre o corpo BRUTO + dedupe por
`x-delivery-id` → `access.invalidate(userId)`). O arquivo em si não passa pelo hub: presign/upload/
download direto browser↔R2 são mintados pelo BFF (member-shell).

## Modelo (schema `hub`, Postgres compartilhado `sistemazero` :5433)

11 tabelas, `pgSchema('hub')`, migration `0000`. Enums: `audience`, `space_status`, `visibility`,
`posting_policy`, `content_status`, `reaction_target`, `report_target`, `report_status`,
`moderation_kind`, `mute_ban_kind`, `attachment_kind`, `attachment_status`.

- **`spaces`** — servidor (`slug` único, `audience`, `accessConfig` jsonb, `requiresApproval`,
  `sortOrder`, `status active|archived`, `version`).
- **`channels`** — canal (FK→space cascade, `slug` único no space, `accessConfig` **nullable=herda**,
  `postingPolicy members|staff_only`, `requiresApproval` **nullable=herda**, `version`).
- **`threads`** — tópico (FK→channel, `authorId`, `title`, `slug` único no canal, `body` Markdown,
  `isPinned`, `isLocked`, `status`, `commentCount`, `lastActivityAt`, `version`). Autor (snapshot p/
  nomes clicáveis): `author_display_name` (1º nome), **`author_public`** (bool, default `false`) e
  **`author_account_id`** (conta do responsável no create — chave de coorte da recompensa do Clube;
  nullable p/ legado/vitrine). Vitrine: `is_showcase`, `cover_image_url`, `showcase_idempotency_key` (UNIQUE) e
  **`play_id`** (UUID do artefato jogável — só na vitrine do Estúdio; alimenta o "Jogar" público). Índices:
  `(channel,status,lastActivity)` p/ listagem, `(author,status)` p/ "meus pendentes".
- **`comments`** — comentário (FK→thread, `authorId`, `body`, `status`, `replyToId`, `version`) +
  snapshot de autor `author_display_name` + `author_public` (bool, default `false`) +
  **`author_account_id`** (nullable — coorte da recompensa do Clube) p/ nome clicável e recompensa.
- **`attachments`** — metadado UGC (`ownerId`, `threadId`/`commentId` nullable, `kind`,
  `storageRef = r2ugc:<key>` — nunca exposto ao browser, `mime`/`sizeBytes`/dims/`durationSeconds`,
  `status pending_upload|ready`).
- **`reactions`** — toggle (unique `(targetType,targetId,userId,emoji)`).
- **`read_state`** — `lastSeenAt` por (usuário, canal) — unique.
- **`reports`** — denúncia (`targetType`, `spaceId`, `reporterId`, `reason`, `status
  open|resolved|dismissed`).
- **`moderation_actions`** — auditoria (kind + alvos + `moderatorId` + `expiresAt`).
- **`mutes_bans`** — silenciamento/banimento ativo (`userId`, `spaceId`, `channelId` nullable,
  `kind`, `expiresAt` nullable).
- **`processed_webhooks`** — dedupe de webhooks de entrada (`deliveryId` PK, retenção configurável).

## Acesso & integrações

**S2S members** (`infrastructure/gateways/members-http.gateway.ts`): para `course_gated`, o
`AccessResolutionService` chama `POST {MEMBERS_BASE_URL}/members/internal/access-check`
`{userId, courseRefs}` → `{granted[], hasMaster}`, com `x-internal-token = MEMBERS_INTERNAL_TOKEN`,
timeout `MEMBERS_REQUEST_TIMEOUT_MS` (5s default) e **fail-closed** (erro → sem acesso).
⚠️ **Sessão de perfil (PR3):** o `userId` enviado ao access-check é o **`Actor.accountId`**
(`x-auth-account-id ?? x-auth-user-id` — a matrícula é da CONTA do responsável), NÃO o
`Actor.userId` (que é o PERFIL de criança em sessão de perfil — usado só para AUTORIA de
tópicos/comentários/reações). `resolveActor` preenche os dois; o course-gated usa `accountId`. Resultado em
**micro-cache** por `(userId, spaceId/courseRefs)` com TTL `accessCacheTtlMs` (30s prod / 0 fora);
`invalidateUser()` existe p/ o futuro webhook de grant/revoke.

⚠️ **Notifica o members ao PUBLICAR no Mural (nível do aluno, 06/2026):** após criar a thread de
vitrine (`ShowcaseService.create`/`createFromStudio` — NÃO o standalone, que não tem curso), o hub
chama `members.notifyShowcasePublished({userId, accountId, courseId, audience})` →
`POST {MEMBERS_BASE_URL}/members/webhooks/showcase` assinado com **HMAC** (`GATEWAY_HMAC_SECRET`,
canônico `<MÉTODO>.<path>.<corpo>` + `x-delivery-id`) — o members grava o marco `course_showcased`
que, junto de `course_complete`, faz o aluno subir de nível (rank Noob→God). **Best-effort + FIRE-AND-
FORGET**: o `ShowcaseService` chama com `void` (NÃO `await`) — a thread já está salva e o nível é
consistência eventual, então não pendura a resposta de "Publicar" se o members estiver lento (o adapter
tem retries internos + timeout e ENGOLE erro, logando `members.showcase_notify_*`; NUNCA lança). O
members é idempotente por user+curso (notifica mesmo no `deduped`, recuperando uma 1ª falha). Sem
`hmacSecret` (não setado) = no-op silencioso. Usa as envs JÁ existentes `MEMBERS_BASE_URL` +
`GATEWAY_HMAC_SECRET` (nenhuma env nova).

⚠️ **Recompensa do Clube na APROVAÇÃO (webhook hub→members, 07/2026):** porta
`MembersGateway.notifyClubContribution({userId, accountId, audience, kind: 'thread'|'comment',
contentId})` (impl em `members-http.gateway.ts`, `CLUBE_WEBHOOK_PATH = /members/webhooks/clube`, via
o `postSignedWebhook` JÁ existente — HMAC canônico, best-effort, **NUNCA lança**). Disparada no
`ModerationService.approveThread`/`approveComment` **SÓ** para audiência `kids` e conteúdo com
`authorAccountId` (não-vitrine), **fire-and-forget** (`void`). Por que na APROVAÇÃO e não no create: o
conteúdo kids nasce `pending` e só "conta" quando um staff libera; o ator da aprovação é o MODERADOR,
então a recompensa vai para o `authorAccountId` snapshot do post (NÃO para o moderador). XP/badge são
do MEMBERS (thread **+5 XP**, comment **+3 XP**, badge `clube-primeiro-post`). O `ModerationService`
passou a receber `communityRead` + `members` **opcionais** (ausentes = no-op — testes que não
exercitam a recompensa); o `composition-root` os injeta. Reusa `MEMBERS_BASE_URL` +
`GATEWAY_HMAC_SECRET` (nenhuma env nova).
⚠️ **Comentário no MURAL ≠ Clube (reforma das missões 07/2026):** o `rewardOnApprove` agora RAMIFICA
pelo tópico-pai — comentário aprovado num post de VITRINE (`thread.isShowcase`) dispara
`MembersGateway.notifyMuralComment({userId, accountId, audience, commentId})` (`MURAL_COMMENT_WEBHOOK_PATH
= /members/webhooks/mural-comment`, mesmo `postSignedWebhook`) → marco `mural_comment` (missão universal
"comentar no Mural"); comentário no fórum do Clube (ou tópico) segue no `notifyClubContribution`. O
`resolveCommentAuthor` passou a devolver o `isShowcase` REAL do tópico-pai (era `false` fixo → tudo virava
`clube_comment`). Tópico de vitrine NÃO recompensa (a publicação já rende `course_showcased`).

⚠️ **Motivo da moderação → RECADO ao aluno (canal de retorno, 07/2026):** ao ESCONDER/RECUSAR um jogo
do Mural COM um motivo, o `ModerationService.hideThread`/`rejectThread` (param novo `reason?` +
`moderatorName?`) dispara `MembersGateway.notifyMuralModerationMessage({userId, accountId, audience,
contextRef, reason, moderatorName, title})` (`MURAL_MESSAGE_WEBHOOK_PATH = /members/webhooks/mural-message`,
mesmo `postSignedWebhook`) → mensagem `teacher` numa conversa `mural_publication` no members (ver
members §Conversas com o professor). O `maybeNotifyModerationReason` gate: **só post de VITRINE
(`isShowcase`) kids** (o post de vitrine NÃO guarda `authorAccountId` → a conversa é keyada pelo
`authorId`/perfil; `accountId` vai como snapshot, pode ser null); `contextRef = thread.id` (id do
tópico no hub, **texto**); `moderatorName` = `resolveDisplayName(headers)` (1º nome do staff, do
gateway). SEM `reason` = moderação silenciosa (comportamento antigo). **Best-effort, fire-and-forget,
NUNCA lança.** O `reason` é lido do corpo SEM schema (`reasonFromBody`) nas rotas `POST /hub/admin/
threads/:id/{hide,reject}` — POST sem corpo continua válido (não quebra chamadores existentes). O
members deduplica por id determinístico da entrega. Reusa `MEMBERS_BASE_URL` + `GATEWAY_HMAC_SECRET`
(nenhuma env nova).

**R2 (anexos UGC):** o hub só guarda metadado; o presign/upload/HEAD vivem no BFF (member-shell/
community). Buckets `testes-ugc` (dev) / `comunidade-sistema-zero-ugc` (prod). **Fluxo ainda não
ligado** (ver Estado).

**Sentry:** `observability/sentry.ts` (`SENTRY_DSN` ausente = desligado); `withSentryMirror` espelha
o logger.

## Config (env.ts — Zod fail-fast)

- **Sempre:** `DATABASE_URL`, `GATEWAY_HMAC_SECRET` (≥16). `HOST` default `::` (dual-stack — private
  networking IPv6 do Railway). `PORT` 3010. `MAX_REQUEST_BODY_BYTES` 64KB.
- **Obrigatórios em produção** (refine): `INTERNAL_API_TOKEN` (≥16 — o `x-internal-token` que o
  gateway injeta, MESMO valor do `HUB_INTERNAL_TOKEN` do gateway) e `MEMBERS_INTERNAL_TOKEN` (≥16 —
  o members exige na rota S2S).
- Outros: `MEMBERS_BASE_URL`, `ACCESS_CACHE_TTL_MS`, `HMAC_TOLERANCE_SECONDS` (300), `REQUIRE_ADMIN`
  (default `true`; `false` em dev sem gateway), limites de anexo por tipo
  (`ATTACHMENT_MAX_{IMAGE,PDF,DOCUMENT,AUDIO,VIDEO}_BYTES` + `ATTACHMENT_MAX_PER_POST`),
  `PROCESSED_WEBHOOKS_RETENTION_DAYS` (30) + `RETENTION_CLEANUP_INTERVAL_MS` (6h) +
  `ATTACHMENT_ORPHAN_RETENTION_HOURS` (24 — poda anexos `pending_upload` nunca vinculados; o
  objeto no R2 é coletado pelo BFF, dono do bucket) + **`KIDS_BFF_BASE_URL`** (opcional; ex.:
  `http://community-kids.railway.internal:3008`) + `KIDS_BFF_REQUEST_TIMEOUT_MS` (4s) — liga a
  **limpeza de R2 na moderação** (ver abaixo); ausente = no-op. Assina com o `GATEWAY_HMAC_SECRET`
  já existente (sem env de segredo nova).

Segredos que precisam **bater entre serviços** (ver `.env.example` quando criado):
`HUB_INTERNAL_TOKEN` (gateway) = `INTERNAL_API_TOKEN` (hub); `MEMBERS_INTERNAL_TOKEN` (hub) =
`INTERNAL_API_TOKEN` (members); `GATEWAY_HMAC_SECRET` (gateway = hub, p/ os webhooks de grant).

## Deploy

`Dockerfile` (oven/bun, context = raiz do repo) + `railway.json` (`healthcheckPath: /readyz`,
`preDeployCommand: db:migrate`, watchPatterns hub+core). `drizzle.config.ts` usa
`schemaFilter: ['hub']` + journal próprio `hub_migrations` (NÃO compartilhe `__drizzle_migrations`).
⚠️ **Migrations (06/2026):** `0002` (`community_gated`) existia mas NÃO estava no `meta/_journal.json` —
um fresh DB pulava o enum. Consertado: `0002` virou `ADD VALUE IF NOT EXISTS` (re-rodar é no-op) +
`0002`/`0003` journaled. `0003_add_play_id` (`ADD COLUMN IF NOT EXISTS play_id`).
`0004_add_author_display_public` (`ADD COLUMN IF NOT EXISTS` de `comments.author_display_name` +
`comments.author_public` + `threads.author_public` — snapshot de autor p/ nomes clicáveis; o
`threads.author_display_name` já vinha da `0001`). **`0005_plays_challenge` (Fase 5, 07/2026 —
escrita à MÃO, journaled — APLICADA (local+prod, PR #68, 10/07/2026)):** `threads.plays_count` int NOT NULL DEFAULT 0 +
`threads.challenge_key` text + índice PARCIAL `threads_play_id_idx (play_id) WHERE play_id IS NOT
NULL` (conserta o seq scan pré-existente do resolve do /jogar) + índice parcial
`threads_channel_challenge_idx (channel_id, challenge_key)`. ⚠️ O `db:generate` re-emite as linhas de `play_id`
(0003) e `community_gated` (0002) por DRIFT do snapshot — REMOVA-as do SQL gerado (já aplicadas).
**`0006_clube_author_account` (full review do Clube, 07/2026 — escrita à MÃO, journaled, APLICADA):**
`ALTER TABLE hub.threads ADD COLUMN IF NOT EXISTS author_account_id text` + o mesmo em `hub.comments`
(snapshot da CONTA do responsável no create — chave de coorte da recompensa do Clube na aprovação;
nullable p/ legado/vitrine).
**`0007_studio_meta` (gate de nível do remix, 24/07/2026 — escrita à MÃO, journaled, NÃO aplicada):**
`ALTER TABLE hub.threads ADD COLUMN IF NOT EXISTS studio_meta jsonb` — metadado do PROJETO nos posts
de vitrine do Estúdio (`{pro, extensions[]}`, snapshot no publish pelas rotas `showcase-thread-studio`
e `-standalone`; DTO `StudioMetaBody`, saneado no `ShowcaseService`, exposto em `ThreadView.studioMeta`).
⚠️ **COSMÉTICO por contrato** (alimenta o selo "remix a partir do nível X" no card do Mural do kids):
o corpo da rota é alcançável na borda, então o metadado pode ser forjado — o gate REAL do remix é a
checagem no CLIQUE sobre o snapshot jogável (kids) + a trava de abertura do próprio Estúdio. NUNCA
usar `studio_meta` como fronteira de segurança.
**`0008_moderation_reporter_snapshot` (contexto da moderação, 08/2026 — journaled):**
`reports.reporter_account_id` + `reports.reporter_display_name` (nullable para legado). A listagem
agora carrega o alvo denunciado e o contexto por SQL em lote; `tests/db/moderation-repository.test.ts`
executa as migrations e os caminhos `listPending`/`listReports` num PostgreSQL real.
**`0009_clean_deathstrike` (cerca de exclusão de conta, 19/08/2026 — journaled):** `CREATE TABLE IF NOT
EXISTS hub.account_deletion_fences`. ⚠️⚠️ **O `db:generate` re-emitiu nela, SEM `IF NOT EXISTS`, o drift
INTEIRO das 0005–0008** (7 colunas + 2 índices já aplicados em staging e prod — provado no banco de
prod em 19/08) — e o preDeploy teria abortado no 1º `ADD COLUMN`, deixando o hub sem subir. Foi
reescrita à mão com `IF NOT EXISTS` em tudo (no-op em banco vivo, cria em banco novo), e o snapshot
0009 cura a linhagem. **Regra, de novo e com mais força:** depois de `db:generate`, LEIA o SQL e
compare com o banco de prod ANTES de commitar — o teste de DB pega num banco que já tem as colunas
(`column already exists`), mas só se for rodado.
**`0013_mural_sort_indexes` (filtros do Mural, 11/09/2026 — gerada e REESCRITA à mão com `IF NOT
EXISTS`, journaled):** dois índices parciais `WHERE is_showcase = true` na chave total de cada ordem
nova (`threads_showcase_recent_idx` e `threads_showcase_plays_idx`, ver "Filtros do Mural"). O
`db:generate` desta vez NÃO trouxe drift (o snapshot 0009 curou a linhagem), mas a regra de ler o SQL
vale igual. ⚠️ No `schema.ts` as colunas vão com `.desc().nullsFirst()`: o `.desc()` sozinho do
drizzle emite `DESC NULLS LAST`, que não casa com o `ORDER BY ... desc` das consultas.
`db:migrate` aplica tudo de forma idempotente (gateado pelo `when` do journal). Ao adicionar migration
nova, CONFIRA o journal antes de gerar.

## Filtros do Mural — ordem da listagem de tópicos (11/09/2026)

`GET /hub/channels/:id/threads?sort=` aceita `activity` (padrão: fixados primeiro na página 1,
depois `last_activity_at`), `recent` ("Novidades": `created_at`) e `plays` ("Mais jogados":
`plays_count`, empate por `created_at`). As duas ordens novas NÃO puxam fixados para o topo e têm
chave TOTAL (desempate final pelo `id`), então a paginação não pula nem repete. O cursor opaco
carrega a ordem (`s`) e, em `plays`, as jogadas (`n`); a ordem padrão segue sem `s`, byte a byte o
formato antigo. Cursor de uma ordem pedido em outra → **400 `VALIDATION_ERROR`**
(`CursorSortMismatchError`), nunca uma página errada. Contrato em
`tests/integration/thread-sort.test.ts` (fakes) e `tests/db/thread-sort-repository.test.ts`
(Postgres real: a comparação de linha de três colunas e os casts).

⚠️⚠️ **O teste SQL pegou um defeito ANTIGO:** a comparação de cursor da ordem padrão e a das
respostas bindavam o `Date` cru dentro do `sql` (`… < (${cursor.t}, …)`), e o postgres.js recusa
("Received an instance of Date") — reproduz LOCAL, ao contrário do que o gotcha 9 dizia. Ou seja:
a 2ª página do Clube/Mural ("Carregar mais") e a das respostas morriam desde sempre. Consertado com
ISO + cast explícito (`${t.toISOString()}::timestamptz`, `${id}::uuid`) nos dois lugares.
Boot: `loadEnv` (fail-fast) → `createApplication` → `start` (listen `::`), com retenção do
`processed_webhooks` num ciclo de 6h sob **advisory xact-lock `51020304050607081`** (único no banco
compartilhado — members=`30792297…`, payments=`8103081227979411315`; nunca reusar a chave). `/readyz`
só promove a réplica quando o `select 1` responde.

**Seed explícito (`scripts/seed-community-spaces.ts`, `bun run db:seed-community`, 22/10/2026):**
cria IDEMPOTENTEmente o **Clube dos Criadores** (canal `geral` members) e o **Mural dos Criadores**
(canal `parede` staff_only) com os SLUGS FIXOS que o community-kids consome — sem eles, clicar no menu
dá 404 `SPACE_NOT_FOUND`. **Acesso (06/2026): cada servidor é um PRODUTO INDEPENDENTE** —
`community_gated` na SUA própria chave (= o slug) + `teaserWhenLocked`; canais herdam (`accessConfig:
null`). **Clube e Mural são SEPARADOS:** o **Clube** (`clube-dos-criadores`) é o fórum vendável; o
**Mural** (`mural-dos-criadores`) é a vitrine, independente, dada de bônus no desafio do 1º jogo. A chave
de cada servidor = o slug do produto de COMUNIDADE no catálogo. O ACESSO é decidido SÓ por este "Quem
vê" (o community-kids NÃO tem 2º gate de produto na página — só mostra a tela de bloqueio quando o hub
devolve o teaser). **NÃO há mais gate por curso** (o antigo `course_gated` slug=courseRef
saiu). O seed **preserva integralmente servidores/canais existentes** e relata os campos divergentes.
Sem argumento, ou com `plan`/`status`, somente lê. `apply` cria ausentes; conflito de audiência
recusa a aplicação, e canais novos não herdam configuração divergente ou modificada durante a inserção.
`SEED_PUBLIC` que habilite acesso público é recusado antes de abrir o banco.
Também inclui o Mural adulto (`mural-dos-criadores-adulto`, chave plena
`adult-mural-dos-criadores`, canal `parede` staff_only), reutilizando a definição aprovada de
`ensureAdultMural` do setup local. A chave visitante nunca é persistida no acesso.
**Clube adulto = a Comunidade do Família (proposta Família 1.8, 04/12/2026):** o
`clube-dos-criadores-adulto` (chave `adult-clube-dos-criadores`) tem os quatro canais da tela
"Comunidade": `recados-da-equipe` (staff_only, sortOrder 1, sem tópico, igual ao de antes para não
gerar divergência), `dia-a-dia-em-casa` (2), `telas-e-aparelhos` (3) e `criando-jogos` (4), os três
`members` e com tópico. O `geral` saiu da definição; como o seed nunca apaga, onde ele já existe
(staging) fica até a equipe arquivá-lo pelo Admin. O Família embute esse fórum em `/comunidade`.
**Canal "Recados da equipe" (staff_only, full review do Clube, 07/2026):** `SpaceSeed.channel` virou
`channels[]` (idempotente por `(spaceId, slug)`, `sortOrder` = índice); o **Clube** ganhou o canal
`recados-da-equipe` (`postingPolicy: staff_only`) além do `geral`, e o Mural segue com `parede`. SEM
migração. **Rodado em local/staging/produção 04/07.** ⚠️ **No container o WORKDIR é a RAIZ do monorepo
(`/app`)**, então `bun run db:seed-community` falha — rode
`bun packages/hub/scripts/seed-community-spaces.ts plan` (depois `status`/`apply`) no contexto
do serviço Hub explicitamente selecionado. Não existe apply implícito no deploy.

## Testes (31, `bun test`)

Integração (`tests/integration/`): `access-read` (9 — public/course_gated/role_gated + herança AND +
cache), `admin-spaces` (9 — CRUD + reorder + concorrência), `moderation` (6 — fila/hide/mute/ban),
`reactions` (6 — toggle + badge), `threads` (7 — criação/pré-moderação/comentário). Fakes
in-memory das portas em `tests/fakes/in-memory.ts`; montagem via `tests/helpers.ts`.

## Gotchas (mantenha ao editar)

1. **Herança + AND do acesso:** mexeu em `access-resolution`? O canal só ESTREITA (AND com o space),
   `null` herda. Quebrar isso vaza conteúdo gated.
2. **Pré-moderação kids:** space kids nasce `requiresApproval=true` por default na rota — não remova.
3. **`version` (concorrência otimista):** toda escrita de space/channel/thread/comment confere a
   versão → 409 `ConcurrencyConflict`. Repos novos seguem o padrão.
4. **23505 via `error.cause`** (Drizzle ≥0.44): use `isUniqueViolation`/`escapeLike` de
   `persistence/drizzle/pg-errors.ts` — o `code` não está no topo do erro.
5. **uuid validado na borda** (DTOs TypeBox): id lixo → 400, nunca `22P02`→500.
6. **`x-internal-token` é defesa em profundidade**, não a auth: o gateway é quem verifica o JWT e
   aplica o RBAC. Sem o token, `X-Auth-User-*` seriam forjáveis por quem alcançasse o serviço direto.
7. **Anexos + webhooks: MONTADOS e testados.** `server.ts` usa `attachmentsRoutes`
   (`/hub/attachments*`) e `webhooksRoutes` (`/hub/webhooks/grant`); suítes `attachments`/`webhooks`.
   O `storageRef` (`r2ugc:<key>`) NUNCA vai ao browser — só o BFF (member-shell) o resolve para
   mintar o presign. Falta a UI admin de moderação e o deploy no Railway.
8. **Snapshot de autor (`authorDisplayName`/`authorPublic`) é no CREATE, de header confiável.** O nome
   sai de `resolveDisplayName` (`x-auth-profile-name` → `x-auth-user-name`, só 1º token) e a flag de
   `resolveProfilePublic` (`x-auth-profile-public === 'true'`) — NUNCA do corpo. Gravado uma vez em
   thread/comment; não reescreve posts antigos. O hub só TRANSPORTA `authorPublic`; o link p/ o perfil
   público é decisão do BFF (só quando `true`) — não vire o snapshot em "fonte do link" no hub.
9. **⚠️ Datas + `db.execute` cru + Bun/postgres.js (bug 500 do `/hub/admin/pending`, 07/2026):** dois
   perigos OPOSTOS com `Date` no postgres.js.
   (a) **LEITURA:** `db.execute(sql\`…\`)` NÃO passa pelo mapeamento de tipo do drizzle → o postgres.js
   devolve `timestamptz` como **STRING**, não `Date`. O `listPending` (`moderation.repository.ts`)
   montava `PendingItem.createdAt = r.created_at` (string) e o mapper `toPendingItemView` chamava
   `.toISOString()` → **500** (só com fila ≥1; fila vazia não entra no `.map`, por isso passou
   despercebido até o 1º pendente real). Fix: coagir `r.created_at instanceof Date ? … : new Date(…)`
   no repo. Qualquer `db.execute` cru que devolva timestamp PRECISA coagir.
   (b) **ESCRITA (param):** bindar um `Date` como parâmetro (`where col < ${date}`) estourava só no
   runtime do CONTAINER de prod ("argument must be of type string … Received an instance of Date") →
   `retention.cleanup.failed` a cada 6h (a poda de `processed_webhooks` NUNCA rodava). NÃO reproduz
   local. Fix: passar `date.toISOString()` (texto ISO vs `timestamptz` é comparado direto). Regra
   geral: em `db.execute`/`sql` cru, coaja `Date`→ISO na escrita e string→`Date` na leitura.

## Oficinas ao vivo — 14/10/2026

O mesmo endpoint de publicação standalone aceita uma
origem `liveWorkspace`, cuja prova é revalidada no Members (conta, perfil, revisão salva e
playId). Essa origem dispensa a posse do Estúdio durante o grant, mas não concede conclusão
de curso, marco de publicação standalone ou entrada no desafio do mês. A publicação continua
na parede curada, com a mesma moderação e limpeza de objetos.

O Members também resolve `live/mural-access` por **conta e perfil**. Essa concessão só amplia
o espaço Kids `mural-dos-criadores` configurado com sua chave de comunidade; canais continuam
fazendo AND com o espaço. Não guardar essa concessão no micro-cache de acesso da conta:
outro filho da mesma família não herda a oficina, e revogação/expiração devem valer na próxima
requisição. Clube, cursos e demais produtos permanecem sob suas próprias regras.

## Entrega recuperável da publicação — 07/09/2026

Migrations `0011_creator_showcase_delivery` e `0012_showcase_delivery_owner`: a transação
que cria/recupera uma thread de curso também grava `showcase_deliveries`, com deduplicação.
O worker reenvia o mesmo marco idempotente para Members e confirma recebimento; lease e
backoff permitem retomar após falha/reinício. Não apagar pendências ao reverter a interface.
`GET /hub/my-showcase-delivery/:courseId` retorna none/pending/delivered pelo userId+accountId
injetados pelo gateway. Não recebe o dono por query. O status não substitui o ledger de Members.
Entregas anteriores ao outbox não foram retroativamente inventadas: conciliação histórica
exige referências reais. Ver `../../docs/plans/creator-journey-rollout.md`.

## Remoção adulta: o conteúdo do adulto (política hub v4, 07/12/2026)

`adult-removal-native-erasure.ts` (`eraseAdultHubNativeContent`), chamado pelo par antes das
contagens. Só o que tem o vínculo persistido do sujeito adulto: os tópicos saem, ou ficam no lugar
como "Conteúdo removido" (sem texto, sem capa, autor `REMOVED_AUTHOR_ID`, o UUID nulo) quando outra
pessoa respondeu; o mesmo nos comentários com resposta; os jogos publicados saem com os arquivos em
`studio_artifact_cleanups`; os anexos saem com a chave exata em `attachment_object_cleanups`; as
reservas são aposentadas só pelo autor adulto (pela conta, a regra pegaria a publicação de uma
criança da família). O que fica no lugar perde o vínculo adulto. No Core, a v4 guarda denúncias,
recursos e moderação como `staff_record` e os antigos sem classificação como `ambiguous_preserved`;
o conflito de vínculo continua travando. Prova SQL em `tests/db/adult-removal-native-inventory.test.ts`.

## Convivência do Explorador (24/12/2026)

- `comments.play_id` (0046): a resposta do Clube pode citar um jogo do Mural; sai em `jogo`.
- Comentário na vitrine, na faixa Explorador, só com `ehFraseDoMural` (core); senão 403. As outras
  faixas comentam como antes.
- `my-moderation` traz `jogo` (playId e capa) e `my-threads` traz `coverImageUrl`.
- Cobertura: `tests/integration/explorador-convivio.test.ts`.
