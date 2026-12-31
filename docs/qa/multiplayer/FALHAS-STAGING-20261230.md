# Quatro falhas do aceite do Multiplayer na staging (30/12/2026)

O [aceite do Python de 29 e 30/12](MP-22-ACEITE-PYTHON-20261229.md) (runs
[52697323594](https://github.com/informach/sistema-zero/actions/runs/52697323594) `-i` e
[52702720258](https://github.com/informach/sistema-zero/actions/runs/52702720258) `-j`, mais os
runs `-c` a `-h` da mesma tabela) achou quatro problemas que não são da CSP. Este recibo prova a
causa de cada um com logs do Railway, a analítica do Worker na Cloudflare, os artefatos dos runs e o
código. Só leitura no Railway e na Cloudflare: nenhum deploy, nenhuma variável e nenhum push na
`staging`.

| Item | Causa | Defeito de código? | Conserto |
| --- | --- | --- | --- |
| 1a. Worker responde 404 sem CORS ao runtime Python | o cache do catálogo Python compartilhava, entre pedidos, a leitura do R2 em andamento; quando o pedido que a começou era cancelado pelo navegador, o isolado ficava "envenenado" e respondia 404 a todo pedido seguinte; o 404 saía sem CORS | **sim** (studio-runtime) | nesta branch; precisa de deploy do Worker |
| 1b. Editor preso | com o Worker recusando: o analisador desiste em 35 s e mostra "Tentar de novo" (não fica preso). A Ponte em "Atualizando os blocos…" **sem nenhum erro no console** (runs `-f`, `-h`, `-i`, `-j`): o ambiente descarta com `AbortError` a autorização de análise mais velha quando outra mais nova chega antes, e o controlador da análise repassava esse erro ao editor, que o ignora | **sim** (studio) | **resolvido** em [PONTE-E-PUBLICACOES-20261230](PONTE-E-PUBLICACOES-20261230.md); precisa de deploy de Kids, Família e Admin |
| 2. `jogo-pro` 502 `PRO_BUILD_FAILED` | o Worker de staging roda o runtime da `main` (implantado às 03:30 UTC), sem os carregadores da MP-58; o carregador novo do Mundo 3D conta como arquivo do autor e passa do teto de 256.000 caracteres | não (deploy fora de ordem) | deploy do studio-runtime da staging |
| 3. `/fim` 503 | o `close` esperou mais de 1,5 s pela trava do autor/anfitrião (`lock_timeout`) e o serviço respondeu 503; quem segura a trava não está provado | provável, origem não provada | nenhum (instrumentar primeiro) |
| 4. `ROOM_OUTPUT_EXCEEDED` | o aceite mandava a coleta 3D de 8 faíscas (297 KiB/s); o teto aprovado da MP-58 é 256 KiB/s; desde `459c9fea8f` a fixture usa 4 faíscas | não | nenhum |

## 1a. O Worker respondia 404 sem CORS ao runtime Python

**Sintoma.** No console do Kids: "Access to fetch at '…/v1/runtime-deployments/<hash>' … No
'Access-Control-Allow-Origin' header", e o mesmo para `analysis-frame.mjs` e `frame.mjs` (origem
`null`). A sonda do aceite, no mesmo instante, recebia 200 com `access-control-allow-origin: *`.

**O que o Worker respondeu (Cloudflare, `workersInvocationsAdaptive`, script
`sistemazero-studio-runtime-staging`).** Todo 404 de 29/12 00:00 a 30/12 09:00:

| Minuto (UTC) | Versão | 404 | Tempo de parede p50 |
| --- | --- | --- | --- |
| 29/12 11:00, 17:22, 19:22 | `dc6e`, `7eca`, `7623` | 1 cada | 0,4 a 1,6 ms |
| 30/12 03:36 | `5554` | 3 | 0,6 ms |
| 30/12 04:37 a 04:49 (run `-e`, "O analisador demorou demais" em todos os motores) | `5554` | 19 | 0,3 a 1,0 ms |
| 30/12 06:27 e 06:28 (run `-h`, a sala Raylib 3D) | `5554` | 4 | 0,7 a 1,3 ms |

Os 404 são as três recusas do console (metadados, `analysis-frame.mjs`, `frame.mjs`) e as novas
tentativas. Saíram em menos de 1,3 ms: antes de qualquer leitura no R2. E **cada grupo de 404
começa logo depois de um pedido que o navegador cancelou** (`status = clientDisconnected`):

| Segundo (UTC) | O que aconteceu |
| --- | --- |
| 03:36:39 | 2 cancelados; 03:36:40, 3 × 404 em 0,6 ms |
| 04:37:21 | 1 cancelado com 55,4 ms de parede e **2 × 404 com 55,8 ms** (os pedidos que esperavam a mesma leitura caíram junto); 04:37:22, 3 × 404 em 0,5 ms |
| 04:38:30 | 1 cancelado; 04:38:31, 2 × 404 |
| 04:39:39 | 2 cancelados; 04:39:40, 2 × 404 |
| 04:46:13 | 2 cancelados e 1 × 404 com 38,9 ms; 04:46:14, 2 × 404 em 0,4 ms |
| 06:27:18 | 1 cancelado; 06:27:19 e 06:27:20, 3 × 404 em 0,7 ms; 06:28:00, o "Tentar de novo" caiu no mesmo isolado: 1 × 404 |

Entre esses grupos o mesmo Worker respondia 200 a outros pedidos (outros isolados). Hoje, os 12
manifestos Python do catálogo da equipe respondem 200 com `*` nas três rotas (sonda de 30/12).

**Causa no código.** `packages/studio-runtime/src/python-configuration-storage.ts`
(`createPythonRuntimeConfigurationLoader`, na origin/staging `c0eb57b02d`) guardava no isolado a
PROMESSA da leitura do catálogo em andamento, para os pedidos seguintes esperarem a mesma leitura. Num
Worker, essa leitura pertence ao contexto de I/O do pedido que a começou. Com
`handle_cross_request_promise_resolution` (padrão desde 2024-10-14; o Worker usa
`compatibility_date` 2026-07-01), "as continuações de uma promessa são agendadas no contexto certo se
ele ainda existir, ou descartadas se ele já acabou" (documentação da Cloudflare, Compatibility
flags). Quando o navegador cancela o pedido que começou a leitura (trocar o quadro, instalar uma
extensão, abrir outro projeto):

