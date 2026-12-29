# Etapa 3.1: Jogo 2D Avançado com vínculo nativo nas quatro telas (06/12/2026)

## A decisão

Em 06/12/2026, a dona escolheu **"Vínculo já em todos"**: nos quatro motores JavaScript que faltam
(2D Avançado, 3D, 3D Avançado e Mundo 3D), o personagem que a criança cria vira o jogador, como no
Jogo 2D. As réplicas desenhadas pela partida não bastam. Este lote faz isso no Jogo 2D Avançado
(`game-2d-advanced`, `window.SZGameKit`) e deixa a tabela pronta para os motores 3D.

- **Branch:** `feat/multiplayer-etapa3-motores-js-20261206`
- **Base:** `e4ce51a2f5` (staging local)
- **Integração:** nenhuma ainda. Sem push, sem PR.

## Commits

| Commit | Conteúdo |
| --- | --- |
| `5cf7a21807` | Porta nativa privada no motor. O runtime vira `composeGameKitEngineSource(nativeHost, hooks)`. A variante fica em `game-2d-advanced/multiplayerRuntime.ts`. O contrato está em `runtimeContract.ts`. |
| `74f95b8761` | Composição comum do vínculo (`adapters/nativeAuthoringPresentation.ts`), a sessão e o bootstrap do 2D Avançado, a fase privada na ponte de réplicas, a tabela da prévia (`preview/enginePreludes.ts`), o documento genérico e o gerador por motor. |
| `a717a79c1c` | Laboratório: `labSupport` segue a tabela; correção da escala da aparência; e2e. |
| `fac85ee7ae` | Controles de toque, os mesmos do Jogo 2D: ← e → andam, ↑ pula, A e B são os botões. |
| `b75b8de73d` | Correções da revisão (seção "Revisão"). |
| `edd402f1f8` | Declarações Pro regeneradas. O contrato da porta entra nelas, como o do Jogo 2D já entrava. |
| `d927ee503d` | Provas de gravação e revogação da prévia: usam Jogo 2D e Multiplayer, e um projeto sem motor é recusado sem chamar `prepare`. |
| `3d7dcf9cc7` | O laboratório espera a prévia do editor registrar a fábrica pronta (até 60 s, ou até encerrar), em vez de desistir com "carregando". |
| `2f9a4fc6e8` | Causa da falha intermitente da primeira tentativa (seção "A falha intermitente do laboratório"). |

## O que o motor ganhou (só na variante Multiplayer)

O motor individual conserva os bytes. O sha256 do texto do motor é `74425000…a7c4c` antes e depois
da mudança, e o do runtime compactado é `c66790b4…16270`. A prova durável fica em
`game-2d-advanced/__tests__/multiplayerHost.test.ts`: a variante é exatamente o individual mais os
seis ganchos e a porta, cada um presente uma vez. O módulo do motor individual não importa a porta;
quem passa os ganchos é a variante.

Os ganchos:

- personagem nascido por `createCharacter` nesta geração;
- personagem retirado da partida não é desenhado;
- três fases do quadro: `prepare` antes da simulação, `paint` no fim do passe de mundo, com a câmera,
  e `paintHud` depois do HUD do projeto.

A porta (`registerGameKit`) oferece:

- **`bind`**: a identidade vem de um WeakSet de nascimento por `createCharacter` neste documento,
  nunca de campos copiados. Recusa um objeto parecido, um personagem congelado e um vínculo repetido.
- **Pose confirmada guardada antes da apresentação:** `x`, `y`, `w`, `h`, `vx`, `vy` e `_angle` viram
  acessores. A física, `placeCharacter` e as escritas da criança são ignoradas, com um aviso só.
- **`follow`**: a câmera da participação, lida sobre `camera.x`, `camera.y`, `camera.on` e o mundo.
  Sem mundo definido, o mundo é o palco, e `keepOnScreen` e as bordas continuam valendo. Com o mundo
  do projeto, vale o mesmo limite de `updateCamera`. Ao soltar, volta a intenção do projeto.
- **`present`**: a fase privada do quadro. Um erro encerra só a apresentação.
- **Recomeço:** `reset`, `restartGame` e `runProject` encerram os vínculos da execução e soltam os
  personagens, que voltam a ser locais, visíveis e religáveis. No Jogo 2D Avançado os personagens
  sobrevivem ao recomeço sem fábrica; retirá-los os esconderia para sempre.
- **`dispose`**: libera tudo.

## A prévia e o laboratório

- **Escolha do motor:** `buildSavedMultiplayerDocument` (antes `buildSavedGame2dMultiplayerDocument`)
  escolhe a linha pelo motor principal. Um motor sem porta nativa é recusado antes de preparar a
  sala.
- **Empacotamento comum:** cada linha usa o mesmo empacotamento (`preview/enginePrelude.ts`). O prelúdio
  do Jogo 2D passou a ser uma linha da tabela, com as mesmas mensagens.
