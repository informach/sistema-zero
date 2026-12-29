# Etapa 6.4: host online do navegador e a sala do projeto salvo (MP-21 online), 08/12/2026

Lote da nova ordem do plano (servidor online primeiro). Branch `feat/multiplayer-etapa6-host-online-20261208`, worktree `D:/sz-mp-servidor-20261207`, base `e579f908db` (staging local com a 6.1, a 6.2 e a 6.3 integradas). Sem integrar, sem push na staging, sem PR, sem deploy e nada criado no Railway.

## Decisão que este lote segue

A dona decidiu em 08/12/2026: a fonte da sala online é a **cópia selada do projeto salvo na conta** ("Guardado na sua conta"), conferida e compilada pelo servidor. A publicação do Mural fica para depois (MP-27).

Ela aprovou uma mudança no Core, e só ela: a origem da sala passa a ter dois tipos explícitos.

## Diff exato do Core

Commit `3f02588d91`, mais o teste no commit `36060dbceb`:

| Arquivo | Mudança |
| --- | --- |
| `packages/core/src/multiplayer/room-origin.ts` | novo, 53 linhas |
| `packages/core/package.json` | 1 linha: `"./multiplayer/room-origin": "./src/multiplayer/room-origin.ts"` |
| `packages/core/src/multiplayer/room-origin.test.ts` | novo (3 casos) |

O arquivo novo tem:
- `SavedProjectRoomOriginSchema`: `{ kind: 'saved-project', projectId, revision, sourceHash, accountId, profileId, audience }`;
- `PublicationRoomOriginSchema`: `{ kind: 'publication', binding: PublicationBindingSchema }`;
- `RoomOriginSchema`, a união discriminada por `kind`;
- os tipos e `roomOriginAuthor(origin)`.

O que não mudou:
- o `PublicationBinding` continua como estava;
- nada entrou no índice `@sistemazero/core/multiplayer`;
- nada entrou em `core/src/studio`, então o perfil do studio-runtime não muda.

## O que funciona

### Origem da sala por tipo explícito

- O pedido de criação leva `origin: { kind }`. A forma é conferida antes da fonte; o corpo antigo (`publicationId` solto), um tipo desconhecido e campo a mais são recusados (`RULES_INVALID`).
- A fonte é a porta `RoomOriginResolver`, com um roteador por tipo (`RoomOriginRouter`). A publicação continua sem fonte: `OWNERSHIP_UNRESOLVED` até a MP-27.
- No banco:
  - a 0006 (pelo `db:generate`) acrescenta `origin_kind`, `project_id` e `source_hash`;
  - na origem do projeto salvo, os campos da publicação ficam nulos (`rooms_origin_shape`);
  - a 0007 (`--custom`) põe a origem no vínculo imutável da guarda;
  - o `when` das duas veio do relógio (acima da 0005).

### A sala do projeto salvo, conferida e compilada no servidor

1. O navegador manda ao BFF só o projeto (`{ origin: { kind: 'saved-project', projectId } }`).
2. O BFF (`member-shell/src/routes/multiplayer.ts`):
   - pede ao Members o bilhete da cópia selada **de quem pede** (`getCreationDownload`);
   - confere chaves e recibo com a mesma régua da descida da nuvem (`signCreationDownload`);
   - assina os endereços;
   - manda tudo à borda com o JWT da pessoa e a prova HMAC do `member-shell` (`gatewayFetchDual`).
3. A borda só aceita a criação com as duas provas (`mode: 'all'`), com até 256 KiB. As regras nunca passam por essa rota: vão só o recibo, as chaves e os endereços.
4. O serviço (`SavedProjectResolver`):
   - aceita só as chaves do perfil da borda (endereço físico ou canônico do sujeito). A cópia de outra pessoa é recusada antes de qualquer leitura;
   - aceita só endereços na base configurada (`MP_SAVED_PROJECT_STORAGE_BASE_URL`) e no caminho exato da chave;
   - confere bytes comprimidos, manifesto e cada parte contra o recibo. Parte faltando ou a mais recusa;
   - compila com `@sistemazero/studio/multiplayer-saved-project`: mesmo compilador, mesmo descritor do motor e mesmo kernel do laboratório local;
   - guarda as regras e o projeto conferidos na memória do processo enquanto alguma sala aberta usa a origem.
