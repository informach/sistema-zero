# Passo 3 do Multiplayer, parte JavaScript, lote A (25/12/2026)

Fecha os quatro itens do lote A do [aceite do passo 3](PASSO3-MOTORES-ACEITE-20261224.md):
respawn no Jogo 2D (MP-34), `nextLevel`/`loadScene` durante a partida (MP-37), toque nos motores 3D
(MP-36 a 38) e a sugestão na recusa do mundo grande demais (MP-38). Branch
`feat/multiplayer-passo3-js-a-20261225`, worktree `D:/sz-mp-passo3js-20261225`, sem push na staging,
sem PR, sem deploy. Fora do lote: online em turnos/ação, reconexão e fim de direito (lote B),
física de campanha e `controller-parity` da MP-35 (lote C), Molda/água/terreno no kernel (lote D) e
todo o Python (já na staging pelo [passo 3 Python](PASSO3-PYTHON-20261224.md)).

## O que mudou, por MP

### MP-34 · Respawn no Jogo 2D (era b, agora a)

A implementação já existia: faltava a prova. O teste novo usa o kernel certificado, a ponte real e o
motor do Jogo 2D com o vínculo nativo: uma regra de tick devolve o herói 1 ao começo (`transform`,
efeito `teleport`) quando ele passa da linha. O sprite da criança ligado à vaga pula para a pose
nova, o efeito chega uma vez, nenhuma réplica a mais aparece, o sprite não é destruído, e a seta move
de novo o herói depois da volta.

- `packages/studio/src/official-extensions/multiplayer/adapters/game2dAuthoringSession.test.ts::respawn: o kernel devolve o herói ao começo e o sprite ligado pula junto, com os controles`

### MP-37 · `nextLevel`/`loadScene` durante a partida (era c, agora a)

- **`nextLevel`.** A próxima fase é do jogo de cada tela, como no jogo individual: tira do jogo os
  personagens locais e roda de novo "Quando começar uma fase", onde a criança faz o herói nascer e
  o liga à vaga. O teste prova, com o runtime real do Jogo 3D Avançado (variante Multiplayer), a
  porta nativa e a sala local com o kernel: o herói da fase 2 vira o jogador na pose confirmada, o
  da fase 1 não volta a ser ligado, a partida não recomeça (nenhum aviso `restart`) e as réplicas
  dos outros jogadores são as mesmas (mesmos handles). Nenhum código precisou mudar: o vínculo é da
  entidade que nasceu no motor, e o gancho `released` já encerra o vínculo da fase que sai.
  - `adapters/game3dAdvancedAuthoringSession.test.ts::a fase nova liga o herói novo à mesma vaga, sem recomeçar a partida`
