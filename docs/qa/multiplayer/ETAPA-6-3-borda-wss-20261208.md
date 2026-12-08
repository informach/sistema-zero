# Etapa 6.3: borda WSS do Multiplayer (MP-20), 08/12/2026

Lote da nova ordem do plano (servidor online primeiro). Branch `feat/multiplayer-etapa6-borda-20261208`, worktree `D:/sz-mp-servidor-20261207`, base `b61de3ed37` (staging local com a 6.1 e a 6.2 integradas). Sem integrar, sem push na staging, sem deploy e nada criado no Railway. Nenhum contrato ou export do Core mudou.

## O que funciona

### Rotas HTTP na borda

`src/infrastructure/config/multiplayer-routes.ts` (no `gateway.config.ts`):

- `POST /multiplayer/v1/rooms` e `/rooms/:roomId/{seats,connect,close}`, encaminhadas para `/v1/...` do serviço.
- JWT e só a equipe (`TEAM_ROLES`). É a trava da construção, decisão de 07/12: só a equipe, só na staging. A regra de quem joga continua só na `HostingPolicy` do serviço (`ConstructionTeamPolicy`).
- Token interno, sem nova tentativa (`retries: 0`, serviço com `maxRetries: 0`), corpo de até 4 KiB e limite por pessoa.
- O perfil infantil não alcança nada: o `kidsMayAccess` nega `/multiplayer/*` ao aluno e ao crachá da escola (teste).
- Tudo só existe com `MULTIPLAYER_URL`, que fica atrás do portão `RAILWAY_MULTIPLAYER_SERVICE_ID`. Com token curto, origens ausentes, curinga, `http` fora de loopback ou loopback em produção, a borda inteira do Multiplayer fica desligada, com aviso.

### Socket com upgrade real

O caminho é `GET /multiplayer/v1/socket/:nodeBinding/:roomId?ticket=…`.

- O upgrade é feito no Bun.serve (`interfaces/ws/multiplayer.routes.ts`), registrado antes do catch-all HTTP. Sem upgrade, a resposta é 426: não existe fallback HTTP.
- A configuração mora em `sockets[]` (`socketRouteConfigSchema`, estrito). O boot recusa serviço inexistente, origem curinga, token curto e colisão com rota HTTP.
- A autorização (`application/multiplayer/authorize-upgrade.ts`) segue esta ordem:
  1. caminho: `nodeBinding` opaco e sala UUID, senão 404. O destino é sempre o upstream do serviço;
  2. origem exata, senão 403;
  3. limite por IP;
  4. bilhete, senão 401;
  5. limite por pessoa;
  6. sockets simultâneos por pessoa, senão 429.
- O limitador fora do ar recusa (503, falha fechada).
- **Bilhete** (`application/multiplayer/upgrade-ticket.ts`):
  - emitido pelo serviço na rota `connect`, logo nunca sem JWT e RBAC;
  - HMAC com chave derivada do token interno, claims estritas, até 30 s;
  - a borda confere o bilhete, mas não consome o `jti`.
- **O que chega ao processo dono:** só `x-mp-upgrade-{ticket,origin,at,proof}`. A prova é um HMAC ligado ao `jti`, à origem e ao instante, e o token cru não viaja. Cookie, `authorization`, `x-auth-*`, `x-internal-token` e a query do cliente nunca passam. O `sessionId` do caminho do Colyseus vem só do bilhete.
- **Túnel** (`infrastructure/ws/multiplayer-tunnel.ts`): os bytes passam sem mudar e os dois lados fecham juntos.

  | Situação | Fechamento para o cliente |
  | --- | --- |
  | Quadro acima do teto | 1009 |
  | Taxa de mensagens | 4429 |
  | Fila de envio acima de 256 KiB | 4103 |
  | Processo dono fora do ar, lento ou fechando com código desconhecido | 4503 |
  | Desligamento da borda | 4503 |

  - A saída do cliente vira 4000 (saída consentida) ou 1000 (queda) no processo dono.
  - O motivo do fechamento nunca é repassado.
  - Ping automático e prazo ocioso de 60 s.
  - Nenhum log leva a query.

