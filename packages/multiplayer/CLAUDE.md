# CLAUDE.md: @sistemazero/multiplayer

Serviço de salas das partidas (porta 3019). Visão geral e deploy no [README](README.md); plano em
`docs/superpowers/plans/2026-11-29-multiplayer-completo.md` (ordem revisada em 07/12/2026).

## Armadilhas

- **Nome de quem convidou (MP-47, 29/12/2026):** o direito que o Members responde pode trazer
  `inviterFirstName` (só com a fonte `invite`). O cartão do responsável (`GuardianRoomsService`)
  repassa; o Admin (`AdminRoomsService.roomRights`) passa por `staffHostingRightsOf` e o contrato
  `AdminRoomRightsSchema.current` é o `StaffHostingRightsSchema`, que recusa o nome. Deploy: o
  serviço de salas e o Família antes do Members (o contrato estrito antigo recusaria o campo novo e o
  cartão ficaria sem prazo até o deploy).

- **Os limites moram no banco, não no código.** Três salas por autor TIPADO (`author_room_slots`,
  chave `(author_audience, profile_id, slot)`, slots 1 a 3; MP-09 do Passo 2, migration 0030: o
  adulto `adult` e o perfil infantil `kids` com o mesmo UUID são dois autores; o escopo da
  transação leva `authorAudience`, use `roomAuthorScope(sala, anfitriões)`), uma sala por anfitrião (`host_room_leases`, chave primária do anfitrião) e quatro lugares
  por sala (índice único dos participantes ativos). Nunca contar e depois inserir.
- **Ordem dos locks.** `withRoomTransaction` toma o lock consultivo do AUTOR e depois o de cada
  anfitrião do escopo, em ordem de id, e trava as linhas de sala em ordem de id (`lockRoom`). Nunca
  tome os locks de dois autores na mesma transação: a sala vencida de outro autor sai na transação
  própria (`closeIfAbandoned`), antes. Uma sala fora do escopo (autor ou anfitrião) volta `null`.
- **O escopo lido sem trava envelhece.** A vez de anfitrião pode passar (`transferHost`) entre a
  leitura do escopo e as travas: a sala sai do escopo lido e `lockRoom` volta `null` sem ela ter
  sumido. Transação de uma sala que já existe usa `withCurrentRoomScope` (relê e repete com o
  anfitrião novo). Antes, a posse renovada no meio da troca voltava "perdida" e a sala acabava
  (`lease-lost`) com quem ficou: `docs/qa/multiplayer/TURTLE-WEBKIT-20261231.md`.
- **Por padrão, quem espera a trava desiste em 1,5 s (`lock_timeout`); quem segura pode levar até 5 s por
  comando (`statement_timeout`).** Toda escrita da sala viva (diário a cada tick com efeito,
  checkpoint, posse a cada 3 s, lugares) toma as MESMAS travas do autor e do anfitrião que o
  `close` e a criação. Uma escrita que demora no banco (na staging de 30/12, escritas de 1 a 5 s no
  Postgres compartilhado) faz quem espera receber 55P03: posse, diário e checkpoint repetem sozinhos;
  o `close` vira 503. Desde 30/12 o 55P03 registra quem segurava (`room.lock_holder`: estado da
  sessão, `wait_event`, idade da transação, comando sem valores; `watchRoomLockTimeouts`) e todo
  registro de erro leva `sqlstate`/`dbMessage` (`errorLogFields`, sem valores entre aspas). Recibo:
  `docs/qa/multiplayer/MP-23-LOCK-TIMEOUT-20261230.md`.
- **Experimento de 31/12 somente com `APP_ENV=staging`.** A primeira espera pela trava do autor em
  `RoomRuntimeStore.renew` admite até 3,5 s. O banco aguardava `WalSync` ou `WALWrite` no commit
  da transação anterior. A trava do anfitrião, a releitura após troca de anfitrião, o diário,
  os pedidos da tela e produção continuam com 1,5 s. A posse de 10 s e a geração não mudam.
  O diário e o ponteiro de checkpoint da mesma sala esperam as gravações internas anteriores
  fora do pool. A renovação entra de imediato. Cada transação relê a sala sob as travas e só
  confirma o lote depois do commit. A fila local não coordena processos diferentes nem cobre R2.
  Conferir `tests/db/room-owner.test.ts`, `tests/db/room-recovery.test.ts`,
  `room.lease_renew_failed`, `room.journal_failed`, `room.checkpoint_failed` e `room.lock_holder`.
- **Gatilhos de guarda (migration 0002, `--custom`).** O vínculo da publicação na sala é imutável,
  sala fechada não muda, troca de processo exige geração nova, só transições válidas de estado
  (`reserved` → `lobby`/`draining`/`closed`, …), posições duráveis e versões de direito não voltam.
  O diário (`room_commands`, `room_checkpoints`, `room_input_batches`, `room_events`,
  `upgrade_ticket_uses`) é só de inserção e confere a geração atual da sala.
- **Migrações.** Só pelo `db:generate` oficial (as custom com `--custom`), com `MP_DATABASE_URL`
  definida (para gerar, qualquer URL serve; não conecta). O `migrate.ts` próprio confere a ordem do
  journal e o HASH de cada migration já aplicada em `drizzle.multiplayer_migrations`: mudar o corpo
  de uma migration aplicada trava o deploy. Nunca escrever `when` à mão.
- **Queda solta o movimento (MP-39 a 43, lote E do passo 3).** O controle grava a velocidade no
  kernel e a física a conserva até o próximo controle. Na queda sem consentimento (`onLeave`), a
  sala chama `RoomAuthority.releaseMovement(vaga)`: o último movimento da vaga (canal de movimento,
  `multiplayerActionChannel`) com todos os valores zero, sequência acima de tudo o que a vaga
  mandou, no próximo quadro (vai ao diário como qualquer entrada). Sem isso, a soltura da seta que
  ia no socket morto se perdia e o personagem corria sozinho a queda inteira (no ensaio Python,
  18 s fora da tela). Na volta, o host reenvia a intenção que ainda vale. O pacote local faz o
  mesmo desde o lote F (`Sala.soltar_movimento` no `sala.py`, chamado pelo `servidor_da_sala.py` na
  queda sem `mp.leave`), e a paridade (`multiplayer-python/scripts/paridade.ts`) compara as duas.
- **Reserva de lugar com prazo.** `reserved` exige `reservation_id` e `reservation_until`; vencida,
  a pessoa sai (`left`) e o lugar volta. Quem já joga (`connected`) pode ter uma reserva de troca de
  conexão; vencida, só a reserva some, nunca o jogador. Novo ocupante avança a época do lugar.
- **Sala só reservada vence em 30 s** sem processo dono: fecha na criação seguinte do mesmo autor,
  na criação do mesmo anfitrião ou na varredura (5 s). Uma sala que falha na varredura não para as
  outras.
- **Sala sem anfitrião (5.5, `rooms.hostless_since`).** Quem hospeda saiu e ninguém conectado pode
  receber a vez: a sala grava o começo (`markHostless`, só o processo dono, só para o anfitrião
  atual, valor exato lido na hora da gravação) e fecha 60 s depois. Enquanto isso, `reserveSeat`
  recusa gente nova com `INVITE_INVALID` (quem só reservou e nunca conectou conta como novo); quem
  joga, quem caiu e quem hospedava voltam. A drenagem espera a fila e grava o estado pendente.
- **Reconferência com prova (5.5b, migration 0014).** A SALA não depende de sessão: o Members
  confere no Auth a condição do autor (`/auth/internal/multiplayer/subject-standing`: conta ativa e
  sem exclusão; na criança, perfil ativo e guarda). Sair da conta ou outra criança entrar no mesmo
  tablet não fecham a sala dos outros. Cada LUGAR vale pela sessão de quem o ocupa: a borda injeta a
  sessão própria (`x-auth-regular-session-id` do adulto, `x-auth-kids-session-id` do estudante), o
  ator a traz em `session` com a conta dona dela, e cada reserva grava em
  `room_participants.session_*`; o Members a prova no Auth (`own-regular-session` ou
  `learner-storage`). Lugar sem sessão nega; negação isolada é perguntada de novo após 500 ms.
- **Aviso imediato (5.5c, `core/multiplayer/profile-revocation`).** O Members (chaves dos pais,
  matrícula revogada ou vencida pelo `onToolOwnershipInvalidated`) e o Auth (conta suspensa ou
  bloqueada, perfil arquivado, guarda retirada) mandam `POST /internal/v1/revocations` com o token
  próprio `MP_REVOCATION_TOKEN` (nunca o interno entre os nós). O `RevocationService` acha as
  salas abertas da conta ou com lugar das pessoas (pela sessão gravada) e manda o nó dono
  reconferir já (`/internal/v1/rooms/:id/recheck` → `recheckNow` → `RightsWatch.demand`). O aviso
  não tira ninguém: a regra de sempre decide. Falha do aviso só registra; a reconferência
  periódica continua valendo. Sala da equipe (sem prazo nem reconferência) não reconfere.
  5.5d: sair da conta (`session_ended`) e a exclusão pelo Admin (`account_removed`). 5.5e: a
  confirmação da remoção adulta V2 (`account_removed`) e a senha trocada ou redefinida
  (`session_ended`: as quatro rotas derrubam todas as sessões). O Members pergunta a condição da
  conta no Auth também na abertura e na entrada fora da sessão de estudo (adulto e prévia da
  equipe, sempre pela conta adulta), junto com a regra do editor: o token da borda segue válido
  até 15 min depois do bloqueio; a sessão de estudo a borda já confere no Auth a cada pedido.