5. Direito: só a equipe, pela `HostingPolicy` (`ConstructionTeamPolicy`), e só o próprio autor (perfil) abre a sala do projeto salvo.
6. O jogo da sala (`GET /v1/rooms/:id/artifact`) sai só para quem tem lugar ativo e direito. Assim as outras pessoas da equipe recebem o mesmo projeto e as mesmas regras.

### Host online do navegador (`multiplayer-client/host`)

- `createHostSession` guarda a admissão e a conexão pela borda. Cada entrada e cada volta pedem lugar e bilhete **novos**.
- **Volta:** a queda que não é o fim da sala tenta voltar com espera crescente (250 ms a 4 s). A volta conserva lugar e época no servidor, e a sequência dos controles continua acima da última confirmada.
- **Fim:** é terminal quando a sala encerra (inclusive cercada), a conexão é trocada, o protocolo é recusado ou o direito acaba (`access-ended`, sem insistir). Esgotadas as tentativas, `transport`.
- **Sair:** é consentido (`mp.leave` mais a saída consentida do SDK).
- O bilhete fica no host. O jogo da criança nunca o vê, e nada vai para o documento.

### A mesma execução da sala local (`studio/bridge/onlineExecution.ts`)

- `createOnlineMultiplayerExecution` devolve a mesma interface de `createLocalMultiplayerExecution`. A prévia, a ponte e o motor não mudaram, e o bootstrap do iframe também não (teto de 450.000 caracteres intacto).
- O contexto vem do estado confirmado da sala. As regras do servidor são conferidas pelo hash no codec antes de qualquer envio.
- Revogação:
  - um estado de outra rodada ou de outra ocupação revoga a execução sem sair da sala;
  - só a saída da partida sai da sala;
  - o fim da sessão revoga com o motivo dela.

### No editor, só para a equipe

- A prop `multiplayerOnline` (o adaptador do BFF) é latchada e só vale com `multiplayerLab`. O Kids e o Família só a criam para a equipe (o mesmo papel do laboratório). Para quem não é da equipe, nada muda.
- A seção "Sala online da equipe" fica na aba "Quatro jogadores":
  - abrir a sala do projeto salvo;
  - código da sala (`<sala>.<geração>`) para as outras pessoas da equipe;
  - entrar com o código;
  - pronto e começar (só quem hospeda começa, pausa e recomeça);
  - sair.
- Cada pessoa joga na própria tela, com o jogo que o servidor conferiu, no mesmo documento da prévia (`buildSavedMultiplayerDocument`).
- Revoga ao trocar de projeto ou de fontes, ao entrar noutra sala, ao perder o direito e ao sair.
- Identidade Kids: os mesmos componentes e tokens do painel do laboratório (`Button` de `#ui`, `sz-*`).

### Rotas finas e variáveis

- Kids e Família: `/api/multiplayer/salas`, `…/[roomId]/entrada`, `…/jogo` e `…/fim`.
- A sessão da criança não alcança `/api/multiplayer/*` no BFF, como na borda.
- `MULTIPLAYER_SOCKET_URL` no `community-kids` e no `community` (o Família) e `MP_SAVED_PROJECT_STORAGE_BASE_URL` no serviço, só com o portão do Multiplayer aberto. Nada criado no Railway.

## Origens do socket (`MULTIPLAYER_SOCKET_ORIGINS`)

