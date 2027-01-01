# @sistemazero/api-gateway — Guia do Agente

## O corpo do pedido é lido antes do repasse (23/12/2026)

⚠️ Armadilha do Bun 1.3.11 (cliente `fetch`): com corpo em stream (`duplex: 'half'`), se o upstream
responde ANTES de ler o corpo (recusa cedo: token interno errado, 401/403, rota que não existe, validação),
o `fetch` para de mandar o corpo e devolve a conexão keep-alive ao pool sem o resto (nem o `0\r\n\r\n` do
chunked). O upstream ainda está dentro do corpo e lê o pedido SEGUINTE nessa conexão, que pode ser de
outra pessoa, como pedaço do corpo: 400 (chunked) ou espera eterna (Content-Length). No ensaio do
Multiplayer isso tirava a criança da sala. Por isso a stage de proxy lê o corpo inteiro
(`bufferRequestBody` em `src/infrastructure/proxy/request-body.ts`) e repassa BYTES: o `fetch` manda
`Content-Length` e escreve o corpo todo mesmo com a resposta adiantada. Memória limitada pelo
`MAX_REQUEST_BODY_BYTES` (o `maxRequestBodySize` do Bun.serve recusa antes) e o teto da rota
(`maxBodyBytes`) agora vale também para o corpo chunked (413). A RESPOSTA continua em stream.
- Não volte a repassar `request.body` em stream ao `fetch`, nem conte com o serviço lendo o corpo
  antes de recusar. `keepalive: false` também evita o defeito, mas dobra a latência dos pedidos pequenos
  (medida em `scripts/qa/borda-corpo-conexao.mjs medir`); o corpo lido não custa nada a mais.
- Leia o corpo pelo `Response` (`new Response(body).arrayBuffer()`/`.text()`), nunca por
  `request.arrayBuffer()`/`request.text()`: o `onParse` toca em `request.body` e, no Bun 1.3.11, aí a
  leitura do `Request` nunca termina se o cliente cai no meio do corpo (o pedido fica pendente para
  sempre). O `ensureRawBody` (HMAC, re-assinatura, webhook, auditoria com alvo no corpo) já lê assim.
- Upload em stream para fora (ex.: o PUT do Drive no `marketing`) vai com `keepalive: false`.
- Testes: `tests/integration/proxy-body-connection.test.ts` (borda escutando de verdade + upstream
  Bun.serve que recusa sem ler; corpo grande, upload de 5 MB, teto da rota, cliente que cai, resposta em
  stream e nenhum pedido pendente). Recibo: `docs/qa/borda-corpo-conexao-20261223.md`.

## A sala da turma pelo crachá (Multiplayer na escola, 23/12/2026)

- **`kidsMayAccess` (crachá):** `SCHOOL_MULTIPLAYER_ROUTES`, caminho a caminho e com o método: a lista
  da turma, o pedido sem convite, `outcome`, o lugar, `connect`, o jogo, os lugares, denunciar, sair
  e, para quem abriu, os pedidos, decidir e tirar, e abrir a sala (`POST /multiplayer/v1/rooms`, que
  ainda exige o HMAC do member-shell; o serviço só aceita o rascunho da aula ao crachá). Fora de
  propósito: os convites e a supervisão. Antes o crachá não alcançava
  nada do Multiplayer (o teste de `multiplayer-wss` mudou junto). A criança da família não alcança
  as rotas `/school/`.
- **Rotas novas:** `multiplayer-school-class-rooms`, `-room-request` e `-room-outcome`
  (`multiplayer-routes.ts`); no espaço da escola, `institutions-space-school-game-rooms-switch`,
  `-game-room-close` e `-game-room-remove` (escrita com auditoria: entram na Auditoria do Admin),
  `-class-game-rooms`, `-class-game-rooms-log` e `-game-rooms` (leituras); e
  `auth-internal-school-session-standing` só para o consumidor `institutions`.

## Convidado gratuito do Multiplayer (22/12/2026, Etapa 5.4)

- **Claim `guest`** (`{sessionId, accountId, nickname}`, `parseGuestSessionClaim` do core): o
  `jwt.strategy` recusa (401) a claim junto de `kids`, `pfl`, `act`, `desktop`, `sid` ou `email`, ou
  fora da forma; aplica `guestMayAccess` (`application/auth/guest-access-policy.ts`) ANTES da ida
  ao Auth (403 `GUEST_CONTEXT_FORBIDDEN`) e confere a sessão no Auth a cada pedido
  (`validateGuestSession` → `POST /auth/guest/session/validate`; fora do ar = 503; sem a opção,
  nenhum convidado vale).
- **`guestMayAccess`**, caminho a caminho com o método: `GET /auth/guest/me`,
  `POST /multiplayer/v1/invitations/{resolve,request}`, `GET /multiplayer/v1/admissions/:id`,
  `POST /multiplayer/v1/rooms/:id/{seats,connect,reports}` e `GET …/rooms/:id/artifact`. Fora:
  curso, editor, publicação, recompensas, compras, área dos pais, abrir/fechar sala, convite,
  decisão, expulsão e as rotas do responsável. O socket entra pelo bilhete do `connect`.
- **Resolvedor:** o convidado vira `{id: sub, role: 'customer', status: 'active', accountId,
  profileName: apelido, guestSessionId}` (o papel do token nunca vale). Cabeçalho de identidade
  novo `x-auth-guest-session-id` (removido da entrada, redigido no log), só com a conta e sem
  outro contexto.
- **Rotas** (`sponsored-play-routes.ts`): `auth-family-guests-list|guest-create|guest-delete|
  guest-code` (JWT de conta ativa, `authInternalTransforms`, trilha nas escritas),
  `auth-guest-session-exchange` (pública, 10/min por IP, código no corpo) e `auth-guest-me`.
- **Etapa 5.5 (22/12/2026).** A borda exige conta ativa nas rotas de sala e na gestão dos
  convidados. A lista de rotas do convidado e a validação da sessão pelo Auth continuam obrigatórias.
  A `HostingPolicy` do serviço decide o acesso à sala. Os testes ficam em
  `tests/unit/guest-access.test.ts` e `tests/multiplayer-wss.test.ts`.

## A sala de jogo da criança (MP-45, 23/12/2026)

- `kidsMayAccess` (sessão de ALUNO, nunca crachá nem suporte) libera só as rotas da sala que a criança
  usa, caminho a caminho com o método (`KIDS_MULTIPLAYER_ROUTES`): criar, lugar, conexão, fim,
  convite, denúncia, jogo, pedidos, participantes, lugares (`roster`), decidir, tirar, consultar e
  pedir o convite, ver e cancelar o pedido. As rotas do responsável (`/guardian/*`) e o socket ficam
  fora. Quem pode abrir ou jogar continua sendo a `HostingPolicy` do serviço.
- Rotas novas: `multiplayer-admission-cancel` (`POST /multiplayer/v1/admissions/:id/cancel`) e
  `multiplayer-room-roster` (`GET …/rooms/:id/roster`); o convidado também as alcança
  (`guestMayAccess`). Testes: `tests/multiplayer-wss.test.ts` e `tests/unit/guest-access.test.ts`.

## O Simulado do Realizador (19/12/2026)

Em `activity-player-routes.ts` (JWT de conta ativa, `membersInternalTransforms`):
`members-activity-attempt-summary`, `-share-links` (GET), `-share-link-create` (POST, 1 KB,
auditada, vence o `:action` por ser literal), `-share-link-revoke` (DELETE, auditada),
`members-realizador-placement` (GET) e `-placement-save` (PUT, 1 KB). A página pública do link:
`members-public-assessment-share`, `POST /members/public/assessment-shares/lookup`, `public`, 30
por minuto por IP, 1 KB: o token vai no CORPO porque o `gateway.access` grava o caminho. Teste: o
bloco do Realizador em `tests/unit/activity-player-routes-config.test.ts`.

## A cobrança da família (Mesa da família, lote 6, 16/12/2026)

`payments-my-family-subscriptions` (GET), `payments-my-family-subscription-pause` (POST, 1 KB,
auditada) e `payments-my-family-subscription-cancel` (DELETE, 1 KB, auditada): JWT ativo e os
mesmos `paymentsInternalTransforms` das outras `payments-my-*` (a hora do login vai como sempre).
O consumidor HMAC `payments` passou a alcançar `auth-internal-family-commerce-authority` e
`auth-internal-users-emails` (este de 120 para 600 por minuto: os avisos e o histórico da família).
Teste: "a cobrança da família tem rotas próprias…" em `tests/unit/config.test.ts`.
- **Revisão de segurança:** as duas rotas do Auth entraram também no `allowedRouteIds` do
  consumidor `payments` em `gateway.config.ts` (sem isso o `hmac.strategy` respondia 403
  `HMAC_ROUTE_FORBIDDEN`). Prova com a config REAL: "o payments da config real alcança a família
  e os contatos no Auth, e só isso do Auth" (assina como `payments` e passa pelo `hmac.strategy` e
  pelo `auth.stage`; `ensure-buyer` e `password-tokens` seguem 403). O histórico da família virou
  rota própria, `payments-my-family-payments` (GET `/payments/my/family-payments`, mesmos
  transforms); ela e `payments-my-family-subscriptions` têm 30 por minuto por usuário (a borda não
  limita por query, por isso a rota separada do `?scope=family`). O Kids não alcança nenhuma.

## Criações na área do responsável (16/12/2026)

Rotas novas (`gateway.config.ts`, JWT ativo, `membersInternalTransforms`, por principal):
`members-guardian-creations` (GET `/members/parents/children/:profileId/creations/:tool`),
`members-guardian-creation-download` (GET `…/:tool/:creationId/download`),
`members-guardian-creation-drops-get|post` (`…/:tool/drops`, o POST com corpo pequeno: o arquivo
nunca passa pela borda) e `members-guardian-creation-drop-delete` (`…/drops/:dropId`). A política
Kids fecha `/members/parents/*` à criança. Lado da criança: `members-creation-drops-get` (GET
`/members/creation-drops`) e `members-creation-drop-ack` (POST `…/:dropId/ack`); o suporte só lê,
o crachá não alcança. Teste: `tests/unit/guardian-creations-routes.test.ts`.

## Criança extra depois de assinar (Mesa da família, lote 6, 16/12/2026)

`family-account-routes.ts`: `extra-quote` (30 por minuto, 20 s) e `extra-order` (10 por minuto,
corpo até 8 KiB, 45 s), as duas com auditoria, como as outras da porta da conta do funil. Teste:
`tests/unit/family-order-config.test.ts`.

## Cancelar o recado já entregue (Mesa da família, lote 6, 16/12/2026)

`members-parents-child-conversation-withdraw` (POST
`/members/parents/children/:profileId/conversations/:conversationId/withdraw`, em
`support-routing-routes.ts`): JWT de conta ativa, 30 por minuto por pessoa, corpo até 1 KB e
auditoria. Quem confere `communicate` e a criança é o Members. Teste:
`tests/unit/support-routing-routes-config.test.ts`.

## Apagar a própria resposta (Mesa da família, lote 5, 16/12/2026)

`hub-comment-delete` (DELETE `/hub/comments/:id`, ao lado do `hub-comment-edit`): JWT de conta
ativa, sem papel, `hubInternalTransforms`, 60/min por principal. Quem decide que é o autor é o Hub.
O Kids alcança pela regra de `/hub/*` (o Hub só deixa o autor). Teste:
`tests/unit/hub-comment-delete-routes.test.ts`.

## Transcrição da aula e dúvida do curso (Mesa da família, lote 4, 16/12/2026)

`members-lesson-transcripts` (GET `/members/courses/:slug/lessons/:lessonId/transcripts`, 60/min)
e `members-course-help` (POST `/members/courses/:slug/course-help`, 10/min, corpo pequeno, o mesmo
teto da `members-section-help`): JWT de conta ativa, sem papel, `membersInternalTransforms`. A
política do Kids não mudou: o aluno alcança pela regra de `/members/*` (o Members recusa a criança
na dúvida do curso), o suporte só lê e o crachá não alcança. Teste:
`tests/unit/lesson-transcripts-course-help-routes.test.ts`.

## Observação dos circuitos em staging (12/12/2026)

O JSON de `/metrics`, com a mesma proteção `METRICS_TOKEN`, inclui `circuits` por destino
configurado. `StoreCircuitBreaker.inspect` lê o store e a cópia local, informa relógio/cooldown
e presença de tentativa, sem expor seu token, adquirir slot ou encerrar tentativa. Estado
malformado e store indisponível aparecem explicitamente. A leitura não atualiza o cache local
do breaker. As respostas de métricas levam `private, no-store`; Prometheus conserva o formato.
Prova: `tests/unit/circuit-inspection.test.ts`, com store real em memória e entrada HTTP real.

## L0: preferências do perfil na sessão de crachá (08/12/2026)

O ramo escolar de `kidsMayAccess` permite apenas GET/PUT de `/members/preferences`, na rota JWT
existente, com status ativo, introspecção do crachá no Auth, identidade injetada e limite por
principal preservados. O Members seleciona a fonte escolar e confere o sujeito de novo.
Essa abertura de transporte guarda somente a cor/apresentação; não concede recursos, IA,
licenças ou direitos. Outros métodos, sufixos e recursos continuam negados. A sessão de suporte
continua apenas em leitura. Prova focal: `tests/unit/school-preferences-routes.test.ts`.

## A junção do perfil da escola no da família (lote M do Sistema Zero Escola, 08/12/2026)

`src/infrastructure/config/profile-merge-routes.ts`: `profileMergeGatewayRoutes` (o responsável,
JWT de conta ativa: `auth-profile-merge-candidates`, `-start`, `-read`, `-consent`; e
`auth-admin-profile-merge-revert`, só o superadmin, com trilha) em `gateway.config.ts`, e
`profileMergeInstitutionsRoutes` (`auth-internal-profile-merge-purpose`, só o HMAC do
`institutions`) dentro das rotas do serviço das escolas, na lista do consumidor
(`PROFILE_MERGE_CONSUMER_ROUTE_IDS`). O Kids não alcança nenhuma (o `kidsMayAccess` sem mudança).
O começo e o consentimento têm 30 s; o resgate do bilhete (`auth-school-tickets-redeem`) também
passou a 30 s (revisão do lote M), porque o resgate com trabalho da escola começa a junção e o Auth
espera a prévia dos três pares por até 8 s antes de responder com `previewing`; a conferência fica
no padrão de 15 s.
Prova: `tests/unit/profile-merge-config.test.ts` e a lista do consumidor em `institutions-config`.

## A virada das criações pela administração (08/12/2026, lote V7b-admin)

- `src/infrastructure/config/creation-source-cut-admin-routes.ts` (importado no `gateway.config.ts`):
  `/members/admin/creation-source-cut/{inventory,status,steps/:step/preview,steps/:step/apply}`, só
  `TEAM_ADMIN_ROLES`, auditoria nas escritas, 120 s e 4 MiB na aplicação. ⚠️ A rota privada dos bytes
  (`/members/internal/creation-source-cut/objects`) nunca entra na borda. Testes:
  `creation-source-cut-admin-routes-config.test.ts` e `creation-source-cut-objects-config.test.ts`.

## Borda WSS do Multiplayer (lote 6.3, MP-20, 08/12/2026)

`src/infrastructure/config/multiplayer-routes.ts` (`multiplayerGatewayFromEnv`, no `gateway.config.ts`):
só existe com `MULTIPLAYER_URL` (portão `RAILWAY_MULTIPLAYER_SERVICE_ID`; as três variáveis do
api-gateway moram em `.railway/staging-gates.mjs`). Sem `MULTIPLAYER_INTERNAL_TOKEN` (≥16, o
`INTERNAL_API_TOKEN` do serviço) ou sem `MULTIPLAYER_SOCKET_ORIGINS` (origens https exatas, vírgula),
a borda inteira do Multiplayer fica desligada com aviso.
- **HTTP:** `POST /multiplayer/v1/rooms`, `…/rooms/:roomId/{seats,connect,close}` → `/v1/...` do serviço.
  Desde a 6.4, criar exige o JWT E a prova HMAC do `member-shell` (`mode: 'all'`), com corpo até
  256 KiB (a cópia assinada do projeto salvo); `GET …/rooms/:roomId/artifact` é o jogo da sala.
  JWT + `authorize.roles = TEAM_ROLES` (trava da CONSTRUÇÃO, decisão de 07/12: só a equipe, só na
  staging; a regra de quem joga é só a `HostingPolicy` do serviço), token interno, `retries: 0`,
  corpo ≤ 4 KiB. O `kidsMayAccess` já nega `/multiplayer/*` (não está na lista do aluno nem do crachá).
- **Socket:** `GET /multiplayer/v1/socket/:nodeBinding/:roomId?ticket=…` é upgrade REAL no Bun.serve
  (`interfaces/ws/multiplayer.routes.ts`, registrado ANTES do catch-all HTTP; sem upgrade → 426).
  Config em `sockets[]` (`socketRouteConfigSchema`, estrito). Ordem da autorização
  (`application/multiplayer/authorize-upgrade.ts`): caminho (`nodeBinding` opaco
  `[A-Za-z0-9_-]{1,64}`, sala UUID; nunca vira endereço) → origem exata (403) →
  limite por IP → bilhete (401) → limite por pessoa → sockets simultâneos por pessoa (429). O
  limitador fora do ar, ou sem resposta em `limiterTimeoutMs` (2 s), RECUSA (503, falha fechada),
  ao contrário das rotas HTTP. Em dreno, a rota recusa (503); depois do `closeAll`, nem o upgrade
  que já esperava o limitador vira túnel. Falha inesperada no upgrade vira 503 com log
  `gateway.socket_failed` (só o nome do erro) e nunca sobe ao `onError` global; o `beforeSend` do
  Sentry reduz todo evento do caminho do socket (ou com `ticket=`) ao evento protegido.
- **Bilhete** (`application/multiplayer/upgrade-ticket.ts`): emitido pelo serviço na rota `connect`
  (logo, nunca sem JWT + RBAC), HMAC com chave derivada do token interno, claims estritas, ≤ 30 s.
  A borda NÃO consome o `jti` (só o processo dono, em transação). Ao processo dono vão só
  `x-mp-upgrade-{ticket,origin,at,proof}` (prova HMAC ligada a `jti` + origem + instante); cookie,
  `authorization`, `x-auth-*`, `x-internal-token` e a query do cliente nunca passam. O `sessionId`
  do caminho do Colyseus vem só do bilhete.
- **Destino (6.6, MP-24):** com o upgrade autorizado, a borda pergunta ao serviço (qualquer réplica,
  pelo upstream; `POST /internal/v1/socket-route` com o token interno e só `binding`/sala/geração do
  bilhete) onde está o processo dono (`infrastructure/ws/multiplayer-node-resolver.ts`). O serviço
  confere o banco (dono e geração) e o registro assinado dos nós. `{ self: true }` = o próprio
  upstream, que o serviço só responde sem registro (uma réplica): com várias, o upstream é o nome do
  serviço, espalhado pelo Railway, e o túnel cairia em outra réplica (4503 na abertura, staging de
  25/12), então o próprio dono devolve o endereço dele; `{ route: { address } }` só vale como `http://<IP privado>:<porta>` (loopback só fora
  da produção; nome de host nunca). 409 (geração velha, sala mudou de dono) e 503 (registro fora,
  nó desconhecido, resposta fora da régua) recusam ANTES do túnel, com o motivo só no log
  `gateway.socket_route_refused`. Nada é guardado entre upgrades (nenhuma rota fantasma), prazo 2 s.