- **Publicação retirada (MP-25, `core/multiplayer/publication-withdrawal`).** O Hub avisa
  (`POST /internal/v1/publication-withdrawals`, o MESMO token `MP_REVOCATION_TOKEN`) quando um
  post de vitrine com `playId` sai do ar: a moderação esconde, recusa ou apaga, ou a família tira do
  Mural (`GeneralModerationService` e `ShowcaseService.retirarPelaFamilia`, depois da mudança
  gravada; nunca trava quem mudou o post). `PublicationWithdrawalService` acha as salas abertas da
  publicação e manda o nó dono conferir já (`/internal/v1/rooms/:id/publication-check` →
  `checkPublicationNow`). A sala pergunta à fonte de sempre (`PublicationVisibility`, a
  `PublicationOriginSource`: o Members pergunta ao Hub; post visível, do mesmo autor e da mesma
  conta): retirada fecha com `publication-withdrawn` e `PUBLICATION_HIDDEN` na tela; sem resposta,
  tenta de novo a cada 2 s (nunca vira visível nem retirada). A reconferência periódica dos
  direitos (`RoomRightsService.recheck`) e a da retomada também conferem a publicação primeiro.
  A medida `mp_notice_close_ms` vai do aviso imediato (revogação ou retirada) ao fechamento que
  ele causou (sala ou lugar); os testes de ponta a ponta exigem menos de 15 s.
- **Retenção do diário (6.5b, migration 0015).** Só com armazenamento que lista por prefixo (R2 ou
  diretório local). (1) Sala ABERTA: o nó dono compacta logo depois de cada checkpoint
  (`afterCheckpoint` → `compactRoom`): ficam os dois checkpoints mais novos (a retomada usa só o
  mais novo; o segundo é folga contra corrida, não volta automática) e saem os mais antigos e os
  lotes que terminam até o segundo, a linha antes do objeto. Os comandos ficam (deduplicação). (2)
  A cada 10 min, a varredura compacta as abertas mais lotadas (rede de segurança) e limpa as
  FECHADAS há mais de 24 h sem denúncia aberta: linhas do diário e todos os objetos de
  `rooms/{id}/` (inclusive órfãos e a cópia das regras), registro em `room_journal_purges` (a sala
  fechada não muda, por gatilho). Prazo de 2 min por volta, 8 apagamentos por vez, sala que falha
  espera 1 h. Tudo idempotente entre réplicas. A troca de anfitrião
  apaga o estado na mesma transação, a volta de quem hospedava também, e a sala retomada continua o
  prazo pelo começo gravado. Erro na gravação: a limpeza tenta de novo a cada segundo.
- **Outra família (5.3b, migrations 0016 e 0017).** A criança de OUTRA conta (só na sessão de
  estudante) pede só com apelido público: quem hospeda vê o apelido (`display_label`) e
  `otherFamily`, nunca o nome da sessão. Sem apelido, `SPACE_FORBIDDEN` com `reason:
  'public_nickname_required'`; adulto de outra conta, `reason: 'other_family_adult'` (convidado
  adulto não existe). O pedido nasce `guardian_pending` (quem hospeda não vê nem decide) e o
  responsável DAQUELA criança aprova (vira `pending`, `guardian_via = 'guardian'`) ou recusa,
  pelas rotas `/v1/guardian/*`; o prazo é o mesmo do pedido. Quem decide: a conta adulta na
  própria sessão regular, conferida como responsável vigente pelo Members
  (`MembersPlayPeople` → `/members/internal/multiplayer/play-people`, o token da
  `hosting-decision`; o Members pergunta o `subject-standing` da criança ao Auth). Responsável
  de outra criança recebe o mesmo que nada existir. Sem a regra do Members (`MP_HOSTING_POLICY`
  da construção), outra família fica indisponível.
- **Vínculo de confiança (`trusted_play_links`, 5.3b).** O responsável da criança A marca, ao
  aprovar um pedido (`trust`), quem hospedava (B) como criança amiga; os próximos pedidos de A
  para as salas de B nascem `pending` (`guardian_via = 'trusted_link'`). Vale só nesse sentido.
  Desfazer: os pedidos que ele pulou e ainda esperam voltam a `guardian_pending`, o aviso da 5.5c
  manda reconferir os lugares de A na hora, e o lugar aprovado só pelo vínculo desfeito sai
  (`seatStanding` = `removed`, `admitted` = falso). A trava `mp.trust:<criança>` serializa o
  pedido e o desfazer. A 0016 tirou a `trusted_play_links` da fundação (modelo de token, sem uso).
- **Convidado gratuito (5.4, migration 0018).** A borda o identifica pela sessão de convidado
  (`x-auth-guest-session-id`, com `x-auth-account-id` = o responsável que o criou e
  `x-auth-profile-name` = o apelido montado): `actor.session.kind = 'guest'`, sessão delegada.
  Pede SEMPRE como criança de outra família (nasce `guardian_pending`, `participant_audience =
  'guest'`; vale o vínculo de confiança), mesmo quando o responsável é da família da sala; quem
  hospeda vê o apelido do token, conferido na forma exata (`parseSponsoredGuestNickname`; fora
  dela, `public_nickname_required`). O Members decide o `participate` dele (perfil vivo e sessão de
  convidado; sem licença nem chave dos pais) e o lugar grava `session_kind = 'guest'`. Nunca
  hospeda: `MembersHostingPolicy.authorizeRoom` recusa sem perguntar, a construção recusa a sessão
  delegada e `transferHost` pula o lugar de convidado. Apagar o convidado (Auth) manda o aviso
  `profile_archived` pelo convidado e a reconferência do lugar o tira.
- **Telas da criança (MP-45, migration 0020).** `POST /v1/admissions/:id/cancel`: quem pediu
  cancela o próprio pedido que ainda espera (`cancelled`; o já decidido volta como está; de outra
  pessoa, `INVITE_INVALID`). `GET /v1/rooms/:id/roster`: os lugares para quem TEM lugar (número,
  rótulo, quem abriu, você), com nomes só para a família da sala (`rooms.host_label`, gravado na
  criação pela sessão, e os rótulos dos pedidos) e apelidos públicos (`PlayPeople`) para quem é de
  fora ou convidado; sem a fonte dos apelidos, indisponível. Reações (`mp.react` → `mp.reaction`,
  `@sistemazero/core/multiplayer/reactions`): seis prontas, uma a cada 2 s por PESSOA (o mapa
  `#lastReaction` sobrevive à troca de conexão), repassadas a todos com o lugar; não passam pelo
  kernel nem pelo diário. Rotas novas também em `ROOMS_HTTP_ROUTES` (o roteador do Colyseus).
- **A sala do jogo de outro autor e o adulto de outra família (MP-45/MP-46, 28/12/2026, migrations
  0032 e 0033).** A origem `publication` também abre para quem NÃO é o autor, no mesmo público, desde
  que o post esteja visível no Mural (`PublicationOriginSource`; o vínculo continua sendo o do autor:
  crédito, as três salas DELE e a reconferência da publicação, que fecha a sala com
  `publication-withdrawn` → desfecho `withdrawn` no Core). `rooms.opener_account_id` +
  `opener_profile_id` guardam quem abriu (da sessão; os dois nulos quando o próprio autor abriu;
  `rooms_opener_shape` e a guarda imutável da 0033). A `MembersHostingPolicy` pergunta o `host` pela
  identidade de QUEM ABRE (a regra do editor, a chave "Abrir salas de jogo" e o tempo do dia dela);
  o lugar dela entra como o do autor (`HostOrTeamSeats`, `SeatPolicyRoom.opener`) e é reconferido
  pelo direito de hospedar dela (`RoomRightsService.recheckSeat` → `authorizeContinuation` com
  `opener`). A família da sala passa a ser a de quem abriu (`roomFamilyAccountOf`). O `roster` da
  sala de outro autor traz `credit` (o apelido público do autor; `null` sem apelido). O ADULTO de
  outra família pede pelo convite na própria sessão regular (`assertAdultMayAsk`): na sala de criança,
  só o responsável (`PlayPeople.isGuardian`) de uma criança com pedido aprovado ou lugar na sala;
  sem isso, `other_family_adult` como antes. O pedido nasce `pending` (espera quem abriu) com
  `guardian_via = 'guardian'` dele mesmo e o rótulo é só o primeiro nome (`actorFirstName`; sem nome,
  `public_nickname_required`). Provas: `tests/db/mp45-46-adulto-e-outro-autor.test.ts`.
  ⚠️ Na sessão regular do adulto a borda NÃO injeta `x-auth-profile-name` (só na sessão de perfil e
  na do convidado): o nome vem de `x-auth-user-name` (`actor.accountName`, lido em
  `interfaces/http/identity.ts`, fora do `edge` do Members). Antes de 30/12/2026 o serviço só lia o
  primeiro, e todo pedido de adulto de outra família era recusado por falta de nome (visto ao
  montar o ensaio do Família; `tests/unit/http-api.test.ts`, e o ensaio passa com o conserto). Teste
  com ator montado à mão precisa dos cabeçalhos que a borda manda de verdade.