Os apps que hospedam o editor do Estúdio, levantados no código:
- `community-kids/src/app/(app)/estudio/page.tsx`: `multiplayerLab` pelo papel da conta;
- `familia/src/app/(app)/estudio/page.tsx`: o serviço Railway `community`, que constrói `packages/familia/Dockerfile`.

O Admin hospeda o Estúdio só no editor de aula, sem o laboratório, e o `community` adulto antigo não tem o editor.

| App | Origem exata no staging |
| --- | --- |
| Kids | `https://community-kids-staging.up.railway.app` |
| Família (serviço `community`) | `https://community-staging-66f2.up.railway.app` |

Valor: `MULTIPLAYER_SOCKET_ORIGINS=https://community-kids-staging.up.railway.app,https://community-staging-66f2.up.railway.app`.

O `MULTIPLAYER_SOCKET_URL` dos dois apps é a URL pública do api-gateway do staging (`https://api-gateway-staging-9fa3.up.railway.app`).

## Decisões registradas

1. **Fonte da sala online (08/12/2026):** a cópia selada do projeto salvo na conta ("Guardado na sua conta"), conferida e compilada pelo servidor.
2. **Publicação do Mural depois:** a origem `publication` continua sem fonte até a MP-27.
3. **Core:** a única mudança aprovada é a origem da sala com dois tipos explícitos (`room-origin.ts`, commits `3f02588d91` e `36060dbceb`). A revisão não mexeu no Core.

## Revisão independente

Cada achado foi conferido no código. O teste foi escrito antes e reprovou (o `bun test` de um arquivo, com o motivo da falha), salvo os testes de banco: esses só rodam no `ci-multiplayer`, com Postgres, e aqui se pulam.

| # | Achado | Teste que reprovou antes | Correção (commit) |
| --- | --- | --- | --- |
| 1 | MÉDIO: o host insistia depois que o direito acabava. A recusa do adaptador real (`MultiplayerOnlineError`) virava `SERVICE_UNAVAILABLE` e era repetida 5 vezes até `transport`. | `multiplayer-client/tests/host.test.ts`: "a recusa do adaptador do BFF (outra classe, o mesmo formato)…" e "falha passageira do adaptador…" (reprovaram: `transport` no lugar de `access-ended`). `member-shell/tests/multiplayer-online-adapter.test.ts`: o adaptador real com o host, 404/403 do BFF. | `662da99077`: o código vem de qualquer `Error` com `code` texto; 404 do BFF e 401/403 da borda acabam o direito; 5xx/429 seguem passageiros; código desconhecido encerra sem insistir. |
| 2 | MÉDIO-BAIXO: o cache de regras despejava a entrada de uma sala aberta, e o `put` rodava antes da política e da transação. | `multiplayer/tests/unit/saved-project-origin.test.ts`: resolver sem a sala nascer não guarda nada; teto de entradas com salas abertas; teto de bytes com a reserva pendente contando (reprovaram: o arquivo nem carregava o prazo exportado, e o `put` guardava na resolução). `tests/db/room-origin.test.ts`: a reserva só fica quando a sala nasce (recusa, desistência e repetição). | `09742e5212`: o resolvedor só reserva (`RoomOriginHold`); o `RoomService.create` confirma depois da transação e solta em qualquer outro desfecho. Nada sai para dar lugar a outra origem. O teto é de 32 entradas e 256 MiB de JSON conferido. Sem espaço, `CAPACITY_REACHED`. |
| 3 | BAIXO: `/artifact` saía depois que o lugar vencia. | `tests/db/room-origin.test.ts`: "o jogo da sala não sai depois que a reserva ou a volta do lugar venceu…" (banco, no CI). | `09742e5212`: `seatedOrigin` usa a mesma regra do `expireLapsed` (reserva e volta no prazo; sala só reservada vencida também recusa). |
| 4 | BAIXO: o prazo da borda (10 s) era menor que o do serviço (30 s), o serviço não seguia o cancelamento e o navegador sorteava uma chave nova a cada tentativa. | Serviço: `http-api.test.ts` (a criação leva o sinal do pedido; reprovou com `undefined`), `saved-project-origin.test.ts` (desistência e contrato do prazo com `multiplayerGatewayFromEnv`), `tests/db/room-origin.test.ts` (desistência sem vaga presa). Estúdio: `labOnline.test.ts` (a criação que falhou repete com a mesma chave; reprovou com chave indefinida). Adaptador: a chave recebida vai no cabeçalho (reprovou com a chave sorteada). BFF: a chave da borda presa à cópia (reprovou com a chave crua). | `09742e5212` (serviço), `b0c51b68ee` (Estúdio e adaptador), `1b64ce4ba6` (BFF). Detalhe abaixo. |
| 5 | BAIXO-MÉDIO: a Virada V8 deixava abrir uma versão velha em silêncio. Se ler o modo falhava, o aviso `canonical_subject` sumia e o BFF abria a cópia V1. | `members/tests/unit/creation-download-explicit-source.test.ts` (reprovou: `legacy` não vinha dito). `member-shell/tests/multiplayer-routes.test.ts`: "a baixa sem a fonte explícita… não abre a cópia V1" (reprovou: 201 no lugar de 503). | `4ed1432ebd` (Members) e `1b64ce4ba6` (BFF). Detalhe abaixo. |

