# MP-22 e MP-30/31/36 a 44: o aceite do Python pela tela na staging (29 e 30/12/2026)

Continua o [aceite de 29/12](MP-22-ACEITE-STAGING-20261229.md), que não provou pela tela o Python no
editor, o Turtle e o Raylib online, os objetivos Python de aula, o laboratório "Quatro jogadores", o
cenário do Molda com a água e o Mundo 3D do Pro, porque o perfil Kids da equipe não recebia o
catálogo inteiro. Com a [prévia da equipe no Kids](PREVIA-EQUIPE-KIDS-20261229.md) no ar
(`72a7e5923a`, `9dc5a280a5` e `114295d0f1`), o perfil Kids da própria conta da equipe abre o Python
no "Novo projeto", a galeria e a aba "Quatro jogadores". Este aceite troca todos os "não provado"
escritos à mão por provas pela tela: o que a conta alcança passa ou falha com o motivo medido.

- **Onde:** worktree `D:/sz-aceite-python-20261229`, branch `feat/aceite-python-20261229`, a partir
  da origin/staging `b238bbd7dd`, com a origin/staging juntada por merge em `59f1965217` (a
  `b7c267459c`, a mais nova quando o run final saiu).
- **Workflow:** `.github/workflows/aceite-staging-multiplayer.yml` (push de `qa/aceite-staging-**`),
  sem mudança. **Aceite:** `packages/studio/e2e-staging/aceite-mp22.spec.ts`; config
  `packages/studio/playwright.aceite-staging.config.ts` (prazo de 30 s por ação e 90 s por
  navegação); a prova de sala `scripts/multiplayer/prova-staging-sala.ts` (ajustes de teste, abaixo).
- **Contas:** só as do segredo `SZ_STAGE_TEST_ACCOUNTS`, mascaradas no log por
  `scripts/qa/aceite-staging-contas.mjs`. Códigos de acesso, convites, códigos de sala, ids de
  projeto e de pedido também são mascarados; o registro tira deles os nomes dos perfis, os convites
  e os ids, e as fotos escondem o código da sala e o convite antes de tirar.
- **Nada de produto mudou.** Nenhum código de app, serviço ou Core; nenhuma migration, variável,
  deploy, Railway ou Cloudflare. Nenhum push na `staging`, nenhuma PR.
- **Mudanças nas contas de teste da staging:** a cada run, a equipe cria cinco projetos Python
  ("Aceite <motor> <run>"), três com o Multiplayer ("Aceite sala <motor> <run>") e traz dois do
  laboratório ("Aceite MP-38 Mundo 3D <run>" e "Aceite MP-44 Mundo 3D Pro <run>"); a convidada tem
  um projeto fixo "Aceite sem Multiplayer"; códigos de acesso "Somente hoje"; salas abertas e
  encerradas (lista no fim).

## Pessoas

- **equipe:** "Perfil Equipe QA", o perfil Kids da conta admin de teste (faixa Arquiteto), entrando
  pelo código de acesso na tela real do Kids. É a prévia da equipe da staging (`teamPreview: true`).
- **convidada:** "Teste Convidada", criança comum de outra família (faixa Inventor).
- **responsável:** a conta da família de teste, que deixa a convidada entrar na sala (pela borda,
  `POST /multiplayer/v1/guardian/admissions/<pedido>/approve`, como o Família faz).

## Resultado