- **Supervisão do responsável (MP-47, `application/supervision/guardian-rooms.service.ts`).** As
  rotas `/v1/guardian/children/:id/rooms[/:roomId/close|remove]` moram em
  `interfaces/http/supervision-api.ts` (montada antes do `createHttpApi`) e entram no roteador do
  Colyseus por `SUPERVISION_HTTP_ROUTES` (o `SERVED_HTTP_ROUTES` soma as duas listas). Só a conta
  adulta na sessão regular própria, responsável vigente da criança (`PlayPeople.isGuardian`); os
  outros recebem `INVITE_INVALID` (o mesmo que nada existir). Encerrar fecha com
  `guardian-closed`; tirar bloqueia a criança naquela sala (`room_blocks`, `blocked_by_profile_id` =
  a conta do responsável) e revoga os pedidos dela ali. Se ela tinha a vez de anfitriã, a sala
  aberta passa a vez em `AuthoritativeRoom.remove` (também com ela caída).
- **Admin (MP-48, `application/admin/admin-rooms.service.ts`).** `/v1/admin/rooms|reports|usage`
  e as ações com motivo (`moderation_decisions`, só inserção). A busca chega pronta do BFF do
  Admin: `code`, `title` e `people` (ids achados no Auth), em OU; o Uso tira `excludeAccountIds`.
  `rooms.title` é o nome do projeto conferido na criação (`ResolvedRoomOrigin.title`), só exibição.
  28/12/2026: `status=closed` lista as encerradas dos últimos 30 dias (ordem e cursor pelo
  `closed_at`) com o `close_reason` cru (a tela escreve a causa); `origin` filtra pela origem do
  jogo (a fila das publicações); `GET /v1/admin/rooms/:id/rights` devolve o direito gravado na sala
  e o que o Members resolve agora (`HostingRightsReader` → `MembersHostingRights`, rota privada
  `HOSTING_RIGHTS_PATH` com o `MP_MEMBERS_HOSTING_TOKEN`). A sala da turma e a prévia da equipe não
  perguntam. O cartão do responsável (`GuardianRoomsService.view`) leva o mesmo direito
  (`rights`), perguntado só DEPOIS da guarda conferida; o Members fora dá `null`.
- **Capacidade global e custo (MP-54, migration 0027).** `CapacityPolicy.admit` decide só se uma
  sala NOVA cabe, na transação da criação, sob a trava `mp.capacity` (sempre DEPOIS das do autor e
  dos anfitriões) e com a contagem no banco (`capacityOpenRooms`: todas as contas, a reservada
  vencida não conta). Causas: `node-draining`, `global-rooms`, `node-rooms`, `node-memory`. A
  recusa responde 503 `CAPACITY_REACHED` com `retry-after` e o marcador
  `x-sz-planned-pause: multiplayer-capacity` (a borda não abre o disjuntor). Nada fecha sala por
  capacidade nem por orçamento. Teto: 70% do certificado da MP-58 (`CERTIFIED_CAPACITY`, no código);
  sem certificado, 21; `MP_MAX_ACTIVE_ROOMS` só baixa. Métricas com rótulos fechados em
  `GET /internal/v1/metrics` (nunca id como rótulo); consumo por hora em `capacity_usage_hourly`;
  painel em `GET /v1/admin/capacity`. Tudo em `docs/operacao/multiplayer/capacidade-e-custos.md`.
  Teste novo de `RoomService` usa `testCapacity()` (`tests/helpers/room-service.ts`); o de
  capacidade usa banco isolado (a contagem é global).
- ⚠️ **O estado em deltas (MP-58, 29/12/2026, protocolo 2).** A quem pediu o protocolo 2, a sala
  manda o delta do estado sobre a ÚLTIMA entrega daquela conexão (`mp.delta`,
  `@sistemazero/core/multiplayer/snapshot-delta`) no ritmo de 15 Hz e o retrato inteiro
  (`mp.snapshot`) de referência a cada segundo (`REFERENCE_SNAPSHOT_TICKS`), na entrada e na volta;
  ao protocolo 1 (a página de antes da atualização), o retrato inteiro em toda entrega, como antes.
  Negociação: o `mp.room` diz `protocol` (a versão da sala; a sala antiga não diz) e o cliente pede
  `mp.protocol { version }` só quando a sala disse ≥ 2; cada `Binding` guarda o seu
  `SnapshotDeltaSender` (`deltas`, `null` = protocolo 1). A base só muda depois do envio de verdade
  (`sent`): a entrega que o teto de saída segura (`skip`) não vira base. Kernel retomado zera as
  bases (`reset`). Quem recebe descarta o delta que não casa e espera a referência. Provas:
  `multiplayer-sim/tests/snapshot-delta.test.ts` (o estado aplicado igual ao do kernel, byte a byte,
  com perda, atraso, repetição, ordem trocada, geração nova e volta) e
  `tests/integration/snapshot-delta.test.ts` (o protocolo 2 e o 1 na mesma sala, o mesmo estado). O
  `Player` dos testes fala o protocolo 1 por padrão (`{ deltas: true }` pede o 2).
- ⚠️ **A recusa na publicação pela saída (MP-58, 29/12/2026).** `projectRoomOutput`
  (`@sistemazero/core/multiplayer/output-projection`) calcula, das regras, a saída da sala com deltas
  no pior segundo (quatro pessoas, todas as instâncias vivas, um retrato de referência e 14 deltas
  com tudo o que as regras deixam mudar) no mesmo JSON que o `RoomOutputBudget` conta;
  `multiplayer-sim/tests/output-projection.test.ts` prova com o kernel, segundo a segundo, que ela
  nunca fica abaixo do que a sala manda. O jogo que passa de 256 KiB/s não abre sala:
  `compileSavedMultiplayerProject` devolve `reason: 'output'` e o `compiledRefusal` responde
  `ROOM_OUTPUT_EXCEEDED`. Não suba o teto nem afrouxe a conta para um jogo caber: o jogo que não
  cabe é relatado (`docs/qa/multiplayer/MP-58-DELTAS-SOAK-20261229.md`).
- ⚠️ **O certificado de carga tem escopo (MP-60).** `CapacityCertificate.scope` guarda o kernel
  (`COMMITTED_KERNEL_HASH`), os processos por nó (`KERNEL_PROCESSES_PER_NODE`, `process-pool.ts`),
  as réplicas e o `limitOverride` de `.railway/staging-services/multiplayer.json`. Mudou um deles
  com certificado no código, `tests/unit/capacity-certificate-scope.test.ts` reprova até a carga
  ser certificada de novo. Não troque o `4` do pool por literal: use a constante.
- ⚠️ **Ambiente implantado exige Redis e bucket (MP-59).** Com `APP_ENV` (staging e produção, sempre
  com várias réplicas), o boot recusa sem `MP_REDIS_URL` (cada réplica viraria a única rota) e sem
  `MP_CHECKPOINT_R2_BUCKET` (a drenagem fecharia a sala). Teste que chama `loadEnv` com `APP_ENV`
  precisa das duas (e das chaves de cada uma). O nó diz o commit que roda (`RAILWAY_GIT_COMMIT_SHA`,
  SHA completo ou nada) em `/internal/v1/node` (`commit`) e no `app.started`: é a conferência do
  deploy de dentro do contêiner. Inventário, implantação e volta em
  `docs/operacao/multiplayer/infraestrutura.md`.