### Pontos abertos da revisão

| Ponto | Teste que reprovou antes | Correção (commit) |
| --- | --- | --- |
| Abertura duplicada: `labOnline.enter()` não abortava um `opening` pendente. | `labOnline.test.ts`: "duas entradas ao mesmo tempo…" (reprovou: o sinal da primeira não abortava). | `b0c51b68ee`: a entrada nova aborta a abertura pendente; a sessão que chega depois fecha sem virar a atual. |
| Saída sem prazo: `host.close()` esperava `leave(true)` sem prazo. | `host.test.ts`: "a saída que a sala não confirma no prazo…" e "a saída que falha também encerra o socket" (reprovaram: pendurou e não fechou o socket). | `447a34ff3d`: 2 s para a saída consentida (uma ida e volta pela borda, a ordem do prazo do limitador). Sem confirmação, ou com falha, `terminate()` fecha o socket (`connection.close()` do SDK pinado). A volta que chega depois do fechamento usa o mesmo prazo. |
| Corpo sem limite: o `readJson` do BFF lia tudo antes de medir. | `multiplayer-routes.test.ts`: "o corpo é lido com limite…" (reprovou: leu 1025 pedaços). | `1b64ce4ba6`: leitura em pedaços até 4 KiB; o `content-length` declarado acima do teto recusa antes. |
| Revisão não conferida. | Não há teste: a correção pedida não é possível só com os bytes (abaixo). | Risco residual aceito (abaixo). `09742e5212` só tirou a comparação do valor com ele mesmo: agora a criação também confere que a origem é a cópia do recibo (`sourceHash`), e o comentário diz o que o serviço prova. |

### Achado 4 em detalhe: prazo, cancelamento e idempotência

- **Medida (08/12/2026, `bun` 1.3.11, armazenamento em loopback):** o maior projeto que o Estúdio admite tem 33 milhões de caracteres de materiais (`MAX_ASSETS_TOTAL_CHARS`). Uma cópia com 30 MiB de JSON (22,6 MiB comprimidos, 120 materiais) levou 1.239, 922 e 1.023 ms de servidor para ler, conferir, materializar e compilar. 16 MiB levaram 530 a 580 ms (1.722 ms na primeira, a frio). A leitura no R2 a 10 MB/s soma cerca de 2,3 s.
- **Prazo:** a conferência passou de 30 s para 7 s (`SAVED_PROJECT_RESOLVE_TIMEOUT_MS`), o dobro da soma medida, dentro dos 10 s da borda e com folga para o corpo e a transação. O prazo da borda não mudou. Um teste de contrato reprova se a soma passar do prazo da borda.
- **Cancelamento:** a API passa o `request.signal` à criação, que o leva ao resolvedor (`AbortSignal.any` com o prazo) e à transação. Cancelado antes do commit, a transação volta inteira: sala, slot do autor, vaga de anfitrião e chave.
- **Idempotência:** o Estúdio guarda a chave do pedido até chegar uma sala (outro projeto, chave nova). O adaptador manda essa chave. O BFF a prende à cópia: `sala-` + SHA-256 de `[chave do navegador, revisão, selo]`. Assim, repetir sobre a mesma cópia devolve a sala que já existe, e salvar uma versão nova vira outro pedido. Sem isso, o serviço recusaria a mesma chave com outro corpo.
- **O que sobra:** se o commit acontece no instante do 504, a sala existe. A repetição com a mesma chave a devolve, e a reserva sem dono vence em 30 s, como antes.