- **Túnel** (`infrastructure/ws/multiplayer-tunnel.ts`): bytes sem mudar, quadro ≤ `maxFrameBytes`
  (1009; o `maxPayloadLength` do Bun é 2× o teto, para o túnel fechar tipado), balde de mensagens
  (4429), fila de envio > 256 KiB (4103), processo dono fora/lento/fechou com código desconhecido
  (4503), sem motivo de fechamento repassado. Os códigos são os de `room-protocol` do
  `multiplayer-client` (conferido por teste no pacote do Multiplayer). Nada de log com query.
- ⚠️ **Bun 1.3.11:** a promessa de `server.stop()` nunca resolve depois de um WebSocket
  (`pendingWebSockets` não volta a zero). O `stop()` da aplicação fecha os túneis, chama
  `server.stop()` sem esperar (falha só vira `gateway.stop_failed`) e espera `pendingRequests` zerar
  até o teto (`stopRequestsTimeoutMs`, 10 s; o que sobrar vai para `gateway.stop_requests_pending`). Nos testes, o `stop` de um
  servidor com WebSocket também não pode ser esperado.
- Testes: `tests/multiplayer-wss.test.ts` (gateway escutando + processo dono WebSocket real em outra
  porta, sem `fetch` no lugar do handshake) e, no pacote do Multiplayer,
  `tests/integration/gateway-wss.test.ts` (duas réplicas do gateway em processos, serviço real, SDK).

## Transportes canônicos das criações (virada, lote V5, 07/12/2026)

`src/infrastructure/config/canonical-creations-routes.ts` (`canonicalCreationsGatewayRoutes`, no
`gateway.config.ts`): as 24 rotas do NativeFree (`native-free-creations-routes.ts`), o grafo causal
canônico do Pinta (`/members/internal/free-creations/{learner,adult}/pinta/*`) e os rascunhos da aula de
todo sujeito (`/members/internal/lesson-creations/<ferramenta>/:blockId/*`). Só `POST`, só HMAC com
`allowedConsumers: ['member-shell']`, sem JWT (não há papel a conferir), o teto igual ao do Members, o
limite pelo sujeito do corpo (os rascunhos pelo `subjectId`). Escuras antes da V7: o Members recusa
fora de `canonical`. Teste: `tests/unit/canonical-creations-routes.test.ts`.

## As Maestrias e os editores da Jornada Kids saíram (07/12/2026, trilhas por faixa, lote FK)

Saíram `members-masteries-*`, `members-admin-studio-mastery-review-runtime` e os sete
`members-admin-kids-journey-*` (e `tests/unit/mastery-config.test.ts` e `kids-journey-config.test.ts`).
A prova de que sumiram está em `tests/unit/config.test.ts` ("lote FK"). A admissão interna
`/members/internal/kids-journey/*` (o Auth chama direto) não passa pela borda.

## Pausa planejada não abre o disjuntor (06/12/2026, virada das criações, lote V1)

Com a fonte antiga das criações pausada, o Members responde 503 `CREATION_SOURCE_MIGRATING` com
`retry-after` e o marcador `x-sz-planned-pause: creation-source` (`PLANNED_PAUSE_HEADER` e
`isPlannedPauseResponse` em `@sistemazero/core/http`). O `ProxyEngine` trata esse 503 como resposta
de propósito: conta como sucesso no disjuntor e na saúde passiva e não entra no retry de
502/503/504. Só os valores da lista do core valem; um 503 sem o marcador, ou com outro valor, segue
falha. O marcador está em `INTERNAL_TRUST_HEADERS`: sai da entrada do cliente (e do log). Teste:
`tests/unit/planned-pause-breaker.test.ts` (25 pausas não abrem; 25 503 comuns abrem).
No `finalize`, o `gateway.access` da pausa planejada sai em `warn` (não `error`), e o refund do
rate limit continua valendo para ela, como para todo 5xx: a nova tentativa do cliente depois do
`retry-after` não gasta a cota dele. As métricas seguem contando o 503. Teste:
`tests/unit/finalize.test.ts`.

## A galeria da aula na escola (06/12/2026, Sistema Zero Escola D3)

`members-internal-school-lesson-delivery-gallery-{prepare,commit}` e
`members-internal-school-origin-lesson-delivery-gallery-{prepare,commit}`
(`SCHOOL_LESSON_DELIVERY_KINDS` em `school-lesson-creations-routes.ts`): as mesmas guardas da entrega
do Pinta (só HMAC do `member-shell`, limite por perfil do corpo, 55 s no confirmar). Nenhuma sessão do
Kids alcança. Testes: `school-lesson-creations-routes` e `school-origin-lesson-deliveries-routes`.

## O mural da escola (06/12/2026, Sistema Zero Escola C4)

`src/infrastructure/config/school-wall-routes.ts`, incluído em `institutions-routes.ts`: as cinco
rotas do crachá (`/institutions/school-student/wall*`, que o `kids-access-policy.ts` abre ao crachá
por regex exata), as quatro da equipe (`/institutions/space/:institutionId/school/wall*`, decidir com
auditoria) e as sete internas (`/hub/internal/school-wall/*`, com a conta `count` da revisão do C4,
e `/members/internal/school-wall/*`),
só para o consumidor HMAC `institutions` (`SCHOOL_WALL_CONSUMER_ROUTE_IDS`). Prova caminho por
caminho em `tests/unit/school-wall-routes.test.ts`. Detalhes: `docs/implantacao/escola/README.md`,
seção C4.

D2 e a revisão dele: o ambiente Python do jogo do mural fica na borda de sempre
(`schoolWallRuntimeGatewayRoutes` em `gateway.config.ts`), só HMAC do `member-shell`, em duas rotas
com o limite de quem joga: `/members/internal/school-wall/runtime/student` (`viewer.sessionId`) e
`/runtime/staff` (`viewer.userId`), `SCHOOL_WALL_RUNTIME_VIEWER_LIMIT` por minuto. Nunca pelo envio:
a turma inteira joga o mesmo envio. O teste passa pelo limitador de verdade.

## Os rascunhos da aula em casa do perfil assumido da escola (06/12/2026, Sistema Zero Escola C3b)

`school-origin-lesson-creations-routes.ts`: as 18 rotas exatas
`members-internal-school-origin-lesson-creations-<ferramenta>-<operação>`
(`/members/internal/school-origin/lesson-creations/<ferramenta>/:blockId/<operação>`), só HMAC do
`member-shell`, limite por `actor.actor.profileId`; nenhuma sessão do Kids alcança. As rotas preparadas
das ferramentas livres (`native-free-creations-routes.ts`) seguem fora do registro. Teste:
`school-origin-lesson-creations-routes`. Revisão do C3b: a entrega do desenho do Pinta em casa
desse perfil, `members-internal-school-origin-lesson-delivery-pinta-{prepare,commit}`
(`school-origin-lesson-deliveries-routes.ts`), só HMAC do `member-shell`, limite por
`actor.actor.profileId`; a galeria não tem rota. Teste: `school-origin-lesson-deliveries-routes`.

## Python e entrega do Pinta do crachá (05/12/2026, Sistema Zero Escola C2b)

O ramo `school` do `kidsMayAccess` abre `POST .../blocks/:blockId/studio-runtime`,
`POST .../sections/:sectionId/project-check/warm` e `POST /members/studio/python-analysis` (as rotas
de sempre, JWT, limite por principal, que no crachá é o perfil). A entrega do desenho do Pinta usa
`members-internal-school-lesson-delivery-pinta-{prepare,commit}` (`school-lesson-creations-routes.ts`):
só HMAC do `member-shell`, limite por `actor.school.profileId`; nenhuma sessão do Kids alcança. A
galeria e a publicação seguem fora. Testes: `school-licenses-routes` e `school-lesson-creations-routes`.

## O player comum para a sessão do crachá (05/12/2026, Sistema Zero Escola C2)

O ramo `school` do `kidsMayAccess` abre os caminhos NATIVOS do player, um a um
(`SCHOOL_PLAYER_ROUTES` em `kids-access-policy.ts`), cada um com o seu método: curso (slug ou id,
nunca `saved`), aula, conclusão, navegação, progresso e tentativa das partes, quiz, objetivos,
contexto e entrega do Estúdio e do Molda, leituras do Pinta, continuação e vagas de arte. As rotas
da aula do E6 saíram (`school-licenses-routes.ts`). Fora: certificado, mural, ajuda, ação na
plataforma, aquecimento, ambiente Python, entregas do Pinta e da galeria, anexos, e-book, opinião,
progresso, Minha lista e a posição do curso. Caminho novo só entra depois da prova no Members.
Teste: `tests/unit/school-licenses-routes.test.ts`.
Revisão do C2: o crachá alcança também `GET .../blocks/:blockId/pinta-model`. Rota interna nova
`institutions-internal-school-student-lesson-assignment` (`school-lesson-assignment-routes.ts`,
montada com o serviço das escolas): só o HMAC do `members` (`allowedConsumers`; o consumidor
`members` não tem lista própria), teto alto por principal. Teste:
`tests/unit/school-lesson-assignment-routes.test.ts`.

## Rascunhos da aula do tablet: transporte privado (05/12/2026, Sistema Zero Escola C1)

`src/infrastructure/config/school-lesson-creations-routes.ts`: 18 rotas exatas
`POST /members/internal/school-student/lesson-creations/<lesson-studio|lesson-pinta|lesson-molda>/:blockId/<read|download|reserve|intent|confirm|remove>`,
só HMAC do `member-shell`, limite por `actor.school.profileId` do corpo. Nenhuma abre por JWT nem pela
política do Kids. Teste: `tests/unit/school-lesson-creations-routes.test.ts`.


## A escola do filho para a família (05/12/2026, Sistema Zero Escola F)

- `institutions-family-school` (GET, conta ativa, sem trilha) e `institutions-family-school-sync`
  (POST, conta ativa, com trilha, 1 KB) em `institutions-routes.ts`; o Kids não alcança.
- Revisão: `auth-internal-guardian-authorization` (POST `/auth/internal/guardian-authorization`, só o
  HMAC do `institutions`, `authTransforms`, 4 KB, 300/min) na lista
  `INSTITUTIONS_CONSUMER_ROUTE_IDS`: a guarda de agora de quem acompanha o perfil sem ser o dono. O
  HMAC não injeta `x-auth-*` (a rota do auth recusa qualquer um). Teste: `institutions-config`.

## O tablet da escola no Kids (05/12/2026, Sistema Zero Escola K)

O ramo `school` do `kidsMayAccess` abre mais uma rota para a sessão do crachá:
`members-school-student-activity-attempt` (`POST /members/school-student/activities/:id/attempt`, em
`school-licenses-routes.ts`). A rota interna `institutions-internal-school-student-recipient`
(`POST /institutions/internal/school-student/recipient`) é só do HMAC do `members`. O "Chamar a
professora" usa a rota de recados que o crachá já alcançava (`kind: 'ajuda'` no corpo). Teste: o
caso K de `tests/unit/school-licenses-routes.test.ts`.

## As telas do professor do app Escola (05/12/2026, Sistema Zero Escola A3)

Em `institutions-routes.ts`: `institutions-space-school-class-students` (GET do espaço) e as quatro
leituras do Members para quem dá aula, `members-school-journey` (GET), `members-school-lessons` (POST,
4 KB), `members-school-library` e `members-school-formation` (GET), com JWT de conta ativa, token
interno do Members, 15 s e 60 por minuto. O Kids não alcança nenhuma (`/members/school(/|$)` negado).
Teste: o caso A3 de `tests/unit/institutions-config.test.ts`.

## As telas da gestão do app Escola (05/12/2026, Sistema Zero Escola A2)

Em `institutions-routes.ts`: `institutions-space-school-people` (GET) e
`institutions-space-school-invitation-create|resend|revoke` (escrita do espaço, com trilha) para o G6;
`members-school-curriculum-refs` (POST, JWT de conta ativa, token interno do Members) para o G12. O
`kidsMayAccess` nega `/members/school(/|$)` (o `/members/school-student` do crachá segue à parte).
Teste: o caso A2 de `tests/unit/institutions-config.test.ts`.

## Vagas e aula da escola (05/12/2026, Sistema Zero Escola E6)

`src/infrastructure/config/school-licenses-routes.ts`: as internas das vagas no Members (HMAC só do
`institutions`, na lista `INSTITUTIONS_CONSUMER_ROUTE_IDS`), as três rotas da aula no tablet
(`/members/school-student/lessons/:lessonId[/position|/complete]`, montadas com o módulo das
instituições) e o `PUT` da BNCC no Admin (sempre). `kidsMayAccess`: a sessão do crachá alcança só
essas três rotas do Members, cada uma com o seu método; a criança da família e o responsável nunca
alcançam `/members/school-student`. Teste: `tests/unit/school-licenses-routes.test.ts`.

## Sessão do crachá da escola (04/12/2026, Sistema Zero Escola E5)

- **Claim `kids.school`** (`sessionId`, `deviceId`, `institutionId`, `badgeId`): o resolvedor monta o
  usuário sem conta nem e-mail (`kidsContext: 'school'`, `kidsInstitutionId`); com `pfl` ou `act`, o
  token não vale (também no `jwt.strategy`). Cabeçalho novo de identidade
  `x-auth-kids-institution-id` (removido da entrada, redigido no log), só com a sessão da escola.
- **`kidsMayAccess`:** a `school` vai para um ramo próprio, antes de tudo: só
  `GET /institutions/school-student/activities` e, com uuid, `POST …/:id/open`, `GET …/:id/thread` e
  `POST …/:id/messages`. Nada de Members, Hub, Auth, pais, compra ou espaço da escola. A aula e o
  mural abrem com o E6. A sessão é conferida no Auth a cada pedido (`/auth/kids/session/validate`).
- **Rotas no módulo das instituições** (`institutions-routes.ts`): o espaço
  (`institutions-space-school-class-{tickets,badges}`, `-devices-list`, `-device-code`,
  `-device-revoke`), o aluno (`institutions-school-student-*`, JWT), o tablet e o bilhete no Auth
  (`auth-school-*`, públicas com `passthrough`, sem token interno; 600/min por IP no tablet porque a
  sala usa a mesma internet, 20/min no preparar, 30/min no bilhete) e as internas
  (`auth-internal-school-*`, HMAC só do `institutions`, em `INSTITUTIONS_CONSUMER_ROUTE_IDS`).
- Teste: `tests/unit/school-session.test.ts` (política caminho por caminho, introspecção, resolvedor,
  cabeçalhos, moldes e colisões).

## Corte da área dos pais do Kids, fase 2, camada 1 (proposta Família, 06/12/2026)

- `claims-user-resolver.ts` não resolve usuário para token com `kids.parent` nem para claim `kids`
  ilegível (antes a ilegível virava sessão "sem Kids", com app Família). Aluno e escola seguem.
- O Auth não emite mais `kids.parent`.
- **Camada 3 (06/12/2026):** o tipo saiu do Core (`KidsSessionClaim` = `student | school`), então a
  claim `kids.parent` é ilegível: `jwt.strategy.ts` responde 401 `INVALID_TOKEN` e o resolvedor devolve
  `null`. Saíram o ramo `parent` de `kids-access-policy.ts`, o `kidsAuthTime` do `AuthenticatedUser` e
  a injeção de `x-auth-kids-auth-time` (`header-rules.ts`). O header continua na lista de identidade:
  é removido da entrada.

## Descoberta de perfis para consentimento (revisão117,05/12/2026)

`auth-guarded-profile-discovery`: POST privado no path do Core, HMAC exclusivamente
Members, até4096bytes. Remove identidade humana antes de encaminhar ao Auth. Limite
600/min por `identity.actor.userId`, não por consumidor compartilhado. A resposta
enumera perfis; não concede guarda nem permissão de consentimento.
Prova da borda em `tests/integration/guarded-profile-discovery-consumers.test.ts`.


## Bibliotecas do responsável e "Para fazer" (proposta Família, Etapa 3, 05/12/2026)

Em `activity-player-routes.ts`: leituras `members-parents-child-activity-libraries` e
`-activity-guide` (60/min), `-activity-suggestions`, escritas auditadas
`members-parents-child-activity-suggest` e `-activity-suggestion-withdraw` (30/min, corpo do
comando) e a leitura da criança `members-activity-suggestions-mine`. Teste:
`tests/unit/activity-player-routes-config.test.ts`.
- **Experimentar como adulto** (`/members/parents/children/:profileId/activity-demos`): abrir
  `members-parents-child-activity-demo-open` (POST, 30/min, corpo do comando, auditada), ler
  `-activity-demo` (GET `/:demoId`), o projeto `-activity-demo-project` (GET
  `/:demoId/projects/:stepId`, 240/min), a chave `-activity-demo-project-key` (GET
  `…/key/:sha256`, 240/min), salvar `-activity-demo-project-commit` (POST, 120/min, auditada) e o
  material `-activity-demo-material` (GET `/:demoId/materials/:materialId`, 240/min). JWT de conta
  ativa; o responsável alcança pelo `/members/parents/*` e a criança nunca. Sem DELETE.


## Extra em conferência pela equipe (proposta Família, 04/12/2026)

`family-rider-review-routes.ts` (`familyRiderReviewGatewayRoutes`, logo depois de
`familyEarlyExitGatewayRoutes`): `POST /funnel/internal/family-rider-reviews/<ação>` com JWT
`active`, token interno do funil injetado e caminho reescrito para
`/api/internal/family-rider-reviews/<ação>`. `funnel-family-rider-reviews-read` (`rider-reviews`,
`TEAM_ROLES`, 1 KiB, 120/min); `funnel-family-rider-review-retry` e `-end` (`TEAM_ADMIN_ROLES`,
2 KiB, 30/min, auditadas, `timeoutMs: 35_000`: conferir de novo chama o Payments). Teste:
`tests/unit/family-order-config.test.ts`.

## Mensalidade da família em revisão (proposta Família, 04/12/2026)

Em `subscription-recovery-routes.ts`: `payments-admin-recurring-amount-review` (GET
`/payments/admin/recurring-amount-review`, 120/min) e `-detail` (GET `…/:id`, 30/min, o Payments
lê a Efí na hora), papéis da equipe; `-resolve` (POST `…/:id/resolve`, só `superadmin`/`admin`,
2 KiB, auditada, 30/min). Todas JWT `active`. A cada consulta ou resolução, Payments confirma a
sessão regular do operador em `POST /auth/internal/own-regular-session`. Mantenha `payments`
entre os consumidores dessa rota e `auth-early-exit-own-session` nas rotas do consumidor.
A ausência da segunda permissão gera `HMAC_ROUTE_FORBIDDEN` e a tela recebe 503.
Testes em `tests/unit/config.test.ts` e `tests/unit/recovery-route-completeness.test.ts`.

## Valor recorrente da base mensal (proposta Família, 04/12/2026)

`payments-subscription-recurring-amount` (`POST /payments/subscriptions/:id/recurring-amount`) em
`familyOrderGatewayRoutes`: só o consumer `funnel` por HMAC, `upstreamAuth: 'resign'`, corpo até
1 KiB, 120/min, `timeoutMs: 35_000` (o Payments lê, troca e relê a assinatura na Efí). Teste:
`tests/unit/family-order-config.test.ts`.

## Crianças extras na Conta do Família (proposta Família, 04/12/2026)