- **Multiplayer na escola (23/12/2026, contrato `@sistemazero/core/multiplayer/school-rooms`,
  migrations 0021 e 0022).** A sessão do crachá (`x-auth-kids-context: school`, a sessão e a escola
  da claim, sem conta) vira `actor.school`; o lugar guarda `session_kind = 'school'`.
  - **Regra de entrada:** `SchoolHostingPolicy` (por cima da regra da família) pergunta ao serviço
    das escolas (`SchoolPlay`, `MP_INSTITUTIONS_URL` + `MP_SCHOOL_TOKEN`, a rota privada
    `SCHOOL_ROOM_STANDING_PATH`) a turma de agora do aluno (matrícula ativa, o combinado ligado e a
    sessão do crachá aberta no Auth) e aplica `schoolRoomAdmits`: a sala da turma
    (`rooms.school_institution_id` + `school_class_id`, imutáveis pela guarda da 0022) só recebe o
    aluno da MESMA escola e da MESMA turma, e o aluno da escola nunca entra na sala da família. O
    Members nunca é perguntado pelo crachá. O lugar vale até o tempo do tablet (`sessionEndsAt`) e
    no máximo 15 min; reconfere a cada 5 min. A sala da turma reconfere pelo AUTOR com a sessão que
    ele guardou no lugar (`InvitationService.seatSession`): o tempo do tablet dele acabando fecha a sala.
  - **Abrir sala pelo crachá:** só com a origem `school-lesson-draft` (aprovada; migrations 0023 e
    0024), a CÓPIA SELADA do rascunho do bloco do Estúdio da aula tirada ao abrir: escola, turma, aula,
    bloco, revisão, `sourceHash` e perfil (`rooms.school_lesson_id`/`school_block_id`; a escola e a
    turma são as colunas da sala). `SchoolLessonDraftResolver` pergunta a turma de agora ANTES de ler
    qualquer byte (sem `SchoolPlay`: `SERVICE_UNAVAILABLE`), deriva as chaves só do perfil da sessão
    do crachá (`canonicalLearnerLessonCreationObjectKey` + `lesson-studio`; o projeto de casa nunca é
    lido) e compila por `compileSealedOrigin` (o mesmo do projeto salvo). Depois de aberta, a sala
    nunca relê o rascunho (memória + cópia durável). `authorizeRoom` exige a turma da cópia igual à
    de agora; a família e a equipe nunca usam esta origem, e o crachá nunca usa outra
    (`rooms_origin_shape` também recusa projeto salvo ou publicação com turma). ⚠️ Os testes de banco
    abrem a sala da turma por `RegisteredSchoolDrafts` (`tests/helpers/room-service.ts`), nunca por
    publicação.
  - **O aluno** (`interfaces/http/school-api.ts`, `SCHOOL_HTTP_ROUTES`): `GET /v1/school/class-rooms`
    (as salas abertas da turma, sem as dele e sem as que o tiraram; combinado desligado:
    `{enabled: false}`), `POST /v1/school/rooms/:id/requests` (`InvitationService.requestInClass`:
    sem convite, nasce `pending` com `guardian_via = 'school_class'` e `participant_audience =
    'school'`; outra turma, outra escola ou sala fechada: `INVITE_INVALID`) e
    `GET /v1/school/rooms/:id/outcome` (a escola encerrou ou tirou, nunca o motivo). A sala da turma
    não tem convite (`issue` recusa) e o crachá não usa convite (`request` recusa).
  - **A equipe** só pelo serviço das escolas (`/internal/v1/school/*`, o token do par, sem
    `Authorization` nem `x-auth-*`): `rooms/query` (salas e registro por turma, com `until` em
    Relatórios), `rooms/:id/close` e `rooms/:id/remove` (motivo pela régua do Core; sala de outra
    turma ou escola: `INVITE_INVALID`) e `classes/switch-off` (o combinado desligado encerra as salas
    abertas da turma). `SchoolRoomsService` grava o registro (`school_room_actions`, só inserção) na
    MESMA transação da ação e avisa a sala aberta como o responsável. Fechamentos:
    `school-closed` e `school-switched-off`.
  - A sala da turma não aparece ao responsável (`GuardianRoomsService` filtra e recusa) e, no Admin,
    o pedido do colega entra como `other` (o contrato do Admin não mudou).
- **Exclusão, lápide e retenção (MP-55, migrations 0028 e 0029, `application/privacy/`).**
  - **Quem pede:** só o Members, nas três exclusões (a conta pelo painel, a remoção adulta V2 e a
    criança), por `POST /internal/v1/privacy/purge` (`@sistemazero/core/multiplayer/subject-purge`)
    com o token do aviso (`MP_REVOCATION_TOKEN`); sem ele, a rota não existe. A exclusão do Members
    só termina com o recibo daqui. `accountId` cobre o perfil adulto (mesmo id) e as SESSÕES da conta;
    as crianças só entram quando vierem em `profileIds` (nunca por estarem na conta).
  - **Ordem:** (1) lápide em `subject_purges` com a trava EXCLUSIVA `mp.purge:<id>`; (2) cópia da
    lápide no armazenamento privado (`privacy/subject-purges/<id>.<escopo>.json`); (3) revogação:
    salas abertas da pessoa (autora, anfitriã ou conta da autora) fechadas com `account-purged`,
    lugares tirados nas salas dos outros (com aviso ao nó dono), convites, pedidos e vínculos de
    confiança desfeitos (por `PURGE_SYSTEM_ACCOUNT`, o id nulo); (4) apagamento (`erase`). Falhou o
    apagamento: a lápide fica sem `first_swept_at` e a varredura de 1 min repete. A segunda varredura
    roda 25 h depois (`SECOND_SWEEP_AFTER_MS`).
  - **A cerca mora no banco (0029):** os gatilhos `guard_purged_*` chamam
    `assert_subjects_not_purged`, que toma a trava COMPARTILHADA `mp.purge:<id>` de cada pessoa e
    recusa (`subject_purged`) sala, lugar novo (inserção, volta de `left`, consumo da reserva, reserva
    ou sessão nova), convite, pedido (e pedido voltando a valer), vínculo e bilhete. A função é
    VOLATILE de propósito: a consulta vê a lápide gravada enquanto ela esperava a trava. Na
    transação de sala, a recusa vira `RoomRefusal('SPACE_FORBIDDEN')`; fora dela, a API responde 403.
    A lápide nunca sai (`subject_purge_permanent`: sem DELETE, TRUNCATE nem troca de instante; o
    alcance só cresce de `profile` para `account`).
  - **Sala fechada:** a guarda (refeita a partir da 0026) aceita SÓ tirar `host_label` e `title`.
    Sala com denúncia aberta fica sem nomes até a decisão (retenção justificada); as outras saem com
    os objetos de `rooms/{id}/` e a cascata.
  - **Depois de restaurar um backup:** o nó só fica pronto (`readyz`) depois de trazer de volta as
    lápides copiadas (`reconcileTombstones`, `source = 'restore'`); a varredura apaga o que o backup
    trouxe. Também a cada 6 h. Sem armazenamento privado, não há cópia (limite documentado).
  - **Retenção** (`PrivacyRetentionService`, a cada hora; prazos em `retention-policy.ts`): convite
    inválido 24 h; registro técnico (eventos, bilhetes, chaves vencidas, comandos e nomes da sala
    fechada) 7 dias; auditoria (decisões, registro da escola, denúncia resolvida, a sala fechada com a
    cascata, vínculo desfeito sem referência) 90 dias. A sala só sai depois do diário cifrado
    (`room_journal_purges`, com armazenamento). Mudou prazo: mude `docs/operacao/multiplayer/privacidade-retencao.md`.
  - **Registros redigidos:** todo `log` passa por `redactingLog` (`application/privacy/log-redaction.ts`):
    nome de campo sensível (última palavra: `token`, `ticket`, `label`, `code`, `ip`…) e valor com
    forma de JWT, código de convite, e-mail ou URL com query nunca saem.
  - **Orçamentos por conta e por sala** (`application/abuse/request-budgets.ts`, `RATE_LIMITED`):
    por cima dos limites da borda (por pessoa e, no socket, por IP). Na memória do processo; o
    pedido repassado por outro nó não gasta de novo.
  - **Fuzz** (`tests/unit/abuse-fuzz.test.ts`): semente fixa; `MP_FUZZ_ITERATIONS` aumenta as voltas
    (o CI roda 20 000 num passo próprio do `ci-multiplayer`).
- **Ensaio das telas** (`tests/e2e/supervision-stack.ts`): o Família e o Admin de verdade contra o
  serviço, a borda e os BFFs reais (o `tsconfig.test.json` mapeia o `@/` do Admin para isso).
- **Quem pode jogar** é só a porta `HostingPolicy`. Na construção, `ConstructionTeamPolicy` (só a
  equipe, falando por si mesma). Não espalhe regra de direito pelos serviços.
- **Identidade** só dos `x-auth-*` da borda e do `x-internal-token`. Na sessão de perfil,
  `x-auth-account-id` é a conta do responsável e `x-auth-user-id` o perfil que ocupa o lugar.

- **A sala online segue a sala local.** A montagem do frame (`room-authority.ts`) é a mesma de
  `studio/.../simulator/controller.ts`; mudar uma sem a outra quebra a paridade
  (`tests/integration/local-room-parity.test.ts`). Os prazos do kernel (`watchdog.ts`) são
  conferidos contra `roomDeadlines.ts` no mesmo teste.
- **Contato e regra de tick no kernel (MP-41, 23/12/2026).** O contato vale só para a pose medida:
  uma entidade teleportada (`transform`) depois da medição da física não encosta nem fica no chão
  até a próxima medição (`measured_epoch`). Uma regra automática que não pode valer é recusada
  naquele tick e informada uma vez ao operador; só os limites encerram a sala. Mudou o Rust: o job
  `multiplayer-kernel` reprova e guarda o `multiplayer-kernel-candidato-<sha>`; versione o WASM em
  `multiplayer-sim/kernel/`, o `wasmHash` do `compatibility.lock.json` e `committedKernel.ts`, e corte
  um lançamento novo em `multiplayer-sim/releases/` com o kernel anterior retido (MP-53,
  `docs/operacao/multiplayer/pacote-local.md`).