**Run final de prova:** [52702720258](https://github.com/informach/sistema-zero/actions/runs/52702720258),
ref `qa/aceite-staging-py-j`, SHA `d0c42532a7`, 30/12 07:27 a 07:57 UTC, 30,0 min. 4 testes
verdes e 5 vermelhos; os vermelhos são exatamente os itens abaixo marcados "falhou", todos com o
motivo medido no `resultado.json` do artefato `aceite-staging-multiplayer`. O run anterior,
[52697323594](https://github.com/informach/sistema-zero/actions/runs/52697323594) (`-i`, `4eb3fd8d6e`),
deu o mesmo resultado em todos os itens; ele entra no item 6e, onde mediu a sala do Pro que o `-j`
não chegou a abrir.

| Item | Resultado (run final) | Evidência e motivo |
| --- | --- | --- |
| 0. Worker serve as releases; Members autoriza a execução Python | **passou** | Worker: `036f7caa` (sdk-1), `5b2c9971` (raylib, 24/12) e `083c08fe` (escola) com 200; `free-runtime` 200 nas quatro releases (`083c08fe` `active`, as outras `retired`) e o `frame.html` de cada uma com 200 |
| 1. A criança comum não vê o Python nem o Multiplayer | **passou** | convidada: `canCreatePython: false`, sem `teamPreview`; "Novo projeto" sem Python; "Mais blocos" sem Multiplayer; sem "Quatro jogadores" nem "Jogar junto". Equipe: `teamPreview: true`, `canCreatePython: true`, só a `2026-12-29-multiplayer-escola-1` ativa |
| 2. "Novo projeto" > Python e os cinco motores abrem e rodam | **passou** | Turtle, Pygame Zero, Pygame-ce, Raylib 2D e Raylib 3D: projeto novo com blocos, Ponte, motor instalado por "Mais blocos", programa colado, "Rodar", o `print` nas "Mensagens do programa" e as cores no quadro do Worker |
| 3a/4a/5a. Turtle, Raylib 2D e Raylib 3D com o Multiplayer: "Quatro jogadores" | **passou** (os três) | quatro telas jogando, cada tela com o personagem da sua vaga, e a seta na tela do Jogador 1 move o Jogador 1 na tela do Jogador 2 |
| 3b/4b/5b. A sala online pela tela (equipe abre, convidada entra pelo convite) | **falhou** (os três) | a sala nasce (`POST /api/multiplayer/salas` 201, `/entrada` 201), mas o navegador recusa o socket da borda pela CSP do app Kids (defeito 1); a tela diz "A sala online está fora do ar agora" |
| 3c/4c/5c. A sala de duas pessoas pela borda pública (equipe e convidada) | **passou** (os três) | a prova de sala da staging com as sessões das duas janelas: responsável deixa, equipe aprova, as duas jogam 3 min (Turtle e Raylib 2D) e 2 min (Raylib 3D) sem nenhuma queda |
| 6a. Mundo 3D: "Quatro jogadores" e a sala pela tela | **falhou** | as quatro telas **passaram** (10,6 s até jogando, 14,7 s com as quatro prontas, o personagem andou); a sala pela tela esbarra na mesma CSP (defeito 1) |
| 6b. Mundo 3D do Pro: "Quatro jogadores" | **falhou** | a rota do Pro do Kids (`/estudio/pro/:id`) não liga o laboratório: as abas são "Mensagens do jogo", "Problemas", "Investigar", "Desempenho", "Meus testes" e "Terminal" (defeito 2) |
| 6e. As salas do Mundo 3D e do Mundo 3D do Pro pelo BFF (a prova que já passava) | **falhou** | Mundo 3D: 201, lugar 201, jogo 200 (nos dois runs). Pro: no `-i`, 201, lugar 201 e jogo 200, mas o jogo compilado no studio-runtime (`POST /jogo-pro`) respondeu **502 `PRO_BUILD_FAILED`** em 437 ms (em 29/12 foi 200 em 11,3 s; divergência 4); no `-j`, o `/fim` da sala do Mundo 3D respondeu **503 `SERVICE_UNAVAILABLE`**, a sala ficou da equipe e a do Pro foi recusada com `HOST_ROOM_LIMIT` |
| 6c. O cenário do Molda e a água | **falhou** | a conta da equipe não tem cenário: `/api/cenarios/acesso` 200 `{"aberto":true}`, 1 espaço, 0 mundos, 0 cenários; a oficina `/molda/cenarios` diz "Você ainda não tem nenhum mundo" e oferece "Criar mundo" |
| 6d. `/jogar/<id>/sala` do Mundo 3D do Pro | **falhou** | o Mural da staging não tem nenhum jogo para a equipe (0 links `/jogar/`), logo nenhum "Jogar junto" de jogo publicado |
| 7. Objetivos Python de uma aula publicada | **falhou** | nenhuma existe: 53 cursos publicados do Kids e 3 do adulto, 678 aulas lidas por `/members/admin/lessons/:id/content` (nenhuma sem leitura), 0 com projeto Python e 0 com objetivo Python |
| 8. Sala de duas pessoas do Jogo 2D (prova que já passava) | **passou** | 10 min sem queda, as duas no tick 17.040 |

## 1. O Worker e o Members (item 0)

| Pedido | Status | Release | Tempo |
| --- | --- | --- | --- |
| `/healthz` | 200 | | 0,3 a 0,4 s |
| `/v1/runtime-deployments/036f7caa…` | 200 | `2026-12-28-multiplayer-sdk-1` | |
| `/v1/runtime-deployments/5b2c9971…` | 200 | `2026-12-24-multiplayer-raylib-1` | |
| `/v1/runtime-deployments/083c08fe…` | 200 | `2026-12-29-multiplayer-escola-1` | |

`POST /members/studio/free-runtime` (a pergunta que o editor faz ao rodar), com o projeto Turtle de
referência fixado em cada release: 200 nas quatro (`sdk-1`, `raylib-1`, a salva em 25/10 e a
`escola-1`), cada uma com o seu `frame.html` no Worker de staging, 200.

## 2. Python no editor pela tela (item 2)

O fluxo da criança: "Novo projeto", "Python", "Com blocos", "Criar e abrir"; "Ponte"; "+ Mais
blocos" > "Extensões Python" > "Instalar <motor>"; o programa colado no código da Ponte (Ctrl+V,
conferido no editor do começo ao fim); "Rodar". A prova é o texto do `print` nas "Mensagens do
programa" (fora do editor) e as cores no canvas do quadro do Worker (vermelho do fundo; no 3D,
também o azul do cubo).