`family-account-routes.ts` (`familyAccountGatewayRoutes`, registrada logo depois das rotas da
saída antecipada): `funnel-family-account-recurring-riders` (120/min) e
`funnel-family-account-recurring-rider-leave` (20/min, auditada), `POST
/funnel/internal/family-account/<ação>` com JWT de usuário `active`, 2 KiB, token interno do funil
injetado e caminho reescrito para `/api/internal/family-account/<ação>`. Crédito do curso (passo 7):
`funnel-family-account-course-credits` (120/min), `-course-credit-authorize` e
`-course-credit-authorization-revoke` (20/min, auditadas), no mesmo molde. Assinatura do pacote
pela conta: `funnel-family-account-subscribe-quote` (30/min, `timeoutMs: 20_000`: Auth, Members e
Catalog na mesma chamada; sem auditoria, não cobra), `-subscribe-order` (10/min, auditada,
`maxBodyBytes: 8192` para pagador e cartão tokenizado, `timeoutMs: 45_000`: Catalog, Members,
Auth e Payments) e `-subscribe-status` (120/min, a tela acompanha o pedido e o Pix). As bibliotecas
fazem parte da assinatura. A conta não expõe rotas de compra de bibliotecas.
As consultas internas de catálogo continuam em `catalog-family-price-libraries` (`POST /catalog/internal/family-prices/libraries`)
e a identidade exata em `catalog-family-price-library-lookup` (`POST .../libraries/lookup`), HMAC
só do `funnel`, corpo assinado estrito de até 2 KiB, `catalogInternalTransforms`, 600/min e
`private, no-store`. Não há GET equivalente. A primeira recebe página/busca/cursor; a segunda,
ID+slug exatos. Teste em `family-pricing-config.test.ts`. O funil confere o
portador regular e o login recente pelos headers de identidade. Token Kids (pai ou aluno) não
alcança (segmento `internal`). Testes: `tests/unit/family-order-config.test.ts` e
`tests/unit/kids-access-policy.test.ts`.

## Saída antecipada e devolução por componente (proposta Família, 04/12/2026)

`family-order-routes.ts`: `members-commerce-license-early-ends` e `payments-partial-refunds`
(`POST /payments/partial-refunds`, só o consumer `funnel` por HMAC, re-assinado, 4 KiB).
`family-early-exit-routes.ts`: Admin → funil em `/funnel/internal/family-early-exits/:action`
com JWT da equipe; `early-exits` para `TEAM_ROLES`, `early-exit` e `early-exit-resume` só para
`TEAM_ADMIN_ROLES`, auditadas e com 45 s (Members + Payments na mesma chamada). Token interno
do funil injetado e caminho reescrito para `/api/internal/family-early-exits/:action`.

## Crédito do curso avulso no Payments (proposta Família, 04/12/2026)

`payments-course-credit-{sources,reserve,start,apply,release}` (`/payments/course-credits*`, só
POST) em `familyOrderGatewayRoutes`: só o consumer `funnel` por HMAC, `upstreamAuth: 'resign'`,
corpo até 8 KiB, 300/min. Teste: `tests/unit/family-order-config.test.ts`.

## Cursos avulsos para o crédito do curso (proposta Família, 04/12/2026)

`members-commerce-standalone-courses` (`POST /members/internal/commerce/standalone-courses`) entra
em `familyOrderGatewayRoutes`, com as demais rotas da entrega: só o consumer `funnel` por HMAC e a
credencial exclusiva da entrega. Teste: `tests/unit/family-order-config.test.ts`.

## Contatos de quem comprou para os avisos do plano de 12 meses (04/12/2026)

`auth-internal-users-emails` (`POST /auth/internal/users/emails`): só o funil, por HMAC
(`allowedConsumers: ['funnel']`), `authInternalTransforms`, corpo pequeno, 120/min. Devolve e-mail
e primeiro nome por lote de contas (o Auth aceita até 100). Teste em
`tests/unit/family-identity-config.test.ts`.

## Pausa mensal da família (proposta Família, 04/12/2026)

`payments-my-subscription-pause` (`POST /payments/my/subscriptions/:id/pause`): JWT, conta
`active`, `paymentsInternalTransforms`, 30/min por principal, `maxBodyBytes: 1024`, auditada. O
responsável alcança pelo prefixo `/payments/my` da política Kids; o aluno não. Teste em
`tests/unit/config.test.ts` (bloco das rotas POST do cartão).

## Fim da assinatura a pedido (proposta Família, 04/12/2026)

`members-commerce-subscription-ends` (`POST /members/internal/commerce/subscription-ends`) entra
na lista de `familyOrderGatewayRoutes`: só o consumer `funnel` por HMAC, com a credencial exclusiva
da entrega injetada. Teste: `tests/unit/family-order-config.test.ts`.

## Mural "Da minha família" (proposta Família 1.8, 04/12/2026)

Rota `hub-showcase-family` (`GET /hub/showcase/family`, JWT de conta ativa, `hubInternalTransforms`,
60/min por principal). O Hub só aceita o portador regular. Defesa em profundidade no
`kids-access-policy.ts`: token Kids (aluno OU responsável Kids) nunca alcança esse caminho (em
qualquer caixa e método). Testes: `kids-access-policy.test.ts` e `arquipelago-config.test.ts`.

## Minha lista (proposta Família 1.8, 04/12/2026)

Ao lado da classificação: `members-courses-saved-list` (`GET /members/courses/saved`, 300/min) e
`members-course-saved-put`/`-delete` (`PUT|DELETE /members/courses/:slug/saved`, 120/min, corpo até
1 KB). JWT + `statuses: ['active']`, sem papéis, `membersInternalTransforms`. O literal `saved` vence
o `:slug` no matcher (curso com slug `saved` fica sombreado no GET). O `kidsMayAccess` já cobre
`/members/courses/*` para aluno e responsável. Testes: `route-registry.test.ts` e
`kids-access-policy.test.ts` (blocos "Minha lista").

## Revisão do Admin (04/12/2026)

`team-authority-routes.ts` expõe a fonte Auth de operação da equipe somente ao HMAC Helpdesk;
`/helpdesk/team/owners/resolve` usa JWT de equipe ativa e devolve decisões com ACL por caso.
Fechamento semanal em `team-operations-routes.ts` exige JWT + HMAC `admin-bff` no modo `all`,
sem substituir o ator humano pelo consumer. O BFF assina novamente após refresh.
As folhas `/helpdesk/team/hours/mine` permitem autoria ativa e retornam só horas próprias;
isso não amplia TEAM_ROLES nem o acesso às outras rotas da equipe.

## Pertença adulta à família (04/12/2026)

`src/infrastructure/config/family-membership-routes.ts` (1 linha no `gateway.config.ts`, depois de
`familyIdentityGatewayRoutes`): apelido (`auth-public-identity-read|save`), pertença
(`auth-family-membership-read`), convite do segundo adulto (`auth-family-adult-invitation-
issue|withdraw|preview|accept`), saída e retirada (`auth-family-membership-leave`,
`auth-family-adult-remove`): JWT de conta ativa, sem papel, corpo ≤4 KB. Equipe
(`TEAM_ADMIN_ROLES` + `audit`): `auth-admin-family-exit-review` e
`auth-admin-adult-nickname-moderation`. A fonte `/auth/internal/adult-public-identities` NÃO entra
na borda (o Hub chama o Auth direto). Teste: `tests/unit/family-identity-config.test.ts`.

## Player de atividades (P1-11, 03/12/2026)

- `src/infrastructure/config/activity-player-routes.ts` (1 linha no `gateway.config.ts`): rotas
  da criança com JWT ativo e corpo limitado (só a conferência leva o projeto), e escritas do
  responsável auditadas. A `kids-access-policy` já cobre: criança em `/members/*`, responsável
  em `/members/parents/*`.

## Ajuda, recados e canais próprios (P1-14, 02/12/2026)

`support-routing-routes.ts`: `members-help-requests-*` (criança), `members-parents-child-*`
(responsável; o cancelamento é auditado), `members-admin-help-routing-summary` (equipe) e, no
Helpdesk, `helpdesk-learner-protected-report` e `helpdesk-ticket-exclusions` (admin, auditado).
`kids-access-policy.ts` libera ao estudante os POSTs exatos `/helpdesk/learner/protected-reports`
e `/helpdesk/protected-hub-reports`; a fila e o portal adulto continuam bloqueados.
As rotas públicas de denúncia de tópico/comentário encaminham ao Helpdesk. A fonte
`/hub/internal/protected-report-target` aceita somente HMAC do consumer `helpdesk`, sem JWT;
o corpo nunca contém o motivo do relato.
Guia: `docs/implantacao/fase-1/ajuda-recados-moderacao.md`.

## Bibliotecas de atividades (P1-10, 02/12/2026)

`activity-library-routes.ts`: `members-admin-activity-libraries-*` (JWT, equipe lê, admin
escreve com `audit`; rascunho e revisão com corpo de 1 MB, mesmo valor do Members) e
`members-activity-libraries-internal-*` (HMAC: `material-confirm` só para `admin-bff`,
`published` só para `funnel`). O consumidor `admin-bff` só entra na config com
`ADMIN_HMAC_SECRET` (opcional; o mesmo valor no Admin). A leitura infantil não tem rota até a
P1-11. Teste: `tests/unit/activity-library-routes-config.test.ts`.

Manifestos V1 (08/12/2026): `POST activity-manifests/preview` permite equipe;
`POST activity-manifests/apply` exige administração, conta ativa e auditoria. O teto
`ACTIVITY_MANIFEST_COMMAND_MAX_BYTES` do Core é compartilhado com Members e BFF (arquivo
até 2 MiB, mais 64 KiB para o comando; até 50 atividades). As duas rotas têm prazo de 45 s
e `retries: 0`; o Admin repete o mesmo `operationId` quando falta a resposta. A exportação
`GET activity-libraries/:libraryId/manifest` e `GET library-activities/:activityId/manifest`
é da equipe, sem escrita. Nenhuma dessas rotas é acessível pelo Kids.

Leituras agregadas da equipe (sem perfil): `GET library-activities/:activityId/measurements`
(120/min) e `GET library-activities/:activityId/assessment-results` (resultado do simulado, 30/min
por principal, leitura mais pesada). Teste: `tests/unit/activity-authoring-pagination-route.test.ts`.

## Histórico de aprendizagem (P1-02 A1+A2 etapa 1, 02/12/2026)

learning-history-routes.ts: ids members-admin-learning-history-* (NÃO usar o prefixo
members-learning-, reservado às rotas de aluno no config.test). JWT, TEAM_ADMIN_ROLES,
conta ativa, rateLimit por principal; escritas com audit e maxBodyBytes (plans4KB,
decisions1MiB) e timeout120s em decisions. kidsMayAccess nega responsável e aluno.

## Identidade da sessão regular de equipe

`x-auth-regular-session-id` só vem do sid assinado de contexto regular sem
Kids/desktop/act/pfl, inclusive quando uma claim não regular estiver malformada.
Entra em IDENTITY_HEADERS: strip de entrada e redação de diagnóstico automáticos.
Ausência nunca deriva ID pelo usuário. Upstream confere sessão/papel atuais no
Auth por finalidade; sid não é permissão nem substitui a sessão Kids.

### Hora da autenticação da sessão regular (03/12/2026)

`x-auth-session-auth-time` (`REGULAR_SESSION_AUTH_TIME_HEADER` do core) leva ao upstream a claim
`auth_time` do access token: segundos da última autenticação REAL do dono naquela sessão regular
(login, cadastro ou a confirmação `POST /auth/session/step-up` do Auth). O Auth a usa para exigir
login recente (15 min) do responsável que age pela sessão regular (app Família).

- `claims-user-resolver.ts` só lê `auth_time` quando já derivou `regularSessionId` (mesmas
  condições: sem `kids`/`desktop`/`act`/`pfl`) e só aceita inteiro positivo de segundos
  (`parseRegularSessionAuthTime`); fora disso `regularSessionAuthTime` fica ausente.
- `header-rules.ts`: entra em `IDENTITY_HEADERS` (strip da entrada e redação no log automáticos) e
  só é injetado ao lado de `x-auth-regular-session-id`. Sessão Kids, suporte, perfil e desktop
  nunca o recebem.
- Ausente = hora desconhecida. O Auth trata como login ANTIGO e pede a confirmação; o Gateway
  nunca inventa, aproxima ou deriva a hora do relógio.
- Rotas `auth-session-step-up` (POST `/auth/session/step-up`, 5/min) e
  `auth-session-step-up-request` (POST `/auth/session/step-up/request`, 3/min): JWT de conta
  ativa, `passthrough` (o Auth revalida o Bearer), corpo pequeno, limite por principal. As duas
  estão em `NEVER_WRITABLE_ROUTES` (`impersonation-write.stage.ts`), ao lado da troca de senha:
  sessão de suporte nunca renova a autenticação do dono. Testes em `config.test.ts` e
  `impersonation-write-stage.test.ts`.
- Testes: `tests/unit/claims-user-resolver.test.ts` e `tests/unit/edge-auth-headers.test.ts`.

## Aferição etária — P1-02 (30/11/2026)

`assurance-routes.ts` expõe sete rotas administrativas exatas de políticas e
avaliações humanas, com JWT/TEAM_ADMIN_ROLES/status ativo, token internoAuth,
limite por principal, mutação auditada e32KiB. O Auth revalida o operador atual.
`/auth/internal/age-qualification` NÃO é publicada na borda. Sem curinga de
edição/exclusão e sem acesso Kids. Gateway29/586 aprovado; backend tem DI real.
Interface, consumidores e política operacional continuam pendentes; não é liberação familiar.

## Autoedição no estudo — P1-02 (30/11/2026)

GET/PATCH exatos `/auth/kids/profile/details` usam JWT ativo, Bearer passthrough,
`authInternalTransforms`, corpo pequeno e limites por principal (120/30 por minuto).
PATCH tem auditoria. A exceção em kids-access-policy vem antes do `/auth/*` parental:
somente aluno e esses dois métodos. Auth verifica JWT e SID/aparelho/grant atuais;
o cliente não escolhe alvo. Não ativa família, convite ou backfill. BFF/UX ainda pendentes.
Ver `docs/implantacao/fase-1/autoedicao-estudo.md` e teste learner-profile-config.

## A área das instituições (29/11/2026, Famílias e Escolas, lote 19)

Contrato: `docs/familias-e-escolas/contratos/lote-19-area.md` (seção 9). Tudo no módulo opcional
`institutions-routes.ts` (sem `INSTITUTIONS_URL`, nada disso existe); o `gateway.config.ts` não muda.
- **O espaço** (molde `espaco`/`escritaDoEspaco`: JWT de conta ativa, sem papel na borda; o serviço
  confere o vínculo do `x-auth-institutions`, o convite aceito no banco e, nas escritas, o vínculo de
  novo no auth): `institutions-space-list` (GET `/institutions/space`, o exato),
  `-space-get` (GET `/institutions/space/:institutionId`), `-space-overview`, `-space-children` e
  `-space-child-get` (`…/children/:profileId`), os três com 15 s (idades, posto e evidências),
  `-space-professionals`; as escritas `-space-invitations-create` e `-resend` (10/min),
  `-revoke`, `-space-enrollment-professional` e `-space-enrollment-end` (10/min), com trilha.
- **A criança e a família** (molde `familia`, 10 s pelas evidências): `institutions-child-plans`
  (GET `/institutions/me/plans`) e `institutions-enrollment-follow-up` (GET
  `/institutions/enrollments/:id/follow-up`).
- **As internas novas** (HMAC só do `institutions`, as duas em `INSTITUTIONS_CONSUMER_ROUTE_IDS`):
  `auth-internal-profiles-ages` (POST `/auth/internal/profiles/ages`, `vinculoNoAuth`, 300/min) e
  `members-internal-journey-levels` (POST `/members/internal/journey-levels`, `leituraDoMembers`,
  4 KB). A `members-internal-lesson-evidence` não muda (o corpo novo cabe nos 16 KB).
- **`kidsMayAccess`:** o aluno ganha só o GET exato `/institutions/me/plans` (dentro do bloco
  `student`, antes da negação de `admin|internal`); o GET do responsável passa a
  `/^\/institutions\/enrollments(?:\/options|\/[0-9a-f-]{36}(?:\/follow-up)?)?$/i`.
  `/institutions/space*` continua fechado aos dois; o aluno não alcança o `follow-up` e o
  responsável não alcança o `me/plans`.
- Testes: os blocos do lote 19 em `tests/unit/institutions-config.test.ts` (rotas, moldes,
  limites, corpos, prazos, o consumidor e a política), `tests/unit/route-registry.test.ts` (as
  colisões da seção 9: o GET exato da lista com o `:institutionId` e as irmãs, `children` com
  `children/:profileId`, os convites do espaço com `lookup|accept`, o `end` da coordenação com o da
  família, o `follow-up` com o GET da inscrição e as `options`, as idades com o POST exato dos
  perfis e o `ownership`, os postos com as outras internas) e `tests/unit/kids-access-policy.test.ts`.

## Conjuntos de aulas, tarefa e plano combinado (29/11/2026, Famílias e Escolas, lote 18)

Contrato: `docs/familias-e-escolas/contratos/lote-18-tarefas.md` (seção 9).
- **Config real** (`gateway.config.ts`, molde da autoria dos cursos, ao lado de
  `members-admin-lessons-*`): `members-admin-lesson-sets-read` (GET `/members/admin/lesson-sets/*`,
  `TEAM_ROLES`, 300/min) e `members-admin-lesson-sets-write` (POST, PATCH, DELETE, mesmo curinga,
  `TEAM_ADMIN_ROLES`, 120/min, `SMALL_JSON_BODY_BYTES`, `audit: {}`), as duas com
  `membersInternalTransforms`. O curinga cobre a lista e a criação (cauda vazia), o literal
  `courses` e o `:id`; o literal `lesson-sets` não colide com `lessons/*`. Sobem para a produção
  (a tela "Conjuntos" do Admin).
- **Módulo das instituições** (`institutions-routes.ts`; sem `INSTITUTIONS_URL`, nada disso existe):
  - o espaço, molde `espaco`/`escritaDoEspaco` (JWT de conta ativa, sem papel; o serviço confere
    o vínculo do `x-auth-institutions`): `institutions-space-assignments-options` (GET
    `/institutions/space/:institutionId/assignments/options`, 15 s), `-assignments-list` (GET
    `…/assignments`), `-assignment-get` (GET `…/:assignmentId`, 15 s), `-assignment-create` (POST
    `…/assignments`, 8 KB, 20/min, 20 s), `-assignment-update` (PATCH `…/:assignmentId`, 4 KB,
    20 s, porque mudar o rascunho encadeia o auth e o members), `-assignment-pass` e `-assignment-end` (POST `…/:assignmentId/pass|end`, 20 s). As
    escritas têm trilha. O literal `options` vence o `:assignmentId` no GET.
  - a equipe: `institutions-admin-assignments-get` (GET `/institutions/admin/institutions/:id/assignments`,
    `leituraDaEquipe`, 120/min), sem colidir com `courtesy`, `mural` e `people`.
  - as leituras internas do members (`leituraDoMembers`: `service: 'members'`, HMAC só do
    consumidor `institutions`, o `membersTransforms`): `members-internal-lesson-sets-list` (GET
    `/members/internal/lesson-sets`, 300/min), `members-internal-lesson-set-get` (GET `…/:id`,
    300/min) e `members-internal-lesson-evidence` (POST `/members/internal/lesson-evidence`, 16 KB,
    600/min por principal, o agregado do serviço, `timeoutMs: 10_000`). As três entraram em
    `INSTITUTIONS_CONSUMER_ROUTE_IDS`.
- **`kids-access-policy.ts` não muda:** `/institutions/space/*` já é fechado aos dois, e os
  segmentos `admin` e `internal` são sempre negados (também em maiúsculas, `//` e `%69`).