- **O kernel nunca roda na thread do Colyseus.** Só pelo `KernelProcessPool` (processo filho,
  quadros com tamanho na frente). Cada processo atende um pedido por vez: a sala nova vai a um
  processo vazio ou novo antes de dividir a fila de outro (MP-58; encher um processo primeiro fez
  oito salas 2D andarem a 12 Hz). A projeção das vagas confere o estado público uma vez por tick
  (`recipient-projection.ts`, igual ao `createRecipientSnapshot` do `multiplayer-sim`, provado tick a
  tick). O processo nasce com `kernelProcessEnvironment()`: nenhuma
  variável do serviço. Resposta fora do pedido em voo derruba o processo.
- **Processo do kernel caído (MP-18).** O aviso de perda diz quem era a rodada em voo (`culprit`:
  travou, saiu ou respondeu fora do trilho) e quem só dividia o processo. A culpada acaba a sala
  (`kernel-failed`, pelo orçamento). A vizinha, com diário durável, retoma NESTE processo e nesta
  geração (`RoomRuntime.restoreKernel`): grava o que o kernel perdido já tinha calculado, monta a
  autoridade nova pelo checkpoint e pelo diário (hash conferido) num processo de pé do pool e
  segue com as mesmas conexões; as mensagens esperam a retomada. Sem durabilidade, ou com três
  quedas em 10 min (`KERNEL_RECOVERY_LIMIT`), acaba com motivo. O kernel de teste
  `kernel-hang-on-command` trava só no passo que traz uma ação e restaura de verdade.
- **Prazos de convivência (MP-19).** Sala vazia em 120 s (`empty`) e lobby parado em 300 s
  (`lobby-idle`) correm no `deadlineClock` da sala (o monotônico do processo; os testes adiantam
  esse relógio pela composição). Posse, tick e diário seguem o `now`: adiantar os prazos não vence
  a posse.
- **Quem cria sala é só o `RoomGateway`.** `matchMaker.controller.exposedMethods = []`; a sala nasce
  com o runtime montado (kernel e regras conferidos) e um segredo de criação de uso único. O
  matchmaker do Colyseus é global por processo: um servidor por processo, inclusive nos testes.
- **Posse.** A sala renova `lease_until` a cada `processLeaseRenewMs`; sem renovar além de
  `processLeaseMs`, ela se cerca sozinha. A sala cercada não fecha nem altera a linha no banco.
- **Socket só pela borda (6.3, MP-20).** `POST /v1/rooms/:id/connect` devolve `{ seat, upgradeTicket }`
  (`infrastructure/socket/socket-admission.ts`, chave derivada do `INTERNAL_API_TOKEN`; sem token,
  não há bilhete). O upgrade exige a prova da borda (`x-mp-upgrade-*`) em `rooms-transport.ts`: o
  `beforeUpgrade` recusa com 401, e o `onConnection` confere de novo e fecha com 1008, porque o
  Colyseus só chama o `beforeUpgrade` com `Upgrade: websocket` e o Bun 1.3.11 faz o upgrade só com o
  `Sec-WebSocket-Key` (sem isso, quem soubesse o `sessionId` queimava a reserva alheia). Nem o
  "ping" do Colyseus abre sem prova. O `onAuth` confere sala, geração,
  `sessionId` e perfil e grava o `jti` em `upgrade_ticket_uses` NA MESMA transação do consumo da
  reserva. Recusa no socket sai como `ServerError(ROOM_JOIN_REFUSED_CODE, código do contrato)`:
  o erro do Colyseus só codifica número. O bilhete e a prova usam o relógio de parede (o da borda);
  o lugar segue o relógio da sala. Os testes da sala falando direto com o serviço assinam a prova
  como a borda (`gatewayProofHeaders` em `tests/helpers/rooms-app.ts`).
- **Anéis com `kid` (MP-59).** O bilhete e a prova da borda saem do anel `MP_SOCKET_TICKET_KEYS`
  (o MESMO valor do `MULTIPLAYER_SOCKET_TICKET_KEYS` da borda) e o anúncio dos nós do
  `MP_NODE_REGISTRY_KEYS`, lidos por `@sistemazero/core/multiplayer/key-ring`: a primeira chave
  assina, todas conferem, `legado` é a chave de antes (do `INTERNAL_API_TOKEN` / do
  `MP_NODE_REGISTRY_KEY`, formato sem `kid`, os mesmos bytes). Variável ausente = só `legado`.
  Formato do bilhete com `kid`: `kid.payload.assinatura`; da prova: `kid.assinatura`; anúncio `v: 2`
  com `kid`. Girar é em três passos, cada um nos dois lados em qualquer ordem
  (`docs/operacao/multiplayer/rotacao-chaves.md`); quem lê o `jti` do bilhete use `ticketClaims`
  (`tests/helpers/rooms-app.ts`), não `split('.')[0]`.
- **`x-request-id` (MP-63).** `application/observability/request-context.ts`: o `handle` da
  composição corre o pedido com o id da borda (só a forma `^[A-Za-z0-9_.-]{1,128}$`); o `log` põe
  `requestId`, o repasse entre os nós leva o cabeçalho e o `correlation_id` dos eventos gravados no
  pedido é o id quando ele é UUID (`correlationId()`; nunca `randomUUID()` direto num evento). O id
  vale até o pedido responder: o que ele deixou rodando não fala em nome dele.
- **Motivo de encerramento (MP-63).** Todo fechamento é tipado por `RoomCloseReason`
  (`@sistemazero/core/multiplayer/room-close-reasons`): motivo novo entra na lista do Core e ganha
  linha no índice de `docs/operacao/multiplayer/incidentes.md` (o que a operação faz e o texto que
  a pessoa já vê), senão `tests/unit/runbooks.test.ts` reprova. O mesmo vale para código de erro,
  motivo de aviso, de recusa e código de fechamento do socket.
  A tela de fim de quem teve lugar pergunta `GET /v1/rooms/:id/outcome` (`roomOutcomeOf` do Core:
  `staff`, `your-guardian`, `closed`, `failed`, `open` ou `other`); motivo novo de falha entra no
  conjunto `FAILURES` de `room-close-reasons.ts`, senão a criança não lê que a sala parou.
- **Códigos de fechamento** moram em `@sistemazero/multiplayer-client/room-protocol` (41xx da sala,
  4429/4503 da borda): 4000-4010 são do Colyseus e o SDK reage a eles.

- **Origem da sala (6.4).** O pedido de criação diz a origem por tipo explícito
  (`origin: { kind }`, `@sistemazero/core/multiplayer/room-origin`): `saved-project` (a cópia
  selada do "Guardado na sua conta") ou `publication` (o `PublicationBinding`, fonte da MP-27). Quem resolve é a porta `RoomOriginResolver` (`RoomOriginRouter` por tipo). No banco,
  `origin_kind` + os campos de cada tipo (`rooms_origin_shape`); a origem entra no vínculo
  imutável da guarda (0007). Nunca derive um id de publicação para o projeto salvo.
- **Projeto salvo.** `SavedProjectResolver` lê nos endereços que o BFF assinou (base
  `MP_SAVED_PROJECT_STORAGE_BASE_URL`, caminho exato da chave), só a cópia do perfil da borda
  (chave física ou `subject-creations/v1/<tipo>/`), confere o recibo (bytes, manifesto, cada
  parte) e compila com `@sistemazero/studio/multiplayer-saved-project`. As regras e o projeto
  conferidos ficam em `SavedProjectArtifacts` (memória do processo; saem sem sala aberta). A cópia
  canônica (Virada, 6.4b) é o mesmo selo imutável no prefixo do sujeito, com o `audience` do
  sujeito (`adult` → `adult_account`, `kids` → `learner_profile`); a origem não muda. O jogo
  da sala sai por `GET /v1/rooms/:id/artifact` só para quem tem lugar. A criação lê até 256 KiB;
  o resto, 4 KiB. A `ConstructionTeamPolicy` só deixa o próprio autor abrir a sala do projeto
  salvo.
- **Mundo 3D: o mapa vem do studio-runtime, assinado (23/12/2026).** A foto do mundo roda o
  código da criança, o que NUNCA acontece aqui: o serviço monta só o documento da foto
  (`buildWorld3dCaptureDocument` do Estúdio, com um `nonce`), o studio-runtime o roda
  (`POST /v1/multiplayer/world-3d-map`) e devolve o mapa assinado por HMAC
  (`infrastructure/world3d/`). Confere assinatura, texto do mapa, `projectHash`, documento,
  `nonce` e validade (10 min) antes de o compilador ver o mapa. A criação tem 7 s e não espera a
  foto: `World3dMapPreparation` prepara em segundo plano (4 por vez, mapa na memória por hash do
  projeto até a validade, falha guardada por 30 s) e, enquanto prepara, a criação responde 202
  `{ preparing: { retryAfterMs } }` (`RoomOriginPreparing`; nunca 503, que a borda conta como falha
  no disjuntor); o editor repete a MESMA criação. Mundo recusado: `RULES_INVALID` + `hint`; runtime
  fora do ar ou mapa recusado: `OWNERSHIP_UNRESOLVED`. O mapa publicado vai às telas no `engineData` do jogo da sala (e na cópia durável).
  Segredo próprio `MP_WORLD_MAP_SECRET` (+ `MP_WORLD_MAP_RUNTIME_URL`); sem os dois, o Mundo 3D é
  recusado. Desenho: `docs/qa/multiplayer/mundo3d-online-studio-runtime.md`. Desde a MP-44
  (29/12/2026) o Mundo 3D do Pro também: o documento é a árvore do Pro montada pela execução leve
  sem DOM (o mesmo `buildWorld3dCaptureDocument`). Desde 31/12/2026, o que ela não monta (biblioteca
  além do `three`) vai como a árvore do Pro da foto (`proBuild`, texto) e o runtime a compila com o
  Vite antes da foto: a assinatura cobre o texto mandado, o pedido espera até
  `WORLD3D_PRO_MAP_TIMEOUT_MS` (145 s) e a preparação até 160 s; o Vite que recusa o código da
  criança volta como `WORLD_BUILD` (dica `world`). Só a região do Pinta volta com `pro-host`, sem
  chamar o runtime.
