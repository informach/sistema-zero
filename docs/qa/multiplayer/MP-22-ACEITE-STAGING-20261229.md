# MP-22 e MP-38/44: aceite na staging com as contas de teste (29/12/2026)

Passo 7 do [roteiro da release de 28/12](MP-22-RELEASE-STAGING-20261228.md), depois de a dona
publicar o Worker de staging com a `2026-12-28-multiplayer-sdk-1` (17:13 UTC) e apontar o Members
para ela, e a seção 6 do [MP-38/44](MP-38-44-MUNDO-MOLDA-PRO-20261229.md), depois da nova
publicação do Worker (19:17 UTC, versão `7623c239`, candidata `c0c4bd49e3`) e do Members com a
política `0b3c18bb` (doze hosts, com a `2026-12-29-multiplayer-escola-1`).

- **Onde:** worktree `D:/sz-aceite-staging-20261229`, branch `feat/aceite-staging-20261229`, a partir
  da origin/staging `c0c4bd49e3`.
- **Workflow:** `.github/workflows/aceite-staging-multiplayer.yml`, disparado no push de
  `qa/aceite-staging-**` (o `workflow_dispatch` só vale com o arquivo na `main`).
- **Aceite:** `packages/studio/e2e-staging/aceite-mp22.spec.ts` (peças em `staging.ts`), config
  `packages/studio/playwright.aceite-staging.config.ts`. As contas vêm do segredo
  `SZ_STAGE_TEST_ACCOUNTS` por `scripts/qa/aceite-staging-contas.mjs`, que mascara cada valor no log
  antes de qualquer uso; tokens, códigos de acesso e ids de projeto também são mascarados. Sem
  trace, vídeo nem foto automática (guardariam cookies e o código de acesso). O artefato
  `aceite-staging-multiplayer` traz só `registro.jsonl`, `sala.jsonl`, `resultado.json` e as fotos
  tiradas pelo próprio aceite.
- **Core:** nenhuma mudança. **Migration:** nenhuma. **Variável nova:** nenhuma. Nada foi publicado
  nem mudado no Railway ou na Cloudflare.