Run final, por motor:

| Motor | Galeria até "Novo projeto" | Criar até o editor | Instalar | Rodar até a saída | Rodar até as cores | Pixels |
| --- | --- | --- | --- | --- | --- | --- |
| Turtle | 2,9 s | 1,5 s | 0,26 s | 0,25 s | 3,4 s | 1.889 vermelhos |
| Pygame Zero | 1,0 s | 1,5 s | 0,27 s | 0,18 s | 3,2 s | 76.800 |
| Pygame-ce | 1,0 s | 1,5 s | 0,28 s | 0,17 s | 3,2 s | 76.800 |
| Raylib 2D | 0,9 s | 1,5 s | 0,30 s | 0,18 s | 3,2 s | 76.800 |
| Raylib 3D | 1,1 s | 1,5 s | 0,35 s | 0,21 s | 3,3 s | 64.612 vermelhos e 12.188 azuis |

O "Python" do "Novo projeto" ficou disponível em 6 a 12 ms (a descoberta do Python já estava
pronta). Fotos `2-<motor>-rodando.png`.

**Instabilidade vista (não é do aceite):** a Ponte ficou parada em "Atualizando os blocos a partir
do código…" por 90 s uma vez no run final e duas no `-i` (a caixa de blocos fica inerte) e voltou depois de
recarregar a página e reabrir o projeto; em outros runs apareceu "O analisador demorou demais para
iniciar." e "O ambiente Python demorou demais para iniciar.", com o console dizendo que o Worker
recusou por CORS `/v1/runtime-deployments/…`, `analysis-frame.mjs` e `frame.mjs`, enquanto a sonda do
aceite no mesmo instante via 200 com `access-control-allow-origin: *` (defeito 3).

## 3. Python com o Multiplayer (itens 3, 4 e 5)

A equipe cria o projeto pela tela (Turtle pelo ponto de partida "Desenho com a tartaruga"; Raylib
"Em branco" e "Instalar Raylib 2D/3D"), instala o "Multiplayer" por "Mais blocos", cola o programa do
laboratório (`e2e-runtime/fixtures/multiplayer-python-lab/source.json`, as regras da família em
`sz.rules.*`), espera "Guardado", volta à galeria e reabre (a sala nasce do projeto guardado na
conta) e abre a aba "Quatro jogadores".

### As quatro telas (passou nos três)

| Motor | Abrir até jogando | Até os quatro personagens nas quatro telas | Seta na tela 1 até o Jogador 1 andar na tela 2 |
| --- | --- | --- | --- |
| Turtle | 8,5 s | 11,6 s | 266 ms |
| Raylib 2D | 11,3 s | 14,0 s | 276 ms |
| Raylib 3D | 9,7 s | 13,2 s | 1.275 ms |

### A sala pela tela (falhou nos três, defeito 1)

"Abrir a sala online" cria a sala (`POST /api/multiplayer/salas` 201 em cerca de 1 s) e toma o lugar
(`/entrada` 201); em seguida o navegador recusa o socket:

> Connecting to 'wss://api-gateway-staging-9fa3.up.railway.app/multiplayer/v1/socket/…' violates
> the following Content Security Policy directive: "connect-src 'self' https:
> https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev". The action has been blocked.

A tela mostra "A sala online está fora do ar agora. Tente de novo daqui a pouco." O aceite encerra a
sala pelo mesmo pedido do botão (`/fim` 200). Por isso a convidada não chega a abrir o convite pela
tela: a página dela (`/sala/<id>`) usa o mesmo socket, sob a mesma CSP.

### A sala de duas pessoas pela borda (passou nos três)