- **Regras na memória só com sala (revisão da 6.4).** O resolvedor só RESERVA o espaço
  (`RoomOriginHold`); o `RoomService.create` confirma depois da transação (também na repetição
  idempotente) e solta em qualquer outro desfecho. Nada sai para dar lugar a outra origem: sem
  espaço (32 entradas, 256 MiB de JSON conferido, reservas pendentes contando), `CAPACITY_REACHED`.
  Só a varredura (`retainOnly`) solta o que nenhuma sala aberta usa. Nunca guarde no resolvedor.
  A varredura mede os 2 min no `now` do serviço: o `startRooms` usa por padrão o relógio PARADO do
  banco de teste, então ensaio em tempo real passa `clock: () => new Date()` (o `online-stack.ts`
  passa). Sem isso, a 33ª origem nova da suíte era recusada (`WEBKIT-CAPACIDADE-20261228.md`).
- **Prazo da criação.** A conferência da cópia tem `SAVED_PROJECT_RESOLVE_TIMEOUT_MS` (7 s), dentro
  dos 10 s da borda (teste de contrato em `saved-project-origin.test.ts`). O sinal do pedido vai da
  API ao resolvedor e à transação: cancelado antes do commit, nada fica. Depois do commit, a mesma
  chave de idempotência (o BFF a prende à cópia) devolve a mesma sala. Mudou um prazo, mude o outro.
- **O jogo da sala** (`seatedOrigin`) confere o prazo do lugar como o `expireLapsed` (que é
  preguiçoso): reserva ou volta vencida não é lugar, mesmo antes de a linha dizer `left`.
- **Publicação (MP-27, `PublicationOriginSource`).** O BFF confere o autor, pede ao Worker o pin
  da revisão ativa (`room-pin` de `core/studio/artifact-authorization`, `roomId` = uuid derivado da
  chave de criação) e manda `{ publicationId, revision, audience, pin }`. A fonte, falha fechada:
  capacidades (`pin.sourceUrl`, `pin.leaseUrl`) só na ORIGEM do studio-runtime do ambiente (a base
  de `MP_WORLD_MAP_RUNTIME_URL`; nenhuma variável nova), https (http só em loopback fora da
  produção), conferidas antes de qualquer rede; o autor pelo Members (`PUBLICATION_AUTHOR_PATH`,
  `MP_MEMBERS_URL` + `MP_MEMBERS_HOSTING_TOKEN`): só o post visível, com conta guardada, do próprio
  perfil e conta, no público de quem pede (crachá e convidado nunca); a fonte lida uma vez (sem
  redirecionamento nem cookie, teto do JSON do projeto salvo) com `X-Studio-Revision`,
  `X-Studio-Source-Sha256` e o SHA-256 dos bytes iguais ao pin; compilada pelo MESMO compilador do
  projeto salvo (mesmos desfechos, `compiledRefusal`). Post invisível: `PUBLICATION_HIDDEN`; o
  resto, `OWNERSHIP_UNRESOLVED`. A origem sai com `space` público e `ownershipVersion` 1; o
  `ownership_receipt_hash` é o SHA-256 do JSON com as chaves em ordem alfabética (`accountId`,
  `audience`, `profileId`, `publicationId`, `revision`, `sourceHash`). As regras e o projeto ficam
  no mesmo `SavedProjectArtifacts` e na mesma cópia durável (a retomada não lê o Worker). Sem os
  três (runtime, Members e token), a publicação fica recusada. Hospedar segue a regra do editor
  (`MembersHostingPolicy` pergunta `host` pelo autor do post, só o próprio perfil).
- **Pin durável da revisão (MP-27, migrations 0023 e 0024).** `rooms.artifact_lease_url` +
  `artifact_lease_until` gravados com a sala, na mesma transação (só publicação, os dois juntos:
  `rooms_artifact_lease_shape`); a URL entra no vínculo imutável, o prazo só avança. A sala fechada
  aceita UMA mudança: `artifact_released_at`, uma vez (guarda da 0024). Todo fechamento passa por
  `closeLockedRoom`, que marca a sala; depois do commit, `watchClosedRoomsWithLease` avisa o
  `ArtifactLeaseService` (`DELETE` no lease; 204, 200 ou 404 = solto). Falhou (rede, Worker), a
  sala fecha igual e a varredura (30 s, 16 por volta, espera 60 s por sala que falhou) repete; o
  pin cujo prazo gravado passou conta como solto (o Worker não serve nem renova pin vencido).
  A mesma varredura renova (`POST`, `StudioRoomLeaseReplySchema`) quando falta menos da metade de
  `STUDIO_ROOM_PIN_LEASE_MS`. Drenando, o nó não varre. O pin de uma criação recusada depois do
  pin (limite, direito) não é solto aqui (a mesma chave pode ter criado a sala antes): vence sozinho
  no Worker em 24 h.
- ⚠️ **A revisão do projeto salvo não é provada pelo serviço**: vem do Members pelo BFF, e nem o
  recibo nem o manifesto selados a carregam. O serviço prova a cópia (`sourceHash`). Ver o recibo da
  6.4 (ponto em aberto).

- **Retomada (6.5, MP-23; cauda no banco desde a MP-58, migration 0031).** A sala anota cada quadro
  do kernel no diário (`RoomJournalWriter`): lotes cifrados (AES-256-GCM, anel de chaves próprio
  `MP_JOURNAL_KEYS`: a primeira cifra, as outras decifram; o `key_id` vai em cada lote e checkpoint;
  id fora do anel fecha com `recovery-key-unknown`). O LOTE mora no banco
  (`room_input_batches.inline_blob`, o mesmo lacre de um objeto, com o `blob_ref` lógico como dado
  autenticado), gravado em `appendJournal` na transação que confere a posse (mesma geração, mesmo
  processo, posse no prazo): o commit do Postgres é a durabilidade do ACK. O armazenamento privado
  (`CheckpointBlobStore`: R2 privado em produção, diretório só fora dela) recebe só os CHECKPOINTS,
  relidos e conferidos antes do `recordCheckpoint`. Lote antigo (`inline_blob` nulo) é lido do
  armazenamento. A compactação depois do checkpoint apaga a cauda coberta (sem objeto a apagar).
  Sem checkpoint novo por mais de 30 s (`TAIL_WITHOUT_CHECKPOINT_MS`), a cauda conta como atraso
  durável (a retomada repete no máximo ~35 s). O registro anuncia `JOURNAL_STORAGE_VERSION` = 2: a
  drenagem só passa sala a nó que lê a cauda; o nó N-1 que a eleger pela varredura fecha com
  `recovery-failed` (rollback, recibo da MP-58). Escolha medida em `docs/qa/multiplayer/MP-58-CARGA-20261224.md`. `seq` é a posição do
  diário da sala (um por quadro e por troca de rodada, nunca volta; é o `durable_tick` e o `tick`
  de `room_input_batches`/`room_checkpoints`); o `durable_cursor` conta as ações confirmadas.
  ACK, placar e resultado só saem depois do `commit` (tick com ação, efeito, resultado, entrada ou
  saída espera o diário; movimento vai na hora e desce em lote a cada 1 s). Gravação em grupo
  (MP-58): uma gravação por vez cobre tudo o que foi anotado até ela começar; a sala segue
  simulando até 1 s à frente (`MAX_TICKS_AHEAD`) e os ticks de trás esperam na fila, em ordem.
  O checkpoint periódico só captura e descarrega na fila do diário; o envio ao R2 corre ao lado,
  um por vez, e a posição só conta como coberta depois de durável. Prefixo durável 5 s
  atrasado: a sala para de avançar; 60 s sem durabilidade: fecha com `durability-lost`.
  Checkpoint a cada 5 s e em cada troca de fase (início, pausa, volta, recomeço); o de troca de
  fase é obrigatório: falhou, fica pendente e nenhum quadro passa na frente dele. O ponto que vem
  de regra automática (chegada, contato) também é efeito do kernel: espera o diário como a ação.
  ⚠️ A entrada de controle aceita também devolve resultado (`outcomes`, sem `operationId`): o tick
  com entrada espera o diário. Só o tick sem nada (o mundo andando sozinho) vai antes, e é esse que
  o prefixo de 5 s segura (`tests/integration/durable-prefix.test.ts`).
