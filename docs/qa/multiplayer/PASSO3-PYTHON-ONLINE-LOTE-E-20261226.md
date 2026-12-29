# Passo 3 do Multiplayer, lote E: o Python online (26/12/2026)

Fecha as três pendências do Python online (MP-39 a 43) que o [lote B](PASSO3-ONLINE-LOTE-B-20261225.md)
deixou registradas: o personagem que sumia da área visível depois da queda da borda, o erro solto
"Canal de arquivos Python encerrado." na troca de motor e a perda do WebGL que mostrava "disposed"
em vez da frase do Raylib. Branch `feat/multiplayer-passo3-python-online-20261226`, worktree
`D:/sz-mp-passo3e-20261226`, sem push na staging, sem PR, sem deploy, sem variável. Nada do kernel
mudou (o lote D mexe nele) e nada da distribuição Python mudou (nenhuma release nova).

## 1. Reconexão online: o personagem corria sozinho a queda inteira

### Causa

Não era a física das regras da bancada, nem a ponte: era a sala online. Os números do lote B
fecham com isso:

- no ensaio, a seta é solta e a borda cai logo em seguida. A soltura (`move` com `[0, 0]`) vai pelo
  socket que está morrendo e nunca chega à sala (o host só descobre a queda depois);
- o controle do kernel grava a velocidade na entidade e a física a conserva até o próximo controle
  (`controllers.rs::motion`, `rules.rs::ControlEffect`). Sem a soltura, a sala seguiu aplicando a
  direção antiga durante toda a queda: o servidor não para enquanto o lugar espera a volta;
- no Turtle, a run `51860539040` mostra a queda no tick 109 e a volta no tick 646 (537 ticks, 17,9 s
  a 30 Hz). O Jogador 1 saiu de x −6 e parou em x 66: 72 unidades, exatamente 4 unidades/s
  (`moveSpeed`) × 17,9 s. Parou na volta porque a correção do lote B reenvia a última intenção
  (`[0, 0]`) com o primeiro estado da conexão nova. Por isso "as poses se repetem de uma run para
  outra": a distância é a duração da queda;
- no Pygame Zero, no pygame-ce e no Raylib 2D, o Jogador 1 correndo bate no Jogador 2 (naves
  `dynamic` sem amortecimento, as regras do ensaio): o Jogador 2 ganha velocidade e desliza para
  sempre, sem tecla (x 277); no Raylib 3D, o empurrão o tira do chão e ele cai (y −2776).

### Correção (serviço de salas, `packages/multiplayer`)

`RoomAuthority.releaseMovement(vaga)` e a chamada na queda sem consentimento
(`authoritative-room.ts::onLeave`): a sala solta, pela pessoa que caiu, o movimento que a vaga usou
por último (a ação do canal de movimento, `multiplayerActionChannel`, com todos os valores zero: a
mesma soltura que a tela manda ao soltar as teclas). A sequência fica acima de tudo o que a vaga
mandou (a entrada ainda na fila é substituída: no quadro, a maior sequência vence), a soltura vai ao
diário como qualquer entrada e, na volta, o host reenvia a intenção que ainda vale (lote B). Sem
movimento conhecido da vaga (a retomada só refaz os quadros depois do checkpoint), vale o único
movimento das regras; com vários e nenhum conhecido, nada é inventado.

O kernel não mudou: a correção usa o mesmo caminho de entrada que a tela usa.

### Provas

- `packages/multiplayer/tests/unit/room-authority.test.ts::a vaga que caiu solta o movimento que
  segurava: o personagem para no servidor` (antes: `releaseMovement` não existia e o herói seguia
  andando sem entrada nova) e `::sem movimento conhecido nem único, a queda não inventa controle`.
- `packages/multiplayer/tests/integration/authoritative-room.test.ts::a queda de quem segurava a
  seta solta o movimento…` (Postgres e Redis reais, passo do serviço de salas no `ci-multiplayer`): uma pessoa segura a seta, cai sem consentimento
  e o personagem dela para nos estados da outra pessoa e segue parado 30 ticks depois. Antes da
  correção ele não parava (a espera pelo personagem parado esgotava).
- O ensaio da queda de 15 s voltou aos specs nos cinco motores Python
  (`python-turtle-online`, `python-pgzero-online`, `python-pygame-online` e `python-raylib-online`
  com Raylib 2D e 3D), nos navegadores de cada config: as duas telas avisam, voltam a "Jogando
  online", mostram os dois personagens e o teclado de quem abriu move o Jogador 1 na tela da outra.

## 2. "Canal de arquivos Python encerrado." solto na troca de motor

### Causa

O anfitrião do canal de arquivos do boot (`bootResourceBroker.ts`) respondia `failed` com essa frase
quando o DONO descartava a execução (parar, trocar de motor, fechar a tela). O leitor do Worker
(`bootResourceReader.ts`) rejeitava todas as leituras pendentes com ela, e o carregador fixado do
Pyodide, que pede os três arquivos em paralelo e espera um de cada vez, deixava uma delas sem quem a
esperasse: rejeição sem dono no Worker, que o Chromium reporta como erro da página (por isso só no
Chromium e só quando a troca pega um quadro ainda carregando).