A prova de sala da staging (MP-20/24) com as sessões das duas janelas do Playwright: a equipe abre a
sala do projeto Python guardado e gera o convite; a convidada pede (o pedido nasce
`guardian_pending`); o responsável dela deixa; a equipe aprova; as duas entram pela borda pública
com o host oficial do navegador e jogam (um `move` a cada 2 s, uma reação a cada 10 s).

| Motor (run final) | Minutos | Sala até a equipe conectada | Até a convidada conectada | Estados confirmados (equipe / convidada) | Controle até o estado confirmado p50 / p95 / p99 | Reação p50 | Quedas | Tick final |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Turtle | 3 | 1,2 s | 2,0 s | 2.626 / 2.625 | 87 / 1.564 / 5.494 ms | 21 ms | 0 / 0 | 5.138 |
| Raylib 2D | 3 | 1,3 s | 2,2 s | 2.560 / 2.558 | 90 / 2.445 / 6.446 ms | 22 ms | 0 / 0 | 5.048 |
| Raylib 3D | 2 | 1,2 s | 2,1 s | 1.699 / 1.703 | 94 / 2.071 / 2.359 ms | 25 ms | 0 / 0 | 3.372 |

As duas pessoas terminam conectadas nos três (o critério exige isso desde `d0c42532a7`), e no Raylib
3D o `move` vai com os três argumentos do jogo 3D (59 de 59 confirmados).

Isso prova, na staging, o analisador Python do serviço de salas (a regra compila do projeto Python
guardado), a admissão com o responsável e a partida com duas pessoas de famílias diferentes. Não
prova a tela Python da convidada na página da sala, que a CSP impede.

## 4. O laboratório do Mundo 3D, do Pro, do Molda e do Mural (item 6)

- **6a, Mundo 3D clássico** ("Trazer um arquivo" com o projeto do laboratório,
  `multiplayer-editor-lab-world-3d`, a coleta de 4 faíscas que cabe no teto de saída): a galeria
  abre o editor direto (1,7 s); "Quatro jogadores" > "Abrir as quatro telas": jogando em 10,6 s, as
  quatro telas com `data-partida="pronta"` em 14,7 s e o personagem andou 0,33 com a seta. A sala
  pela tela: 202 (o mapa em preparo), 201 e `/entrada` 201; o socket recusado pela CSP.
- **6b, Mundo 3D do Pro** (`multiplayer-editor-lab-pro mundo`): abre na rota `/estudio/pro/:id`, sem a
  aba "Quatro jogadores" (defeito 2).
- **6e, as salas pelo BFF** (o pedido do painel, como no aceite de 29/12). Run final: Mundo 3D 201 em
  594 ms, `/entrada` 201 em 1,1 s, `GET /jogo` 200 em 96 ms (144 KB), `jogo-pro` 409
  `ROOM_GAME_NOT_PRO` (o esperado no Clássico), mas o `/fim` respondeu **503 `SERVICE_UNAVAILABLE`**,
  e a sala do Pro foi recusada com `HOST_ROOM_LIMIT` (a equipe ainda hospedava a do Mundo 3D). Run
  `-i`: Mundo 3D igual (201, 201, 200; `/fim` 200); Mundo 3D do Pro 202 e 201 em 8,4 s, `/entrada` 201
  em 1,2 s, `GET /jogo` 200 (511 KB), **`POST /jogo-pro` 502 `PRO_BUILD_FAILED` em 437 ms**; encerrada
  (`/fim` 200).
- **6c, o cenário do Molda e a água:** a conta da equipe tem o Molda Cenários aberto, mas nenhum
  mundo nem cenário. Dá para criar pela tela com a conta de teste: a oficina oferece "Criar mundo";
  depois é preciso montar um cenário com um lago fundo e uma ilha, levá-lo ao projeto por "Trazer do
  Molda" > Cenários e escrever o Mundo 3D que carrega o cenário. Este aceite não criou: é estado novo
  de autoria na conta da equipe (decisão 6).
- **6d, `/jogar/<id>/sala`:** o Mural da staging não tem jogo para a equipe; e a extensão Multiplayer
  ainda não deixa publicar (`STUDIO_UNRELEASED_EXTENSION_IDS`).

## 5. Objetivos Python de aula (item 7)