- **`loadScene`/`sceneStart`.** O cenário do Molda não entra na partida enquanto o kernel não tem o
  terreno dele (lote D). O projeto que pede o cenário cai na variante com cenário do motor, que a
  prévia Multiplayer não aceita: a recusa vem antes das telas, com a frase própria ("Este projeto usa
  um cenário do Molda, que ainda não abre a partida com quatro jogadores. Seu projeto foi
  preservado."). O mesmo motor sem o cenário segue a preparação normal.
  - `preview/gameKit3DPrelude.test.ts` (novo).

### MP-38 · Sugestão na recusa do mundo grande demais (era b, agora a)

O compilador já punha o lugar e a sugestão na mensagem do diagnóstico, mas a tela mostrava outra
coisa: o laboratório caía em "As regras do Multiplayer têm um problema. Confira os blocos de regra." e
a sala online em `RULES_INVALID`, sem a sugestão. Agora:

- `isWorldBudgetRefusal(diagnostics)` (`multiplayer/compiler/index.ts`) reconhece o orçamento passado
  no mapa (`RULES_BUDGET_EXCEEDED` em `$.world…`).
- Laboratório: `LabProblem('world-budget', detalhe, { sugestao })`, frase "O mundo ficou grande demais
  para jogar junto. {sugestao} Seu projeto foi preservado.", com o lugar ("perto de x 80, z -160") e a
  sugestão de tirar obstáculos.
- Sala online: o servidor das regras (`server/savedProjectRules.ts`) devolve `hint: 'world-budget'`;
  o serviço de salas (`compiledRefusal`, também na publicação) recusa com `RULES_INVALID` e a dica; o
  BFF (`member-shell/src/lib/multiplayer-online.ts`), o playground e o painel (`labOnline.ts`) aceitam a
  dica; a frase é "O mundo tem coisas demais para jogar junto. Tire algumas árvores, casas ou objetos
  da parte mais cheia do mundo, ou use um mundo menor. Depois salve e abra a sala de novo. Seu
  projeto foi preservado." A aba "Jogar junto" da criança usa a mesma frase. A sala não manda
  coordenadas para a tela (só a dica, como as outras do Mundo 3D); o lugar exato aparece no
  laboratório.
- Testes: `compiler/world3d.test.ts::o limite do mapa recusa a publicação com lugar e sugestão`;
  `server/savedProjectRules.test.ts::MP-38: o mundo grande demais…` (servidor e laboratório);
  `multiplayer/tests/unit/saved-project-origin.test.ts::MP-38: o mundo grande demais recusa a sala com
  a dica…`; `member-shell/tests/multiplayer-online-adapter.test.ts`; `editorHost/labOnline.test.ts`.

### MP-36 a 38 · Toque nos motores 3D (era c, agora a no código; aparelho real continua d)

**O motor individual já tinha toque** (a premissa "o individual também não tem" não se confirmou no
código): o editor mostra o `VirtualGamepad` em aparelho de toque quando o projeto usa teclado
(`components/preview/PreviewIframe.tsx`, tipos `g3d:*`, `g3k:*`, `w3d:*` em `VirtualGamepad.tsx`); o
Mural mostra o controle do palco em tela de toque (`member-shell/.../creator/public-player.tsx` com
`describeProjectControls`, que lê `g3d:keyDown`, `g3k:keyDown`, `w3d:keyDown`); as atividades do Kids
mostram o direcional no 3D (`project-play-activity.tsx`); os kits do Jogo 3D têm botões próprios
(`kitControls`); e o Mundo 3D desenha o próprio joystick em `pointer: coarse` (`ensureJoystick`). Por
isso não criei outro direcional no jogo individual (seriam dois na tela).

O que faltava era a **partida**: no Multiplayer, as pontes 3D liam só o teclado da janela, e o
joystick do Mundo 3D mexia no jogador local, que a partida suspende. Agora, no desenho do Jogo 2D:

- `preview/engineTouchControls.ts` (novo): a superfície de toque de quem executa a partida, só em
  aparelho de toque e só enquanto a criança controla o personagem da própria vaga com a partida
  rodando (`onControlsActive` da apresentação nativa). Direcional de quatro setas, "Pular" quando as
  regras pedem o pulo e até cinco botões das ações sem argumento das regras (A a E), alvos de 60 px
  (o 2D usa 48), `touch-action: none`, captura do ponteiro, solta tudo na perda de foco e na troca de
  aba, nomes para o leitor de tela. Só intenções limitadas saem dela (nunca teclado sintético).
- `adapters/engineTouchInput.ts` (novo): o contrato comum. As três pontes (`game3dRuntimeBridge`,
  `game3dAdvancedRuntimeBridge`, `world3dRuntimeBridge`) pedem o desenho e traduzem cada toque pelo
  mesmo caminho do teclado (setas, pulo, botões na ordem das teclas); o dedo e a tecla seguram a
  direção separados (soltar um não solta o outro); na pausa de quem hospeda nada sai. No Mundo 3D o
  primeiro botão usa a ferramenta escolhida (como a tecla E).
- `preview/moduleEngineBootstrap.ts`: o início comum dos três motores cria a superfície, entrega a
  assinatura às pontes e liga a superfície pela sessão; `nativeReplicaSession.ts` passa o
  `onControlsActive` à apresentação nativa.
- Mundo 3D (`world-3d/runtime.ts`, `runtimeHost.ts`): enquanto a partida suspende o jogador da
  criança, o joystick e os botões de toque do jogo individual somem (a tela não fica com dois
  direcionais) e voltam quando a suspensão acaba. Fora da partida nada muda.
- Testes: `preview/engineTouchControls.test.ts` (alvos, só sob controle, sem toque não aparece,
  descarte); `game3dRuntimeBridge.test.ts::toque (MP-36)…`; `game3dAdvancedRuntimeBridge.test.ts::toque
  (MP-37)…`; `world3dRuntimeBridge.test.ts::toque (MP-38)` (ferramenta e botões) e `no tablet, o
  joystick do jogo individual some…`; E2E `e2e/multiplayer-editor-lab.spec.ts` › "toque nos motores
  3D" (os três motores com `hasTouch`, o direcional de 60 px move o herói pela partida).

## Arquivos gerados

Regerados aqui com o Bun 1.3.11 (a mesma versão do CI): `gen:multiplayer-bootstrap` (os três
bootstraps 3D; os dois 2D não mudaram), `gen:pro-engine-copies` (`core/src/studio/pro-3d-copies.generated.json`
e `modes/pro/multiplayerCopies.generated.json`) e, depois do merge da origin/staging,
`studio-runtime gen:validation-profile`. O `adapter-support.json` mudou nas nove entradas dos motores
3D (o hash das pontes entra na evidência): o CI (`adapter-support.test.ts`, run `51798546043`) apontou a
evidência nova e as nove entradas foram geradas aqui pelo mesmo harness (`verifyAdapter`, alvo
`browser`), conferindo byte a byte com o CI nas que ele mostrou; as entradas Python ficam como vieram
(nada do Python mudou).

## Decisões tomadas pela recomendação

1. **Core:** só o arquivo gerado `core/src/studio/pro-3d-copies.generated.json` mudou (as cópias do
   Pro acompanham o runtime do Mundo 3D e os bootstraps). Nenhum contrato do Core mudou; a dica
   `world-budget` vive no serviço de salas, no Estúdio e no BFF.
2. **Toque individual:** não criei um segundo direcional dentro dos motores 3D, porque o individual já
   tem o do editor, o do Mural, o das atividades, o dos kits e o joystick do Mundo 3D. O toque novo é
   o da partida, com a mesma lógica nos três motores.
3. **Dica sem coordenadas na sala online:** a recusa da sala leva só a dica (como `world-pending`,
   `world` e `page`); o lugar exato fica no laboratório e na mensagem do diagnóstico.
4. **Catraca do Mundo 3D:** +241 caracteres (com cenário) e +223 (sem cenário) para esconder o
   joystick individual na partida, com a justificativa ao lado do teto em
   `runtimePayloadBudget.test.ts`.
5. **`nextLevel` na partida:** a fase é de cada tela (como no individual), e o personagem da fase nova
   volta a ser o jogador quando a criança o liga em "Quando começar uma fase". A fase das regras do
   kernel (`phases`) continua sendo a única fase compartilhada.

## Testes locais (um arquivo por vez, Bun 1.3.11)

`game2dAuthoringSession.test.ts` (11/11), `game3dAdvancedAuthoringSession.test.ts` (3/3),
`gameKit3DPrelude.test.ts` (1/1), `savedProjectRules.test.ts -t "MP-38|água"` (2/2),
`compiler/world3d.test.ts` (7/7), `labOnline.test.ts` (26/26), `panelCopy.test.ts` (2/2),
`member-shell multiplayer-online-adapter.test.ts` (10/10), `multiplayer saved-project-origin.test.ts`
(19/19), `engineTouchControls.test.ts` (2/2), `game3dRuntimeBridge.test.ts -t "toque|teclado|pausa"`
(4/4), `game3dAdvancedRuntimeBridge.test.ts -t "toque|teclado|pausa"` (4/4),
`world3dRuntimeBridge.test.ts -t "toque|tablet|pausa de quem|suspenso"` (4/4),
`runtimePayloadBudget.test.ts` (8/8).

## CI

- `qa/multiplayer-passo3js-20261225-a` (`0bdf53fa48`, run `51795937803`): o typecheck achou o caminho
  errado do auxiliar de toque e um tipo no teste do Jogo 3D; run cancelado, ref apagada.
- `qa/multiplayer-passo3js-20261225-b` (`7b6dc25590`, run `51798546043`): `ci-estudio` pediu o
  `adapter-support.json` novo (acima). Duas falhas que não são deste lote:
  `multiplayer-pacote-local-windows-latest` ("Um dos quatro computadores saiu antes do teste de
  lotação."), a mesma falha do job na origin/staging `4a49213d86` (run `51793347617`, job
  `160119586309`); e `community-kids-e2e`, um `fetch failed` / `ETIMEDOUT` de rede ao baixar recurso
  externo (o job passou na mesma staging).
- Ref final: ver o relatório do lote (a última ref `-c` ou seguinte).