- Testes: o bloco do lote 18 em `tests/unit/institutions-config.test.ts` (papéis, limites, corpos,
  prazos, o token do members nas internas, o consumidor, a política Kids e as requisições: só o
  `institutions` lê as evidências; o espaço leva o vínculo do token), `tests/unit/route-registry.test.ts`
  (as colisões, real + módulo) e `tests/unit/kids-access-policy.test.ts`.

## O mural de cada instituição (29/11/2026, Famílias e Escolas, lote 17)

Contrato: `docs/familias-e-escolas/contratos/lote-17-mural.md` (seção 11).
- **Config real** (`gateway.config.ts`, serviço `hub`, `hubInternalTransforms`): `hub-my-walls`
  (GET `/hub/my-walls`, JWT de conta ativa, 300/min por principal; o layout do Kids lê uma vez por
  página) e `hub-showcase-move` (POST `/hub/internal/showcase-move`, a régua das rotas de
  publicação: `mode: 'all'`, `['jwt', 'hmac']`, `allowedConsumers: ['member-shell']`, conta ativa,
  `SMALL_JSON_BODY_BYTES`, 30/min por principal; também na lista do
  `tests/integration/studio-publication-provenance.test.ts`). As duas sobem para a produção.
- **Módulo das instituições** (`institutions-routes.ts`; sem `INSTITUTIONS_URL`, nada disso
  existe): `institutionsGatewayFromEnv(..., { hubTransforms })` (o `gateway.config.ts` passa os
  `hubInternalTransforms`; sem o argumento as rotas do hub vão sem o token).
  - `hub-internal-institution-wall-sync`: PUT `/hub/internal/institution-walls/:institutionId`,
    `service: 'hub'`, HMAC só do consumidor `institutions` (entrou em
    `INSTITUTIONS_CONSUMER_ROUTE_IDS`), o token interno do hub, 64 KB, 600/min por principal.
  - `hub-institution-thread-hide` e `hub-institution-comment-hide`: POST
    `/hub/institution/:institutionId/{threads|comments}/:id/hide`, `service: 'hub'`, JWT de conta
    ativa SEM papel (o hub confere o vínculo do `x-auth-institutions`, que a borda escreve do token
    em toda rota JWT, sem config por rota), 4 KB, 60/min, `audit: {}`, o token do hub.
  - `institutions-enrollment-mural` (POST `/institutions/enrollments/:id/mural`, a escrita da
    família com 10/min); `institutions-admin-mural-get` (GET `.../admin/institutions/:id/mural`,
    equipe, 120/min) e `-set` (POST, admin, 4 KB, trilha); `institutions-space-mural-get` (GET
    `/institutions/space/:institutionId/mural`, 120/min) e `-set` (POST, 10/min, 4 KB, trilha, 15 s).
- **`kidsMayAccess`**: o aluno ganha `/hub/internal/showcase-move` na lista exata de POST e perde
  `/hub/institution(/...)` (negado antes do `return` final: o prefixo `/hub/` liberaria; o caminho
  é o canônico, então `//`, `%69` e maiúsculas não furam). `/hub/my-walls` passa pelo prefixo
  `/hub/`. O responsável: o POST de `/institutions/enrollments/:id/` aceita
  `(child|end|courtesy|mural)` e continua sem nada de `/hub/*`.
- Testes: `tests/unit/institutions-config.test.ts` (as rotas do módulo, o `hubTransforms`, o
  consumidor, a sincronização só do `institutions` com o token do hub e o `x-auth-institutions` do
  token na moderação; as configs montadas no teste ganharam o serviço `hub`),
  `tests/unit/route-registry.test.ts` (as colisões, real + módulo), `tests/unit/kids-access-policy.test.ts`
  e `tests/integration/studio-publication-provenance.test.ts`.

## Instituições: o plano de cortesia (29/11/2026, Famílias e Escolas, lote 16)

Contrato: `docs/familias-e-escolas/contratos/lote-16-cortesia.md` (seção 8). Tudo no módulo opcional
`institutions-routes.ts` (sem `INSTITUTIONS_URL`, nada novo aparece), menos o `grant-manual`:
- Equipe (`/institutions/admin/institutions/:id/...`): `institutions-admin-courtesy-get` (GET
  `/courtesy`, equipe, 120/min), `-indicate` (POST `/courtesies`, admin, trilha, 16 KB, 15 s),
  `-cancel` e `-stop` (POST `/courtesies/:courtesyId/cancel|stop`, admin, trilha) e `-recount`
  (POST `/courtesy/recount`, admin, 10/min, 30 s).
- O espaço da instituição (`/institutions/space/:institutionId/...`, JWT de conta ativa, sem papel
  na borda: o serviço confere o vínculo de gestão ou coordenação do `x-auth-institutions`):
  `institutions-space-courtesy-get` (GET `/courtesy`, 120/min), `-indicate` (POST `/courtesies`,
  10/min) e `-cancel`/`-stop` (20/min), as escritas com 4 KB, trilha e 15 s.
- O aceite da família: `institutions-enrollment-courtesy` (POST `/institutions/enrollments/:id/courtesy`,
  a escrita da família com 25 s e 10/min). `kidsMayAccess`: o POST do responsável aceita
  `(child|end|courtesy)`; o aluno segue sem nada de `/institutions/*` e `/institutions/space/*`
  fica fechado para os dois.
- `members-internal-code-plan-payers` (POST `/members/internal/families/code-plan-payers`): HMAC só
  do consumidor `institutions`, `service: 'members'`, o token interno do members
  (`institutionsGatewayFromEnv(..., { membersTransforms })`, o `gateway.config.ts` passa
  `membersInternalTransforms`), 32 KB, 300/min por principal. Mora no módulo porque só existe com o
  serviço.
- `members-webhook-grant-manual` (config real): `allowedConsumers: ['referrals', 'institutions']`
  (cada mês da cortesia). A borda não confere se o consumidor existe: na produção, sem o consumidor
  `institutions`, nada muda. `INSTITUTIONS_CONSUMER_ROUTE_IDS` ganhou o `grant-manual` e a rota
  dos pagantes.
- Testes: o bloco do lote 16 em `tests/unit/institutions-config.test.ts` (papéis, limites, corpos,
  prazos e o transform do members; as configs montadas no teste ganharam o serviço `members`),
  `tests/unit/route-registry.test.ts` (as colisões e o `grant-manual` com os dois consumidores) e
  `tests/unit/kids-access-policy.test.ts`.

## Entrega do bloco de Molda (29/11/2026)

`members-molda-submission` (POST, 30/min) e `members-molda-submission-get` (GET, 120/min) em
`/members/lessons/:lessonId/blocks/:blockId/molda-submission`: espelho exato das rotas do Pinta (JWT
de conta ativa, `membersInternalTransforms`). Teto de corpo PRÓPRIO nas duas entregas, a do Pinta
e a do Molda: `LESSON_ART_SUBMISSION_BODY_BYTES` (2.032.768, abaixo dos 2 MiB do members; sem ele
valia o global de 9 MB). `kidsMayAccess` não muda (o aluno
alcança `/members/*`; o responsável, `/members/lessons/*` como no Pinta). Testes: `config.test.ts`
e `kids-access-policy.test.ts`.

## Conta e Planos: as duas rotas S2S da troca de plano (29/11/2026, Famílias e Escolas, lote 15)

Contrato: `docs/familias-e-escolas/contratos/lote-15-planos.md` (seção 8.8).
- `member-checkout-subscription-cancel` (`gateway.config.ts`, ao lado do
  `member-checkout-subscription-state`): POST `/subscriptions/:id/cancel`, HMAC
  `allowedConsumers: ['funnel']`, `upstreamAuth: 'resign'`, `timeoutMs: 35_000` (o payments
  confirma na Efí), 1 KB, 120/min por principal, sem `audit` (S2S; a trilha fica na auditoria de
  cancelamento do payments). O `/cancel` é um segmento a mais: não colide com o GET `/:id`.
- `institutions-internal-code-plan-eligibility` (módulo `institutions-routes.ts`, só com
  `INSTITUTIONS_URL`; em produção não existe e o funil trata a elegibilidade como desconhecida): POST
  `/institutions/internal/families/code-plan-eligibility`, o molde `doFunil` (HMAC `funnel`, token
  interno, 4 KB), 1200/min por principal. Fora do `INSTITUTIONS_CONSUMER_ROUTE_IDS`.
- As ações novas do funil (`plan-options`, `plan-change`) passam pela `member-commerce` de sempre.
  `kids-access-policy.ts` não muda: o responsável e a criança não alcançam as duas rotas.
- Testes: `route-registry.test.ts`, `institutions-config.test.ts` e `kids-access-policy.test.ts`.

## Instituições: a inscrição pelo código (29/11/2026, Famílias e Escolas, lote 14)

Tudo no módulo opcional `institutions-routes.ts` (sem `INSTITUTIONS_URL`, nada novo). Contrato:
`docs/familias-e-escolas/contratos/lote-14-codigo.md`. No `gateway.config.ts`, só o prazo da rota
`member-commerce` (`/funnel/internal/commerce/:action`) subiu para `timeoutMs: 45_000` (acerto da
revisão): o `enroll-existing-plan` e o `status` com a confirmação passam dos 15 s (teste em
`config.test.ts`).
- `institutions-code-lookup` (POST `/institutions/codes/lookup`, `public`, 20/min por IP, 4 KB) e
  `institutions-internal-code-lookup` (POST `/institutions/internal/codes/lookup`, HMAC
  `allowedConsumers: ['funnel']`, 3000/min por principal: o disjuntor do agregado, o limite por
  visitante é o do funil).
- Família (JWT, `statuses: ['active']`, sem papel, token interno): `institutions-enrollment-options`
  (GET `…/enrollments/options`), `-list` (GET `…/enrollments`), `-get` (GET `…/:id`), 120/min; e as
  escritas `-create` (POST `…/enrollments`, 20/min, 8 KB), `-child` (POST `…/:id/child`, 20/min) e
  `-end` (POST `…/:id/end`, 10/min), com `audit: {}` e `timeoutMs: 15_000`. O literal `options`
  vence o `:id` no GET.
- Funil (HMAC `funnel`): `institutions-internal-enrollment-check` (1200/min) e `-confirm` (600/min,
  `timeoutMs: 20_000`: a confirmação cria o perfil e o vínculo no auth).
- Auth (HMAC só `institutions`, `authTransforms`): `auth-internal-profiles-create` (POST
  `/auth/internal/profiles`, 120/min) e `auth-internal-profiles-ownership` (POST
  `…/profiles/ownership`, 300/min), na lista `INSTITUTIONS_CONSUMER_ROUTE_IDS`. Não colidem com
  `auth-internal-profile-public` (GET `…/profiles/:id/public`).
- `kidsMayAccess`: o responsável alcança só as seis rotas da família (os padrões exatos do
  contrato, id com 36 caracteres); o aluno, nenhuma; o resto de `/institutions/*` e as internas
  continuam fechados. A consulta pública do código vai sem JWT e não passa pela política.
- Testes: `institutions-config.test.ts` (rotas, consumidores, colisões, política Kids e as
  requisições), `route-registry.test.ts` (colisões com a config real) e `kids-access-policy.test.ts`.

## Instituições: pessoas, convite e o consumidor `institutions` (28/11/2026, Famílias e Escolas, lote 11)

Tudo no módulo opcional `institutions-routes.ts`: só existe com `INSTITUTIONS_URL` (sem ela, nem
rota, nem consumidor, nem as rotas internas do auth; `tests/unit/institutions-config.test.ts`
confere na config real). Contrato: `docs/familias-e-escolas/contratos/lote-11-api.md`.
- Equipe: `institutions-admin-people-list` (GET `…/:id/people`, `TEAM_ROLES`) e
  `institutions-admin-invitations-{create,resend,revoke}` (POST `…/:id/invitations`,
  `…/:invitationId/resend`, `…/:invitationId/revoke`; `TEAM_ADMIN_ROLES`, `audit: {}`, 16 KB).
- Quem foi convidado: `institutions-invitation-lookup` (POST `/institutions/invitations/lookup`
  `{token}`, `public`, 4 KB, 20/min por IP, com o `x-internal-token`; o token vai no corpo porque o
  `gateway.access` grava o caminho, e a antiga GET `/:token` não existe mais) e
  `institutions-invitation-accept` (POST `/institutions/invitations/accept`, JWT de conta ativa sem
  papel, 4 KB, 10/min por principal, `audit: {}`: o aceite dá acesso ao espaço de uma instituição).
  O Kids não alcança nenhuma das duas (`kidsMayAccess` não libera `/institutions/*`); o serviço
  recusa a sessão de perfil, a do Kids e a de suporte pelos cabeçalhos.
- Rotas internas do auth: `auth-internal-institution-links-{save,end,check}` (POST
  `/auth/internal/institution-links`, POST `…/:id/end`, GET `…/check`), HMAC com
  `allowedConsumers: ['institutions']` e o `authInternalTransforms` (passado pelo
  `gateway.config.ts` no 4º argumento de `institutionsGatewayFromEnv`), 4 KB, 120/min.
- Consumidor HMAC `institutions` (`INSTITUTIONS_HMAC_SECRET`, o MESMO do serviço;
  `INSTITUTIONS_ALLOWED_CIDRS` opcional, aberto por padrão como o referrals): opcional também em
  produção, fora do `PROD_REQUIRED_SECRETS`; ausente ou curto (<16) desliga só o consumidor, com
  aviso. ⚠️ Diferente do referrals, tem `allowedRouteIds` (`INSTITUTIONS_CONSUMER_ROUTE_IDS`): só
  as três rotas de vínculo, as duas de perfil do lote 14 e o `messaging-send`; sem isso ele alcançaria toda rota HMAC sem
  `allowedConsumers` (ensure-buyer, password-tokens). O `messaging-send` continua sem
  `allowedConsumers` (nada mudou nele).

## Vínculos com instituições no cabeçalho (28/11/2026, Famílias e Escolas, lote 10)

Cabeçalho de identidade novo `x-auth-institutions` (`IDENTITY_HEADERS.institutions`, o nome é o
`INSTITUTION_LINKS_HEADER` do core): o que o navegador mandar com esse nome é removido (também em
`passthrough`) e redigido no log. O `claims-user-resolver` lê a claim `inst` do token pelo
`parseInstitutionLinkClaims` do core (`AuthenticatedUser.institutions`, só quando há algum) e o
`injectIdentityHeaders` escreve `id:tipo:papel[:ano]` separados por vírgula
(`formatInstitutionLinksHeader`). Vale também para o aluno do Kids (não há lista separada de
cabeçalhos para a sessão Kids: `KIDS_IDENTITY_HEADERS` só dá nome aos dois do contexto); o mural da
escola (lote 17) usa o vínculo da criança. Chamada HMAC não tem usuário, logo não tem o cabeçalho.
As rotas internas de vínculo do auth (`/auth/internal/institution-links*`) entraram no lote 11,
no módulo opcional das instituições, com o consumidor `institutions` (seção acima). Teste:
`tests/unit/institution-links-header.test.ts`.

## App da sessão no cabeçalho (04/12/2026, Jornada única J4b)

Cabeçalho de identidade `x-auth-app` (`IDENTITY_HEADERS.app`, nome `SESSION_APP_HEADER` do core):
`kids`, `familia` ou `escola`. O que o navegador mandar é removido (também em `passthrough`) e
redigido no log. O `claims-user-resolver` usa o `resolveSessionApp` do core: o contexto verificado
manda sobre a claim `app` (sessão Kids e de perfil são `kids`; só a regular é `familia` ou
`escola`), token antigo sem a claim vale `familia` e o desktop de marketing não leva o cabeçalho
(a sessão do navegador de marketing vale `familia`). O app nunca concede nada sozinho: só restringe
onde vale um curso específico, e o do Escola ainda exige o vínculo de equipe do
`x-auth-institutions`.
O Members usa o app para decidir onde vale um curso específico (J4c). Prova:
`tests/unit/session-app-header.test.ts`.

## Instituições (28/11/2026, Famílias e Escolas)

`src/infrastructure/config/institutions-routes.ts` (`institutionsGatewayFromEnv`) só entra na config
quando `INSTITUTIONS_URL` existe: o serviço nasce só no staging, e sem a variável a borda fica
idêntica. URL inválida, ou produção sem `INSTITUTIONS_INTERNAL_TOKEN`, desliga só estas rotas com
aviso. As duas variáveis ficam fora de `PROD_REQUIRED_SECRETS` e de `nonLoopbackProdUrls`; o token
(≥16) vai ao serviço como `x-internal-token`. Rotas (JWT, conta ativa, limite por principal):
GET `/institutions/admin/institutions[/:id]` para a equipe (`TEAM_ROLES`, 120/min); POST da lista,
PATCH `/:id` e POST `/:id/codes` só admin (`TEAM_ADMIN_ROLES`); POST `/:id/entries` (a equipe
registra a entrada com o motivo) para a equipe. As escritas têm `audit: {}`, corpo de 16 KB e
60/min. O Kids não alcança (segmento `admin`). Teste: `tests/unit/institutions-config.test.ts`.

## Tempo de uso (28/11/2026, Famílias e Escolas, lote 4)

`members-usage-heartbeat` (POST `/members/usage/heartbeat`, corpo pequeno, 120/min por principal para cobrir a entrada e a pausa nas trocas de página),
`members-usage-today` (GET `/members/usage/today`) e `members-parent-child-usage` (GET
`/members/parents/children/:profileId/usage`): JWT de conta ativa e o token interno. A política
Kids já deixa a criança só em `/members/usage/*` e o responsável só em `/members/parents/*`.
Testes de rota e cota em `route-registry.test.ts`, `kids-access-policy.test.ts` e `usage-heartbeat-rate-limit.test.ts`.

## Papéis pela lista do core (28/11/2026)

`authorize.roles` usa as constantes de `@sistemazero/core/identity` (`[...TEAM_ROLES]`,
`[...TEAM_ADMIN_ROLES]`, `[...SUPERADMIN_ONLY]`), nunca lista escrita à mão. O schema não valida o
texto do papel; quem segura é `tests/unit/role-lists.test.ts` (nenhuma lista literal nos arquivos
de rotas e todo papel citado existe em `USER_ROLES`). Frente Famílias e Escolas, lote 1
(`docs/familias-e-escolas/`).

## Produto pelo SKU (25/11/2026)

`catalog-product-by-sku` (`GET /catalog/products/by-sku/:sku`, pública, 600/min por IP): o funil
abre a página de venda pela oferta principal do produto, lido pelo SKU. Teste em
`route-registry.test.ts`.

## Origem das vendas e links `/i/` das indicações (25/11/2026)

Referrals: `referrals-internal-link`, `-link-offer`, `-link-target` (`GET
/referrals/internal/links/:code[/:offer[/:target]]`) e `referrals-internal-redirects` (`GET
/referrals/internal/redirects`), HMAC `allowedConsumers: ['funnel']`, no balde agregado de 3000/min
das landings. Admin: `referrals-admin-{origins,acquisitions,campaign-results,ambassador-results}-read`
são literais admin+ (e-mails e faturamento; vencem o wildcard staff+) e
`referrals-admin-ambassador-offers-write` é o PUT das listas (o wildcard de escrita só cobre
POST/PATCH), admin+ com `audit: {}`. Teste: `route-registry.test.ts`.

## Versões das ilhas do Molda Cenários (21/11/2026)

`members-cenarios-publicacao-versoes` (`GET /members/cenarios/publicacoes/perfis/:ilha/versoes`,
leitura da oficina; quem responde só à equipe na própria conta é o members) e
`members-cenarios-interno-publicacao-voltar` (`POST /members/internal/cenarios/publicacoes/voltar`,
HMAC do `member-shell`, corpo de 16 KB). Voltar uma versão troca o que o jogo mostra: não existe pela
borda pública, e o Kids nunca alcança a interna. Testes: `cenarios-config.test.ts` e
`kids-access-policy.test.ts`.

