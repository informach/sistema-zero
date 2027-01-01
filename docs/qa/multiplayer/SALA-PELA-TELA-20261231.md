# A sala online pela tela na staging, motor por motor (MP-22, MP-34 a MP-43, 31/12/2026)

O [aceite do Python pela tela, 30/12](MP-22-ACEITE-PYTHON-20261229.md) parou em "falta a sala pela
tela": a CSP dos apps recusava o socket da borda (`connect-src 'self' https:` sem `wss:`). O
conserto (`43c6bf6017`, 30/12: `packages/member-shell/src/lib/multiplayer-csp.ts`,
`multiplayerConnectSrc`) acrescenta ao `connect-src` do Kids e do Família só a origem WSS de
`MULTIPLAYER_SOCKET_URL`. Este aceite prova, na staging de verdade e pela tela, a sala online dos dez
motores: duas pessoas, cada uma no seu navegador, jogando pela borda pública.

- **Onde:** worktree `D:/sz-sala-tela-20261231`, branch `feat/multiplayer-sala-pela-tela-20261231`,
  a partir da origin/staging `34aecefe4f`, com a origin/staging `55a434497c` juntada por merge em
  `67e20b6142`.
- **Workflow:** `.github/workflows/aceite-staging-multiplayer.yml` (push de `qa/aceite-staging-**`),
  que agora escolhe o aceite pela ref (`qa/aceite-staging-sala-tela-<js|py|mp38>-*`). **Aceite:**
  `packages/studio/e2e-staging/sala-pela-tela.spec.ts`; projetos JavaScript em
  `packages/studio/e2e-staging/projetos-sala.ts`; as peças comuns com o aceite da MP-22 em
  `packages/studio/e2e-staging/estudio.ts`.
- **Contas:** só as do segredo `SZ_STAGE_TEST_ACCOUNTS`, mascaradas no log. Convites, códigos de sala,
  ids e nomes de perfil ficam fora do registro e das fotos.
- **Nada de produto mudou.** Nenhum código de app, serviço ou Core, migration, variável, deploy,
  Railway ou Cloudflare; nenhum push na `staging`, nenhuma PR.

## A CSP publicada (conferida em 31/12, 11:20 UTC)

`curl -D -` na raiz da staging (só o cabeçalho; o valor da variável não foi lido no Railway):

| App | `connect-src` |
| --- | --- |
| Kids (`community-kids-staging`) | `'self' https: wss://api-gateway-staging-9fa3.up.railway.app https://sistemazero-studio-runtime-staging…` |
| Família (`community-staging-66f2`) | o mesmo |

**Escola e Admin não precisam da variável**, pela leitura do código:

- O app Escola (`packages/escola`) é a tela da equipe da escola: as salas da turma aparecem como
  lista e ações por HTTP (`turma-salas-de-jogo*.tsx`, `lib/school-game-rooms.ts`); nenhum
  `WebSocket`, nenhum editor. A sala de jogo da criança na escola roda no app **Kids**
  (`community-kids/src/app/api/escola/salas/*` e `components/escola/school-lesson-player.tsx`, com o
  `schoolMultiplayer` do member-shell), que já tem a variável. O `next.config.ts` da Escola chama o
  mesmo `multiplayerConnectSrc`: sem a variável, a CSP fica a de antes.
- O Admin (`packages/admin`) só modera e lê as salas por HTTP (`app/api/admin/multiplayer/[...path]`,
  denúncias, encerradas, uso); a CSP dele não tem `wss:` e nada nele abre o socket.
- `.railway/staging-gates.mjs` e `.railway/variables.ts` declaram `MULTIPLAYER_SOCKET_URL` só no
  `community-kids` e no `community`, e `scripts/ci/railway-config.test.ts` (etapa 6.4) prova que a
  produção não recebe a variável.

## As pessoas e o caminho

- **equipe:** "Perfil Equipe QA", o perfil Kids da conta admin de teste (prévia da equipe), entrando
  pelo código de acesso na tela real do Kids.
