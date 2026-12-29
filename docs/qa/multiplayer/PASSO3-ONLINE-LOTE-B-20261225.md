# Passo 3 do Multiplayer, lote B: o online nos motores (25/12/2026)

Fecha o que a evidência permitiu do lote B do [aceite do passo 3](PASSO3-MOTORES-ACEITE-20261224.md):
o online em turnos e em ação, a reconexão online e o fim do direito com a tela aberta nos cinco
motores JavaScript (MP-34 a 38), e a reconexão online nos cinco motores Python (MP-39 a 43).
Branch `feat/multiplayer-passo3-online-20261225`, worktree `D:/sz-mp-passo3b-20261225`, sem push na
staging, sem PR, sem deploy. Fora do lote: física de campanha da MP-35 (lote C), Molda/água/terreno
no kernel (lote D) e aparelho real (MP-57).

## MP-34 a 38 · Online em ação, queda da borda e fim do direito com a tela aberta

Ensaio novo `packages/studio/e2e/multiplayer-editor-online-modes.spec.ts`
(`playwright.multiplayer-online-modes.config.ts`, job novo `multiplayer-online-modos`, Chromium,
Firefox com janela e WebKit com janela): duas pessoas da equipe, cada uma no editor de verdade, na
sala do serviço de salas real, pela borda real, com o kernel certificado. Para cada um dos cinco
motores (Jogo 2D, 2D Avançado, 3D, 3D Avançado e Mundo 3D), as regras do projeto em
`competitive-action`:

- as duas pessoas movem os próprios personagens na mesma partida (o kernel do servidor decide);
- a borda cai 15 s no meio da partida: as duas telas avisam ("A conexão caiu. Voltando para a
  sala…"), voltam a "Jogando online" nos MESMOS lugares, cada tela vê a outra pessoa conectada
  (`mp.isConnected`) e as duas voltam a andar;
- fim do direito com a tela aberta: quem abriu tira a outra pessoa da sala com a tela dela aberta. A
  partida dela acaba na hora (a tela sai), com "Você não pode mais jogar nesta sala."; na tela de quem
  ficou, a vaga fica vazia (`mp.isConnected` falso) e a partida segue (o personagem ainda anda).

Os 15 casos passaram em todas as runs do lote (`51826343806`, `51834381190`, `51844197852`, `51851854994` e `51860539040`).

### Correção: a recusa de direito antes do encerramento (multiplayer-client)

A sala tira a pessoa (expulsão, direito vencido, responsável que desaprova) ou acaba por direito do
autor mandando a recusa com o código (`SPACE_FORBIDDEN`, `ACCESS_ENDED`, `HOSTING_UNAVAILABLE`…) e
fechando a conexão como encerrada. O host do navegador via só o encerramento: quem foi tirada lia "A
sala foi encerrada." no editor, e no app Kids "A sala fechou · Quem abriu a sala encerrou a partida",
o que não era verdade. Agora `createHostSession` (`multiplayer-client/src/host.ts`) guarda a recusa de
direito da conexão (sem operação, código do conjunto de direito) e o encerramento que vem em seguida
acaba como `access-ended`. O fim pedido por quem hospeda (sem recusa) continua `ended`.

- Teste que falhava antes: `multiplayer-client/tests/host.test.ts::fim do direito com a tela aberta:
  a recusa da sala antes do encerramento acaba como direito perdido` (antes: `ended`).
- No app Kids, o fim por direito passa a "Você não está mais nesta sala." e, na escola, a pergunta
  "como acabou" segue dizendo que a escola tirou.

## MP-34 a 38 · Online em turnos

O mesmo ensaio, com as regras em `turn-based` (90 ticks por vez, a vez passa pelo servidor): as duas
telas mostram a mesma vez, alternando; quem abriu começa a segurar a seta parada no começo da vez da
outra pessoa e o personagem fica no lugar (o kernel recusa a entrada fora da vez); quando a vez volta,
o mesmo aperto anda. Os 15 casos de turnos passaram na run `51860539040` (Chromium, Firefox e WebKit), junto com os 15 de
ação: o job `multiplayer-online-modos` inteiro verde. A tela grava a vez e a posição a cada 50 ms e o
instante em que a seta foi apertada nela (a leitura fica na própria tela; nos motores 3D, cada
leitura pelo Playwright levava segundos e perdia a vez).

### Defeito do kernel encontrado (não corrigido aqui)

Na primeira versão do ensaio, quem segurava a seta na própria vez continuava andando durante toda a
vez da outra pessoa, na mesma velocidade (run `51826343806`, os 15 casos de turnos). Causa, no kernel
(`multiplayer-sim/native/src/rules.rs`, efeito `control`): o controle grava a velocidade na entidade e
a física a conserva; quando a vez passa, a entrada de quem perdeu a vez é recusada
(`session.rs::execute`, `current_player`), INCLUSIVE a soltura (eixos zero), então a velocidade antiga
fica. A correção é do kernel (zerar o controle de quem perde a vez em `turns::set`, ou aceitar a
soltura neutra de qualquer vaga) e muda o hash do kernel: lock de compatibilidade, manifesto do
lançamento (MP-53), `versao.json` do pacote local Python e o `adapter-support.json`. Isso é corte de
lançamento novo e fica para decisão. O ensaio de turnos prova o que é verdade hoje (fora da vez, a
seta não anda a partir do personagem parado) e diz o defeito no comentário.

## MP-39 a 43 · Reconexão online nos motores Python

**Não corrigida; o ensaio da queda saiu de novo dos specs.** O que a investigação provou, com o
diagnóstico que os ensaios ganharam neste lote (as mensagens que cada janela recebe da sala, os
pacotes da ponte dentro do quadro protegido, o último estado e as poses de cada quadro e onde cada
rótulo "Jogador N" foi desenhado; runs `51817413192`, `51826343806`, `51834381190`, `51844197852`,
`51851854994` e `51860539040`):

1. **A reconexão em si volta certa.** Depois da queda de 15 s, a sala manda às duas janelas os
   estados com as DUAS entidades de jogador, as mesmas gerações, vagas e épocas (nada sai e entra no
   kernel), e o quadro protegido de cada tela continua recebendo e confirmando esses estados até o
   fim do ensaio. Nenhum comando nativo, evento `failed` ou fim de execução aparece depois da volta.
2. **O que some é o personagem da área visível, pelo movimento da partida, não pela queda.** As
   poses no fim do ensaio se repetem de uma run para outra: no Turtle, Jogador 1 em x 66 e Jogador 2
   em x -2 (a câmera de cada tela segue o próprio personagem: o rótulo do outro é desenhado em
   x -2096 num canvas de 1280); no Pygame Zero, no pygame-ce e no Raylib 2D, Jogador 1 em x 36 e
   Jogador 2 em x 277 sem nenhuma tecla da outra pessoa; no Raylib 3D, o Jogador 2 em y -2776, caindo
   do chão. Por isso a falha é intermitente e depende de quanto tempo a partida já correu quando a
   checagem roda, e por isso "a tela de quem abriu perde a tartaruga da outra pessoa": é a que a
   checagem lê primeiro.
3. **O que falta descobrir**, e é a causa a corrigir: por que, nas regras desses ensaios Python, o
   Jogador 1 do Turtle continua andando depois de soltar a seta e o Jogador 2 dos motores de nave
   anda sozinho (ou cai) sem entrada. Os mesmos números nas runs indicam a física das regras
   compiladas (velocidade que fica, chão ou gravidade), e não a ponte; isso fica para o próximo lote,
   que precisa ler as regras compiladas do projeto da bancada e as poses antes da queda.

### Correção que a investigação achou no caminho: a soltura perdida na queda

A seta solta logo antes de a borda cair sai pelo socket que já morreu (o host só descobre a queda
depois) e nunca chega à sala; na volta, nada a mandava de novo, e o kernel seguiria aplicando a
direção antiga. Agora `createHostSession` guarda a última intenção de cada movimento (mandada ou não)
e, na volta, manda de novo uma vez, com o primeiro estado da conexão nova (a sequência continua
acima da confirmada). Vale para o editor, o app Kids, a escola e a bancada Python.

- Teste que falhava antes: `multiplayer-client/tests/host.test.ts::a última intenção de cada movimento
  volta à sala depois da queda…`. Os testes da queda e da suspensão da aba passaram a esperar a
  intenção reenviada na volta.
- Não foi a causa do item acima: com a correção, as poses do fim do ensaio seguiram as mesmas (run
  `51860539040`).

## Laboratório do Turtle: a pausa no WebKit (pedido do coordenador)

`python-multiplayer-lab.spec.ts:157` reprovava de forma intermitente no WebKit (run `51827155081`):
depois de Pausar, a tartaruga 1 da Tela 2 "andava" 10,6 px em 1,5 s com a seta apertada. Causa: a
referência era lida no instante em que o painel mostra a pausa, mas a Tela 2 ainda recebe os estados
que o kernel confirmou ANTES da pausa (as intenções da seta solta logo antes do clique) e desliza a
tartaruga até a última pose; no WebKit, com os quadros mais lentos, essa cauda passa de 1 px. A pausa
é imediata no kernel: a seta apertada durante a pausa não move nada. Correção no ensaio, na medida: a
referência é a tartaruga parada na tela (duas leituras iguais, sem nenhuma tecla); a tolerância e a
espera de 1,5 s com a seta apertada continuam as mesmas.

Prova: run `51834381190`, o caso nos três navegadores e, num passo temporário do CI, o mesmo caso no
WebKit cinco vezes (`--repeat-each=5`): todas verdes. O passo temporário saiu antes da entrega.

## Pendências do Python (item 3)

- **"Canal de arquivos Python encerrado" na troca de motor.** Causa lida no código, sem correção: o
  `bootResourceBroker` (anfitrião) responde `failed` com essa frase ao ser descartado; o
  `bootResourceReader` (quadro) rejeita todas as leituras pendentes com ela, e o carregador do
  Pyodide, que pede arquivos em paralelo, deixa uma delas sem quem espere (erro solto na página). A
  correção é no leitor do quadro (as leituras canceladas pelo dono não podem virar erro solto) e
  muda os artefatos da distribuição Python: o `planSha256` de `scripts/release/objectives-python-staging.json`
  e a release. Por ordem do coordenador, nenhum arquivo da release foi mexido; fica o impacto aqui.
- **Perda do WebGL no laboratório: "disposed" em vez da frase do Raylib.** Causa lida no código: a
  tela que perde o WebGL fecha a ponte (`release` com `disposed`) e emite o evento `failed` com a frase
  do renderizador por outro canal (o `MessagePort` do controlador); o laboratório
  (`labSession.ts::mountPythonAll`) reprova com o primeiro que chega, e o fechamento da ponte chega
  antes. A correção precisa ordenar os dois sinais (o motivo da tela vem do controlador) sem espera
  por tempo; não coube neste lote.

## Gerados e Core

- MP-53: o manifesto `multiplayer-sim/releases/1.0.0.json` regravado (o SDK do navegador mudou com
  o `host.ts`), aqui no Windows com o Bun 1.3.11 e o CPython 3.14.2 (o mesmo byte a byte do CI) e de
  novo depois de juntar a origin/staging; conferido nos três sistemas pelos jobs
  `multiplayer-pacote-local-*`.
- `adapter-support.json`: não mudou (nada de adaptador, ponte, camada, kernel ou regras).
- `check:pro-engine-copies`: confere (rodado aqui).
- Core: nada mudou.

## Decisões tomadas pela recomendação

1. **Fim do direito no host do navegador, não no painel.** A recusa de direito antes do encerramento
   vira `access-ended` no `multiplayer-client`: vale para o editor, o app Kids e a escola de uma vez.
2. **Turnos: provar o que é verdade e registrar o defeito do kernel.** Corrigir o kernel exige corte
   de lançamento (hash novo do kernel); o ensaio prova a recusa fora da vez a partir do personagem
   parado.
3. **Job próprio para os modos online** (`multiplayer-online-modos`, 75 min): o
   `multiplayer-online-browser` já usa os 75 minutos dele.
4. **A última intenção de movimento volta depois da queda, no host.** O reenvio é uma vez, com o primeiro
   estado da volta, e só da última intenção de cada ação (o último vale), nunca de ações.
5. **Os ensaios online Python rodam cada motor mesmo que outro reprove** (`if: !cancelled()` nos
   passos seguintes ao Turtle), para a falha de um não esconder os outros.

## Prova no CI

- `1c1dc96de2` (ref `qa/multiplayer-passo3b-20261225-g`, run `51860539040`): tudo verde, inclusive o
  `multiplayer-online-modos` (30 casos) e os três `multiplayer-pacote-local-*` (o manifesto MP-53
  regravado confere nos três sistemas), menos `multiplayer-online-browser` e
  `multiplayer-python-browser`, que reprovaram SÓ no ensaio da queda Python devolvido para o
  diagnóstico (saiu de novo no commit seguinte).
- Lab do Turtle no WebKit: run `51834381190` (três navegadores e cinco rodadas no WebKit).
- Versão final `7471ffd98e` (a origin/staging `71a8d9c589` juntada; ref
  `qa/multiplayer-passo3b-20261225-j`, run `51883331816`): verdes o `multiplayer-online-modos`
  (30 casos), o `multiplayer-online-browser`, o `multiplayer-python-browser`, o `ci-estudio`, o
  `ci-multiplayer`, o `ci-pacotes`, os quatro typecheck, os três `multiplayer-pacote-local-*` (o
  manifesto MP-53 confere) e os `studio-e2e-*`. O `ci-banco` reprovou num tempo-limite de 5 s do teste
  dos lembretes do curso e passou na nova tentativa. O `ci-demais` reprova pelo formato dos JSON de
  `art/aulas` (direção e receitas do Explorador), a mesma falha da origin/staging `602a32b56f` (run
  `51881809568`, job `160403421643`): nada deste lote. Versões intermediárias juntadas no meio de
  consertos da staging (`932fcd5e1c`, run `51880187958`) reprovaram em pacotes de fora do lote
  (catálogo, Pensa, imagem do Members) que a staging consertou depois.