## Atualizar a publicação do Mural (20/11/2026)

Quatro rotas exatas do hub na régua das de publicação (JWT de aluno ativo + HMAC
`allowedConsumers: ['member-shell']`, `hubInternalTransforms`, 30/min por principal, corpo pequeno):
`hub-showcase-update-studio` (`POST /hub/internal/showcase-thread-studio/update`),
`hub-showcase-update-studio-standalone` (`…-standalone/update`), `hub-showcase-touch-studio`
(`…/showcase-thread-studio/touch`) e `hub-showcase-source` (`POST /hub/internal/showcase-source`).
Liberadas ao aluno no `kidsMayAccess` (lista exata). Testes: `kids-access-policy.test.ts` e
`studio-publication-provenance.test.ts`.

## Meus testes no Pro (20/11/2026)

`members-studio-student-tests` (`POST /members/studio/student-tests`): JWT de conta ativa,
`membersInternalTransforms`, corpo de 2 MB, 20 por minuto por principal e o `timeoutMs` do
"Verificar projeto" (160 s). O members confere o acesso ao Pro e roda os testes no executor; um
lote por pedido. Teste em `tests/unit/config.test.ts`.

## Molda Cenários (16/11/2026)

`src/infrastructure/config/cenarios-routes.ts` (`cenariosRoutes(membersInternalTransforms)`),
espalhado no `gateway.config.ts`. Uma rota explícita por caminho de `/members/cenarios/*`
(`members-cenarios-*`): JWT, conta ativa, sem papel (quem pode usar a ferramenta é o members que
decide, por `CENARIOS_MODO`), limite por principal (leitura 600/min, escrita 120/min, o lote do
editor 600/min com corpo de 1 MB). Os caminhos não têm `admin` nem `internal`, então no Kids a
criança passa e o responsável não. As duas rotas `members-cenarios-interno-*`
(`POST /members/internal/cenarios/{modelos,capa}`) são HMAC com `allowedConsumers:
['member-shell']` e limite por `ator.contaId`: só o BFF afirma que um arquivo chegou ao
armazenamento. Arquivo nenhum passa pela borda. Teste: `tests/unit/cenarios-config.test.ts`
(inclui a lista de tudo o que a oficina chama; rota nova no members entra nela).

## Cores conquistadas do Arquipélago (A02, 30/10/2026)

Rota explícita `arquipelago-cores-conquistadas`: GET `/arquipelago/desafios/cores`, jogador
autenticado e ativo, 60 leituras/minuto por identidade, mesmas transformações das rotas do jogo.
O literal deve resolver antes do detalhe `/:id`. Sem POST/PUT. Teste em
`tests/unit/arquipelago-config.test.ts`; não acrescenta migração nem configuração obrigatória.

## Arquipélago Vagalume (27/10/2026)

`src/infrastructure/config/arquipelago-routes.ts` (`arquipelagoGateway`) só entra na config quando
`ARQUIPELAGO_URL` existe: sem a variável, nenhum serviço nem rota nova (o jogo é um rollout à
parte, sem entrar em `PROD_REQUIRED_SECRETS` nem em `nonLoopbackProdUrls`). Rotas: `/arquipelago/acesso`,
`/salvamento` (GET/PUT, 96 KB), `/tempo` (POST, 1 KB), `/familia/limite` (GET/PUT) com JWT de
conta ativa e `x-internal-token` (`ARQUIPELAGO_INTERNAL_TOKEN`), e `/arquipelago/cliente/:arquivo`
pública (o cliente compilado). `kidsMayAccess`: o aluno alcança `/arquipelago/*` menos
`/arquipelago/familia/*` (e nenhum segmento `admin`, regra geral); o responsável, só
`/arquipelago/familia/limite`, `/arquipelago/familia/permissoes` (GET/PUT, 1 KB) e o GET de
`/arquipelago/familia/semana` (fase1-18, 28/10/2026). Galeria (29/10/2026):
`arquipelago-galeria` (GET) e `arquipelago-galeria-compras` (POST, 1 KB, 20/min), da régua do
jogador (o aluno alcança, o responsável não). Recordes e visitas (fase3-12, 29/10/2026):
`arquipelago-irmaos` (`GET /arquipelago/irmaos`) e `arquipelago-irmao-casa`
(`GET /arquipelago/irmaos/:perfilId/casa`), 60/min, régua do jogador; e
`auth-profile-session-siblings` (`GET /auth/profile-session/siblings`, JWT de conta ativa +
`authInternalTransforms`), que `kidsMayAccess` libera ao aluno só em GET. `GET /arquipelago/cartas` (cartões dos Lumis) segue a régua do
jogador. **Seção Jogo do Admin (27/10/2026):** rotas explícitas `arquipelago-admin-*` (sem
curinga): leitura (`GET /arquipelago/admin/desafios[/:id]`, `/cobertura`, `POST …/:id/analisar`)
para superadmin/admin/staff; escrita (`POST /desafios`, `PUT /desafios/:id`, `POST
…/:id/{publicar,arquivar,reativar}`) só superadmin/admin, com `audit: {}` e corpo de 4 MB (dois
projetos do Estúdio). Analisar e publicar rodam o jogo no executor pelo Members: `timeoutMs:
165_000`, 20/min. Desafios de quem joga (27/10/2026): `arquipelago-desafios` (`GET /arquipelago/desafios`),
`arquipelago-desafio-abrir` (`GET …/:id`), `arquipelago-desafio-verificar` (`POST
…/:id/verificar`, corpo 4 MB, `timeoutMs: 165_000`, 10/min) e
`arquipelago-desafio-recompensa-vista`, na régua do jogador (o serviço decide se estão ligados).
A criança alcança; o responsável não. Testes:
`tests/unit/arquipelago-config.test.ts` e o fim de `tests/unit/kids-access-policy.test.ts`.


## Jornada do Criador e Maestrias (25/10/2026)

Rotas exatas de aluno: GET `/members/journey/masteries`, GET `/members/journey/masteries/evidence`
e POST `/members/journey/masteries/:areaId/levels/:level/submissions`. JWT ativo e token interno;
Members deriva conta/perfil/público, confere assinatura e recusa mutação em suporte.

Equipe: GET `/members/admin/journey/masteries/submissions`, GET `.../:id`, POST `.../:id/review`,
staff+/active. Members exige conta própria, sem perfil/impersonação nem autoaprovação. Não expor
wildcard nem permitir payload do navegador definir aluno/revisor/rubrica. Limite de envio é 16 KiB,
de revisão 64 KiB; o snapshot vem do servidor, não do corpo de revisão. Políticas Kids/adulta
continuam nos endpoints existentes e preservam seus controles de versão/coorte.


## Fachada da equipe no TUI (15/10/2026)

`auth-staff-operations` preserva Bearer somente para o auth, exige JWT staff+/active e permite até 2.032.768 bytes/65 s para builds tipados. O auth revalida a sessão e a permissão em banco. `messaging-staff-delegation` permanece HMAC e restringe allowedConsumers a auth; o messaging exige também o token interno e verifica o consumer. Não adicionar JWT às rotas S2S nem copiar segredos internos para o TUI.

## Cursos ao vivo (14/10/2026)

`members-admin-live-teacher-notes` (`GET /members/admin/live/lessons/:lessonId/teacher-notes`,
staff+, 120/min) devolve as anotações da professora da versão publicada da aula; o members
confere administração ou professora atribuída a uma turma do curso. Rota explícita (o wildcard
`members-admin-live-read` também casaria) para o contrato ficar à vista; teste em
`tests/unit/config.test.ts`. As demais mudanças do curso (modalidade no POST/PATCH e o filtro
`?modality=`) passam pelos wildcards de autoria de sempre.

Rotas explícitas novas das oficinas (o resto continua nos curingas `members-live`,
`members-admin-live-read` e `members-admin-live-write`):
- `members-admin-live-course-cohort-create` (`POST /members/admin/live/courses/:courseId/cohorts`):
  turma de um curso ao vivo, admin+, `audit: {}`.
- `members-live-recording-source` (`GET …/occurrences/:id/recording/source`): staff+ (o members
  confere professora atribuída ou administração); o Admin assina a URL do MP4 revisado.
- `members-live-recording-vimeo` (`PUT …/occurrences/:id/recording/vimeo`): staff+, corpo 4 KB,
  `audit: {}`. ⚠️ PUT não cai no curinga de escrita admin (só POST/PATCH): precisa da rota própria.
- O projeto ao vivo por bloco (`GET /members/live/workspaces?sessionId&blockId`) usa o curinga do
  aluno. As rotas `/members/admin/live/programs*` e `/templates` saíram do members (404).

## Acesso infantil — correções do review (10/10/2026)

- `kidsMayAccess` roda ANTES da introspecção no Auth (pedido proibido não custa ida ao Auth) e
  compara o caminho canônico (`normalizePolicyPath` do core: junta `//`, decodifica, NEGA `..`, barra
  codificada e controle). O papel não entra: aluno da equipe (admin) segue sem admin/interno/financeiro/
  pais.
- O responsável (21/11/2026) lê, só em GET, `/catalog/member-promotions` e `/members/commerce/access`:
  são as ofertas do Início da área dos pais e a conferência do que a conta já comprou. Antes o
  gateway recusava com `KIDS_CONTEXT_FORBIDDEN`, e o Início mostrava "Não foi possível conferir as
  ofertas agora". `GET /catalog/offers/:slug` é público e não passa por aqui.
- Aluno resolve sem `email`/nome (token mínimo); os headers `x-auth-user-email`/`-name` somem em vez
  de irem vazios. Headers de identidade novos: `x-auth-kids-context` (`parent`|`student`) e
  `x-auth-kids-auth-time` (só responsável) — stripados da entrada como os demais.
- `auth-kids-session-validate`: HMAC opcional `allowedConsumers: ['member-shell']` + passthrough, teto
  por principal (30 000/min). Assinada, sai do limite anônimo global por IP (escolas/CGNAT); sem
  assinatura (dev) segue anônima.
- `members-internal-device-avatars`: teto POR NAVEGADOR (`by: 'json-field'`, `field: 'rateLimitKey'`,
  120/min), chave enviada pelo BFF no corpo assinado.


> **⚠️ Antes de QUALQUER mudança, consulte a doc ATUALIZADA via MCP do Context7**
> (`resolve-library-id` → `query-docs`) para toda lib/framework/API/CLI (Elysia, jose, Zod, Bun,
> ioredis/RedisClient, etc.) — não confie só na memória; APIs mudam. Para **pesquisa, exploração e
> entender padrões**, use o **MCP do Octocode** em repositórios GitHub relevantes. Faça certo e
> atualizado — não "de cabeça".

> API Gateway do monorepo `sistema-zero`: roteamento/proxy, auth plugável, rate limiting, load balancing, CORS, transformação e observabilidade.
> **Stack:** Bun + TypeScript + Elysia + Zod + jose. **Arquitetura:** Hexagonal (Ports & Adapters) + Chain of Responsibility no caminho da requisição.
> **Design:** config-driven (uma config declarativa) e **stateless** (todo estado mutável atrás de uma porta) → N réplicas sem líder.

---

## 1. Visão geral & contexto

O gateway é a **borda** do sistema. Ele NÃO tem lógica de negócio: recebe a requisição do cliente, aplica políticas (auth, rate limit, CORS, transforms) e encaminha (proxy) para o upstream certo, com resiliência (LB, circuit breaker, health, retry).

Hoje ele é o **BFF de pagamentos do funil** (`@sistemazero/funnel`):
1. O funil autentica-se no gateway por **HMAC de borda** (consumer `funnel`).
2. O gateway **re-assina** a chamada ao `payments` como seu próprio consumer (`upstreamAuth: 'resign'`) → o segredo do payments vive SÓ no gateway; o funil nunca fala com o payments.
3. O webhook `payment.paid` (payments → gateway → funil): o gateway **valida a assinatura** (`verify-webhook`), injeta um token interno e reescreve o path.
4. **Assinaturas (07/2026):** `payments-subscriptions-create` (`POST /subscriptions`, HMAC + resign, timeout 35s, 120/min/principal — o path repassa como está, o payments serve `POST /subscriptions` direto) = checkout recorrente do funil. Só o POST é exposto na borda (GET/DELETE de consumer não).

Também expõe o **admin de pagamentos** ao painel (`payments-admin-*`: `GET /payments/admin/{payments,subscriptions}[/:id]`, `/stats`, `/stats/daily` (série diária do painel de vendas — rota PRÓPRIA: o matcher não faz prefix matching, `/stats` não cobre), **`/stats/subscriptions`** (07/2026 — recorrência: ativas por intervalo + MRR + churn; mesma régua de rota própria), `/ops`; `POST /payments/admin/payments/:id/refund`; `DELETE /payments/admin/subscriptions/:id`) — **JWT + RBAC** (superadmin/admin/staff), injetando `X-Auth-User-*` (SEM `resign`/HMAC) **+ `paymentsInternalTransforms`** (06/2026: o payments exige o `x-internal-token` no admin E no `/payments/my*`, igual aos demais serviços — sem ele os `X-Auth-User-*` seriam forjáveis por quem alcançasse o serviço direto na rede interna; MESMO valor do `INTERNAL_API_TOKEN` do payments). Caminho `/payments/admin/*` (≥3 segmentos) não colide com as rotas consumer `/payments`,`/payments/:id`. Espelha o admin do catálogo (que também tem o GET-one `catalog-admin-product-get` p/ a página de edição de produto do painel).

Também é o **ponto de verificação/autorização de usuários**: roteia `/auth/*` para o **[@sistemazero/auth](../auth)** (IdP), verifica os JWT que ele emite (HS256/RS256), resolve o usuário das claims, aplica **RBAC** por rota e injeta `X-Auth-User-*` confiável ao upstream (ver §4.5). As rotas públicas de identidade (`/auth/login|register|refresh|logout|me|jwks`, + **`/auth/forgot-password`** 5/min/IP, **`/auth/reset-password`** 20/min/IP, **OTP**: **`/auth/otp/request`** 5/min/IP, **`/auth/otp/verify`** e **`/auth/password/reset-otp`** 20/min/IP — login por código e recuperação de senha por código do community —, **`PATCH /auth/me`** e **`POST /auth/me/password`** — self-service do app community) são `public` + `passthrough`; já as de **gestão admin de usuários** (`auth-admin-*`: `GET /auth/admin/users[/:id]` + `POST /auth/admin/users/batch` → superadmin/admin/staff; `POST /auth/admin/users` criar (convite) + `PATCH /auth/admin/users/:id` → superadmin/admin; o POST de criação tem o MESMO path literal do GET list — o matcher distingue pelo método) são **JWT + RBAC** e injetam `X-Auth-User-*` (NÃO `passthrough`) **+ `authInternalTransforms`** (06/2026: o auth exige o `x-internal-token` TAMBÉM no admin, igual ao members — sem ele os `X-Auth-User-*` seriam forjáveis por quem alcançasse o serviço direto na rede interna) — o `auth` lê o ator daí e aplica os guards hierárquicos. O `batch` hidrata identidade em lote (usado pelo admin de membros). Espelham o admin do catálogo. **Exclusão de usuário (cascata, 06/2026):** `auth-admin-user-delete` (`DELETE /auth/admin/users/:id` → **`roles:['superadmin']`** + `authInternalTransforms` + `audit`, 30/min — mesmo path do GET/PATCH, distinção pelo MÉTODO; o auth re-checa não-self/não-admin), `members-admin-user-purge` (`DELETE /members/admin/users/:id/data` → superadmin + `membersInternalTransforms` + `audit`, 5 seg, não colide com `/members/admin/members/:userId`) e `hub-admin-user-purge` (`DELETE /hub/admin/users/:id/data` → superadmin + `hubInternalTransforms` + `audit` — rota EXPLÍCITA que **vence o wildcard `hub-admin-write`** por especificidade, fixando superadmin-only). O painel orquestra: perfis → purga members → purga hub → delete auth (financeiro/fiscal RETIDOS). Coberto em `route-registry.test.ts`. **Impersonação (06/2026):** `auth-admin-user-impersonate` (`POST /auth/admin/users/:id/impersonate` → superadmin/admin + `authInternalTransforms`, 30/min/principal — emite o token de HANDOFF; 4 segmentos, não colide com `/auth/admin/users/:id`, coberto em `route-registry.test.ts`) e `auth-impersonate-exchange` (`POST /auth/impersonate/exchange`, pública + `passthrough`, 20/min/IP — o SERVIDOR da community troca o handoff pela sessão impersonada; a segurança é do próprio token single-use/60s no auth). **Acesso/senha do cliente (suporte, 07/2026):** `auth-admin-user-resend-invite` (`POST /auth/admin/users/:id/resend-invite`, reenvia o link de 1º acesso — TTL 14 dias) e `auth-admin-user-set-password` (`POST /auth/admin/users/:id/set-password`, define a senha na mão) — ambas superadmin/admin + `authInternalTransforms` + `audit`, 30/min/principal, 4 segmentos (literais `resend-invite`/`set-password` ≠ `impersonate`/`profiles`). Há ainda as rotas S2S **`POST /auth/internal/password-tokens`** e **`POST /auth/internal/ensure-buyer`** (HMAC de borda — funil — + injeção de `x-internal-token` via `authInternalTransforms`/`AUTH_INTERNAL_TOKEN`): a 1ª emite o token de definição de senha do 1º acesso pós-compra; a 2ª garante o usuário do comprador (create-or-get por e-mail) e devolve o `userId` — destrava a concessão de acesso ao comprador recorrente. **Gamificação kids — perfil público (06/2026):** `auth-internal-profile-public` (`GET /auth/internal/profiles/:id/public` — JWT + statuses `active` + `authInternalTransforms`/`AUTH_INTERNAL_TOKEN`, 300/min; 5 segmentos, não colide com `/auth/profiles/:id/select`) é a LEITURA S2S da identidade pública de um perfil (devolve só `{name, publicProfileEnabled}` — nunca PII), consumida pelo members ao compor o perfil público. O **opt-in NÃO é setado por essa rota**: é a flag `public_profile_enabled` editada pelos pais via `PATCH /auth/profiles/:id` (o auth recusa 403 em sessão de perfil) — que vira a claim `pfl.pub`. A **resolução de usuário** injeta o header de IDENTIDADE **`x-auth-profile-public`** (`'true'`/`'false'`, em `IDENTITY_HEADERS` → auto-stripado da entrada/anti-spoof + redigido no log) SOMENTE em sessão de perfil — assim os upstreams (members/hub) sabem se podem expor nome/avatar da criança em vitrines (Mural, perfil público, ligas) sem consultar o auth no caminho quente. **Perfis estilo Netflix (06/2026, PR1):** `auth-profiles-list`/`auth-profile-create`/`auth-profile-update`/`auth-profile-archive` (`GET|POST /auth/profiles`, `PATCH|DELETE /auth/profiles/:id`) — **JWT + `statuses:['active']` SEM roles** (qualquer conta ativa, igual ao `/payments/my`) + `authInternalTransforms` (o auth lê o `accountUserId` e aplica o ownership); path literal `/auth/profiles` (2 segmentos) não colide com `/auth/admin/*`. **Sessão de perfil (PR2):** `auth-profile-select` (`POST /auth/profiles/:id/select`, 4 segmentos — não colide com `:id`) e `auth-profile-session-exit` (`POST /auth/profile-session/exit`), mesmo gating. A **resolução de usuário** lê a claim `pfl.accountId` → `AuthenticatedUser.accountId`; o `request-transform` injeta o header de IDENTIDADE **`x-auth-account-id`** (em `IDENTITY_HEADERS` → auto-stripado da entrada/anti-spoof + redigido no log) SOMENTE quando há `pfl` (sessão de perfil): `x-auth-user-id` = perfil (dado) e `x-auth-account-id` = conta (acesso). Lê TAMBÉM `pfl.name` → `AuthenticatedUser.profileName` e injeta o header de IDENTIDADE **`x-auth-profile-name`** (em `IDENTITY_HEADERS` → auto-stripado/anti-spoof + URI-encode em acento, como os demais) SOMENTE em sessão de perfil — nome de EXIBIÇÃO confiável do autor (ex.: vitrine "Mural" do kids), p/ o upstream não confiar num nome vindo do corpo. Sessão normal da conta não injeta o header (os upstreams tratam a ausência como "x-auth-user-id é a própria conta"). **Impersonação preservada ao derivar sessões (full review F2, 06/2026):** a resolução também lê a claim `act.sub` → `AuthenticatedUser.impersonatorId` e injeta o header de IDENTIDADE **`x-auth-impersonator-id`** (em `IDENTITY_HEADERS` → auto-stripado/redigido como os demais) SOMENTE em sessão de suporte — o `auth` o usa no `select` de perfil p/ não "lavar" a impersonação numa sessão normal (re-deriva o `act` + TTL curto). O **auth também é consumer HMAC** (`AUTH_HMAC_SECRET`, cadastro condicional — sem a env o consumer não existe) para chamar `/messaging/send` (e-mail de reset).