### Serviço (`packages/multiplayer`)

- `POST /v1/rooms/:id/connect` devolve `{ seat, upgradeTicket }` (`infrastructure/socket/socket-admission.ts`). O bilhete dura 15 s, para caber na reserva de socket do Colyseus. Sem token interno, não há bilhete.
- O upgrade exige a prova da borda. O `beforeUpgrade` do transporte recusa sem ela, com caminho ou `sessionId` diferentes e com outro `processId`. Nem o "ping" do Colyseus abre.
- O `onAuth` confere sala, geração, `sessionId` e perfil. Ele grava o `jti` (como hash) em `upgrade_ticket_uses`, na mesma transação que consome a reserva. Só o processo dono grava (gatilho `room_upgrade_process_fence`).
- O bilhete e a prova usam o relógio de parede, o mesmo da borda. O lugar segue o relógio da sala.

### Cliente (`packages/multiplayer-client`)

- `room-protocol` ganhou:
  - `MULTIPLAYER_SOCKET_PATH`;
  - `ROOM_CLOSE_CODES` (41xx);
  - `GATEWAY_CLOSE_CODES`;
  - `ROOM_JOIN_REFUSED_CODE` (4900).
- `transport` ganhou:
  - `gatewaySocketUrlBuilder`: o bilhete só vai por wss (ws só em loopback de teste) e só para o host da borda;
  - `normalizeRoomJoinError`;
  - `joinThroughGateway`, com a reconexão automática do SDK desligada.

### Railway

- As variáveis `MULTIPLAYER_URL`, `MULTIPLAYER_INTERNAL_TOKEN` e `MULTIPLAYER_SOCKET_ORIGINS` do api-gateway entram pelo portão do serviço (`.railway/staging-gates.mjs`), com um comentário em `variables.ts`. Sem o id, o plano não muda; a produção nunca as declara.

## Defeitos achados e corrigidos pela causa

1. **Códigos de fechamento da sala colidiam com os do Colyseus.** Na 6.2, 4001–4003 eram os mesmos números de desligamento do servidor, erro na entrada e falha de reconexão do Colyseus, que o SDK trata. O cliente não sabia distinguir. Agora são 4101–4106, no protocolo comum, com teste que proíbe a faixa 4000–4010.
2. **A recusa no socket saía corrompida.** O `onAuth` lançava `RoomRefusal`, cujo código é texto, e o Colyseus codifica o erro só como número. Agora sai `ServerError(4900, código do contrato)`, e o cliente normaliza.
3. **O desligamento travava depois de qualquer WebSocket.** No Bun 1.3.11, a promessa de `server.stop()` nunca resolve, nem com o socket fechado e coletado: `pendingWebSockets` fica em 1. Reproduzido em testes isolados, com o cliente no mesmo processo e em outro. O `stop()` do gateway agora:
   - fecha os túneis;
   - chama `server.stop()`, que para de aceitar conexões na hora;
   - espera só `pendingRequests` zerar.
4. **O Bun cortava o quadro grande sem código.** Acima do `maxPayloadLength`, o Bun derruba a conexão com 1006. O limite do servidor ficou em 2× o teto da rota, para o túnel fechar com 1009.
5. **O 1001 virava 1000.** O WebSocket do Bun 1.3.11 recebe o 1001 como 1000, e o SDK veria uma queda comum. O desligamento da borda fecha com 4503.

## Provas

### Negativos primeiro

O commit `0164b3acb7` traz os testes antes do código. Cada um falhou antes da implementação:

- o da borda: módulo ausente;
- o do bilhete: módulo ausente;
- o de ponta a ponta: módulo ausente;
- o do Railway: as variáveis não entravam.

### Locais

Um arquivo por vez, Bun 1.3.11, sem banco:

| Arquivo | Resultado |
| --- | --- |
| `api-gateway/tests/multiplayer-wss.test.ts` | 17 de 17 |
| `multiplayer/tests/unit/upgrade-ticket.test.ts` | 10 de 10 |
| `multiplayer/tests/unit/http-api.test.ts` | 10 de 10 |
| `multiplayer/tests/unit/room-protocol-budget.test.ts` | 8 de 8 |
| `multiplayer/tests/unit/lease-guard.test.ts` | 4 de 4 |
| `api-gateway/tests/unit/config.test.ts` | 66 de 66 |
| `api-gateway/tests/unit/kids-access-policy.test.ts` | 21 de 21 |
| `scripts/ci/railway-config.test.ts` | 62 de 62 |
| `scripts/ci/staging-native-autodeploy-guard.test.ts` | 18 de 18 |

- O teste da borda sobe o gateway escutando numa porta e um processo dono WebSocket real em outra. Não há `fetch` no lugar do handshake: o status vem de um socket TCP cru. Ele cobre:
  - túnel e cabeçalhos;
  - origem;
  - doze bilhetes ruins;
  - SSRF por `nodeBinding`;
  - o 426;
  - quadro, taxa e limites, com o limitador fora do ar;
  - fechamentos sanitizados;
  - cancelamento dos dois lados;
  - processo dono fora do ar e desligamento;
  - a configuração e o perfil infantil.
- O teste do bilhete confere o contrato nos dois sentidos (serviço com borda e borda com serviço), além da URL do anfitrião, da normalização e dos códigos.
- Também conferido à mão: a config real do gateway sobe com o Multiplayer ligado (1019 rotas, 1 socket). O socket responde 426 sem upgrade, e `POST /multiplayer/v1/rooms` sem JWT responde 401.

### Só no CI

Precisam de Postgres e Redis descartáveis e do kernel, pelo `scripts/multiplayer/test-foundation.ts`:

- `multiplayer/tests/db/upgrade-ticket-use.test.ts`: o mesmo `jti` não entra duas vezes, nem por outra pessoa, e a reserva dela continua. Só o hash é gravado, e outro processo não grava.
- `multiplayer/tests/integration/gateway-wss.test.ts`: duas réplicas do gateway em processos próprios, com o `gateway.config.ts` real; o serviço real em outra porta; e o SDK pinado. Casos:
  - **"um segundo socket não reutiliza o ticket de upgrade"**, o caso do plano: `TICKET_INVALID`, um `jti` gravado e o primeiro socket segue na sala;
  - sem a prova da borda, não há ingresso direto (nem com o token interno cru);
  - origem falsa não abre socket;
  - o bilhete da réplica A vale na réplica B;
  - o socket não contorna o RBAC: cliente comum recebe 403, sem JWT recebe 401, e `X-Auth-*` vindo de fora não vale.
- Os testes da sala da 6.2 falam direto com o serviço e assinam a prova como a borda (`gatewayProofHeaders`).

## Commits

| Commit | O que entrou |
| --- | --- |
| `0164b3acb7` | testes negativos |
| `44447a5045` | borda (api-gateway) |
| `1b90bc9b36` | serviço e cliente |
| `625a1ff81f` | variáveis do Railway atrás do portão |
| `a8ed36008d` | testes sem asserção de tipo |
| `1a3060bc87` | tipos da borda com a lib DOM dos consumidores |

## CI

**Run `47992350967`** (ref `qa/multiplayer-etapa6-3-a`, `625a1ff81f`), cancelada depois de achar três erros de tipos meus:
- `typecheck-0`: o Members compila o gateway com a lib DOM, e o construtor `WebSocket` virava o do navegador, sem a forma com cabeçalhos.
- `typecheck-3`:
  - no teste da borda, `once` do `node:net` não existe nos tipos do Bun, e `upgrade` sem dados não aceita `{ data }`;
  - no teste de ponta a ponta, `ReadableStream` sem iterador assíncrono na lib DOM.
