# CLAUDE.md — @sistemazero/auth

## A sessão do crachá para a sala de jogo da turma (Multiplayer na escola, 23/12/2026)

`POST /auth/internal/school/sessions/standing` (`SCHOOL_PLAY_SESSION_PATH`, só o HMAC do
`institutions`): a sessão do crachá pelo id, a escola e o perfil, com as MESMAS regras da borda
(`currentSchoolSession`, o tablet e o crachá da própria linha). Aberta: `{open: true, endsAt}` (o teto,
o tempo do tablet); senão `{open: false}`. Prova: `tests/unit/school-access.test.ts`.

## Convidados gratuitos do Multiplayer (22/12/2026, Etapa 5.4, MP-15)

- Purpose `sponsored-play` (`@sistemazero/core/family-identity/sponsored-play`). Migration `0065`:
  `sponsored_play_guests` (o apelido em partes, `animal`/`color`/`number` com CHECK das listas do
  core; `slot` 1 a 3, único entre os vivos: o limite mora no banco; apagar grava `deleted_at`),
  `sponsored_play_guest_codes` (só o hash, um vivo por convidado, uso único, 24 h) e
  `sponsored_play_guest_sessions` (uma por código, vale até o fim do código).
- `SponsoredPlayService` + `DrizzleSponsoredPlayRepository`: criar/listar/apagar/gerar código pela
  sessão do responsável (`resolveParentGatewaySession`, só `kind: 'adult'`; perfil, suporte, Kids e
  computador não), a troca pública do código (`POST /auth/guest/session`, limite de 10 por IP em
  10 min aqui e o da borda), a validação que a borda faz a CADA pedido
  (`POST /auth/guest/session/validate`, Bearer), o próprio perfil (`GET /auth/guest/me`) e a prova
  S2S da sessão para o Members (`POST /auth/internal/multiplayer/guest-session`, origem interna).
  Criar, gerar código e trocar travam a conta (`lockActiveAccounts`, também contra a remoção).
  Apagar revoga códigos e sessões na mesma transação e avisa o Multiplayer
  (`profile_archived` pelo convidado). Convidado de outra conta = `SPONSORED_GUEST_NOT_FOUND` (404).
- O token do convidado (`createGuestTokenIssuer`, `guest-token-issuer.ts`): `sub` = convidado,
  `role: customer`, claim `guest` (sessão, conta e apelido), SEM e-mail, nome, `pfl`, `kids`,
  `act`, `sid`, `inst` ou `app`; prazo = o da sessão (sem refresh: a borda confere a sessão no
  Auth a cada pedido). ⚠️ O `verifyAccessToken` comum RECUSA a claim `guest` (o convidado não é
  ninguém nas outras rotas do Auth).
- `subject-standing` com `audience: 'guest'`: o convidado vivo desta conta ativa.
- Testes: `tests/unit/sponsored-play.test.ts` e `tests/db/sponsored-play.test.ts` (opt-in,
  `TEST_DATABASE_URL`: 4º recusado e corrida da última vaga, código cancelado/usado/vencido,
  apagar corta sessão e condição, outra conta não vê nem apaga).

## A família de quem vê a cobrança: `billing_view_scope` (16/12/2026, Mesa da família, lote 6)

`POST /auth/internal/family-commerce-authority` ganhou `op: 'billing_view_scope'` `{accountId}`
(contrato no core, `FamilyCommerceAuthorityRequestSchema`/`ResultSchema`). Responde, na janela de
sempre (`checkedAt`/`validUntil`, até 2 s), `family: {familyId, familyVersion, principalAccountId,
adultAccountIds, adultFirstNames, callerCanManageBilling}` quando a conta é adulta ATUAL e
confirmada de uma família ativa (com ela entre os adultos), ou `family: null` (ex-membro, conta
inativa, família encerrada ou ambígua). Os primeiros nomes saem do `firstNameOf` (primeira palavra,
nunca e-mail). Sem permissão nova: `callerCanManageBilling` é a `manage_billing` de sempre. Leitura
em `family-commerce-scope.reader.ts`/`family-commerce-authority.repository.ts`. Na borda só
`funnel` e `payments` (o Payments também lê `/auth/internal/users/emails`, para os avisos e o
histórico). Testes: `tests/unit/family-billing-view-scope-routes.test.ts` e o bloco do lote 6 em
`tests/db/family-commerce-authority.test.ts` (banco real).
- **Sessão regular (revisão de segurança):** o pedido aceita `regularSessionId` (uuid, opcional).
  Com ele, o leitor confere no SQL (`readCurrentParentSession`, o mesmo do painel do responsável)
  que a sessão está viva e é DESTA conta e responde `session: {authenticatedAt}` (segundos da
  última autenticação real, `0` = desconhecida) ou `session: null` (morta, revogada, de outra
  conta); a janela `validUntil` não passa do fim da sessão. Sem `regularSessionId`, o campo não
  vem. O Payments usa essa hora na regra dos 15 minutos de pausar e cancelar pela família.

## Visitas da equipe na área da criança e marcações das boas-vindas (16/12/2026, Mesa da família, lote 6)

- **Registro de cada entrada da equipe na área da criança:** `SupportChildViewService.enter` grava
  uma linha em `support_child_views` (migration `0064`, tabela nova: perfil com FK em cascata,
  conta do responsável, operador real, `staff_name` = primeiro nome do operador no momento,
  `entered_at`, `expires_at`; índice `(profile_id, entered_at)`) ANTES de emitir a sessão: sem a
  linha, a equipe não entra (falha fechada; uma emissão que falhe depois deixa a tentativa
  registrada). O `audit_logs` não servia sozinho (não tem "até quando" nem nome); o gateway também
  passou a auditar a rota `auth-support-child-view` (`audit: {}`, ator real pelo `act.sub`,
  criança no `target_id`). O log `auth.support.child_view.entered` continua.
- **`GET /auth/parents/profiles/:id/support-views`** (`parent-support-views.routes.ts`, gateway
  `auth-parent-support-views`, 60/min): só a sessão própria do responsável
  (`resolveParentGatewaySession`; suporte, perfil e Kids recusados).
  `DrizzleSupportChildViewRepository.recentForParent` relê a sessão (`readForCurrentParent`, RR
  readonly) e exige guarda atual com `manage_consents` numa criança ativa `family_account` ou
  `recovery_pending` (senão `PROFILE_NOT_FOUND`). Resposta `ParentSupportViewsSchema` do core:
  `{profileId, views: [{at, until, staffName}]}`, até 5, mais recente primeiro, nunca e-mail nem
  id da equipe.
- **Boas-vindas:** `adult_public_identities.welcome_purposes text[]` (migration `0064`, check de 1 a
  3 valores de `FAMILY_WELCOME_PURPOSES`). O `PUT /auth/me/public-identity` aceita
  `welcomePurposes` (lista ordenada sem repetição, `FamilyWelcomePurposesSchema`; fora da lista,
  repetida, vazia ou incoerente com o `welcomeAudience` enviado junto = 400). Com a lista, grava a
  lista e o `welcomeAudience` derivado (`welcomeAudienceForPurposes`); só com o `welcomeAudience`
  (o Família de antes), muda a resposta e mantém as marcações gravadas. O GET devolve
  `welcomePurposes` só quando há marcações gravadas (o Família de antes confere estrito).
- Provas: `tests/unit/support-child-view.test.ts`, o bloco "Mesa da família, lote 6" de
  `tests/integration/http-server.test.ts` e dois casos "Mesa da família, lote 6" em
  `tests/db/family-membership.test.ts` (opt-in, `FAMILY_IDENTITY_TEST_DATABASE_URL`).

## Um convite para várias crianças e o `acceptedAt` (16/12/2026, Mesa da família, lote 3)

- **Emitir:** `POST /auth/profile-guardian-invitations` aceita `profileIds` (1 a 10, sem repetir) no
  lugar de `profileId` (o BFF antigo continua com `profileId`; os dois juntos = 400). Com mais de
  uma criança, `GuardianInvitationService.issueGroup` cria UM convite por criança com a régua de
  sempre (`issueChild` no repositório: autoridade do principal em CADA criança, e-mail diferente do
  emissor, permissões contidas nas do emissor, 7 dias) e os amarra numa linha de
  `guardian_invitation_groups` (migration `0063`, tabela nova com `invitation_ids uuid[]`, segredo
  só como sha256). O segredo de cada convite por criança é sorteado e descartado: só o do grupo abre
  o aceite. O `requestId` de cada criança é derivado (`groupChildRequestId`, uuid do sha256 de
  `requestId` + perfil). `replaces` só no convite de uma criança. Tudo numa transação: uma criança
  recusada desfaz o grupo inteiro (`GroupRefused`). Resposta: a de sempre (o convite da primeira) +
  `invitations: [{profileId, invitationId, version}]` (só quando veio `profileIds`).
- **Prévia e aceite:** o `tokenHash` que não é de um convite avulso é procurado nos grupos. A
  prévia exige que cada criança passe e devolve `profiles` (a validade é a menor). O aceite trava
  as contas e os perfis em ordem, aceita cada convite pela régua do avulso (`acceptChild`) e cria
  as guardas juntas; uma criança indisponível = nenhuma guarda. Resposta:
  `{profileId, authorizationVersion, profiles: [{profileId, authorizationVersion}]}`. O convite de
  uma criança retirado depois da emissão fica de fora do aceite; todos retirados = indisponível.
- **Gestão:** `readManagement` devolve `guardians[].acceptedAt` (`accepted_at` da guarda, senão
  `starts_at`).
- Provas: `tests/unit/guardian-invitation-group.test.ts` e os quatro casos "Mesa da família, lote
  3" de `tests/db/family-identity.test.ts` (opt-in).

## Todas as autorizações da criança e o "antes e agora" (16/12/2026, Mesa da família, lote 3)

- **`GET /auth/profiles/:id/consents/overview`** (`parent-consents.routes.ts`, gateway
  `auth-profile-consent-overview`): só a sessão do responsável (o suporte recebe 403, como no
  `/changes`). `DrizzleConsentRepository.overview` repete a porta da conferência: SID atual,
  `manage_consents` no começo e no fim, perfil ativo com custódia `family_account` ou
  `recovery_pending` (senão `PROFILE_NOT_FOUND`), RR readonly e janela de 2 s. A montagem é pura
  (`domain/consents/consent-overview.ts`, `buildConsentOverview`, com o mesmo
  `resolveCurrentConsent`). Aplicações: a plataforma, cada `workshop_session`/`institution` com
  alguma decisão e cada escola em que a criança está (`institution_links` ativo do perfil ou
  `institution_learner_profiles` sem fim). Finalidades: as que têm texto publicado para aquele tipo
  ou alguma decisão ali. O nome da escola sai do crachá ou do bilhete mais recente
  (`institution_name`); a oficina fica só com o tipo (o Auth não sabe o nome dela). Quem decidiu é
  `you`/`other_guardian`/`support`, nunca a identidade do outro responsável.
- **`versionChange` da revisão** ganhou `previousTextBody`, `previousPublishedAt` e `publishedAt`
  (opcionais no core). O texto antigo continua em `consent_policies` (a versão substituída vira
  `withdrawn`, nunca é apagada); só sai quando o hash guardado e o da decisão conferem, senão `null`.
- Sem migration. Provas: `tests/unit/consent-overview.test.ts`, o bloco da leitura agregada em
  `tests/integration/http-server.test.ts` e dois casos "Mesa da família, lote 3" em
  `tests/db/family-identity.test.ts` (opt-in).

## A junção do perfil da escola no da família (lote M do Sistema Zero Escola, 08/12/2026)

Desenho e limites: `docs/implantacao/escola/README.md`, "Lote M". O Auth coordena.
- **`profile_merge_runs`** (migrations `0058_profile_merge_runs`, gerada, e
  `0059_profile_merge_runs_one_live`, à mão): a junção com o estado, a prévia de cada par e o hash,
  o consentimento (quem, a sessão, quando, o hash da prévia e a escolha de cada item), os passos
  (`steps`: recibo e "antes" de cada um) e o arrendamento do trabalhador (`lease_until` e
  `lease_token`). Uma junção que prende o perfil por vez: os dois índices únicos parciais (um por
  papel) e o gatilho `profile_merge_runs_one_live` da 0059 (S de uma e F de outra também não). Prendem
  `previewing`, `preview`, `consented`, `running`, `reverting` e `failed`
  (`PROFILE_MERGE_HOLDING_STATES`): a `failed` segura o par até a equipe pedir a volta de novo.
- **Coortes** (`DrizzleProfileMergeRepository`): `linked_archived` (o vínculo em `link_existing`
  com F e S arquivado; a autoridade é a de F) e `taken_provisional` pela página do filho;
  `school_ticket` pelo resgate do bilhete. ⚠️ Na coorte b, S e F são da MESMA conta (e da mesma
  família quando os dois têm) e quem junta é o DONO de S (a conta dona no perfil legado, a guarda
  principal no da família), no começo e de novo no consentimento, além de organizar as atividades
  dos dois: um responsável companheiro nunca leva o perfil para outra família. O nascimento dos dois
  precisa bater quando os dois têm; F não pode já estar ligado a outra matrícula da escola; S já
  juntado (`done`) não junta de novo.
- **A prévia abandonada:** a `preview` vencida vira `expired` e a `previewing` parada há mais de
  2 min vira `unavailable` (`peer_unavailable`), sob as travas do par no começo, no consentimento, no
  resgate do bilhete e na varredura de cada volta do trabalhador (`expireStaleProfileMergeRuns`).
- **O resgate:** `link_existing` com trabalho e a junção ligada (`SchoolAccessService.useProfileMerges`)
  começa a junção e devolve `{ mode, profileId, replay, merge }`; desligada, segue
  `SCHOOL_PROVISIONAL_HAS_WORK`. O bilhete só é resgatado no passo `auth_link`. Enquanto uma junção
  prende S, assumir o provisório responde "já usado". A conferência do bilhete diz
  `profileMergeAvailable: true` só com a junção ligada (a tela do Família muda a frase só então).
- **O começo espera a prévia por até 8 s** (`previewWaitMs`): depois responde com a junção em
  `previewing` e a prévia termina sozinha (o Família consulta o andamento). A prévia de cada par tem
  20 s (`previewTimeoutMs` do gateway do par); `apply` e `revert`, 120 s.
- **Passos** (`ProfileMergeService`, o trabalhador a cada 15 s e o empurrão logo depois do
  consentimento ou do pedido da equipe, na MESMA fila da volta periódica: com uma volta em
  andamento, o empurrão corre logo depois dela). Cada pegada sorteia um `lease_token`; o
  arrendamento (5 min) é renovado a cada passo, e `recordStep`, `finish`, `startReverting` e
  `failStep` só gravam com o token e o estado (outro trabalhador → `lost`, nada gravado). A volta
  relê os passos do banco. `auth_fence` arquiva S e encerra as sessões do crachá (`perfil_ligado`);
  os pares pelo `createProfileMergePeerHttpGateway` (S2S direto, o token interno de cada um);
  `auth_link` move o vínculo, o crachá e o bilhete (as travas na ordem do resgate). ⚠️ Os passos do
  Auth gravam o passo na MESMA transação da mudança (uma queda no meio não deixa passo feito sem
  registro). Recusa definitiva de um par (`PROFILE_MERGE_CHANGED`) ou cinco falhas seguidas levam à
  volta; o passo incerto de um par entra na volta. Na volta, cinco falhas deixam a junção `failed`;
  a equipe retoma pela mesma rota da volta. A volta da cerca só reativa S se a conta dona tiver
  lugar no teto de perfis (`allowance`, o Members); sem lugar, S fica arquivado (recibo
  `profile_limit`).
- **A exclusão:** a exclusão da criança vai à revisão com uma junção que prende o perfil (no
  `claimDue` e no `finalize`) e apaga as junções terminadas dele (`unavailable`, `expired`, `done`,
  `reverted`) antes do perfil, na mesma transação (a FK é RESTRICT). A cascata da conta legada recusa
  (`AccountRemovalRequiredError`) com uma junção que prende um perfil da conta e apaga as terminadas.
- ⚠️ A cerca arquiva S e encerra as sessões do crachá (a renovação da sessão de perfil em casa já
  recusa o perfil arquivado), mas o access JWT do Kids de S (até 900 s) segue assinado até vencer: o
  Auth não tem lista de revogação. Fechar essa janela cabe a quem recebe a escrita (o Members
  recusar o perfil arquivado).
- **Rotas:** `GET /auth/parents/profiles/:id/merge-candidates` (a junção de outro adulto aparece com
  o estado e `runId: null`; a coorte b só para o dono de S), `POST /auth/parents/profile-merges`,
  `GET /auth/parents/profile-merges/:runId` (só quem começou), `POST .../:runId/consent` (login
  recente, no SQL), `POST /auth/admin/profile-merges/:runId/revert` (só o superadmin; `done` ou
  `failed`) e `POST /auth/internal/profile-merge-purpose` (os pares; `requireInternalFactSource`).
- **`PROFILE_MERGE_ENABLED`** (desligada): ligada, exige `MEMBERS_INTERNAL_TOKEN`, `HUB_BASE_URL`,
  `HUB_INTERNAL_TOKEN`, `INSTITUTIONS_BASE_URL` e `INSTITUTIONS_INTERNAL_TOKEN` (env) e não sobe sem.
- Provas: `tests/unit/profile-merge.service.test.ts`, `profile-merge-peer-gateway`, os casos do lote
  M em `school-access`; Postgres real: `tests/db/profile-merge.test.ts` (as coortes, a mesma conta e
  o dono de S, a prévia abandonada, `failed`, o arrendamento, o gatilho e a exclusão).

## A coorte da Jornada Kids saiu (07/12/2026, trilhas por faixa, lote FC2)

- Saíram `POST /auth/internal/kids-journey/profile-cohort` (`profile-cohort.routes.ts`),
  `ReadProfileCohortService`, `DrizzleProfileCohortRepository`, a porta, o schema da consulta e os
  testes só deles. O único chamador era o bootstrap da Jornada Kids do Members, que saiu no mesmo
  lote: a admissão do perfil (`/members/internal/kids-journey/*`) grava só o registro, sem a
  política publicada, e o recibo continua com `policyVersion` inteiro positivo (1).

## Exclusão definitiva do perfil da criança, lote 2 (06/12/2026)

Plano completo: `docs/propostas/sistema-zero-familia-2026-12-03/exclusao-da-crianca-plano.md`.

- **Operação:** tabela `learner_removal_operations` (migration 0057, sem FK para o perfil: é o
  registro mínimo que fica). Só uma operação viva por criança.
- **Repositório:** `learner-removal.repository.ts`.
  - `request`: o responsável PRINCIPAL (`readGuardianAuthority('manage_consents')`, papel
    `principal`), com login recente (`withCurrentParentCommand(requireRecent)`).
    - Recusa a criança com vínculo escolar ativo (`LEARNER_REMOVAL_SCHOOL_LINKED`).
    - Arquiva o perfil (a cerca), revoga as licenças e os códigos de estudo e agenda o apagamento
      para daqui a 7 dias.
  - `cancel`: só o principal, só `scheduled` e só no prazo; devolve o perfil a `active`.
  - `read`: qualquer guarda ativa.
  - `purpose`: lido pelos pares com janela de 2 s. Confirma só depois do prazo e com a operação
    viva.
- **Por que `archived` é a cerca:** a criança canônica não pode ser arquivada por outro caminho
  (`archiveOwned` só aceita perfil legado), e os esquemas do core aceitam só `active` ou
  `archived`. Não houve enum novo.
- **Rotas:**
  - `GET` e `POST /auth/parents/profiles/:id/removal`;
  - `POST /auth/parents/profiles/:id/removal/:operationId/cancel` (no gateway);
  - `POST /auth/internal/learner-removal-purpose` (S2S).
- **Chave `LEARNER_REMOVAL_ENABLED`:** desligada por padrão. Só liga com o trabalhador e os pares
  (lotes 3 e 4); sem eles, o perfil ficaria arquivado sem ninguém apagar.