E expõe **minhas compras** ao app community (`payments-my-*`: `GET /payments/my[/:id]`) — **JWT + `authorize.statuses:['active']` SEM roles** (qualquer conta ativa, inclusive `customer`); o gateway injeta `X-Auth-User-*` (inclui e-mail) **+ o `x-internal-token`** (`paymentsInternalTransforms`) e o payments filtra por `customer->>'email'`. O literal `my` vence o param `:id` na especificidade do matcher (coberto por teste em `route-registry.test.ts`). **Minhas ASSINATURAS (07/2026):** `payments-my-subscriptions` (`GET /payments/my/subscriptions`, 120/min) + `payments-my-subscription-cancel` (`DELETE /payments/my/subscriptions/:id`, 30/min + **audit**) — mesmo perfil JWT/token; o literal `subscriptions` vence `/payments/my/:id` (teste no route-registry). **Quota de IA por conta (07/2026):** `members-ai-usage-consume` (`POST /members/ai-usage/consume`, JWT + conta ativa + `membersInternalTransforms`, 60/min/principal, corpo ≤1KB) + `members-admin-ai-usage` (`GET /members/admin/ai-usage`, staff+, 120/min). **Funil do Pensa (15/10/2026):** `members-admin-pensa-funnel` (`GET /members/admin/pensa/funnel?days=`, staff+, 60/min, `membersInternalTransforms`).