- Correção pela causa em `1a3060bc87`: o túnel abre o socket por `Reflect.construct` com o resultado declarado; a porta livre vem do `Bun.listen`; o stderr é lido como texto.
- Nessa mesma rodada, `ci-multiplayer`, `ci-pacotes` e `ci-demais` já tinham passado (o passo do serviço com 137 de 137, sem pular nenhum).
- O CI focado (`47992339944`) recusou: a mudança alcança 15 pacotes. Foi cancelado, como manda a regra, e o da `-b` também.

**Run `47994923344`** (ref `qa/multiplayer-etapa6-3-b`, `1a3060bc87b62f3c0b4c2a46b876a302b4efdc23`): **verde na primeira tentativa** (attempt 1), sem variante de QA, 27 jobs verdes e `deploy-staging` pulado (ref de QA).
- Tipos: `typecheck-0` a `typecheck-3`.
- Testes: `ci-pacotes`, `ci-banco`, `ci-demais`, `ci-sandbox`, `ci-estudio`, `ci-multiplayer` e o `ci` agregador.
- E2E do Estúdio: `studio-e2e-chromium-1`, `-2` e `-3`, `studio-e2e-firefox`, `studio-e2e-firefox-webgl`, `studio-e2e-webkit`.
- Demais: `community-kids-e2e`, `molda-cenarios-e2e`, `virada-browser`, `arquipelago`, `multiplayer-kernel`, `studio-python-extensions`, `studio-storage-macos`, `desktop-windows` e `members-image`.
- No `ci-multiplayer`:
  - kernel e paridade: 23 de 23;
  - cliente e regras: 149 de 149;
  - serviço com Postgres, Redis e kernel reais: 137 de 137;
  - nenhum pulado, com os cinco casos de ponta a ponta e os dois de banco.
- No `ci-pacotes`, os 17 casos de `api-gateway/tests/multiplayer-wss.test.ts` passaram.

## Revisão independente (08/12/2026)

Quatro achados e três dúvidas. Cada um foi conferido no código antes da correção. O teste veio antes do conserto, e o commit do teste foi feito com ele reprovando.

### Achado 1 (MÉDIA): o `beforeUpgrade` do processo dono podia ser contornado sem o cabeçalho `Upgrade`

**Confirmado.** O `BunWebSockets` só chama o `beforeUpgrade` quando `Upgrade` é exatamente `websocket`, mas faz `server.upgrade(req)` em qualquer pedido.

Reproduzi à parte: o Bun 1.3.11 responde 101 sem `Upgrade` e com `Upgrade: foo`, bastando o `Sec-WebSocket-Key`. Assim, um socket sem prova chegava ao Colyseus:
- o "ping" abria;
- no caminho de sala, a recusa do `onAuth` apagava a reserva de socket da pessoa.

**Teste:** `tests/unit/rooms-transport.test.ts`, um handshake TCP cru, sem banco.
- Casos: sem `Upgrade`, `Upgrade: foo` e prova de outro caminho ou de outro `sessionId`.
- Reprovou com 0 de 2 no commit `cab6f795e9`, em que o transporte só saiu para `rooms-transport.ts`, sem mudar o comportamento.

No ponta a ponta (`gateway-wss.test.ts`), o mesmo handshake vai à reserva real, e depois a pessoa entra pela borda com a mesma admissão.

**Correção (`60b42620fa`):** o transporte das salas confere o bilhete e a prova também no `onConnection`, antes do ping, da sala e da reserva do Colyseus. Sem prova, o socket fecha com 1008 e a reserva fica intacta. O `beforeUpgrade` continua recusando com 401 no caminho comum.

### Achado 2 (BAIXA): os testes de uso único não provavam o que diziam

**Confirmado.** O segundo socket era recusado pela reserva do Colyseus (erro 524) antes do `onAuth`.