Lista medida pela borda com a conta da equipe: `/members/admin/courses?audience=kids&status=published`
(53 cursos) e `audience=adult` (3), o detalhe de cada curso e o conteúdo de cada uma das 678 aulas
(`/members/admin/lessons/:id/content`, todas lidas). Nenhuma tem um projeto Python
(`"programmingLanguage":"python"`), logo nenhuma tem objetivo Python. O único curso Python do
repositório é o arquivado "A Tartaruga", que não está publicado. Observação: os objetivos Python não
passam pelo `/v1/check`; o Members os confere pelo `/v1/python/validate` e `/v1/python/check` do
studio-runtime (`core/src/studio/python-runtime-client.ts`), por isso este item precisa de uma aula
Python publicada, e não de outro executor.

## 6. Tempos (runner do GitHub, Chromium, rede até a staging)

| Medida | Run final |
| --- | --- |
| Galeria do Estúdio até "Novo projeto" (equipe; primeira abertura / seguintes) | 2,9 s / 0,9 a 1,1 s |
| Galeria do Estúdio até "Novo projeto" (convidada) | 1,1 s |
| "Criar e abrir" até o editor Python | 1,5 a 1,6 s |
| Rodar até a saída do `print` / até as cores no quadro | 0,17 a 0,25 s / 3,2 a 3,4 s |
| Projeto Python guardado ("Guardado") depois de colar | 3,8 a 4,4 s |
| "Abrir as quatro telas" até jogando (Python) | 8,5 a 11,3 s |
| Sala criada até a equipe / a convidada conectadas (Python) | 1,2 a 1,3 s / 2,0 a 2,2 s |
| Sala do Jogo 2D: equipe / convidada conectadas | 1,3 s / 2,1 s |
| Sala do Mundo 3D do Pro: criar até 201 (com o preparo do mapa; run `-i`) | 8,4 s |

**Sala do Jogo 2D (item 8), run final:** 10 min, 1 admissão e 0 quedas cada; 8.659 / 8.647 estados
confirmados; controle até o estado confirmado p50 88 / 94 ms, p95 1.596 / 1.600 ms, p99 4.711 ms,
máximo 6,7 s (a mesma cauda longa registrada em 29/12); reação p50 21 / 25 ms.

## 7. Os runs, um por versão do aceite