### Achado 5 em detalhe: o que mudou no Members (para avisar a frente Escola)

- **Arquivo:** `packages/members/src/interfaces/http/routes/creations.routes.ts`, commit `4ed1432ebd`.
- `withCreationSource(source, read, { explicit })` ganhou a opção `explicit`. Com ela, o modo `legacy` também vem dito (`creationSource: 'legacy'`).
- A opção só liga na baixa V1 com `studioReader=STUDIO_SEALED_STORAGE_READER`, o caminho do BFF da sala online e também da descida da nuvem do editor.
- A falha da leitura do modo continua sem fonte (o `catch` segue). Quem precisa da certeza decide fechado.
- Não mudaram: a lista, a baixa sem leitor, o leitor legado (`studio-parts-v2`), a rota `/members/access` e as portas da V6.
- O editor já tratava `legacy` como a ausência (`creationSourceFromServer` e `observeSource`), então nada muda para ele.
- No BFF da sala online, só abre a cópia V1 com `creationSource` `legacy` ou `migrating`. Sem a fonte, a resposta é 503 `SERVICE_UNAVAILABLE`, antes de assinar qualquer endereço. `canonical_subject` continua com `SAVED_PROJECT_SOURCE_PENDING`.

### Revisão não conferida: risco residual aceito

**Decisão de 08/12/2026: risco residual aceito, sem mexer no Members agora.** O motivo:
- O BFF faz parte da fronteira de confiança. Ele já carrega o JWT e a prova HMAC, e um BFF comprometido já poderia fazer coisa pior.
- O serviço confere a identidade e os bytes (`sourceHash`), e só abre cópias do próprio perfil.
- O assunto volta na MP-27, quando a revisão publicada fica presa pelo runtime, ou antes de abrir para crianças (Etapa 5). Nessa hora entra a opção (a): o Members assina perfil, projeto, revisão, nonce e hash.

O levantamento que levou à decisão:

- O pedido era prender a revisão aos bytes conferidos, pelo manifesto ou pelo hash. Mas nem o recibo selado (`StudioSealedReceiptSchema`) nem o manifesto (`StudioSealedManifestSchema`) têm a revisão.
- A chave do selo usa um `nonce` aleatório, sem a revisão. O documento do projeto também não tem um contador da nuvem.
- Quem sabe qual revisão é a última é só o Members. O serviço prova a cópia (`sourceHash`), não a revisão.
- Um BFF comprometido ainda pode escolher uma cópia antiga do próprio perfil que continue no armazenamento. O BFF apaga a revisão anterior depois do commit, mas por melhor esforço.
- As opções levantadas mexem no Members:
  - (a) o Members assina `(perfil, projeto, revisão, nonce, jsonSha256)` com uma chave que o Multiplayer confere (a escolhida para quando o assunto voltar);
  - (b) o Multiplayer pergunta ao Members a cópia corrente, com um endereço e um token próprios.

## Provas