Pelo fluxo atual do Colyseus, o `jti` repetido não é alcançável:
- o bilhete é preso ao `sessionId`;
- cada reserva de socket tem `sessionId` novo;
- a reserva some quando a entrada falha.

O `jti` no banco é a garantia por baixo da reserva, para a reconexão e as várias réplicas.

**Testes (commit `cab6f795e9`):**
- **"o jti já usado é recusado pelo processo dono, mesmo com a reserva de socket intacta".** O uso do bilhete é gravado antes no banco, e a entrada pela borda chega de fato ao `onAuth`. A resposta é `TICKET_INVALID`, e o lugar continua `reserved`. Sem o insert do `jti` no `onAuth`, a entrada passaria e o teste reprovaria.
- **Réplica B:** depois de entrar pela réplica B, o mesmo bilhete pela réplica A é recusado.
- **Gatilho exercido direto** (`tests/db/upgrade-ticket-use.test.ts`), com insert sem a aplicação no meio:
  - outro processo: `room_upgrade_process_fence`;
  - outra geração: `room_write_generation_fence`;
  - sala fechada: `room_write_closed`.
- Os testes de banco rodam no `ci-multiplayer`, sem pular: os nomes aparecem como `(pass)` no log, e o passo do serviço tem 0 pulados.

### Achado 3 (BAIXA): o desligamento não era totalmente limpo

**Confirmado nos quatro pontos.**

**Testes (`a5dd6a3f77`, quatro reprovavam):**
- upgrade novo durante o dreno (esperado 503);
- upgrade esperando o limitador durante o desligamento (esperado 503, sem túnel e sem nada no processo dono);
- HTTP em voo que nunca responde (o `stop()` termina perto do teto e registra o que ficou).

**Correção (`7ec92861d8`):**
- a rota do socket recusa com 503 durante o dreno;
- depois do `closeAll`, o transporte não deixa nascer túnel, nem de upgrade já em curso;
- a espera pelo HTTP em voo tem teto (`stopRequestsTimeoutMs`, 10 s, abaixo do watchdog de 15 s), e o que sobrar vai para `gateway.stop_requests_pending`;
- `server.stop()` fica dentro de um try/catch, com o erro da promessa no log `gateway.stop_failed`.

A rejeição do `server.stop()` não tem como ser provocada num teste; o guarda está no código.

### Achado 4 (BAIXA): o teste não provava que a vaga de socket volta

**Confirmado como lacuna do teste; o código já devolvia a vaga.** A quarta tentativa caía antes no limite de taxa.

O teste foi separado em três (`a5dd6a3f77`):
- vaga com taxa folgada: dois abertos, terceiro com 429, um fecha, o quarto abre;
- taxa de upgrades com os sockets fechados;
- limitador fora do ar.

O teste da vaga já passava antes do conserto.

### Dúvidas

**Bilhete no Sentry. Era real.** Uma falha lançada na rota do socket subia ao `onError` global, que manda a exceção ao Sentry com o pedido, e a URL leva `?ticket=`. Correção (`7ec92861d8`):
- a rota captura a falha, responde 503 e registra `gateway.socket_failed` só com o nome do erro;
- o `beforeSend` (`protectedGatewayEvent`) reduz ao evento protegido todo evento do caminho do socket, ou com `ticket=` na URL ou na query.

Teste no mesmo arquivo: o transporte lança, a resposta é 503, nada da query vai ao log, e o evento do Sentry sai sem URL, query nem bilhete.

**Limitador sem prazo. Era real.** Correção:
- `limiterTimeoutMs` (padrão de 2 s, máximo de 10 s);
- sem resposta no prazo, a resposta é 503 (falha fechada).

Teste: um armazenamento que nunca responde dá 503 em menos de 2 s, e nada chega ao processo dono.

**`Reflect.construct`.** As opções agora têm o tipo `Bun.WebSocketOptions`.