- **Gerador:** `gen:multiplayer-bootstrap` empacota um bootstrap por motor:
  - Jogo 2D: 449.003 caracteres, os mesmos bytes;
  - 2D Avançado: 445.868 caracteres;
  - teto: 450.000.
- **Ponte de réplicas do 2D Avançado:** com a fase privada, desenha as réplicas e o placar por ela, e
  não por `onDraw`/`onDrawHud`, que o `runProject` da criança apagaria.
- **Laboratório:** abre o Jogo 2D e o Jogo 2D Avançado. Os motores 3D continuam com a recusa e a frase
  da tela diz isso.
- **Correção encontrada no caminho (Etapa 2):** `labAppearance` usava o tamanho do colisor em
  unidades do kernel como px. Com isso, o personagem vinculado do Jogo 2D encolhia: o raio 0,4 dava
  0,8 px. Agora o tamanho é convertido na escala da ponte de cada motor: 12 px por unidade no Jogo 2D
  e 16 px no 2D Avançado.

## Provas

**Locais**, um arquivo por processo, todas verdes:

| Arquivo de teste | Testes |
| --- | --- |
| `game-2d-advanced/__tests__/multiplayerHost.test.ts` | 15 |
| `templateGuard` | 8 |
| `architecture` | 3 |
| `runtimePayload` | 2 |
| `adapters/nativeAuthoringPresentation.test.ts` | 7 |
| `adapters/game2dAdvancedRuntimeBridge.test.ts` | 15 |
| `components/preview/PreviewIframe.save.test.tsx` | 18 |
| `runtime/javascript/multiplayerDocument.test.ts` | 3: Jogo 2D, 2D Avançado e a recusa do Jogo 3D |
| `editorHost/labInputs.test.ts` | 6 |
| `labSession` | 14 |
| `state/projectSourceKey.test.ts` | 1 |
| `labCompile` | 4 |
| `preview/game2dPrelude.test.ts` | 3 |

Biome sem achados nos arquivos mexidos. `gen-multiplayer-bootstrap --check` confirmou o Jogo 2D
igual antes de gerar o 2D Avançado.

**e2e** (`e2e/multiplayer-editor-lab.spec.ts`, nos três navegadores): o projeto do 2D Avançado abre
as quatro telas e `mp.bindPlayer` funciona nas quatro. Uma escrita local em `heroi.x` não move o
personagem, e o teclado o move pela partida.

**CI**, na variante de QA, com dois desvios:

- o passo dos pacotes tem `continue-on-error`;
- `TYPECHECK_RESULT: success`, para a suíte do Estúdio não ser pulada pela falha de outra frente.

Os commits de orquestração ficam só nas refs `qa/`.

| Run | SHA da branch | Resultado |
| --- | --- | --- |
| `47699212406` (ref `-a`) | `a717a79c1c` | Cancelada por mim para rodar já com as correções da revisão. |
| `47700150925` (ref `-b`) | `b75b8de73d` | e2e verdes nos três navegadores, os dois testes do laboratório de primeira. Falhou `check:pro-runtime-declarations` (corrigido em `edd402f1f8`). |
| `47704064528` (ref `-c`) | `edd402f1f8` | e2e verdes nos três navegadores, de primeira. A suíte do Estúdio reprovou `PreviewIframe.save.test.tsx`: a recusa do motor agora vem antes de `prepare` (corrigido em `d927ee503d`). |
| `47712558114` (ref `-d`), anterior à correção | `d927ee503d` | Passaram a suíte do Estúdio inteira, gerados, lint (sem erros) e o typecheck do Estúdio. WebKit, chromium-1 e chromium-3 verdes. Firefox e chromium-2 foram cancelados pelo limite de tempo do job num runner lento; os dois testes do laboratório tinham falhado a primeira tentativa por 90 s e passado na nova. Repetidos: Firefox verde, os testes do laboratório de primeira (9,5 s e 7,0 s). chromium-2: ver abaixo. |

| `47728203191` (ref `-e`) | `3d7dcf9cc7` | Firefox: o teste do 2D Avançado esperou os 60 s e falhou na primeira tentativa; passou na nova. Levou ao diagnóstico abaixo. |
| `47744687920` (ref `-f`) | `2f9a4fc6e8` | **Verde, salvo `typecheck-0` (Members, outra frente):** a suíte do Estúdio, gerados, lint, o typecheck do Estúdio e os e2e dos três navegadores. Os três testes do laboratório passaram de primeira em Chromium, Firefox e WebKit. |
| `47744773218` (ref `qa/multiplayer-lab-diag-3`) | `2f9a4fc6e8` | Sem nova tentativa (`--retries=0`), duas cópias da suíte inteira do Firefox e duas do shard 2/3 do Chromium. O laboratório passou de primeira nas quatro (12 de 12). A única falha foi `multiplayer-adapter-game3d-advanced` numa cópia do Chromium: é a bancada do adaptador, que este lote não toca, e já tinha falhado na rodada `-b`. |