- **convidada:** "Teste Convidada", criança comum de outra família (faixa Inventor), entrando pelo
  código de acesso no seu navegador.
- **responsável:** a família da convidada deixa a entrada pela borda
  (`POST /multiplayer/v1/guardian/admissions/<pedido>/approve`, como o Família faz).

Por motor, sem nenhum atalho fora da tela: a equipe põe o projeto com o Multiplayer na conta, espera
"Guardado", volta à galeria e reabre; aba "Quatro jogadores" > "Abrir a sala online" > "Gerar o
convite"; a convidada abre `/sala#<convite>` no Kids e aperta "Pedir para entrar"; o responsável
deixa; a equipe aperta "Aprovar"; as duas apertam "Estou pronto"; a equipe "Começar a partida". As
duas telas (o quadro da sala no editor da equipe e a página `/sala/<id>` da convidada) mostram os dois
personagens; cada pessoa segura a seta na própria tela e o aceite mede o tempo até o personagem dela
andar **na tela da outra**, nos dois sentidos, a cada 10 s durante 3 min (o personagem precisa estar
parado na outra tela antes da tecla; a primeira jogada é de cada uma logo no começo, as duas últimas
depois dos 3 min). A cada 2 s o aceite lê a frase da sala nas duas telas (queda = "caiu" ou
"Voltando"). No fim a equipe aperta "Encerrar a sala" e a página da convidada diz "A sala fechou".

Como cada tela diz onde está o personagem de cada vaga:

| Motores | Leitura |
| --- | --- |
| Jogo 2D, 2D Avançado, 3D e 3D Avançado | o projeto liga um objeto do motor a cada jogador (`mp.forEachPlayer` + `mp.bindPlayer`, como os exemplos de referência da MP-51) e diz a pose dele (`window.posicaoDe(vaga)`); a coleta da família do laboratório é a mesma (`projetos-sala.ts`) |
| Mundo 3D | a própria pessoa pelo projeto (`SZWorld3D.playerPos`); a outra pela cena do motor: o gancho das ferramentas do `three` (`__THREE_DEVTOOLS__`) junta as cenas de cada quadro, e a réplica da outra pessoa é o objeto que anda quando só ela aperta a seta |
| Turtle, Pygame-ce, Raylib 2D e 3D | a cor de cada vaga nos quadros da tela (o programa do laboratório, `e2e-runtime/fixtures/multiplayer-python-lab/source.json`) |
| Pygame Zero | as regras do laboratório com a nave como `Actor("jogador")` (o desenho que o exemplo de referência do Pygame Zero põe no projeto, por "Exemplos de referência" > "Usar este exemplo") e uma marca na cor da vaga desenhada pelo jogo ao lado da nave |

## Resultado

**Runs de prova** (todos no workflow `Aceite Multiplayer na staging`, Chromium do runner, rede até a
staging). O código do aceite é o mesmo nos runs finais (`67e20b6142`, a branch com a origin/staging
`55a434497c` juntada):