O resultado continua declarado como `WebSocket`. Quem compila o gateway com a lib DOM (os testes do Members e da IA) recebe o construtor do navegador, sem a forma com cabeçalhos, e não há como escolher a outra assinatura sem cast. O erro síncrono do construtor vai ao log `gateway.socket_upstream_invalid` só com o nome do erro, porque a mensagem pode trazer a URL com o `sessionId`.

### Staging local

A staging local tinha andado 27 commits, sem arquivo em comum com o lote. Foi juntada com o merge `0a33c2171e` (staging `005fe9a21a`).

### CI da revisão

**Run `48003677113`** (ref `qa/multiplayer-etapa6-3-c`, `0a33c2171e`): vermelho só no `ci-multiplayer`, com 140 de 142.
- Os dois testes novos do `jti` passavam `Date` ao SQL cru, que o postgres.js do Bun 1.3.11 recusa antes de chegar à asserção. Era o mesmo engano registrado na 6.1.
- Corrigido em `95a529d57c`, com instante ISO e `::timestamptz`.
- Os demais testes da revisão, inclusive o do achado 1 com a reserva real, já passavam nessa rodada.

**Run `48009980881`** (ref `qa/multiplayer-etapa6-3-d`, `95a529d57cea6faf48510c9a606d00fd96e1041f`): **verde na primeira tentativa** (attempt 1), sem variante de QA.
- 27 jobs verdes e `deploy-staging` pulado:
  - tipos (`typecheck-0` a `-3`);
  - `ci-pacotes`, `ci-banco`, `ci-demais`, `ci-sandbox`, `ci-estudio`, `ci-multiplayer` e `ci`;
  - os seis e2e do Estúdio;
  - `community-kids-e2e`, `molda-cenarios-e2e`, `virada-browser`, `arquipelago`, `multiplayer-kernel`, `studio-python-extensions`, `studio-storage-macos`, `desktop-windows` e `members-image`.
- `ci-multiplayer`:
  - 23 de 23 (kernel e paridade);
  - 149 de 149 (cliente e regras);
  - **142 de 142** (serviço com banco, Redis e kernel reais), nenhum pulado;
  - entre eles o gatilho direto, o `jti` já usado, o handshake sem `Upgrade` e o reuso na réplica B.
- O CI focado foi cancelado nas refs `-c` e `-d`: a mudança alcança mais de 10 pacotes.

**Commits da revisão:**
- `cab6f795e9` e `a5dd6a3f77`: os testes, reprovando;
- `60b42620fa` e `7ec92861d8`: os consertos;
- `052ee017d7`: documentação;
- `0a33c2171e`: merge da staging local;
- `95a529d57c`: instantes ISO nos testes.

## O que fica aberto

- **Conexão de 30 minutos e proxy do Railway:** não cabem no CI. Ficam para a homologação na staging com o serviço criado.
- **Prazo do bilhete pelo direito:** ainda não é limitado pelo fim conhecido do direito (`access_end`). Entra com os direitos pela `HostingPolicy`.
- **Várias réplicas do serviço:** o `nodeBinding` ainda não escolhe réplica, e o socket vai ao único upstream. A 6.6 (MP-24) faz o registro de nós.
- **Sockets simultâneos por pessoa:** são contados por réplica da borda, porque o socket vive nela. Entre réplicas, valem a taxa de upgrades no `GatewayStore` e o lugar único do serviço.
- **Ativação:** criar no painel do api-gateway as três variáveis na mesma ativação do serviço, antes da variável de repositório. Nada foi criado.

## Decisões que só ela pode tomar

1. A trava `TEAM_ROLES` na borda é só da construção. Quando os direitos entrarem pela `HostingPolicy`, ela sai e as rotas ficam só com `statuses: ['active']`. Confirmar esse caminho.
2. As origens de `MULTIPLAYER_SOCKET_ORIGINS` no staging: Família, Kids, Admin?
3. Os limites padrão:
   - 60 mensagens/s por socket;
   - 30 upgrades/min por pessoa e 120 por IP;
   - 2 sockets simultâneos por pessoa;
   - bilhete de 15 s.