- **Trabalhador (lote 4):** `LearnerRemovalWorker`, um ciclo por minuto.
  - Pega as operações vencidas com lease de 2 minutos.
  - **Histórico escolar antes de tudo:** com vínculo escolar (mesmo encerrado), perfil da escola,
    ingresso, crachá ou sessão escolar no Auth, a operação vai a `review` na hora de pegar, antes
    de qualquer par apagar (`schoolHistory`). A equipe confere com a escola.
  - **Perfil-padrão legado com o UUID de uma conta** (`auth.users` com o mesmo id): também vai a
    `review` antes dos pares (`sharesAccountId`). Nos outros serviços, o que é do adulto tem a mesma
    chave (inclusive `creations/<id>/` no R2) e não se distingue.
  - **Pares fixos:** `LEARNER_REMOVAL_REQUIRED_PEERS` do core (members, hub, helpdesk, arquipelago),
    nessa ordem. Não há variável de lista. Com `LEARNER_REMOVAL_ENABLED=true`, o Auth NÃO sobe sem
    a URL e o token de todos: `MEMBERS_BASE_URL`/`MEMBERS_INTERNAL_TOKEN`, `HUB_BASE_URL`/
    `HUB_INTERNAL_TOKEN`, `HELPDESK_BASE_URL`/`HELPDESK_INTERNAL_TOKEN` e `ARQUIPELAGO_BASE_URL`/
    `ARQUIPELAGO_INTERNAL_TOKEN` (cada token é o `INTERNAL_API_TOKEN` do serviço). Motivo: um
    par esquecido deixaria dados para trás depois da finalização, sem volta.
  - Chama os pares que ainda não devolveram recibo e guarda cada recibo em `receipts`.
  - Na falha, espera de 1 minuto, dobrando, até 1 hora.
- **Finalização:** com todos os recibos, apaga, nesta ordem:
  - o histórico de mudanças e a admissão (as duas apontam para a tentativa com RESTRICT; sem
    isso, todo perfil criado pelo fluxo da família travava a finalização para sempre);
  - tentativas de admissão;
  - guarda;
  - convites;
  - consentimentos;
  - intenções;
  - autoridades;
  - declarações;
  - o perfil (o resto cai em cascata).

  As cadeias com FK RESTRICT saem do fim para o começo. Vai para `review`, sem apagar o perfil,
  quando há recibo com algo retido ou vínculo escolar no Auth.
- **Lição dos testes:** dentro de `expect(...).rejects`, a transação recusada do Drizzle travava
  neste ambiente. Os testes de banco conferem com `.catch`.
## Admissão do perfil assumido da escola (05/12/2026, lote C3)

O claim da fila `profile_admissions` (`DrizzleProfileAdmissionRepository`) lê a origem da matrícula
original e o nascimento (`readLearnerStorageProvenance`) e põe `institution` no job. Com ela, o
gateway chama `/members/internal/kids-journey/admission/institutional` (contrato no core
`profile-admission/institutional-admission`) e só aceita o recibo que repete o pedido inteiro
(`institutionalProfileAdmissionReceiptMatches`). ⚠️ Nunca mandar o perfil de origem escolar pela
rota da conta (`/admission`): o Members gravaria a Jornada na conta da família. Provas:
`tests/unit/members-profile-journey-gateway.test.ts`, `profile-admission-worker` e o caso C3 de
`tests/db/school-access.test.ts`.

## Aluno da escola, bilhete, tablet e crachá (04/12/2026, Sistema Zero Escola E5)

Detalhe e limites em `docs/implantacao/escola/README.md` (seção E5). Réguas no core
(`@sistemazero/core/institutions`, `school-access.ts`; claim `school` em `core/security`).
- **Migration `0055_e5_escola_acesso`** (gerada): `profiles.account_user_id` passa a aceitar NULL só
  com `custody_kind = 'institutional_provisional'` (CHECK `profiles_owner_custody_ck`), e seis tabelas
  novas: `institution_learner_profiles` (a matrícula como chave e o perfil de agora do aluno),
  `institution_access_tickets`, `institution_devices`, `institution_device_codes`,
  `institution_badges` e `institution_school_sessions`. Só hashes (sha256 com prefixo por tipo).
  ⚠️ CHECK com coluna que pode ser NULL é escrito com `is not null and` (NULL passa num CHECK).
- **⚠️ O perfil provisório não tem conta.** `profileFromRow` recusa linha sem conta; `findById`,
  `listByIds`, `listActiveByIds`, a busca da equipe, o backfill da família e o estudo
  filtram `ownedProfilePredicate()` (`owned-profile.ts`). Leitor novo de `profiles` por id precisa
  do mesmo filtro ou tratar `accountUserId: string | null`.
- **Rotas** (`school-access.routes.ts`, `SchoolAccessService`, `DrizzleSchoolAccessRepository`):
  `/auth/internal/school/*` (token interno obrigatório, `x-consumer-id: institutions`, nenhum
  `x-auth-*`): `profiles` (idempotente pelo cadastro; outro nome ou nascimento corrige o provisório
  ainda sem família), `profiles/resolve`, `tickets`, `badges`, `learners/revoke`, `device-codes`,
  `devices/list`, `devices/revoke`. O tablet: `POST /auth/school/device/register|device|
  device/disconnect|badge|enter|session/renew|session/exit` (token do aparelho no corpo; renovar com
  o Bearer). O Família: `POST /auth/school/tickets/check|redeem` (Bearer da sessão REGULAR própria,
  app Família; a adulta do Kids e a do Escola não passam; resgatar pede login de até 15 minutos).
- **Sessão do crachá:** `issueSchoolAccessToken` (sem conta, `sub` = perfil, `kids.school`, prazo de
  10 minutos); `issueAccessToken` recusa a claim `school`. `validateKidsSession` desvia a `school` para
  `DrizzleSchoolAccessRepository.validateSession` (sessão aberta e no prazo, tablet ativo da escola,
  crachá em uso, perfil de agora do aluno, perfil ativo). Um aluno por tablet e um tablet por aluno.
- **Resgate atômico** (trava conta, aluno, bilhete): ligar o perfil da família (o vínculo passa para
  ele, o provisório é arquivado, o crachá segue e a sessão aberta acaba) ou assumir o provisório (vira
  perfil legado da conta, custódia NULL, admissão Kids pendente com `profile_admissions`). Repetir pelo
  mesmo adulto devolve o mesmo resultado; outro adulto recebe 409 `SCHOOL_TICKET_USED`.
- **Tentativas** na `study_attempts` (chaves próprias): crachá errado por TABLET, código de tablet por
  IP, bilhete por conta (10 a cada 10 minutos, só a falha conta); nascimento errado conta no bilhete e
  trava na 5ª vez. ⚠️ A vaga é RESERVADA antes de conferir (`reserveAttempt`: INSERT ... ON CONFLICT
  DO UPDATE ... RETURNING, contar e ler numa instrução só) e devolvida (`releaseAttempt`, na mesma
  janela) quando a conferência não foi um código errado (`SchoolAccessService.limited`). Ler o total
  e contar depois, em instruções separadas, deixa 40 pedidos ao mesmo tempo conferirem 40 códigos.
- **O perfil que veio da escola e o teto do plano (revisão do E5):** assumir o provisório nunca
  consulta o `maxProfiles` (a família só com a escola, F7, assume com teto 0). Depois de assumido, ele
  CONTA no teto de `createWithinLimit` como qualquer filho da conta, com a matrícula em curso ou não.
  ⚠️ Não tirar da contagem: a família assumiria o aluno e ainda criaria perfis próprios até o teto,
  todos com o acesso pago da conta. A admissão dele é só a `profile_admissions` (Jornada no Members,
  que só grava os postos ganhos): nenhuma intenção nem tentativa da admissão por fonte, então nenhuma
  alocação da vaga da família. ⚠️ Limite: com o plano já cheio, o modelo antigo do Members dá a esse
  filho o acesso pago da CONTA (o teto vale só na criação). Fecha com a alocação por perfil (E6
  `institution_contract`, ou a reserva de acesso da coordenação).
- **Fim da matrícula** (`institution_learner_profiles.ended_at`, migration
  `0056_e5_revisao_fim_da_matricula`): `revokeLearner` grava o fim e arquiva o provisório ainda sem
  família; `ensureLearnerProfile`, `issueTickets` e `issueBadges` reabrem (`reopenLearner`: o mesmo
  perfil volta, sem duplicar). Purga (`deleteExpired(before, learnersEndedBefore, now)`, corte de
  `SCHOOL_LEARNER_RETENTION_MS`, os 90 dias do core): o provisório que ficou sem conta perde o nome e
  o nascimento e os bilhetes, crachás e sessões do aluno saem. ⚠️ O perfil e o vínculo NÃO são
  apagados (o serviço das escolas guarda o `profile_id`); o hash do pedido vira 64 zeros e a próxima
  ativação devolve o cadastro de agora.
- **Prazo da guarda** no resgate: só em `link_existing` (`authorizationCurrent`, conferido no fim do
  SQL pelo relógio do serviço). O tablet vencido aparece `vencido` na lista. A vaga reservada antes
  de conferir: mais de 10 tablets preparados no mesmo instante do mesmo IP podem receber 429.
- **⚠️ Ligar só sem trabalho da escola (revisão final):** em `link_existing`, dentro da transação do
  resgate (aluno e bilhete travados), o Auth pergunta ao Members se o provisório já tem trabalho
  (`POST /members/internal/kids-journey/school-provisional-work`, credencial da admissão,
  `createMembersSchoolProvisionalWorkGateway`, prazo de até 1,5 s). Com trabalho: 409
  `SCHOOL_PROVISIONAL_HAS_WORK`, nada muda (provisório ativo, matrícula, crachá, bilhete e sessão),
  e o Família oferece usar o perfil da escola (`take_provisional`). Falha da leitura: 503
  `SCHOOL_ACCESS_UNAVAILABLE`, nunca "sem trabalho". Juntar os dois perfis fica para depois do corte
  global da fonte das criações. Provas: `tests/unit/school-access.test.ts`,
  `members-school-provisional-work-gateway` e o caso "revisão final" de `tests/db/school-access.test.ts`.
- **Quem o resgate aceita** em `link_existing`: o adulto com `organize_activities` na guarda de agora
  (`guardianAuthority.authorize`, a ponte do dono antigo incluída). O Família oferece no bilhete os
  perfis sob guarda com essa permissão, e o serviço das escolas segue a mesma regra na correção da
  matrícula, perguntando a `/auth/internal/guardian-authorization` pela borda (lote F, revisão).
- **A origem escolar não troca de escola (revisão final):** `DrizzleSchoolLearningScopeRepository`
  lê a origem pelo `provisional_profile_id` e responde `denied` quando a escola dela não é a do
  crachá (o perfil de A que a família ligou em B não aprende pelo crachá de B). Prova: o caso
  "crachá de outra escola" de `tests/db/school-access.test.ts`.
- **A sessão do crachá nas rotas de perfil:** `gatewayKidsContextFromHeaders` devolve
  `{kind:'school'}`; `profiles.routes.ts` recusa esse contexto em todas as rotas
  (`KIDS_CONTEXT_FORBIDDEN`), porque o `x-auth-user-id` dele é o perfil do aluno, sem conta.