| Grupo | Ref | SHA | Run | Resultado |
| --- | --- | --- | --- | --- |
| JavaScript | `qa/aceite-staging-sala-tela-js-d` | `67e20b6142` | [52975219143](https://github.com/informach/sistema-zero/actions/runs/52975219143) | Jogo 2D, 2D Avançado, 3D e Mundo 3D passaram; o 3D Avançado caiu com a troca do serviço Multiplayer da staging (divergência 1) |
| Jogo 3D Avançado | `qa/aceite-staging-sala-tela-mp37-e` | `67e20b6142` | [52979050978](https://github.com/informach/sistema-zero/actions/runs/52979050978) (tentativa 2) | passou (a tentativa 1 foi cancelada na fila por um aceite de outra frente) |
| Python | `qa/aceite-staging-sala-tela-py-d` | `67e20b6142` | [52975316382](https://github.com/informach/sistema-zero/actions/runs/52975316382) | Turtle, Pygame-ce, Raylib 2D e Raylib 3D passaram; o Pygame Zero jogou 2 min 10 s nos dois sentidos e caiu com outra troca do serviço Multiplayer (divergência 1) |
| Pygame Zero | `qa/aceite-staging-sala-tela-mp40-f` | `67e20b6142` | [52982215867](https://github.com/informach/sistema-zero/actions/runs/52982215867) | passou |

### Por motor (run final de cada um)

| Motor (linha) | Abrir até o saguão | Pedido até na sala | "Começar" até jogando | Jogando até as duas peças nas duas telas | Jogadas medidas | Controle na outra tela p50 / p95 / máx | Quedas | Sala aberta / fechada (UTC) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Jogo 2D (MP-34) | 2,1 s | 4,4 s | 1,7 s | 0,6 s | 15 | 363 / 3.861 / 3.861 ms | 0 / 0 | 13:45:58 / 13:49:18 |
| Jogo 2D Avançado (MP-35) | 2,1 s | 4,0 s | 1,8 s | 0,7 s | 14 | 233 / 3.540 / 3.540 ms | 0 / 0 | 13:49:51 / 13:53:09 |
| Jogo 3D (MP-36) | 2,1 s | 4,1 s | 3,0 s | 5,6 s | 12 | 1.028 / 6.869 / 6.869 ms | 0 / 0 | 13:53:59 / 13:58:05 |
| Jogo 3D Avançado (MP-37) | 3,1 s | 4,5 s | 5,1 s | 11,9 s | 11 | 1.245 / 3.826 / 3.826 ms | 0 / 0 | 14:33:38 / 14:37:53 |
| Mundo 3D (MP-38) | 53,3 s (*) | 4,2 s | 6,7 s | 34,9 s (**) | 11 | 2.020 / 2.092 / 2.092 ms | 0 / 0 | 14:02:50 / 14:07:39 |
| Turtle (MP-39) | 4,6 s | 4,2 s | 2,8 s | 3,5 s | 15 | 311 / 1.034 / 1.034 ms | 0 / 0 | 14:10:57 / 14:14:13 |
| Pygame Zero (MP-40) | 6,6 s | 4,6 s | 3,4 s | 3,3 s | 15 | 384 / 2.762 / 2.762 ms | 0 / 0 | 14:41:20 / 14:44:39 |
| Pygame-ce (MP-41) | 6,8 s | 4,5 s | 2,9 s | 3,4 s | 15 | 357 / 523 / 523 ms | 0 / 0 | 14:18:17 / 14:21:37 |
| Raylib 2D (MP-42) | 6,1 s | 5,0 s | 2,3 s | 3,2 s | 15 | 329 / 3.451 / 3.451 ms | 0 / 0 | 14:22:22 / 14:25:44 |
| Raylib 3D (MP-43) | 7,2 s | 4,2 s | 2,3 s | 3,2 s | 15 | 345 / 1.157 / 1.157 ms | 0 / 0 | 14:26:27 / 14:29:46 |

(*) A primeira tentativa recusou "Você já hospeda uma sala": a sala do 3D Avançado, que a troca do
serviço encerrou, ainda segurava a vaga da equipe; a segunda abriu (a nova tentativa é a do aceite
de 30/12, sem prazo novo). (**) No Mundo 3D, "as duas peças" inclui achar a réplica da outra pessoa
andando (3 s parados para medir o que se mexe sozinho e a outra pessoa andando até a réplica andar).

Em todos: o socket abriu pela borda pública (`wss://api-gateway-staging-9fa3.up.railway.app/multiplayer/v1/socket/…`),
**nenhuma recusa de CSP ou de CORS** no console das duas pessoas, o pedido nasceu `guardian_pending`,
o responsável deixou (200), "Na sala: 2 de 4", "Prontos: 2", as duas telas mostraram os dois
personagens, cada jogada andou na tela da outra pessoa, nenhuma frase de queda em 3 min, a equipe
encerrou e a convidada viu "A sala fechou". A convidada foi sempre o Jogador 2.

**"Controle na outra tela"** é o tempo da tecla apertada até o personagem andar o limiar na tela da
outra pessoa (3 px no Jogo 2D e no 2D Avançado, 4 px nos Python, 0,15 unidade nos motores 3D),
lido a cada 100 a 200 ms; inclui o servidor, a ida às duas telas e o quadro desenhado. Nos motores
3D a medida é maior porque o personagem precisa andar 15 cm desde parado e a tela 3D do runner (sem
placa de vídeo) desenha poucos quadros por segundo; no Mundo 3D, a pessoa a pé ainda arranca devagar
(a composição desses 1,7 a 2 s não foi decomposta). Quase todo motor teve uma ou duas jogadas de 1 a
7 s, a mesma cauda longa registrada em 29 e 30/12 (sem queda). Duas jogadas mediram menos que uma ida
e volta da rede (42 ms no Raylib 2D do run final, 20 ms no Turtle de um run anterior, antes da regra
"parado antes da tecla" do `-b`): resto do movimento anterior que chegou depois de 300 ms parado;
ficam no registro e não mudam o p50.

### Os outros runs (o que cada um mostrou)

| Ref | SHA | Run | O que mostrou |
| --- | --- | --- | --- |
| `py-a` | `326df020e9` | [52957831471](https://github.com/informach/sistema-zero/actions/runs/52957831471) | Turtle, Pygame-ce, Raylib 2D e 3D passaram (controle p50 340, 444, 403 e 377 ms). O Pygame Zero não andou na outra tela: o programa do aceite desenhava a marca no `draw`, que o Pygame Zero só roda com `update` ou evento (defeito 2); o aceite ganhou o `update` vazio |
| `js-a` | `326df020e9` | 52957823318 | cancelado na fila: o `py-a` entrou depois no mesmo grupo de concorrência |
| `js-b` | `a4e3c7aefd` | [52966713802](https://github.com/informach/sistema-zero/actions/runs/52966713802) | Jogo 2D, 2D Avançado, 3D e 3D Avançado passaram (p50 330, 387, 751 e 768 ms); o Mundo 3D não achou a réplica da convidada na tela da equipe: o corte "parado com ninguém apertando" tirava a réplica, que se mexia um pouco nos 3 s; passou a contar o objeto que anda bem mais do que andava sozinho |
| `py-b` | `f7fc0b0d46` | [52968314687](https://github.com/informach/sistema-zero/actions/runs/52968314687) | Turtle, Pygame-ce e Raylib 3D passaram; o Pygame Zero parou em "O Estúdio não abriu agora" ao voltar para a galeria (instabilidade da staging; o aceite passou a reabrir pela galeria com o "Tentar de novo"); no Raylib 2D a convidada, jogando sempre direita e esquerda, foi parar na parede depois de 2 min (as jogadas passaram a voltar para o começo) |
| `mp38-c` | `711bcbcbc7` | [52971370262](https://github.com/informach/sistema-zero/actions/runs/52971370262) | Mundo 3D passou (réplica achada nas duas telas em 4,0 s e 8,1 s; controle p50 1.738 ms) |

As refs `-a`, `-b` e `-c` foram apagadas; as `-d`, `-e` e `-f` são apagadas ao fim da entrega.

## Divergências e defeitos achados

1. **A sala cai quando o serviço Multiplayer da staging é trocado, e uma vez não voltou.** Outras
   frentes publicaram o serviço `multiplayer` da staging duas vezes durante os runs (Railway:
   implantação `d763882f` criada 13:55:51 e no ar às 14:00:56; `97a801a9` criada 14:10:49 e no ar
   às 14:16:48). Nas duas, os sockets das duas pessoas fecharam no mesmo instante (14:00:33 e
   14:17:20).
   - Às 14:17 (Pygame Zero, run `py-d`), as duas telas abriram socket novo 3 s depois (a retomada
     funcionou), mas a frase de queda apareceu e o aceite reprova queda.
   - Às 14:00 (3D Avançado, run `js-d`), as duas pessoas pediram a vaga de novo
     (`POST /api/multiplayer/salas/<id>/entrada`) e receberam **409 `STALE_GENERATION`**; a sala
     acabou (`/como-acabou` 200 para a convidada) e o "Encerrar a sala" da equipe recebeu 409. A
     tela não voltou com a geração nova da sala.
   Não investiguei a causa: é a retomada do serviço na troca de versão (frente de outra sessão).
   Fica a evidência: horários acima, `registro.jsonl` do artefato do run 52975219143 (linhas da
   sala do 3D Avançado entre 13:58:36 e 14:01:23).
2. **Pygame Zero com o Multiplayer: o `draw` da criança não roda quando só a pose confirmada muda.**
   `pgzero/py/pgzero/game.py` (laço, linha 232) só chama o `draw()` com `update` definido, evento
   na janela, relógio ou tela nova; a pose confirmada entra no `rect` do Actor pela
   `pgzero_native.py` (`apply_pose`, no checkpoint do interpretador), sem pedir redesenho. A camada
   da partida mostra a imagem do Actor na pose certa, mas o que o jogo desenha na pose do Actor fica
   parado na tela de quem não aperta nada. Medido no run 52957831471: a nave da convidada saiu da
   tela pela camada enquanto a marca desenhada pelo jogo em `nave.x + 50` não se mexeu, nas duas
   telas. O exemplo de referência do Pygame Zero (`src/examples/multiplayer/programs.ts`, MP-51)
   desenha o círculo da cor da vaga em `personagem.pos` e não tem `update`: o círculo fica para trás
   do personagem. Conserto sugerido: o controlador da partida marcar redesenho quando aplica uma
   pose nova (ou o laço redesenhar a cada quadro na partida). Não consertado aqui: muda o Python da
   distribuição (release nova do runtime e publicação do Worker de staging, fora desta tarefa).
3. **"O Estúdio não abriu agora"** ao voltar para a galeria uma vez (run `py-b`, 13:21 UTC), como
   no aceite de 30/12 (item 8). O aceite trata como a criança: "Tentar de novo".

## O que ficou em aberto nas linhas da matriz

| Linha | O que esta prova fechou | O que segue aberto e por quê |
| --- | --- | --- |
| MP-22 | a sala Python pela tela nos cinco motores | os objetivos Python de aula: nenhuma aula publicada na staging tem projeto Python (678 aulas lidas em 30/12); publicar aula é de outra frente |
| MP-34, MP-35 | a sala pela tela | a publicação (MP-31) e o aceite global da MP-35 (Pro/export e homologação), como antes |
| MP-36, MP-37 | a sala pela tela | a publicação (MP-31); o Pro com o cenário do Molda (MP-36) |
| MP-38 | a sala pela tela | o cenário do Molda e a água na sala: a conta da equipe não tem cenário e nenhum projeto de teste traz um (as provas do cenário são de unidade e do laboratório); criar um cenário pela tela no Molda Cenários é autoria nova na staging, não feita (decisão 6) |
| MP-39 a MP-43 | a sala pela tela (e, na MP-40 e MP-41, o Multiplayer exercitado na staging) | a publicação (MP-31) e a MP-22; na MP-40, o defeito 2 |

Nenhuma caixa virou `[x]`: todas seguem com dependência aberta.

## O que a produção vai precisar

Nada desta entrega: só aceite e o workflow do aceite (a escolha do spec pela ref). Para a sala
online existir em produção (hoje só a equipe da staging), a produção precisaria do portão do
Multiplayer aberto (`RAILWAY_MULTIPLAYER_SERVICE_ID`) e, com ele, o `MULTIPLAYER_SOCKET_URL` no
`community-kids` e no `community` **antes do build** (a CSP sai do `next.config.ts` no build;
`Dockerfile` com `ARG MULTIPLAYER_SOCKET_URL`), além das variáveis da borda
(`MULTIPLAYER_SOCKET_ORIGINS` com as origens dos apps). Hoje o `railway-config.test.ts` garante que a
produção não recebe a variável. A Escola e o Admin não precisam dela.

## Decisões tomadas pela recomendação

1. **A segunda pessoa é a convidada de outra família**, não outra conta da equipe: o segredo
   `SZ_STAGE_TEST_ACCOUNTS` tem um perfil só da equipe, e o caminho de quem entra numa sala da equipe
   é o convite com o responsável deixando (o mesmo do aceite de 30/12). Nada foi aberto para conta
   comum: a convidada só entra pelo convite da equipe, e o produto já fazia assim.
2. **Os projetos JavaScript entram por "Trazer um arquivo"**, com a coleta da família do laboratório
   e a parte de jogo dos exemplos de referência (um objeto por jogador). O laboratório de antes só
   ligava o personagem da própria pessoa, e a tela não diria onde está o da outra.
3. **No Mundo 3D, a réplica da outra pessoa é achada pela cena do `three`** (o gancho oficial das
   ferramentas dele, só leitura): o projeto não tem como saber a pose dos outros, e o motor não a
   expõe.
4. **O Pygame Zero da sala é o programa do laboratório com o desenho do exemplo** (o `jogador` que
   "Usar este exemplo" traz ao projeto, sem arte nova) e um `update` vazio, para o jogo redesenhar
   a cada quadro (defeito 2, registrado e não consertado).
5. **Cada jogada só conta com o personagem parado na outra tela e volta para onde começou**: sem
   isso, o resto da jogada anterior contava como resposta e a pessoa ia parar na parede.
6. **Não criei cenário do Molda nem publiquei aula ou jogo** com as contas de teste: autoria e
   publicação novas na staging, fora do pedido.
7. **As quedas causadas pela troca do serviço Multiplayer não foram escondidas**: o motor que caiu
   rodou de novo sozinho (`mp37-e`, `mp40-f`), e a queda fica como divergência 1, com os horários
   das implantações.
8. **O workflow do aceite ficou permanente com a escolha pela ref** (`qa/aceite-staging-sala-tela-<js|py|mpNN>-*`
   roda este aceite; as outras refs seguem no da MP-22): é como a equipe repete a prova depois de
   cada troca do serviço ou dos apps, sem editar o workflow. As peças comuns dos dois aceites
   saíram para `e2e-staging/estudio.ts` sem mudar o que o aceite da MP-22 mede.
9. **Matriz:** as linhas MP-22 e MP-34 a MP-43 ganharam a prova da sala pela tela; o "falta a sala
   pela tela" saiu; nenhuma caixa virou `[x]` (todas seguem com dependência aberta).

## CI

- Testes locais por mexer em `.github`: `scripts/ci/ci-paralelo.test.ts` (10), `staging-deploy-workflow.test.ts`
  (32) e `configure-ubuntu-apt.test.ts` (12), um por vez, verdes; Biome nos arquivos mexidos.
- **CI completo no SHA com a staging juntada** (`7199b13a03`, ref `qa/sala-pela-tela-h`, run
  [52987338957](https://github.com/informach/sistema-zero/actions/runs/52987338957)): **verde**, os
  59 jobs com `success`, o agregador `ci` incluído. Um run anterior no merge `5fc1fa4d9f` (52984756909)
  foi cancelado: o `typecheck-0` reprovou no `member-shell/src/components/sonora/galeria.ts` (TS7016),
  que a staging consertou em `c5f1cbc404` logo depois; o merge seguinte o trouxe.
- O commit seguinte ao `7199b13a03` só acrescenta esta seção do recibo (sem código).
- CI completo no primeiro SHA (`326df020e9`, run
  [52957922362](https://github.com/informach/sistema-zero/actions/runs/52957922362)): tipos (quatro
  partes), lint e as suítes do Estúdio verdes; vermelhos `community-kids-e2e` (o `mesa-*` do Família,
  igual na staging, run 52947012872), `multiplayer-online-modos` (igual na staging, mesmo run) e
  `multiplayer-mural-familia` (WebKit, `ChunkLoadError` no convite do adulto; não mexido por esta
  entrega).