- **Mudanças nas contas de teste:** dois projetos novos na galeria da equipe ("Aceite MP-38 Mundo
  3D" e "Aceite MP-44 Mundo 3D Pro", trazidos por "Trazer um arquivo"; cada run traz de novo) e
  códigos de acesso "Somente hoje". No run `52597029468` a chave "Abrir salas" do perfil da equipe
  foi ligada e voltou a desligada no mesmo run (`PUT` 200 e 200); os runs seguintes não mexem nela.

## Como o aceite entra na staging

Cada pessoa é um contexto de navegador próprio:

1. A borda (`POST /auth/login`) dá a sessão regular do responsável (a família) e da equipe (a conta
   admin de teste).
2. O responsável de cada perfil cria um código de acesso "Somente hoje" (`POST /auth/kids/grants`,
   o mesmo do Família).
3. A criança entra pela tela real do Kids (`/login?next=/estudio`, "Código de acesso", "Entrar").

Pessoas: **equipe** = "Perfil Equipe QA" (perfil Kids da conta admin de teste, faixa Arquiteto: a
prévia da equipe, a única que abre sala com a extensão travada); **convidada** = "Teste Convidada"
(outra família, faixa Inventor). A "Teste Anfitria" entrou só nas leituras.

## Resultado

Run final: [52604095796](https://github.com/informach/sistema-zero/actions/runs/52604095796)
(SHA `61fc80a917`, ref `qa/aceite-staging-k`), verde. Os runs anteriores com evidência estão na
tabela das salas.

| Item | Resultado |
| --- | --- |
| 1. Projeto Python novo na release nova | **não provado no editor** (nenhuma conta de teste cria Python); **provado no Worker e no Members** |
| 2. Projeto Python antigo abre e roda | **não provado no editor**; **provado no Worker e no Members** (24/12 e 25/10) |
| 3. Turtle online com duas pessoas | **não provado** (sem projeto Python); a sala de duas pessoas com o Jogo 2D **passou**, quatro vezes, 10 min cada |
| 4. Raylib online 2D e 3D | **não provado** (sem projeto Python) |
| 5. Casos do Pro que dependem do Worker | ver a seção MP-38/44: a sala do Mundo 3D do Pro e o jogo compilado no studio-runtime **passaram**; "Quatro jogadores" e `/jogar/<id>/sala` **não provados** |
| 6. Objetivos Python de uma aula | **não provado** (nenhuma aula publicada alcançável tem objetivos Python) |
| 7. Tempos | medidos, abaixo |

### O motivo comum: nenhuma conta de teste cria Python

O Members só libera o Python no Estúdio livre com um curso Python concluído
(`hasPythonCourseAccess`, `members/src/application/studio/authorize-free-runtime.service.ts:94`,
"Conclua um curso Python para liberar este ambiente no Estúdio Completo."). Lido na staging:

- `GET /api/studio/free-options` (o que o editor lê) dá `canCreatePython: false` para a equipe e
  para a anfitriã; o "Novo projeto" da equipe mostra "Com blocos/Com código", "Jogo 2D" e, em "Mais
  criações", só "Em branco" (foto `mp38-1-pontos-de-partida.png`).
- A importação passa pela mesma regra (`authorizePythonImport` → `/api/studio/free-runtime`).
- A única identidade de teste com Python liberado é a prévia da equipe **na própria conta**
  (`userId === accountId`, sem perfil): `GET /members/studio/free-options?audience=kids` com a sessão
  regular da conta admin dá `canCreatePython: true` e Turtle, Pygame Zero, pygame-ce, Raylib 2D,
  Raylib 3D e Multiplayer. O Kids força todo login a escolher um perfil, e o perfil da equipe é
  tratado como criança (defeito 1).
- O único curso publicado do Kids que libera Python é `qa-staging-2026-10-23-oficina-python`
  (oficina ao vivo; exige `live_course_complete`). Tem uma aula, só com um quiz (sem Estúdio, sem
  objetivo), e a equipe não tem acesso: `/oficinas/aulas/435f89a8…` responde "A sala não abriu
  agora. Oficina ou encontro não encontrado." (run
  [52588686623](https://github.com/informach/sistema-zero/actions/runs/52588686623)).

### 1 e 2. As releases no Worker e no Members

**Worker de staging** (público), no run final:

| Pedido | Status | Release | Tempo |
| --- | --- | --- | --- |
| `/healthz` | 200 | `{"ok":true}` | 569 ms |
| `/v1/runtime-deployments/036f7caa…` | 200 | `2026-12-28-multiplayer-sdk-1` | 465 ms |
| `/v1/runtime-deployments/5b2c9971…` | 200 | `2026-12-24-multiplayer-raylib-1` | 122 ms |
| `/v1/runtime-deployments/083c08fe…` | 200 | `2026-12-29-multiplayer-escola-1` | 87 ms |

**Catálogo do Members no Kids** (`/api/studio/free-options` da equipe):

- até ~19:20 UTC (runs `52591392750` e `52594227314`): onze políticas; a `sdk-1` (`036f7caa`) era a
  única `active`, as dez anteriores `retired`;
- desde a política `0b3c18bb` (run final, 19:33 UTC em diante): doze; a `2026-12-29-multiplayer-escola-1`
  é a única `active`, e a `sdk-1` passou a `retired`. Projeto novo nasce agora na da escola.

Como um projeto fixa a release: o documento guarda `runtime: {profileId, releaseId, manifestSha256}`
(e `python.dependencyLock.runtimeManifestSha256`); o editor pede a execução com esse `runtime`
(`/api/studio/free-runtime`), e o Members só autoriza release do catálogo aprovado
(`authorize-free-runtime.service.ts:78-88`): projeto novo nasce na `active`, projeto salvo segue na
sua (`retired` continua autorizada; `revoked` não).

**A pergunta que o editor faz ao abrir e rodar um projeto Python** (`POST
/members/studio/free-runtime`, contexto `free`, Kids), pela prévia da equipe na própria conta, com o
projeto Turtle de referência do curso arquivado "A Tartaruga"
(`docs/aulas-interativas/arquivados/a-tartaruga/tartaruga-aula-1.szproject.json`, salvo em
`2026-10-25-integrated-games-2`) fixado em cada release (run final):

| Projeto fixado em | Status | Situação | Quadro do executor | GET do quadro |
| --- | --- | --- | --- | --- |
| `2026-12-28-multiplayer-sdk-1` | 200 | `retired` (era `active` antes da política nova) | `…workers.dev/v1/runtimes/036f7caa…/frame.html` | 200 |
| `2026-12-24-multiplayer-raylib-1` | 200 | `retired` | `…/v1/runtimes/5b2c9971…/frame.html` | 200 |
| `2026-10-25-integrated-games-2` (como foi salvo) | 200 | `retired` | `…/v1/runtimes/0d27adb3…/frame.html` | 200 |
| `2026-12-29-multiplayer-escola-1` | 200 | `active` | `…/v1/runtimes/083c08fe…/frame.html` | 200 |

O que isto prova: o Members de staging autoriza a execução nas releases nova e antigas, e o Worker
serve o quadro do executor de cada uma. **O que não prova:** o editor abrindo e rodando o projeto
Python numa tela. Os jogos Python do Mural seriam essa prova pelo produto, mas o Mural da staging
está vazio para a equipe ("Ver meus jogos", nenhum `/jogar/<id>`).

### 3. Sala online com duas pessoas

Sem projeto Python, o Turtle online não foi feito. A sala de duas pessoas rodou com o jogo guardado
na conta da equipe ("Coleta da família", o Jogo 2D do laboratório do Multiplayer, importado em
25/12), pela prova de sala da staging
([`scripts/multiplayer/prova-staging-sala.ts`](../../../scripts/multiplayer/prova-staging-sala.ts),
MP-20/24), com as sessões das duas janelas do Playwright: a equipe abre a sala pelo BFF do Kids
(`POST /api/multiplayer/salas`, o mesmo do painel "Jogar junto") e gera o convite; a convidada pede;
o pedido nasce `guardian_pending`; o responsável dela deixa pela borda; a equipe aprova; as duas
entram com o host oficial do navegador (`createHostSession` + `createGatewayJoin`) e jogam (um `move`
a cada 2 s, uma reação a cada 10 s). O editor da equipe não abre esse projeto ("Este projeto usa
ferramentas que você ainda vai conquistar"; foto `3-equipe-projeto-guardado.png`), então a aba
"Jogar junto" não aparece para ela.

Run final, por jogadora (equipe / convidada): 1 admissão e 0 quedas cada; 8.765 / 8.740 estados
confirmados; as duas no tick 17.320 no fim (~28,6 ticks/s, o tick anda igual nas duas a cada
minuto); controle até o estado confirmado p50 212 / 197 ms, p95 1.508 / 1.508 ms, p99 3.536 ms, máximo
5,5 s; reação p50 112 / 104 ms. O encerramento (`/fim`) respondeu 200 nos quatro runs.

### Janelas com sala aberta (UTC), para a saída de rede do serviço multiplayer (MP-54)

| Run | Sala | Jogo | Aberta | Encerrada |
| --- | --- | --- | --- | --- |
| [52591392750](https://github.com/informach/sistema-zero/actions/runs/52591392750) | `b2d48ce7…` | Jogo 2D, 2 pessoas | 19:03:00.771 | 19:13:05.685 |
| [52594227314](https://github.com/informach/sistema-zero/actions/runs/52594227314) | `7a998008…` | Jogo 2D, 2 pessoas | 19:17:50.422 | 19:27:56.068 |
| [52597029468](https://github.com/informach/sistema-zero/actions/runs/52597029468) | `0c7d3889…` | Jogo 2D, 2 pessoas | 19:33:22.027 | 19:43:27.611 |
| [52601077716](https://github.com/informach/sistema-zero/actions/runs/52601077716) | id não registrado | Mundo 3D, só a equipe (sem lugar) | 19:56:31.485 | 19:57:32.959 |
| 52601077716 | id não registrado | Mundo 3D do Pro, só a equipe (sem lugar) | 19:57:40.851 | 19:58:48.831 |
| 52601077716 | `35e60eec…` | Jogo 2D, 2 pessoas | 19:58:56.486 | 20:09:01.872 |
| [52604095796](https://github.com/informach/sistema-zero/actions/runs/52604095796) | id não registrado | Mundo 3D, equipe com lugar | 20:13:31.347 | 20:14:44.146 |
| 52604095796 | id não registrado | Mundo 3D do Pro, equipe com lugar | 20:14:50.930 | 20:16:18.671 |
| 52604095796 | `2014b70d…` | Jogo 2D, 2 pessoas | 20:16:25.368 | 20:26:31.566 |

As salas de 2 pessoas tiveram partida contínua de 10 min (do "começar" até 5 s antes do fim).
O run `52600013974` não abriu a sala de 2 pessoas: o aceite pegou o id do Mundo 3D recém-trazido no lugar do "Coleta da família", e a criação respondeu 202 (mapa em preparação), que a prova de sala não repete; corrigido no seguinte (busca pelo nome exato).

### 4. Raylib online 2D e 3D

Não provado: a sala do Raylib nasce de um projeto Python guardado com a extensão Multiplayer, que
nenhuma conta de teste consegue criar (item 1).

### 6. Objetivos Python de uma aula

Não provado. Dos 58 cursos publicados do Kids na staging, o único com Python é a oficina de QA
acima, sem bloco do Estúdio nem objetivo, e fora do acesso da equipe.

## MP-38/44, seção 6 (Worker `7623c239`, Members `0b3c18bb`)

O "Novo projeto" da equipe não oferece o Mundo 3D (os pontos de partida dela são "Jogo 2D" e "Em
branco"; o Mundo 3D não está nos blocos conquistados do perfil). Então o aceite **traz os projetos
pela própria conta da equipe** ("Trazer um arquivo", o fluxo real da galeria), gerados no CI a
partir das fixtures do laboratório:

- "Aceite MP-38 Mundo 3D": `packages/studio/e2e/fixtures/multiplayer-editor-lab-world-3d/project.ts`
  (o Mundo 3D da família com o Multiplayer, o personagem a pé ligado à vaga);
- "Aceite MP-44 Mundo 3D Pro": `packages/studio/e2e/fixtures/multiplayer-editor-lab-pro/project.ts
  mundo` (o mesmo Mundo 3D convertido para o Pro pela conversão real `convertClassicToProTree`).

A galeria guarda os dois ("O jogo chegou!") e avisa que o editor não os abre ("Este projeto usa
ferramentas que você ainda vai ganhar nas aventuras: Mundo 3D, Multiplayer"; fotos
`mp38-2-*-trazido.png`). A sala de cada um abre pelo BFF do Kids, como o painel "Jogar junto" faz,
repetindo a mesma criação enquanto o servidor responde 202 (o mapa do Mundo 3D em preparação), e a
equipe toma o lugar de autora (`/entrada`) e lê o jogo da sala (run final):

| Passo | Mundo 3D | Mundo 3D do Pro |
| --- | --- | --- |
| Trazer até a galeria responder | 853 ms | 445 ms |
| Criar a sala (`POST /salas`) | 202 (3,9 s) → **201**, 8,8 s no total | 202, 202 (3,5 e 3,6 s) → **201**, 13,9 s no total |
| Lugar da autora (`/entrada`) | **201**, 1,4 s | **201**, 1,8 s |
| Jogo da sala (`GET /jogo`) | **200**, 198 ms, 61 KB | **200**, 464 ms, 511 KB |
| Jogo compilado no studio-runtime (`POST /jogo-pro`) | 409 `ROOM_GAME_NOT_PRO` (esperado no Clássico) | **200**, 11,3 s |
| Encerrar (`/fim`) | 200 | 200 |

| Item da seção 6 | Resultado | Motivo exato |
| --- | --- | --- |
| 1. Mundo 3D clássico com o cenário do Molda: "Quatro jogadores" e a sala com o mapa do servidor | **não provado** (a sala do Mundo 3D **sem** cenário abriu com o mapa do servidor, acima) | A aba "Quatro jogadores" só existe no laboratório da equipe (`multiplayerLab`), que o Kids liga só com `tools.catalog === 'all'` e papel de equipe (`community-kids/src/app/(app)/estudio/page.tsx:119` e `:129`); em sessão de estudante o catálogo `all` nem é aceito (`member-shell/src/lib/learner-tools.ts:50`), e o perfil da equipe tem catálogo `earned`. Nenhum app da staging liga o laboratório (o Família passa `multiplayerLab={false}`). O cenário do Molda pede uma cena do Molda guardada na conta e um Mundo 3D que a carregue: o editor não abre o Mundo 3D para a equipe (acima), e não há cena do Molda nas contas de teste. |
| 2. Água do cenário (lago fundo volta à margem; ilha nada) | **não provado** | Pede jogar a partida do laboratório com o cenário do Molda: mesmo motivo do item 1. |
| 3. Mundo 3D convertido para o Pro: "Quatro jogadores", a sala online e `/jogar/<id>/sala` | **a sala online passou** (201 com o mapa, lugar, jogo e o jogo compilado no studio-runtime, 200); "Quatro jogadores" e `/jogar/<id>/sala` **não provados** | "Quatro jogadores": mesmo motivo do item 1. `/jogar/<id>/sala` pede o jogo publicado no Mural, e a extensão Multiplayer bloqueia publicar (`STUDIO_UNRELEASED_EXTENSION_IDS`); o Mural da staging está vazio para a equipe. |

## 7. Tempos (runner do GitHub, Chromium, rede até a staging)

| Medida | 52591392750 | 52594227314 | Run final |
| --- | --- | --- | --- |
| Galeria do Estúdio até "Novo projeto" (equipe) | 1.593 ms | 3.661 ms | 2.514 ms |
| Galeria do Estúdio até "Novo projeto" (convidada) | 1.096 ms | 1.050 ms | 920 ms |
| "Abrir: Coleta da família" até a resposta da tela | não medido | 920 ms | 848 ms |
| Sala criada até a equipe conectada | 1.839 ms | 1.736 ms | 2.020 ms |
| Sala criada até a convidada conectada (pedido, responsável e aprovação) | 3.014 ms | 3.548 ms | 4.031 ms |
| Sala do Mundo 3D: criar até 201 (com a preparação do mapa) | não medido | não medido | 8.795 ms |
| Sala do Mundo 3D do Pro: criar até 201 | não medido | não medido | 13.887 ms |
| Jogo do Pro compilado no studio-runtime | não medido | não medido | 11.302 ms |
| Rodar um projeto Python | não medido (item 1) | | |

Não há "antes" comparável na staging (a prova de 25/12 não mediu a abertura).

## Defeitos e divergências achados

1. **A prévia da equipe no Kids não tem o catálogo inteiro no editor, mas tem na sala.** O
   comentário diz que a prévia é "a conta da equipe ou um perfil da própria conta" e que "A prévia
   da equipe tem todas as ferramentas"
   (`members/src/application/studio/free-studio-access.service.ts:92-95`), e
   `members/src/interfaces/http/auth.ts` (`resolveKidsStaffPreviewActor`) explica que é pelo perfil
   que a equipe chega ao Estúdio do Kids. Mas a paleta inteira só vale com `userId === accountId`
   (`free-studio-access.service.ts:96` e `:133`), o que nunca acontece no Kids. A sala trata o mesmo
   perfil como prévia com o catálogo inteiro
   (`members/src/application/studio/multiplayer-hosting.service.ts:110-111` e `:145`). Efeito na
   staging: a equipe abre a sala do "Coleta da família", do Mundo 3D e do Mundo 3D do Pro, mas o
   editor dela recusa os três projetos, e ela não cria nem abre Python nem Mundo 3D. É o que impede
   os itens 1 a 5 e os da MP-38/44 pela tela. Se a regra for "a equipe no Kids é tratada como
   criança", o comentário e a sala divergem dela; se for "a equipe tem tudo", falta o perfil da
   própria conta nas linhas 96 e 133.
2. **"Quatro jogadores" não é alcançável na staging por ninguém:** o Kids só liga o laboratório com
   `catalog === 'all'`, que a sessão de estudante nunca tem (`learner-tools.ts:50`), e o Família o
   desliga sempre. Se a conferência da seção 6 da MP-38/44 é para a equipe fazer na staging, falta
   o caminho.

   **Correção dos itens 1 e 2:** na staging pelo `72a7e5923a` e pelo `9dc5a280a5` (prévia no editor,
   no `/estudio` e no "Novo projeto") e completada em
   [PREVIA-EQUIPE-KIDS-20261229.md](PREVIA-EQUIPE-KIDS-20261229.md) (a sala segue a resposta do
   editor, o Estúdio do jogo e a gravação selada); aceite pela tela depois do deploy.
3. **Controle até o estado confirmado com cauda longa** na sala do Jogo 2D: p50 120 a 212 ms, mas p95
   1,3 a 1,75 s e máximo 4,9 a 6,2 s, nas duas jogadoras e sem queda (o mesmo padrão da prova de
   25/12, p95 1,7 s). Não é regressão destas releases, mas fica registrado.

Nenhuma falha das releases novas foi vista no que foi alcançável: Worker, Members e o serviço de
salas responderam como os roteiros esperam.

## O que falta para o aceite completo

Uma conta de teste que crie Python e Mundo 3D no Kids, e um caminho para o laboratório da equipe na
staging. Cada uma pede decisão da dona (nenhuma foi feita): o "Perfil Equipe QA" concluir um curso
Python publicado (hoje só a oficina de QA, que exige acesso à oficina e a conclusão ao vivo);
corrigir a divergência 1; ou uma aula publicada com objetivos Python numa trilha alcançável. Com
isso, o mesmo workflow roda os itens pela tela: o aceite já registra cada um como `nao-provado` com
o motivo e passa a `passou`/`falhou` quando a conta alcança.

## Decisões tomadas pela recomendação

1. **Não mexi no catálogo nem no progresso das contas** para destravar o Python (acesso à oficina de
   QA, concluir curso): é mudança de estado da staging fora do pedido.
2. **A autorização da execução foi provada pela prévia da equipe na própria conta**, direto no
   Members pela borda, com o projeto Turtle de referência fixado em cada release: é a mesma pergunta
   que o editor faz, e é a única identidade de teste com Python liberado. Está marcada como prova de
   Worker e Members, não de editor.
3. **A sala de duas pessoas usou a prova de sala que já existe** (`prova-staging-sala.ts`), com as
   sessões das duas janelas do Playwright, porque o editor da equipe não abre o jogo guardado. A sala
   é real (borda pública, serviço de salas, aprovação do responsável); as jogadoras usam o host
   oficial do navegador, não a página.
4. **Os projetos da MP-38/44 foram trazidos pela conta da equipe**, das fixtures do laboratório
   (como pedido: "crie o projeto pela própria conta de teste"), e as salas abertas pelo mesmo pedido
   do painel "Jogar junto", repetindo no 202 como o Estúdio faz. A chave "Abrir salas" da equipe foi
   ligada só num run, para ver se a aba "Jogar junto" aparecia, e voltou a desligada no mesmo run.
5. **Várias janelas de sala de 10 minutos** (uma por run, com os horários acima), em vez de uma: os
   runs seguintes corrigiram a medida da abertura do projeto, acrescentaram a release da escola e a
   seção da MP-38/44.
6. **Só Chromium:** os casos de WebKit e Firefox dependem dos itens não alcançáveis.
7. **Item sem alcance não reprova o job** (`nao-provado`); só `falhou` reprova. O motivo de cada um
   fica no `resultado.json`.
