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