- **⚠️ O crachá e a conta (revisão final):** `GET /auth/me` é público na borda (a política do Kids
  não roda) e lia a conta pelo `sub`. O perfil-padrão antigo tem o id da conta, então o crachá dele
  entregava a ficha do responsável. `auth.routes.ts` recusa `kids.kind === 'school'` com 403
  `KIDS_CONTEXT_FORBIDDEN` no `GET /auth/me` e no `requireBearer` (`PATCH /auth/me`,
  `/auth/me/password`). As outras
  rotas públicas com Bearer já recusavam: desktop e operações da equipe (`claims.kids`), step-up,
  aparelhos do Kids e bilhete (`guardianSessionFromClaims` nulo para `school`), autoedição do aluno
  (só `student`). Rota pública nova que leia a conta pelo `sub` precisa da mesma recusa. Prova:
  `tests/integration/http-server.test.ts` ("a sessão do crachá da escola nunca lê nem escreve a
  conta").
- Provas: `tests/db/school-access.test.ts` (`TEST_DATABASE_URL`, banco com "test"; inclui as
  corridas das tentativas, o teto do plano, o arquivamento, a volta e a purga) e
  `tests/unit/school-access.test.ts`.
## Diretório privado dos responsáveis atuais (revisão117,05/12/2026)

`POST /auth/internal/parents/guarded-profiles/page` reutiliza OwnParentSession e
GuardianService, sem novo propósito Auth. Só Members por HMAC/Gateway e token
interno, sem headers humanos ou query. Retorna IDs/cursor, nunca nomes privados.
Sessão negada não vira lista vazia; falha/descorrelação/prazo vencido responde503.
Janela original até2s/JWT, conferida após cada await. O leitor legado do diretório
não recebe orçamento SQL externo: recusa tardia não prova interrupção da consulta.
Permissões por criança continuam sendo decididas em `manage_consents`, não na lista.


## Escopo do crédito do curso avulso (proposta Família, Etapa 2, 04/12/2026)

`POST /auth/internal/family-commerce-authority` aceita `op: 'course_credit_scope'`
(`{accountId, familyId}`, contrato no core). Mesmo leitor do checkout
(`family-commerce-scope.reader.ts`, RR readonly, janela ≤ 2 s que começa antes da conexão):
exige `manage_billing` da conta NESTA família `active` (o segundo adulto, que só tem
`manage_family`, e família `closed`/`recovery_pending` recebem `family: null`). Devolve
`familyVersion`, o principal e os adultos ATUAIS (pertença vigente + conta ativa, ordem por id,
até `FAMILY_ADULT_CAPACITY`; mais que isso é 503, nunca corte). A janela não passa do `ends_at` de
nenhum adulto listado. Família sem principal → `null`. Sem migration. Prova:
`tests/db/family-commerce-authority.test.ts` (`FAMILY_IDENTITY_TEST_DATABASE_URL`).

## Roster do Mural "Da minha família" (proposta Família 1.8, 04/12/2026)

`POST /auth/internal/family-showcase-roster` (`routes/family-showcase-roster.routes.ts`,
`FamilyShowcaseRosterService`): só S2S (o Hub chama direto, fora do Gateway), `x-internal-token`
configurado obrigatório, qualquer header `x-auth-*` recusado, corpo estrito do core
(`FamilyShowcaseRosterRequestSchema`, `{actor:{userId,sessionId}}`), `private, no-store`.
- Revalida a sessão com `resolveParentSession` (os dois portadores, mesma régua do responsável).
- **Adultos** = o próprio viewer + os adultos atuais (`readMembership`) das famílias dele que não
  estão `closed`; família em que ele já não é adulto atual some calada (`FamilyMembershipNotFoundError`),
  outro erro sobe (nunca vira família vazia).
- **Crianças** = o diretório de responsável DELE (`ParentLearnerDirectoryService.list`, paginado):
  guarda vigente ou perfil antigo próprio. Nunca as crianças que só o outro adulto acompanha.
- Tetos do core (`FAMILY_SHOWCASE_ROSTER_*`). Sem migration. Teste:
  `tests/unit/family-showcase-roster.test.ts`.

## Autoridade das operações da equipe (revisão Admin, 04/12/2026)

`POST /auth/internal/team-operation-authority` usa o propósito privado
`team_operation_authority_v1`: consumer Helpdesk autenticado pelo Gateway e token interno,
sem Bearer, cookie ou query. Confere sessão regular própria atual, refresh vivo, papel e
estado da conta; candidatos são fatos, nunca concessões. Eco/hash e janela original de até
dois segundos são conferidos pelo consumidor. Sem fonte válida, o Helpdesk recusa a operação.
Não reutilizar esse propósito para dar ao Professor acesso às filas.

`GET /auth/admin/users` aceita `email` exato, normalizado antes da paginação. Busca textual
`q` continua independente; não procurar uma conta exata filtrando a primeira página de `q`.

## Pertença adulta à família, apelido público e saídas (04/12/2026, proposta Família)

Contrato em `@sistemazero/core/family-membership` (+ `/nickname`, sem zod, lido no navegador).
Migration `0053_special_scrambler` (gerada; só três tabelas novas, sem índice em tabela ativa):
- **`adult_public_identities`** (PK `user_id`, cascata com `users`): `nickname` (3–24, nunca derivado
  de e-mail ou nome completo, régua única `adultNicknameIssue`, que também recusa apelido que imite
  a equipe), `welcome_audience` (resposta "para quem é" das boas-vindas), moderação
  (`nickname_moderated_at/_by`), `last_request_id`, `version` (0 = ainda sem linha). Gravar o
  apelido limpa a moderação. É a **fonte única do nome público adulto**: o Hub não usa mais o nome
  da conta nem o `adult_profiles.display_name` do Members.
- **`family_adult_invitations`**: convite NOMINAL do segundo adulto, segredo só como sha256 (o
  token vai no fragmento do link `${COMMUNITY_URL}/convite/familia#<token>`, e-mail
  `family-adult-invitation` best-effort), validade de 7 dias, um pendente por família (único
  parcial), idempotente por `(issued_by, request_id)` com hash do comando. Só o principal convida,
  com login recente; capacidade de 2 adultos; recusa durante 30 dias depois de uma saída comum.
- **`family_member_exits`**: saída (`left`) ou retirada pelo principal (`removed`); o principal não
  sai. A saída encerra `family_members`, as guardas de acompanhante dele nas crianças da família
  (`revokeGuardianStudyAccess`) e os convites que ele emitiu, na mesma transação. A equipe analisa
  (`review_reason` death|security|responsibility_change) e só então o prazo de 30 dias deixa de valer.
- **Aceite**: só a sessão do e-mail convidado, com login recente e os Termos
  (`FAMILY_PARTICIPATION_TERMS_VERSION`); entra em `family_members` com `['manage_family']` (a
  cobrança fica com o principal) e **não cria guarda**: a guarda segue por criança
  (`guardian_invitations`). Antes disso, nenhum dado infantil.
- Camadas: `domain/family/family-membership.ts` (regras puras e erros), porta
  `family-membership-repository.port.ts`, `DrizzleFamilyMembershipRepository` (locks: família por
  `pg_advisory_xact_lock('family:<id>')`, contas por `profile:<id>` em ordem), serviço
  `application/family/family-membership.service.ts` (sessão adulta, nunca perfil ou suporte) e
  `routes/family-membership.routes.ts`: `GET/PUT /auth/me/public-identity`,
  `GET /auth/families/:id/membership`, `POST …/adult-invitations[/:id/withdraw]`,
  `POST /auth/family-adult-invitations/{preview,accept}`, `POST …/membership/leave`,
  `DELETE …/adults/:userId`; equipe (`superadmin|admin`): `POST /auth/admin/families/:id/exits/:exitId/review`
  e `POST /auth/admin/adult-public-identities/:userId/nickname-moderation`; S2S:
  `POST /auth/internal/adult-public-identities` (≤200 ids → `{userId, nickname|null, moderated}`
  só de contas ativas; o Hub chama direto, fora do Gateway).
- Provas: `tests/unit/family-membership.test.ts`, `tests/db/family-membership.test.ts`
  (`FAMILY_IDENTITY_TEST_DATABASE_URL`) e o contrato do template em
  `tests/unit/message-templates-contract.test.ts`.

## Sessão do responsável: dois portadores e confirmação de identidade (03/12/2026)

A área dos responsáveis está saindo do Kids para o app adulto "Família". O adulto passa a agir
com a **sessão regular** dele; a sessão adulta do Kids saiu (camada 3 do corte, 06/12/2026). A
**guarda não mudou**: o que cada adulto pode fazer por cada criança segue em `profile_guardians`,
`guardian_authorities` e custódia. O tipo de sessão e quem pagou nunca concedem nada; o portador
só prova QUEM age e QUANDO se autenticou.

- **Dois portadores, uma definição.** `resolveGuardianSessionCarrier` mora no **core**
  (`@sistemazero/core/security`, `guardian-session-carrier.ts`, desde 04/12/2026) e é a única
  regra: perfil, suporte, desktop e qualquer contexto Kids nunca portam; só a sessão regular porta. O `domain/guardian-session/guardian-session-carrier.ts` do
  Auth só reexporta a regra e guarda o leitor das claims. Members (`resolveParentActor`) e
  arquipelago-api (`lerResponsavel`) leem os headers do Gateway pela mesma função. Três leitores
  no Auth usam essa regra e nenhum caminho guarda cópia dela:
  - claims do JWT: `guardianSessionFromClaims` (estudo/aparelhos e a confirmação de identidade);
  - headers do Gateway: `resolveGatewayGuardianSession` em `interfaces/http/auth.ts` (apelido do
    `guardianSessionFromGatewayHeaders` do core; `parent-session.ts`, `parent-consents.routes.ts`)
    e `resolveGatewayGuardianAuthRecent` (`profiles.routes.ts`);
  - família no banco: `guardianSessionState` + `verifyGuardianSessionRow` em
    `parent-session-state.ts`, compostos em `readGuardianSession`/`readCurrentParentSession`
    (comandos parentais, consentimentos, contexto do sujeito, identidade parental própria) e no
    SQL único de `guardian-authorization`, `family-authority` e `access-identity`.
- **Portador regular** = `ownLiveFamilyPredicate` + `regularRefreshState`
  (`regular-session-state.ts`, os mesmos de `readCurrentRegularSession`): conta ativa sem recibo
  nem intenção de exclusão, família viva, sem `kids_context`, `desktop_context` ou
  `impersonator_user_id`, com refresh vivo SEM perfil ativo e nenhum refresh vivo COM perfil.
  O prazo é o menor entre a família e o último refresh vivo. Durante a rotação do refresh a
  família fica um instante sem refresh vivo e o portador falha fechado (repetir a chamada).
  Essas expressões só podem entrar em consulta que une `refresh_token_families` a `users`.
- **Portador Kids (`kids_parent`): saiu na camada 3 do corte (06/12/2026).** `validateSession` só
  valida o aluno; uma família antiga com `kids_context` `parent` é revogada na próxima renovação. As
  três leituras de autoridade recusam também a conta com recibo de exclusão, como
  `readCurrentParentSession` já fazia.
- **`refresh_token_families.authenticated_at`** (migration `0051`, nullable, sem backfill): última
  autenticação REAL do dono na sessão regular. Nasce em "agora" no login por senha, no login por
  código e no cadastro público (produtos que não são o Kids); só a criação da família a grava
  (`CreateRefreshTokenInput.authenticatedAt`, ignorada em Kids/suporte/perfil), e a rotação a
  preserva (`RefreshTokenRecord.familyAuthenticatedAt`). Seleção e saída de perfil, troca de
  suporte, desktop e sessão de navegador abrem ou reusam famílias com NULL.
- **NULL falha fechado.** NULL = hora desconhecida = `authenticatedAt: 0` no portador: a sessão
  lê normalmente, mas NUNCA conta como login recente (`isRecentParentAuth`, 15 min,
  `PARENT_REAUTH_REQUIRED`). Toda sessão anterior à `0051` está nesse estado até confirmar a
  identidade ou entrar de novo. Nunca trate NULL, header ausente ou header ilegível como recente.
- **Claim `auth_time`** (segundos) no access token: só na sessão regular com hora conhecida, ao
  lado do `sid`. Perfil (`pfl`), suporte (`act`), Kids e desktop nunca a levam; o verificador
  recusa o token que a traga fora do contrato. Em `AccessTokenClaims` o campo é `authTime`. O
  Gateway a repassa como `x-auth-session-auth-time` (`REGULAR_SESSION_AUTH_TIME_HEADER` do core).
  A hora do token ou do header é só o primeiro filtro: os comandos releem a família no banco.
- **Login recente vale para os dois portadores.** Convites, retirada de acompanhante, aparelhos,
  consentimentos e cadastro parental já passavam por `withCurrentParentCommand`/
  `requireRecentParent`. Nas rotas de perfis (`/auth/profiles*`), a sessão regular agindo sobre
  perfil de criança agora segue a regra dos 15 minutos para arquivar, mudar nascimento ou perfil
  público e ligar a fala. Sem exigência só onde não há responsável declarado: sessão de perfil (a
  criança no próprio perfil), suporte, desktop e chamada sem SID regular (sessão de navegador da
  equipe, que não tem `sid`). Headers que declaram o responsável mas não formam portador (os dois
  juntos, SID com suporte ou perfil) valem como login antigo.
- **Confirmação de identidade (step-up)**, `SessionStepUpService` +
  `DrizzleRegularSessionStepUpRepository` + `session-step-up.routes.ts`:
  - `POST /auth/session/step-up` com EXATAMENTE uma prova, `{ password }` ou `{ code }` (as duas
    ou nenhuma: 400). Exige o Bearer da sessão regular própria; perfil, suporte, Kids e desktop
    recebem `STEP_UP_SESSION_REQUIRED` (403) antes de qualquer prova. A família é travada
    (`FOR UPDATE`) na mesma transação que revalida a sessão com `readCurrentRegularSession` e
    grava `authenticated_at = agora` (nunca anda para trás). Devolve `{ tokens }` só com o access
    novo da MESMA família (`auth_time` novo), sem rotacionar nem invalidar o refresh (modelo:
    `/auth/impersonate/mode`). Senha errada: `INVALID_CREDENTIALS` genérico e
    `auth.session.step_up.failed` com `userId` + `ip`, como o login. Cliente sem senha definida
    só confirma por código.
  - `POST /auth/session/step-up/request` envia o código ao e-mail do DONO da sessão (a rota não
    aceita endereço). Finalidade nova de OTP `step_up` (enum `otp_purpose` estendido na `0051`),
    com as regras de sempre: só hash, uso único, limite de tentativas e cooldown por conta. A
    rota pública `/auth/otp/request` só aceita `PUBLIC_OTP_PURPOSES` e nunca emite `step_up`;
    o código de login não confirma identidade e vice-versa. Resposta `{ ok, sent }`.
  - As duas rotas respondem `private, no-store` e verificam o Bearer no próprio Auth (como
    `/auth/me/password`), sem depender de headers `x-auth-*`. Na borda:
    `auth-session-step-up` (5/min) e `auth-session-step-up-request` (3/min) no
    `gateway.config.ts`, JWT de conta ativa + `passthrough`, limite por principal (o limite de
    tentativas de senha é o do Gateway) e fora do modo escrita do suporte.
- **Não mudou:** emissão e prazo da sessão Kids, `/auth/kids/session/validate` (só Kids), o
  suporte nos consentimentos (`readCurrentSupportSession`), a seleção/saída de perfil e a
  equipe (`readCurrentStaffSession`). `VerifiedParentSession` conserva a forma.
- **Provas:** `tests/db/guardian-session-carriers.test.ts` (PostgreSQL real, banco próprio,
  mesma variável `FAMILY_IDENTITY_TEST_DATABASE_URL`), a matriz da regra e dos headers em
  `packages/core/src/security/guardian-session-carrier.test.ts`,
  `tests/unit/guardian-session-carrier.test.ts` (claims, recência e linha do banco),
  `tests/unit/session-step-up.test.ts` e o bloco "Sessão regular como portadora" de
  `tests/integration/http-server.test.ts`. Mudar a regra do portador, a recência ou a emissão de
  `authenticated_at` exige rodar as quatro e `tests/proposta/p1-02.test.ts`.

## Prévia atual da equipe — P1-02, 02/12/2026

Fonte privada `/auth/internal/staff-learning-preview`, finalidade learning_preview,
ator/SID regulares próprios e alvo discriminado course/lesson. Sem licença ou fato
de aprendizagem. Reusa readCurrentStaffSession RR; o prazo é min2s/família/último
refresh normal vivo, com o mesmo predicado da existência. Fonte exige token interno
configurado e rejeita identidade de browser/suporte/Kids. Fonte composta em DI e
servidor; sem Gateway público ou DDL. SQL14/80 dirigido; novo SHA exige CI e aceite
Members. Guia docs/implantacao/fase-1/previa-equipe.md.

## Prova de aceite da P1-02 (A8, 02/12/2026, aceite pendente)

tests/proposta/p1-02.test.ts: Auth montado NO teste (support/p102-stack.ts espelha só o necessário
do composition-root, sem alterá-lo) com Drizzle real e rotas de produção; Members e Hub reais em
processos (tests/support/serve-*-for-p102.ts de cada pacote), três bancos descartáveis com as
migrations oficiais. O Auth escuta antes de compor (handler trocável, 503 até ficar pronto) porque
Members/Hub precisam da URL dele no boot. Relógio real em todos. P102_TEST_DATABASE_URL local
(/fase1_auth ou /marketing_review_tests) e P102_TEST_REQUIRED=1 no CI. Local1/18, controles
negativos reprovam. Mudar contrato de guardian-authorization, access-identity, admissão, remoção V2
ou consentimentos exige rodar este probe. Guia familia-responsaveis.md.

## Consentimento pelo suporte: só recusa ou retira (A8, 02/12/2026, aceite pendente)

Impersonação em escrita, sem Kids/perfil/desktop/SID parental: review (canAllow false,
reauthenticationRequired true) e POST deny/withdraw; allow é 403 CONSENT_SUPPORT_ALLOW_FORBIDDEN
na rota, no repositório e no CHECK da0050. readCurrentSupportSession confere a família de
impersonação viva do par alvo/operador e o operador ativo superadmin|admin; o header sozinho não
prova nada. Decisão fica com o userId do responsável e support_actor_user_id = operador, também
no impersonatorId da auditoria; o hash do pedido inclui o operador. Guarda/CAS/idempotência
iguais aos do responsável. BFF/UI Kids seguem recusando suporte. Guia consentimentos.md.

## Declaração etária parental de perfil existente (02/12/2026, aceite pendente)

ParentAgeDeclarationService/repository/rotas/DI próprios, GET+POST privado por
guarda nominal atual+organize_activities/SID atual/login recente para gravar, incluindo
perfil pendente. Não depende de comprador/criador; sem admissão/licença/social
automáticos. Ledger existente, sem DDL. Hash de comando normalizado sem SID/hora,
replay histórico sob autoridade atual antes de CAS/política; humano/revogado não
é rebaixado. Só declaração fraca elegível é substituída atomicamente. Lock conta→
perfil→SID→nonce→sujeito→política, janela parental original até commit; reader
RRreadonly inclui validade positiva. SQL12/61; regressões anteriores345/1949 e
criação62/298. Guia regularizacao-etaria-parental.md. CI/browser/implantação e
A7/A8/A1+A2/P1-02 continuam abertos; não publicar política nem ativar V2 por isso.

## Diretório parental por guarda (02/12/2026)

GET /auth/parents/learners e /:id usam ParentLearnerDirectoryService e um snapshot
readForCurrentParent RRreadonly. Duas consultas limit+1: guarda/prova vigentes e
legado próprio sem custódia nem histórico de guarda. União UUID ordenada, até100,
prazo inclui lookahead. Resumo canônico nunca recebe campos privados de ProfileView;
não depende do login do criador nem concede licença/cobrança/ação. Predicado legado
e consulta de guardas extraídos e compartilhados sem ampliar filtros antigos.
SQL dirigido11/137; HTTP145/620. Guia diretorio-parental.md. Páginas/progresso e
048003 continuam pendentes, sem backfill ou aceite de P1-02.

## Remoção adulta V2: corte operacional e ordem de locks

ADULT_REMOVAL_V2_ENABLED é false por padrão; tokens/URLs não são autorização
de ativação. Com a execução pausada (sem o worker), `POST /auth/admin/adult-removal/operations`
recusa a confirmação com `ADULT_REMOVAL_PAUSED` (409) antes do serviço (07/12/2026): antes, ela
bloqueava a conta na hora e a operação ficava parada sem quem a executasse. O Admin desabilita o
botão e explica; preflight, análise e cancelamento seguem disponíveis.
Responsável único (07/12/2026, decisão da direção): `AdultRemovalCaseService.capture` e
`AdultRemovalOperationService.confirm` recusam com `ADULT_REMOVAL_SOLE_GUARDIAN` (409) o adulto que é
o único responsável ativo (outro responsável ativo com a conta ativa) de alguma criança ativa
(`DrizzleAdultRemovalSoleGuardianCheck`). A regra fica nos serviços, antes do repositório: os
testes de banco dos repositórios seguem o protocolo puro; a prova da regra está em
`tests/db/family-identity.test.ts` e `tests/adult-removal-sole-guardian-service.test.ts`. A família
resolve antes pela exclusão da criança ou convidando outro responsável. ⚠️ No `bun test`, o
`expect(...).rejects` com essa chamada travou até o tempo do teste; use o `rejectionOf` do arquivo. Reviews046 ainda bloqueia qualificação dos peers/retidos/fila.
Não habilitar nem executar purga enquanto esses critérios estiverem abertos.
Mitigação não é aceite. Finalizer usa profile:A→users FOR UPDATE→op, igual ao
detachment; ACK anterior continua válido após login ausente. RED SQL de lock
e GREEN3/21, review independente limpo; issue046004 resolvida somente.

## Sessão regular e finalidade de direitos

JWT regular emitido com refresh leva `sid` igual ao ID real da família; rotação
preserva esse ID. Emissão avulsa/perfil/Kids/desktop/suporte não recebe sid regular.
O identificador sozinho não autoriza: a fonte privada `staff-access-rights-authority`
usa finalidade `access_rights_admin`, papel e sessão atuais, cerca e janela original
de até2s. Helper de equipe exige refresh regular atual positivo e exclui perfil
atual; ausência momentânea durante rotação não prova contexto regular. Sem DDL.
Plano: `docs/superpowers/plans/2026-12-01-p1-02-sessao-equipe-direitos.md`.

## Cerca para emissão e encerramento adulto

OTP/reset/handoff devem travar as contas antes dos desafios e conferir o estado
atual com `lockActiveAccounts`. A ordem das contas é determinística; agregado
lido anteriormente não autoriza emissão depois da cerca. Desktop segue conta
antes de pareamento/dispositivo. Revogação continua permitida com conta cercada.
O encerramento Auth preserva perfis/evidências e não equivale à finalização
física entre serviços. Guia: `docs/implantacao/fase-1/desvinculacao-auth-remocao-adulta.md`.

## P1-02: fonte real do propósito adulto (01/12/2026)

POSTprivateadult-removal-purpose temDIreal/tokenconfig/nobearer-xauth/no-store;
não confirma/executa. Ledgeractualop+target/RRreadonly/2sdesdeantesTX/guardfim/
timeout503; checkedAtapósprojeção, validUntiloriginalnão renovado. Validaoprecord
hashes/aceitaçãohistórica/correlações e projetaDTOmínimo semSID/reason/childIDs/
guardas/fullsnapshot. Tuplemissing/outrotargetnull; corrupçãonãoviramissing.
Actor/targetpodemsumir e payloadcasoexpurgar: propósitoimóvelmantido, sememprestar
SID antiga ouexigirnovoSupadminparaworker. MembersgatewaySEM DIatéprodutordeploy.
SQL252/1306(novos6/39), HTTP140/563, Core/gateway20/104, reviewlimpo/Biome18.
SemDDL/migration. Typefixguardnullabletestconfirmação semcast/focoSQL1/13,
review035esperaCI; CacSQL46689346978/interfaces46689346959verdes. AuthRailway
continua d560SUCCESS97526526, semnovasfontes. Guiapontefonte-proposito-remocao-adulta.md.
P102/021001/peers/finalização/consumidores/UX/corte/journalgateabertos; nãoprodução.


## P1-02: confirmação/cerca adulta preparada (01/12/2026)

adult-removal-operation.repository não temDI/rotas/worker atécorteconsumidores.
Actualownregularsupadmin+autor/RCcontas-users→SID→opnonce→case; draftpayload
vigente/scopeinteg1SQLhashigual/self-adminprotegidos/MAXversionnegado. TXatomic
opimmutable+caseconfirmed+usersblocked/version++. NovaAuth0046geradaoficialmente:
1tabelanova/uniqueop-case-target/noUserFK/FKcasecurta +somentecheckstatecase.
ACKantesalvo/TTL/apósnovaSIDoualvoausente, não reabre/renova/restaura. Caso
confirmed não cancela; readcasematchingopqueryseparadaevitaoutercolumnstripping
doDrizzle emSQLexpressionselected; snapshotRRourowlockmantémconsistência.
Context.restrictUntil reduzmesmodeadline/timeout/finalguard aoTTL: RED0/1→GREEN1/4.
Fencesactiveaccount/assertnotDeleting/legacyguard consultamopledgerterminal.
Refresh.create agoraaccountadvisory→usersSHARE→currentactive/fences/receipt antes
INSERT: staleaggregate nãoemitefamilies/tokens RED0/1→GREEN1/4; SQLerrorspropagam.
Não é prova de todoaccess-only. SQL246/1267/HTTP139/556/Core12/62/review034dois
corrigidos+deltaslimpos. JWT Anegado/BcontinuaemtabletA comUUIDadult=profile,
semalterarorigem/guardas/família/licença. Guia confirmacao-remocao-adulta.md.
acc4todos4types46684401683/SQL46684401044/interfaces46684400778/SSH46684400838verdes;
novocódigoexigepróprioschecks. P102/021001/peers/finalização/consumidores/UX/
corte/journalgateabertos; semconfirmaçãoreal/purga/produção.


## P1-02: casos de remoção adulta preparados (01/12/2026)

adult-removal-case captura/cancela/lê drafts, não confirma/executa remoçãoV2.
DI real/3rotas privadas/tokenconfig obrigatório/noBearer/xauth/no-store.
Sessão própria regular superadmin atual/<=2s/finalguard. WritesRC com contas/
usuários ordenados→SID→nonce/case; scope1SQLsnapshotintegral, readsRRreadonly.
Não usar RRwrite: snapshot anterior à espera duplica INSERT em replayconcorrente
(RED23505→GREEN1/3). Nonce autorUID+comando completo/ACKhistórico apósTTL,
cancel/alvoausente/novaSIDprópria; sóautor cancela/hash/reason, não reabre.
Payload720h separado metadados, maintenanceboundedSKIPLOCKED semrota/cron.
Auth0045 somente tabela nova; JSONnull/motivoSQLnull rejeitados. Projeções
compartilhadas preservam preflightv1. SQL232/1188(novos14/89), HTTP139/556,
Core8/44/reviewindependente+deltalimpos. Guia casos-remocao-adulta.md.
Corrigidos doisTSdo testeHTTPpreflight (JSONCoreparse/headersRecord); nova
qualificação remota necessária. P102/021001/consumidores/UX/V2operacional/
corte/gatejournal abertos; nenhuma mutação fora do ledger nemprodução.


## P1-02: inventário Auth da remoção adulta preparado (01/12/2026)

adult-removal-preflight é fonte privada com DI real, token configurado obrigatório,
sem Bearer/x-auth/no-store. Próprio superadmin regular atual, RRreadonly/janela
<=2s/finalguard/timeout/erro503. Conta e recibos legados + cinco páginas UUID
independentes <=200/totalantescursor: perfis a PRESERVAR por origem ou histórico
de guardaA, guardasA, famíliasprincipalA inclusiveclosed, membershipsA e links
explicitamenteaccountA. PerfilUUIDigualA não vira adulto; conta ausente não
elimina perfis/origens. Sem nomes/email/DOB/corpos de consentimento ou qualquer
aprovação de apagar. Hash request+facts; cursor parcial não é inventário completo.
Guard privado literal dos4sources anteriores compartilhado; helperstaff declara
sóactor pois SQL não usa finalidade. Nenhum SQL/projeção/hash anterior alterado.
SQL218/1099(novos6/53), HTTP138/543, Core16/92(novos4/22), reviewindependente limpo,
semDDL/mutação/Gateway/consumer/purga/remoçãoV2. Guia
`docs/implantacao/fase-1/preflight-remocao-adulta.md`. P102/021001/V2/UX/corte abertos;
novoSHA precisa checks/deploy próprios. e334tipos46669436952/SQL46669436817 verdes.


## P1-02: estudo durante recuperação financeira (01/12/2026)

FamilyAccountAggregate.losePrincipal produz recovery_pending comprincipalNULL.
familyStudyStatePredicate aceita active ou esseestadofinanceiro, sem alterar
qualquer guarda/custódia/licença. deviceStudyCustodyPredicate e
profileStudyCustodyPredicate substituem nomes antigos nos dois consumidores de
Study; readDeviceScope usa mesma regra. Persistemperfilactive/ready, custódia
family_account, aparelho/grant/SID reais e guarda atual organize_activities.
Closed, recovery comprincipalnonnull, custódiapendente, arquivo e revogação
continuamnegados. authorizeMember financeiro não muda; B não recebe autoridade financeira.
RED0/1 após DELETE físico A emfixture; GREEN4/37, fullAuth212/1046, políticas10/44.
IncluiperfilUUIDigualA e aparelho criadoA/autorizadoB, refresh/storage/proveniência,
list/rename/renew/novoaparelho/código semfinanceiro. Reviewindependente inicial/
delta limpos. SemDDL/rotas/DI/flags. DELETE/regularização apenasnobancodescartável:
V2operacional/purgas/UX/corte e P102/021001 permanecemabertos. Guia
`docs/implantacao/fase-1/continuidade-recuperacao-financeira.md`. Novocheckremoto
nãoépresumido. FixMembers032 confirmado nalaneaprendizagem46668177516/SQL46668177226;
interfacespendentesnaúltimaconsulta.


## P1-02: ciclo atual dos destinatários para jobs (01/12/2026)

POST interno conversation-delivery-lifecycle temDIreal/tokenconfig obrigatório,
semBearer/x-auth/no-store. Requestpurposeconversation_delivery/opUUID/1..50IDs,
semator/SID/flags. Fontefactualmínima parajob, NÃO aprovaoperaçãoMember nematendimento.
RRreadonly/janela<=2s/finalguard; erropróprio503. Perfis conservamorigem/status/
admission/UTC6/custodyNULL, ordem/ausência, semnomes/DOB/telefone/email/financeiro.
Worker deveconferir ledgerconfirmado real antesefeito. CustodySQLpuroextraído
compartilhaStaffDirectoryv1semalterarhash/projeção. sql-window-failure mantém
55P03/57014/causewalk, cadafonteerropróprio. SQL208/1009 foco6/36, HTTP137/536,
Core/gateways34/168; reviewindependente limpo. SemDDL, consumidorMemberssemDI.
Authstagingd560SUCCESS97526526 confirmado, sóprodutoresanteriores; novoSource
necessitaconfirmação deploy. P102/021001 abertos; guia ciclo-destinatarios-jobs.md.

## P1-02: diretório atual de destinatários (01/12/2026)

Novo POST privado staff-recipient-directory, DIreal/tokenconfig obrigatório,
semBearer/x-auth/no-store. Reusa sessão regular própriaTEAM_ROLE/read; snapshot
RRreadonly e janela<=2s/reduzida àsessão/guardpósprojeção. Searchliteral1..100/
cursorUUID/totaisantespágina, selectIDs únicos ordenados/ausência explícita.
Fatosperfilsomente, semjoinusuáriocriador: origemcadastro preservada apósbloqueio/
ausência, semassumirguardiãoB/principal. Display seguepublicNickname??Criador(a),
nomeprivado sófiltro, sememail/DOB/telefone/financeiro. status/admission/custody
NULLoureal/familyState eµsSQL sãofatos, nãoelegibilidade/licença/roteamento.
Coredigestv1 records/page; consumidorMemberssemDI atéconfirmarprodutorimplantado.
SQL202/973 foco7/45, HTTP136/530, Core/gateway26/133. Reviewindependente limpo;
semDDL/migração/dadosreais. RemoçãoV2/fluxointeiroP102/021001 continuamabertos.
Guia docs/implantacao/fase-1/destinatarios-atuais.md.

## P1-02: inspeção mínima de identidade histórica (01/12/2026)

Produtor privado learning-history-identities com DI real, token obrigatório,
sem Bearer/x-auth/no-store. staff-session-state compartilha consulta real de
SID/papel/status/pwd/remoção com staff-conversation-authority; novo leitor exige
admin/superadmin. Sessão/fontes no mesmo readonlysnapshot, janela<=2s até depois
da projeção; timeout da fonte reduzido à expiração real da sessão. Retorna porID
account/profile/creation separados, ausências e criadores divergentes intactos;
NÃO classifica namespace/posse/guarda. SQL UTC6µs e hash canônico dos fatos mínimos,
sem nome/email/DOB/telefone/senha/financeiro. SQL195/928, foco10/63, HTTP135/524,
Core18/45, review independente limpo. Sem DDL; consumidor/ledger/classificação
pendentes. Guia fontes-identidade-historica.md; P102/021001 abertos.

## P1-02: sessão atual de equipe para recados (01/12/2026)

Produtor privado staff-conversation-authority com DI real, token obrigatório,
sem Bearer/x-auth-* e no-store. SQL readonly confere SID próprio regular, papel
TEAM_ROLES atual, status, senha definida, ausência de remoção/recibo terminal,
revogação/Kids/desktop/impersonação. Resposta inclui pedido, papel e users.version
real (pode ser0); janela <=2s começa antes daTX e respeita expiração da sessão.
Clock/timeout recusam503. Core/staff define read/reply/manage, sem StudySID ou
privileged; Members ainda deve autorizar destino e roteamento, não conceder
acesso às instituições por papel global. Core2/12, SQL190/894, HTTP135/524,
review independente limpo. Sem DDL/consumidor público; confirmar SHA implantado
antes de integrar. Guia autoridade-equipe-recados.md; P102/021001 abertos.

## Prova SQL de expiração no estudo (01/12/2026)

family-identity.test.ts observa a espera advisory real do trigger no banco
descartável com prazo monotônico de1s e polling condicional. Não voltar ao loop
de100SELECTs imediatos: CI7c60 falhou por esgotar observações em40ms antes de o
writer chegar ao INSERT. Só avança relógio após witness; finally único sempre
libera/aguarda holder+pending e remove trigger. Não ampliou prazo de autoridade
nem mudou produção. Foco1/4, regressão185/865; revisão independente limpa.


## P1-02: verifiedActor de estudo (01/12/2026)

O produtor learner-storage agora emite verifiedActor obrigatório junto ao scope,
na mesma janela/consulta readonly. Deriva conta/SID dos predicados Study atuais,
perfil/familyId da custódia real e authorizationVersion da delegação real.
supportCaseId=null porque a sessão já exclui impersonação/desktop. Não usa a
família financeira própria do guardião B como contexto da criança de A e não
promove B a gestor financeiro. Core correlaciona campos e congela o ator. Somente
a identidade atual é atestada: outras ações revalidam suas próprias permissões.
SQL família46/173 e Core13/17 passaram; revisão independente limpa. Sem migration
ou consumidor Members composto; API privada em implementação, sem protocolo
de fallback. Consumidor só após confirmar SHA com esse contrato implantado.

## P1-02: identidade de armazenamento infantil (produtor, 01/12/2026)

POST privado `/auth/internal/learner-storage` tem DI real e exige token interno
configurado, sem Bearer/x-auth-* ou Gateway. Core/learning-identity distingue
sujeito de armazenamento do autorizador atual. O leitor reutiliza predicados
Study atuais e conserva proveniência do pedido/perfil; não usa StudyGrant como
criador. Divergência falha fechada, negativa não leva proveniência, janela até2s
revalidada antes do retorno. Sem migration. SQL família46/171, Core6/7 e HTTP135/524;
revisão independente limpa. Produtor não concede licença ou consentimento;
consumidor, writers/readers e remoçãoV2 continuam abertos. ADR007 e
docs/implantacao/fase-1/identidade-armazenamento.md registram limites e mapa.

## P1-02: tentativas de admissão por fonte (01/12/2026, preparado)

0044_chubby_tusk CLI acrescenta tentativas/mudanças e FK composta nullable do
job existente. Criação insere primeira tentativa sem reescrever intenção;
FamilyAdmissionService processa pelo worker existente, sem outra fila/timer.
Troca exige sessão/recência/gestão familiar e guarda atuais; sucessora aguarda
cancelamento terminal. Reserva→materialização canônica→reconferência→ready,
revalidando lease/tentativa/guarda/custódia/idade e prazo até depois do SQL.
Snapshots do criador não autorizam; não trocar accountUserId por familyId.
SQL35/151+legado20/86, unidade/transporte/migration26/50, reviews020 com2P2
corrigidos. Preparado SEM DI/rotas públicas enquanto Members8ad: não chamar
isso ativação. Runbook docs/implantacao/fase-1/tentativas-admissao.md.

## Fase 1: identidade atual por ação (30/11/2026, em integração)

`ReadAccessIdentityService` e `DrizzleAccessIdentityRepository` revalidam conta emissora,
SID, contexto Kids, custódia e permissão da ação. `actorId` é a conta emissora; o perfil
é `effectiveProfileId`. Leitura/exportação do adulto exige `read_progress`; comunicação,
`communicate`; edição/organização, `organize_activities`. O aprendiz usa aparelho/grant
atuais e não pode assumir `manage`/`mediate`. Custódia explícita nunca volta ao fallback
por `account_user_id`; suporte declarado não comprova autorização.

A factory `/auth/internal/access-identity` exige token configurado inclusive em dev e
recusa headers de usuário. A resposta tem lease máximo de dois segundos e não é token
bearer. A factory está registrada no servidor com DI real e testada por HTTP + PostgreSQL.
Integração completa de P1-02/03, exclusão e troca dos guards continuam abertas.
Não ligar as rotas públicas de família antes dessas dependências.

## Fundação familiar da fase 1 (em implementação)

Preparação canônica local em `family-profile-creation.repository.ts`: perfilpending,
custódia, aceite com SID/documento/recibo reais, autoridade inicial própria/escopo,
intenção durável por fonte e job/auditoria atômicos. Core `/profile-admission` define
comando/recibo estritos. Sem DI/rota/worker remoto ainda. Nova0043 gerada acrescenta
duas tabelas e referência nullable/expandeCHECKs; sem backfill/indexativo. Guardas
compartilhadas conferem a política original e sua retirada inclusive para convites;
worker legado só trabalha custódiaNULL sem histórico. Novos13/53+família185/865+
admissãolegada20/86+unit12/46 passaram, revisão independente sem novosachados.
Declaração etária separada já integrada na mesmaTX, com políticaeducational_access/
profile e método declared_age reais; ledger existente, versão1, inconclusivo/
insuficiente. profileAgeBandAt compartilha cálculo com leitores. SQL18/73 e
regressão48/220 passaram, revisãoindependente limpa. SemDDLnovo após0043publicada.
Reserva/materialização/cancelamento e UX continuam abertos; criação ainda semDI.

Política de responsabilidade inicial separada em Core `/guardianship`, domínio
family/guardianship-policy e repositório/serviço próprios. Nova0042 gerada cria
apenas políticas/revisões/retiradas. Corpo canônico/hash SQL, aprovaçãoFK real,
CAS e replay sem ressurreição; substituída é superseded, retirada explícita terminal.
Cinco rotasadmin têm DI real e Gateway exato; guard compartilhado com aferição
preserva token obrigatório/papelatual/recusasKids/suporte/desktop. Novos17/99 e
regressão48/220 (65/319), servidor135/524, Gateway3/122 passaram. Preflight readonly
23:15UTC confirmou tabelas ausentes e sha256 nativo em ambos ambientes. SEM política
operacional aprovada ou declaração/guarda inicial persistida; UI administrativa
implementada no Console, ainda em qualificação remota; criação/worker
por fonte continuam abertos. Ver ADR004 e responsabilidade-inicial.md.

`Core/assurance`, domínio `assurance` e `DrizzleAssurancePolicyRepository` preparam
políticas etárias imutáveis por finalidade/sujeito, CAS, revisão real com FK,
retirada terminal, hash recalculado e qualificação com lease de dois segundos.
Declaração permanece insuficiente; idade não cria guarda. Migration0040 gerada
cria sete tabelas novas, sem modificar tabelas ativas. A0041 acrescenta age_version
ao perfil e renomeia o campo do ledger vazio (preflight readonly em ambos ambientes).
SQL25/145, unidade16/35 e regressãofamília185/865 passaram, assim como a
revisão independente. AssuranceService tem DI real e rotasadmin explícitas;
age-qualification é privada, sem Gateway/Bearer/x-auth-*. HTTP134/518 passou.
Gestão de políticas no Console integrada e qualificada em navegador2f2669b;
sem avaliação operacional/consumidores; não ativar
cadastro ou permissões por esse bloco. Ver docs/implantacao/fase-1/afericao-etaria.md.
`DrizzleAgeAssessmentRepository` prepara registro manual por admin atual,
substituição atômica dos fatos anteriores, revogação e leitor atual com janela.
Declaração na criação/UI/consumidores ainda pendentes. Somente mudança de nascimento
incrementa ageVersion e exige nova avaliação; apelido/mesmaDOB preservam. O escritor
compartilhado persiste o contador atomicamente e protege overflow (reviews-012).
`GET /auth/admin/age-assessments/review` resolve caso administrativo mínimo, com
operador atual, tipo/sujeito/finalidade explícitos, snapshot readonly e janela2s
contada ANTES da primeira consulta. Core AgeAssessmentReview não contém DOB,
nota privada ou segredo. Reusa fatos/qualificador;32SQL/185 +16unit/35 passaram,
HTTP134/518 e Gateway2/79. Não confundir faixa declarada com avaliação confirmada.
UI manual/BFF na ficha Kids integrados em código e em qualificação remota;
consumidor da criação ainda pendente. readAt vem do snapshot servidor e não
concede autorização nova. Ver reviews-014/015 e runbook.

`members-profile-capacity.gateway.ts` e a porta ProfileCapacityGateway estão preparados
SEM DI/worker: credencial dedicada de admissão, corpo durável e recibo correlacionado
por operação/alocação/perfil/fonte/versões. Motivos409 tipados ficam distintos de
indisponibilidade de transporte/contrato. Não ligar antes do produtor Members implantado
e da intenção de criação por fonte integrada. Ver runbook admissao-por-fonte.md.
O mesmo cliente prepara cancelamento com operação própria/reserva original e
correlação exata, semDI/worker. Só409PROFILE_RESERVATION_CONFLICT é conhecido para
cancelar; outras falhas preservam pendência. Reserva exige checkedAt/validUntil
atuais (até2s); não é TTL da alocação durável. Cancelamento é fato terminal semTTL.
Transporte44/87 passou, ACKexpiradoRED0/1→GREEN1/2. Relógiofinitoantesrede e
retornomonotônico: review018RED0/2→GREEN44/87, correção confirmada. SemDDLnovo.

Autoedição do aluno registrada em GET/PATCH `/auth/kids/profile/details`, com DI real,
Bearer verificado e origem interna obrigatória. Campo permitido: apelido/telefone;
sem alvo no body, consentimento ou dados privados parentais. Revalida sessão/aparelho/grant
e guarda atual, CAS/recibo0039 e janela até fim do SQL. Travas aparelho antes de SID
respeitam suspensão anônima. `study-custody-state` e `study-session-state` são compartilhados
com o estudo. Ver [autoedição](../../docs/implantacao/fase-1/autoedicao-estudo.md).
A interface Kids está conectada e qualificada em0228; famílias/convites/backfill
não foram ativados.

O [cadastro parental](../../docs/implantacao/fase-1/cadastro-parental.md) tem porta/serviço e factoryHTTP preparados, ainda sem registro. Principal atual com organize_activities, SID/recência/prova/versões no TX; ledger de recibos sem cópia de PII, CAS detailsVersion e patch seletivo compartilhado. A0039 gerada acrescenta a versão e o ledger; nenhum índice em tabela ativa. Voz/visibilidade não pertencem ao comando de cadastro. ListProfiles usa listLegacyForSession; edição/arquivo antigos recusam custódia ou qualquer histórico de guarda sob lock. Leitores internos por conta/IDs são modelos de dados, não provas de autoridade. Não ativar famílias antes de integrar BFF/UX/autoedição Study/arquivamento canônico e retirar escritores anteriores. Consentimentos e estudo reutilizam readCurrentParentSession; diretórios/cadastro usam readForCurrentParent no mesmo módulo. Factory parental exige token interno configurado inclusive em dev.

- Migração `0031_illegal_matthew_murdock` é aditiva: família durável, permissões financeiras separadas da guarda, provas, convites opacos e histórico de consentimentos. A custódia legada permanece anulável até backfill e integração dos escritores.
- `DrizzleFamilyRepository` consulta autoridade e sessão atuais; `GuardianService` exige sessão parental real e login recente nas retiradas. A ponte de proprietário legado preserva IDs sem inventar aceite ou consentimento.
- Convites guardam somente hash; o segredo é entregue uma vez. Reemissão retira a geração anterior atomicamente. Destinatário conhecido e versão da relação são fixados na emissão; uma retirada invalida convites anteriores, inclusive outro que ainda não foi aceito. Aceite e auditoria são atômicos.
- Comandos públicos de família/guardiões/convites levam o SID real até a transação. `parent-session-state.ts` centraliza a leitura e `withCurrentParentCommand` trava/revalida sessão depois das cercas de conta/perfil; autenticação recente da borda não basta. Hora atual, recência exclusiva de15min e menor prazo de SID/guarda/prova/convite/janela2s são conferidos até o fim do SQL, com rollback integral. Criar família exige sessão vigente; convites e retirada também recência. Não aplicar esse caminho ao bootstrap/backfill S2S. O diretório administrativo também recebe VerifiedActor e conserva o prazo da associação até o retorno. Ver `docs/implantacao/fase-1/comandos-parentais.md`.
- `0032_mighty_plazm` integra a retirada aos aparelhos, códigos e sessões. A ativação fixa `activeGrantId` antes do refresh; código tem `revokedAt` separado. Na regra original, trocar autorizador aposentava o aparelho; a0038 substitui isso pela custódia familiar e arquivo do grant. Trocar de família ou vencer a credencial continua aposentando o aparelho (`tokenHash=null`, `retiredAt`), sem reabrir sessões antigas. Escritores e retirada compartilham a cerca da conta antes dos locks de aparelho.
- A migration31 anterior era inédita e não aplicada, comprovado por consulta readonly em staging/produção. Foi regenerada pelo script oficial sem índice em tabela ativa; não houve edição manual de SQL nem waiver do guard `check:migrations`. Evidência em `docs/implantacao/fase-1/migration-preflight.json`.
- Os módulos HTTP novos ainda não são registrados na aplicação pública neste recorte. Integração dos leitores/dispositivos, exclusão sem cascata dos filhos, admissão e interface permanecem na tarefa P1-02. Este componente não conclui a fase.
- `tests/db/family-identity.test.ts` usa DB aleatório próprio e migrações reais; `FAMILY_IDENTITY_TEST_REQUIRED=1` torna a prova obrigatória na CI SQL. Nunca usar URL de produção.


## A faixa etária pela data de nascimento (trilhas por faixa, 07/12/2026)

- **`POST /auth/internal/profiles/age-bands`** (`internal-profile-age-bands.routes.ts`, montada sob
  `/auth/internal`, `private, no-store`): S2S DIRETO do members (sem o gateway). Guarda das leituras
  de fato: `requireInternalFactSource` (token configurado e conferido, sem `authorization`/`x-auth-*`,
  sem o atalho de dev) e `x-consumer-id === 'members'`; senão 401. Corpo `{ profileIds }` (1 a 100
  uuids, `ProfileAgeBandsRequestSchema` do core, validado UMA vez no serviço; inválido → 400). Lê com
  `profiles.listActiveByIds` e responde `{ today, bands: [{ profileId, band }] }`
  (`profileAgeBandFact` de `@sistemazero/core/age-bands`, dia de São Paulo). ⚠️ Nunca a data, o nome,
  a conta, nem o dia da próxima mudança (junto com a faixa, ele revelaria a data). Perfil arquivado,
  inexistente, sem data, com admissão pendente ou provisório da escola (sem conta dona) → `band: null`,
  sem distinção. Serviço: `ReadProfileAgeBandsService`. Testes: `tests/unit/profile-age-bands.test.ts`
  e o bloco "faixa etária interna" de `tests/integration/http-server.test.ts`.
- A antiga `POST /auth/internal/profiles/ages` (idade em anos para a área das instituições, lote 19)
  foi APAGADA no E1b (`2078a5c2a6`) e não volta: a faixa é o dado que os serviços precisam.

## O perfil da criança inscrita pelo código (29/11/2026, Famílias e Escolas, lote 14)

- **`POST /auth/internal/profiles`** (`internal.routes.ts`, `requireInternalToken`, `private,
  no-store`): o serviço `institutions` cria o perfil da criança inscrita pelo código DEPOIS do
  pagamento (a conta sem plano tem teto 0). Corpo `InternalCreateProfileBody` `{ requestId,
  accountId, name, birthDate }`, com o MESMO `PROFILE_NAME` (3 a 60) e a mesma data do cadastro de
  sempre (o core repete a régua em `CHILD_NAME_MAX`; mudou aqui, mude lá). Chama o MESMO
  `CreateProfileService` do `POST /auth/profiles` (`deps.profiles.createProfile`, passado pelo
  `server.ts`): teto do members SEM privilégio de equipe (`privileged: false`, também para conta da
  equipe), admissão de sempre, perfil público e fala desligados, `impersonatorId: null`. 201
  `{ profile: { id, name } }` (o nome que os pais deram), também na repetição com o mesmo `requestId`
  (o id da inscrição); com outros dados → 409 `PROFILE_CREATION_CONFLICT`. Conta inexistente → 404
  `USER_NOT_FOUND`; inativa → 403 `USER_NOT_ACTIVE`; teto → 409 `PROFILE_LIMIT_REACHED`; validação,
  data futura ou ≥18 anos → 400. ⚠️ O `institutions` só trata como recusa definitiva o 4xx com um
  desses códigos (o resto vira 502 e o funil repete): erro novo aqui que deva parar a inscrição
  entra também na lista `DEFINITIVE_AUTH_CODES` de lá. Sem migration e sem índice novo.
- **`POST /auth/internal/profiles/ownership`** devolve também `fullName` (o nome que os pais
  cadastraram) quando o perfil é válido; `name` continua o nome público (as oficinas). A inscrição
  usa o `fullName` na autorização (o nome nunca vem do navegador).
- Na borda, as duas só para o consumidor `institutions` (módulo opcional das instituições do
  gateway). Teste: bloco "perfil criado pela inscrição do código" em
  `tests/integration/http-server.test.ts` e o `fullName` no teste do vínculo de oficina.

## Vínculos com instituições, claim `inst` e motivo do "entrar como" (28/11/2026, Famílias e Escolas, lote 10)

- **Tabela `auth.institution_links`** (migration `0028_institution_links`, tabela nova com os
  índices no mesmo arquivo): `subject_id` + `subject_kind` (`account` = quem trabalha na
  instituição; `profile` = o aluno), `institution_id`, `institution_kind`, `role`, `grade` (só aluno),
  `status` (`pending|active|ended`), `starts_at`, `ends_at`. Vocabulário do
  `@sistemazero/core/institutions` em texto com CHECK gerado das listas do core (`sqlList`), mais
  os CHECKs de regra: aluno ⇔ perfil, ano só no aluno, encerrado com `ends_at` e o aberto que
  termina depois de começar (`institution_links_period_ck`; o repositório o traduz em 400). Índice por
  `subject_id`; único parcial (`subject_id`, `institution_id`, `role`) com `status <> 'ended'`.
  Sem FK no sujeito (pode ser conta ou perfil). ⚠️ O perfil-padrão legado tem o MESMO id da conta:
  toda leitura filtra por id E tipo (`InstitutionLinkSubject`).
- **Claim `inst`**: `AuthTokenService.issueAccessForUser` (login, renovação, entrada da criança,
  troca de perfil, sessão de navegador; o desktop NÃO leva) lê `listInForce` do SUJEITO (o
  perfil na sessão de perfil, senão a conta) e passa `institutions` ao emissor, que grava a claim só quando
  há algum (no máximo 10, `parseInstitutionLinkClaims` do core). `toClaims` devolve `inst`; entrada
  fora do formato sai e a claim nunca derruba o token. Encerrar some na renovação seguinte (até
  15 min). ⚠️ A sessão de SUPORTE (`act`, em qualquer modo) NÃO leva vínculos: no modo escrita
  quem entrou como a gestora agiria com a autoridade dela na escola, fora da entrada da equipe com
  motivo do serviço `institutions` (revisão de 28/11/2026). ⚠️ Falha ao ler os vínculos não derruba
  o login: o token sai sem a claim e fica o log
  `auth.institution_links.read_failed` (erro, espelhado no Sentry). Sem `institutionLinks` nas
  opções (os testes antigos), nada é lido.
- **Rotas internas** (`interfaces/http/routes/institution-links.routes.ts`,
  `InstitutionLinksService`), mesma guarda das `/auth/internal/*` e `private, no-store`:
  `POST /auth/internal/institution-links` grava (201 criou, 200 atualizou o não encerrado; um INSERT
  com `ON CONFLICT ... WHERE status <> 'ended'` e `xmax = 0`). ⚠️ Regravar conserva o que NÃO veio
  (estado, ano, início e fim); `null` apaga o ano e o fim. Sem isso, regravar o ano de um aluno
  pendente o ativava antes do bilhete, e regravar o tipo tirava o fim do contrato; `POST …/:id/end` encerra
  (idempotente, `INSTITUTION_LINK_NOT_FOUND` → 404); `GET …/check?subjectId=&institutionId=
  [&role=][&subjectKind=]` responde `{active, links}` na hora, só de sujeito que ainda pode usar o
  vínculo (conta ativa, perfil não arquivado). Conta inexistente → 404
  `USER_NOT_FOUND`; perfil inexistente ou arquivado → 404 `PROFILE_NOT_FOUND`; aluno com conta,
  equipe com perfil, papel fora do tipo (`linkRolesFor`), ano fora do aluno ou fim no passado →
  400. Campo desconhecido no corpo some (normalize do Elysia), não dá 400. Na borda desde o lote 11
  (28/11/2026), no módulo opcional das instituições do gateway (só com `INSTITUTIONS_URL`):
  `auth-internal-institution-links-{save,end,check}`, HMAC só do consumidor `institutions`, com o
  `AUTH_INTERNAL_TOKEN` injetado como nas outras internas. Quem chama é o aceite do convite (grava
  o vínculo ATIVO da conta, `subjectKind: 'account'`) e o retirar da equipe (encerra pelo id que o
  serviço guardou no convite).
- **Exclusão da conta**: `deleteById` apaga, na mesma transação, os vínculos da conta e dos perfis
  dela. **Arquivar o perfil** (`archiveOwned`) encerra os vínculos dele na mesma transação.
- **"Entrar como" com motivo**: `POST /auth/admin/users/:id/impersonate` aceita o corpo opcional
  `{reason?}` (`ImpersonateBody`); sem corpo segue igual. Régua `normalizeImpersonationReason`
  (a mesma `normalizeStaffEntryReason` do core: espaços juntados, aparado, 10 a 500); fora dela →
  400 antes de emitir o bilhete; em branco vale como não enviado. O TEXTO não vai ao log (a equipe
  costuma citar a família; os logs são sem PII): o `auth.impersonation.requested` leva só
  `reasonLength`. ⚠️ Guardar o texto pede um lugar próprio na auditoria (a linha que a borda grava
  em `audit_logs` não tem campo de texto livre): pendência do lote 11, quando o Admin passa a mandar.
- Testes: `tests/unit/institution-links.test.ts` (serviço, claim, rotas e motivo; fake em
  `tests/fakes/institution-links.ts`), o caso do motivo em `tests/integration/http-server.test.ts`
  e `tests/db/institution-links.test.ts` (Postgres real no CI: único parcial com pedidos
  simultâneos, CHECKs, leitura por id e tipo, exclusão da conta).

## App da sessão, claim `app` (04/12/2026, Jornada única J4b)

- **Claim `app`** (`kids`, `familia`, `escola`; `@sistemazero/core/security`, `session-app.ts`):
  sessão Kids e de perfil são `kids`, a de suporte é `familia` e a regular é a do app que abriu a
  sessão. O emissor recusa app incoerente com o contexto; o verificador ignora valor fora da lista.
- **`refresh_token_families.app`** (migration `0054_refresh_family_app`, CHECK `familia`/`escola`
  ou NULL): gravado só quando a família REGULAR nasce, como o `authenticated_at`. A renovação e o
  login reforçado mantêm o app. NULL = família de outro tipo ou anterior à J4b (vale Família).
- **Login do Escola**: `POST /auth/login` e `/auth/otp/verify` aceitam `app` (`familia` ou
  `escola`), mandado pelo BFF a partir da config do app (`ShellConfig.app` no member-shell), nunca
  pelo navegador. `escola` exige vínculo de equipe ATIVO com uma escola
  (`AuthTokenService.assertSchoolStaff`, consulta direta `hasInForceSchoolStaff`, 403
  `SCHOOL_STAFF_REQUIRED`, que o member-shell repassa); falha na leitura propaga. No código de uso
  único, o vínculo é conferido antes de gastar o código. A RENOVAÇÃO de uma família do Escola
  confere o vínculo de novo antes de consumir o token: sem ele, a família acaba. O cadastro abre
  sessão do Família, e a sessão do Escola não entra em perfil (`SCHOOL_SESSION_PROFILE`), então
  sair do perfil nunca troca uma sessão do Escola por outra. O vínculo também segue na claim
  `inst`, relida em toda emissão.
- Provas: `tests/unit/session-app.test.ts` e `tests/db/repositories.test.ts`.

## Irmãos da sessão de perfil (Arquipélago, fase3-12, 29/10/2026)

`GET /auth/profile-session/siblings` (`ListSiblingsService`): só na sessão de PERFIL
(`x-auth-account-id`; fora dela, 403). Devolve `{ siblings: [{ id, name }] }` dos outros perfis
ATIVOS e prontos da mesma conta, na ordem da grade, e nada mais (sem foto, nascimento, telefone ou
dado da conta). É o que o BFF usa para pôr o nome nos recordes e nas visitas do jogo; a grade
completa (`/auth/profiles`) segue sendo da área dos pais. Teste em
`tests/integration/http-server.test.ts` ("irmãos").

## Aviso de 18 anos do perfil Kids (20/10/2026)

O perfil NUNCA é cortado ao completar 18 anos (a regra "um perfil válido não perde acesso" do
`setBirthDate` continua valendo). O responsável recebe UM e-mail `profile-turned-18`
(`nome` = primeiro nome da conta, fallback `Responsável`; `nome_perfil`; `link` = constante
`ADULT_AREA_URL`, oferta `/pro/comunidade-dos-criadores/oferta/continuar` com UTM `perfil-18`).
Job `NotifyAdultProfilesService` (application/maintenance): boot + `PROFILE_ADULT_NOTICE_INTERVAL_MS`
(default 6 h, 0 desliga, teto 2.147.483.647 do `setInterval`, não roda com NODE_ENV=test). ⚠️ Só
sobe com o Messaging configurado (`GATEWAY_URL` + `AUTH_HMAC_SECRET`, `adultNoticeJobState`): com
o cliente nulo o envio resolveria e o aviso ficaria registrado para sempre sem e-mail; sem eles,
loga UMA vez `profile.adult_notice.disabled` (`reason: messaging-not-configured`). O `link` segue
constante (o Auth não tem env com a URL pública do funil). Roda sob advisory lock de SESSÃO numa conexão
reservada (`withSessionAdvisoryLock`, chave `1635430518`; não xact, porque o ciclo faz HTTP).
Elegível: perfil ativo, com `birth_date`, conta dona ativa, 18º aniversário (dia civil de São
Paulo; 29/02 → 01/03) entre hoje-7 dias e hoje (`domain/profile/adult-notice.ts`; a faixa exata
de nascimentos vai ao SQL). O responsável sai de `account_user_id`, inclusive no perfil-padrão
legado (`id = id da conta`). Dedupe para sempre em `auth.profile_adult_notices` (PK no perfil,
FK em cascata; migration `0025_profile_adult_notices`), gravado DEPOIS do envio; a
idempotencyKey `profile-turned-18-<profileId>` cobre crash entre envio e registro. Falha de
envio não registra e repete no próximo ciclo enquanto estiver na janela. Testes:
`tests/unit/profile-adult-notice.test.ts`, `tests/db/profile-adult-notice.test.ts` e o contrato
`tests/unit/message-templates-contract.test.ts` (chaves do Auth no seed do Messaging).

## Admissão de perfis Kids (implementação em andamento, 18/10/2026)

`profiles.admissionState: pending|ready` é separado de `active|archived`. As migrations geradas
`0023_profile_admission_expand`/`0024_profile_admission_pending` preservam todos os existentes
como ready e mudam somente o default futuro para pending. Não foram aplicadas em ambiente real
por esta frente. Criação usa requestId estável por submissão, hash dos dados normalizados e
perfil+consentimento+job `profile_admissions` na mesma TX. Pending conta no teto; retry não cria
irmão nem replica consentimento. A grade parental pode exibi-lo; seletores/sessões/público/
ownership/estudo exigem active+ready.

Auth chama somente o initializer privado Members com owner capturado. `MEMBERS_PROFILE_ADMISSION_TOKEN`
é uma credencial dedicada, igual nos dois serviços, exigida em produção; não reutilizar o token
interno geral nem expor no browser. Ausência nega a rota também em dev. RPC nunca ocorre em TX.
ACK ready disputa lock LOCAL `profile:<account>` e linhas account→profile→job, revalidando owner,
conta ativa, perfil ativo/pending e lease atual; não exige a política ainda na mesma versão porque
Members já materializou direitos permanentes. O worker limita cada ciclo, reclama um job por vez,
tem retry durável/lease e drena chamada ativa no stop.

Edição usa `editDetails(owner, decide)` com decisão síncrona sobre estado fresh sob os locks locais
account→profile; grava somente os campos fornecidos. Não existe `update(snapshot)` de perfil.
`archiveOwned` altera apenas o ciclo de vida e cancela o job pendente na mesma transação.
Nenhuma edição escreve admissionState; voz sem mudança preserva revogação/data/trilha.
SQL causal teve RED6→GREEN10/32 asserções em banco QA novo5434; expand/default foram exercitadas
sobre perfis ativos e arquivados reais anteriores à0023. Claim usa alias não qualificado em
FOR UPDATE OF (PostgreSQL recusa a relação schema-qualified). Types e regressão completa Auth
continuam pendentes; o recorte ainda não habilita o rollout.
Clientes/requestId, retry parental, backfill e rollout completo devem acompanhar o contrato; não
habilitar tráfego parcialmente. Captura inicial suspende criadores antigos e preserva coorte Auth
completa (inclusive sem XP e arquivados), sem lock crossDB/2PC.

## Operações da equipe no TUI (15/10/2026)

`POST /auth/staff/operations` é uma fachada de operações tipadas, com JWT + refresh vigente da mesma conta. Revalida família/linha, papel, estado e senha definida; não aceita Kids, perfil ou impersonação. Auditoria de intenção é durável antes de qualquer mutação. O schema compartilhado está em `@sistemazero/core/staff`. Mensageria é delegada por HMAC às rotas staff do messaging; demais leituras/resposta de helpdesk usam o Bearer no gateway. Studio build usa STUDIO_PRO_RUNTIME_URL/TOKEN somente no servidor. A rota tem teto de 2.032.768 bytes; o limite das outras rotas é preservado. O timeout de borda é 65 s para builds. Nunca registrar body desta rota: contém refreshToken. Testes em staff-operations.test.ts e staff-gateway.test.ts.

## Fala da criança (voz → texto) por perfil (14/10/2026)

- **O quê:** no Kids a criança pode FALAR em vez de escrever as mensagens para a equipe (o navegador
  grava, o servidor transcreve, a voz nunca é guardada, a criança confere e envia o texto). Os PAIS
  decidem POR CRIANÇA. Colunas `profiles.voice_input_enabled` (boolean NOT NULL, default `false`) e
  `voice_input_enabled_at` (timestamptz nulo = a hora do consentimento EM VIGOR, a última vez que
  ligaram; volta a `null` ao desligar), migration `0019_profile_voice_input`.
  `ProfileView.voiceInputEnabled` sai na lista de perfis e no `GET /auth/me` da sessão da criança
  (é por aí que o app Kids lê); o `_at` NUNCA sai na view.
- **Trilha do consentimento** (LGPD art. 8º §2º: o controlador prova o consentimento; migration
  `0020_profile_voice_input_events`): tabela APPEND-ONLY `auth.profile_voice_input_events` (`id`
  `gen_random_uuid()`, `profile_id` FK → `profiles` `ON DELETE CASCADE`, `account_user_id`
  snapshot da conta dona, `enabled`, `actor` `parent|support`, `impersonator_id` = ator REAL da
  sessão de suporte, `created_at`; índice `(profile_id, created_at)`). Uma linha por MUDANÇA
  efetiva (desligada→ligada ou ligada→desligada), inclusive o perfil criado já ligado; reenviar o
  mesmo valor não grava. O `_at` do perfil continua sendo zerado ao desligar DE PROPÓSITO: ele
  responde "há consentimento agora?"; o histórico (quando ligou, quando desligou, quem) é a trilha.
  - **Como grava:** `setVoiceInputEnabled(valor, ator, agora)` deixa uma `VoiceInputConsentChange`
    pendente no agregado (fora do snapshot; ida e volta antes de salvar = nada). O
    `DrizzleProfileRepository` a grava na MESMA transação do perfil (`createWithinLimit` já era
    transacional; o `update` abre transação só quando há mudança, trava a linha com `FOR UPDATE`
    e só grava se o valor do banco ainda é o outro: duplo clique não duplica). ⚠️ As colunas da
    fala só são escritas JUNTO com a linha da trilha: um `update` sem mudança pendente nem toca
    nelas (uma edição defasada de nome não religa a fala sem prova). O ator vem do
    `x-auth-impersonator-id` (`impersonatorId` nos comandos de criar/editar, `voiceInputActor`
    na policy); sem ele, `parent`.
  - **Suporte só desliga, em três camadas:** a policy (403 `FORBIDDEN`), o agregado
    (`VoiceInputSupportCannotEnableError`, 403) e um CHECK no banco
    (`profile_voice_input_events_actor_ck`: `parent` sem `impersonator_id`; `support` com ele e
    `enabled = false`).
  - **Sem rota de leitura** (consulta por SQL, para auditoria/jurídico). **Fora da purga
    periódica.** Sai com a exclusão física da conta pelo painel (`deleteById` apaga os perfis e a
    FK em cascata leva a trilha: é dado pessoal da criança).
  - Testes: `tests/unit/profile-voice-input.test.ts` (agregado e serviços com o fake, que espelha
    a trilha em `InMemoryProfileRepository.voiceInputEvents`), o "o suporte nunca liga" de
    `tests/integration/http-server.test.ts` (o ator do header chega à trilha) e
    `tests/db/repositories.test.ts` (persistência junto, duplo clique, edição defasada, CHECK e
    cascata na exclusão).
- **Por quê desligada por padrão:** é consentimento dos pais, e a Política promete a opção mais
  protetiva por padrão. Perfil antigo vem `false`.
- **Regras** (`voice-input.policy.ts`, régua ÚNICA de criar e editar): a criança (`x-auth-account-id`)
  não liga nem desliga (403 `FORBIDDEN`, "A fala da criança só pode ser alterada pelos
  responsáveis"); o suporte (`x-auth-impersonator-id`) nunca LIGA, mesmo em modo escrita (403
  `FORBIDDEN`), mas pode desligar; LIGAR pede o login recente de 15 min do responsável Kids
  (`PARENT_REAUTH_REQUIRED`), também no `POST /auth/profiles` com `voiceInputEnabled: true`.
  **Desligar é livre** (voltar ao mais protetivo nunca encontra obstáculo). Só a passagem de
  desligada para ligada conta: reenviar `true` com ela já ligada é no-op, preserva a data do
  consentimento e não grava trilha (`setVoiceInputEnabled`). ⚠️ Diferente do
  `publicProfileEnabled`, que segue pedindo login recente nos DOIS sentidos (de propósito, não
  unificar).

## Vínculo de perfil para oficinas (14/10/2026)

`POST /auth/internal/profiles/ownership` é S2S protegido por token interno. Recebe `accountId`
e `profileId` (UUID ou null), valida conta ativa e perfil ativo pertencente à conta, devolve
somente `{ valid, name?, fullName? }` sem cache (`fullName` desde o lote 14, só com perfil). Null
verifica a conta para uma vaga ainda sem perfil. **Desde 07/12/2026**, com `familyAdult: true` no
corpo (só o live do Members manda; o Institutions segue com a dona), o perfil também vale para
OUTRO adulto da família da criança (o segundo responsável), pela régua da seleção da compra
(`DrizzleFamilyCommerceAuthorityRepository.canSelectProfile`: pertença vigente com
`manage_family`, conta ativa, família em estado de estudo, criança ativa, admitida e sob guarda da
família). Vale para a reserva da vaga avulsa, a inscrição pela equipe e a escolha da criança na
vaga (live do Members). Testes: `tests/integration/http-server.test.ts` e
`tests/db/family-commerce-authority.test.ts`.

## Acesso infantil por aparelho — correções do review (10/10/2026)

- ⚠️ **Desde 06/12/2026 (corte da área dos pais, fase 2, camada 1) nenhum login emite mais esta
  sessão:** login, código e cadastro abrem sempre a sessão REGULAR, e o `platform: 'kids'` do corpo é
  aceito e ignorado (o `RequestOtp`/esqueci-senha ainda o usam para a base do link). O Gateway recusa o
  token com `kids.parent`. Na camada 3 (06/12/2026) o tipo saiu do Core e do Auth
  (`newParentKidsSession`, `PARENT_SESSION_MAX_AGE_MS`, o ramo `parent` do `validateSession` e o
  `kids_parent` do portador).
- **Login recente (≤ 15 min)** nas ações de aparelho E em arquivar perfil, mudar `birthDate` e ligar/
  desligar `publicProfileEnabled` (só quando o valor MUDA). Mesmo erro `PARENT_REAUTH_REQUIRED` (403).
  Desde a camada 3 do corte só a sessão REGULAR própria recebe a exigência (ver "Sessão do
  responsável: dois portadores" no topo); sem responsável declarado (perfil, suporte, desktop,
  chamada sem SID) segue sem ela.
- **Token do ALUNO mínimo:** sem `email`/`firstName`/`lastName`/`phone`/`signupSource` (o nome da
  criança é `pfl.name`). O papel da EQUIPE (superadmin/admin/staff, `isPrivilegedUserRole`) é
  conservado; qualquer outro vira `customer`. `toClaims` aceita o aluno sem esses campos (chegam `''`).
- **`GET /auth/me` em sessão de perfil** (`pfl`: aluno ou suporte num perfil) devolve `{ profile }`
  (`ProfileView` do PRÓPRIO perfil, `GetOwnProfileService`), nunca `{ user }` da conta.
- **Reconhecimento do navegador** (`/auth/kids/device`) só lista a família com ao menos UMA autorização
  VIVA naquele navegador; sem ela, `{ profiles: [] }` (a tela pede código).
- **Navegador de outra família:** sem autorização viva da família anterior, o código (ou o "Liberar
  este computador") RELIGA o navegador na mesma transação (revoga sessão e autorizações antigas); com
  autorização viva → `DEVICE_OTHER_FAMILY` (409), sem consumir o código e sem revelar a outra família.
- **Limite do resgate:** só FALHAS contam (10 por IP em 10 min, `attemptsExhausted` lê, `takeAttempt`
  conta); sucesso e repetição idempotente não. Depende de `TRUST_PROXY`/`TRUSTED_PROXY_HOPS` corretos.
- Desde a0038, `saveGrant` conserva `id`/`createdAt` apenas no slot não encerrado do mesmo autorizador. Encerramento/troca gera ID novo e arquivo terminal; o índice produtivo original permanece. `revoke`/`revokeOnDevice` derrubam na hora a
  família da sessão aberta com aquela autorização (lock do aparelho antes da autorização).
- **Logout `allSessions`** com refresh de ALUNO revoga só a família dele.
- **`/auth/kids/forget`** exige Bearer parental recente e autoridade atual sobre todos os perfis associados ao aparelho, inclusive arquivo retido. Cadastrador financeiro não basta.
- **Seleção/saída antigas de perfil** recusam contexto Kids (`KIDS_CONTEXT_FORBIDDEN`, 403) pelo header
  do Gateway ou pela família do refresh enviado.
- **Purga:** `purgeExpiredRecords` (application/maintenance) isola a purga do acesso por aparelho
  (falha dela não pula os tokens); lotes repetidos até esvaziar com teto por ciclo; autorizações
  encerradas/vencidas saem após 90 dias (`STUDY_GRANT_RETENTION_MS`).


## Diretório interno para recados Kids — 11/09/2026

`GET /auth/internal/teacher-recipients` exige o token interno e pagina perfis ativos com responsável
ativo; omite órfãos e contas bloqueadas/suspensas. Retorna perfil, conta, nome da criança e nome/e-mail
do responsável. O `total` é anterior ao filtro de status da conta: consumidores avançam pelo offset
solicitado até atingir o total, mesmo quando uma página filtrada fica vazia. O Members determina
acesso e fixa os destinatários; a lista de conversas não é um cadastro de alunos.

> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Elysia, Drizzle, Zod, jose,
> Bun, etc.) — não confie só na memória; APIs mudam. Para **pesquisa, exploração e entender padrões**,
> use o **MCP do Octocode** em repositórios GitHub relevantes. Faça certo e atualizado — não "de cabeça".

Guia operacional para trabalhar neste package. Leia antes de editar.

## O que é

**Serviço de identidade (IdP)**: cadastro/login, usuários, papéis (RBAC) e
**emissão de JWT** (access + refresh). É o emissor que o
**[@sistemazero/api-gateway](../api-gateway)** verifica (o gateway resolve o
usuário das claims e autoriza por rota). Runtime: **Bun**. Linguagem: **TS (ESM)**.

> Estado: **slices completos e testados** (registro/login/refresh/logout/me + JWKS;
> admin de usuários; reset/definição de senha + **OTP por e-mail** — login passwordless
> e recuperação por código — + self-service de perfil c/ avatar + rotas internas S2S),
> 105 testes passando (incl. `tests/db/` contra Postgres real — pulados sem banco).
> **1º full review (2026-06-05) com TODOS os achados implementados** (rotação
> atômica, fail-closed em prod, readyz/bind, purga, cooldowns — ver "Decisões").
> **2º full review (2026-06-05, prod-readiness) com TODOS os achados implementados**:
> `x-internal-token` TAMBÉM nas rotas admin (anti-spoof dos `X-Auth-User-*`),
> messaging+COMMUNITY_URL obrigatórios em prod (fail-fast), logout `allSessions`
> revoga TODAS as famílias, purga em LOTES + índices `expires_at`, revoke preserva
> timestamp, avatarUrl só http(s), log de login falho, stack no unhandled.
> Migrations `0000_*` (schema `auth`), `0001_*` (`password_reset_tokens`), `0002_*`
> (`otp_codes`), `0003_*` (`users.avatar_url`), `0004_*` (índices `expires_at` da
> purga), `0005`–`0011` (impersonação/perfis Netflix/auditoria — ver histórico) e
> **`0012_*`** (`users.password_set_at` — marco "o dono definiu a própria senha" —
> **com backfill `created_at` para os existentes**, ver Decisão 13), `0014_*`
> (`refresh_tokens.impersonation_writable`), `0015_*` (`refresh_token_families`,
> com backfill das famílias existentes), `0016_enable_pg_trgm` (extensão de busca textual) e
> `0017_profile_search_indexes` (GIN trigram no nome do perfil e no nome/e-mail concatenado da
> conta). Não declare `0014`–`0017` aplicadas em
> produção sem executar `db:migrate` no ambiente.

## Arquitetura (DDD + Hexagonal)

Espelha o `payments`. A regra de dependência aponta sempre para dentro.

```
src/
├── domain/          # núcleo puro (SEM framework)
│   ├── shared/         # AggregateRoot, Entity, DomainEvent
│   ├── user/           # user.aggregate + role/status/events/errors
│   ├── value-objects/  # email (normaliza+valida), password-policy
│   └── ports/          # user-repository, password-hasher, token-issuer, refresh-token-repository
├── application/     # casos de uso: register, login, refresh, logout, get-me
│   ├── admin/          # gestão de usuários pelo painel: list-users, get-user, update-user
│   ├── tokens/         # auth-token.service (emite access+refresh, rotação)
│   └── mappers/        # user-view (público; SEM passwordHash) + admin-user-view (admin)
├── infrastructure/
│   ├── config/env      # Zod fail-fast
│   ├── persistence/drizzle/  # schema (users, refresh_tokens), db, repositórios, migrations
│   └── security/       # bun-password-hasher (argon2id), jose-token-issuer, keys (HS256/RS256+JWKS)
├── interfaces/http/ # Elysia: server, routes/{auth,admin}.routes, dtos (TypeBox), auth (bearer/ip + resolveGatewayActor), error-handler
├── composition-root.ts  # injeção de dependências (ÚNICO lugar que instancia adapters) — ASSÍNCRONA
└── index.ts             # loadEnv → createApplication → start (+ sinais)
```

## Comandos (de dentro de `packages/auth`)

| Comando | O quê |
|---------|-------|
| `bun run dev` / `start` | servidor (watch / produção), porta 3002 |
| `bun run typecheck` | `tsc --noEmit` |
| `bun test` | testes (rode com **sandbox off** — gotcha do monorepo). Inclui `tests/db/` contra Postgres REAL (banco dedicado `sistemazero_test` na :5433, criado pelo próprio teste; sem banco → PULADOS, suite segue verde) |
| `bun run db:generate` / `db:migrate` | migrations (Drizzle) |
| `bun run db:seed --email <e> --password <p> [--first <n>] [--last <s>] [--role admin\|staff\|superadmin\|customer]` | cria/atualiza usuário |
| `bun run check` / `check:fix` | Biome |

**Sempre** rode `typecheck` + `bun test` antes de concluir.

## Decisões & invariantes (leia antes de mexer)

1. **O contrato `null | usuário`** vive em dois lugares: `UserRepository.findById/findByEmail`
   (→ `null` no miss) e `GetMeService.execute` (→ `UserView | null`). A borda
   (`/auth/me`) traduz `null` em **401**. O `user-view` NUNCA expõe `passwordHash`.
2. **Senha:** `Bun.password` com **argon2id** (memory-hard). Verificação em tempo
   constante. O agregado guarda só o HASH (hashing é da infra). Login devolve erro
   **genérico** ("credenciais inválidas") + verifica um hash "isca" quando o e-mail
   não existe (anti-enumeração por timing).
3. **Refresh token:** valor opaco (32 bytes), guardado **só como sha256**. Rotação
   em cada `/refresh` via **claim ATÔMICO** (`claimForRotation`: `UPDATE ... WHERE
   rotated_at IS NULL AND revoked_at IS NULL RETURNING` — dois `/refresh`
   concorrentes com o MESMO token disputam e só um vence; o perdedor é tratado
   como REUSO). **Reuse-detection:** apresentar um refresh já rotacionado/revogado
   (ou perder o claim) → revoga a **família** (`family_id`) inteira (mitiga roubo).
   Logout revoga o token (ou a família). NÃO troque o claim por check-then-act:
   a corrida contornaria a reuse-detection para sempre (achado A1 do full review).
   **Sessão de navegador marketing (`0022`, `browser_sessions`):** `/auth/browser/session/exchange`
   consome atomicamente um refresh comum da equipe ativa e cria uma credencial opaca
   estável, armazenada somente como SHA-256. Lock da família precede o token. Mantém
   família e prazo absoluto existentes; recusa Kids, perfil, desktop e impersonação.
   `/access` consulta revogação/expiração e papel/status atuais antes de emitir JWT;
   `/disconnect` revoga a família. O BFF consulta a cada requisição, sem cache de JWT web.
   Não altera `/refresh` nem sua detecção de reuso. Purga/exclusão em cascata acompanha
   a família/usuário. Respostas dessas rotas são `private, no-store`.
4. **Tokens (jose v6):** access JWT carrega `sub,email,firstName,lastName,role,status`
   (+ `phone`/`signupSource` opcionais). `JWT_ALG` = HS256 (segredo, default) ou
   RS256 (chave privada + JWKS público). O `verifyAccessToken` PINA o `alg` e valida
   `iss`/`aud`. JWKS só tem chaves em RS256.
5. **Papéis/Status:** `user_role` = superadmin/admin/staff/professor/customer (default no
   cadastro: `customer`; `professor` entrou na migration 0052, melhoria do admin Lote 16: quem faz o
   conteúdo, fora de `TEAM_ROLES`, sem acesso às rotas de contas; `GET /auth/admin/teaching-people`
   devolve só nome e papel da equipe e dos professores ativos); `user_status` = active/pending/suspended/blocked (default:
   `active`; só `active` autentica/renova). `pending` reservado p/ verificação de
   e-mail (futuro).
6. **HTTP:** corpo validado por **TypeBox** (`t`, como o payments); erros de domínio
   → status no `error-handler` (EMAIL_ALREADY_IN_USE→409, INVALID_CREDENTIALS→401,
   USER_NOT_ACTIVE→403, etc.). Params `:id` das rotas admin e os `ids` do batch
   validam **uuid por pattern** (400 na borda, não 22P02→500 no banco).
   `composition-root` é **async** (carrega chaves + hash isca no boot) →
   `index.ts` faz `await createApplication(env)`. `verifyAccessToken` PINA também
   o **`typ: 'access'`** (JWT futuro de outro tipo assinado pela mesma chave não
   vale como access token). Bind em `HOST` (default `::`, dual-stack — IPv6 do
   private networking do Railway); `/health` = liveness, **`/readyz`** = readiness
   com probe de banco (healthcheck do Railway, como o payments).
   **Purga periódica** (composition-root, a cada 6h + boot, advisory lock
   `pg_try_advisory_xact_lock` próprio — chave `1635430504`, espaço GLOBAL ao
   banco compartilhado): apaga refresh/reset/otp expirados há > 7 dias (folga
   preserva a detecção tardia de reuso enquanto importa). O `deleteExpired` roda
   em **LOTES de 5k** (subquery LIMIT — uma DELETE única num backlog grande
   estouraria o `statement_timeout` de 30s e a purga NUNCA completaria) sobre os
   índices `*_expires_idx` (migration `0004`). `revoke`/`revokeFamily` filtram
   `revokedAt IS NULL` (preservam o timestamp ORIGINAL — trilha de auditoria).
   **Logout `allSessions: true` = `revokeAllForUser`** (TODAS as famílias/
   dispositivos — revogar só a família do token apresentado deixaria os outros
   dispositivos logados). **Fail-fast de produção no env:** além do
   `AUTH_INTERNAL_TOKEN`, produção exige `GATEWAY_URL` não-localhost + `AUTH_HMAC_SECRET`
   (sem eles o messaging é NO-OP silencioso — reset/OTP/convite responderiam 200
   sem nunca enviar e-mail) e `COMMUNITY_URL` não-localhost (links de e-mail).
   Login com senha errada loga `auth.login.failed` (userId + ip — auditoria de
   brute-force POR CONTA; a resposta segue genérica). `avatarUrl` no PATCH /me
   só aceita `http(s)://` (os apps renderizam como `src` — sem o pino,
   `javascript:`/`data:` armazenado viraria vetor). O `unhandled.error` loga
   `serializeError` (inclui stack).
7. **Opcionais `phone`/`signupSource`:** fluem do DTO de registro → agregado →
   colunas nullable → claims do token → `user-view`. `signupSource` = app/canal do
   cadastro (funnel/web/mobile/admin).
8. **Reset/definição de senha (`password_reset_tokens`):** token opaco (32 bytes),
   guardado **só como sha256**, single-use (`consumed_at`); emitir um novo **consome
   os pendentes** (1 token vivo/usuário). ⚠️ **DOIS TTLs (07/2026):** o "esqueci a
   senha" público usa `RESET_TOKEN_TTL_MINUTES` (60, CURTO — fluxo sensível); o link
   de **1º acesso** (convite do admin + welcome pós-compra do funil) usa
   `INVITE_TOKEN_TTL_MINUTES` (**14 dias**, LONGO — a pessoa compra hoje e pode só
   acessar dias depois). O `CreatePasswordTokenService.execute` aceita `ttlMinutes`
   por chamada (default = o do reset); convite/1º-acesso passam o longo.
   `POST /auth/forgot-password` responde **SEMPRE 200** (anti-enumeração) e envia o
   e-mail `password-reset` via **gateway → messaging** (HMAC de borda, consumer `auth`
   — `GATEWAY_URL`+`AUTH_HMAC_SECRET`; timeout por `GATEWAY_REQUEST_TIMEOUT_MS`;
   sem URL/segredo o envio é no-op) com link
   `${COMMUNITY_URL}/redefinir-senha?token=...` — envio **best-effort** (falha só loga).
   `POST /auth/reset-password` troca a senha e **revoga TODAS as sessões**.
   `POST /auth/internal/password-tokens` (S2S; HMAC do funil no gateway +
   `x-internal-token` = `AUTH_INTERNAL_TOKEN` — **OBRIGATÓRIO em produção**, ≥ 16
   chars, fail-fast no boot; sem ele a checagem fica fail-open) emite o token do
   **1º acesso pós-compra** — o funil monta o link e envia o e-mail `welcome`.
   O forgot-password público tem **cooldown POR CONTA**
   (`RESET_REQUEST_COOLDOWN_SECONDS`, 60; 0 desliga): re-pedido na janela é no-op
   silencioso (não re-envia nem invalida o token vigente — fecha spam de inbox /
   DoS do token legítimo por IPs distribuídos; o limit do gateway é só por IP).
   Os fluxos S2S/convite chamam o `CreatePasswordTokenService` SEM cooldown.
   `POST /auth/internal/ensure-buyer` (mesma proteção S2S) é **create-or-get por
   e-mail**: SEMPRE devolve `{ userId, created }` (201 criou / 200 reaproveitou) — é
   o que destrava o COMPRADOR RECORRENTE (que no `register` recebia 409 e ficava sem
   `userId`, logo sem concessão de acesso). NÃO emite tokens (S2S, sem sessão).
   **Backfill de telefone (06/2026):** usuário pré-existente SEM `phone` (ex.: conta
   criada por convite do admin) ganha o telefone do comando na compra — best-effort
   (falha só loga `ensure_buyer.phone_backfill_failed`, nunca quebra a compra) e
   NUNCA sobrescreve telefone já salvo (o self-service do `/me` prevalece).
9. **Self-service (`/me`):** `PATCH /auth/me` edita nome/telefone/**foto**
   (`avatarUrl` — URL pública; o UPLOAD é do app cliente, ex.: community → R2;
   `null` remove; flui agregado → coluna `avatar_url` → `UserView.avatarUrl`,
   **fora das claims do JWT** — o front busca fresco via `GET /auth/me`). E-MAIL
   NÃO é editável (vínculo com as compras no payments; troca futura exigirá
   verificação). `POST /auth/me/password` troca a senha exigindo a atual; ambos
   revogam nada/todas as sessões respectivamente (troca de senha → re-login).
   **⚠️ `/me` é da CONTA — `PATCH /me` e `/me/password` RECUSAM sessão de PERFIL**
   (claim `pfl` → 403): no perfil-PADRÃO o `sub` colide com o id da conta, então
   sem esse guard a sessão de perfil escreveria na conta, furando o portão da "área
   dos pais" (full review F1). A criança edita o PRÓPRIO perfil em
   `PATCH /auth/profiles/:id` (ver Perfis); a senha da conta fica na área dos pais.
   Em IMPERSONAÇÃO, `PATCH /me` exige `act.mode='write'` (claim antiga/ausente = readonly)
   e `/me/password` recusa qualquer `act`, inclusive write. O gateway aplica a mesma política,
   mas este guard local impede bypass por acesso direto ao serviço.
10. **Impersonação (06/2026 — admin "entra como" um usuário na COMMUNITY, p/ suporte):**
    dois passos, origens distintas (admin e community não compartilham cookies).
    (a) `POST /auth/admin/users/:id/impersonate` (gateway: JWT + roles
    superadmin/admin + `x-internal-token`): re-checa a MATRIZ no serviço
    (`superadmin` → qualquer um; `admin` → só customer/staff; a si mesmo → 400;
    alvo inativo → 409) e emite **token de HANDOFF** single-use (tabela
    `impersonation_tokens`, sha256, TTL `IMPERSONATION_TOKEN_TTL_SECONDS` 60s,
    consumo ATÔMICO espelhando o `claimForRotation`), devolvendo
    `{token, expiresAt, communityUrl}` (`COMMUNITY_URL` — o admin abre
    `<communityUrl>/impersonar?token=...`). (b) `POST /auth/impersonate/exchange`
    (pública, rate-limited por IP no gateway; token no CORPO): consome o handoff e
    emite sessão DO ALVO com claim **`act`** (RFC 8693 — `sub`=alvo,
    `act.sub/email/name/mode`=ator+capacidade) e refresh de família MARCADA. O
    estado canônico fica em `refresh_token_families` (`0015`, com backfill):
    ator, modo, expiração absoluta e revogação sobrevivem à criação concorrente
    de sucessores; as linhas de `refresh_tokens` são só credenciais rotativas.
    O TTL é CURTO (`IMPERSONATION_REFRESH_TTL_SECONDS`, 2h) e não se estende ao
    rotacionar. **Toda reemissão revalida ator e alvo frescos + matriz de papéis**;
    qualquer mudança que torne o par inválido revoga a família. `POST
    /auth/impersonate/mode` muda `readonly|write` de forma idempotente, persiste
    modo + auditoria na MESMA transação e devolve só um access novo (o refresh
    permanece igual). Troca de modo e rotação disputam a MESMA linha rotativa:
    quem vence define o estado, e o refresh relê a família depois do claim antes
    de assinar o access. Auditoria persistente distingue
    `auth.impersonation.mode.write`/`.readonly`; elevação falha fechada sem trilha,
    enquanto rebaixamento cai para uma transação mode-only se o insert de auditoria
    falhar (e emite error operacional), para nunca deixar suporte preso em write.
    Erros de token são INDISTINGUÍVEIS
    (`INVALID_IMPERSONATION_TOKEN`→401); `IMPERSONATION_FORBIDDEN`→403,
    `TARGET_NOT_IMPERSONABLE`→409. Auditoria: `auth.impersonation.requested` /
    `.exchanged` / `.actor_gone` (logs) e as duas ações de modo acima
    (persistentes). Logout comum revoga a família canônica inteira; purga periódica
    inclui tokens e famílias órfãs expiradas.
11. **OTP por e-mail (`otp_codes`):** código guardado **só como sha256**, single-use
    (`consumed_at`), TTL `OTP_TTL_MINUTES` (10); brute-force travado por `attempts`
    (`OTP_MAX_ATTEMPTS`, 5 — estourou → consome o código). Um código ativo por
    (usuário, finalidade): pedir outro consome os pendentes daquela finalidade.
    `POST /auth/otp/request` `{email, purpose: 'sign_in'|'password_reset'}` (a finalidade
    `step_up`, de 03/12/2026, só sai pela rota autenticada `/auth/session/step-up/request`) responde
    **SEMPRE 200** (anti-enumeração) e envia o template `otp` via gateway→messaging
    (o código CRU só trafega ao messaging — nunca é persistido; a `idempotencyKey`
    do envio vem do **uuid do registro** (`otp-<uuid>`), NUNCA do código — sha256 de
    um espaço de 10^6 é reversível por força bruta, viraria o código persistido no
    outbox do messaging). Cooldown POR CONTA (`OTP_REQUEST_COOLDOWN_SECONDS`, 60;
    0 desliga): re-pedido na janela = no-op silencioso (não re-envia nem invalida o
    código vigente). `POST /auth/otp/verify` = login passwordless (→ tokens);
    `POST /auth/password/reset-otp` consome o código, define a senha nova e
    **revoga TODAS as sessões**. É o fluxo do `/esqueci-senha` do community (o
    reset por LINK do item 8 continua p/ o 1º acesso pós-compra). ⭐ **A SENHA É OPCIONAL
    PARA O CLIENTE (decisão da dona, 15/11/2026; substitui a trava de 07/2026):** o
    código do e-mail é pedido e aceito com ou sem senha definida, no Kids e na Comunidade
    adulta. Motivo: desde 10/10/2026 a criança tem o próprio acesso (o aparelho que o
    responsável autorizou), então a senha deixou de separar a sessão do pai da do filho; e
    quem tem o e-mail já criaria uma senha pelo "Esqueci minha senha". Quem nunca definiu
    senha CRIA a primeira pelo código `password_reset` (`POST /auth/password/reset-otp`, o
    "Esqueci minha senha"). `POST /auth/me/password` continua EXIGINDO a senha atual,
    também para quem nunca definiu uma: uma sessão roubada não pode criar senha sem provar
    a posse do e-mail. O `UserView` traz `passwordSet` para a tela mostrar "Criar senha"
    (link para o `/esqueci-senha`) em vez do formulário de troca. A EQUIPE
    (`role !== 'customer'`) continua precisando de senha: sem ela, `request-otp` não manda
    código `sign_in` (no-op silencioso) e `verify-otp` responde `PASSWORD_NOT_SET` (403,
    repassado pelo member-shell; as telas mandam ao "Esqueci minha senha");
    `StaffOperationsService` exige `isPasswordSet()` e o Admin só entra por senha.
    **Ativação:** `users.first_sign_in_at` (migration `0026`) é carimbado na primeira entrada
    (senha ou código; `markFirstSignIn`, só quando nulo, fora do CAS). `isActivated()` =
    senha definida OU já entrou; é o `activated` de `/internal/users/emails`, que decide os
    lembretes "falta ativar" do ciclo do Desafio. O backfill da `0026` usa a primeira família
    de refresh token sem impersonação (conta, não perfil) ou o primeiro código `sign_in`
    consumido. ⚠️ Histórico: a trava foi tirada só do Kids em 10/10/2026 (commit
    `197c7d114`) sem registro aqui, e o Admin seguiu dizendo "o login por código fica
    bloqueado"; não repetir mudança de regra sem atualizar este item.

12. **⚠️ Gotcha do drizzle ≥ 0.44 (vale p/ o monorepo):** erros do driver chegam
    ENVELOPADOS em `DrizzleQueryError` — o `PostgresError` original (com
    `code: '23505'` etc.) fica em **`error.cause`**. Checar `code` só no topo
    NUNCA casa (a corrida de cadastro virava 500 em vez de 409 — pego pelo
    `tests/db/`). O `isUniqueViolation` do `user.repository` caminha a cadeia de
    `cause`; siga esse padrão em qualquer mapeamento novo de erro do Postgres.
    A busca `q` da listagem admin **escapa `%`/`_`/`\`** antes do ILIKE (busca
    literal, não padrão), aceita o nome completo do responsável e usa os índices trigram da
    migration `0017` (a expressão do índice é a mesma concatenação imutável da consulta).

13. **⚠️ `users.password_set_at` — "o dono definiu a própria senha?" (migration `0012`,
    07/2026):** timestamp NULLABLE. `null` nas contas de **CONVITE** (admin) e **COMPRA**
    (funil/ensure-buyer), cuja senha é aleatória/dummy; carimbado quando o dono define a
    senha (`UserAggregate.changePassword` → cobre reset por LINK/OTP e troca logado) e no
    **cadastro público** (`register` passa `passwordSet: true`). Desde 15/11/2026 a senha é
    OPCIONAL para o cliente (item 11): o sinal NÃO trava mais o login por código do
    cliente. Ele serve à tela de senha ("Criar senha" pelo código do e-mail, via
    `UserView.passwordSet`), ao painel (`AdminUserView.passwordSet`, chip informativo "Entra
    só por código" + reenviar/definir senha) e à equipe (sem senha não entra por código e
    `StaffOperationsService` exige senha). "Ativado" deixou de ser só senha: ver
    `first_sign_in_at` no item 11. `register`
    ganhou o flag opcional `passwordSet` (**default `false` — seguro:** criação nova que
    esqueça de sinalizar nasce "sem senha", nunca o contrário). **Backfill da
    migration = `created_at` para TODOS os existentes** (nunca travar um usuário legítimo
    no OTP; contas já convidadas-e-nunca-usadas seguem resolvidas pelo painel). O repo
    `update` PERSISTE a coluna (senão o carimbo do reset se perderia).

## Perfis (estilo Netflix) — fatia 06/2026 (PR1)

Uma CONTA do responsável tem **N perfis de crianças** (tabela `auth.profiles`,
migration `0006`): `id` (vira o `x-auth-user-id` EFETIVO na sessão de perfil — PR2),
`account_user_id`, `name`, `avatar_url` (http(s), fora das claims), `whatsapp`
(opcional), `birth_date` (data de nascimento `YYYY-MM-DD`, controle de idade, migration `0008`;
`mode:'string'` evita shift UTC; a coluna segue NULLable por causa dos perfis antigos, mas todo
perfil NOVO nasce com ela, ver abaixo), `public_profile_enabled`
(bool, **default `false`/OFF** — opt-in dos pais p/ o perfil público da criança no
hub/kids: nome clicável + página pública; migration `0009`), `status`
(`active|archived` — NUNCA DELETE físico, arquivar preserva o histórico keyado no id),
`sort_order`.
- **Data de nascimento OBRIGATÓRIA** (23/10/2026, decisão da dona): o `CreateProfileBody` exige
  `birthDate` (string `AAAA-MM-DD`, sem `null`) e o agregado recusa criar sem ela
  (`BIRTH_DATE_REQUIRED_MESSAGE`, "Informe a data de nascimento da criança", 400 de validação). Na
  edição a data pode ser informada ou corrigida, nunca apagada: o `UpdateProfileBody` não aceita
  `null` e o `setBirthDate(null)` num perfil com data é recusado. Perfil ANTIGO sem data continua
  válido (o `restore` não valida; reenviar "sem data" num perfil que nunca teve é no-op) e a área dos
  pais pede a data. Única exceção: o backfill legado do perfil-padrão
  (`scripts/backfill-default-profiles.ts`) passa `legacyDefaultProfile: true`, porque a migração não
  sabe o nascimento; nenhuma rota HTTP passa isso. O member-shell espelha a regra no BFF.
- **Data de nascimento é EDITÁVEL SÓ PELOS PAIS** (06/2026): tem caminho próprio no
  agregado (`setBirthDate`, fora do `updateDetails`) e a rota `PATCH /:id` RECUSA (403)
  qualquer `birthDate` numa **sessão de perfil** (a criança) — detectada pelo
  `x-auth-account-id`. O `CreateProfileBody`/`UpdateProfileBody` ganham `birthDate?`
  (`AAAA-MM-DD`); sanidade (data real, não-futura, **menos de 18 anos no cadastro**)
  é do agregado (`assertBirthDate`) pelo **dia civil de São Paulo** (`@sistemazero/core/time`),
  sem adiantar a idade entre 21h e meia-noite local. Data inalterada é no-op: um perfil já válido não
  perde acesso nem fica impossível de editar ao completar 18 anos. Fora da faixa →
  `PROFILE_AGE_RESTRICTED` (400). `ProfileView.birthDate` flui ao painel/apps.
- **Perfil público é OPT-IN dos pais e EDITÁVEL SÓ PELOS PAIS** (gamificação,
  06/2026): a flag `public_profile_enabled` nasce **OFF** (default `false`) e tem
  caminho próprio no agregado (`setPublicProfileEnabled`, fora do `updateDetails`) — a
  rota `PATCH /:id` RECUSA (403) qualquer `publicProfileEnabled` numa **sessão de
  perfil** (a criança), o MESMO guard do `birthDate` (detectado pelo
  `x-auth-account-id`). O `CreateProfileBody`/`UpdateProfileBody` ganham
  `publicProfileEnabled?`; `ProfileView.publicProfileEnabled` flui à área dos pais. Só
  com a flag LIGADA o nome da criança vira clicável e a página pública existe no
  hub/kids. **Desde 08/2026 o CREATE também aplica o campo** (tutorial de 1º acesso do
  kids — o pai decide já no primeiro preenchimento): `CreateProfileService` chama
  `setPublicProfileEnabled` após o `create` (que nasce OFF); o guard "só os pais" vale
  por CONSTRUÇÃO na criação (a rota recusa sessão de perfil inteira). Rotas `/auth/profiles` (`profilesRoutes`,
prefixo `/auth` com paths explícitos): `GET` lista os ativos, `POST` cria, `PATCH
/:id` edita, `DELETE /:id` arquiva. O ator é a CONTA (`resolveGatewayActor` →
`x-auth-user-id`) + `requireInternalToken` (defesa em profundidade); ownership por
`profile.belongsTo(accountUserId)` → perfil de outra conta = **404** (não vaza).
- **Teto vem do members** (matrícula = fonte da verdade): o `CreateProfileService`
  chama `GET /members/internal/profile-allowance?accountId=` (S2S direto, `MEMBERS_*`
  env) e o repositório faz a contagem + insert **atômicos** (advisory xact-lock por
  conta — dois creates simultâneos não furam o teto → 409 `PROFILE_LIMIT_REACHED`).
  `maxProfiles <= 0` = a conta não comprou. Validação de foto (http(s)) no agregado.
- **Equipe interna = perfis ILIMITADOS** (06/2026): se o ator é privilegiado
  (`superadmin`/`admin`/`staff` — `isPrivilegedRole`, detectado na borda da rota a
  partir do `x-auth-user-role`), o `CreateProfileService` recebe `privileged: true`,
  **pula o S2S** do members e usa teto ilimitado (mantendo o insert atômico). É o
  espelho, p/ perfis, do acesso irrestrito de conteúdo da equipe — testar/verificar o
  Kids sem matrícula. O `customer` segue limitado pelo plano (sem regressão).
- Envs novas (ver §env): `MEMBERS_BASE_URL`/`MEMBERS_REQUEST_TIMEOUT_MS`/
  `MEMBERS_INTERNAL_TOKEN` (obrigatório em prod — o members exige o token na rota S2S).

**Sessão de perfil (PR2 — claim `pfl`, espelha a impersonação):** selecionar um
perfil EMITE uma sessão de perfil onde o access token tem `sub` = **profileId**
(atribuição de dados — progresso/comunidade se atrelam ao perfil) e a claim **`pfl`**
`{accountId, name, pub}` (**`pub`** = `public_profile_enabled` do perfil, p/ o hub/kids
gatear nome clicável + perfil público sem round-trip; a rotação re-deriva `pub` do
perfil ativo); identidade/role/status seguem da CONTA (o perfil herda). O
`refresh_tokens.active_profile_id` (migration `0007`) é a sobreposição na FAMÍLIA: o
`userId` da linha é a CONTA, e a **rotação re-deriva `pfl`** do perfil ativo (perfil
arquivado/sumido → CAI para sessão da conta — a criança volta à grade). Rotas:
- `POST /auth/profiles/:id/select` — entra/troca de perfil (um clique, **sem PIN**);
  aceita sessão da conta OU de outro perfil (trocar de irmão). Devolve `{profile, tokens}`.
- `POST /auth/profile-session/exit` — volta à área dos pais; **gateado pela SENHA do
  responsável** (a decisão de produto permite "PIN ou a senha"; o PIN curto é futuro).
- `GET /auth/internal/profiles/:id/public` — **S2S** (gamificação/hub, mesma proteção
  `x-internal-token` = `AUTH_INTERNAL_TOKEN`; SEM sessão de usuário): resolve um perfil
  por id e devolve **só nome + flag** `{ name, publicProfileEnabled }` — o MÍNIMO p/ o
  hub/kids exibir o nome clicável de um autor/ranqueado SEM expor conta, foto, telefone
  ou nascimento. `publicProfileEnabled === false` → o consumidor anonimiza (não vaza o
  nome); perfil inexistente/arquivado → 404 (não enumera).
- **Report semanal dos pais (Fase 5, 07/2026) — 2 rotas S2S em lote** (mesma proteção
  `x-internal-token`; consumidas pelo MEMBERS via `AUTH_BASE_URL`, fora do gateway;
  body `{ids: uuid[] ≤100}`): `POST /auth/internal/users/emails` →
  `{users: [{id, email, firstName, activated}]}` (identidade do RESPONSÁVEL p/ o destinatário do
  e-mail) e `POST /auth/internal/profiles/batch` → `{profiles: [{id, name,
  publicProfileEnabled}]}` (NOMES das crianças p/ o resumo + o flag PÚBLICO p/ a liga kids decidir
  o link ao perfil público sem 2º round-trip; só perfis ATIVOS — `ProfileRepository.listActiveByIds`;
  o `publicProfileEnabled` já está no agregado, projeção de 1 campo). Ambas devolvem SÓ o que existe
  (id desconhecido é omitido, não enumera).
  `activated` é somente o booleano derivado de `password_set_at` e permite ao MEMBERS lembrar uma
  compra ainda não ativada sem expor hash, token ou timestamp.
- **Guards:** **criar** e **arquivar** perfil RECUSAM a sessão de perfil (403) — detectada
  pela presença do `x-auth-account-id` que o gateway injeta só quando há `pfl`. Mas
  **editar** (`PATCH /:id`) usa `ownProfileEditContext`: a CONTA edita qualquer perfil
  dela; a **sessão de PERFIL edita SÓ o próprio** (auto-serviço da criança — APELIDO
  (`publicNickname`, desde 24/11/2026)/foto/telefone; o `:id` precisa ser o perfil ATIVO =
  `x-auth-user-id`, editar um IRMÃO → 403). O NOME COMPLETO (`name`, privado, vai no
  certificado) na sessão de perfil → 403 na rota e no `UpdateProfileDetailsService`. Trocar
  só o apelido preserva `identityConfirmedAt` (só mudar `name` sozinho zera).
  Listar e selecionar aceitam ambas. Nome do perfil exige **≥ 3 caracteres** (DTO
  `PROFILE_NAME` + `assertProfileName` no agregado). (O gateway resolve `pfl.accountId` →
  header `x-auth-account-id`, stripado da entrada/anti-spoof — ver api-gateway.)
- **Impersonação propagada no select (full review F2):** se a sessão atual é de suporte
  (o gateway injeta `x-auth-impersonator-id` = claim `act.sub`), `SelectProfileService`
  re-deriva o `act` do ATOR e marca a família — a sessão de perfil HERDA o TTL curto e
  morre com o ator (a rotação re-checa). Ator sumido/inativo no select → 403. Sem isso, o
  select "lavaria" a impersonação numa sessão de perfil normal de 30 dias e sem rastro.
  `select` E `exit` recebem também o refresh vigente: ele precisa pertencer ao mesmo
  alvo/ator e estar ativo, e seu `familyExpiresAt` autoritativo é copiado para a nova
  família. Trocar de irmão ou voltar à conta nunca reinicia as 2h de suporte.
- **Migração de produção (PR6) — `scripts/backfill-default-profiles.ts`** (`bun run
  db:backfill-profiles [--dry-run]`): cria o **perfil-padrão por conta com matrícula KIDS
  ativa** com `id = id da conta` — o progresso/gamificação/comunidade histórico (keyado no
  `user_id` da conta, pré-perfis) fica atribuído ao perfil SEM re-keyar nada (migração
  ADITIVA). Idempotente (ON CONFLICT no PK) e re-executável; cross-schema (lê
  `members.entitlements`/`courses`, escreve `auth.profiles`). ⚠️ RODA UMA VEZ, MANUALMENTE,
  ANTES de habilitar a UI de perfis (validar em staging primeiro) — NÃO é preDeploy. O
  backfill de `gamification_profiles.account_id` já é da migration `0014` do members.

## Auditoria de ações administrativas (`audit_logs`, migration `0010`)

Trilha append-only de **quem fez o quê** no painel (estorno, conceder/revogar acesso,
mudar papel/status, **entrar como** [impersonação], revogar certificado). O `auth` é o
DONO do store (autoridade de identidade); quem ALIMENTA é o **gateway** (único ponto que
autentica o ator e vê toda mutação admin — ver api-gateway §audit). Tabela `auth.audit_logs`
(`actor_id`+`actor_email`/`actor_role` snapshot, `impersonator_id` = ator REAL quando a
ação saiu de uma sessão de SUPORTE (impersonação; `null` fora dela — migration `0011`),
`action` = id da rota do gateway,
`method`/`path`, `target_id` = recurso afetado, `status` http, `ip`/`user_agent`/`request_id`,
`created_at`; índices por ator+data, alvo, ação+data, data). Rotas:
- **`POST /auth/internal/audit`** (S2S, `x-internal-token`) — o gateway emite (best-effort)
  após uma rota admin mutante responder 2xx. `WriteAuditLogService` (append-only).
- **`GET /auth/admin/audit`** (`?actorId&action&targetId&from&to&limit&offset`) — listagem
  paginada do painel. **admin+ (NÃO staff)**: expõe ações de outros operadores.
  `ReadAuditLogService` + `toAuditLogView` (datas → ISO).
Purga: retenção PRÓPRIA de **365 dias** (`AUDIT_RETENTION_MS`, compliance — bem mais longa
que a folga dos tokens), no mesmo ciclo de purga (advisory lock). É trilha de auditoria, não
dado efêmero — `revoke`/update não existem na app.

## Sentry (monitoramento de erros)

`@sentry/bun` (estável), ligado por `SENTRY_DSN` (ausente = no-op; projeto
`sistema-zero-auth` na org `informach-nucleo-de-aprendizag`, us.sentry.io).
Espelha o padrão do payments (3 camadas, `infrastructure/observability/sentry.ts`):
1. **Espelho de logs** (`withSentryMirror`, no composition-root): TODO log ERROR
   vira evento (fingerprint = nome do evento; contexto = extras) — cobre
   `otp.email_failed`/`forgot_password.email_failed`/`tokens.purge.failed` etc.
   `MIRROR_SKIP` evita duplicar o que já é capturado como exceção.
2. **`captureException` no error-handler** (500 `unhandled.error`) — evento
   canônico com stack.
3. **Process handlers/boot** (`index.ts`): init no TOPO (após `loadEnv`),
   captureException + `flushSentry()` no shutdown. `release` =
   `RAILWAY_GIT_COMMIT_SHA`, `sendDefaultPii: false` (PII-free — userId em vez
   de e-mail nos logs), `tracesSampleRate: 0` (só erros).

## Integração com o gateway

- **HS256:** defina o MESMO `JWT_HS256_SECRET` aqui e no gateway. O gateway verifica
  sem JWKS.
- **RS256:** o gateway aponta `JWT_JWKS_URL=<auth>/auth/.well-known/jwks.json` +
  `JWT_ISSUER`/`JWT_AUDIENCE`. O gateway nunca segura a chave privada.
- O gateway resolve o usuário das claims, aplica RBAC (`route.authorize`) e injeta
  `X-Auth-User-*` confiável ao upstream (e remove os de entrada — anti-spoof). As
  rotas `/auth/*` no gateway são **públicas + `passthrough`** (o IdP cuida da própria
  auth; o `/me` precisa do Bearer passando direto).
- **Rotas admin `/auth/admin/users*` e `/auth/admin/profiles/batch`** (gestão de usuários pelo painel) são a
  EXCEÇÃO: o gateway as protege com **JWT + RBAC** (`GET` listar/detalhe + `POST
  .../batch` hidratação em lote por ids → superadmin/admin/staff; `POST /auth/admin/users`
  criar + `PATCH` editar → superadmin/admin) e injeta `X-Auth-User-*` (NÃO `passthrough`)
  **+ o `x-internal-token`** (`authInternalTransforms`/`AUTH_INTERNAL_TOKEN` — o
  auth o EXIGE também no admin, igual ao members/catalog: é o que prova que os
  `X-Auth-User-*` vieram do gateway; sem isso, quem alcançasse o serviço direto
  na rede interna forjaria identidade de superadmin só com headers).
  A LISTAGEM (`ListUsersQuery`) aceita `q` (e-mail/nome, ILIKE escapado), `role`, `status` e,
  desde 06/2026 (busca avançada do painel), **`source`** (origem do cadastro = `signupSource`,
  match exato) + **`createdFrom`/`createdTo`** (ISO-8601, janela de cadastro — a rota parseia p/
  Date, `buildListWhere` aplica `gte`/`lte`). Os filtros são compostos (AND).
  O `batch` (`BatchGetUsersService` + `UserRepository.listByIds`, ≤100 ids) hidrata identidade
  p/ a área de membros (que lista `userId`s) — evita N+1. O batch irmão de perfis
  (`BatchGetProfilesService` + `ProfileRepository.listByIds`, ≤100 ids) devolve SOMENTE
  `{id,accountUserId,name,publicProfileEnabled}` de perfis ativos **ou arquivados**; isso permite à
  moderação reconstruir criança + responsável de registros legados sem snapshots e sem buscar todos
  os perfis de cada conta. A rota interna `/auth/internal/profiles/batch` permanece ativa-only e não
  expõe `accountUserId`.
  **Busca UNIFICADA de perfis (`GET /auth/admin/profiles`, leitura staff+ — a 1ª busca por nome de
  CRIANÇA):** `q?`/`limit?`/`offset?` → `{items, total}`: perfis ATIVOS (`id,name,avatarUrl,birthDate,
  accountUserId`) + `account {id,email,firstName,lastName} | null` (LEFT JOIN local em `auth.users`;
  conta apagada → `null`). `q` = ILIKE **escapado** em OR sobre nome do PERFIL + e-mail/nome do
  RESPONSÁVEL; ordenação estável `name asc, id asc`; `total` com o MESMO where.
  (`SearchProfilesService` + `ProfileRepository.searchWithAccount`, read-model plano — não agregado.
  ⚠️ Pende a entrada da rota no GATEWAY, fora deste pacote.) O serviço lê o ator desses
  headers (`resolveGatewayActor`),
  re-checa papel/status (defesa em profundidade) e aplica os GUARDS hierárquicos:
  ninguém altera o próprio papel/status; `admin` não toca/promove a admin/superadmin;
  suspender/bloquear revoga as sessões do alvo. Concorrência otimista por `version`.
- **Exclusão pelo painel (`POST …/:id/deletion/prepare` + `DELETE /auth/admin/users/:id`,
  endurecida em 19/08/2026):** o prepare usa o mesmo advisory lock da criação de perfil,
  bloqueia a conta e captura **todos** os perfis (inclusive arquivados) antes da purga externa;
  uma conta não ativa não cria perfil novo. A chamada final faz a limpeza de contas de
  teste/lixo. `DeleteUserService` apaga FÍSICA e definitivamente o usuário + os dados auth-owned
  (refresh/reset/otp/impersonation tokens + `profiles`, e com eles, pela FK em cascata, a trilha
  `profile_voice_input_events`) numa transação (`UserRepository.deleteById`);
  **`audit_logs` é PRESERVADA** (compliance, `actor_id` snapshot). Guards (defesa em profundidade,
  o gateway já restringe a `superadmin`): SÓ superadmin, **nunca a si mesmo** nem alvo
  `admin`/`superadmin` (403 `FORBIDDEN`); alvo inexistente → 404; sucesso → **204**. A cascata em
  members/hub (progresso/gamificação/comunidade) é orquestrada pelo **painel** (BFF) ANTES desta
  chamada via gateway — financeiro/fiscal são RETIDOS. Rotas no gateway:
  `auth-admin-user-deletion-prepare` e `auth-admin-user-delete` (superadmin +
  `authInternalTransforms` + `audit`).
  **Conferência só de leitura (virada, lote V3b):** `GET …/:id/deletion/eligibility`
  (`DeleteUserService.eligibility`, `DrizzleUserRepository.readDeletionEligibility`, gateway
  `auth-admin-user-deletion-eligibility`, superadmin) responde o que o prepare responderia, sem
  trava, sem bloquear e sem gravar: os mesmos guards (`deletionTarget`), a mesma recusa
  (`assertLegacyAccountCascadeAllowed`), o `completed` do recibo e a mesma lista de perfis
  (`readDeletionProfileIds`, que o prepare também usa). O painel confere aqui antes do Members e
  do prepare. Teste: `tests/db/user-deletion-eligibility.test.ts` e `tests/unit/delete-user.test.ts`.
- **Criação pelo painel (`POST /auth/admin/users`, fluxo CONVITE):**
  `CreateUserService` cria a conta **`active`** com **senha aleatória** de 32 bytes
  hasheada (impossível de usar; `active` é obrigatório — o token de senha exige
  `isActive()`; `password_set_at` NULL — Decisão 13), `signupSource: 'admin'`, e envia o
  e-mail **`welcome`** (mesmo template do 1º acesso pós-compra) com link
  `${COMMUNITY_URL}/redefinir-senha?token=...` e **TTL de 14 dias** (`INVITE_TOKEN_TTL_MINUTES`)
  — envio **best-effort** (falha NÃO desfaz a criação; resposta `{ user, inviteSent }`
  sinaliza; o e-mail é montado por `sendInviteEmail`, helper compartilhado com o reenvio).
  Guards: `admin` só cria staff/customer; `superadmin` qualquer papel. E-mail duplicado → 409.
- **Reenviar convite (`POST /auth/admin/users/:id/resend-invite`, 07/2026):**
  `ResendInviteService` regenera o token de 1º acesso (TTL 14 dias) e reenvia o `welcome`
  — para cliente cujo link expirou / nunca definiu a senha. `?platform=kids` aponta o link
  p/ o app kids (env ausente → 400). Sem cooldown (ação do operador, não o forgot público).
  Resposta `{ sent }` (`false` = conta inativa ou messaging indisponível). Gateway:
  `auth-admin-user-resend-invite` (POST, superadmin/admin + `authInternalTransforms` + `audit`).
- **Definir senha manual (`POST /auth/admin/users/:id/set-password`, 07/2026):**
  `SetUserPasswordService` — suporte define a senha de um cliente que a pediu: troca o hash
  (`changePassword` carimba `password_set_at`; desde 15/11/2026 o cliente já entra por
  código sem senha, então isto não "destrava" mais nada) e **revoga as sessões** do alvo; o operador informa a senha por fora. Guards: **nunca a si
  mesmo** (400 — use `/auth/me/password`), `admin` não redefine senha de admin/superadmin.
  Corpo `{ password }` (política validada no serviço). Gateway: `auth-admin-user-set-password`
  (POST, superadmin/admin + `authInternalTransforms` + `audit`). `AdminUserView` ganhou
  **`passwordSet`** (bool) p/ o painel mostrar o chip neutro "Entra só por código".

## Dev local

- **Schema `auth` no Postgres compartilhado** (igual ao funnel com `funil`): banco
  COMPARTILHADO do monorepo (`sistemazero`, Docker porta **5433**), isolado por
  `pgSchema('auth')` + `schemaFilter:['auth']`. `.env`:
  `DATABASE_URL=postgres://postgres:postgres@localhost:5433/sistemazero`.
  **Não** precisa criar banco — a migration faz `CREATE SCHEMA "auth"`.
- `bun run db:migrate` aplica a migration; `bun run db:seed ...` cria o 1º admin.
- **Índices em tabelas ativas:** `0017_profile_search_indexes` já foi aplicada em staging e
  produção e é histórico imutável. Novos ambientes devem aplicar todas as migrations antes de
  receber tráfego. A partir de `0018`, não coloque `CREATE INDEX` sobre tabela existente nas
  migrations normais: o migrator do Drizzle as executa em transação e o PostgreSQL pode bloquear
  escritas; `CREATE INDEX CONCURRENTLY` também não pode rodar dentro dessa transação. O teste
  `migration-safety.test.ts` impede ambos os casos e permite apenas índices de tabelas criadas no
  mesmo arquivo. Para tabela ativa, use uma mudança operacional idempotente e fora de transação:
  `CREATE INDEX CONCURRENTLY IF NOT EXISTS ...`; valide em `pg_index` que `indisvalid=true` e só
  então faça o rollout do código que depende do índice. Em falha, remova o índice inválido com
  `DROP INDEX CONCURRENTLY IF EXISTS ...` antes de tentar novamente. Rollback do código não exige
  remover o índice; se a remoção for necessária, também deve ser concorrente e fora de transação.
- **Migração operacional Auth (02/12/2026):** `db:migrate` chama `scripts/migrate.ts`:
  migrador oficial do Drizzle, journal `drizzle.auth_migrations`, uma conexão e lock de
  implantação; depois verifica/cria índices parciais de pedidos com CONCURRENTLY fora da TX.
  A espera usa `pg_try_advisory_lock` entre statements encerradas, pois espera bloqueante
  mantém snapshot e pode produzir deadlock com índice concorrente. A0049/0050 anterior
  foi regenerada oficialmente somente após prova READ ONLY de nunca aplicada nos dois
  ambientes; originais arquivados e hashes recusados pelo runner. Histórico aplicado
  permanece imutável. Guia completo: `docs/implantacao/fase-1/migracao-auth-indices-operacionais.md`.
- E2E manual: suba `auth` (3002) + `gateway` (3000) e:
  `POST /auth/register` → recebe tokens; rota protegida com `Authorization: Bearer
  <access>` → 200; token inválido → 401; role/status insuficientes → 403.

## Pontos em aberto (futuro)

Verificação de e-mail (status `pending`) · troca de e-mail com verificação (hoje o
e-mail é IMUTÁVEL no self-service — vínculo com as compras) · 2FA · lockout por conta.

## Checklist antes de finalizar

- [ ] `bun run typecheck` limpo · `bun test` verde (sandbox off) · `bun run check` limpo.
- [ ] Sem `any` novo; entradas validadas (Zod/TypeBox). `passwordHash` nunca exposto.
- [ ] Mudou schema? Gerou a migration (`db:generate`) e commitou.
- [ ] Mudou contrato de porta/claims/config? Atualizou este `CLAUDE.md`.

### Revisão 001 — autoridade institucional por fonte (29/11/2026)

A única mutação institucional S2S é `POST /auth/internal/institution-link-sources/apply`, com `InstitutionIdentityCommand` do Core. As mutações antigas por vínculo agregado foram removidas; não reintroduzir endpoint sem versão. Cada fonte tem referência estável (`invitation:<id>:<accountId>` ou `enrollment:<id>:<profileId>`), versão e estado `prepared|active|ended`. Preparar não emite claim. Tombstones persistem e rejeitam ativação atrasada; fontes válidas do mesmo sujeito/instituição/papel agregam um vínculo. A projeção não é a fonte de verdade da autorização.

`applySource` trava conta→perfil antes de gravar a projeção para serializar com exclusão/arquivamento. `check` e emissão de JWT continuam relendo o vínculo ativo; o contrato existente de renovação do JWT (até 15 minutos) permanece. Migrações 0029/0030 fazem a troca coordenada: links legados ativos viram pendentes, e o reconciliador Institutions entrega as fontes comprovadas. Executar junto das migrações 0012/0013 de Institutions e do Gateway novo; não usar binário antigo após a troca. IDs de perfil e produtos familiares são preservados.

Prova SQL do protocolo: `TEST_DATABASE_URL=<banco isolado> bun test tests/db/institution-links.test.ts`. Métodos de semente de projeção existem somente em `tests/fakes/institution-link-projection.ts`, não no serviço/porta/repositório produtivo.

## Autoridade parental atual (fase1, 30/11/2026)

Leitores: me/select/refresh SEMKids só usam a ponte canUseLegacySession (conta atual utilizável, perfilactive/ready, custodyNULL e zeroqualquerhistóricodeguarda). Kids continua por Study, inclusive acompanhante; não mudar o proprietário para satisfazer a seleção. FamilyRepository.listGuardedProfiles recebeVerifiedActor, revalidaSID/user em TXreadonly e não entrega nomes/cursor após min2s/SID/guarda/prova, incluindo lookahead. FAMILY_AUTHORITY_UNAVAILABLE é503. Não muda GETprofiles/listReadonly nem a UIatual. Comandos de guardiões/convites e integração pública continuam abertos; docs/implantacao/fase-1/leitores-parentais.md registra escopo e provas.

P1-02, aparelhos: a0038 adiciona family_id durável e study_grant_history, mantendo UNIQUE(device_id,profile_id) na tabela atual. Criador do aparelho é snapshot nullable sem FK, não autorização. Guardiões atuais gerenciam por perfil sem trocar pagador/autoria; gravações revalidam SID, recência, guarda e versão sob transação. Arquivar→encerrar sessão→substituir slot é atômico; arquivo nunca autoriza token/código. Retenção conta término original. VerifiedParentSession inclui expiresAt para aplicar também o prazo do SID em operações sem perfil. Recuperação é recusada para estudo e permanece disponível para regularização parental.

Não criar índice em tabela ativa para esse protocolo. O runbook docs/implantacao/fase-1/dispositivos-estudo.md separa publicação aditiva de ativação: novas rotas familiares continuam ausentes até o produtor preparado estar implantado e os writers anteriores deixarem de atender. Sem backfill/ensaio remoto antes dessa prova; rollback após ativação somente para versão que compreenda o arquivo. A oferta não é liberada por esse bloco.

`POST /auth/internal/guardian-authorization` é S2S com token obrigatório, sem headers X-Auth-* públicos. Uma consulta valida SID parental atual, conta ativa sem intenção de exclusão, perfil ativo, permissão específica, guarda e prova vigente. Retorno mínimo ligado ao usuário/SID/perfil/permissão; validade máxima2s, limitada pela sessão, guarda e prova. `manage_consents` não decorre de `read_progress` nem de associação financeira. Recuperação mantém ações de responsáveis já autorizados; não libera sessão de estudo.

A prova legada preserva método/finalidade/activationBasis originais: não equivale a novo aceite. A ponte pelo proprietário antigo exige custódia NULL **e ausência de qualquer histórico de guardião no perfil**. Revogação, permissão restrita, prova vencida ou outro principal não podem voltar ao antigo account_user_id. Essa cerca também vale em `/auth/internal/access-identity`. SQL67/301, incluindo RED/GREEN dos quatro conflitos.

A mesma cerca de histórico é obrigatória em `profileDelegationValid`: `createGrant`, `activate`, validação de sessão e reconhecimento do navegador não podem ressuscitar autoridade negada pelo antigo proprietário. SQL67/309 e regressão de estudo28/150. A aplicação pública de acompanhantes e a integração dos leitores de conteúdo continuam na fase1; a prova do repositório não conclui esses fluxos.

## Consentimentos familiares (fase1, em integração)

`@sistemazero/core/consents` resolve finalidade/contexto e precedência de negativas. `DrizzleConsentRepository` só insere decisões com autor/SID parental atuais e autenticação recente, CAS por autor e idempotência; revalida a prova antes de gravar. Auditoria e decisão são atômicas. Retirada própria exige referência atual e continua possível com o texto histórico retirado. Negativa não expira ou desaparece por revogação do guardião. A migration0035 adiciona políticas e FK do snapshot; preflight READ ONLY confirmou tabela de decisões vazia na staging. Nenhum texto real publicado.

Somente a consulta interna consent-state está registrada. Escrita pública/UX, publicação qualificada, aferição, RLS e gates de execução ainda precisam integração. A fonte canônica é o Auth; parent_controls do Members é preferência, sem produzir consentimento. Guia e limites: docs/implantacao/fase-1/consentimentos.md. SQL83/367 e Core13/35; qualificação completa permanece aberta.

`DrizzleConsentPolicyRepository` cria rascunhos imutáveis e publica com revisão explícita do hash pelo admin atual, CAS da versão publicada e recibo real (0036). Retirada terminal por versão com motivo/auditoria (0037) não apaga negativas familiares. Nenhum texto real publicado automaticamente. Cinco rotas administrativas específicas; consulta interna segue sem rota pública. Atenção: `t.UnionEnum` do Elysia instalado injeta default do primeiro valor, inclusive em filtros opcionais. Nos seletores de autorização/consentimento, usar união de literais sem default; omissão obrigatória é400. RED/GREEN do filtro e dos campos omitidos; SQL99/454, Core13/35, Gateway2/29. UI/RLS/aferição/consumidores ainda abertos.


## Demos privadas: destinatário e finalização V5 (05/12/2026)

POST interno activity-demo-retention-recipient usa owner da requisição estrita,
conta ativa, ausência de exclusão em curso/recibo terminal e orçamento original
de dois segundos, incluindo espera do pool. Não redirecionar ao principal da
família. Gateway permite apenas Members, nunca JWT ou identidade do navegador.
A finalização de remoção valida cleanup V5 de Members por owner/operação/hash,
e conserva os dois pares originais; recibos históricos continuam válidos.

## Irmãos na sessão de estudo (07/12/2026)

`GET /auth/profile-session/siblings` também atende a sessão de estudo (`x-auth-kids-context:
student`, sem conta): `ListSiblingsService.executeForStudent` lê `listFamilySiblings`, os outros
perfis ativos e prontos da mesma família ativa, com o apelido público (o mesmo `displayName` da
sessão de perfil antiga). A criança fora da guarda nova recebe a lista vazia. Motivo: depois da
passagem das famílias legadas para o modelo novo, a criança entra pelo código do Família, e os
nomes dos irmãos no Arquipélago (recordes, visitas) vinham vazios. Prova SQL em
`tests/db/family-identity.test.ts`.


## Suporte na área da criança (08/12/2026)

Decisão e texto aprovado: `docs/propostas/sistema-zero-familia-2026-12-03/suporte-na-crianca-2026-12-08.md`.

- A sessão de suporte da conta de um responsável (impersonação, sem contexto Kids nem perfil) usa
  `GET /auth/support/children` e `POST /auth/support/children/:id/view` (`SupportChildViewService`).
  A entrada exige guarda atual `read_progress` e a autorização `support_access` vigente
  (`DrizzleSupportChildViewRepository.allowed`) e emite uma família comum com
  `kids_context = { kind: 'support', sessionId }`, o operador em `impersonator_user_id`,
  `impersonation_writable = false`, a criança como perfil ativo e prazo de no máximo 30 minutos
  (nunca além da família de suporte de origem). Cada entrada fica em `support_child_views` (lote 6,
  ver o topo).
- `validateSession` roda a cada verificação de JWT (`validateKidsSession`), na renovação
  (`RefreshService.kidsSessionValid`), no escopo de aprendizagem (`learner-storage.repository`,
  `supportCaseId` = a própria sessão) e no controle de acesso (`access-identity`, só `read`).
- ⚠️ A conferência do escopo é UMA só: `readSupportStudyScope` (`support-study-scope.ts`), no
  formato de `readCurrentStudyAuthorization`. Leitor que só conhece a sessão de estudo
  (`readCurrentStudentSession`) recusa o suporte: foi o que deixou a lista de cursos da criança em
  403 na staging (a origem das aulas V1/V2, `readLearnerLegacyOriginContext`, agora a usa). Leitor
  novo que o suporte precise atravessar recebe o validador e chama essa função.
  A transação de leitura segue por `validateSession`, `allowed` e `current` até a decisão de
  consentimento. Pedir uma segunda conexão enquanto a primeira está ocupada pode esgotar o pool
  quando as telas abrem em paralelo. Cada nova consulta confere novamente as permissões.
  Regressão com uma conexão em `tests/db/support-child-view.test.ts`.
- ⚠️ Nenhuma sessão Kids troca de modo (`ChangeImpersonationModeService` recusa `kidsContext`):
  trocar emitiria uma sessão de perfil sem o contexto, fora do teto e da autorização (achado da
  revisão). O logout de "todas as sessões" pela sessão de suporte só encerra a si mesma.
- O emissor (`jose-token-issuer.ts`) só aceita `kids.support` com `pfl` e `act` em leitura.