E roteia mais dois upstreams: o **catálogo** (`@sistemazero/catalog`: leitura pública de ofertas/produtos + `quote`/`redeem` de cupom por HMAC + escrita admin por JWT/RBAC — as rotas admin/escrita E o `redeem` recebem `x-internal-token` injetado via `catalogInternalTransforms`/`CATALOG_INTERNAL_TOKEN`, defesa em profundidade igual ao members; o MESMO valor é o `INTERNAL_API_TOKEN` do catalog e o `CATALOG_INTERNAL_TOKEN` do members, que chama a rota S2S de entitlements direto) e a **área de membros** (`@sistemazero/members`: API do aluno — com `x-internal-token` injetado (`MEMBERS_INTERNAL_TOKEN`) como defesa em profundidade — + webhooks de concessão/assinatura por HMAC `resign`; inclui `members-catalog`: `GET /members/catalog`, o "Todos os cursos" do community; `members-access`:
`GET /members/access` (`?refs=`), gate de produto que NÃO é curso de trilha — o Estúdio Completo vendável
da vitrine kids, 120/min; `members-video-position`: `PUT /members/courses/:slug/lessons/:lessonId/position`, posição do vídeo, 600/min; `members-quiz-attempt`: `POST /members/lessons/:lessonId/blocks/:blockId/quiz-attempts`, submit de quiz corrigido no servidor, 60/min; `members-studio-submission`: `POST /members/lessons/:lessonId/blocks/:blockId/studio-submission`, entrega do projeto do bloco estúdio (corpo maior — o projeto inteiro, cabe no teto global 2 MB), 30/min; `members-studio-carryover`: `GET /members/lessons/:lessonId/blocks/:blockId/studio-carryover`, carrega o projeto da aula contínua anterior (mesma cadeia) p/ semear o editor — lazy, resposta pode trazer o projeto inteiro (streaming, sem teto de corpo de requisição), 120/min; `members-studio-submission-get`: `GET /members/lessons/:lessonId/blocks/:blockId/studio-submission` (MESMO path do POST, distinção pelo método — como o certificate), carrega o projeto que o aluno ENVIOU neste bloco (save na nuvem — 2ª prioridade de seed no front, depois do rascunho local por perfil), lazy/streaming, 120/min; **`members-pinta-submission`/`-submission-get`/`-carryover`** (15/08/2026): o trio equivalente do bloco de DESENHO em `…/pinta-submission` (POST 30/min + GET 120/min, mesmo teto de corpo do Estúdio) e `…/pinta-carryover` (GET 120/min) — cadeia de Pinta e cadeia de Estúdio são independentes mesmo com o mesmo nome, o kind entra na busca do members; `members-attachment-resolve`: `GET /members/courses/:slug/lessons/:lessonId/attachments/:attachmentId/resolve`, resolução de download de anexo consumida SÓ pelo servidor do community (a storageRef nunca chega ao browser), 120/min; `members-block-ebook-resolve`: `GET /members/courses/:slug/lessons/:lessonId/blocks/:blockId/ebook/resolve`, resolução do PDF do bloco e-book (livro 3D), mesmo perfil do resolve de anexo, 120/min; `members-course-rating-{get,put}`: `GET|PUT /members/courses/:slug/rating`, classificação do curso estilo Udemy (PUT é upsert incremental — cada passo do fluxo de modais persiste o estado acumulado), 300/120 por min; e `members-gamification-me`: `GET /members/gamification/me`, perfil de gamificação XP/streak/badges (widgets do community-kids buscam a cada render de página — layout+home), 300/min; `members-gamification-challenge`: `GET /members/gamification/challenge`, Desafio do MÊS (tema determinístico global + `entered` do perfil; literal de 2 segmentos, não colide com `/gamification/me`), 120/min; **gamificação kids expandida (6 fases — Zappy/avatar/quarto/missões/streak-freeze/férias/ligas, 06/2026):** `members-avatar-get`/`members-avatar-equip`: `GET|PUT /members/avatar`, lê a vitrine + salva (equipa) o avatar 3D da criança (300/120 por min); `members-avatar-photo`: `PUT /members/avatar/photo`, salva a URL do snapshot/foto do avatar 3D (120/min; 3 segmentos, não colide com o get/equip de 2 seg nem com o buy de 4 seg); `members-avatar-buy`: `POST /members/avatar/parts/:partId/buy`, compra peça de avatar com moedas Zappy (charge-first idempotente; 402 sem moedas), 60/min; `members-room-get`/`members-room-save`: `GET|PUT /members/room`, lê a lojinha + salva o quarto virtual (grade 12×8, last-write-wins canonicalizado no servidor), 300/120 por min; `members-room-buy`: `POST /members/room/items/:itemId/buy`, compra item OU tema pago do quarto (charge-first idempotente, espelha avatar-buy; 402 sem moedas), 60/min; `members-missions-me`: `GET /members/gamification/missions/me`, set diário/semanal de missões (progresso derivado do ledger, sem hook), 300/min; `members-mission-claim`: `POST /members/gamification/missions/:slug/claim`, resgate idempotente do prêmio (revalida `count >= target` no servidor; teto diário de moeda; NÃO move streak), 60/min; `members-streak-freeze-buy`: `POST /members/gamification/streak-freeze/buy`, compra 1 protetor de sequência (teto MAX_STREAK_FREEZES=5; charge-first idempotente), 60/min; `members-vacation`: `PUT /members/gamification/vacation`, define a janela de férias `{from,to}` inclusiva que cobre o streak (corpo pequeno), **30/min**; `members-league-me`: `GET /members/gamification/league/me`, liga semanal da coorte (posição/divisão), **120/min** — todas JWT + statuses `active`, mesmo perfil das demais rotas do aluno; o gateway injeta `x-internal-token` (`membersInternalTransforms`) e elas são recurso do PRÓPRIO usuário (sem RBAC/CheckAccess). O **perfil público** `members-profile-public`: `GET /members/profiles/:profileId/public` (perfil de exibição de OUTRO aluno — nome/avatar/badges, sem dado privado) é JWT + statuses `active` + `membersInternalTransforms` e o members só expõe quem optou por aparecer; path `/members/profiles/:profileId/public` (4 segmentos) não colide com `/members/courses…` nem com `/members/admin/*`. **Avatar em lote — full review do Clube dos Criadores (07/2026, EM PRODUÇÃO):** `members-avatars-batch`: `GET /members/avatars` (`?ids=<csv>&audience=`) devolve avatar (foto do boneco 3D) + nível de VÁRIOS perfis em LOTE numa ida — o BFF do Clube/Mural kids pinta rosto+aura de cada autor de tópico/comentário sem N+1 (peer-viewable como o perfil público); JWT + statuses `active` + `membersInternalTransforms`, **300/min por principal**. ⚠️ `/members/avatars` (2 segmentos, com "s") é literal DISTINTO de `/members/avatar` (get/equip) e `/members/avatar/*` (buy/photo) — sem colisão no matcher. Todas as rotas `members-{avatar,room,missions,mission,streak-freeze,vacation,league,profile-public}-*` aceitam `?audience=adult|kids` (kids e adult não se misturam). **Pensa (planejador funcional, 16/10/2026):** rotas públicas explícitas em `/members/pensa` para projetos, mensagens, rascunho, equipe, histórico e créditos. JWT exige conta ativa e `membersInternalTransforms`; entrar por código conserva 10/min. Recursos atuais, handoff, mutações das missões, aceite, worker, proteção e voz passam por `/members/internal/pensa/*` via HMAC exclusivo de `member-shell`, com limite por `actor.profileId`. O navegador usa `/api/pensa` no BFF. Capacidades nunca vêm de um corpo público. Sem rotas de ciclos, etapas, artefatos, tarefas ou prefixos de versão. Testes usam a configuração real para verificar autenticação, limites e ausência de caminhos antigos. O **admin de membros** (`members-admin-*`: `GET /members/admin/members[/:userId]` → superadmin/admin/staff; **ficha 360 do aluno (06/2026)** `members-admin-member-{gamification,activity,certificates,ratings}`: `GET /members/admin/members/:userId/{gamification,activity,certificates,ratings}` → staff+, read-only, 300/min — sufixos literais ≥5 segmentos não colidem com `/:userId`; `POST /members/admin/entitlements` + `PATCH /members/admin/entitlements/:id` → superadmin/admin) é **JWT + RBAC** e injeta `X-Auth-User-*` — **COM** `membersInternalTransforms` (06/2026: o members exige o `x-internal-token` também no admin; sem ele, os `X-Auth-User-*` seriam forjáveis por quem alcançasse o serviço direto na rede interna). Caminho `/members/admin/*` não colide com `/members/courses…`. O painel hidrata identidade via `auth-admin-users-batch` (`POST /auth/admin/users/batch`, ≤100 ids). As **análises de aprendizado** (`members-admin-analytics-overview`/`-funnel`:
`GET /members/admin/analytics/courses[/:courseId]` → staff+, 120/min) dão a taxa de conclusão por
curso e o funil por aula (gargalos). A **autoria de conteúdo** (`members-admin-courses-read|write`, `…-modules-write`, `…-lessons-read|write`, `…-blocks|attachments-write`) usa **wildcards `/*`** que casam o resto do path — inclusive o próprio `/courses` (cauda vazia) — e, por serem mais longas, ganham a especificidade e cobrem lista/criação sem rotas exatas separadas (LEITURA staff+, ESCRITA admin+). Espelha o admin do catálogo.

**Certificado de conclusão (06/2026):** `members-certificate-state` (`GET /members/lessons/:lessonId/blocks/:blockId/certificate`, estado, 120/min) e `members-certificate-issue` (`POST` mesma rota, emite o certificado, 30/min + corpo 64KB) — JWT + statuses `active` + `membersInternalTransforms`, distinção GET/POST pelo método (leaf `certificate` ≠ quiz-attempts/studio-submission). `members-certificate-validate` (`GET /members/internal/certificates/:id/validate`) é **`public`** (validação por QR — o BFF da página `/validar/:id` chama SEM Bearer) + `membersInternalTransforms` (injeta o `x-internal-token` que o members exige) + rate limit **por IP** (120/min). `members-admin-certificate-revoke` (`POST /members/admin/certificates/:id/revoke`) → superadmin/admin + token interno (30/min).

E roteia a **mensageria** (`@sistemazero/messaging`): envio S2S (`messaging-send`, `messaging-message-get` por **HMAC** + injeção de `x-internal-token` via `messagingInternalTransforms`/`MESSAGING_INTERNAL_TOKEN`, espelhando o members — SEM `resign`), **admin** por JWT+RBAC (`messaging-admin-read` staff+; `messaging-admin-write` admin+, wildcard `/messaging/admin/*`) **+ `messagingInternalTransforms` também no admin** (06/2026: o messaging exige o token p/ provar que os `X-Auth-User-*` vieram do gateway, igual members/catalog) e **webhooks de status** públicos (`messaging-webhook-{sendgrid,evolution}`: o serviço valida a assinatura ECDSA do SendGrid / o `?token=` da Evolution, aceito também via header `x-webhook-token`; corpo repassado intacto — lotes da SendGrid chegam a 768KB e o messaging aceita até 2MB nessas rotas).

E roteia a **comunidade em fórum** (`@sistemazero/hub`): consumo do **ALUNO** por **JWT + conta ativa** (`hub-*`) com `x-internal-token` injetado (`hubInternalTransforms`/`HUB_INTERNAL_TOKEN` = `INTERNAL_API_TOKEN` do hub, defesa em profundidade igual ao members) — perfil de **FÓRUM** (não chat): leituras de spaces/canais/tópicos/comentários **300/min**; escrita (criar/editar tópico e comentário: `hub-thread-create`/`hub-comment-create`/`hub-thread-edit`/`hub-comment-edit`) **60/min + corpo 64KB**; reações/seen/report **120/min**. O **admin** (`hub-admin-read`/`hub-admin-write`, wildcard `/hub/admin/*` distinto das rotas do aluno) é **JWT + RBAC**: LEITURA (GET) → superadmin/admin/staff (120/min); ESCRITA (POST/PATCH/DELETE) → superadmin/admin (60/min) — uma dupla de wildcards cobre a estrutura inteira (spaces/channels/reorder) E a moderação (pending/approve/reject/hide/delete/pin/lock/reports/mutes/bans). **Provisionado no config mas o SERVIÇO ainda não monta** (próximas fatias): `hub-attachments-register`/`hub-attachment-resolve` (anexos UGC no R2) e `hub-webhook-grant` (`POST /hub/webhooks/grant`, HMAC `resign`, 600/min — concessão/revogação que invalida o cache de acesso do hub). **Vitrine "Mural" (internas, BFF→hub em nome da criança — JWT + conta ativa + `hubInternalTransforms`,
30/min/principal, corpo pequeno):** `hub-showcase-create` (`POST /hub/internal/showcase-thread`,
auto-publicação ao concluir a aula) e `hub-showcase-create-studio`
(`POST /hub/internal/showcase-thread-studio`, kid-driven do botão "Compartilhar" do Estúdio: descrição da
criança + `play_id` do link público de jogar) e `hub-showcase-create-studio-standalone`
(`POST /hub/internal/showcase-thread-studio-standalone`, "Compartilhar" do ESTÚDIO COMPLETO vendável, SEM
aula: título + descrição da criança; o hub re-valida a POSSE do produto via `members.checkAccess`; o
corpo aceita `challengeKey` opcional — tag do DESAFIO do mês, validada no hub com drop silencioso). 4
segmentos — `/hub/internal/...` não colide com as rotas do aluno nem com `/hub/admin/*`; o hub re-valida
elegibilidade (S2S members) + autoria (header de perfil). **Fase 5 (07/2026):**
`hub-studio-play-visible` (`GET /hub/internal/studio-play/:playId`, pública, 600/min/IP) aceita
`?count=1` — o BFF (que deduplica por ip:playId) funde o CONTADOR de jogadas no resolve; e
`hub-my-showcase-stats` (`GET /hub/my-showcase-stats`, JWT + conta ativa, 120/min/principal) devolve o
agregado da jornada do aluno (jogos publicados + soma das jogadas). **Full review do Clube dos
Criadores (07/2026, EM PRODUÇÃO):** `hub-my-threads` (`GET /hub/my-threads`, JWT + conta ativa +
`hubInternalTransforms`, 120/min/principal) devolve os tópicos do PRÓPRIO aluno (só os dele → sem
vazamento de autor de terceiro) — alimenta o sino "novas respostas nas suas conversas" do kids;
literal `/hub/my-threads` (2 segmentos) não colide com `/hub/threads/:id`. ⚠️ A rota S2S
`POST /hub/internal/showcase-by-authors` (report dos pais) é DELIBERADAMENTE **não exposta** aqui —
members→hub direto por HMAC; na borda vazaria playIds entre famílias.
Upstream `hub` em `HUB_URL` (default `:3010`), healthCheck `/health`.

Ainda na Fase 5: `members-gamification-challenge` (`GET /members/gamification/challenge`, JWT +
conta ativa, 120/min) e `members-parent-report-prefs-{get,put}` (`GET|PUT /members/parents/
report-prefs`, JWT + conta ativa + `membersInternalTransforms`, 120/30 por min, PUT com corpo
64KB — opt-out do report semanal dos pais, keyado na CONTA; o BFF kids gateia atrás do portão de
senha). E o **members virou consumer HMAC de borda** (`MEMBERS_HMAC_SECRET` + `MEMBERS_ALLOWED_CIDRS`,
cadastro CONDICIONAL como auth/fiscal — sem a env o consumer não existe): é como o members envia o
e-mail do report via `/messaging/send` (o gateway re-injeta `x-consumer-id: members` autenticado,
escopo da idempotência).

**Fila global de entregas do Estúdio (07/2026):** `members-admin-studio-submissions`
(`GET /members/admin/studio-submissions` — página "Entregas" da Sala do Professor no admin:
todos os cursos, pendentes primeiro, filtros `courseId/audience/status` + paginação) — JWT +
RBAC staff+ + `membersInternalTransforms`, 300/min. Literal de 3 segmentos, sem colisão com
`/members/admin/members/:userId` nem com os wildcards `/members/admin/courses/*` (coberto em
`route-registry.test.ts`).

As mutações de entrega são rotas explícitas (sem wildcard):
`members-admin-studio-submissions-write` (`POST …/:blockId/:userId/review`, staff+, 120/min,
corpo 64KB) marca/desmarca a conferência; `members-admin-studio-submissions-restore`
(`POST …/:blockId/:userId/restore-previous`, mesma régua) troca a versão atual pela anterior e usa
`audit: {}` porque altera o trabalho entregue e zera a correção automática.

**Recados — conversas professor↔aluno (07/2026):** lado do ALUNO em rotas explícitas
`members-teacher-threads-list`/`-unread-count` (`GET /members/teacher-threads[/unread-count]`,
300/min — sino do kids busca a cada render), `members-teacher-thread-get` (`GET …/:id`, 300/min;
o literal `unread-count` vence o `:id`), `members-teacher-thread-reply` (`POST …/:id/messages`,
60/min + corpo 64KB) e `members-teacher-thread-read` (`POST …/:id/read`, 120/min) — todas JWT +
conta ativa + `membersInternalTransforms` (recurso do PRÓPRIO usuário, `?audience=`). Lado do
PROFESSOR (painel admin): `members-admin-teacher-threads-{read,write}` (`GET|POST
/members/admin/teacher-threads/*` — wildcard cobre lista/criação (cauda vazia), `by-context`,
`:id`, `:id/messages` e `:id/read`), **staff+ em leitura E escrita** (responder aluno é tarefa
diária de professor/staff, diferente da régua ESCRITA→admin+ da autoria), 300/120 por min, POST
com corpo 64KB. Sem colisão com `/members/admin/members*`/`/members/admin/courses/*` (coberto em
`route-registry.test.ts`). **"Como fazer" (26/09/2026):** `members-help-read` (`GET /members/help/*`, JWT + conta ativa, SEM roles — a biblioteca de ajuda do Kids é de todo perfil) e `members-admin-help-{read,write}` (`/members/admin/help/*`, staff+ lê, admin+ escreve com `audit` e corpo de 512 KB para o import). **Desafio do mês (07/2026):** `members-admin-challenge-{read,write}`
(`GET` | `PUT/POST/PATCH/DELETE` em `/members/admin/challenge/*` — months, months/:month, themes,
themes/:id), staff+ em leitura E escrita (gestão da game jam é tarefa de professor), 300/120 por
min, escrita com corpo 64KB e **`audit: {}`** (trocar o tema do mês afeta todos os alunos).

E o **marketing também é consumer HMAC de borda** (F1 do app de marketing, 07/2026):
`MARKETING_HMAC_SECRET` + `MARKETING_ALLOWED_CIDRS` (condicional, espelha o members) — é como o
publisher-worker do marketing envia o lembrete WhatsApp de publicação manual via `/messaging/send`
(template `marketing-reminder`, idempotência por publicação+fone). `MARKETING_HMAC_SECRET` está em
`PROD_REQUIRED_SECRETS` (fail-fast em prod).

E o **helpdesk também é consumer HMAC de borda** (09/2026): `HELPDESK_HMAC_SECRET` +
`HELPDESK_ALLOWED_CIDRS` (condicional, como os demais) — é como o helpdesk envia o aviso por
e-mail de que a equipe respondeu um chamado do PORTAL via `/messaging/send` (template
`helpdesk-reply`, idempotência por mensagem). ⚠️ Fora do `PROD_REQUIRED_SECRETS` de propósito
enquanto o helpdesk não estiver em produção: obrigatório derrubaria o boot do gateway de prod
antes de o serviço existir lá (o incidente do `HELPDESK_INTERNAL_TOKEN` de 08/07).

E roteia as **indicações e bolsas** (`@sistemazero/referrals`, 08/2026 — upstream `REFERRALS_URL`,
default `:3012`, healthCheck `/healthz`): **admin** em wildcards por método
(`referrals-admin-read` GET `/referrals/admin/*` → staff+, 120/min; `referrals-admin-write`
POST/PATCH → admin+, 60/min + corpo 64KB + `audit: {}`) e **internas do funil** (landings
`/bolsa/<code>` e `/embaixador/<token>`) por HMAC de borda com **`allowedConsumers: ['funnel']`**
(`referrals-internal-{code,ambassador,invite,redeem}` — GET codes/:code 3000/min, GET
ambassadors/by-token/:token 600/min, POST …/invites e POST redemptions 300/min + corpo 64KB;
⚠️ o balde `by: 'principal'` é AGREGADO — o consumer é sempre `funnel` — então o teto é o
disjuntor do agregado dimensionado p/ pico de campanha; a proteção por VISITANTE é o rate limit
por IP do middleware do funil; `redeem` tem `timeoutMs: 45_000` — o resgate consulta a
disponibilidade antes de criar conta e então encadeia as chamadas de concessão/e-mail) —
TODAS com `referralsInternalTransforms` (o serviço exige o `x-internal-token`,
`REFERRALS_INTERNAL_TOKEN`). O **referrals também é consumer HMAC de borda**
(`REFERRALS_HMAC_SECRET` + `REFERRALS_ALLOWED_CIDRS`, condicional como os demais): é como a bolsa
chama `/auth/internal/{ensure-buyer,password-tokens}`, `/messaging/send` e o novo
**`members-webhook-grant-manual`** (`POST /members/webhooks/grant-manual`, hmac +
`allowedConsumers: ['referrals']` + `upstreamAuth: 'resign'`, 120/min; aceita oferta
legada ou curso kids publicado sem pagamento) e `members-webhook-gift-course`
(`GET /members/webhooks/gift-course/:slug`, mesma proteção, disponibilidade do
curso-presente). Sem colisões: `/referrals/internal/*` é literal distinto do wildcard
`/referrals/admin/*`, e `grant-manual` ≠ `grant` (coberto em `route-registry.test.ts`).
**Extensão 09/2026 (bônus + auto-cadastro):** +3 rotas — `referrals-internal-pix` (PATCH
`/referrals/internal/ambassadors/by-token/:token/pix`, hmac `allowedConsumers: ['funnel']`, corpo
64KB, 60/min) e as rotas JWT "me" `referrals-me-ambassador-{get,post}` (GET/POST
`/referrals/me/ambassador`, molde do `payments-my`: `authorize: {statuses:['active']}` SEM roles +
`referralsInternalTransforms`, 120/30 por min) — o gateway injeta `x-auth-user-{id,email,name}` e
o referrals faz o get-or-create do embaixador pela conta (⚠️ a rota aceita QUALQUER conta ativa,
inclusive sessão de perfil; quem recusa a criança é o serviço, pela presença de
`x-auth-account-id`). A ESCRITA de conversões cai no wildcard `referrals-admin-write` (admin+), mas
a LEITURA ganhou rota LITERAL própria — **`referrals-admin-conversions-read`**
(`GET /referrals/admin/conversions`, **admin+** em vez do staff+ do wildcard): a listagem de bônus
carrega a chave Pix do embaixador e o e-mail da família bolsista. ⚠️ Literal vence wildcard por
ESPECIFICIDADE no `route-registry` (estático 3 > param 2 > `*` 1) — a rota precisa continuar
literal para a restrição valer.

Adicionar/expor um serviço = **editar `gateway.config.ts`**, não código.

**Prática Kids (09/2026):** cinco rotas explícitas `members-practice-*` em
`/members/practice/{topics,sessions}` e `sessions/:id[/answers]`.
JWT ativo + `membersInternalTransforms`; GET 60–120/min, POST 30/min com teto de corpo.
Members revalida o acesso ao curso e o conteúdo estudado antes de iniciar uma sessão.
Histórico por perfil/conta, separado dos quizzes de aula e dos prêmios da jornada.

---

**Batch administrativo de perfis (08/2026):** `auth-admin-profiles-batch`
(`POST /auth/admin/profiles/batch`, ids ≤100) é JWT + RBAC staff+ +
`authInternalTransforms`, como `auth-admin-users-batch`. A moderação combina os dois lotes para
hidratar responsável + criança sem N+1; a resposta de perfis é mínima
(`id`, `name`, `publicProfileEnabled`).

## 2. Comandos essenciais (rode de dentro de `packages/api-gateway`)

| Ação | Comando |
| --- | --- |
| Dev (watch) | `bun run dev` |
| Start | `bun run start` |
| Rodar testes | `bun test` (rode com **sandbox off** — ver Gotchas) |
| Typecheck | `bun run typecheck` (ou, da raiz: `bun run --filter '@sistemazero/api-gateway' typecheck`) |
| Lint (Biome) | `bun run check` |
| Lint + fix | `bun run check:fix` |

> ⚠️ **Não** use `bun x tsc` direto: ele baixa um TypeScript global errado. Use o script `typecheck`, que resolve o `tsc` do workspace. **Sempre** rode `typecheck` + `bun test` antes de concluir uma mudança.

---

## 3. Arquitetura & camadas (Hexagonal)

```
src/
├── domain/           # Núcleo: PORTAS (interfaces) + tipos puros. Sem deps externas.
│   ├── ports/        #   GatewayStore (estado compartilhado)
│   ├── routing/      #   literais base (HttpMethod, LbStrategy, AuthKind) + RouteMatch
│   ├── load-balancing/ resilience/ proxy/ versioning/
├── application/      # Casos de uso: pipeline (CoR), auth chain, rate limiter, transforms.
├── infrastructure/   # Adapters concretos: store (memory/redis), proxy (fetch), LB, breaker,
│                     #   health, config (env + schema Zod), routing, upstream (resign).
└── interfaces/       # Entrada: Elysia app (gateway-plugin), health/metrics routes, error-handler.
```

**Regra de ouro (dependências apontam para dentro):** `interfaces → application → domain` e `infrastructure → (implementa portas de) domain`. O domínio NUNCA importa de infra/app.

**Composição:** `composition-root.ts` é uma **fábrica pura** (sem container de DI) que instancia e conecta tudo. Entrypoint `index.ts`: `loadEnv → createApplication → start`, com SIGINT/SIGTERM, watchdog de shutdown e **graceful drain** (`SHUTDOWN_DRAIN_MS`: `/readyz` vira 503 antes de parar).

---

## 4. Design distintivo (leia antes de mexer)

### 4.1 Pipeline = Chain of Responsibility (não middleware do Elysia)

O Elysia tem um único catch-all `.all('/*')` que monta o `GatewayContext` e roda um **`Stage[]` explícito**. Escolhemos isso (em vez de registro por-rota no Elysia) porque as rotas são dinâmicas e o repo bane anotar `: Elysia` em retornos.

**Ordem dos stages** (a 1ª `Response` curto-circuita):
```
route-resolve → cors → auth → user-resolution → authorization → impersonation-write → global-rate-limit → rate-limit → request-transform → proxy (terminal)
```
(`user-resolution` resolve `ctx.user` das claims do JWT; `authorization` aplica o RBAC por rota. `global-rate-limit` roda **após** o auth — por isso isenta `principal`s — e só entra na cadeia quando `GLOBAL_RATE_LIMIT_PER_MINUTE > 0`.)
**Finalizers (SEMPRE rodam, mesmo em curto-circuito/exceção):**
```
response-transform → finalize
```
- `finalize` injeta `X-Request-Id` + headers `RateLimit-*`, **refunda** o contador em 5xx (não pune o cliente por falha do upstream), registra métricas e emite o **access log** (`gateway.access`).
- Uma exceção inesperada num stage vira **500** e os finalizers ainda rodam (log/métricas/refund nunca são pulados). Um finalizer que lança não derruba a resposta.

### 4.2 Stateless via `GatewayStore` (a porta mais importante)

Todo estado mutável compartilhado (rate limit, cache de sessão/JWKS, estado do circuit breaker) fica atrás de **uma** porta `GatewayStore`. Dois adapters:
- **in-memory** (dev/single-replica) — default.
- **redis** (escala) — `STATE_BACKEND=redis` + `REDIS_URL`. Usa o **`RedisClient` NATIVO do Bun** (não ioredis) e Lua atômico via `send('EVAL', [...])`.

Métodos: `slidingWindow` / `slidingWindowRefund(key, windowResetMs?)` (rate limit), `increment` (gate de tentativa do breaker), `recordOutcome(key, ok, windowMs)` (contadores total+fail do breaker, **atômico**), `get/set/del`, `reset`, `init/kill`.

### 4.3 Resiliência (`ProxyEngine` orquestra)

`LB → circuit breaker → timeout por tentativa → forward (stream) → health/stats/breaker → retry`.
- **LB:** `round-robin` / `least-connections` / `weighted` (SWRR do Nginx) / `p2c-ewma`, + decorator **sticky** (rendezvous/HRW hashing — só ~1/N das sessões remapeiam quando um alvo entra/sai). Ligado por rota via `sticky: { by, header? }`.
- **Health:** probe ativo periódico + registro passivo (ejeta após N falhas consecutivas, fail-open). `isHealthy` é leitura pura (hot path).
- **Circuit breaker:** estado no store (TTL) + cache local ~250ms. `closed → open → half-open → closed/open`. Half-open libera **uma** tentativa via gate atômico (`increment`, vence quem fizer `count===1`, vale entre réplicas) com **token único por tentativa**. **Fail-open** em qualquer erro do store.
- **Retry:** SÓ métodos idempotentes (GET/HEAD/PUT/DELETE), nunca POST, e só sem corpo ou com corpo em string (HMAC/re-assinatura); o corpo lido em bytes pela stage de proxy continua sem retry, como era em stream. Full jitter; `perTryTimeoutMs` capado pelo `budgetMs` restante (latência ponta-a-ponta limitada). Latência medida com `performance.now()` (monotônico).

### 4.4 Proxy: corpo do pedido lido, resposta em stream

`onParse` devolve o stream do corpo → o Elysia NÃO consome. A stage de proxy lê o corpo inteiro (`bufferRequestBody`, pelo `Response`) e o repassa em bytes via `fetch` (`redirect: 'manual'`); desde 23/12/2026 não repassa mais em stream (ver "O corpo do pedido é lido antes do repasse" no topo). O teto global é o **`maxRequestBodySize` do Bun.serve** (413 automático) e o da rota é conferido depois da leitura — **nunca** por pipe do stream de entrada (ver Gotcha ⑥). O corpo da RESPOSTA continua em stream e pode ser piped com segurança (`idleTimeoutStream`).

### 4.5 Auth plugável (Strategy + Chain) + Autorização (RBAC)

**Autenticação** por rota: `any`/`all` sobre `hmac` (core `verifyHmacSignature` + IP CIDR + consumer registry da config), `session` (token opaco no store), `jwt` (jose). **`auth.allowedConsumers` (opcional, 08/2026):** allowlist de consumers HMAC da ROTA — principal `hmac` autenticado cujo subject não esteja na lista → **403 `CONSUMER_NOT_ALLOWED`** (enforcement no `auth.stage`, após a cadeia; principals jwt/session não são afetados). Use em rota sensível que só UM consumer deve alcançar (ex.: `members-webhook-grant-manual` → `['referrals']`; `referrals-internal-*` → `['funnel']`) — sem isso, QUALQUER consumer do registry (auth/fiscal/marketing, que só mandam e-mail) alcançaria a rota com assinatura válida. Mensagem canônica do HMAC (06/2026): `"<MÉTODO>.<path>.<idem>.<corpo>"` via `canonicalHmacMessage` do core — método+path amarrados impedem replay cross-endpoint (GET→DELETE de corpo vazio); o verificador usa `ctx.url.pathname` (o path que o CONSUMIDOR chamou no gateway). Em rotas `resign`, o gateway re-assina a chamada de saída como consumer do upstream — assinando o **`ctx.upstreamPath` FINAL sem query** (o resign roda DEPOIS dos path-rewrites no request-transform stage), que é exatamente o pathname que o upstream verifica. ⚠️ O `verify-webhook` (entregas do payments) continua assinando/verificando SÓ o corpo — contrato público com consumidores.

**JWT (LIGADO)** — o emissor é o **[@sistemazero/auth](../auth)**. A `jwt.strategy` verifica **HS256** (segredo compartilhado `JWT_HS256_SECRET`) **e/ou RS256 via JWKS** (`JWT_JWKS_URL`); a chave é escolhida pelo `alg` do token e os algoritmos são **pinados**. A strategy liga quando `JWT_JWKS_URL` OU `JWT_HS256_SECRET` existe.

**Resolução de usuário** (`user-resolution.stage` + `createClaimsUserResolver`): lê a identidade das claims do JWT verificado → `ctx.user` = `{id,email,firstName,lastName,role,status,phone?,signupSource?}` ou nada (HMAC = sistema-a-sistema, sem usuário; claims faltando → não resolve). Stateless (sem consultar o `auth` no caminho quente).

**Autorização / RBAC** (`authorization.stage`): a rota pode declarar `authorize: { roles?, statuses?, scopes? }`. A presença do bloco exige um **usuário resolvido** (senão 401); `status` deve estar em `statuses` (default `['active']`); `roles`/`scopes` (se definidos) precisam casar (senão 403). Rotas sem `authorize` só exigem autenticação.

**Identidade confiável ao upstream:** o `request-transform.stage` injeta `X-Auth-User-*` (id/email/name/role/status/phone/source) a partir de `ctx.user` e **remove** quaisquer `X-Auth-*` de entrada (anti-spoof). ⚠️ Valores com caractere fora do ASCII imprimível chegam **URI-encoded** (`headerSafeValue` em `header-rules.ts`): `headers.set()` LANÇA com não-ASCII — antes do fix (06/2026), "André" no `x-auth-user-name` virava **500 em toda rota autenticada** p/ usuário com acento no nome (incidente real de prod). Consumidor que precisar do valor original detecta `%` e aplica `decodeURIComponent` (hoje nenhum serviço lê o `name`). O upstream confia neles (vêm só do gateway). As rotas públicas de `/auth/*` usam `passthrough` porque o IdP valida seus próprios tokens; **`PATCH /auth/me` e `POST /auth/me/password` são JWT + status ativo no gateway E `passthrough`**: o primeiro gate materializa a impersonação para o `impersonation-write.stage`, e o Auth revalida o mesmo Bearer em profundidade. **Consumer HMAC ao upstream (06/2026):** em rotas não-`passthrough`, após o strip das credenciais de borda, o gateway **re-injeta `x-consumer-id` com o `ctx.principal.subject` AUTENTICADO** quando `principal.kind === 'hmac'` (nunca o valor cru do cliente; rotas `resign` sobrescrevem depois com o consumer do próprio gateway). É o que dá ao upstream a identidade do consumer p/ escopo de idempotência — sem isso a `Idempotency-Key` do messaging chegava sem consumer e o dedupe NUNCA engatava (achado crítico do 1º full review do messaging).

### 4.6 Padrões GoF presentes
Proxy, Facade (`route-registry` + `gateway-plugin` + `gateway.config.ts`), Decorator (transforms, sticky), Chain of Responsibility (pipeline), Strategy (auth + LB).

---

## 5. Configuração

- **`gateway.config.ts`** (`export default`): config declarativa (services, routes, consumers, cors, versionHeaders). Validada por Zod no boot (**fail-fast**). Origem alternativa: `GATEWAY_CONFIG_JSON` (inline) ou `GATEWAY_CONFIG_PATH`.
- **`src/infrastructure/config/gateway-config.schema.ts`**: fonte única dos tipos (os tipos de domínio/app importam os inferidos como `import type`).
- **`src/infrastructure/config/env.ts`**: env vars (Zod, fail-fast). Veja `.env.example`.
- **`load-gateway-config.ts` → `validateReferences`**: validações cruzadas (route-ids únicos, serviço/grupo existem, jwt→JWKS, resign→creds, **tipo de transform conhecido**, **valor de `header-inject` não vazio**, **jwt em prod → `JWT_ISSUER`+`JWT_AUDIENCE` obrigatórios**).
- **CORS por rota é SÓ `{ origins }`** (`routeCorsConfigSchema`, estrito): a checagem roda na requisição real (`cors.stage` → 403). O preflight (OPTIONS) e os demais headers CORS são da config **global** (plugin no `onRequest`, antes da resolução de rota) — declarar `methods`/`credentials`/etc. por rota **falha no boot** (prometeria um comportamento que não existe).
- **Versionamento:** `versions[].upstreamGroup` troca o grupo de destino e `versions[].rewritePrefix` sobrepõe o prefixo de path da rota para aquela versão (aplicado no `route-resolve`). Rota **sem** `versions[]` só atende a versão **default** — pedir `/v9/...` (ou via header) → **400 `UNSUPPORTED_VERSION`** (servir como default em silêncio faria o cliente acreditar que a v9 existe).

**Segredos** (`hmacSecret` ≥ 16 chars, validado no boot; `JWT_HS256_SECRET` ≥ 32): defina em prod `FUNNEL_HMAC_SECRET`, `GATEWAY_CONSUMER_ID`/`GATEWAY_HMAC_SECRET`, `FUNNEL_INTERNAL_TOKEN`, `MEMBERS_INTERNAL_TOKEN`, `CATALOG_INTERNAL_TOKEN`, `MESSAGING_INTERNAL_TOKEN`, `AUTH_INTERNAL_TOKEN`, `AUTH_HMAC_SECRET`, `PAYMENTS_INTERNAL_TOKEN`, `FISCAL_INTERNAL_TOKEN`, `FISCAL_HMAC_SECRET`, `HUB_INTERNAL_TOKEN`, `MARKETING_INTERNAL_TOKEN`, `REFERRALS_INTERNAL_TOKEN`, `REFERRALS_HMAC_SECRET`, `METRICS_TOKEN`. Vazio/curto **falha no boot** (evita auth com chave efetivamente vazia). ⚠️ Os `REFERRALS_*` entraram em `PROD_REQUIRED_SECRETS` e `REFERRALS_URL` em `nonLoopbackProdUrls` — **setar as 3 envs no host de produção ANTES de deployar este config**, senão o gateway não sobe.

**Fail-fast de PRODUÇÃO** (`env.ts`, 06/2026): com `NODE_ENV=production` o boot **exige** (senão não sobe): `METRICS_TOKEN` + os 8 tokens internos (`MEMBERS/CATALOG/MESSAGING/AUTH/PAYMENTS/FISCAL/HUB/MARKETING_INTERNAL_TOKEN`, ≥16 chars — vazio = injeção silenciosamente desligada, só aceitável em dev), `AUTH_HMAC_SECRET` (consumer `auth` na mensageria), `FISCAL_HMAC_SECRET` (consumer `fiscal` na mensageria), URLs de upstream não-loopback e **`TRUST_PROXY` definido EXPLICITAMENTE** (o default silencioso `false` atrás de proxy colapsaria todos os clientes no IP do edge → um único balde de rate limit). `FUNNEL_*`/resign/jwt já eram fail-fast por outros caminhos (consumer min 16, header-inject vazio, `validateReferences`; `JWT_HS256_SECRET` agora falha se tiver <32 chars). Também em prod: `SHUTDOWN_DRAIN_MS` sem env vira **5s** (não 0) e consumer com CIDR aberto (`0.0.0.0/0`/`::/0`) loga `gateway.consumer_cidr_open` (warn, não falha).

**Teto de corpo** — O Bun.serve aplica o limite global de `MAX_REQUEST_BODY_BYTES` por meio de `maxRequestBodySize`. O padrão é o maior valor entre 9 MiB e `SECTION_PYTHON_PROJECT_TEST_BODY_BYTES`. Cada rota pode reduzir o limite com `maxBodyBytes`. A etapa `route-resolve` confere o Content-Length declarado. O proxy mede os bytes antes do envio, inclusive em pedidos sem Content-Length e no texto UTF-8 já lido para auditoria ou assinatura. O servidor recusa na inicialização as rotas que excedem o teto global.

**`MEMBERS_INTERNAL_TOKEN`** (defesa em profundidade da área de membros): quando setado, o gateway injeta `x-internal-token` (via `header-inject`, **sobrescreve** qualquer valor do cliente) nas rotas do **aluno** E do **admin** (`members-*` + `members-admin-*`; não nos webhooks que já têm HMAC), e o members o exige (`INTERNAL_API_TOKEN`, MESMO valor). Vazio → injeção desligada (só dev). É o que prova ao members que o `x-auth-user-id` veio do gateway. Em `gateway.config.ts` a injeção é condicional (array vazio quando não setado, p/ não falhar o boot do header-inject).

---

### 5.1 Auditoria de ações admin e suporte

Rota com `audit: {}` (opt-in, só em rota MUTANTE — POST/PUT/PATCH/DELETE; o boot valida), ou
qualquer mutação 2xx numa sessão de impersonação em modo `write`, faz
o gateway EMITIR um registro S2S best-effort ao auth (`POST /auth/internal/audit`) após a rota
responder **2xx** por um ator resolvido. É um **finalizer** (`createAuditStage`, roda entre
`response-transform` e `finalize`); fire-and-forget (`void emitter.emit(...)`) — NUNCA bloqueia
nem afeta a resposta proxeada (o `createHttpAuditEmitter` engole erro/timeout num `warn`).
**Caminho quente:** quando o alvo só existe no `targetResponseField`, o stage CLONA a resposta
de forma síncrona (barato — só tees o stream) e ADIA a leitura do corpo para o disparo
assíncrono — o `finalize`/cliente nunca esperam a auditoria nem um corpo de upstream lento. O
evento leva ator (`ctx.user` id/email/role) + **`impersonatorId`** (claim `act.sub` — o ATOR
REAL em sessão de suporte; sem ele a mutação sob impersonação seria atribuída ao `sub`
impersonado), `action` (= `audit.action` ?? id da rota),
método, path, `targetId` (1º path param: id/userId/…; ou `targetField` no body; ou
`targetResponseField` no JSON de resposta, ex. `user.id`), status, ip, user-agent, requestId. Usa
`AUTH_URL` + `AUTH_INTERNAL_TOKEN` (sem o token → no-op). Rotas marcadas hoje:
`payments-admin-refund`/`-subscription-cancel`, `auth-admin-user-{create,update,impersonate}`,
`members-admin-{grant,entitlement-manage,certificate-revoke}` e **`members-admin-blocks-write`**
(08/2026 — editar/apagar bloco de aula muda o que o aluno vê e pode invalidar correção de
quiz/Estúdio; o incidente das entregas sumidas ficou indiagnosticável sem trilha de QUANDO cada
bloco foi salvo). O auth é o dono do store
(tabela `auth.audit_logs`) e o painel lê em `GET /auth/admin/audit` (admin+). Para auditar uma
rota admin nova, adicione `audit: {}` a ela (não precisa tocar código). Esta emissão é
formalmente **best-effort**; a ativação do modo `write`, por outro lado, é gravada diretamente
e de forma fail-closed pelo auth antes de a capacidade ser alterada.

## 6. Convenções de código

- **Imports:** alias de pacote (`@sistemazero/core/...`) + relativos dentro do pacote. `import type` para tipos.
- **Tipos:** sem `any`; prefira `unknown` + narrowing. Não anote `: Elysia` em retornos (regra do repo).
- **Validação:** toda entrada externa (env, config, body, headers) passa por **Zod**, fail-fast.
- **Imutabilidade:** `readonly` em portas/DTOs; estado mutável só no `GatewayContext` (por requisição) e atrás do `GatewayStore`.
- **Nomes:** arquivos `kebab-case`; classes `PascalCase`; funções/vars `camelCase`.
- **Stateless:** NUNCA guarde estado de requisição em variável de módulo/instância de adapter — vai para o `GatewayStore` (senão quebra multi-réplica).
- **Segurança de borda:** credenciais do cliente (`authorization`, `cookie`, `x-session-token`, `x-consumer-id`, `x-signature`) são removidas antes do proxy (exceto `upstreamAuth: 'passthrough'`); em rotas HMAC o `x-consumer-id` é re-injetado com o principal AUTENTICADO (ver §4.5).

---

## 7. Gotchas (aprendido na marra)

1. **jose é v6** (não v5): `createRemoteJWKSet`, `jwtVerify`. JWT pina `algorithms` (default `['RS256']`) e rejeita token sem `sub`.
2. **zod v4:** schemas de objeto com defaults aninhados usam `.prefault({})`, **não** `.default({})`.
3. **Em testes use `Bun.sleep`**, não o `sleep` do app — o do app é `unref()`'d (pra não segurar o shutdown) e um timer unref'd trava sob `bun test`.
4. **Sandbox bloqueia `bun test` multi-arquivo** (trava sem output num prompt de permissão) — rode com sandbox desabilitado.
5. **`Application.stop()` guarda em `app.server`** (o `stop()` do Elysia lança se nunca houve `listen` — acontece nos testes via `app.handle`).
6. **NUNCA pipe o corpo da REQUISIÇÃO** (stream de entrada do Bun.serve) por um `TransformStream`. Sob latência do store (Redis), o pipe interno do Bun lança `TypeError` como `unhandledRejection` e o `index.ts` derruba o processo (só no caminho Redis, 1 erro por POST). Teto do corpo = `maxRequestBodySize` (global) e, depois da leitura inteira pelo `Response` na stage de proxy, o `maxBodyBytes` da rota (23/12/2026). O corpo da RESPOSTA PODE ser piped (`pipeTo(...).catch()`, nunca `pipeThrough`).
7. **ioredis quebra sob Bun** (TypeError de socket) → use o `RedisClient` nativo do Bun.
8. **`bun x tsc`** baixa um TS global errado → use `bun run typecheck` (de dentro do pacote) ou `bun run --filter '@sistemazero/api-gateway' typecheck` (da raiz).
9. **`idleTimeout` do Bun.serve NÃO é o timeout de rota.** O Bun fecha a conexão após N segundos **sem bytes trafegados — inclusive com o handler vivo esperando o upstream (TTFB)**. O default (10s) resetava a conexão do cliente em qualquer rota mais lenta que 10s (ex.: `payments-create` a 35s, Efí fria), anulando os `timeoutMs` da config. O composition-root deriva o valor do MAIOR timeout de upstream + 10s de folga (`idleTimeoutSecondsFor`, cap 255s do Bun; nunca 0 — manteria keep-alive ocioso pra sempre na borda). Ao subir o `timeoutMs` de alguma rota, esse cálculo acompanha sozinho — não chumbe `idleTimeout` na mão.
10. **Logging:** o stage `finalize` emite `gateway.access` por requisição (requestId, traceId, method, path, route, service, version, principal, **clientIp**, **userAgent**, target, attempts, status, latencyMs) — SEMPRE, mesmo em 4xx/5xx/timeout. Não é middleware do Elysia, é finalizer da CoR. **Nível por status:** 5xx → `error` (aflora em queries `level>=error`); 2xx–4xx → `info` (4xx fica em info de propósito, evita spam de `warn` sob ataque/429). Com `LOG_LEVEL=debug`, emite também `gateway.headers` com os headers de req/upstream/resp **redigidos** (`redactHeaders` mascara `SENSITIVE_LOG_HEADERS` → `[REDACTED]`). Erros inesperados (`pipeline.stage_failed`/`finalizer_failed`, `gateway.unhandled`, crashes do `index.ts`) logam `error: serializeError(e)` (do core) → **inclui stack trace** (aninhado, nunca espalhado: o campo `message` colidiria com o do evento). Warns operacionais (`proxy.*`, `gateway.rate_limit_unavailable`) seguem só com `reason`/`message`.

---

## 8. Pontos em aberto (não feitos — decisão de design pendente)

- **Anti-replay HMAC/webhook por nonce:** hoje é só janela de tempo (`toleranceSeconds`); replay do MESMO método+path possível dentro da janela (o replay cross-endpoint foi fechado em 06/2026 — método+path entram na mensagem canônica). Precisa de store de assinatura de uso único.
- **Webhook assina só o corpo:** `x-event-type`/`x-delivery-id` ficam fora da assinatura (adulteráveis).
- **Rate-limit spoofável** se `TRUST_PROXY`/`TRUSTED_PROXY_HOPS` estiverem mal configurados atrás de PaaS. (Mitigado em parte pelo **safety-net global por IP** — `global-rate-limit.stage`, ligado por `GLOBAL_RATE_LIMIT_PER_MINUTE` — que limita flood anônimo agregado por IP através de TODAS as rotas; **isenta `principal`s autenticados** (não estrangula o funil, IP único de egress) e por isso roda após o auth e **não cobre 404s pré-rota** nem floods de auth-fail, que dependem de proteção na borda/PaaS. Desde 06/2026 o boot de prod **exige `TRUST_PROXY` explícito** — o erro silencioso de esquecer a env não sobe mais.)
- **LB cross-réplica:** least-connections/p2c/sticky são **por réplica** (sem coordenação entre réplicas) — trade-off documentado.
- **`GATEWAY_HMAC_SECRET` reusado em 3 contextos:** consumer no payments, consumer no members (resign) e verificação do webhook de entrada (`verify-webhook`) — um vazamento compromete os três. Separar exige rotação coordenada (envs do gateway/members + seed do consumer no banco do payments + um segredo de assinatura de webhook próprio no payments) — tarefa operacional, não só de código. Aceito por ora; priorize se o blast radius preocupar.
- **Observabilidade do fail-open:** quando o store de rate limit cai (fail-open libera), além do `warn` `gateway.rate_limit_unavailable` há a métrica `gateway_rate_limit_fail_open_total` em `/metrics` — alerte nela (fail-open silencioso = limites efetivamente desligados).

---

## 9. Deploy

- Serviço Railway separado via **`packages/api-gateway/railway.json`** (NÃO repontar o `railway.json` da raiz, que é do payments; tem `healthcheckPath: /readyz` + watchPatterns). Dockerfile `oven/bun:1`, build context = raiz do repo.
- Para escala: `STATE_BACKEND=redis` + `REDIS_URL` (provisione um Redis). Alcance o payments via `PAYMENTS_URL` (ex.: `http://payments.railway.internal:3001`).
- Liveness `/health` (sempre 200 se de pé), readiness `/readyz` (503 só **sem nenhum upstream saudável** ou **em drain**; o STORE fora vira `degraded` com 200 — o data plane degrada fail-open e tirar as réplicas do ar transformaria degradação em outage; no BOOT um Redis inalcançável ainda falha alto no `store.init()`). **O gateway é a borda pública:** `/metrics` (JSON ou `?format=prom`) exige `METRICS_TOKEN` (header `x-metrics-token` ou `Authorization: Bearer`; obrigatório em prod) e o `/readyz` só inclui o snapshot detalhado de upstreams com o mesmo token (o healthcheck anônimo do Railway recebe só o status).
- Em prod o `SHUTDOWN_DRAIN_MS` defaulta para **5s** quando a env não é definida (em dev segue 0); os fail-fast do §5 cobrem o resto (TRUST_PROXY explícito, 5 tokens internos, METRICS_TOKEN, JWT_ISSUER/AUDIENCE). Restrinja `FUNNEL_ALLOWED_CIDRS`/`AUTH_ALLOWED_CIDRS` à rede privada (`fd00::/8`) — CIDR aberto loga warn no boot.

---

## 10. Checklist antes de finalizar uma tarefa

- [ ] `bun run typecheck` limpo.
- [ ] `bun test` verde (sandbox off).
- [ ] `bun run check` (Biome) limpo.
- [ ] Sem `any` novo; entradas validadas com Zod; sem `: Elysia` em retornos.
- [ ] Estado mutável novo foi para o `GatewayStore` (não variável de módulo) — continua stateless?
- [ ] Mudou contrato de porta/config/comando? Atualizou este `CLAUDE.md`.

## Configuração canônica da jornada Kids (19/10/2026)

Sete rotas exatas sob `/members/admin/journey/kids`: GET de policy/histórico/preparação e
POST preview permitem equipe ativa (superadmin/admin/staff). POST preparations, advance e
publish permitem admin/superadmin ativos. Todos usam JWT e o transporte interno Members;
POST limita o corpo a 512 KiB. Não há wildcard de concessão, endpoint de bootstrap público
nem reutilização da política adulta. Members revalida a identidade própria administrativa
antes das mutações (sem perfil/contexto/impersonação) e persiste ator/motivo/versão no fluxo
canônico de preparação/publicação. O teste de configuração/stage não substitui a prova
integrada de JWT, forwarding e banco; rollout depende dos gates e seed persistida.

## Minijogos aprovados (desafios-16, 29/10/2026)

Minijogos: quatro rotas GET do Arquipélago. Kids pai acessa apenas familia/minijogos; aluno usa as próprias rotas e nunca as da família. Serviço confere novamente a conta.

Plano e testes: docs/plans/2026-10-29-arquipelago-minijogos.md.

### Mutação institucional S2S versionada (revisão 001, 29/11/2026)

O consumidor `institutions` alcança `POST /auth/internal/institution-link-sources/apply` (`auth-internal-institution-link-sources-apply`) e a leitura `GET /auth/internal/institution-links/check`. As rotas antigas de gravar/encerrar por ID agregado foram removidas. HMAC, allowlist do consumidor e token interno Auth continuam obrigatórios. A troca exige deploy coordenado Auth/Institutions/Gateway; não deixar uma rota antiga como bypass do ledger/tombstones.

### Bolsas próprias (P1-09, 02/12/2026)

`src/infrastructure/config/scholarship-routes.ts` (uma linha no `gateway.config.ts`): a equipe lê,
indica e retira a indicação; programa, orçamento, aprovar, recusar, revogar, renovar e a
justificativa (`/restricted`) são `TEAM_ADMIN_ROLES`, com auditoria nas escritas. A leitura da
família usa `/members/parents/families/:familyId/scholarships`, já coberta pela política do Kids
para a sessão do responsável. Teste: `tests/unit/scholarship-routes-config.test.ts`.


## Compactação do worker de criações (FAM105,05/12/2026)

POST /members/creations/tombstones/compact é literal e HMAC exclusivo
member-shell. O worker já chamava a rota nativa do Members; sem este registro
a borda devolvia404 e o cron reportava tombstoneCompactionFailed. Não usar
JWT, curinga de edição ou consumidor genérico. Compactação legada não remove
os tombstones privados activity-demo-private, que precisam impedir PUT tardio.

## Suporte na área da criança (08/12/2026)

- Claim `kids.support` (`{ kind: 'support', sessionId }`): o token é da criança (`pfl`), sempre
  com o ator do suporte (`act`) em leitura; sem um deles, `jwt.strategy` e o
  `claims-user-resolver` recusam. `x-auth-kids-context: support`.
- `kidsMayAccess`: o contexto `support` só faz GET nas rotas da criança (nenhuma escrita; sair é
  o logout público). A introspecção (`/auth/kids/session/validate`) confere a cada pedido a
  família, o operador, a guarda e a autorização `support_access`.
- Rotas `auth-support-children` (GET) e `auth-support-child-view` (POST); a entrada é controle
  permitido em leitura no `impersonation-write` (a sessão que ela emite é sempre de leitura).
- Desenho e texto aprovado: `docs/propostas/sistema-zero-familia-2026-12-03/suporte-na-crianca-2026-12-08.md`.

## Ferramentas de curso na Família

A rota de ferramentas em /members/courses/:slug/tools aceita leitura e atualização só pelo fluxo de adulto. Mantenha a política de recusa infantil e o teste kids-access-policy. Não ponha nome nem respostas no endereço ou em métricas.


## Lembrete do Plano Telas Aliadas

`POST /members/public/plan-reminders/stop` recebe a confirmação da Família sem sessão. O limite é de 12 pedidos por minuto por IP, com corpo de até 1 KiB. Members confere a assinatura, o prazo e o consentimento atual. Abrir o link só mostra o botão de confirmação.
