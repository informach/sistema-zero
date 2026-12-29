# CLAUDE.md — @sistemazero/institutions

## As salas de jogo da turma (Multiplayer na escola, 23/12/2026, migration 0044)

Contrato aprovado `@sistemazero/core/multiplayer/school-rooms`; recibo em
`docs/qa/multiplayer/ESCOLA-MULTIPLAYER-20261223.md`. `InstitutionSchoolGameRoomsService` é a autoridade
da escola (a turma, o combinado e o papel); as salas e o registro moram no serviço de salas.
- **Coluna:** `classes.multiplayer_enabled` (padrão falso, o combinado "Os alunos jogam juntos
  online"). Fica no `SchoolClassRecord`, NÃO na vista da turma do core: as telas leem pela aba.
- **Quem age:** o professor só nas turmas em que dá aula (a de outra é 404) e a coordenação em todas
  (`SchoolAccess.readAs`/`actAs`, que filtram os papéis do cabeçalho pelos de `STAFF`: a gestão que
  também dá aula entra como professora); a gestão sozinha é 403 e só lê a Visão da unidade e o
  registro em Relatórios. Encerrar, tirar e desligar conferem o vínculo no Auth na hora e valem com
  a escola pausada (só tiram). O registro leva o papel conferido e o primeiro nome (`x-auth-user-name`).
- **Rotas do espaço** (`school-game-rooms.routes.ts`): `GET …/classes/:classId/game-rooms`, `POST
  …/game-rooms/:roomId/close` e `…/players/:profileId/remove` (`{reason, text?}`, a régua do core;
  sem motivo, 400), `PUT …/game-rooms/switch` (`{enabled}`; desligar encerra as salas abertas da
  turma; com o serviço de salas fora, grava e devolve `closedRooms: null`: a reconferência fecha em
  até 5 min), `GET …/game-rooms/log?de=&ate=` (Relatórios) e `GET …/school/game-rooms` (o cartão).
- **A pergunta do serviço de salas** (`POST /institutions/internal/multiplayer/school-standing`, sem
  a borda, só com o token do par `MULTIPLAYER_SCHOOL_TOKEN` em `x-multiplayer-school-token`, sem
  `Authorization` nem `x-auth-*`): a matrícula ATIVA numa turma vigente desta escola (a régua do
  ranking), o combinado e a sessão do crachá no Auth (`schoolPlaySession`, rota
  `/auth/internal/school/sessions/standing` pela borda). Devolve a turma, o apelido do crachá e o fim
  do tempo do tablet, ou `not_enrolled`/`switched_off`/`session_ended`. Auth fora: 502 (nunca liberado).
- **Cliente do serviço de salas:** `MultiplayerSchoolClient` (`MULTIPLAYER_SCHOOL_URL`); 404 vira
  `SCHOOL_GAME_ROOM_GONE`, o resto `SCHOOL_GAME_ROOMS_UNAVAILABLE` (503).
- Provas: `tests/application/institution-school-game-rooms.service.test.ts` e
  `tests/integration/school-game-rooms-routes.test.ts` (o fake `gameRoomsTenant` do mundo das atividades).

## O "Para fazer" de casa lê a escola (12/12/2026, Marco B, B3, sem migration)

- `GET /institutions/learner/school-activities` (`activities.routes.ts`, `homeLearner` em `auth.ts`):
  só a sessão do perfil no Kids (`x-auth-kids-context: student`) ou o suporte (`support`, leitura);
  recusa o crachá (`x-auth-kids-institution-id`), a conta adulta e o computador do Marketing. O
  serviço (`learnerHomeActivities`) confere no Auth que o perfil é da conta (só a dona) e lê pela
  porta do sistema (`learnerHomeActivities` do repositório: matrículas ATIVAS do perfil, atividades
  `ativa` que ele recebeu, também as só de sala, prazo mais perto primeiro, até 30, recados da
  professora não lidos por ele). Ler não marca nada como lido. Testes: o caso "Marco B" de
  `tests/application/institution-school-activities.service.test.ts` e de
  `tests/integration/activities-routes.test.ts`, e o trecho no `tests/db/isolation.test.ts`.

## A junção do perfil da escola no da família (lote M do Sistema Zero Escola, 08/12/2026, migrations 0038 e 0039)

`POST /institutions/internal/profile-merge/{preview,apply,revert}` (`profile-merge.routes.ts`):
o Auth chama direto, com o token interno e `x-consumer-id: auth` (`requireInternalConsumer`).
`ProfileMergeInstitutionsPeerService` relê o propósito no Auth pela borda (`profileMergePurpose` no
cliente do gateway, rota `auth-internal-profile-merge-purpose`). O repositório
(`DrizzleProfileMergeInstitutionsRepository`) é sempre `withStaff`. As matrículas da turma de S vão
para F (as abertas por `registrationsChanging`, a régua das vagas do E6); as mensagens do aluno, a
inscrição antiga das famílias, os rascunhos e o plano das atividades e a agenda das oficinas também.
A atividade recebida pelos dois é item (`institutions:activity:<atividade>`; "Escola" troca os
resultados por um destinatário de passagem).
⚠️ `profile_merge_receipts` é só da equipe: está em `TABLES` e em `STAFF_ONLY_TABLES` da bateria de
isolamento, com as duas políticas (0039, custom) e o bloco no teste do journal.
- **As decisões de autorização ficam em S** (`KEPT` do repositório, contadas em `kept` e no hash do
  inventário): `enrollment_authorization_decisions` é append-only e nominal, e a 0013 tira UPDATE e
  DELETE da equipe. O primeiro desenho as movia, e qualquer aplicação caía com 42501 (`permission
  denied`) já no plano, com ou sem linha de S. Nunca dê UPDATE nessa tabela a ninguém para a junção.
- **Repetição:** a aplicação e a volta pegam a trava da junção
  (`institutions-profile-merge-run:<runId>`) dentro da transação e releem o recibo com `for update`:
  o mesmo pedido (também em paralelo) devolve o recibo gravado; a volta da troca dos resultados
  (`undoSwap`) roda uma vez só (a linha travada em `applied`). Um inventário diferente fora da
  transação confere o recibo de novo antes de recusar com `PROFILE_MERGE_CHANGED`.
- **As vagas do E6 na repetição:** o recibo repetido acerta as vagas de novo pelo livro
  (`seatRegistrations` com as matrículas abertas do livro; S pode perder a vaga na aplicação, F na
  volta). Repetir não muda nada no Members; a aplicação que gravou e caiu antes do acerto se cura na
  repetição do Auth.
- **Itens demais:** acima de `PROFILE_MERGE_ITEM_MAX`, 409 `PROFILE_MERGE_TOO_MANY_ITEMS`.
- **Apagamento:** o serviço das escolas não tem par da exclusão da criança nem purga de conta (com
  histórico escolar, o Auth manda a exclusão à revisão da equipe). Por isso a volta deixa o livro
  enxuto (`profileMergeSlimLedger`: sai cada cópia de linha, fica só a escola, o cadastro e a
  situação das matrículas abertas, para a repetição acertar as vagas). A junção pronta guarda o livro
  inteiro (a volta da equipe precisa dele).
- Provas: `tests/application/profile-merge-peer.service.test.ts`,
  `tests/unit/profile-merge-ledger.test.ts`; Postgres real: os dois casos do lote M em
  `tests/db/isolation.test.ts`.

## O ranking da turma (07/12/2026, trilhas por faixa, lote G1b)

- **Rotas:** `GET /institutions/space/:id/school/classes/:classId/ranking` (app Escola, a régua das
  telas de turma da A3: a professora só nas turmas dela, outra turma é 404; gestão e coordenação em
  todas) e `GET /institutions/school-student/class-ranking` (tablet, a turma da matrícula ATIVA do
  perfil do crachá; o perfil fora da matrícula é corrigido pelo Auth uma vez).
  `class-ranking.routes.ts` e `InstitutionSchoolClassRankingService` (usa a transação da atividade;
  porta nova `findYear`). Na borda: `institutions-space-school-class-ranking` e
  `institutions-school-student-class-ranking` (15 s), e o `GET` exato na política do crachá
  (`kids-access-policy.ts`).
- **Resposta:** desligado (`classes.ranking_enabled` falso) = `{enabled: false}` e nada mais, sem ir
  ao Members. Ligado = `{enabled: true, className, monthKey, entries}`, na ordem e com as posições do
  Members (`POST /members/internal/class-ranking`, contrato no core; quem pode aparecer decide lá).
  Linha: `{position, xp, firstName}`, com `firstName` = apelido do crachá (`schoolBadgeNickname`,
  "Ana S.", o do mural); o tablet leva só `isMe` (nenhum id nem nome completo); a equipe leva
  `enrollmentId` e `name` (o cadastro, como na lista da turma).
- **Turma vigente** (a régua do T3): turma `ativa`, ano `ativo` com `ends_on >= hoje` (São Paulo),
  escola não encerrada. Fora disso a equipe recebe 409 `SCHOOL_CONFLICT`; o tablet, `{enabled: false}`.
- **Quem vai ao Members:** só as matrículas `ativa` com perfil. Turma sem nenhum: lista vazia do mês,
  sem chamada. Mais de 60 (o teto do contrato; a turma cabe 40, então é dado torto): 503 com log
  `institutions.class_ranking.too_many`, nunca um corte calado.
- **Members fora, recusando ou torto** (formato do core, perfil não pedido ou repetido): 503
  `CLASS_RANKING_UNAVAILABLE`, nunca a lista vazia.
- Provas: `tests/application/institution-school-class-ranking.service.test.ts`,
  `tests/integration/class-ranking-routes.test.ts` e o caso G1b do `gateway-client`.

## A faixa etária da turma (07/12/2026, trilhas por faixa, lote T3)

Frente em `docs/implantacao/trilhas-faixas/README.md`.
- **Colunas:** `classes.age_band` (obrigatória; CHECK `classes_age_band_check` com
  `SCHOOL_CLASS_AGE_BANDS`, sem `realizador`) e `classes.ranking_enabled` (padrão falso). Migration
  `0036`: coluna nula, preenchimento pelo ano escolar (a régua de `suggestedSchoolClassAgeBand`, que um
  teste confere lendo o SQL) e só então `NOT NULL`. ⚠️ Todo `insert` cru em `classes` (bateria SQL)
  precisa dizer `age_band`.
- **Serviço:** `createClass` usa a faixa sugerida quando não vem; `ageBand`/`rankingEnabled` errados
  dão 400 `SCHOOL_INVALID`. `updateClass` muda os dois. A faixa vale para o aluno enquanto a turma
  está vigente, em casa também (o members compõe com `effectiveAgeBand`).
- **Leitura do members:** `POST /institutions/internal/profile-class-bands`
  (`profile-class-bands.routes.ts`, `requireInternalConsumer('members')`, `private, no-store`; gateway
  `institutions-internal-profile-class-bands`, HMAC só do members). `ProfileClassBandsService` valida
  com o zod do core e responde na ordem pedida; `DrizzleProfileClassBandsRepository` (`withStaff`,
  índice parcial `class_enrollments_profile_idx`):
  - vigente = matrícula `ativa`, turma `ativa`, ano `ativo` com `ends_on >= hoje` (São Paulo) e escola
    não `encerrada`; em duas escolas, a ativada por último;
  - piso = a matrícula que chegou a ser ativada, num ano que COMEÇOU (`ativo`/`encerrado` com o
    primeiro dia passado), terminada depois do primeiro dia e em que algo terminou de verdade (a
    matrícula, a turma, o ano ou a escola). ⚠️ Nunca "não vigente": a turma do ano seguinte, ainda
    `planejado` (o `move` da virada), não é piso. Vale a que terminou por último; o fim de cada uma é
    o primeiro que aconteceu, nunca depois de agora (`least` entre o fim da matrícula, o fim da
    turma, 0h do dia seguinte ao fim do ano em São Paulo e, na escola encerrada, o `updated_at` dela,
    porque a escola não guarda a data do encerramento).
  - Só saem ids, a faixa e o último dia do ano letivo (`endsOn`, para o members mostrar até quando a
    faixa da turma vale): nunca nome, turma por nome ou escola por nome.
  - ⚠️ A matrícula encerrada some com a retenção de 90 dias (`delete_after`), e o `profile_id` só é
    gravado nas matrículas abertas (E5): o piso que vale para sempre é o que o members guarda no
    retrato da faixa (que nunca desce), não esta leitura.
- **Editar a faixa:** depois do último dia do ano letivo (ou com o ano encerrado), `updateClass`
  recusa trocar a faixa (409 `SCHOOL_CONFLICT`): ela é o piso de quem passou pela turma.
- **Até uma faixa acima da sugerida (proteção do menor, decisão de 07/12/2026):** `createClass` e
  `updateClass` só aceitam `allowedSchoolClassAgeBands(grade)` do core (a sugerida pelo ano escolar,
  qualquer uma abaixo ou a logo acima). Fora disso, 400 `SCHOOL_CLASS_AGE_BAND_TOO_HIGH`
  (`SchoolClassAgeBandTooHighError`, código no core) com a frase "Neste ano escolar (1º ano), a faixa
  da turma vai até Explorador: …". O ano escolar não muda depois de criada a turma, então a mudança
  confere pelo `grade` gravado. A régua vale na ESCRITA: a turma gravada antes fora do limite continua
  legível, e só a faixa nova é conferida (renomear ou repetir a própria faixa passa; descer para dentro
  do limite pode). O motivo: uma turma de 5 anos marcada Construtor dava à criança Zappy e Pensa em
  casa.
- Entre escolas não há trava de uma matrícula por aluno (a recusa revelaria a outra escola); dentro
  da escola, `class_enrollments_open_uq` já garante uma aberta por cadastro.

## Gravação das turmas online (06/12/2026, oficinas da escola E-8)

- **Coluna:** `workshop_schedules.recording_retention_days`, migration `0035`.
  - CHECK: nulo, ou de 1 a 90 com formato diferente de `onsite`.
  - O `INSERT` da tabela inteira já vale para o papel `institutions_tenant`.
- **Agendar e reagendar:** aceitam `recordingRetentionDays` (core `recordingIssue`).
  - No reagendamento, ausente mantém o valor anterior e `null` desliga.
- **Sincronização:** `syncSchedule` manda `recordingPolicy` ao Members. Cada família autoriza no
  Família.

## O módulo Oficinas no contrato da escola (06/12/2026, proposta Família, oficinas da escola E-1)

Decisão da direção: as oficinas da escola são um **módulo do contrato**, com o preço do contrato (sem
tabela à parte). O módulo não empresta licença: cada aluno precisa da própria vaga.
- **Core** (`institutions/school.ts`): `SCHOOL_MODULES` ganhou `'oficinas'`; `SchoolWorkshopLimits`
  (`educatorsPerUnit` 1 a 4, monitores incluídos; `simultaneousRooms` só 1 por enquanto; `formats`
  entre `onsite` até 40, `guided_group` até 8 e `classroom` até 40; `studentsPerEncounter` até o teto
  do maior formato escolhido; `endsOn` opcional, dentro do contrato). A régua é
  `schoolWorkshopLimitsIssue`; `schoolWorkshopLimitsOf` guarda na ordem da régua, com o fim ausente
  como `null`; `schoolWorkshopStudentsFor` dá o teto de um formato.
- **Banco:** `0025_school_workshop_limits` (gerada): `contract_modules.workshop_limits` jsonb e a
  CHECK `contract_modules_workshop_limits_check` (os limites existem só nas Oficinas, e elas sempre os
  têm, como objeto). A bateria `tests/db` prova as recusas.
- **Serviço e rota:** o `PUT …/contracts/:id/modules` aceita `workshopLimits` em cada item; o serviço
  recusa limites fora das Oficinas e confere a régua contra o contrato. A troca é da lista inteira.
  Por isso o Admin manda os outros módulos como estão (`otherModulesPayload`), tanto na aba Oficinas
  quanto na das Bibliotecas: antes, salvar a biblioteca apagaria as oficinas.
- **Admin:** aba "Oficinas" no bloco da escola (`school-workshops.tsx`).
- **E-2, a delegação de educador (06/12/2026):** régua no Core (`school-workshop-delegations.ts`:
  ações `select_content`/`schedule`/`conduct`/`assist`/`review_recording`, rótulo professor, tutor
  ou monitor, turmas, formatos dentro dos contratados, vigência dentro das Oficinas; sem fim vale até o
  fim delas). Banco: `0026_e2_educator_delegations` (gerada; CHECKs das listas e das datas, um único
  parcial de uma delegação em aberto por pessoa) e `0027_e2_educator_delegations_rls` (custom: o
  espaço lê, concede e muda SÓ `revoked_at`/`revoked_by`; nunca apaga). Serviço
  `InstitutionSchoolWorkshopsService` (gestão e coordenação, pela porta `SchoolAccess.write`): a
  pessoa precisa ter o convite aceito; o teto de educadores conta quem tem delegação ativa ou
  agendada, sob a trava `lockDelegations`. Rotas em `school-workshops.routes.ts`:
  `GET|POST …/school/educator-delegations` e `POST …/:delegationId/revoke`. A rota interna
  `POST /institutions/internal/school-workshops/authority` (só o HMAC `members`) responde sim ou não
  à autoridade de hoje (delegação ativa, ação, turma ativa, formato contratado, pessoa ainda na
  equipe, Oficinas em vigor). O Members passa a perguntar a cada operação no E-5. **Ainda não:** o
  aviso imediato ao Members na revogação (encerrar lease e mídia pelo `onPermissionsChanged`) entra
  com a turma da escola no E-5; até lá não há turma da escola para encerrar.
- **E-3, a escolha do conteúdo (06/12/2026):** régua no Core (`school-workshop-offerings.ts`). Os
  cursos aptos vêm do Members (`GET /members/internal/school-content/workshop-courses[/:courseId]`,
  só o HMAC `institutions`): cursos AO VIVO das crianças, publicados, com 1 a 24 aulas; o presencial
  só com a qualificação no tablet. O serviço corta os formatos que o contrato não tem. A oferta
  (`workshop_offerings`, migrations `0028_e3_workshop_offerings` gerada e `0029_…_rls` custom) guarda
  o curso, o formato, o título, as orientações e o recorte das aulas NA ORDEM do curso, com os
  títulos do momento. Campo a mais (blocos, partes, regras) é recusado com
  `SCHOOL_WORKSHOP_CONTENT_ONLY_PUBLISHED`. O curso não muda (o RLS nem deixa); cada mudança sobe a
  versão (`PATCH` na versão vista, 409 na velha); arquivar, nunca apagar. Quem escolhe: gestão,
  coordenação ou o professor com a delegação `select_content` ativa no formato. A leitura do Members
  roda SEMPRE fora da transação. Rotas: `GET …/school/workshop-courses`,
  `GET|POST …/school/workshop-offerings`, `PATCH …/:offeringId`, `POST …/:offeringId/archive`.
  **Ainda não:** atividade da biblioteca como conteúdo de oficina (a turma ao vivo é de curso).
- **E-4, a agenda e a reserva (06/12/2026):** régua no Core (`school-workshop-schedules.ts`): um
  encontro por aula do recorte, na ordem, de 1 min a 4 h, no futuro, dentro do contrato e do período
  das Oficinas (dia de São Paulo), 1 a 4 pessoas conduzindo. Banco: `0030` (índice único
  `workshop_offerings (id, institution_id)`, gerado À PARTE: no mesmo arquivo o drizzle-kit criava a
  FK antes do índice), `0031_e4_workshop_schedules` (gerada; FKs compostas da oferta e da turma da
  mesma escola) e `0032_…_rls` (custom: o espaço muda só a situação). O serviço confere quem agenda
  (gestão, coordenação ou a delegação `schedule` na turma), a turma ativa com a lotação dentro do
  teto do formato e a delegação `conduct` de cada pessoa até o dia do último encontro; sob a trava
  `lockSchedules`, o choque (`schoolWorkshopScheduleClash`: a mesma turma, a mesma pessoa, o teto de
  salas simultâneas) tem um vencedor. Reagendar cria uma linha nova (`previous_id`, versão + 1) e
  marca a anterior `reagendada`; cancelar marca `cancelada`; nunca apaga. Rotas:
  `GET|POST …/school/workshop-schedules`, `POST …/:scheduleId/reschedule` e `/cancel`.
  **Ainda não:** o choque com outra escola ou com as oficinas oficiais (a mesma pessoa em dois
  lugares) é do Members, no E-5; o aviso às famílias e o ICS também.
- **E-5, a turma do live (06/12/2026):** depois de gravar a agenda (criar, reagendar, cancelar), FORA
  da transação, o serviço monta o comando (`LiveSchoolWorkshopCommand` do Core `live`: a primeira
  agenda da cadeia como `rootScheduleId`, a versão, o curso da oferta, quem conduz com o rótulo e só as
  ações do live da delegação, os alunos ATIVOS da turma com perfil) e chama o Members
  (`POST /members/internal/school-workshops/materialize|cancel`, HMAC `institutions`). O resultado
  fica na agenda (`materialization`: `pending` com o Members fora, `done` com a turma e quem ficou sem
  vaga, `refused` com a frase), coluna da `0033` (gerada) com a permissão da `0034` (custom).
  `POST …/workshop-schedules/:scheduleId/sync` tenta de novo (quem agenda). **Ainda não:** um ciclo
  que retome as pendentes sozinho; o aviso às famílias e o ICS.
- **Ainda não feito (E-6 em diante):**
  a turma da escola no Members, condução por formato, projetos e ajuda pelo contexto, gravação, telas
  do app Escola e carga de 40 alunos.

## O mural da escola (06/12/2026, lote C4)

`InstitutionSchoolWallService` é a autoridade do mural e o único caminho até o hub e o Members
(`gateway.client.ts`, HMAC `institutions`). O aluno do crachá
(`/institutions/school-student/wall*`, `schoolWallStudentRoutes`) pela matrícula ativa de agora: o
segmento (`schoolWallSegmentGrades`), a turma e os próprios envios, só com o apelido do crachá. A
equipe (`/institutions/space/:id/school/wall*`, `schoolWallSpaceRoutes`): o professor só nas turmas
dele, ler pelo convite aceito, decidir pelo vínculo no Auth e com a escola em uso. A atenção conta
por turma (`classes`, a turma de agora do autor). Revisão do C4: a atenção e o `pendingCount` vêm da
conta exata do hub (`countSchoolWall`), com o jogo que mudou; o tablet segue lendo até
`SCHOOL_WALL_PAGE_SCAN_MAX` páginas quando a conferência esvazia uma página e devolve o cursor; o
cursor torto é 400; "Meus" pede `latestPerGame`; só aprovar lê a fonte no Members, e a resposta da
decisão sai do envio gravado (sem ler o Members de novo). Toda leitura confere as fontes no Members e
valida as respostas do hub contra a autoridade mandada. Erros em `domain/school-wall.ts`
(`SchoolWallError`). Sem tabela nova aqui. Detalhes: `docs/implantacao/escola/README.md`, seção C4.
**Revisão final.** Escola pausada: a equipe tira do mural e recusa ("não aprovar"), mas não aprova
(`staffScope(..., 'remove')` e `SchoolAccess.teach(..., { whilePaused: true })`, com o vínculo no Auth,
o convite e as turmas do professor). ⚠️ `wallStudents` não tem teto: a autoridade inteira; o serviço
divide os autores em lotes de `SCHOOL_WALL_AUTHORS_MAX` (`authorBatches`), junta as páginas na ordem
do hub (o cursor seguinte é `schoolWallCursorAfter` do último entregue) e soma as contas; decidir manda
só o autor do envio. Provas: os casos "revisão final" do serviço e de `tests/db/isolation.test.ts`.

## A aula mandada abre fora da sequência no tablet (05/12/2026, revisão do C2)

- Rota interna nova `POST /institutions/internal/school-student/lesson-assignment` (só o consumidor
  `members`, em `school-access.routes.ts`): `studentLessonAssignment` responde só
  `{assigned, assignmentId}`, sempre 200. Sim só com a atividade ABERTA da Jornada
  (`jornada_aula`) para a aula, recebida numa matrícula ATIVA do perfil na escola da sessão. O
  rascunho, a encerrada, o colega e a outra escola dão não. O perfil fora da matrícula é corrigido
  pelo Auth uma vez. Porta nova do espaço: `receivedLessonActivity` (a política de linha filtra a
  escola). Provas: `school-student-routes` e o caso C2 de `tests/db/isolation.test.ts`.

## A escola do filho para a família (05/12/2026, lote F)

- `GET /institutions/family/children/:profileId/school` (`familySchool`): as matrículas ATIVAS do
  perfil, com a escola, a turma, quem dá aula e as atividades que ele recebeu (sem o rascunho, sem
  os colegas, sem o resultado). O Auth decide antes (`assertFamilyChild`, também nos recados do E4):
  a dona do perfil (`profileOwnership`) ou, revisão do lote F, quem acompanha com a sessão de
  responsável de agora (`familyGuardianSession`, o `guardianSessionFromGatewayHeaders` do core) e
  `read_progress` na guarda de agora (`guardianAuthorization` →
  `/auth/internal/guardian-authorization`, rota da borda `auth-internal-guardian-authorization`, só
  do consumidor `institutions`). A decisão é conferida contra o pedido (usuário, sessão, perfil,
  permissão, validade de até 2 s); fora disso, 502. Sem a sessão de responsável (suporte), só a dona.
- `POST /institutions/family/children/:profileId/school-sync`: depois do resgate do bilhete, as
  matrículas passam a apontar o perfil que o Auth diz ser o de agora (`syncProfileLinks`, todas as
  escolas, com as vagas do E6; repetir não muda nada). A dona ou quem acompanha com
  `organize_activities` (a mesma permissão que o Auth confere no resgate); a sessão de suporte é
  recusada.
- Provas: `institution-school-activities.service`, `activities-routes`,
  `institution-school-access.service` e o caso F de `tests/db/isolation.test.ts`.

## O tablet da escola (05/12/2026, lote K)

- `assignment_messages.kind` (`recado` | `ajuda`, migration gerada `0024_k_recado_ajuda`): o
  "Chamar a professora" do tablet é um recado do aluno marcado. CHECK: só o aluno chama. A `0023`
  não deixa o espaço mudar a coluna. `studentHelp` (pela rota de recados do aluno com
  `kind: 'ajuda'`) devolve o chamado aberto quando a professora ainda não leu (200).
  `unreadActivities` conta os chamados (`helpCalls` na atenção do P1).
- Rota interna nova `POST /institutions/internal/school-student/recipient` (só o consumidor
  `members`, em `school-access.routes.ts`): `studentRecipient` confirma quem recebeu a atividade da
  biblioteca (matrícula ativa, `recipientId`, revisão presa) antes de o Members gravar a tentativa
  da escola. O perfil fora da matrícula é corrigido pelo Auth uma vez.

## As telas do professor no app Escola (05/12/2026, lote A3)

- `GET …/school/my-classes` devolve a vista inteira de cada turma (`SchoolTeacherClassView` estende
  `SchoolClassView`: a regra do Zappy, a Biblioteca Escolar do contrato em vigor e quem dá aula junto),
  mais `schoolYearLabel`.
- `GET …/school/implantation` abre ao professor só com os encontros (as contas feitas sobre eles); a
  gestão e a coordenação seguem lendo tudo.
- Rota nova `GET …/school/classes/:classId/students` (`activities.classStudents`): as matrículas
  abertas da turma (nome, situação, se o perfil existe). A professora só nas turmas dela (outra turma é
  404); a gestão e a coordenação, todas.
- Revisão da A3: rota nova `GET …/school/attention` (`activities.attention`, o "Pede sua atenção" do
  P1). Só nas turmas da própria pessoa (`teacherClassIds`, também para quem é gestão ou coordenação):
  as abertas (`listActivities`) e as encerradas com recado de aluno sem ler (porta nova
  `unreadActivities`, as contas antes do teto e depois a vista), até
  `SCHOOL_ATTENTION_MAX_ACTIVITIES` (20) de cada. Na biblioteca, os trabalhos para olhar saem das
  tentativas `ready_for_review` no Members (uma leitura por atividade, juntas, depois da transação;
  sem leitura, `toLook: null` e `progressUnavailable`). Só volta a atividade que pede alguma coisa.
  O fake `schoolAttempts` filtra pelo `assignmentId` quando a tentativa tem um.
- Testes: `institution-school.service`, `institution-school-activities.service`, `activities-routes`,
  `school-routes` e os casos do `myClasses` e da atenção (revisão) em `tests/db/isolation.test.ts`.
  Detalhes: `docs/implantacao/escola/README.md`, A3.

## O convite pelo app Escola e a equipe da escola (05/12/2026, lote A2)

- **Link do convite.** `ESCOLA_URL` (env opcional, sem loopback em produção; vazia ou só com espaços
  vale como ausente): o convite da equipe de uma escola leva a `<ESCOLA_URL>/convite/instituicao?token=`
  (G1 do app Escola). Sem ela, o link segue na `COMMUNITY_URL`, como antes
  (`InstitutionPeopleService.inviteBase`). A consulta pública devolve `expiresAt` (opcional no core).
  - No Railway, o nome NÃO está na lista do `institutions` em `.railway/variables.ts`: entra com o
    portão do serviço `escola` (`.railway/staging-gates.mjs`, `variables.institutions`), só com
    `ESCOLA_SERVICE_ID`. Criar no painel na ativação do `escola`, antes da variável de repositório
    (ordem em `docs/implantacao/escola/README.md`, A1).
- **A equipe pelo app (G6).** `InstitutionSchoolPeopleService` + `school-people.routes.ts`, no espaço
  da escola: `GET …/school/people` (gestão e coordenação) e `POST …/school/invitations`,
  `…/:invitationId/resend` e `/revoke` (só a gestão, `SchoolAccess.manage`: o papel conferido no Auth
  na hora). Depois da porta, o `InstitutionPeopleService` de sempre (limite de professores, 14 dias,
  e-mail). Ninguém tira a si mesmo (`SCHOOL_PEOPLE_SELF_REMOVAL`). Teste:
  `tests/integration/school-people-routes.test.ts`. Detalhes: `docs/implantacao/escola/README.md`, A2.
  - Revisão: as escritas vão com `actingAs` (`TenantActingMember`, a gestão de quem age). A fábrica do
    espaço (`tenantRepositoryFactory(db)(id, actingAs)`) confere em CADA transação, antes do trabalho,
    o convite aceito de gestão (`StaffActorLeftError`, 403). Quem é tirado da gestão entre a porta e a
    escrita não grava nada. O Admin (equipe do Sistema Zero) segue sem `actingAs`. Prova no Postgres:
    `tests/db/isolation.test.ts` ("agindo pela gestão").

## As turmas no bloco da escola do Admin (05/12/2026, lote G)

`GET /institutions/admin/institutions/:id/school` traz `classes` (`SchoolAdminClassView`: o ano
letivo, o nome, a série, a situação e os alunos com matrícula aberta), do ano mais novo para o mais
antigo e por nome. A leitura é `SchoolStaffRepository.classSummaries`, pela porta da equipe
(`withStaff`, filtro pela escola pedida). O Admin escolhe nelas as turmas da Biblioteca Escolar.
Sem rota nova e sem mudança na borda. Detalhes: `docs/implantacao/escola/README.md`, seção G.

Revisão do G: a lista da equipe (`GET /institutions/admin/institutions`) traz `school` em cada
escola (`SchoolAdminListItemView`; `null` na clínica e na parceira antigas): a situação do contrato
que a página mostra, as vagas do em vigor, as matrículas ativas e as cobranças em aberto e vencidas
(o dia de São Paulo). `InstitutionSchoolAdminService.summaries` chama
`SchoolStaffRepository.summaries`, três leituras de conjunto pela porta da equipe (nunca uma por
escola); a rota só monta quando o `schoolAdmin` está ligado no servidor. A chave da nota fiscal
precisa terminar em `.pdf` (`schoolInvoiceKeyRefusal` do core); a já gravada não é conferida.

## As vagas e as licenças no Members (05/12/2026, lote E6)

Detalhe e limites em `docs/implantacao/escola/README.md` (seção E6). `SchoolLicenseSyncService`
(`application/school-license-sync.service.ts`) espelha no Members o contrato, as vagas e a Jornada do
professor, SEMPRE depois de gravar e fora das transações, e nunca lança (log
`institutions.school_license.*_failed`). Leituras pela porta do espaço em
`school-licenses.repository.ts` (`withInstitution`). Ganchos: contrato (Admin: mudar, ativar, aviso,
encerrar, bibliotecas), matrícula (ativar, encerrar, mudar de turma), perfil ligado
(`applyLinks` no acesso: lê antes e depois e solta o provisório), fechar o ano (`yearClosing`) e
equipe (aceite e retirada nas escolas). O cliente da borda ganhou `putSchoolContract`,
`putSchoolSeats` e `putSchoolStaff` (PUT assinados). O resultado da aula da Jornada manda
`assignedSince` (quando cada aluno recebeu) e mostra "Feita antes" quando a família deixa.
Revisão da E6: a Jornada do professor só existe com um contrato ativo ou em aviso (`staffChanged` manda
fechar sem ele; `contractChanged` chama `resyncStaff`, que abre a equipe de agora com um contrato em
vigor e fecha sem nenhum; a equipe vem de `activeStaff`, os convites aceitos). A retirada fecha a
licença antes de sincronizar com o Auth e lendo os convites direto (`staffLeft`); a repetição de uma
retirada já gravada fecha de novo. O `assignedSince` fica no máximo no corte (`until`): o relógio do
banco à frente do processo fazia o Members recusar o pedido inteiro.

## O aluno da escola, o bilhete, o tablet e o crachá (04/12/2026, lote E5)

Detalhe e limites em `docs/implantacao/escola/README.md` (seção E5). O Auth guarda o perfil
provisório, o bilhete, o tablet, o crachá e a sessão; este serviço pede pela borda (`SchoolAccessGateway`
no `gateway.client.ts`, rotas `/auth/internal/school/*`) e guarda só o `profile_id` das matrículas.
Sem migration.
- **Ativar** (`InstitutionSchoolStudentsService.activate`, dep `profiles`): depois da transação, o
  perfil no Auth com o cadastro como chave e o `profile_id` nas matrículas abertas do cadastro
  (`DrizzleSchoolProfileLinksRepository`, cada escola na transação dela). Auth fora: a matrícula fica
  ativa sem perfil e ativar de novo (ou imprimir) tenta outra vez. **Encerrar** pede ao Auth o fim do
  bilhete, do crachá e da sessão (falha só no log).
- **Espaço** (`InstitutionSchoolAccessService`, `school-access.routes.ts`): `POST …/school/classes/
  :classId/tickets` e `/badges` `{enrollmentIds?}` (gestão e coordenação, até 40 alunos com matrícula
  ativa; os códigos só na resposta), `GET …/school/devices`, `POST …/school/devices/codes`
  `{label, location?}` (quem trabalha na escola) e `POST …/devices/:deviceId/revoke`.
- **Aluno no tablet** (`/institutions/school-student/activities[/:activityId/open|thread|messages]`):
  `schoolStudent(headers)` exige `x-auth-kids-context: school`, a sessão, o perfil e
  `x-auth-kids-institution-id` (a escola da claim, nunca da URL) e recusa perfil da família, suporte,
  computador e sessão regular. Na falta da matrícula do perfil (a família ligou o perfil que já
  tinha), `syncStudentProfile` pergunta ao Auth e corrige a matrícula, uma vez por pedido. Só no 404
  do serviço: `studentActivities` lança `SchoolNotFoundError` sem matrícula ativa do perfil, e a rota
  da lista devolve `[]` quando nem a correção acha (revisão do E5).
- **Imprimir (revisão do E5):** os escolhidos vêm pelo id (`SchoolStudentsFilter.enrollmentIds`, a
  turma e a situação ativa no banco), não recortados da lista por nome. Os perfis que faltavam vão ao
  Auth 5 de cada vez; um que não veio, ou mais de 15 segundos, param antes de emitir (502).
- Provas: `tests/application/institution-school-access.service.test.ts`,
  `tests/integration/school-student-routes.test.ts`, os casos E5 de `gateway-client` e de
  `tests/db/isolation.test.ts`.

## A atividade da escola, os recados e a aula em sala (04/12/2026, lote E4)

Detalhe e limites em `docs/implantacao/escola/README.md` (seção E4). Vocabulário, vistas, a régua do
texto, a janela do Zappy e o fio com o Members em `@sistemazero/core/institutions`
(`school-activities.ts`, puro, roda no navegador).
- **Banco:** `0021_e4_atividade_da_turma` (gerada: as colunas da atividade em `assignments`, as seis do
  retrato do conjunto aceitando nulo e o único `(id, institution_id)` de `class_enrollments`),
  `0022_e4_atividades_recados_aula` (gerada: `assignment_students`, `assignment_instructions`,
  `assignment_threads`, `assignment_messages`, `class_sessions`) e `0023_e4_atividades_rls` (custom). O
  espaço lê e grava as cinco e nunca apaga; em `assignment_messages` só muda as duas colunas de leitura
  (`GRANT UPDATE (read_by_student_at, read_by_teacher_at)`), em `assignment_students` só a versão vista
  (`GRANT UPDATE (seen_instruction_version, first_opened_at)`), e a instrução e a conversa só se
  acrescentam.
  Em duas gerações porque a FK composta de quem recebe precisa do único da matrícula antes.
- **⚠️ A atividade da turma é a linha de `assignments` com `class_id`.** `assignments_legacy_check` e
  `assignments_class_check` separam as duas: a tarefa antiga sempre com o retrato do conjunto; a
  atividade com o conteúdo (`content_*`), `audience` e nada do conjunto. O repositório antigo
  (`assignment.repository.ts`) filtra `class_id is null` em TODA leitura e escrita (`LEGACY`): a
  atividade nunca entra na lista, no detalhe, no ciclo do resultado nem no bloco do Admin. O plano
  combinado segue só como histórico (o CHECK não deixa virar atividade).
- **Versão por aluno:** `assignment_students` guarda, de cada matrícula que recebeu, a revisão do
  conteúdo e a versão da instrução de quando recebeu e a última versão que o aluno abriu. A revisão é
  lida de novo no Members ao atribuir e fica presa; quem entra depois recebe a presa e a versão de
  agora, só com a confirmação (`POST …/students`). `id` é o `recipientId` da origem
  `institution_assignment` no Members.
- **Portas** (`school-activities.repository.ts`): o espaço (`DrizzleSchoolActivitiesTenantRepository`,
  `withInstitution`, o convite aceito conferido antes, como no E2; o que já existia vem do
  `DrizzleSchoolTx`, agora exportado) e o sistema (`DrizzleSchoolActivitiesSystemRepository`,
  `withStaff`: a rota interna filtra pela escola e pela turma; a família, pelo perfil que o auth
  conferiu). Os cursores levam o `created_at` com os microssegundos (`to_char`), e encerrar a aula no
  fim marcado grava `closed_at = closes_at` no próprio banco (o `Date` perderia os microssegundos).
- **Quem age:** `SchoolAccess` ficou genérica na transação e ganhou `teach` (escrita de qualquer papel
  de escola, todos conferidos no auth). A professora só alcança as turmas em `class_teachers` (escrever
  numa turma que não é dela: 403; ler a atividade de outra turma: 404); gestão e coordenação, todas.
  Ordem das travas: turma (`share`) e depois atividade ou aula (`update`).
- **Serviço** `InstitutionSchoolActivitiesService`: atividade (criar, ler, listar, mudar, atribuir,
  encerrar, quem entrou depois), resultado (evidências da aula ou tentativas da biblioteca, uma leitura
  do Members por página, depois da transação), recados, aula em sala, a rota interna da regra do Zappy,
  as costuras do aluno (`student*`, sem rota até o E5) e a leitura da família.
- **Rotas** (`activities.routes.ts`): o espaço em `/institutions/space/:institutionId/school`
  (`activities*`, `classes/:classId/session`, `sessions/:sessionId*`), a interna
  `POST /institutions/internal/class-sessions/status` (`requireInternalConsumer(headers, 'members')`) e a
  família `GET /institutions/family/children/:profileId/school-messages`. Erro novo: 409
  `SCHOOL_CONTENT_UNAVAILABLE`. Revisão da E6: o perfil sem matrícula ativa na escola responde 404
  `SCHOOL_PROFILE_NOT_IN_CLASS` (código no Core; o Members só lê esse 404 como "sem regra"). A borda pelo serviço ganhou `resolveSchoolContent` e `schoolAttempts`
  (`InstitutionsGatewayClient`). Env nova: `CLASS_SESSION_MAX_MINUTES` (120, de 15 a 240; não vai ao
  painel).
- **Revisão do E4:** o mesmo `requestId` ao mesmo tempo relê numa transação nova a que venceu
  (`SchoolConflictError.constraint === 'assignments_request_uq'`, vindo do `withConflicts`); o pedido de
  uma tarefa antiga dá 409 com a frase. As leituras do Members (`lessonEvidence`,
  `resolveSchoolContent`, `schoolAttempts`) têm o prazo `MEMBERS_READ_TIMEOUT_MS` (8 s, abaixo dos 10 s
  da borda), não o `S2S_TIMEOUT_MS`. O "Da escola" do aluno filtra quem recebeu no banco antes do teto
  (`receivedActivities`). Sem a leitura do Members, a linha do resultado sai `sem_leitura` e fica fora
  das contagens.
- Testes: `institution-school-activities.service` (fakes em `tests/fakes/in-memory-activities.ts`),
  `activities-routes`, os blocos E4 de `gateway-client`, `env` e `migrations-journal`, e a bateria
  (as cinco tabelas na `TABLES` e na semente; em `assignments` moram duas linhas semeadas por escola).

## A matrícula na turma e a planilha da secretaria (04/12/2026, lote E3)

Detalhe e limites em `docs/implantacao/escola/README.md` (seção E3). Vocabulário, vistas, a leitura
do CSV e a chave estável em `@sistemazero/core/institutions` (`school-students.ts` e
`school-import.ts`, puros, rodam no navegador).
- **Banco:** `0019_e3_matricula_importacao` (gerada: `import_batches`, `learner_registrations`,
  `class_enrollments`) e `0020_e3_matricula_rls` (custom; o espaço tem `SELECT, INSERT, UPDATE` nas
  três, nunca apaga). ⚠️ A matrícula na turma é `class_enrollments`, NÃO a `enrollments` antiga (a
  inscrição da família pelo código, histórico; não conta mais nas vagas). Um cadastro por
  `stable_key` (`ra:<número>` ou `nome:<nome sem acento>|<nascimento>`) e uma matrícula aberta por
  aluno (únicos); FKs compostas para a turma, o cadastro, a planilha e o ano da MESMA escola.
- **Vagas:** `used` = matrículas ativas (a vaga do G5), `reserved` = solicitadas (guardam o lugar).
  Salvar a planilha cabe se ativas + solicitadas ficam dentro das vagas; ativar, se as ativas ficam.
  O contrato (mudar as vagas ou ativar) nunca fica abaixo de ativas + solicitadas (`SchoolCounts`
  traz `seatsReserved`).
  Encerrar libera na hora. Tudo que muda vagas ou lugares de turma pega `lockSeats()` (trava de
  transação por escola, `school-students.repository.ts`), também a mudança do contrato (depois da
  trava dos professores). `studentsByClass` conta as abertas (o limite da turma).
- **Serviço:** `InstitutionSchoolStudentsService` (prévia, salvar, descartar, alunos, ativar,
  encerrar, mudar de turma, exportar o ano em CSV). O acesso ao espaço (convite aceito no banco,
  vínculo no auth nas escritas) saiu do `InstitutionSchoolService` para `SchoolAccess`
  (`application/school-access.ts`), usado pelos dois. Encerrar o ano (`updateYear`) encerra também
  as matrículas abertas (`fim_do_ano`, `delete_after` = hoje + 90); a turma com matrícula aberta não
  se encerra.
- **Ordem das travas:** vagas → prévias vencidas (`skip locked`) → planilha (`update`) → ano
  (`share`) → turmas do ano (`share`) no salvar; vagas → turma nova (`share`) → matrícula (`update`)
  → cadastro no mudar de turma (turmas, matrículas, cadastros, como encerrar o ano: a ordem
  contrária dá deadlock, provado na bateria).
- **Rotas** (`students.routes.ts`, prefixo `/institutions/space/:institutionId/school`): `imports*`,
  `students`, `enrollments/:id/activate|end|move`, `years/:yearId/export`. Erros novos 409
  `SEATS_FULL` e `CLASS_FULL`. `GET students` em páginas (`limit` até 500, `cursor` =
  `nextCursor`, ordem nome e id). Corpo: `MAX_REQUEST_BODY_BYTES` 16 KB; só `POST …/imports` aceita
  512 KB (`requestBodyLimit` no `onParse` do `server.ts`, 413 `PAYLOAD_TOO_LARGE`).
- **Revisão da E3 (sem migration):** a planilha casa o título INTEIRO da lista
  `SCHOOL_IMPORT_HEADER_NAMES` (core); a chave do nome guarda letras de qualquer alfabeto e o nome
  precisa de 2 letras; os tamanhos contam code points (como `char_length`). Duas linhas no mesmo
  cadastro: a segunda sai `duplicada` (`planSchoolImportRows`). Achado pelo número, salvar atualiza
  nome, nascimento e `name_key` (`importRegistrationRefresh`). Mudar de turma atualiza `class_id` e
  `class_name` do cadastro. A prévia com mais de 7 dias vira `descartada` sem os dados
  (`expireImportPreviews`: a cada pedido da planilha no espaço e, pela equipe, na volta do ciclo da
  tarefa via `expireStalePreviews`).
- **Não existe ainda:** o ciclo que apaga depois de `delete_after`, o `.xlsx`, o perfil provisório,
  o bilhete e o crachá (E5) e a vaga no Members (E6). Até o E5, ativar é da gestão ou coordenação.

## A escola: unidade, ano letivo, turmas, contrato, cobranças e implantação (04/12/2026, lote E2)

Detalhe e limites em `docs/implantacao/escola/README.md` (seção E2). O vocabulário e as vistas moram
em `@sistemazero/core/institutions` (`school.ts`); o preço, em `@sistemazero/core/school-pricing`.
- **Banco:** `0017_e2_escola_unidade_turma_contrato` (gerada: `institutions.unit_name` e as tabelas
  `school_years`, `classes`, `class_teachers`, `contracts`, `contract_modules`, `charges`,
  `implantation_steps`) e `0018_e2_escola_rls` (custom). O espaço lê tudo o que é dele e grava só ano
  letivo, turmas e quem dá aula (`class_teachers` com `DELETE`); contrato, bibliotecas, cobranças e
  passos, só a equipe. FKs compostas: a turma no ano DA MESMA escola; quem dá aula, a cobrança, a
  biblioteca e o passo no contrato/turma da mesma escola (também na equipe). As sete tabelas estão na
  `TABLES` da bateria.
- **Duas portas** (`school.repository.ts`): `DrizzleSchoolTenantRepository.run(member, work)` (uma
  transação de `withInstitution` que confere ANTES o convite aceito da pessoa com o papel; `{ ok:
  false }` → 403) e `DrizzleSchoolStaffRepository` (`withStaff`, sempre filtrando pela escola). Os
  23505 viram `SchoolConflictError` com a frase (`SCHOOL_CONFLICT_MESSAGES`).
- **Serviços:** `InstitutionSchoolAdminService` (equipe: contrato rascunho → ativo → em aviso →
  encerrado, faixas congeladas, bibliotecas, cobrança do mês pelas faixas do contrato, Pix e chave da
  nota à mão, passos) e `InstitutionSchoolService` (espaço: `schoolActor` no `auth.ts` devolve
  TODOS os papéis de escola do cabeçalho, do maior alcance ao menor; vale o mais alto que ainda tem
  o convite aceito (`acceptedRole`, na transação) e, nas escritas, em vigor no auth; a coordenação
  não vê contrato nem cobranças; o professor só `my-classes` e a unidade sem vagas).
- **Revisão da E2 (04/12/2026, sem migration):** toda mudança do contrato passa por
  `changeContract(…, expected, plan)`, que trava e relê a linha (`for update`) e deixa o `plan`
  decidir com os valores de agora (`counts()` pega a trava dos professores depois). O rascunho não
  se encerra: `DELETE …/contracts/:contractId` (`discard`) apaga o rascunho sem cobrança, com as
  bibliotecas e os passos (FK em cascata); `encerrado` sempre esteve em vigor e ainda cobra os meses
  da vigência e a implantação. Os tetos do preço moram no core (`SCHOOL_MAX_UNIT_CENTS`,
  `SCHOOL_MAX_IMPLANTATION_CENTS`, `SCHOOL_MAX_CHARGE_CENTS`, `schoolMonthlyTotalRefusal`).
  `findYear`/`findClass` aceitam a trava: criar turma `share` no ano, encerrar o ano `update`, pôr e
  tirar quem dá aula `share` na turma. Data e hora sempre com fuso. Provas das corridas na bateria
  (`E2 (revisão)`, com `pg_locks` para esperar a trava de verdade).
- **Limite de professores:** o convite de professor (`createInvitation` do espaço) e o professor novo
  nas turmas contam com `lockSchoolTeachers` (trava de transação por escola) contra o
  `max_teachers` do contrato em vigor (sem contrato, 4): 409 `TEACHER_LIMIT`.
- **Costura do E3 (fechada no E3):** `seatsUsed` conta as matrículas ativas e `studentsByClass` as
  matrículas abertas de `class_enrollments`.

## O serviço das escolas (04/12/2026, Sistema Zero Escola, lote E1)

Não existem mais clínica nem instituição parceira. Este serviço é a base do Sistema Zero Escola
(frente `docs/implantacao/escola/README.md`). Vão entrar unidade, ano letivo, turma, contrato com
vagas, cobranças, importação, recados e aula em sala. O nome técnico (`institutions`, schema,
journal e serviço Railway) continua. **As seções abaixo sobre clínica, parceira, código, cortesia,
plano combinado e área são histórico:** o código delas saiu no E1.

**O que o E1 tirou:**
- a área de clínica e parceira: `area.routes.ts`, `institution-area.service.ts`,
  `area.repository.ts`, `domain/area.ts` e, no core, `institutions/area.ts`;
- a cortesia: `courtesy.routes.ts`, `institution-courtesy.service.ts`, `courtesy-cycle.ts`,
  `courtesy.repository.ts`, `domain/courtesy.ts`, o lock de sessão do ciclo e as envs
  `KIDS_COMMUNITY_URL` e `COURTESY_CYCLE_INTERVAL_MS` (a que sobrar no painel é ignorada);
- o código de inscrição: a consulta (família e funil), criar a inscrição pelo código, as opções e
  as rotas internas do funil (`enrollments/check`, `enrollments/confirm`,
  `families/code-plan-eligibility`), mais o acompanhamento da área (`follow-up`);
- o plano da inscrição (`enrollment_plans`) e o plano combinado (a tarefa do tipo `plano`);
- o papel `profissional` nos convites novos (só `gestao`, `coordenacao` e `professor`);
- criar clínica ou parceira e os modos `codigo`, `vagas` e `programa`: a escola nova contrata pela
  grade (`INSTITUTION_CREATABLE_KINDS` e `INSTITUTION_CREATABLE_CONTRACT_MODES` no core).

**O que ficou:** cadastro e edição pela equipe (a instituição antiga muda de situação, não de
modo), entrada com motivo, pessoas e convites, o mural, as tarefas (só o tipo `tarefa`), a
reconciliação de vínculos e, na inscrição, ler, listar, escolher a criança e encerrar.

**Migrations (geradas pelo `drizzle-kit generate`, em dois passos):** a `0014` apaga
`courtesies`, `courtesy_counts`, `courtesy_grants` e `enrollment_plans`, tira a chave estrangeira
de `enrollments.code_id` e deixa a coluna aceitar nulo; a `0015` apaga `institution_codes`. Os dois
passos existem porque, num passo só, o `DROP TABLE ... CASCADE` levava a chave junto e o
`DROP CONSTRAINT` gerado depois falhava. Nunca editar as duas à mão.

**Histórico preservado de propósito:** as listas completas do core (`INSTITUTION_KINDS`,
`CONTRACT_MODES`, `ASSIGNMENT_KINDS`, os papéis), a coluna `enrollments.code_id` (sem chave), os
CHECKs de `plan`/`plan_profile_id` em `assignments`, o `invitations_role_check` com `profissional`,
a lógica do mural para clínica e as frases da autorização com o texto da clínica. As linhas antigas
continuam legíveis.

## Setup da prova SQL (01/12/2026)

isolation.test.ts declara30s somente no beforeAll de migrações oficiais do banco
novo. O limite implícito5s falhou no runner antes de executar testes (a07 SQL);
não é prazo de operação ou relaxamento de assertivas. Prova em banco novo owned:
49testes/454asserts, review independente limpo. Não amplia funcionalidades de
instituições nem antecipa fase2; testcases e deadlines de produto preservados.
Depois do E1 (04/12/2026), a bateria tem 33 testes: os da cortesia, do código e do plano saíram
com as tabelas.


> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7** para Elysia,
> Drizzle, Zod e Bun. Para pesquisa/exploração, use o MCP do Octocode.

## O que é

Serviço das **instituições** (escolas, clínicas e projetos parceiros) da frente Famílias e Escolas
(plano e controle em `docs/familias-e-escolas/`). Porta **3016**, schema Postgres
**`institutions`**, journal `institutions_migrations`. Runtime **Bun**, molde `packages/referrals`
(DDD + Hexagonal, env Zod fail-fast, borda Elysia, testes em 4 camadas). O vocabulário (tipos,
modos de contratação, situações, papéis, código, CNPJ) mora em `@sistemazero/core/institutions`.

Estado (29/11/2026, lote 18): tabelas `institutions`, `institution_codes`, `invitations`,
`staff_entries`, `enrollments`, `enrollment_plans` e, desde o lote 16, `courtesy_counts`,
`courtesies` e `courtesy_grants` e, desde o lote 18, `assignments`, `assignment_recipients` e
`assignment_results` (a tarefa e o plano combinado); rotas da EQUIPE do Sistema Zero (cadastro, códigos, entrada com
motivo, pessoas, convites e o plano de cortesia), as de quem foi convidado (consulta pública e
aceite), as da inscrição da família pelo código (consulta do código, família, funil e o aceite da
cortesia) e as primeiras do ESPAÇO da instituição (o plano de cortesia, pelo vínculo). Lote 17: o
interruptor do mural, a autorização da família e a sincronização com o hub. Lote 19: a API da área
das instituições (a tela mora na comunidade adulta).

## A área das instituições (29/11/2026, Famílias e Escolas, lote 19)

Contrato (fonte da verdade): `docs/familias-e-escolas/contratos/lote-19-area.md` (seções 4, 5, 8,
13 e 15.3/15.4). As vistas, as réguas dos corpos e as frases moram em
`@sistemazero/core/institutions` (`area.ts`). **Nenhuma migration** (o espaço já tinha `UPDATE` em
`enrollments` e lê `invitations`, `assignments`, `courtesies`, `courtesy_counts`,
`institution_codes` e `staff_entries`); a lista `TABLES` da bateria não mudou.
- **Identidade** (`auth.ts`): `areaActor` (vínculo de ÁREA do cabeçalho: clínica ou parceira,
  coordenação ou profissional; com os dois papéis, a coordenação; recusa perfil, Kids, computador e,
  na escrita, o suporte), `teamVisitor` (papel de `TEAM_ROLES` com a própria conta, sem perfil, Kids,
  computador nem suporte), `areaViewer` (com vínculo, o membro; sem, a visita, que só lê),
  `areaAccount` (`GET /space`) e `childProfileActor` (a sessão de perfil do Kids:
  `x-auth-account-id` + `x-auth-kids-context: student`; os vínculos `aluno`).
- **As duas conferências no banco:** toda leitura e escrita da área roda num `run` do espaço
  (`AreaTenantRepository.run(member, work)`, uma transação de `withInstitution`) que confere ANTES
  o convite `accepted` com a pessoa e o papel (`{ ok: false }` → 403 "Você não faz mais parte da
  equipe desta instituição."): tirar da equipe vale na hora. A visita lê pelo papel da equipe a
  entrada mais recente desta instituição com a pessoa nas últimas 2 horas
  (`DrizzleAreaSystemRepository.recentStaffEntry`; filtro de AUTORIZAÇÃO) e só alcança o espaço, o
  Início, as crianças e os profissionais. As escritas conferem ainda o vínculo no auth
  (`checkStaffLink`; `active: false` → 403, auth fora → 502).
- **Repositório** `area.repository.ts`: as leituras do espaço (`AreaTxReads`) não filtram por
  `institution_id` (a política filtra); `professional_user_id`, papel e `accepted_user_id` são
  filtros de AUTORIZAÇÃO. `assignmentRecord` passou a ser exportado do `assignment.repository.ts` (os
  planos pela mesma régua); `lessonProgress` do serviço do lote 18 também.
- **Serviço** `InstitutionAreaService` (nenhuma chamada HTTP dentro de transação; nenhum id de perfil
  nem e-mail no log): `spaces`, `space`, `overview` (os números, as prévias de 3, os avisos de
  "Precisa de você" na ordem do core, o código ativo mais antigo e as famílias pagantes só com
  `codigo` e nunca na visita; `cortesia-livre` = vagas do lote 16 menos as abertas, com o código e a
  instituição vendendo), `children` (coordenação e visita: até 200, com quem atende, `active:false`
  de quem saiu, a fase do plano aberto e as opções dos ativos, uma por conta; profissional: só as
  que ele atende, o andamento dos planos `ativa` em grupos do mesmo `lesson_ids`, até 10 grupos e 60
  perfis por chamada), `childFile` (só o profissional da criança; a coordenação → 403 com a frase de
  `Modelo.txt:214`; a visita → 403; a idade, o posto e as evidências com `timelineSince` = segunda
  00:00 e `skillsSince` = dia 1º 00:00 de São Paulo, em paralelo depois do commit), `professionals`,
  `invite`/`resend`/`revoke` (delegam ao `InstitutionPeopleService` com o papel FIXO `profissional`;
  convite de outro papel → 404), `assignProfessional` (o convite aceito de profissional DESTA
  instituição ou `null`; grava `professional_user_id` e o nome curto; o plano aberto não muda),
  `endEnrollment` (delega a `InstitutionEnrollmentService.endByInstitution`), `childPlans` (cache em
  memória de 60 s por perfil e plano, só a leitura que deu certo) e `followUp` (pela conta da sessão;
  só a confirmada de clínica ou projeto; quem atende só se ainda está na equipe).
- **Tirar do espaço** (`endByInstitution`): lê pelo espaço (encerrada devolve igual; `cancelada` →
  409 "Esta inscrição já foi encerrada."; pendente e esperando a criança → 404, porque o espaço nunca
  as mostra), encerra o vínculo `aluno` no auth ANTES (404 segue, 5xx → 502 e nada muda), grava
  `ended_by = 'instituicao'` com a autorização do mural zerada e o pedido de sincronização no mesmo
  UPDATE/transação (`DrizzleEnrollmentTenantRepository.endByInstitution`), e empurra o mural na
  clínica depois do commit. A vista da inscrição da família ganhou `endedBy`.
- **A borda pelo serviço:** `profileAges` e `journeyLevels` foram apagados no E1a/E1b (as rotas
  `/auth/internal/profiles/ages` e `/members/internal/journey-levels` não existem mais);
  `lessonEvidence` manda `timelineSince`/`skillsSince` só quando vêm. Falha = dado ausente, nunca
  erro; o cliente nulo responde 502.
- **Rotas** (`area.routes.ts`, prefixo `/institutions`, token interno e `private, no-store`; ids
  conferidos como uuid): `GET /space`, `GET /space/:institutionId[/overview|/children|/children/:profileId|/professionals]`,
  `POST /space/:institutionId/invitations` (201), `…/invitations/:invitationId/resend|revoke`,
  `…/enrollments/:enrollmentId/professional|end` e `GET /me/plans`; em `enrollment.routes.ts`, `GET
  /enrollments/:id/follow-up`. Montadas só com o serviço (`HttpDeps.area`). Erros novos: 404
  `CHILD_NOT_FOUND` e 400 `PROFESSIONAL_INVALID`; o resto reaproveitado (o e-mail torto no convite
  pelo espaço é o 400 `INSTITUTION_INVALID` "E-mail inválido." do lote 11).
- Testes: `tests/application/institution-area.service.test.ts` (o "pronto quando" com Camila e
  Tânia, a visita, `spaces`, o Início, os convites, quem atende, tirar do espaço, o cartão e o
  acompanhamento; falsos em `tests/fakes/in-memory-area.ts` sobre as lojas de `in-memory.ts`, que
  ganharam `findInSpace`/`endByInstitution` e as idades e os postos da borda de mentira),
  `tests/integration/area-routes.test.ts` (as sessões, a visita, o envelope e as chaves de cada
  vista), o bloco do lote 19 em `tests/unit/gateway-client.test.ts` e seis casos novos na bateria
  `tests/db/isolation.test.ts` (as leituras de B nunca trazem A, `setProfessional` e
  `endByInstitution` de B não alcançam A, o convite de A não serve em B, a entrada da equipe, o fluxo
  inteiro no SQL e a prova por mutação com a política aberta e o `or true` numa cópia da consulta):
  rodada num Postgres 16 descartável em 29/11/2026, 45 de 45, duas vezes.

## A tarefa e o plano combinado (29/11/2026, Famílias e Escolas, lote 18)

Contrato (fonte da verdade): `docs/familias-e-escolas/contratos/lote-18-tarefas.md` (seções 4, 5,
7.2, 8.2 e 15.3/15.4). Um motor, dois nomes: na escola é **tarefa**; na clínica e na parceira, **plano
combinado** (`assignmentKindFor`). As réguas (`parseAssignmentInput`, `parseAssignmentPatch`,
`assignmentPassCheck`), o acesso (`assignmentAccessFor`), os fatos (`assignmentRecipientFacts`), a nota,
o atraso (`assignmentLateWindowOpen`, `assignmentLateResult`), as frases e as vistas moram em
`@sistemazero/core/institutions` (`assignments.ts`); os conjuntos e as evidências, em
`@sistemazero/core/lesson-sets` (o members guarda os conjuntos e lê as evidências).
- **Banco:** `0009_assignments` (`db:generate`, `when` 1795966482636; o UNIQUE
  `assignments_id_institution_uq` sai dentro do `CREATE TABLE`, antes das FKs compostas: nada a
  reordenar), `0010_assignments_rls` (`--custom`, `when` 1795966499900) e, da revisão,
  `0011_assignment_retry` (`when` 1795969168510), acima da `0008`. Vocabulário
  em texto com CHECK (nenhum `ALTER TYPE`). Tabelas, todas com FORCE e as duas políticas:
  - `assignments` (o espaço tem `SELECT, INSERT, UPDATE`): o RETRATO do conjunto (id e nome do
    conjunto e do curso, `lesson_ids` e `lessons` jsonb `{id, number, title}`), `draft_profile_ids`
    (as crianças do rascunho), `plan_profile_id` (o plano é de uma criança desde o rascunho), datas,
    atraso, nota, campos do plano, `results_recorded_at`, `closed_at` e `result_attempts`. Únicos
    parciais: o `request_id` por instituição e `assignments_open_plan_uq` (um plano aberto por
    criança). CHECKs da 7.2, com a data e o motivo do fim conferidos SEPARADOS.
  - `assignment_recipients` (`SELECT, INSERT`): gravadas ao passar, nunca mudam. FKs compostas para
    a tarefa e para `enrollments (id, institution_id)` (a FK ignora a política: a de A nunca aponta
    para a inscrição de B, nem pelo papel da equipe).
  - `assignment_results` (só `SELECT` para o espaço): quem grava é o sistema, pelo papel da equipe.
    CHECKs das faixas, de `did_lessons`, `met_objectives` (nulo sem objetivo), nota do quiz (nula sem
    quiz) e das datas.
- **⚠️ As duas portas** (`assignment.repository.ts`): `DrizzleAssignmentTenantRepository`
  (`withInstitution`) NÃO filtra por `institution_id` (quem filtra é a política); o filtro do papel
  (`AssignmentScopeFilter`: `proprias` = `created_by`; `atendidas` = o plano de criança cuja inscrição
  confirmada tem o profissional) é de AUTORIZAÇÃO. `DrizzleAssignmentSystemRepository` (`withStaff`): o
  ciclo, o Admin e a gravação, sempre pelo id da tarefa ou pela instituição pedida. As escritas
  conferem as crianças NA MESMA transação (inscrição `confirmada`; o profissional só as que atende).
  ⚠️ `Date` em filtro sempre pela coluna (`gt(enrollments.endedAt, cutoff)`): no `sql` cru o
  postgres-js recebia o `Date` sem o serializador do drizzle e a consulta falhava calada (a bateria
  pegou).
- **Identidade** (`assignmentActor`, `auth.ts`, sobre o `staffLinkFor`): conta ativa, sem sessão de
  perfil, Kids nem computador; nas escritas, sem suporte. Um vínculo da instituição no cabeçalho cujo
  papel tenha acesso; com mais de um, vale o de maior alcance. O serviço recalcula o acesso com o tipo
  do banco e, nas escritas (criar, mudar, passar, encerrar), confere o vínculo NA HORA no auth
  (`checkStaffLink`: `active: false` → 403; auth fora → 502). A instituição precisa estar `em_uso`
  para criar, passar e mudar (409 `INSTITUTION_UNAVAILABLE`); ler e encerrar, sempre.
- **Serviço** `InstitutionAssignmentService` (nenhuma chamada HTTP dentro de transação; nenhum id de
  perfil no log; nada escreve no members):
  - `options`: o tipo, os conjuntos usáveis (`GET /members/internal/lesson-sets`), até 500 crianças
    (com o plano aberto) e se a nota existe; members fora → 502.
  - `create`: régua do core (a frase da nota sem a grade vira 409, o resto 400), o `requestId` repetido
    devolve a mesma (200), o conjunto lido de novo (404 ou não usável → 409 `LESSON_SET_UNAVAILABLE`;
    fora → 502), a nota pedida exige objetivo obrigatório ou quiz (`lessonSetGradable`, pela rota das
    evidências; senão 409 `ASSIGNMENT_GRADING_NOT_ALLOWED`) e a transação.
  - `get`: antes do resultado gravado, UMA leitura das evidências (aulas do retrato, perfis ativos,
    `until` = agora); depois, o resultado gravado, sem chamar o members. Sem o members:
    `progressUnavailable` e os fatos nulos. As aulas objetivo por objetivo só para o `profileId` ou
    quando há uma criança. A coordenação da clínica e da parceira recebe 403 (a frase de
    `Modelo.txt:214`); fora do alcance → 404.
  - Quem a vista mostra: as ativas e, na ESCOLA, quem saiu com o resultado já gravado; na clínica e na
    parceira, quem saiu some.
  - `patch` (a tabela da 4.6, com `ctx.currentStartsAt`), `pass` (o retrato de novo, as crianças de
    novo, `starts_at` nunca antes de agora) e `end` (o rascunho vira `descartada` e some das listas; a
    ativa grava o resultado do instante logo depois, `recordNow`, melhor esforço; a encerrada devolve
    igual).
- **O resultado** (`recordFor`): as crianças ativas NO CORTE (`confirmed_at <= corte` e não
  encerradas antes), o members com `until` = corte, `INSERT ... ON CONFLICT DO NOTHING` e
  `results_recorded_at` só se nulo. No prazo, o corte é o prazo e a janela do atraso fica aberta (com o
  atraso ligado, por 30 dias); encerrada, o corte é o instante de encerrar, ou o PRAZO se veio antes
  (acréscimo ao contrato: assim o resultado de quem encerra depois do prazo, antes de o ciclo passar,
  não conta o que veio depois do prazo), e fecha na gravação. Falha: `result_attempts` + 1 e a espera
  até a próxima (item 2 abaixo); da 3ª em diante, `institutions.assignment.result_failing` (erro).
- **O ciclo** (`application/assignment-cycle.ts`, molde do mural): 30 s depois do boot e a cada
  `ASSIGNMENT_CYCLE_INTERVAL_MS` (padrão 300000 no código, `0` desliga, não vai ao painel; não sobe com
  `NODE_ENV=test`), sob o lock de SESSÃO com a chave **`1818000000000018`**
  (`ASSIGNMENT_CYCLE_LOCK_KEY`; conferido com `git grep`). Passos, cada um no próprio `try`: (1) prazos
  vencidos (até 50, o mais antigo primeiro); (2) encerradas sem resultado; (3) o atraso (até 100, a
  menos relida primeiro: `touch` move `updated_at`), relendo com `until` = agora só quem ainda não fez
  ou não cumpriu e está ativo; "no prazo", "já tinha feito" e a nota não mudam. ⚠️ Na mesma volta, o
  passo 3 já relê a tarefa que o passo 1 acabou de gravar.
- **Consertos da revisão (code-review em high, 29/11/2026):**
  1. **A gravação com a guarda do prazo** (`recordResultsOnce`): os resultados e a marca saem numa
     transação só, com a linha da tarefa travada (`for update`), e só se o `due_at` ainda é o da
     leitura (`stale`: um PATCH prorrogou enquanto o ciclo esperava o members; nada é gravado, a
     volta é descartada e a seguinte grava com o prazo novo) e o resultado ainda não foi gravado
     (`already`). O PATCH do prazo espera a trava e depois não acha mais a linha sem resultado (409).
  2. **A espera entre as tentativas** (`0011_assignment_retry`, `db:generate`, `idx` 11, `when`
     1795969168510: só a coluna `result_next_attempt_at`): a falha soma a tentativa e marca a próxima
     depois de 5 min, 10, 20, ... até 24 h (`assignmentRetryDelayMs`); `pendingDue` e `pendingEnded`
     só pegam as que já podem tentar. A tarefa que falha sempre (um 400 do members) sai da frente e
     não segura as outras 49 do lote; da 3ª falha em diante, `institutions.assignment.result_failing`.
  3. **O corte do detalhe antes de o ciclo gravar:** a encerrada lê até encerrar (ou até o prazo, se
     veio antes, `endedCutoff`); a ativa vencida, até o prazo; o resto, até agora.
  4. **Quem sai e volta** (inscrição nova confirmada) continua na tarefa: a vista, `recipientsAt` e
     `lateTargets` decidem pela inscrição DO MESMO PERFIL na instituição, não pela que o destinatário
     guardou.
  5. As crianças (do rascunho e da tarefa) são lidas só das inscrições `confirmada` e `encerrada`: a
     pendente e a cancelada (nome e ano) nunca aparecem no espaço.
  6. `adminList` conta as fases no SQL (`count(*) filter (...)`, com o agora como texto ISO) e põe o
     `limit` na consulta dos itens.
  Provas: os casos novos em `tests/application/institution-assignment.service.test.ts` (25) e o caso
  "lote 18 (revisão)" da bateria (39 de 39, duas vezes, num Postgres 16 descartável).
- **Rotas** (o token interno e `private, no-store`): `assignment.routes.ts`, prefixo
  `/institutions/space/:institutionId/assignments` (`GET /options`, `GET ''?state=abertas|encerradas`
  com união de literais na query, `POST ''`, `GET /:assignmentId?profileId=`, `PATCH /:assignmentId`,
  `POST /:assignmentId/pass` e `/end`) e, em `admin.routes.ts`, `adminAssignmentRoutes` (`GET
  /institutions/admin/institutions/:id/assignments`, leitura da equipe: a contagem por fase e as 50 mais
  novas, sem nomes, objetivo nem fatos). Montadas só com o serviço (`HttpDeps.assignments`). Erros
  (`assignmentEnvelope` no `server.ts`): 400 `ASSIGNMENT_INVALID`, 404 `ASSIGNMENT_NOT_FOUND`, 409
  `ASSIGNMENT_STATE`, `PLAN_ALREADY_OPEN`, `ASSIGNMENT_GRADING_NOT_ALLOWED`, `LESSON_SET_UNAVAILABLE` e
  `INSTITUTION_UNAVAILABLE`; reaproveitados 401, 403, 502 `UPSTREAM_ERROR` e 400 `VALIDATION_ERROR`.
- **Borda pelo serviço** (`gateway.client.ts`, HMAC `institutions`): `lessonSets()` e
  `lessonSet(id)` (GET, corpo vazio na assinatura) e `lessonEvidence(input)` (POST); o cliente nulo
  responde 502.
- Testes: `tests/application/institution-assignment.service.test.ts` (o plano que mostra o andamento
  lido das evidências, quem pode, o plano, a tarefa, o retrato, a tabela da 4.6, o ciclo com o relógio
  falso e o Admin; falsos em `tests/fakes/in-memory-assignments.ts`: o banco com os CHECKs, os únicos e
  as FKs compostas, as duas portas, o relógio, a trava e o members com as evidências e o corte),
  `tests/integration/assignment-routes.test.ts`, os blocos do lote 18 em `tests/unit/gateway-client`,
  `env` e `migrations-journal`, e a bateria `tests/db/isolation.test.ts` (as três tabelas na lista e na
  semente; B não lê, grava nem muda; a FK composta também na equipe; o espaço não grava nem apaga
  resultado; os únicos e os CHECKs; o fluxo inteiro com o SQL de verdade, as duas voltas do ciclo ao
  mesmo tempo com o lock de verdade, o atraso e o fechamento; a prova por mutação dentro de uma
  transação que volta atrás): rodada num Postgres 16 descartável em 29/11/2026, 38 de 38, duas vezes.
  A preparação das duas escolas roda em uma única transação, incluindo o `TRUNCATE`, com os
  mesmos repositórios e papéis por savepoints. As referências só são publicadas após commit;
  falha no preparo conserva integralmente a semente anterior. O `beforeEach` tem orçamento
  próprio de30s, separado dos prazos dos casos. A regressão de rollback e as políticas RLS são
  conferidas com PostgreSQL real em `tests/db/isolation.test.ts`.

## O mural de cada instituição (29/11/2026, Famílias e Escolas, lote 17)

Contrato (fonte da verdade): `docs/familias-e-escolas/contratos/lote-17-mural.md` (seções 2.4, 9.2,
10.3 e 16.3). O mural mora no HUB (um servidor por instituição); este serviço é a fonte da verdade
do interruptor e das autorizações e EMPURRA o estado ao hub. Os tipos e as réguas
(`InstitutionWallSyncInput`, `InstitutionMuralView`, `EnrollmentMuralView`,
`institutionMuralDefaultOn`, `institutionMuralToggleable`, `isMuralToggleRole`,
`MAX_WALL_PARTICIPANTS`) moram em `@sistemazero/core/institutions` (`walls.ts`).
- **Banco:** `0007_mural` (`db:generate`, `when` 1795958809506; sem drift) e `0008_mural_rls`
  (`--custom`, `when` 1795958821945), acima da `0006` (1795952458884).
  - `institutions.mural_on` (padrão `false`), `mural_sync_requested_at` (`now()`) e
    `mural_synced_at`; `enrollments.mural_consent_at` com o CHECK `enrollments_mural_consent_check`
    (só na `confirmada` com perfil). ⚠️ TODO caminho que tira a inscrição de `confirmada` zera a
    autorização no MESMO UPDATE (hoje só o `end` da família; a bateria prova que sair sem zerar dá
    23514).
  - A `0008` liga escola e parceira (a clínica começa desligada, regra 10) com `SET ROLE
    institutions_staff` / `RESET ROLE` em volta do UPDATE (com FORCE RLS um dono que não é
    superusuário não veria linha nenhuma; `SET LOCAL` não serve porque o migrador roda todas as
    migrations numa transação só) e dá ao espaço `UPDATE (mural_on, mural_sync_requested_at,
    updated_at)` em `institutions`: a coordenação liga o mural pelo espaço, e nome, situação, tipo e
    `mural_synced_at` continuam 42501. Nenhuma tabela nova (a lista da bateria não muda).
- **O pedido de sincronização** (`markMuralSync`, `NEXT_MURAL_SYNC_REQUEST` em
  `institution.repository.ts`): toda mudança grava `mural_sync_requested_at = greatest(now(),
  anterior + 1 ms)` NA MESMA transação (criar a instituição pelo padrão da coluna; mudar nome ou
  situação; ligar ou desligar; autorizar ou tirar; encerrar uma inscrição autorizada). O +1 ms é
  porque a `version` mandada ao hub é esse instante em ms e o hub ignora a versão igual ou menor.
  O retrato (`muralSnapshot`) lê o pedido como texto ISO com os microssegundos (`to_char ... US`) e o
  `markMuralSynced` o devolve igual (`greatest(coalesce(synced, pedido), pedido)`): o `Date` do
  JavaScript arredondaria para ms e a instituição ficaria pendente para sempre. Pendente =
  `mural_synced_at` nulo ou anterior ao pedido; um pedido novo no meio do empurrão continua pendente.
- ⚠️ **`sql` dentro do select:** o drizzle escreve as colunas SEM a tabela; o subselect das famílias
  que autorizaram (`MURAL_CONSENTS`) usa nomes escritos (`e.institution_id = "institutions"."id"`),
  senão compara a inscrição com ela mesma (a bateria pegou com 0 famílias).
- **Serviço** `InstitutionMuralService` (`application/institution-mural.service.ts`):
  - `syncNow(id)` (melhor esforço, nunca lança): retrato; fora de `preparando` e pendente, `PUT
    /hub/internal/institution-walls/:id` pela borda (`syncInstitutionWall`, consumidor HMAC
    `institutions`, assinado com o método `PUT`); qualquer 2xx com `applied` booleano (também o
    `applied: false` do hub que já tem versão igual ou maior) marca sincronizado; o resto (404 do hub
    antigo, 5xx, rede) fica pendente com `institutions.mural.sync_failed` no log. Participantes só na
    clínica (perfis distintos das confirmadas com a autorização, até `MAX_WALL_PARTICIPANTS`; acima,
    `institutions.mural.participants_overflow`); vão também com o mural desligado (a autorização
    espera ele ligar).
  - `adminView`/`staffSet` (equipe; `{on, reason}`, motivo de 10 a 500 pela régua da entrada,
    gravado como entrada da equipe DEPOIS da mudança; o mesmo valor não grava nem empurra), e
    `spaceView`/`spaceSet` (a coordenação da clínica; a escrita confere o vínculo NA HORA no auth com
    `checkStaffLink`, papel `coordenacao`: `active: false` → 403; auth fora → 502). Escola e
    parceira: 409 `MURAL_NOT_CLINIC`. A resposta sai relida depois do empurrão (`pendingSync`).
  - `familySetConsent` (a família, na inscrição `confirmada` da clínica; outra conta → 404
    `ENROLLMENT_NOT_FOUND`; senão 409 `MURAL_CONSENT_NOT_ALLOWED`; idempotente, a data da primeira
    autorização fica). Grava pelo ESPAÇO da instituição (`setMuralConsent`, filtrando pela conta e
    pelo estado, com `select ... for update`).
  - Ganchos: `InstitutionAdminService` (o `create` grava `institutionMuralDefaultOn(kind)`; o
    `update` com nome ou situação empurra depois do commit, `opts.syncMural`) e
    `InstitutionEnrollmentService.end` (o repositório zera a autorização e, se havia, marca o pedido;
    na clínica, o serviço empurra depois, `deps.syncMural`).
- **Ciclo** (`application/mural-sync-cycle.ts`, molde do da cortesia): 30 s depois do boot e a cada
  `MURAL_SYNC_INTERVAL_MS` (padrão 300000 no código, `0` desliga, não vai ao painel; não sobe com
  `NODE_ENV=test`); `runCycle` sob o lock de SESSÃO com a chave **`1717000000000017`**
  (`MURAL_SYNC_LOCK_KEY`; a da cortesia é `1616000000000016`; conferido com `git grep`), até
  `MURAL_SYNC_BATCH` (200) instituições por volta, o pedido mais antigo primeiro, uma falha no log por
  instituição a cada volta. O `stop()` espera a volta em voo.
- **Vistas:** a inscrição da família ganha `mural: EnrollmentMuralView | null` (`enrollmentMural`:
  só a `confirmada` de clínica, com o interruptor de agora; a escola e a parceira, `null`), em todas
  as respostas da família. O campo é o `mural?` do `InstitutionEnrollmentView` do core;
  `InstitutionEnrollmentMuralView` só o torna obrigatório (o serviço sempre preenche).
- **Rotas** (o token interno e `private, no-store`): `POST /institutions/enrollments/:id/mural`
  `{consent}` (família, `familyAccount(headers, {write: true})`, em `enrollment.routes.ts`) →
  `{enrollment}`; `GET|POST /institutions/admin/institutions/:id/mural` (leitura da equipe, escrita
  admin, `{on, reason}`) e `GET|POST /institutions/space/:institutionId/mural`
  (`institutionMuralManager`: o `institutionManager` com `isMuralToggleRole`, a coordenação da
  clínica pelo vínculo do cabeçalho; suporte só lê), `{on}` → `InstitutionMuralView`, em
  `mural.routes.ts`. Erros novos: 409 `MURAL_NOT_CLINIC` e `MURAL_CONSENT_NOT_ALLOWED`.
- Testes: `tests/integration/mural.test.ts` (fakes: `tests/fakes/in-memory-mural.ts` sobre as lojas
  de `in-memory.ts`, que ganharam o estado do mural, o CHECK da autorização, o `setMuralConsent` e a
  sincronização de mentira com a versão do hub), os blocos do lote 17 em
  `tests/unit/gateway-client.test.ts` e `tests/unit/env.test.ts`, e a bateria
  `tests/db/isolation.test.ts` (B não muda o mural de A; A muda o próprio e não muda nome, situação,
  tipo nem a marca do hub; B não lê nem muda a autorização de A; os CHECKs; a `0008` sobre linhas de
  antes, rodada duas vezes; o fluxo inteiro com o retrato, a versão, o `greatest` e o ciclo com o
  lock de verdade): rodada num Postgres 16 descartável em 29/11/2026, 33 de 33; provada por mutação
  (dar `UPDATE (name)` ao espaço derruba 4 testes; o próprio teste da mutação faz o GRANT numa
  transação que volta atrás).

## O plano de cortesia e a contagem das famílias pagantes (29/11/2026, Famílias e Escolas, lote 16)

Contrato (fonte da verdade): `docs/familias-e-escolas/contratos/lote-16-cortesia.md`. As listas,
as réguas (vagas, mês de São Paulo, validade, renovação, atribuição) e as views moram em
`@sistemazero/core/institutions`; o `sourceId` e a régua do pagante, em `@sistemazero/core/family-tier`.
- **Banco:** `0005_courtesies` (`db:generate`, `when` 1795952443107) e `0006_courtesies_rls`
  (`--custom`, `when` 1795952458884), acima da `0004` (1795935867556). ⚠️ O `drizzle-kit` gerou o
  UNIQUE `enrollments_id_institution_uq (id, institution_id)` DEPOIS da FK composta que depende
  dele (o Postgres recusaria a FK): a instrução foi movida para antes das FKs no SQL gerado (só a
  ordem; o `db:generate` seguinte responde "No schema changes"). Ao gerar outra FK composta, confira
  a ordem. `enrollment_plans_source_check` ganhou `cortesia` (só drop e add do CHECK; as linhas de
  antes passam). Tabelas:
  - `courtesy_counts` (um número por instituição e o dia de São Paulo; o espaço só LÊ);
  - `courtesies` (o espaço tem `SELECT, INSERT, UPDATE`): FK composta `(enrollment_id,
    institution_id)` → `enrollments (id, institution_id)` (a cortesia de A nunca aponta para a
    inscrição de B, também no papel da equipe: FK ignora RLS); únicos parciais das ABERTAS
    (`indicada`, `ativa`): vaga, e-mail, conta e inscrição; CHECKs de regra (a `ativa` com conta,
    inscrição, aceite, mês e validade; mês e validade juntos; formato do mês; vaga de 1 a 50).
    ⚠️ `courtesies_ended_check` confere a data E o motivo SEPARADOS contra a situação final (o
    texto do contrato juntava os dois e deixava uma aberta com só a data: a bateria pegou);
  - `courtesy_grants` (cada mês liberado; PK `(courtesy_id, month)`). ⚠️ O espaço NÃO tem
    permissão: lê-la no papel do espaço dá 42501, como `enrollment_plans`.
- **⚠️ As duas portas** (`courtesy.repository.ts`): o repositório do espaço
  (`DrizzleCourtesyTenantRepository`, `withInstitution`) NÃO filtra por `institution_id`: quem
  filtra é a política (molde do lote 9). O da equipe e do sistema (`DrizzleCourtesyRepository`,
  `withStaff`): a contagem, o ciclo, o Admin e a família. ⚠️ A leitura da família
  (`findOpenFor`) filtra SEMPRE por `institution_id` e pelo e-mail da sessão: é filtro de
  AUTORIZAÇÃO. A posição na vaga (`rank`) é `dense_rank() over (partition by institution_id,
  status order by slot)`, só na `ativa`.
- **Indicar** (`InstitutionCourtesyService.indicate` pelo espaço, `staffIndicate` pela equipe com
  o motivo gravado como entrada da equipe): e-mail e nome pelas réguas do core, instituição em uso
  com `codigo`, código ativo (o link do e-mail é o MAIS ANTIGO), vaga livre (abertas < vagas), um
  aberto por e-mail. A vaga é o menor número livre na transação; duas indicações ao mesmo tempo
  caem no único parcial (`CourtesyConflictError`), a segunda relê e recebe `COURTESY_NO_SLOT`.
  E-mail `institutions-courtesy-invite` depois da transação (idempotência
  `institutions-courtesy-invite:<cortesia>`); falhou: `emailSent: false` e a indicação fica.
- **Identidade do espaço** (`institutionManager`, `auth.ts`): conta ativa, sem sessão de perfil,
  Kids ou computador (e sem suporte nas escritas), com o vínculo `gestao`/`coordenacao` da
  instituição no `x-auth-institutions` (o id da URL sozinho nunca autoriza: 403). As escritas
  conferem o vínculo NA HORA no auth (`GET /auth/internal/institution-links/check`, sujeito
  `account`): `active: false` → 403; auth fora → 502. `familyAccount` devolve também o e-mail
  (`x-auth-user-email` decodificado e normalizado), que acha a indicação.
- **O aceite** (`accept`, `POST /institutions/enrollments/:id/courtesy`; idempotente, nenhuma
  chamada HTTP dentro de transação): a inscrição da conta (cancelada/encerrada → 409), a cortesia
  da instituição DELA para o e-mail da sessão (senão 404 com a frase da família), a instituição
  vendendo (409), prender (`bind`; presa a outra inscrição → `COURTESY_TAKEN`), liberar o mês
  corrente (`grantCourtesy` → `grant-manual` modo `offer`, `sourceId`
  `institution:<inst>:cortesia:<cortesia>:<AAAA-MM>`, `x-delivery-id`
  `institution-courtesy:<cortesia>:<AAAA-MM>` dentro da assinatura), confirmar a inscrição nova pelo
  `confirmWithPlan` com `{source: 'cortesia'}` (perfil e vínculo `aluno` do lote 14) e marcar
  `ativa`. 5xx ou rede na liberação: 502 e a cortesia fica presa (o ciclo termina).
- **Inscrição:** `confirm` (do funil) virou `plan()` + `confirmWithPlan`; o funil nunca manda
  `cortesia` (`isFunnelEnrollmentPlanSource` → 400). `writePlan`: a `cortesia` entra como o
  `plano-existente` (`on conflict do nothing`) e o `pagamento` vence as duas. As opções trazem
  `courtesy: {id, childName}` (só com o código `disponivel`, só para o e-mail da conta).
- **O ciclo** (`InstitutionCourtesyService.runCycle` + `startCourtesyCycle` em
  `application/courtesy-cycle.ts`): 30 s depois do boot e a cada `COURTESY_CYCLE_INTERVAL_MS` (15
  min; `0` desliga; não sobe com `NODE_ENV=test`), uma volta por vez, temporizadores `unref()`, o
  `stop()` espera a volta em voo antes de fechar a conexão. Lock de SESSÃO numa conexão reservada
  (`session-advisory-lock.ts`, cópia do members, chave `1616000000000016`). Passos, cada um no
  próprio `try`: (1) contagem do dia (só quando o `counted_on` mais recente é anterior a hoje:
  inscrições elegíveis em páginas de 500 contas, o members para cada página, `attributeCodePlanPayers`,
  `writeCounts`; falha aborta e fica a de ontem; ⚠️ os ids das contas que pagam vivem só na
  memória e NUNCA vão ao log: o `institutions.courtesy.counted` leva só `{institutions,
  payingFamilies}`); (2) indicações vencidas sem nenhum mês liberado (também a presa cujo aceite
  nunca liberou) → `cancelada` (`prazo`); (3) aceites pendentes (indicada presa) a partir da
  liberação, ou `cancelada` (`inscricao`); (4) liberações `pendente` da renovação de novo, com a
  régua refeita; (5) `courtesyRenewalDecision` nas `ativa`: renovar (uma chamada por mês: a PK, o
  `attempted` da volta e a idempotência do members), avisar no último dia
  (`institutions-courtesy-ending`, uma vez por mês liberado: `ending_notified_at`, zerado a cada mês
  novo) e encerrar depois da validade. Nada é revogado.
  "Contar de novo agora" (`recount`) usa o mesmo lock: ocupado → 409 `COURTESY_COUNT_BUSY`;
  members fora → 502.
- **Consertos da revisão (code-review em high, 29/11/2026):**
  1. o mês `pendente` da renovação só é liberado de novo se a régua ainda deixa renovar HOJE
     (`courtesyNoRenewalReason` no passo 4): parada, instituição, inscrição ou contagem abaixo, ou o
     mês já superado (outro liberado depois, ou o mês que passou), e a linha é DESCARTADA
     (`discardPendingGrant`; se a régua voltar, uma linha nova nasce);
  2. o mês recusado pelo members (409, alguém revogou a matrícula daquele mês no Admin do members):
     o erro `institutions.courtesy.grant_refused` sai UMA vez (quando a linha vira `recusada`) e a
     `ativa` tem a renovação parada pelo SISTEMA (`stopRenewalBySystem`: `renewal_stopped_at` sem
     `renewal_stopped_by`), então segue o caminho do fim com o motivo existente mais próximo,
     `parada` (aviso no último dia, `encerrada` depois da validade). No aceite, a recusa é
     definitiva: 409 `COURTESY_UNAVAILABLE` "Não foi possível liberar a cortesia. Fale com a
     instituição." e a cortesia fecha (`cancelada`, motivo `cancelada`; a vaga volta);
  3. a indicação presa a uma conta cujo aceite nunca liberou um mês (o `OFFER_UNRESOLVED` sem o
     seed, o members fora) vence pelo prazo como a sem conta (`expireInvites`: `granted_month`
     nulo e nenhuma linha `liberada`); as opções e o aceite recusam a vencida (o aceite com
     `COURTESY_UNAVAILABLE` "Esta indicação do plano de cortesia venceu. Fale com … para receber
     uma nova.");
  4. `writeCounts` grava TODAS as instituições (sem o modo `codigo`, zero): quem perde o modo não
     guarda o número antigo, e o dia da contagem avança mesmo sem nenhuma com `codigo`;
  5. a entrada da equipe da indicação pela equipe é gravada DEPOIS da inserção (a recusada, sem
     vaga ou repetida, não deixa entrada; a falha da entrada vai ao log e a indicação fica);
  6. no máximo `COURTESY_GRANTS_PER_CYCLE` (100) liberações por volta (a rota do `grant-manual`
     tem 120/min por principal na borda); o resto fica para a volta seguinte
     (`institutions.courtesy.grants_deferred`). O 429 encerra as liberações da volta e NÃO conta
     tentativa (`markGrant` com `countAttempt: false`): o `grant_failing` (erro) só vem da 3ª
     falha que não é 429.
- **Rotas** (`courtesy.routes.ts`; o token interno e `private, no-store` em todas): equipe
  (`/institutions/admin/institutions/:id/courtesy` GET da equipe; `…/courtesies`,
  `…/courtesies/:courtesyId/cancel|stop` e `…/courtesy/recount` POST só admin) e espaço
  (`/institutions/space/:institutionId/courtesy` GET, `…/courtesies` POST e
  `…/courtesies/:courtesyId/cancel|stop`). A vista do espaço só tem as chaves da
  `InstitutionCourtesyView` (nunca conta, plano ou pagamento; o teste lista as chaves).
- **Erros:** 400 `COURTESY_INVALID`, 409 `COURTESY_NO_SLOT`, `COURTESY_EXISTS`,
  `COURTESY_UNAVAILABLE`, `COURTESY_TAKEN`, `COURTESY_STATE`, `COURTESY_COUNT_BUSY`, 404
  `COURTESY_NOT_FOUND` (frase da família ou "Não encontramos esta cortesia."), sempre com a frase
  do serviço.
- **Env nova:** `KIDS_COMMUNITY_URL` (obrigatória e sem loopback em produção e na staging; fora
  dela, sem a variável, a indicação sai com `emailSent: false` e o aviso de fim espera) e
  `COURTESY_CYCLE_INTERVAL_MS` (padrão 900000, não vai ao painel).
- Testes: `tests/application/institution-courtesy.service.test.ts` (fakes em
  `tests/fakes/in-memory-courtesy.ts`: o banco da cortesia com os únicos, os CHECKs e a FK; a
  trava; o logger que grava), `tests/integration/courtesy-routes.test.ts`, o bloco do lote 16 em
  `tests/unit/gateway-client.test.ts`, `tests/unit/env.test.ts`,
  `tests/unit/message-templates-contract.test.ts` e a bateria `tests/db/isolation.test.ts` (as três
  tabelas nas listas, B não lê nem grava a cortesia de A, a FK composta também na equipe, os únicos,
  os CHECKs, a PK do mês, o fluxo inteiro com contagem, aceite, renovação e fim no SQL de verdade,
  e os consertos da revisão: o prazo da presa, a contagem de todas, descartar, parar pelo sistema
  e o 429): rodada num Postgres 16 descartável em 29/11/2026, 28 de 28; provada por mutação (abrir
  a política das cortesias e dar leitura dos meses ao espaço derruba 4 testes).

## O preço do código na tela Planos (29/11/2026, Famílias e Escolas, lote 15)

Contrato: `docs/familias-e-escolas/contratos/lote-15-planos.md` (seções 7 e 8.5). Sem migration.
- **`POST /institutions/internal/families/code-plan-eligibility`** `{accountId}` (só o funil:
  `requireFunnelConsumer` das internas, token interno; borda
  `institutions-internal-code-plan-eligibility`) → `CodePlanEligibilityView` do core
  (`InstitutionEnrollmentService.codePlanEligibility`). Elegível = ao menos uma inscrição
  `confirmada` ou `aguardando_crianca` (`CODE_PLAN_ELIGIBLE_ENROLLMENT_STATUSES`) numa instituição
  que vende pelo código AGORA (`institutionSellsCodePlan`: `em_uso` e `codigo`). O código
  desativado depois NÃO tira o preço (a situação do código não entra; regra adotada 30).
  Instituições e inscrições em ordem de confirmação (a mais antiga primeiro), cada instituição uma
  vez. Conta fora do formato → 400 `VALIDATION_ERROR`.
- ⚠️ **Filtro de AUTORIZAÇÃO:** `listCodePlanCandidates` lê pelo papel da equipe (`withStaff`)
  SEMPRE com `account_id = <conta>` (teto de 200 linhas); sem ele, o funil veria as inscrições de
  outra conta. A régua da instituição é aplicada no serviço, com a função do core.
- **`InstitutionEnrollmentView.institutionSellsCodePlan`** (obrigatório no core) em toda view da
  inscrição (`enrollmentView`): a Conta e a janela de encerrar a última inscrição elegível leem
  daqui.
- Testes: `tests/application/code-plan-eligibility.test.ts`, o caso "lote 15" em
  `tests/integration/enrollment-routes.test.ts` e o fim de `tests/db/isolation.test.ts` (a consulta
  de A nunca traz a inscrição de B; rodada num Postgres descartável em 29/11/2026: 22 de 22).

## A inscrição da família pelo código (29/11/2026, Famílias e Escolas, lote 14)

Contrato (fonte da verdade): `docs/familias-e-escolas/contratos/lote-14-codigo.md`. Os tipos que
viajam (views, corpos, estados, `enrollmentAuthorization`, `institutionPhrase`) moram em
`@sistemazero/core/institutions`.
- **Banco:** `0003_enrollments` (gerada pelo `db:generate`) e `0004_enrollments_rls` (`--custom`).
  `enrollments` (a inscrição; o espaço da instituição tem `SELECT, INSERT, UPDATE`) e
  `enrollment_plans` (de onde veio o plano; ⚠️ o espaço NÃO tem permissão nenhuma: lê-la no papel
  do espaço dá 42501, também na própria instituição; a política existe por defesa em
  profundidade). FORCE RLS e as duas políticas nas duas. Vocabulário com CHECK gerado das listas do
  core (`sqlList` no `schema.ts`) e os CHECKs de regra (confirmada com perfil, vínculo e data;
  esperando a criança com a data; data de fim só nas finais; nascimento só na pendente da criança
  nova). Únicos parciais: uma inscrição ABERTA por criança (`institution_id, account_id, child_ref`)
  e um `pagamento` por `lead_id` (um pagamento conta para UMA instituição).
- **⚠️ As três portas** (`enrollment.repository.ts`): o espaço da instituição grava a inscrição
  criada pela família e lê os profissionais (`withInstitution`, sem filtro de `institution_id`); a
  família lê as PRÓPRIAS inscrições pelo papel da equipe (`withStaff`) SEMPRE com
  `account_id = <conta>` na consulta: é filtro de AUTORIZAÇÃO, não de isolamento, e sem ele uma
  conta leria a inscrição de outra; o sistema (S2S do funil) confere e confirma por id
  (`withStaff`, grava `enrollments` e `enrollment_plans` na mesma transação). As escritas da
  família (atualizar a pendente, escolher a criança, cancelar, encerrar) passam pelo espaço da
  instituição E filtram pela conta e pelo estado esperado.
- **⚠️ O que a instituição vê (lotes 16 e 19):** só `confirmada` e `encerrada`, e a contagem.
  `aguardando_pagamento` e `cancelada` contariam quem ainda não pagou: ficam fora das rotas do
  espaço. A contagem das famílias pagantes roda no papel da equipe e sai como número
  (`enrollment_plans` com `plan_source = 'pagamento'`).
- **Serviço** `InstitutionEnrollmentService`: `lookupCode` (código desconhecido, desativado ou de
  formato impossível → 404, nem consulta o banco no último caso), `options` (profissionais pelo
  nome curto, sem repetir a conta, só na clínica e na parceira e só com o código `disponivel`),
  `create` (código disponível → versão da autorização → "sou responsável" → ano escolar só na
  escola → profissional só da lista → dono da criança no auth, com o nome VINDO do auth
  (`fullName` do `ownership`), ou nome e nascimento pelas réguas do core → pendente da mesma
  criança é atualizada (200: profissional, ano, autorização e TAMBÉM o código do pedido novo e o
  nome; acerto da revisão: com o código antigo desativado a família nunca mais pagaria; a resposta
  sai da linha relida do banco), confirmada ou esperando a criança → 409 `CHILD_ALREADY_ENROLLED`;
  duas abas caem no único parcial e relêem), `list`, `get`, `chooseChild`, `end` (pendente →
  `cancelada`, com o nascimento apagado; confirmada → encerra o vínculo no auth ANTES, 404 do auth
  segue, 5xx → 502 e nada muda), `check` e `confirm`. O texto da autorização é montado AQUI
  (`enrollmentAuthorization`) com os nomes que o servidor conhece.
- **Confirmar** (idempotente, nenhuma chamada HTTP dentro de transação): cancelada, encerrada, de
  outra conta ou inexistente → `ignorada` (log `institutions.enrollment.confirm_ignored`, sem PII);
  confirmada → `ja_confirmada` (garante a linha do plano); `plano-existente` exige a inscrição
  pagável; sem perfil, `POST /auth/internal/profiles` com `requestId` = id da inscrição (a repetição
  reaproveita o mesmo perfil); vínculo `aluno` (o ano só na escola); transação 5a. ⚠️ Recusa
  DEFINITIVA (→ `aguardando_crianca`, 5b; no `chooseChild`, 400) só é o 4xx com um código CONHECIDO
  do auth (`DEFINITIVE_AUTH_CODES`: `PROFILE_LIMIT_REACHED`, `PROFILE_CREATION_CONFLICT`,
  `PROFILE_AGE_RESTRICTED`, `PROFILE_NOT_FOUND`, `USER_NOT_FOUND`, `USER_NOT_ACTIVE`,
  `VALIDATION_ERROR`); 404 ou 403 sem um deles é da borda (rota que ainda não existe num deploy fora
  de ordem, consumidor fora do `allowedRouteIds`) e vai, com 401, 408, 429 e 5xx, para o 502 (o
  funil repete). Acerto da revisão: antes qualquer 4xx parava a inscrição paga para sempre.
  Cancelada no meio: encerra o vínculo SÓ se este pedido o criou (`created: true`), com
  `orphan_link` no log se o encerrar falhar. `pagamento` vence `plano-existente` na mesma inscrição;
  o mesmo lead em duas inscrições deixa a segunda com `plano-existente` (`writePlan`: `ON CONFLICT
  DO NOTHING` sem alvo cobre os dois únicos, e a troca para `pagamento` roda num ponto de
  salvamento).
- **Identidade** (`interfaces/http/auth.ts`): `familyAccount(headers, { write })` exige
  `x-auth-user-id/-status`, recusa sessão de perfil, aluno do Kids e computador; com `write`,
  também o suporte (a equipe entrando como a família lê, não escreve). `requireFunnelConsumer`:
  as internas exigem `x-consumer-id: funnel` (a borda o re-injeta autenticado) e o token interno
  configurado, conferidos no `onTransform` (antes de validar o corpo).
- **Borda pelo serviço:** `profileOwnership`, `createChildProfile` e `saveStudentLink` no
  `gateway.client.ts` (e no nulo, que dá 502); o consumidor `institutions` alcança as rotas de perfil
  do auth pelo `allowedRouteIds` da borda.
- Testes: `tests/application/institution-enrollment.service.test.ts` (fakes:
  `InMemoryEnrollmentStore` com os CHECKs e os únicos parciais, `beforeCreate` para a corrida de
  duas abas; `FakeInstitutionsGateway` com perfis, teto, `requestId` idempotente, vínculo de aluno e
  `beforeStudentSave` para as corridas da confirmação), `tests/integration/enrollment-routes.test.ts`,
  o bloco do lote 14 em `tests/unit/gateway-client.test.ts` e os casos novos da bateria
  `tests/db/isolation.test.ts` (`STAFF_ONLY_TABLES`, B não lê nem grava a inscrição de A, o espaço não
  lê o plano, os CHECKs e os únicos, o fluxo inteiro, o pagamento que vence, o teto e a instituição
  pausada). Provada por mutação em 29/11/2026: abrir a política das inscrições e dar leitura do plano
  ao espaço derruba 5 testes.

## Pessoas, convites e aceite (28/11/2026, Famílias e Escolas, lote 11)

Contrato (fonte da verdade, combinado com as telas do Admin e da comunidade adulta):
`docs/familias-e-escolas/contratos/lote-11-api.md`. Os tipos moram em
`@sistemazero/core/institutions` (`InstitutionPersonView`, `InvitationPublicView`,
`InvitationAcceptedView`, `INSTITUTION_INVITATION_TTL_DAYS = 14`, `maskInvitationEmail`,
`normalizeInvitationEmail`); as telas importam de lá.
- **Serviço** `InstitutionPeopleService` (`application/institution-people.service.ts`): convidar,
  reenviar, cancelar/retirar (equipe), `publicView` e `accept` (quem foi convidado). Token: 32 bytes
  aleatórios em base64url (43 caracteres), só no link do e-mail; o banco guarda o SHA-256 hex.
  Token de formato impossível nem consulta o banco (404).
- **Banco (migration `0002_invitation_people`, gerada pelo `db:generate`):** colunas
  `accepted_name` (o nome da conta no aceite), `auth_link_id` (o vínculo do auth, encerrado ao
  retirar) e `ended_at`; estado `ended` no CHECK; `invitations_accepted_check` (aceito ou retirado
  sempre com `accepted_at`, `accepted_user_id` e `auth_link_id`) e `invitations_ended_check`
  (`ended_at` só no retirado). O único parcial virou `invitations_open_email_uq`: no máximo um
  convite ABERTO (pendente, mesmo vencido, ou aceito) por e-mail em cada instituição. Sem tabela
  nova: o espaço já tinha `SELECT, INSERT, UPDATE` em `invitations` (vale para as colunas novas).
- **Situações** (`personView`): `pending` no prazo, `expired` (pendente vencido), `active`
  (aceito), `ended` (retirado), `revoked` (cancelado). Na página pública: `valid`, `expired`,
  `used` (aceito), `revoked`, `ended` (a pessoa foi retirada) e `unavailable` (pendente de
  instituição pausada ou encerrada, vencido ou não).
- **Portas:** tudo do lado da equipe passa pelo ESPAÇO da instituição (`withInstitution`,
  `tenantRepositoryFactory`): convite de outra instituição é invisível e dá 404
  `INVITATION_NOT_FOUND`, sem filtro na consulta. Achar o convite pelo token é do próprio serviço
  (`DrizzleInvitationLookupRepository`, `withStaff`, só leitura com o nome e o tipo da
  instituição); o aceite grava depois pelo espaço da instituição.
- **Regras:** papel conferido com `staffRolesFor(kind)` (400 `INSTITUTION_INVALID` com a frase);
  convite pendente (no prazo OU vencido) para o mesmo e-mail → 409 `INVITATION_EXISTS` (vencido:
  a mensagem manda reenviar); pessoa ativa → 409 `PERSON_ALREADY_ACTIVE`; dois convites ao mesmo
  tempo caem no único parcial (`InvitationConflictError` → 409). Reenviar só o pendente (token e
  prazo novos; o antigo para de valer; senão 409 `INVITATION_UNAVAILABLE`). Retirar: encerra o
  vínculo no auth ANTES (404 do auth = já não existe, segue); auth fora do ar → 502
  `UPSTREAM_ERROR` e a pessoa continua ativa. Repetir é idempotente; se um aceite chegar enquanto
  se cancela, o cancelar relê e retira. Cancelar e retirar recebem o ator (`staffActor`) e
  registram `actorId` no log (`institutions.invitation.revoked`, `institutions.person.ended`).
- **Instituição pausada ou encerrada** (`institutionReceivesPeople` do core: só `preparando` e
  `em_uso` recebem): convidar, reenviar e aceitar dão 409 `INSTITUTION_UNAVAILABLE` ("Esta
  instituição não está recebendo pessoas agora."); a consulta pública diz `unavailable`. Quem já
  está ativo continua, e cancelar ou retirar nunca é bloqueado.
- **Vínculo compartilhado:** o auth guarda UM vínculo aberto por conta, instituição e papel; a mesma
  conta pode aceitar dois convites de e-mails diferentes (trocou de e-mail no meio) e os dois
  apontam para o mesmo `auth_link_id`. Retirar só encerra o vínculo quando nenhum outro convite
  aceito da instituição o usa (`otherAcceptedWithLink`); o convite vira `ended` de qualquer jeito.
  Dois retirar ao mesmo tempo dos que dividem: quem marca por último confere de novo e encerra.
  ⚠️ Resto conhecido: aceitar o segundo convite AO MESMO TEMPO em que se retira o primeiro pode
  deixar o segundo aceito com o vínculo encerrado (janela de milissegundos, mesma conta).
- **Aceite** (nenhuma chamada HTTP dentro de transação): lê pelo token, confere estado (aceito
  pela MESMA conta → responde igual sem gravar; usado ou cancelado → 409
  `INVITATION_UNAVAILABLE`), a instituição (409 `INSTITUTION_UNAVAILABLE`), prazo (410
  `INVITATION_EXPIRED`) e e-mail sem diferença de
  maiúsculas (409 `INVITATION_EMAIL_MISMATCH`, a dica do e-mail certo na mensagem); grava o vínculo
  ATIVO no auth (`saveStaffLink`, sujeito `account`); só então `markAccepted` com o token AINDA
  igual e o estado AINDA pendente. Corrida de dois aceites: o segundo não grava (vínculo do auth
  idempotente) e responde como o primeiro se a conta for a mesma. Convite cancelado ou reenviado
  no meio: o vínculo é encerrado SÓ se este aceite o criou (o auth responde 201 e `created: true`;
  200 com `created: false` é o vínculo de outro convite aceito, que fica), com `orphan_link` no log
  se o encerrar falhar, e 409.
  Auth fora do ar → 502 e o convite continua pendente.
- **Conta que aceita** (`inviteeAccount`, `interfaces/http/auth.ts`): `x-auth-user-id/-email/
  -status` sempre exigidos (também no dev local); o e-mail chega URI-encoded quando tem caractere
  fora do ASCII (regra da borda) e é decodificado, depois passa pelo `normalizeInvitationEmail`
  (aparo, minúsculas e NFC) antes de comparar; 403 para sessão de perfil (`x-auth-account-id`),
  suporte (`x-auth-impersonator-id`), Kids (`x-auth-kids-context`) e computador do Marketing.
- **Borda pelo serviço** (`infrastructure/gateways/gateway.client.ts`, molde do referrals):
  consumidor HMAC `institutions` chama `POST /auth/internal/institution-links`, `POST
  …/:id/end` e `POST /messaging/send` (template `institutions-staff-invite`, variáveis
  `instituicao`, `papel` = rótulo do core, `link` = `${COMMUNITY_URL}/convite/instituicao?token=`;
  idempotência `institutions-staff-invite:<convite>:<16 hex do hash>`, uma por token). Rede e tempo
  viram 502/504, nunca exceção. Sem `GATEWAY_URL` ou sem o segredo (só fora de produção), cliente
  nulo: aceite e retirar dão 502, o convite sai com `emailSent: false`. Falha no e-mail nunca
  desfaz o convite. Contrato do template conferido em `tests/unit/message-templates-contract.test.ts`.
- **Env novas:** `GATEWAY_URL`, `INSTITUTIONS_HMAC_SECRET` (≥16, aparado; o MESMO do gateway),
  `COMMUNITY_URL` (obrigatórias em produção, URLs sem loopback) e `S2S_TIMEOUT_MS` (5 s: o aceite
  pode fazer duas chamadas e o gateway espera 15 s).
- Testes: `tests/application/institution-people.service.test.ts` (fakes em
  `tests/fakes/in-memory.ts`: `InMemoryInvitationStore` com as regras do banco e
  `FakeInstitutionsGateway` com o vínculo idempotente e `beforeSave` para corridas),
  `tests/integration/people-routes.test.ts`, `tests/unit/gateway-client.test.ts` e os casos novos
  em `tests/db/isolation.test.ts` (B não acha, renova, aceita nem retira o convite de A; as regras
  novas do banco; o fluxo inteiro num Postgres de verdade; a instituição encerrada).
- Acertos da revisão (28/11/2026, seção no fim do contrato): instituição pausada ou encerrada,
  consulta por POST, estados `ended` e `unavailable`, vínculo compartilhado, trilha e e-mail
  decodificado.

## ⚠️⚠️ Isolamento por instituição NO BANCO (a razão de este serviço existir)

A especificação pede que o próprio banco recuse a leitura de outra instituição. Todos os serviços
migram e rodam com a mesma conexão, e o dono das tabelas ignora as políticas de linha; por isso um
schema à parte, com papéis próprios:

- **Dois papéis sem login e sem posse** (migration `0001_tenant_isolation`, escrita à mão):
  `institutions_tenant` (o espaço de UMA instituição: as políticas filtram por
  `institution_id = nullif(current_setting('app.institution_id', true), '')::uuid`, em USING e WITH
  CHECK; na `institutions`, pelo `id`) e `institutions_staff` (a equipe: `USING (true)`). O usuário
  da aplicação recebe os dois.
- **`ENABLE` + `FORCE ROW LEVEL SECURITY`** em toda tabela: sem um dos dois papéis, o dono (quando
  não é superusuário) não vê nada. ⚠️ Superusuário ignora as políticas: no local, no CI e no
  Railway (o usuário `postgres` é superusuário) o isolamento só vale DENTRO do papel.
- **As duas portas** (`infrastructure/persistence/drizzle/tenant.ts`): `withInstitution(db, id, fn)`
  abre a transação, marca a instituição (`set_config(..., true)`) e entra no papel do espaço
  (`SET LOCAL ROLE`); `withStaff(db, fn)` entra no papel da equipe. Os dois são locais à transação:
  o pool nunca fica preso numa instituição. Nenhuma chamada HTTP dentro delas. ⚠️ Repositório novo
  usa uma das duas, nunca o `db` direto.
- O repositório do espaço (`DrizzleTenantInstitutionRepository`) **não filtra por
  `institution_id`** de propósito: quem filtra é a política. Um filtro na consulta esconderia uma
  política furada.
- **Permissões:** a equipe ganha leitura e escrita em toda tabela nova do schema
  (`ALTER DEFAULT PRIVILEGES`); o espaço da instituição NÃO ganha nada automático (cada tabela nova
  diz o que ele pode: esquecer dá "permission denied", nunca vazamento). Hoje o espaço lê tudo o
  que é dele e só grava convites (inserir, renovar, cancelar, aceitar e retirar).
- **Tabela nova:** `db:generate` para a tabela e, em seguida, `db:generate --custom` com o
  `ENABLE`/`FORCE`, as duas políticas e o `GRANT` do espaço. O primeiro teste da bateria confere
  `pg_class` e `pg_policies` de TODAS as tabelas do schema e reprova a que faltar (atualize também
  a lista `TABLES` dele).
- Os papéis são do servidor inteiro (não do banco): a migration os cria só se faltarem e tolera a
  corrida de dois bancos migrando juntos.

## Rotas (todas pelo gateway; módulo opcional `institutions-routes.ts` lá)

Prefixo `/institutions/admin/institutions`. Defesa em profundidade: `x-internal-token`
(`INTERNAL_API_TOKEN`) e os cabeçalhos `X-Auth-User-*` (fail-closed, `requireTeam`).
- `GET ''` (`?kind=`) e `GET /:id` (com códigos, convites pendentes e as 20 últimas entradas da
  equipe): equipe.
- `POST ''` `{kind, name, contractModes, document?}`, `PATCH /:id` `{name?, status?,
  contractModes?}`, `POST /:id/codes` `{code?}` (sem código, propõe um pelo nome): admin.
- `POST /:id/entries` `{reason}` (10 a 500 caracteres): equipe. A equipe registra que entrou no
  espaço da instituição.
- Lote 11: `GET /:id/people` (equipe), `POST /:id/invitations` `{email, role}` (201),
  `POST /:id/invitations/:invitationId/resend` e `/revoke` (admin).
- Quem foi convidado (prefixo `/institutions/invitations`, `private, no-store`, só o token interno):
  `POST /lookup` `{token}` (pública na borda; o token vai no corpo porque o log de acesso grava o
  caminho, e a antiga `GET /:token` não existe mais) e `POST /accept` `{token}` (JWT de conta
  ativa na borda, com `audit: {}`).
- Lote 14 (prefixo `/institutions`, `private, no-store`, o token interno em todas):
  `POST /codes/lookup` `{code}` (pública na borda) e `POST /internal/codes/lookup` (funil); da família
  (JWT de conta ativa): `GET /enrollments/options?code=`, `POST /enrollments` (201 criada, 200
  pendente atualizada), `GET /enrollments`, `GET /enrollments/:id`, `POST /enrollments/:id/child`
  `{profileId}` e `POST /enrollments/:id/end`; do funil (HMAC `funnel`): `POST
  /internal/enrollments/check` e `/confirm` e, desde o lote 15, `POST
  /internal/families/code-plan-eligibility`. Erros: 404 `INSTITUTION_CODE_NOT_FOUND` e
  `ENROLLMENT_NOT_FOUND`, 409 `INSTITUTION_CODE_UNAVAILABLE`, `AUTHORIZATION_CHANGED`,
  `CHILD_ALREADY_ENROLLED` e `ENROLLMENT_UNAVAILABLE`, 400 `ENROLLMENT_INVALID` (a frase da regra)
  e `VALIDATION_ERROR` (corpo do funil fora do contrato), 502 `UPSTREAM_ERROR`, 403 `FORBIDDEN`.
- Erros: 400 `VALIDATION_ERROR` (envelope fixo) ou `INSTITUTION_INVALID` (frase da regra), 404
  `INSTITUTION_NOT_FOUND`, 409 `INSTITUTION_CODE_TAKEN`; dos convites: 404 `INVITATION_NOT_FOUND`,
  409 `INVITATION_EXISTS`, `PERSON_ALREADY_ACTIVE`, `INVITATION_UNAVAILABLE`,
  `INVITATION_EMAIL_MISMATCH` e `INSTITUTION_UNAVAILABLE`, 410 `INVITATION_EXPIRED`, 403
  `FORBIDDEN` (sessão que não aceita) e 502 `UPSTREAM_ERROR` (o auth pela borda).
- `/healthz`, `/readyz` (select 1) e `/metrics` (só existe com `METRICS_TOKEN`).

## Regras de negócio deste lote

- A **grade** (a escola paga a sala de aula) só existe na escola: `contractModesFor` no core e o
  CHECK `institutions_grade_only_school_check` no banco.
- **Código** da instituição (o que a família digita): maiúsculas, números e hífen, 4 a 32, sem
  hífen nas pontas nem repetido, único na plataforma (`normalizeInstitutionCode`).
- **CNPJ** opcional, guardado sem pontuação e com os verificadores conferidos; aceita o CNPJ
  alfanumérico da Receita (desde julho de 2026), por isso o CHECK é `^[0-9A-Z]{12}[0-9]{2}$`.
- **Convite:** o token só existe no e-mail; o banco guarda o SHA-256 (hex). Um pendente por e-mail
  em cada instituição.
- **Entrada da equipe** no espaço sempre com motivo (CHECK de 10 caracteres no banco).

## Comandos (de dentro de `packages/institutions`)

`bun run dev|start` · `typecheck` (no CI) · `test` (sandbox off) · `db:generate|db:migrate` ·
`check|check:fix`. Bateria de isolamento: `INSTITUTIONS_TEST_DATABASE_URL` apontando para um banco
DESCARTÁVEL cujo nome começa com `institutions_` (o teste recusa outro nome); sem a variável, ela se
pula calada (pulado não prova o SQL); no CI o passo leva `INSTITUTIONS_TEST_DATABASE_REQUIRED=1`,
e aí a falta da URL reprova.

## Testes

`tests/unit` (env, journal), `tests/application` (serviço com o repositório em memória),
`tests/integration` (Elysia por `app.handle`: token, papéis, envelope, 404/409, métricas) e
`tests/db/isolation.test.ts` (a bateria: FORCE e políticas em todas as tabelas, papéis sem login e
sem BYPASSRLS, B não lê nem grava A em nenhuma tabela, papel sem instituição marcada não vê nada na
mesma conexão, papel qualquer sem política não vê nada, equipe vê tudo). Provada por mutação:
abrir a política dos convites (`USING (true)`) derruba 5 testes. ⚠️ `expect(...).rejects` não
funciona com o query builder do drizzle: use try/catch (`sqlState` do teste).

## Deploy (Railway)

⚠️ `.railway/staging-services/institutions.json`, NUNCA `.railway/services/` (essa pasta é a lista
de PRODUÇÃO do `railway.ts`, e a produção não tem o serviço nem as variáveis). Dockerfile com
contexto na raiz, preDeploy `db:migrate`, healthcheck `/readyz`. Serviço criado na staging do
Railway em 28/11/2026 (`3c791a84-6eff-49a1-b282-8953447eab9b`, região us-west2, branch `staging`),
com `RAILWAY_INSTITUTIONS_SERVICE_ID` no GitHub para o CI fazer o deploy. Variáveis no painel (a
lista de `.railway/variables.ts` precisa ser IGUAL à do painel): `NODE_ENV=production`,
`APP_ENV=staging`, `PORT=3016`, `DATABASE_URL` (referência ao Postgres), `INTERNAL_API_TOKEN` (=
`INSTITUTIONS_INTERNAL_TOKEN` do gateway; os dois lados aparam) e `METRICS_TOKEN`; desde o lote 11
também `GATEWAY_URL` (`http://api-gateway.railway.internal:3000`, como o referrals),
`INSTITUTIONS_HMAC_SECRET` (= `INSTITUTIONS_HMAC_SECRET` do gateway) e `COMMUNITY_URL` (a comunidade
adulta do staging), e desde o lote 16 `KIDS_COMMUNITY_URL` (o Kids do staging), que o boot de
produção exige. `SENTRY_DSN`
é opcional e ainda não existe: ao criar no painel, entra também na lista. No gateway da staging:
`INSTITUTIONS_URL=http://institutions.railway.internal:3016` e `INSTITUTIONS_INTERNAL_TOKEN` (fora
de `PROD_REQUIRED_SECRETS`; URL ausente, inválida ou loopback, ou token curto, desligam só estas
rotas, a borda nunca cai). A migration `0001` CRIA os papéis no servidor do banco: o usuário do
`DATABASE_URL` precisa poder criar papel (no Railway é o `postgres`, superusuário). Produção quando
a dona decidir.

## Contratos dos testes na integração LG07 (29/11/2026)

A fixture de isolamento de updatePending deve usar PendingEnrollmentPatch completo, inclusive
codeId e childName. Use o código real da inscrição semeada; manter as recusas entre instituições
e entre contas e a conferência da criança intacta. Listas heterogêneas de cabeçalhos de identidade
recebem Record<string, string>[] explícito, sem cast que esconda undefined. Correção só dos testes,
sem alterar contratos, autorização ou políticas SQL. Typecheck e provas com Postgres descartável
rodam exclusivamente no GitHub Actions; não executar localmente.

## Tipos do lote 16 na integração LG07 (29/11/2026)

uniqueConstraintName declara cause?: unknown no objeto examinado, como a caminhada já fazia
em runtime. Cabeçalhos heterogêneos recusados em courtesy-routes usam Record<string, string>[]
explícito; manter todas as recusas do vínculo/perfil/Kids/computador. Ajustes de tipos somente,
sem mudança de autorização, SQL ou ordem das operações. Verificação no GitHub com Postgres
descartável, sem processos pesados locais.

### Revisões 001/008 — fontes duráveis e autorização nominal (29/11/2026)

Convites e matrículas reservam `identity_intents` na transação canônica ANTES da RPC. O ciclo é preparo Auth sem autoridade → confirmação canônica sob lock → ativação Auth versionada. Aceite, confirmação e repetição só respondem sucesso após o recibo da versão ativa; GET/lista sincronizam pendências e falham explicitamente quando a entrega ainda não ocorreu. Retirada/reenvio/alteração de inscrição persistem o tombstone junto da fonte; não compensar só por `authLinkId` e não usar retry que existe apenas em memória.

`InstitutionIdentityService` coordena; `DrizzleIdentityIntentRepository` confirma a fonte, registra decisões e avança a versão atomicamente. O reconciliador retoma após reinício, com backoff persistido, `last_status`, `attempts`, `next_attempt_at` e lock de sessão entre réplicas. `IDENTITY_SYNC_INTERVAL_MS=30000` por padrão; zero é proibido em produção. Falha externa deixa estado pendente observável e retomável, sem desfazer a retirada. Nenhuma RPC dentro de transação. Retirar uma fonte preserva outras fontes válidas do agregado.

A escolha de criança em `/enrollments/:id/child` tem duas ações: `{profileId,preview:true}` retorna a autorização nominal atual com contexto; a confirmação envia `{profileId,authorizationVersion,authorizationContext,responsible:true}`. O contexto se prende à matrícula/conta/perfil/termos atuais, e o servidor recomputa antes de aceitar. `enrollment_authorization_decisions` é append-only (responsável, criança, versão, texto, data); a autorização de outra criança nunca é reatribuída. A família precisa aceitar outra vez quando o contexto muda.

Migrações 0012/0013 adicionam fila/histórico com FORCE RLS e reconstrução apenas das fontes aceitas/confirmadas e encerradas conhecidas. Coordenar com Auth 0029/0030 e Gateway novo; convites pendentes não viram autoridade. Provas SQL: `INSTITUTIONS_TEST_DATABASE_URL=<institutions_* isolado> INSTITUTIONS_TEST_DATABASE_REQUIRED=1 bun test tests/db/isolation.test.ts`.

Um `PROFILE_NOT_FOUND` tipado durante preparo OU ativação é terminal para essa fonte: confirma tombstone, retorna matrícula para `aguardando_crianca` se já estava confirmada, limpa o perfil/vínculo/consentimento social e preserva plano/histórico. A família escolhe e autoriza outra vez. `USER_NOT_FOUND` encerra a fonte da equipe. Erro genérico/404 de deploy e conta apenas inativa continuam pendências transitórias, sem retirada definitiva. Retratos são relidos depois de sincronizar: nunca devolver confirmação antiga após recuperação terminal.

O cutover 0013 confere as frases nominais conhecidas da versão legada. Uma troca Ana→Bia com texto antigo recebe tombstone e volta à escolha; a decisão legada guarda texto/data/ator com `profile_id` nulo. Autorizações nominais comprováveis continuam confirmadas. A prova SQL executa os arquivos reais 0012/0013 sobre casos inválido e válido, numa transação revertida.