- **O tick numa grade fixa (prova da staging de 25/12/2026).** O tick da sala roda no
  `startFixedRateTicker` (`fixed-rate-ticker.ts`): cada disparo mira o próximo ponto de
  início + k × 33,3 ms, então o atraso de um disparo encurta a espera do seguinte; atrasado um
  período inteiro, os pontos perdidos ficam para trás (nunca rajada). Nunca volte ao `setInterval`
  no tick: ele soma ao período o atraso de cada disparo, e com os ~4 ms de atraso por disparo da
  staging (`mp_event_loop_lag_ms`) a sala andava a 27,8 Hz. Antes da MP-58 (diário síncrono, cada
  tick com efeito esperando o R2) andava a 7,5 Hz. Prova: `tests/integration/room-tick-rate.test.ts`
  (servidor, kernel e banco reais, laço de eventos ocupado, duas pessoas: 30 Hz e o controle em
  poucos ticks; com o diário de 100 ms também). O ritmo real sai de `mp_tick_step_ms_count` (passos
  por segundo com a sala aberta). Recibo: `docs/qa/multiplayer/RITMO-E-TRAVA-20261225.md`.
- **A vez em tempo real não para na queda (MP-23).** Os lotes e checkpoints guardam `created_at`
  no relógio do serviço; a retomada mede o tempo fora do ar a partir do ponto durável mais novo
  (`JournalRows.durableAt`) e, antes de reabrir, anda a rodada de turnos com quadros vazios no
  diário até o fim da vez (`RoomAuthority.catchUpTurn`, `turnCatchUpSteps`): a vez que venceu na
  queda passa antes de qualquer entrada nova. Sem vez correndo, nada anda.
- **Eleição.** `claimRecovery` só com a posse vencida, geração esperada e OUTRO processo (o gatilho
  exige processo novo para subir a geração): o próprio processo que perdeu a posse não se elege.
  O prazo (`recovery_deadline`) nasce na primeira eleição da queda (60 s desde a última posse) e
  vale até o fim. A sala volta com as regras da cópia conferida (`DurableRoomArtifacts`, gravada
  antes de a sala abrir), o checkpoint e o diário repetido conferindo o hash público de cada
  quadro; divergência, objeto truncado ou versão desconhecida fecham com `recovery-failed`. Quem
  jogava fica `reconnecting` até o prazo e volta pela borda com admissão nova (geração nova): a
  reserva de quem tem lugar aceita a geração velha e responde com a nova (`SeatGrant.generation`), e
  o cliente passa a usar a nova (encerrar com a velha é 409 `STALE_GENERATION`; o Estúdio segue a
  geração da admissão desde o lote F, `labOnline.ts`, recibo
  `docs/qa/multiplayer/LOTE-F-RETOMADA-EQUIPE-20261226.md`).
- **Sem armazenamento privado ou sem `MP_JOURNAL_KEYS`** (vazias ou `pendente` contam como
  ausentes), nada é durável
  (`VolatileDurability`) e a sala sem dono fecha na varredura (`owner-lost`), como antes da 6.5.

- **Várias réplicas (6.6, MP-24).** Cada processo é um nó: anuncia no Redis (`MP_REDIS_URL`, porta
  `PresenceStore`), a cada 5 s com prazo de 15 s, um registro ASSINADO (`MP_NODE_REGISTRY_KEY`) com o
  endereço interno (`MP_NODE_ADDRESS`: `auto` = o único IP privado do contêiner, ou
  `http://<IP privado>:<porta>`), release, kernel, formatos do diário, estado e capacidade
  (`infrastructure/presence/`). O `nodeBinding` do socket é o `processId` do Colyseus; o
  `process_id` da sala é o do serviço: o registro guarda os dois. O `TrustedNodeRoute` só circula
  entre os nós e a borda (`/internal/v1/*`, token interno), nunca na resposta ao visitante.
- **O banco e o registro precisam concordar** (`application/operations/node-routing.service.ts`):
  o socket só vai ao nó que o registro diz E que o banco diz ser o dono, na geração do bilhete.
  As rotas que só o dono atende (`connect`, `artifact`, o aviso de fim) chegam a qualquer réplica e
  são repassadas ao dono (`x-mp-forwarded`; repasse não repassa de novo). Sem Redis, só o próprio
  processo é rota (uma réplica, como até a 6.5).
- ⚠️ **`{ self: true }` só sem registro (25/12, MP-24).** A borda abre o túnel do `self` pelo seu
  upstream, que na staging é o NOME do serviço (`multiplayer.railway.internal`), espalhado pelo
  Railway entre as réplicas (e o Bun guarda o DNS por até 30 s). Com o dono respondendo `self`, o
  socket caía em outra réplica e fechava com 4503 na abertura (nove vezes em 41 s depois do
  redeploy). Com registro, o `socket-route` sempre devolve o endereço anunciado, também quando o
  dono é o próprio processo; o próprio anúncio fora do ar recusa (503), nunca manda ao nome.
  Prova: `multi-node.test.ts` com o balanceador `tests/helpers/split-balancer.ts` (HTTP num nó,
  upgrade no outro). Redis fora: o nó não fica pronto (`readyz` 503),
  não abre sala nem admite, e a rota de outro nó recusa com `registry-unavailable`; as salas já
  abertas seguem (o Redis é auxiliar).
- **Drenagem** (`drain-node.service.ts`, SIGTERM e `POST /internal/v1/drain`): primeiro para de
  criar e admitir (anúncio `draining`); com durabilidade, cada sala sai pelo diário e checkpoint
  (`AuthoritativeRoom.transfer` solta a posse no banco e tira os jogadores com `fenced`) e o nó
  compatível de mais vaga a retoma (`/internal/v1/rooms/:id/recover`); sem nó compatível, a
  varredura de um nó do mesmo kernel retoma. Sala de outro kernel nunca é eleita nem convertida
  (`PROTOCOL_MISMATCH` na eleição; fecha com `recovery-expired` no prazo). Sem durabilidade, as
  salas seguem até `MP_DRAIN_GRACE_MS` e as que sobram fecham com `node-drained`. Drenando, o nó
  não varre (não pega nem fecha sala de ninguém).
- ⚠️ **A posse solta já sai vencida (25/12).** Cada nó decide a posse no PRÓPRIO relógio e fica
  pronto a até `CLOCK_SKEW_LIMIT_MS` (2 s) do banco. A drenagem gravava `lease_until = agora`: o par
  com o relógio atrás via a posse viva e recusava o repasse (`STALE_GENERATION`; na staging,
  `node.drain_handoff_failed` duas vezes e a sala só voltou pela varredura). Agora
  `release` grava `agora - RELEASED_LEASE_MARGIN_MS` (o dobro do desvio tolerado); o oráculo da
  MP-56 (`tests/model/room-model.ts`) espelha a margem. O `node.drain_handoff_failed` traz o nó, o
  status e o código (`HandOffRefused`). E a soltura espera o checkpoint periódico em voo
  (`RoomDurability.settle`): o envio ao R2 corre fora da fila, e o registro dele depois da soltura
  era recusado (`room.checkpoint_failed`) e deixava objeto órfão no R2.
- **Geração nova pelo lugar.** Depois de uma eleição, quem tem lugar pede `seats` com a geração que
  conhecia e recebe a reserva com `generation` nova (o BFF segue com ela no `connect`); sem lugar,
  geração velha continua `STALE_GENERATION`. No cliente, `fenced` não é fim de sessão: o host pede
  admissão nova (se a sala acabou, a admissão diz).
- ⚠️ **Enquanto a sala passa de processo, toda recusa é passageira (31/12/2026).** O cliente
  (`multiplayer-client/src/host.ts`) tenta de novo por ~57 s com `SERVICE_UNAVAILABLE` e encerra a
  sessão com `STALE_GENERATION`. Na staging, a posse da sala não renovou (55P03 seguidos, commit
  lento) e a sala se cercou no processo que continuava VIVO; a volta das duas pessoas chegou a esse
  mesmo processo 1 s depois, o `connect` caiu no `RoomGateway.#ensure` → `store.open`, e o "sala
  aberta não reabre" saía `STALE_GENERATION`: as telas pararam e a sala retomada na geração 2 fechou
  vazia (`docs/qa/multiplayer/SALA-REDEPLOY-20261231.md`). Agora `open` de sala `lobby`, `running`
  ou `recovering` responde `SERVICE_UNAVAILABLE` (só a retomada a reabre, com geração nova), e o
  socket que chega na sala que está saindo sem acabar (cercada ou drenando, `#passing`) também.
  Fechada, só reservada, ou a sala que acaba de verdade seguem `STALE_GENERATION`. A MP-24 provava
  a drenagem (o nó que sai não aceita: 503) e o nó morto; o dono vivo sem posse ficava de fora.
  Prova: `tests/integration/fenced-owner-readmission.test.ts`; o oráculo da MP-56 espelha a regra.