| Ref | SHA | Run | O que mostrou |
| --- | --- | --- | --- |
| `-a` | `ca5a3a59dd` | [52648938685](https://github.com/informach/sistema-zero/actions/runs/52648938685) | cancelado no prazo do job (120 min): sem prazo por ação, um "Mais blocos" que o Pro não tem esperou 45 min. Corrigido no aceite (prazo de 30 s por ação; Python pelo Clássico com a Ponte) |
| `-b` | `5a9dd0afe5` | [52666988765](https://github.com/informach/sistema-zero/actions/runs/52666988765) | quatro motores rodaram; a sala Python recusada com `ADAPTER_UNSUPPORTED` enquanto a barra dizia "Guardando" (o servidor lê o projeto guardado na conta). Corrigido no aceite (espera "Guardado", volta à galeria e reabre) |
| `-c` | `87f431c7e1` | [52671227004](https://github.com/informach/sistema-zero/actions/runs/52671227004) | a sala Python nasce (201, lugar 201) e para em "fora do ar"; o Mundo 3D e o Pro recusados com `ROOM_OUTPUT_EXCEEDED` (o teto de saída da MP-58 entrando na staging) |
| `-d` | `1e98cd4473` | [52675125631](https://github.com/informach/sistema-zero/actions/runs/52675125631) | a frase da CSP capturada; as salas Python pela borda passaram; a sala do Jogo 2D ficou no saguão (o "começar" saía antes de a sala ver as duas prontas). Corrigido na prova de sala |
| `-e` | `a2148ed24b` | [52679973964](https://github.com/informach/sistema-zero/actions/runs/52679973964) | instabilidade da staging: "O analisador demorou demais para iniciar" em todos os motores do item 2 (defeito 3) |
| `-f` | `bb95a142ff` | [52684132825](https://github.com/informach/sistema-zero/actions/runs/52684132825) | instabilidade da staging: "O Estúdio não abriu agora" e o Auth com `STUDY_AUTHORITY_UNAVAILABLE` ao criar o código; a sala do Raylib 3D fechada por protocolo (a prova mandava `false`, e a ponte só leva números). Corrigido na prova |
| `-g` | `59f1965217` | [52688613249](https://github.com/informach/sistema-zero/actions/runs/52688613249) | todos os itens alcançáveis passaram, menos a sala do Raylib 3D, que não achou o id do projeto (a busca lia só 300 linhas do armazenamento da galeria). Corrigido no aceite |
| `-h` | `7841e1ff7c` | [52692729199](https://github.com/informach/sistema-zero/actions/runs/52692729199) | o "Tentar de novo" do analisador ficou atrás da janela "Extensões Python"; a sala pelo BFF recusou com `HOST_ROOM_LIMIT` (a sala da tela continuava da equipe). Corrigido no aceite |
| `-i` | `4eb3fd8d6e` | [52697323594](https://github.com/informach/sistema-zero/actions/runs/52697323594) | todos os itens alcançáveis passaram; os vermelhos são os defeitos e o que a staging não tem; a sala do Pro pelo BFF deu `PRO_BUILD_FAILED` |
| **`-j`** | **`d0c42532a7`** | **[52702720258](https://github.com/informach/sistema-zero/actions/runs/52702720258)** | **run final**, com o critério novo da sala (as duas pessoas na sala no fim): o mesmo resultado do `-i` em todos os itens; no 6e, o `/fim` do Mundo 3D deu 503 |

O item 0 passou em todos os runs; o item 1 em todos desde o `-c`; o item 8 em todos menos o `-d`
(a corrida da prova, corrigida). O item 2 passou inteiro em `-g`, `-h`, `-i` e `-j` (nos anteriores, cada
motor passou em pelo menos dois runs, e as falhas foram as do defeito 3 ou da staging). As quatro
telas passaram nos três motores em `-g`, `-i` e `-j` e em dois deles em `-d`, `-f` e `-h`. As salas
Python pela borda passaram em todos os runs que chegaram a elas desde o `-d` (no `-f`, a do Raylib 3D
"passou" com a sala fechada por protocolo aos 48 s: o critério passou a exigir as duas pessoas na
sala no fim). As refs `-a` a `-i` foram apagadas; fica a `qa/aceite-staging-py-j`.

## Janelas com sala aberta (UTC), para a saída de rede do serviço multiplayer (MP-54)

| Run | Jogo | Aberta | Encerrada |
| --- | --- | --- | --- |
| 52702720258 | Turtle, pela tela (só a equipe; socket recusado) | 07:29:34.1 | 07:29:36.9 |
| 52702720258 | Turtle, 2 pessoas pela borda | 07:29:40.7 | 07:32:44.6 |
| 52702720258 | Raylib 2D, pela tela (só a equipe) | 07:33:43.8 | 07:33:46.7 |
| 52702720258 | Raylib 2D, 2 pessoas pela borda | 07:33:51.5 | 07:36:55.6 |
| 52702720258 | Raylib 3D, pela tela (só a equipe) | 07:39:21.2 | 07:39:24.1 |
| 52702720258 | Raylib 3D, 2 pessoas pela borda | 07:39:27.6 | 07:41:31.4 |
| 52702720258 | Mundo 3D, pela tela (só a equipe) | 07:42:07.5 | 07:43:18.1 |
| 52702720258 | Mundo 3D, pelo BFF (só a equipe) | 07:43:26.2 | `/fim` 503 às 07:44:29.2 (a sala seguiu até o servidor fechar) |
| 52702720258 | Jogo 2D, 2 pessoas | 07:47:28.7 | 07:57:32.6 |
| 52697323594 | Mundo 3D do Pro, pelo BFF (só a equipe) | 07:07:00.6 | 07:08:11.0 |

Os runs `-b` a `-i` abriram salas parecidas (o horário de cada uma está no `registro.jsonl` e nos
`sala*.jsonl` do artefato de cada run).

## Defeitos e divergências achados (nenhum corrigido aqui)

1. **A CSP dos apps recusa o socket das salas.** `packages/community-kids/next.config.ts:90` monta
   `connect-src 'self' https:`; `https:` não cobre `wss:` (CSP3, "scheme-part match"), e a borda é
   outra origem (`wss://api-gateway-staging-9fa3.up.railway.app`). O Chromium recusa o socket com a
   frase acima, a sessão do host falha e o painel diz "A sala online está fora do ar agora"
   (`online.problem.SERVICE_UNAVAILABLE`, `studio/src/official-extensions/multiplayer/simulator/panelCopy.ts:220`).
   Reproduz: perfil Kids da equipe na staging, projeto com o Multiplayer, aba "Quatro jogadores",
   "Abrir a sala online" (nos runs `-c` a `-j`, todas as vezes). O mesmo `connect-src` está no
   Família (`packages/familia/next.config.ts:62`) e na Escola (`packages/escola/next.config.ts:51`);
   pela leitura do código, a aba "Jogar junto" da criança, a página `/sala/<id>` do Kids e as salas do
   Família e da Escola param no mesmo ponto (medido só no Kids). Como a staging vai para a produção,
   isso chega lá igual.
2. **A rota do Pro do Kids não liga o laboratório nem as salas.**
   `packages/community-kids/src/app/(app)/estudio/pro/[id]/page.tsx:89` monta o `StudioProClient`
   sem `multiplayerLab`, `teamPreview` nem `multiplayerRooms` (o `/estudio` passa
   `studioGalleryOptions`, `community-kids/src/server/studio-preview.ts:61`), e o
   `packages/member-shell/src/components/creator/studio-pro-client.tsx:322` não repassa nenhum
   Multiplayer ao `StudioProEditor`. O Família tem a mesma rota
   (`packages/familia/src/app/(app)/estudio/pro/[id]/page.tsx:29`). Efeito: um projeto Pro (o Mundo
   3D convertido, MP-44) nunca mostra "Quatro jogadores" nem "Jogar junto" nos apps; o laboratório
   do Pro só existe no playground e nos e2e.
3. **O editor Python fica preso quando o Worker falha por um instante.** A Ponte para em
   "Atualizando os blocos a partir do código…" (`studio/src/components/blocks/PythonBlocklyEditor.tsx:780`)
   ou mostra "O analisador demorou demais para iniciar." (`studio/src/python/language/frame.ts:50`), e
   a caixa de blocos fica inerte até recarregar ou apertar "Tentar de novo". No console: CORS recusado
   em `/v1/runtime-deployments/<hash>` (origem do Kids) e em `/v1/runtimes/<hash>/analysis-frame.mjs`
   e `frame.mjs` (origem `null`), às vezes com 404. A sonda do aceite no mesmo instante, para a
   `083c08fe`, via 200 com CORS `*`: a resposta que o navegador recebeu era de erro, sem o cabeçalho
   de CORS. Visto em todos os runs de `-c` a `-j` (uma ou duas vezes por run). O aceite passou a
   guardar os hashes de release no registro para mostrar qual manifesto o navegador pediu; nos runs
   seguintes a isso a Ponte travou sem erro no console.
4. **Divergência no jogo do Pro da sala.** `POST /api/multiplayer/salas/<id>/jogo-pro` do Mundo 3D
   do Pro: 200 em 11,3 s em 29/12 (run 52604095796), **502 `PRO_BUILD_FAILED` em 437 ms** em 30/12
   07:07 UTC (run `-i`). A sala, o lugar e o jogo da sala seguem 200; falha só a compilação no
   studio-runtime. Uma tentativa só (no run final a sala do Pro nem abriu, item 7 abaixo); não sei se
   é fixa.
5. **Divergência na abertura das salas 3D.** Em 30/12 entre 03:37 e 05:24 UTC (runs `-c` a `-f`) o
   Mundo 3D e o Mundo 3D do Pro do laboratório (a coleta de 4 faíscas) foram recusados com
   `ROOM_OUTPUT_EXCEEDED`; a partir de 05:55 UTC (runs `-g` em diante) abriram com 201. Coincide com a
   recusa pelo teto de saída da MP-58 entrando na staging; fica para a frente da MP-58 conferir.
6. **Cauda longa do controle até o estado confirmado** (como em 29/12): p50 de 87 a 114 ms, mas
   p95 de 1,3 a 3,9 s e máximo de 2,4 a 6,7 s, nas salas Python e no Jogo 2D, sem queda.
7. **Encerrar a sala falhou duas vezes.** `POST /api/multiplayer/salas/<id>/fim` respondeu **503
   `SERVICE_UNAVAILABLE`** no run final (a sala do Mundo 3D aberta pelo BFF, 07:44:29 UTC; a sala
   continuou da equipe e a seguinte foi recusada com `HOST_ROOM_LIMIT`) e no `-f` (a sala de duas
   pessoas do Raylib 2D, pela prova de sala, 05:19:23 UTC). Todos os outros encerramentos
   registrados nos runs (pela página e pela prova de sala) responderam 200.
8. **Instabilidade da staging em dois runs** (registrada, sem defeito apontado): no `-f`, "O Estúdio
   não abriu agora" e o Auth recusando o código de acesso com `STUDY_AUTHORITY_UNAVAILABLE` por alguns
   minutos (05:09 a 05:15 UTC); no `-b`, a sessão da convidada caiu logo depois de entrar (a tela
   voltou para "Digite o seu código").

Defeitos do próprio aceite e da prova de sala, corrigidos nesta entrega: a prova de sala começava
1,5 s depois do "pronto", sem conferir que a sala via as duas prontas (`-d`); e mandava ao `move` 3D
`[x, z, false]`, quando a ponte só leva números (`-f`).

## O que falta e o motivo medido

| O que | Motivo |
| --- | --- |
| A sala Python (e qualquer sala) pela tela, com a convidada jogando na página do Kids | defeito 1 (CSP) |
| "Quatro jogadores" e a sala do Mundo 3D do Pro pela tela | defeito 2 (rota do Pro) |
| O jogo do Pro compilado na sala | divergência 4 (`PRO_BUILD_FAILED`) |
| O cenário do Molda e a água na sala | a conta da equipe não tem cenário do Molda; dá para criar pela tela (decisão 6) |
| `/jogar/<id>/sala` | o Mural não tem jogo com o Multiplayer; a extensão ainda não publica |
| Objetivos Python de aula | nenhuma aula publicada tem projeto Python |
| Python Pro ("Com código") | fora deste aceite: o laboratório e as salas do Python são só do Clássico ("Não existe modo Pro Python nesta proposta"); o editor Pro Python não foi exercitado |

## Decisões tomadas pela recomendação

1. **O Python pelo Clássico com a Ponte**, e não pelo "Com código": a aba "Quatro jogadores" do
   Python só existe no Clássico (`ProDock.tsx` desliga o Multiplayer no Python), e a primeira versão
   pelo Pro esperou um "Mais blocos" que o Pro do Kids não mostra.
2. **O programa entra colado** no código da Ponte (Ctrl+V com a área de transferência do navegador,
   conferida no editor do começo ao fim). Escrever tecla a tecla mudaria a indentação do Python pelo
   autoindentar do editor.
3. **A sala de duas pessoas pela borda** (a prova de sala da staging, o mesmo caminho do aceite de
   29/12) entra como parte própria de cada motor, ao lado da sala pela tela: com a CSP recusando o
   socket, é o único jeito de medir, nesta staging, o analisador Python do serviço de salas, a
   admissão com o responsável e a partida com duas famílias. Está marcada "pela borda", nunca "pela
   tela".
4. **"Tentar de novo" como a criança faria, uma ou duas vezes, sempre registrado**: no analisador
   que demorou, no "O Estúdio não abriu agora", no código de acesso recusado com
   `STUDY_AUTHORITY_UNAVAILABLE`, no "Rodar" e na Ponte presa (recarregar e reabrir). Cada vez vai ao
   registro com a sonda do Worker naquele instante; nenhum prazo de prova foi ampliado para esconder
   lentidão.
5. **A sala que a tela abriu e o navegador não conectou é encerrada** pelo mesmo pedido do botão
   "Encerrar a sala" (`/fim`), para a próxima sala da equipe não esbarrar em `HOST_ROOM_LIMIT`.
6. **Não criei cenário do Molda nem publiquei no Mural** com as contas de teste: seria estado novo de
   autoria e de publicação na staging, e publicar um jogo com o Multiplayer hoje é bloqueado pelo
   próprio produto. Fica medido o que falta e que dá para criar pela tela.
7. **A prova de sala ganhou duas correções de teste** (esperar a sala ver todas prontas antes de
   começar, até três vezes; `--movimento 3d` com o pulo como `0`), sem mudar o que ela mede.
8. **Os hashes de release ficam no registro** (são públicos); convites, códigos de sala, ids e nomes
   dos perfis continuam fora.
9. **Matriz:** só a MP-30 virou `[x]` (o que faltava nela era a release Raylib no Worker de staging,
   agora exercitada pela tela: instalar, rodar, quatro telas e a sala pela borda). As outras linhas
   ganharam o que foi provado e o motivo do que falta, e o "falta o deploy do Worker" saiu (o Worker
   foi publicado em 29/12).

## CI

- **CI focado** na ref `qa/aceite-python-a` (`1bf33d54c9`, run
  [52707948173](https://github.com/informach/sistema-zero/actions/runs/52707948173)): o lint (Biome)
  passou; o plano pediu o CI completo porque o Estúdio alcança 13 pacotes.
- **CI completo** na mesma ref e SHA (run
  [52708335326](https://github.com/informach/sistema-zero/actions/runs/52708335326)): **verde**, o
  agregador `ci` com `success` (49 jobs verdes; o `deploy-staging` pulado, como em toda ref que não é
  a `staging`).
- O commit seguinte ao `1bf33d54c9` só acrescenta esta seção do recibo (sem código).