### Correção (só o anfitrião; nada na distribuição)

O descarte pelo dono não é falha de leitura: o quadro (e o Worker dele) sai na mesma limpeza da
sessão (`about:blank` no `cleanup`, ou a navegação do dono novo). O anfitrião agora fecha o canal
sem mandar `failed` no descarte; as leituras ficam com o Worker que acaba. As falhas de verdade
(arquivo inválido, prazo, pedido fora de ordem) continuam mandando `failed` com a frase. O leitor
não mudou, então a release Python e o `planSha256` não mudam: nada a publicar.

### Prova

`bootResourceChannel.test.ts::owner retirement cancels its read, tells the reader nothing and never
transfers late bytes`: o anfitrião descartado com uma leitura pendente não manda nada ao leitor
(antes mandava o `failed`); a leitura só acaba com o fim do Worker. O ensaio de troca de motor do
pygame-ce (`python-pygame-lab.spec.ts::trocar o motor…`, que pegou o erro na run `51753717716`) segue
no `multiplayer-python-browser`.

## 3. Perda do WebGL: "disposed" em vez da frase do Raylib

### Causa

Na perda do WebGL, o supervisor do Worker no quadro solta os recursos (`release()`: o quadro fecha a
ponte da sala com `disposed`) e só depois emite o `failed` com a frase, que vai pelo canal da
execução: duas portas diferentes, sem ordem entre elas. O fechamento chegava primeiro em dois
lugares:

- na sessão (`runtime/python/session.ts`), que falhava com "Esta participação na partida foi
  encerrada." e ignorava a frase que chegava depois;
- no laboratório (`labSession.ts::mountPythonAll`), que parava a partida com "Jogador N: disposed"
  e ignorava o `report` da tela (a execução já estava revogada).

### Correção (ordem pela causa, sem espera por tempo)