- **Falha que não é desta frente:** o único job vermelho em todas as rodadas é `typecheck-0`, por
  `@sistemazero/members` em `tests/db/live-workspace.repository.test.ts(142,43)`. A falha já está
  na base `e4ce51a2f5` e é de outra frente.
- **Flaky, todos fora do Multiplayer do laboratório:** `pro-light-runtime` (Firefox),
  `reload-flush` (WebKit) e `multiplayer-adapter-game3d-advanced` (Chromium, só na rodada `-b`).

## Revisão

Revisão por agente (`code-review`, nível alto) sobre `e4ce51a2f5..a717a79c1c`. Achados e destino:

| Achado | Severidade | Destino |
| --- | --- | --- |
| `camera.on` virava verdadeiro com o mundo em 0: `keepOnScreen` levava os outros personagens para (0,0). | importante | Corrigido em `b75b8de73d`, com teste. |
| `runProject` e o recomeço sem fábrica retiravam o personagem: ele sumia e não religava. | importante | Corrigido em `b75b8de73d`, com teste. |
| Sem controles de toque no tablet. | importante | Corrigido em `fac85ee7ae`, com teste da ponte. |
| Projeto com cenário do Pinta caía com uma frase enganosa. | importante | Corrigido em `b75b8de73d`: a recusa diz que o cenário ainda não abre a partida. |
| A câmera acompanhada ignorava as bordas do mundo. | nit | Corrigido em `b75b8de73d`, com teste. |
| O aviso aparece com escritas do motor (gravidade, `keepOnScreen`). | nit | Mantido. Essas escritas vêm dos blocos que a própria criança aplica ao personagem a cada quadro: é o caso que o aviso orienta. O comportamento é igual ao do Jogo 2D. |
| A aparência ausente lançava um erro de outro tipo. | nit | Corrigido em `b75b8de73d`: `PresentationError`, como no Jogo 2D. |

## A falha intermitente do laboratório

Nas rodadas `-d` e `-e`, a primeira tentativa de um teste do laboratório às vezes terminava em
"O jogo ainda está carregando" (Jogo 2D e 2D Avançado). A nova tentativa, num navegador novo,
passava.

O diagnóstico só de QA (`qa/multiplayer-lab-diag-1` e `-2`) registrou cada motivo de `loading`. A
causa apareceu numa cópia do Firefox:

`[lab-diag] live {"aborted":false,"lifetime":false,"preparation":false,"current":false}`

A preparação comparava o projeto da store pela **identidade do objeto**. A gravação que antecede a
partida troca esse objeto (a data muda) sem mudar o que roda, e a preparação desistia.

Correção (`2f9a4fc6e8`): a partida só fica velha quando mudam as fontes ou o projeto aberto. A chave
das fontes do laboratório foi para `state/projectSourceKey.ts`, com teste. A prova sem nova
tentativa está na tabela acima.

A espera pela fábrica pronta (`3d7dcf9cc7`) cobre outro caminho real de `loading`: os materiais da
prévia ainda carregando logo depois de abrir o projeto. Ela não era a causa observada e continua
coberta pelos testes da sessão.

## Limites deste lote

- **Mapa 2D:** como no Jogo 2D, a prévia Multiplayer só aceita o motor sem o cenário do mapa 2D.
  Um projeto que usa uma cena do Pinta é recusado com uma frase própria.
- **Orçamento do bootstrap:** o empacotado do 2D Avançado tem 449.521 caracteres, para um teto de
  450.000 (o do Jogo 2D tem 449.003). O próximo motor que crescer o bootstrap comum precisa de
  medição e decisão.
- **Campanha:** a física de campanha compilada no kernel (MP-35) não entra aqui. O personagem
  vinculado segue a pose do kernel, e a física local é ignorada.
- **Origem:** a extensão continua oculta e só para admin. Nada aqui libera o catálogo nem vale como
  homologação online.

## Como os motores 3D entram

1. **Motor:** a mesma composição com ganchos vazios e uma porta privada:
   - `bind`, que recebe o objeto nativo nascido nesta geração e devolve `apply/release/retire`;
   - `follow`, `present`, `reset` e `dispose`;
   - tudo na variante Multiplayer, com a prova de bytes do individual.
2. **Sessão:** usar `createNativeAuthoringPresentation`, passando o motor, a ponte de réplicas que já
   existe (MP-36 a MP-38) e a função `pose(view)` do motor (posição, quaternion e escala).
3. **Bootstrap e prelúdio:** um `<motor>Bootstrap.ts` com o seu `register<Motor>`, uma linha em
   `ENGINES` do gerador e um `<motor>Prelude.ts` com a sua `MultiplayerPreviewEngine`.
4. **Laboratório:** uma linha em `LOADERS` (`preview/enginePreludes.ts`) e outra em `LAB_UNITS`
   (`editorHost/labInputs.ts`).