1. a leitura nunca termina para os outros pedidos que a esperavam, e o runtime cancela a espera
   deles (os 404 de 55,8 ms às 04:37:21);
2. as continuações que marcavam a entrada como resolvida e a tiravam do cache eram do pedido
   cancelado e foram descartadas: a entrada fica no cache para sempre;
3. todo pedido seguinte que cai nesse isolado espera uma promessa morta e é recusado na hora (os 404
   de 0,5 ms), até o isolado ser reciclado.

A recusa sai por `unavailable()` (`python-distributions.ts:131`) ou `unavailableArtifact()`
(`index.ts:306` a `330`), as duas sem `Access-Control-Allow-Origin`. O navegador não deixa o editor
ler um 404 sem CORS e só mostra "CORS".

O código das rotas Python é o mesmo nas três versões do Worker (`git diff c0c4bd49e3 9c385a5e54
origin/staging -- packages/studio-runtime/src` vazio). O que mudou a partir de 03:30 foram os
isolados novos do deploy e um aceite que abre e troca muitos quadros Python.

**Conserto (esta branch).**
- O carregador só compartilha entre pedidos o catálogo PRONTO (dado e funções puras); cada pedido
  sem ele lê o R2 com o seu sinal e o prazo de 10 s. Duas leituras simultâneas de um isolado frio
  custam uma leitura a mais; nenhum pedido espera I/O de outro.
- As recusas das rotas públicas do runtime (`/v1/runtimes/…` e `/v1/runtime-deployments/…`) saem
  com `Access-Control-Allow-Origin: *` e `Cross-Origin-Resource-Policy: cross-origin`, como as
  respostas boas: o editor passa a ler o 404.
- Testes: `tests/python-configuration-storage.test.ts` "uma leitura de outro pedido que nunca termina
  não prende nem envenena os pedidos seguintes" (a primeira leitura nunca responde, como no Worker);
  reprovou no código antigo (o segundo pedido ficou preso, `Received: true`) e passa no novo. O teste
  de leituras simultâneas passou a exigir uma leitura por pedido (reprovou com `Received: 1`). Em
  `tests/python-distributions.test.ts`, o 404 dos metadados e do `frame.mjs` sai com CORS e CORP
  (reprovou com `Received: null`).