Quando a ponte acaba com `disposed` ANTES de a execução ser revogada deste lado, foi a tela que
soltou a partida; ela só faz isso ao falhar ou parar, e diz qual no canal da execução. Revogada pela
sala, pelo recomeço ou pela parada, a execução aborta antes de fechar a ponte (contrato "revoga
sincronamente" das execuções local e online). A sessão e o laboratório olham esse fato no `leave`
da ponte (o fim da ponte avisa o `sink` antes de resolver o `closed`):

- a sessão não inventa a frase genérica: espera o `failed` do quadro (com a frase do motor) ou a
  parada dele (aí sim "Esta participação na partida foi encerrada.", como antes);
- o laboratório não usa o fechamento como motivo: a frase da tela (`report`) para a partida, mesmo
  chegando depois do fechamento. A revogação deste lado com `disposed` continua parando a partida
  com o motivo.

### Provas

- `runtime/python/session.test.ts::o quadro que solta a partida antes da frase: a sessão falha com a
  frase do quadro, nunca com outra` (antes: "Esta participação na partida foi encerrada.").
- `editorHost/labSessionPython.test.ts::a tela que solta a partida antes da frase: a frase da tela é
  o motivo, não o fechamento` (antes: "Jogador 1: disposed") e `::a execução revogada deste lado com
  \`disposed\` ainda para a partida com o motivo`.
- `python-raylib-lab.spec.ts::a perda do WebGL numa tela…` agora exige no detalhe
  "Jogador 1: Error: A placa de vídeo perdeu o desenho do jogo. Rode o jogo de novo." (antes só
  "Jogador 1:").

## Gerados e Core

- Core: nada mudou.
- Kernel, lock, `versao.json` do pacote local: nada mudou.
- MP-53 (`release-artifacts.ts`): o SDK do navegador (`multiplayer-client`) não mudou.
- `adapter-support.json`: nada de adaptador, ponte, camada de motor, kernel ou regras.
- Distribuição Python (`build-python-runtime.ts`): o leitor, o quadro e o Worker não mudaram;
  `objectives-python-staging.json`, o catálogo do Members e o seletor do Worker ficam como estão.
- `check:validation-profile` e `check:pro-engine-copies`: ver "Comandos".

## Comandos

Aqui (Windows, Bun 1.3.11, um arquivo por vez, sandbox desligado; o kernel certificado baixado do
artefato do CI, `multiplayer-kernel-<sha>`):

```bash
bun test packages/multiplayer/tests/unit/room-authority.test.ts                      # 10 pass / 0 fail
bun test packages/studio/src/runtime/python/bootResourceChannel.test.ts              # 10 pass / 0 fail
bun test packages/studio/src/official-extensions/multiplayer/editorHost/labSessionPython.test.ts  # 15 pass / 0 fail
bun test packages/studio/src/runtime/python/session.test.ts                          # 25 pass / 0 fail
```

Os mesmos quatro arquivos com o código de antes (só os arquivos de código voltados, os testes
novos mantidos) reprovaram pela causa:

- `room-authority.test.ts`: 8 pass / 2 fail (`releaseMovement` não existia; antes da soltura, o
  herói seguia andando sem entrada nova);
- `bootResourceChannel.test.ts`: 9 pass / 1 fail (o anfitrião mandou `{ type: 'failed' }`);
- `labSessionPython.test.ts`: 14 pass / 1 fail (recebido "Jogador 1: disposed");
- `session.test.ts`: 24 pass / 1 fail (recebido "Esta participação na partida foi encerrada.").

O ensaio de banco (`authoritative-room.test.ts`) e os e2e rodam no CI (`ci-multiplayer`,
`multiplayer-online-browser` e `multiplayer-python-browser`). O de banco não foi rodado aqui contra o
código antigo (pede Postgres e Redis); o vermelho dele é o mesmo mecanismo do unitário (sem
`releaseMovement`, nada solta o controle guardado).

Gerados, com o kernel novo do lote D (`45d867e8…`) depois de juntar a origin/staging `dabeefb62e`:

```bash
bun scripts/multiplayer/release-artifacts.ts --python <CPython 3.14.2> --gravar          # sem diferença
STUDIO_MULTIPLAYER_PYTHON=<CPython 3.14.2> bun run --cwd packages/studio gen:adapter-support  # sem diferença
bun run --cwd packages/studio check:pro-engine-copies                                     # confere
```

`check:validation-profile` não se aplica: nada em `studio-runtime/runtime`, `studio-runtime/src` nem
`core/src/studio`. Biome nos arquivos mexidos: limpo. O typecheck local do `multiplayer` passou do
tempo no disco lento; os tipos foram conferidos pelos quatro runners do CI.

## Prova no CI

`1db5620a5c` (as três correções com a origin/staging `dabeefb62e` juntada, já com o kernel novo do
lote D), ref `qa/multiplayer-passo3e-20261226-a`, run `51911316240`:

- `multiplayer-online-browser`: a queda da borda de 15 s passou no Turtle e no Pygame Zero (Chromium,
  Firefox e WebKit), no pygame-ce (os três) e no Raylib 2D e 3D (Chromium e Firefox); a perda do
  WebGL com a frase do Raylib passou no Raylib 2D e 3D (Chromium e Firefox).
- `multiplayer-python-browser`: o Raylib 2D e 3D online com a queda e a perda do WebGL com a frase
  no WebKit; a troca de motor do pygame-ce nos três navegadores, sem erro solto.
- `ci-multiplayer`: `room-authority.test.ts` e o ensaio de banco `a queda de quem segurava a seta…`
  (pass, 1,9 s).
- `ci-estudio`: os testes novos da sessão, do laboratório e do canal de arquivos.
- Verdes também: os quatro typecheck, `multiplayer-online-modos`, `ci-banco`, `ci-demais`,
  `ci-sandbox`, os `multiplayer-pacote-local-*`, os `studio-e2e-*` e o resto.
- `ci-pacotes` reprovou SÓ em `member-shell/tests/visionario-intermediario.test.js` ("A impressão
  muda de preço no pedido inteiro a partir de 60 exemplares": esperado R$ 1.010,03, recebido
  R$ 5.050,13), a mesma falha da origin/staging `8322f8e7dc` (run `51909791618`, job
  `160493758998`): conteúdo de educação financeira, nada deste lote. O agregador `ci` reprova por ela.

## Decisões tomadas pela recomendação

1. **A queda solta o movimento no servidor, não no cliente.** A soltura perdida no socket morto só
   pode ser compensada por quem continua simulando. A sala solta pela pessoa que caiu, com a mesma
   entrada que a tela mandaria; o kernel não muda (o lote D está nele).
2. **Correção do canal de arquivos no anfitrião, sem release.** Mudar o leitor do Worker pediria uma
   release Python nova (planSha256, catálogo do Members, seletor e deploy do Worker). O defeito está
   em o anfitrião anunciar como falha um descarte que é do próprio dono; corrigido ali, nada precisa
   ser publicado fora do deploy normal do Estúdio.
3. **A ordem dos dois sinais pela causa.** Quem soltou a ponte decide quem dá o motivo: a tela que
   soltou sozinha manda a frase pelo canal da execução; a revogação deste lado continua com o motivo
   do fechamento. Nenhuma espera por tempo.
4. **O pacote local (`multiplayer-python`, MP-49) fica igual.** A sala do pacote também guarda o
   lugar de quem cai e teria o mesmo comportamento; a correção lá muda o pacote, o `versao.json` e o
   manifesto MP-53, e não é pendência das MP-39 a 43 online. Registrado em "O que falta".
5. **O ensaio da queda volta sem a instrumentação do lote B** (`dropWatch.ts` trocava o protótipo do
   `MessagePort` em todos os quadros): a causa está provada nos testes do serviço de salas.

## O que falta

- A mesma soltura na queda no pacote local (`multiplayer-python/pacote/servidor_da_sala.py`), com o
  manifesto MP-53 regravado (decisão 4).
- O defeito do kernel nos turnos (lote B) segue com o lote D/decisão de corte.