- **Carga, soak e caos (MP-58, `load/`).** `scripts/multiplayer/test-load.ts` (só Linux, workflow
  manual `multiplayer-carga.yml`): Postgres e Redis em contêineres, um S3 local (`load/fake-r2.ts`), nós
  (`load/node.ts`, o serviço de verdade com as falhas do caos num invólucro e a capacidade do
  ensaio por `overrides.capacity`) e bordas de verdade (com `TRUST_PROXY`: cada jogador simulado tem
  o próprio `x-forwarded-for`). O avaliador (`load/report.ts`) calcula os percentis das amostras
  brutas com falha e prazo vencido no denominador. Métricas novas: `mp_kernel_work_ms{dimension}`
  (a CPU por tick) e `mp_event_loop_lag_ms`.
- ⚠️ **Nunca o `S3Client` do Bun no serviço (MP-58, 29/12/2026).** No Bun 1.3.11 ele vaza memória
  nativa a cada pedido: com ele nos checkpoints, o soak de 8 h reprovou (~40 a 50 MiB/h por nó com 4
  salas; o heap do JS e o kernel parados; com os checkpoints num diretório o crescimento sumia). O
  `R2CheckpointStore` fala a API S3 do R2 por `fetch` com a assinatura SigV4 do próprio serviço
  (`infrastructure/storage/s3-sigv4.ts`, conferida contra os exemplos da AWS em
  `tests/unit/r2-checkpoint-store-sigv4.test.ts` e contra o VersityGW em
  `tests/integration/r2-checkpoint-store-versitygw.test.ts`). GET é um pedido só; 404 `NoSuchKey` é
  ausência e qualquer outro 404 (bucket errado) é erro (`R2RequestError` com `status` e `code`). Outro
  objeto no R2 usa este caminho, não o `Bun.S3Client`. Diagnóstico no workflow: cada amostra do soak
  separa o serviço do kernel; refs com `-protocolo1-`, `-heap-` (heap por nó a cada 10 min) e
  `-arquivo-` (sem S3). Recibos: `docs/qa/multiplayer/MP-58-DELTAS-SOAK-20261229.md` (o vazamento) e
  `docs/qa/multiplayer/MP-58-R2-CHECKPOINT-20261229.md` (a troca e o soak depois dela).

## Testes

- `bun run test`: unitários, sem banco nem `.env`. Os de banco (`tests/db/`) e a qualificação usam
  `dbTest` e pulam calados sem `MP_TEST_DATABASE_URL`.
- Os testes do pool sobem processos filhos de verdade; os de prazo usam processos de teste
  (`tests/fixtures/kernel-*-process.ts`) que travam ou dizem ter passado do orçamento.
- `bun --no-env-file scripts/multiplayer/test-foundation.ts` (o passo do CI): sobe Postgres e Redis
  descartáveis em containers desta execução, exige o kernel qualificado e roda tudo, sem pular.
- `bun run test:db`: o mesmo, sem a exigência do kernel.
- Ensaio das telas da criança no navegador (`studio/playwright.multiplayer-online-kids.config.ts`,
  job `multiplayer-online-browser`): `tests/e2e/online-stack.ts` com `MP_ONLINE_STACK_KIDS=1` sobe
  o Auth de verdade (banco próprio, RS256; todas as sessões saem dele), a borda com o JWKS e as
  conferências no Auth, o serviço com `MP_HOSTING_POLICY=members` (rotas, serviços e provas do
  Members em `tests/e2e/kids-family.ts`; de mentira só o direito do editor, as chaves dos pais e o
  tempo do dia) e o build de produção do Kids atrás de uma porta única (páginas e socket na mesma
  origem: a CSP do Kids só deixa o socket sair por `'self'` ou `wss:`). O CI compila o Kids antes.
- Ensaio da sala da turma (`studio/playwright.multiplayer-online-school.config.ts`): o mesmo
  `online-stack.ts` com `MP_ONLINE_STACK_SCHOOL=1` e `MP_ONLINE_STACK_SCHOOL_LESSON=1`. Os alunos
  entram pela entrada real do tablet (o Auth dá o código do tablet e o do crachá; nada de cookie
  posto à mão: o `__Host-` recusa o `addCookies` com domínio). Na aula do tablet sobem também:
  o Members real das aulas em processo e banco próprios
  (`members/tests/support/serve-members-for-school-tablet.ts`, `tests/e2e/school-lesson.ts`: a Jornada
  com a trava de sequência, a aula com o bloco do Estúdio e a vaga pelas rotas reais, pela borda com
  o HMAC `institutions`); o VersityGW (`tests/e2e/s3-storage.ts`, imagem fixada por digest, confere
  a assinatura SigV4) no lugar do bucket UGC, atrás da porta única do Kids no caminho `/<bucket>/`
  (o `Host` assinado e o `Content-Length` passam intactos); e o serviço das escolas de mentira com
  a atividade e a liberação da aula (`tests/e2e/school-class.ts`). Nesse modo a borda manda todo
  `/members/*` ao Members das aulas, e a base das cópias do serviço de salas é o bucket do ensaio.
- Ensaio dos aparelhos (MP-57, `studio/playwright.multiplayer-online-dispositivos.config.ts`, job
  `multiplayer-dispositivos`): o modo das telas da criança mais `MP_ONLINE_STACK_KIDS_STUDIO=1`. A
  criança (Lia) abre a sala pelo app Kids: o Members de mentira responde também às leituras do Estúdio
  dela (`KidsPlay` em `kids-family.ts`: acesso, faixa e chaves dos pais, paleta, opções de criação, a
  cópia guardada e o tempo do dia), e o bucket UGC do app é o armazenamento selado de mentira
  (`R2_S3_ENDPOINT` em HTTP no loopback; ele aceita a leitura pré-assinada pelo app). Sobe uma
  segunda família (Theo e Nina). `/ensaio/kids/responsavel/tirar-permissao` desliga a chave de entrar
  em salas e manda o aviso imediato às salas (`sendProfileRevocation` com o `REVOCATION_TOKEN`, como
  o `ParentControlsService.save`); `/ensaio/kids/tempo` marca o fim do tempo de hoje de uma criança.
- Ensaio do Mural e do Família (MP-45, `studio/playwright.multiplayer-online-mural-familia.config.ts`,
  job `multiplayer-mural-familia`): o modo do Estúdio da criança mais `MP_ONLINE_STACK_MURAL=1` e
  `MP_ONLINE_STACK_FAMILIA=1`. `tests/e2e/mural-publication.ts` põe o jogo da Lia no Mural: as funções
  do Worker de publicações (`publicationCommand`, `pinRoomRevision`, `serveRoomSource`,
  `serveRoomLease`) sobre o balde em memória, no MESMO endereço do studio-runtime do ensaio (o serviço
  de salas só lê a fonte e o lease na origem de `MP_WORLD_MAP_RUNTIME_URL`); o bucket privado do R2 do
  app (recibo de propriedade e retrato jogável) no armazenamento selado de mentira
  (`startSealedStorage` com `privateBucket`, HEAD e GET com a credencial do app); e o Hub de mentira
  atrás da borda (`HUB_URL`: o servidor `mural-dos-criadores`, o canal `parede`, o post e o
  `/hub/internal/studio-play/<id>`). O Members responde o autor do post visível pelo
  `HostedPlayService` de verdade (o Hub do ensaio e o registro dos perfis no Auth). O Família de
  verdade (build standalone, `familia/scripts/serve-e2e.mjs`) fica atrás da sua porta única
  (`openAppDoor`, a mesma do Kids). Rotas: `/ensaio/kids/publicar`, `/ensaio/kids/retirar` (o post
  escondido e o aviso da MP-25 às salas), `/ensaio/kids/responsavel/hospedar`,
  `/ensaio/kids/salas-do-jogo` (o vínculo e quem abriu, do banco) e `/ensaio/familia/adulto` (a conta
  do responsável, com o apelido público gravado). ⚠️ A extensão Multiplayer segue na lista das que
  não saíram (`STUDIO_UNRELEASED_EXTENSION_IDS`): o `/jogar/<id>` recusa o jogo e o "Jogar junto" do
  player não aparece; o caso abre a sala pelo endereço dela e prova essa trava.

## Em aberto

- A camada de aplicação (`RoomService`, `RoomRuntimeStore`) usa direto os repositórios
  transacionais de `infrastructure/persistence`, porque as invariantes são os locks e as restrições
  do Postgres. A 6.2 não precisou de outra implementação; as portas de unidade de trabalho ficam
  para quando precisar.
- As réplicas (6.6) estão no código; a ativação no Railway (serviço, Redis, bucket e variáveis)
  segue o recibo `docs/qa/multiplayer/ETAPA-6-6-replicas-20261210.md`.
- Retomada (6.5): o bucket privado do R2 (`MP_CHECKPOINT_R2_BUCKET` + `R2_*`) e o
  `MP_JOURNAL_KEYS` estão declarados em `.railway/variables.ts` e são criados na ativação (recibo
  da 6.6); o coletor de objetos órfãos e a compactação do diário depois do checkpoint também não.
  `sz_checkpoint` é operação da preparação (`KERNEL_SETUP_OPERATIONS` e o
  `ROOM_KERNEL_SETUP_OPERATIONS` do Estúdio): nunca entra no juiz do passo.
- O prazo do bilhete ainda não é limitado pelo fim conhecido do direito (`access_end`): entra com
  os direitos pela `HostingPolicy`.