- `runtime/validation-profile.json` regenerado (o perfil inclui `src/`).

**O Worker precisa de deploy novo** (staging e, na promoção, produção) para o conserto valer.

## 1b. Por que o editor não se recuperava

- **Com o Worker recusando** (runs `-c` a `-h`): o quadro do analisador não carrega o
  `analysis-frame.mjs`, a sessão espera 35 s (`studio/src/python/language/session.ts:96`) e o
  editor mostra "O analisador demorou demais para iniciar." com "Tentar de novo". Não fica preso,
  mas a nova tentativa caía no mesmo isolado envenenado (06:28:00). Com o conserto 1a, o isolado
  não envenena e o 404, quando houver, chega ao editor como erro legível.
- **A Ponte parada em "Atualizando os blocos a partir do código…" sem nenhum erro** (runs `-f`,
  `-h`, `-i` e `-j`, sempre no passo "Instalar <motor>"): no momento, a sonda do aceite via o Worker
  com 200 e CORS nos quatro endereços e o console vazio (`"bloqueios":[],"erros":[]` no
  `registro.jsonl`). Não é o Worker. Pela leitura de `PythonBlocklyEditor.tsx` (`refresh`, ~780), o
  estado "loading" só sai por resultado, erro ou nova atualização; uma análise cancelada
  (`AbortError`) é ignorada sem reagendar, e o `controller.ts` cancela o trabalho quando o dono muda
  (ambiente, época de escrita, manifesto do projeto). **Não provei** qual desses caminhos acontece ao
  instalar um motor, nem reproduzi a parada sem navegador. Para provar: o aceite registrar, quando
  a Ponte parar, a fase do editor e o motivo da última análise cancelada (um `data-` na tela de
  blocos), ou um e2e no GitHub que instale um motor e meça a Ponte.
- **Resolvido em [PONTE-E-PUBLICACOES-20261230](PONTE-E-PUBLICACOES-20261230.md):** a troca do
  dono remonta o editor e não prende a Ponte. O que prende é o `AbortError` que vem de fora com o
  pedido ainda valendo: o `contextEnvironmentCore` descarta a autorização de análise mais velha
  quando outra mais nova do mesmo ambiente (a execução da prévia) chega antes, e o ambiente
  encerrado também chegava como `AbortError`. O controlador agora refaz o pedido (até 3 vezes) e
  recusa com o motivo quando o ambiente acaba. Teste que reprovava antes:
  `studio/src/python/language/controller.cancellation.test.ts` (inclusive com o ambiente de aula
  de verdade).

## 2. `jogo-pro` respondeu 502 `PRO_BUILD_FAILED`

**Evidência.** Run `-i`, `i/registro.jsonl`, 07:07:10.760 UTC: `POST
/api/multiplayer/salas/:id/jogo-pro` 502 `PRO_BUILD_FAILED`, mensagem "Um arquivo do projeto
ultrapassou o tamanho permitido.". A frase vem de `core/src/studio/build-contract.ts:160`
(`FILE_TOO_LARGE`), que o Worker aplica ao pedido; o BFF a repassa como
`StudioProRuntimeUpstreamError` (`member-shell/src/routes/multiplayer.ts:876`). O BFF tinha passado
pelo mesmo teto com o mesmo `studioProBuildFileLimitError` (`member-shell/src/server/studio-pro-runtime.ts`):
a diferença é a tabela de cópias da plataforma de cada lado.

**Causa.** O carregador da partida do Mundo 3D do Pro (`src/converted/sz-ext/world-3d.js` projetado
pelo `multiplayerBuild.ts`) só fica fora do orçamento do autor (256.000 caracteres por arquivo) se o
sha256 dele estiver em `core/src/studio/pro-multiplayer-loaders.generated.json`. A MP-58 mudou o
bootstrap do Mundo 3D (`0c4f399a48`; `world3dBootstrap.generated.json` tem 297.404 bytes sozinho) e
acrescentou os sha256 novos (`2b20b4ea21`, `dda15e29…` e `b2d6afd5…` para o `world-3d.js`). O Worker:

| Worker | Implantado | De onde | Conhece `dda15e29…`/`b2d6afd5…` | Perfil |
| --- | --- | --- | --- | --- |
| `sistemazero-studio-runtime-staging` (`55546fbe`) | 30/12 03:30:52 UTC | run [52670534359](https://github.com/informach/sistema-zero/actions/runs/52670534359) "Deploy runtime qualificado", ref `main`, `9c385a5e54`, alvo staging | não (só o antigo `3cc2cc43…`) | `6458c1a2…` (o da `main`) |
| `sistemazero-studio-runtime` (produção) | 30/12 03:40:50 UTC | run [52672203798](https://github.com/informach/sistema-zero/actions/runs/52672203798), `main` | não | o mesmo bundle |

A `main` (`9c385a5e54`) não tem a MP-58 (`git merge-base --is-ancestor 2b20b4ea21 9c385a5e54`: não).
A staging (`c0eb57b02d`) espera o perfil `81d53e8f…`. Em 29/12 (run 52604095796, 200 em 11,3 s) nem
o Kids nem o Worker tinham a MP-58, então os dois lados batiam. Com a MP-58 no Kids da staging
(madrugada de 30/12) e o Worker da `main`, o carregador novo virou "arquivo do autor" grande demais.

**Conserto:** nenhum código. Implantar o studio-runtime da staging atual (o `CLAUDE.md` do Estúdio já
manda: "Mudou um motor, o bootstrap ou o Multiplayer: rode `gen:pro-engine-copies` e implante o
studio-runtime"). **Produção:** o Worker de produção também é o da `main`; a promoção que levar a
MP-58 à `main` precisa implantar o studio-runtime junto, senão a sala do Pro do Mundo 3D (hoje só
da equipe) recusa igual. Sugestão: o deploy de um app conferir que o perfil do Worker no ar é o da
mesma revisão (hoje nada confere).

## 3. O `/fim` da sala respondeu 503

**Caminho.** `community-kids/.../salas/[roomId]/fim/route.ts` → `member-shell/src/routes/multiplayer.ts:1007`
(repassa a resposta da borda, sem nova tentativa) → borda `multiplayer-room-close` → `POST
/multiplayer/v1/rooms/:id/close` → `room.service.ts:669` `close()` dentro de `withRoomTransaction`,
que trava o autor e o anfitrião com `set local lock_timeout='1500ms'` (`transaction.ts:133-140`).
Um erro inesperado cai no `catch` final de `interfaces/http/api.ts` e vira 503 `SERVICE_UNAVAILABLE`.

**Evidência (Railway).**
- Run `-j`: 07:44:29.148 UTC, Postgres PID 733345, `canceling statement due to lock timeout` em
  `select pg_advisory_xact_lock(hashtextextended($1,0))`; 07:44:29.150, multiplayer
  `http.unexpected_error`; 07:44:29.155, borda `multiplayer-room-close` 503 em 1.539 ms.
- Run `-f`: 05:19:23.014 e .028, dois `lock timeout` na mesma trava; 05:19:23.021
  `http.unexpected_error` e 05:19:23.030 `room.lease_renew_failed`.
- O Postgres estava quase parado (0,01 a 0,09 núcleo por minuto das 07:30 às 08:00) e o multiplayer
  usou 0,09 núcleo no minuto das 07:44. Mesmo assim há cerca de 70 `lock timeout` entre 03:12 e
  07:56 de 30/12, um grupo em cada sessão de sala; na sala do Jogo 2D (07:47 a 07:57) vieram
  `room.checkpoint_failed`, `journal_failed` e `lease_renew_failed` nos mesmos segundos.

**A sala não fica presa para sempre.** No `-j`, a sala acabou sozinha às 07:45:27 (`room.ended
reason=empty`, 120 s depois de aberta, ninguém conectou); no `-f`, `room.hostless` às 05:19:24 e
`room.ended reason=host-left` às 05:20:24. O `HOST_ROOM_LIMIT` do `-j` veio da sala do Pro pedida
entre 07:44:29 e 07:44:36, antes do fim da anterior. O `close` pode ser repetido (sala fechada
devolve `{closed:true}`), mas nem a borda, nem o BFF, nem a tela repetem.

**Causa provada:** o `close` esperou mais de 1,5 s pela trava e o serviço respondeu 503. **Não
provado:** qual transação segurou a trava (renovação de posse, diário, checkpoint e lugares disputam a
mesma trava de segundo em segundo). Os logs (`composition-root.ts:959`) gravam só o `name` do erro,
sem SQLSTATE nem mensagem. **Sem conserto aqui**: repetir o `close` no 55P03 só esconderia o
sintoma. Para provar: gravar o código e a mensagem do Postgres nesses logs e o tempo de cada
transação com a trava presa (as de mais de ~500 ms, com a operação), ou ligar `log_lock_waits` no
banco de staging (configuração, fica com ela). **Produção:** mesmo código e mesma trava; encerrar
pode dar 503 e o anfitrião fica sem abrir outra sala por 60 a 120 s.

## 4. `ROOM_OUTPUT_EXCEEDED` nas salas 3D (03:03 a 05:25 UTC)

**Não é defeito do teto.** A borda registrou 422 em `multiplayer-room-create` da equipe de 03:03:23
a 05:25:05 (inclusive 04:50:43, 04:51:54, 04:52:02, 05:23:47, 05:24:58, depois do deploy das 04:46)
e nenhum depois. Os deploys do multiplayer foram `9977792a` (02:22 a 02:29, `0048f482`, deltas e
recusa) e `d031ba08` (04:41 a 04:46, `3630c24a`, checkpoint R2, sem mexer no teto).

O que mudou foi o jogo do aceite: `459c9fea8f` ("a sala online dos testes abre a coleta que cabe no
teto (em 3D, 4 faíscas)") trocou nas fixtures `multiplayer-editor-lab-world-3d/project.ts` e
`multiplayer-editor-lab-pro/project.ts` o `familyProject` (8 faíscas, 297 KiB/s) pelo
`onlineFamilyProject` (4 faíscas, 232 KiB/s). O aceite gera os projetos dessas fixtures
(`aceite-mp22.spec.ts:2065`, `2075`, `2081`). Os runs `-c` (`87f431c7e1`) e `-f` (`bb95a142ff`) não
têm o commit e foram recusados; `-g` (`59f1965217`) e `-j` (`d0c42532a7`) têm e abriram com 201.

**Produção:** é o comportamento aprovado da MP-58. Um jogo 3D com a coleta de 8 faíscas, o Jogo 3D
Avançado (284 KiB/s), a Corrida 3D (320) e o Mundo 3D com a água do Molda (257 a 372) são recusados
com a frase da criança. Se esses jogos precisarem abrir na produção, é decisão de produto.

## Outros pontos vistos

- **Ponto aberto da MP-58, passado pela frente da MP-51 (não medido aqui):** depois de juntar a
  staging com a MP-58, o e2e das quatro telas do Pygame Zero no WebKit passou a ver a soltura da seta
  chegar cerca de 1 s atrasada (refs `qa/multiplayer-mp51-20261229-o` e `-p` reprovaram nisso; `-k`
  e `-m`, antes da junção, passaram). A suspeita é custo por quadro maior no navegador com o
  protocolo 2. Não é a recusa do item 4 e não foi conferido neste recibo: precisa de medida no
  navegador (no GitHub), comparando o mesmo e2e com e sem a MP-58.

- O autorizador das publicações do Worker (`studio-runtime/src/publications.ts:1073`,
  `createPublicationAuthorizer`) também guarda promessas de `fetch` em andamento num `Map` do
  isolado: é o mesmo risco do item 1a, em `/v1/published/`. Não houve falha medida; fica para
  conferir. **Resolvido em [PONTE-E-PUBLICACOES-20261230](PONTE-E-PUBLICACOES-20261230.md):** cada
  pedido pergunta ao host com o seu sinal, nada compartilhado nem guardado entre pedidos
  (`studio-runtime/tests/publication-authorizer.test.ts` reprovava 4 de 4 antes); precisa de deploy
  do Worker.
- O Worker não tem Workers Logs ligado (`wrangler.jsonc` sem `observability`), e os `catch` das rotas
  Python engolem o erro. A prova do item 1a veio da analítica (status, tempo, cancelamentos).