- **Testes de um arquivo, aqui (sandbox desligado):**
  - `multiplayer-client/tests/host.test.ts`: 14 de 14;
  - `member-shell/tests/multiplayer-online-adapter.test.ts`: 4 de 4;
  - `member-shell/tests/multiplayer-routes.test.ts`: 11 de 11;
  - `studio/.../editorHost/labOnline.test.ts`: 11 de 11;
  - `members/tests/unit/creation-download-explicit-source.test.ts`: 3 de 3;
  - `multiplayer/tests/unit/saved-project-origin.test.ts`: 13 de 13;
  - `multiplayer/tests/unit/http-api.test.ts`: 14 de 14;
  - `multiplayer/tests/unit/room-origin.test.ts`: 6 de 6.
- **Biome** nos arquivos mexidos: limpo.
- **CI focado** (`48142447579` na ref `f` e `48150119340` na ref `g`): o plano recusou nas duas, porque o diff para a staging passa de 10 pacotes e tem o Core do lote. Foram cancelados.
- **CI completo, 1ª rodada** (`48142473473`, ref `qa/multiplayer-etapa6-4-f`, SHA `6f9f9cf15c`): duas falhas do lote.
  - `typecheck-0`: o `toEqual` do teste novo do Members (`creation-download-explicit-source.test.ts`) não passava nos tipos.
  - `ci-multiplayer`: o `online-host.test.ts` monta à mão o bilhete do Members para o BFF real, e o bilhete não tinha `creationSource`. O BFF passou a recusar sem a fonte, como deve, e respondeu 503.
  - Correção no commit `516a3acdda`, só nos dois testes. Nessa rodada, `ci-estudio`, `ci-pacotes` e os e2e ficaram verdes.
- **CI completo, 2ª rodada** (`48150126019`, ref `qa/multiplayer-etapa6-4-g`, SHA `516a3acddaed027f0455f3899f6cce26c935d6af`):
  - Verdes: `ci-multiplayer`, `typecheck-0` a `typecheck-3`, `multiplayer-kernel`, `ci-banco`, `ci-sandbox`, `ci-demais`, os e2e do Estúdio (Chromium 1 a 3, Firefox, Firefox WebGL e WebKit), `community-kids-e2e`, `molda-cenarios-e2e`, `virada-browser`, `arquipelago`, `studio-python-extensions`, `members-image`, `desktop-windows` e `studio-storage-macos`.
  - `ci-estudio`, tentativa 1: falhou `src/official-extensions/multiplayer/bridge/localExecution.test.ts` > "fonte prepara o SDK com a confirmação própria e atualiza consultas pelo Worker e portas reais", com `RUNTIME_BUDGET_EXCEEDED` (o orçamento de CPU do kernel no runner). O código do Estúdio é o mesmo da 1ª rodada, onde o job passou. **Repetição declarada:** `gh run rerun --failed` (tentativa 2), ainda em andamento quando este recibo foi comitado.
  - `ci-pacotes`, tentativas 1 e 2: falhou `community-kids/tests/activity-interactive-player.test.tsx` > "atividade interativa no player real > conflito ao concluir oferece recarga e usa a versão atualizada" (passou do prazo de 5 s). O teste é de **outra frente** (Bibliotecas, `d07404f480`); os commits do lote não mexem no `community-kids`, e o job passou na 1ª rodada. Não bloqueia o lote.

## Pendências

- **Prova no navegador (Playwright):** abrir a sala do projeto salvo, entrar com o código noutra sessão da equipe, jogar, cair e voltar, e sair. Hoje há o ponta a ponta com o SDK e a borda em processos (`online-host.test.ts`), mas não com o editor num navegador de verdade.
- **Fonte canônica do sujeito:** o projeto guardado na conta nova (`creationSource: canonical_subject`) segue recusado (`SAVED_PROJECT_SOURCE_PENDING`). A sala online dele depende da leitura canônica.
- **Revisão provada pelo serviço:** risco residual aceito (acima). Volta na MP-27 ou antes da Etapa 5, com a opção (a).
