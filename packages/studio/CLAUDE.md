# @sistemazero/studio

## A análise Python e o "Atualizando os blocos…" da Ponte (30/12/2026)

Recibo: `docs/qa/multiplayer/PONTE-E-PUBLICACOES-20261230.md`. O que não pode regredir:

- **`AbortError` do `createPythonAnalysisController` quer dizer "o SEU pedido não vale mais"**
  (pedido mais novo, `current()` falso, troca do dono, `dispose`). Quem pede ignora esse erro: o
  `refresh` do `PythonBlocklyEditor` fica em "Atualizando os blocos a partir do código…" até a
  análise nova, a gravação dos blocos fica em "Aplicando…". Nunca repasse um `AbortError` que veio
  de FORA com o pedido ainda valendo.
- **O ambiente contextual descarta a autorização mais velha com `AbortError`** ("O contexto do
  projeto mudou.", `runtime/contextEnvironmentCore.ts`) quando outra mais nova do mesmo ambiente (a
  execução da prévia, outra análise) chega antes. O controlador refaz o pedido com o mesmo dono
  (até 3 vezes; depois recusa com o motivo). O ambiente encerrado (`signal` abortado) recusa com o
  motivo dele ou "O ambiente Python deste editor foi encerrado. Reabra o Estúdio para continuar.".
- Na troca do dono (projeto, manifesto, ambiente, vez de escrever) quem pede é REMONTADO: o efeito
  do `PythonBlocklyEditor` depende do ambiente e da vez de escrever, e o `PythonClassicMode`
  desmonta o editor quando o `runtime` ou as extensões mudam. Mudou essa dependência, confira.
- Testes: `python/language/controller.cancellation.test.ts` (a Ponte simulada, com o ambiente de
  aula de verdade). O happy-dom não monta o Blockly (`FocusManager` do Blockly 12 quebra no
  `addEventListener`): a prova no editor é o e2e `e2e-python-editor/extension-removal.spec.ts`.

## A remoção de extensão e o retrato da autoridade (31/12/2026)

Recibo: `docs/qa/multiplayer/PONTE-CI-E-CUSTO-20261231.md`. O retrato `environment.authority`
segue o ÚLTIMO recibo instalado, e as capacidades dependem da operação: o recibo de uma execução
traz `execute`, `pause`, `publish` e `python-repl`; o de uma análise só `edit`, `export-source` e
`assist` (`members/src/domain/studio/runtime-policy.ts`). Por isso o retrato troca a cada análise
depois de uma execução, de propósito (quem assina vê a execução instalada,
`runtime/lessonEnvironment.test.ts`).

- **Quem pergunta "a autorização mudou?" durante uma operação de edição compara
  `studioRuntimeEditingAuthorityKey` (`runtime/authority.ts`), nunca o retrato inteiro.** O painel
  "Extensões Python" (dependência do efeito, a conferência do controlador e o `assertCurrent`) e o
  `changePythonExtension` comparavam o retrato: a análise da própria remoção instalava um recibo sem
  `execute` e o painel cancelava a operação CALADO (o botão "Remover" não fazia nada). Visto no Pro
  (o programa pronto para rodar deixa o recibo de execução por último) e, numa rodada, no Clássico
  com a prévia rodando (diagnóstico do run 52964038473).
- Teste: `python/extensions/operations.test.ts` ("the removal analysis receipt without execution
  capabilities…"); o caso Pro do `extension-removal.spec.ts` (parte 2 do `studio-e2e-chromium`).
- O `extension-removal.spec.ts` roda no CI desde 31/12 (Chrome e Edge do runner, servidor de provas
  `experiments/studio-python-runtime/server.ts` e o Pyodide da revisão vindo do `ci-sandbox`). Os
  outros specs de `e2e-python-editor` ainda não rodam em nenhum workflow automático.

## MP-38 e MP-44: o cenário do Molda no Mundo 3D e o Mundo 3D do Pro (29/12/2026)

Recibo: `docs/qa/multiplayer/MP-38-44-MUNDO-MOLDA-PRO-20261229.md`. O que não pode regredir:

- **O Mundo 3D com cenário do Molda abre a partida.** `MOLDA_SCENE_ENGINES` tem os três motores 3D.
  O compilador lê o cenário ANTES da foto (cenário ausente ou grande demais não chama o ambiente
  aprovado) e, no Mundo 3D, as peças do leitor (`moldaScenePieces`) viram o CHÃO DO MAPA
  (`terreno-<hash>`/`map-chao-…`, `compileSceneMap` em `world-3d/multiplayerSceneMap.ts`, carregado
  sob demanda pelo `multiplayerMap.ts`: no mesmo grafo, ele e o módulo do cenário passavam o teto do
  pacote que abre o modo Ponte, `initialBundleBudget.test.ts`), nunca os
  corpos `cenario-molda-`: a apresentação e a ponte de réplicas só conhecem os prefixos do mapa.
  Sem as paredes dos limites (com o cenário o motor não prende a pessoa). A foto confere que o
  mundo abriu O MESMO cenário (`scenes`, os `loadScene` anotados pela medida) e leva o chão do motor
  no centro, nas fogueiras e nas pontas de cada ponte no instante da chamada (`ground1/ground2`).
  `terrainCheck` sai das amostras da foto (as telas conferem o mundo por elas).
- **A água e a queda do cenário** (`world-3d/multiplayerSceneWater.ts`) são a regra do
  `importedSafety` (`runtimeScene.ts`): 1,2 m abaixo do nível (mar em todo lugar, lago/represa pela
  paridade das bordas do `pontoNoPoligono` e fora das ilhas, rio pelos triângulos da lâmina) ou
  100 m abaixo do `limiteInferior`, de volta à última fogueira tocada ou ao último lugar seco e
  apoiado (campos `agua-seguro-x/y/z`; "apoiado" = encostado no chão do mapa). Os campos são
  públicos (decidem o `transform`); as bordas vão em pedaços de 8 por expressão (profundidade 16).
  `lerColisaoDaCena` devolve também `aguas`, `limiteInferior` (com o campo, como o MundoDoTeste do
  jogo) e as `laminas` dos rios (`prepararConsultaDaAgua(...).superficie`, calculadas no leitor: o
  Core dos cenários no grafo do Estúdio puxava a consulta da água para o pacote do modo Ponte); o
  Worker do editor (`moldaScene.worker.ts`) PRECISA repassar os três (sem eles o hash da sala e o do
  laboratório divergem; `savedProjectRules.test.ts` confere).
- **Variantes Multiplayer do Mundo 3D:** a sem o cenário e a completa (`''`), no Clássico e, desde
  31/12/2026, no Pro (`world3DMultiplayerRuntimeFor` na tabela das cópias: a cópia `completo` do
  código com `loadScene` é qualificada). O Mundo 3D do Pro com o cenário monta o jogo e a foto pelo
  compilador (a execução leve não leva o cenário; `multiplayerBuildWorldMolda.test.ts`).
- **O Mundo 3D do Pro abre as quatro telas e a sala** (sem `pro-world`). A foto do mundo sai da
  ÁRVORE do Pro (`buildProWorldCapture`, `modes/pro/multiplayerBuild.ts`): a cópia do Multiplayer
  vira o `mp` local sem partida (`PRO_WORLD_CAPTURE_SDK`) e os scripts da foto rodam logo depois do
  módulo do motor conferido: na execução leve, em TEXTO no documento (`afterEngine`; o studio-runtime
  confere o nonce no texto do documento: nunca os ponha dentro do mapa de módulos em JSON); no
  compilador (o do editor e o Vite do studio-runtime), num módulo próprio
  (`PRO_WORLD_CAPTURE_PATH`, `src/converted/sz-world-photo.js`) logo depois da tag do módulo da cópia
  do motor, que fica INTACTA (`hosted`, 31/12/2026). Nunca ponha os scripts dentro da cópia: ela sai
  da tabela da plataforma e, com mais de 256 mil caracteres, o compilador a recusa como arquivo do
  autor grande demais. O laboratório pede com `worldCapture: true` e o quadro escondido abre
  `srcdoc` ou `src`.
- **Execução leve do Mundo 3D do Pro** (só ele; os outros 3D do Pro seguem no compilador): o
  `three` e `three/addons/` OFICIAIS da mesma versão do `package.json` (`PRO_WORLD_OFFICIAL_*`,
  com a origem na CSP), o script.js com `defer` como o mesmo texto num script comum na vez do adiado
  (`deferredScripts`) e os materiais pelo `sz-assets.js` da plataforma (sem região do Pinta e sem
  cenário). Sem DOM (o serviço de salas), o `index.html` é lido pelo parse5 (`lightProHtml.ts`) e o
  documento sai igual ao do navegador (`multiplayerBuildWorld.test.ts`). O que a execução leve não
  monta (bibliotecas além do `three`) vai ao serviço de salas como a ÁRVORE do Pro da foto
  (`buildWorld3dCaptureDocument` devolve `proBuild`, o JSON em texto no contrato do `/v1/build`, com
  os materiais do `buildProAssetBundle`), e o studio-runtime a compila com o Vite no contêiner da
  foto (31/12/2026). Só a região do Pinta (os materiais regionais passam pela admissão do BFF) volta
  com a dica `pro-host`.
- **O jogo Pro na página da SALA vem sempre do compilador** (`roomProRuntime`, `hostedOnly`;
  31/12/2026). A execução leve monta módulos em `blob:`, e a CSP estrita das páginas da sala
  (`/sala` e `/jogar/<id>/sala` do Kids, do Família e da Escola, herdada pelo quadro `srcdoc`) os
  recusa: a convidada ficava sem o jogo ("mp is not defined"). No editor (`/estudio/pro`, com
  `blob:`) a execução leve continua. Teste: `roomPlayer/roomProRuntime.test.ts`.
- Testes: `adapters/world3dMoldaSceneParity.test.ts` (o runtime REAL do Mundo 3D com o cenário,
  1 cm), `adapters/world3dSceneWaterKernel.test.ts`, `compiler/moldaScene.test.ts`,
  `server/savedProjectRules.test.ts`, `runtime/javascript/multiplayerDocument.test.ts`,
  `modes/pro/multiplayerBuildWorld.test.ts`, `multiplayer/tests/unit/world3d-map.test.ts`; e2e
  `e2e/multiplayer-editor-lab-pro.spec.ts` (o Mundo 3D do Pro nos três navegadores, `@webgl`).

## MP-44 e MP-50: a ponte do Pro com o host (28/12/2026)

Recibo: `docs/qa/multiplayer/MP-44-50-PRO-PONTE-20261228.md`. O que não pode regredir:

- **O jogo da partida do Pro é uma PROJEÇÃO da árvore, nunca gravada** (`modes/pro/multiplayerBuild.ts`).
  A cópia do motor vira o carregador da partida (o bootstrap oficial `*Bootstrap.generated.json` e a
  variante com a porta nativa, `multiplayerRuntimeFor` da linha do motor) e a cópia do Multiplayer
  fica vazia. Num motor clássico (2D) o carregador roda o início, o motor e o `finish` num script só,
  no lugar da cópia; num motor em módulo (3D) o início fica no topo do módulo do motor. A árvore da
  criança nunca muda. Só existe com o descritor das cópias (`multiplayerDescriptor.ts`).
- **Um build por revisão; os dados da vaga no NOME do quadro.** O mesmo build serve às quatro telas
  e a quem entra na sala; cada participação vai em `iframe.name` (`sz-multiplayer-pro:1:<json>`,
  `proMultiplayerFrameName`), que o carregador lê e apaga na primeira linha. Por isso o mesmo build
  vale como documento (`srcdoc`, execução leve no navegador) e como artefato do studio-runtime
  (`src`). `PreviewDocumentResult.frame` e `loadGameIntoFrame` (`editorHost/frameSource.ts`) levam
  isso às telas do laboratório e da sala. Quadro sempre `sandbox="allow-scripts"`.
- **A regra da página** (`proMultiplayerPageProblem`, a do Clássico): nada da criança roda antes de o
  motor entregar a porta. Os arquivos de apoio (`sz-input.js`, `sz-audio.js`, `sz-font.js`) só são
  plataforma se forem os que a conversão escreve hoje. Recusa: `pro-page`.
- **Montagem:** a execução leve (`planLightProBuild` com a projeção) monta o 2D sem bibliotecas no
  navegador; o resto vai ao compilador do editor (`StudioProRuntimeAdapter`). Sem compilador e sem
  execução leve (todo 3D importa o `three`): `pro-host`. O carregador entra fora do orçamento do autor
  pelo sha256: `STUDIO_PRO_MULTIPLAYER_LOADERS` do Core
  (`core/src/studio/pro-multiplayer-loaders.generated.json`, gerado por `gen:pro-engine-copies`,
  acumula). Mudou um motor, o bootstrap ou o Multiplayer: rode `gen:pro-engine-copies` e implante
  o studio-runtime (ele lê a tabela do Core).
- **Onde entra:** a prévia do Pro registra a fábrica do documento da partida
  (`useProMultiplayerDocument`, a regra do Rodar antes); a gaveta do Pro tem a aba "Quatro jogadores"
  / "Jogar junto" (`ProDock`, a mesma regra de `classicDockTabs.ts`); `labSupport` aceita o Pro com o
  descritor (`pro` = cópias que não dão o descritor; o Mundo 3D do Pro entra desde a MP-44, acima);
  o laboratório, o compilador do servidor (`savedProjectRules`) e a sala usam o
  descritor das cópias (`labJavaScriptDescriptor`). A sala online monta o Pro com
  `buildSavedProMultiplayerDocument` (`editorHost/proDocument.ts`): no editor, com o compilador do
  editor; nas páginas da sala (`createRoomPlayer`, `createRoomHost`, `PublicationRoomSection`), com a
  rota `…/salas/:id/jogo-pro` do app (`proGame`), em que o BFF lê o jogo DA SALA com o lugar de quem
  pede, projeta de novo (nunca confia na projeção do navegador) e compila no studio-runtime
  (`member-shell/src/server/multiplayer-room-pro.ts`); a página confere a impressão da revisão
  projetada (`proMultiplayerRevision`).
- **Retirar o Multiplayer com código manual** (`extensions/multiplayerAbsence.ts`, baixado só no
  clique): a análise semântica (Babel e parse5, nunca busca de texto) prova que nada usa `mp` ou
  `SZMultiplayer`; ambiguidade (objeto global como valor, `eval`, `Function`, `with`, `setTimeout`
  com texto, HTML montado com código, fonte que não lê) recusa com o lugar. A declaração do gerador
  (`SZMultiplayer.attachRun(__szProjectRunContext)`) e as cópias da plataforma conferidas não contam.
  A prova libera só o objeto exato do projeto lido (`recordMultiplayerAbsence`, WeakSet em
  `multiplayerReferences.ts`). Com código à frente dos blocos, a retirada não gera o código de novo.
- **O Jogo 3D do Pro com o cenário do Molda** entra na partida: a tabela das cópias qualifica as
  quatro variantes do Jogo 3D, e o carregador do cenário que a conversão escreve
  (`src/converted/sz-ext/molda-cenarios.js`) é da plataforma só pelo sha256 da tabela
  (`proSceneLoader.ts`; o compilador, a regra da página e a prova de ausência o pulam). Nunca
  importe o módulo das cenas no grafo do compilador (`compiler/browser-graph.test.ts`).
- **Ensaio no navegador:** `?multiplayer-lab=1&pro-local=1` no playground abre o Pro sem o
  WebContainer (o `npm install` dele gravava o `package-lock.json` no projeto no meio da partida,
  e o laboratório parava com "O projeto mudou").
- Testes: `modes/pro/multiplayerBuild.test.ts`, `multiplayerBuildMolda.test.ts`, `extensions/multiplayerAbsence.test.ts`,
  `editorHost/labInputs.test.ts`, `server/savedProjectRules.test.ts`, `member-shell/tests/multiplayer-room-pro.test.ts`;
  e2e `e2e/multiplayer-editor-lab-pro.spec.ts` (Chromium, Firefox e WebKit).

## MP-37: o cenário do Molda no Jogo 3D Avançado (28/12/2026)

Recibo: `docs/qa/multiplayer/MP-37-MOLDA-20261228.md`. O que não pode regredir:

- **O Avançado com cenário abre a partida pelo caminho do Jogo 3D.** `MOLDA_SCENE_ENGINES`
  (`multiplayer/moldaScene.ts`) tem `game-3d` e `game-3d-advanced`: o compilador lê a colisão do
  `loadScene` (`SZGameKit3D.loadScene("…")`, o primeiro texto da chamada) com o mesmo leitor
  (`readMoldaSceneCollision`; no editor, o Worker) e põe os corpos `cenario-molda-<hash>-<n>`
  depois das regras da criança. O mesmo cenário dá as MESMAS peças nos dois motores. O Mundo 3D entrou na
  MP-38 (29/12/2026, seção acima), com as peças no chão do mapa.
- **Duas variantes Multiplayer do runtime** (`game-3d-advanced/multiplayerRuntime.ts`,
  `GAME_KIT_3D_MULTIPLAYER_VARIANTS`): a sem o cenário (a de antes) e a completa (`''`). A aba
  Investigar continua fora. O documento da partida já levava o transporte das cenas para qualquer
  motor (MP-36). A réplica do cenário não tem peça na ponte do Avançado (a forma vazia de
  `game3dReplicaShapes`); quem desenha o cenário é o próprio jogo.
- **O Pro do Avançado continua sem o cenário:** a tabela das cópias usa
  `gameKit3DMultiplayerRuntimeWithoutSceneFor` (`modes/pro/proEngineCopies.ts`). O Jogo 3D do Pro
  passou a levar o cenário na MP-50 (o carregador do cenário conferido pela tabela, seção acima);
  qualificar o Avançado do mesmo jeito pede a mesma prova (compilação Pro com o cenário).
- **Paridade:** `adapters/game3dAdvancedMoldaSceneParity.test.ts` mede o kernel contra o cenário que
  o runtime REAL do Avançado instalou (`colisoes`, o mesmo do `fisica.apoio`/`fisica.resolve` dele),
  com as sondas comuns (`adapters/__fixtures__/moldaSceneProbes.ts`). 1 cm, decidido antes.

## MP-36 e MP-38: o cenário do Molda e a ponte no kernel (28/12/2026)

Recibo: `docs/qa/multiplayer/MP-36-38-MOLDA-KERNEL-20261228.md`. O que não pode regredir:

- **A malha é do kernel e do Core.** O asset `packed-trimesh` (vértices em milímetros inteiros num
  texto, índices noutro; `core/src/multiplayer/packed-trimesh.ts` e `collision_assets.rs`) só vale
  em corpo PARADO, sem sensor nem controle. Teto por asset: 8.192 vértices e 8.192 triângulos;
  custo 256 + 32 por vértice + 96 por triângulo no orçamento de 1 MiB de geometria (medido no
  checkpoint em `multiplayer-sim/tests/trimesh.test.ts`). Os limites são aditivos: `limitsVersion`
  continua 1.
- **No Jogo 3D o cenário do Molda entra na partida** (`multiplayer/moldaScene.ts`): o compilador
  lê a cena do projeto pelo MESMO caminho do jogo individual (`lerColisaoDaCena`, subpath
  `@sistemazero/molda-cenarios-motor/colisao`: os arquivos de colisão e o `MundoDoTeste`), com o
  leitor entregue como serviço (`readMoldaSceneCollision`, `moldaSceneReader.ts`): direto no serviço
  de salas e num Web Worker no editor (`editorHost/moldaScene.worker.ts`). ⚠️ Nunca importe o leitor
  no grafo do editor, nem por `import()`: o motor dos cenários leva o `fflate` inteiro para o pacote
  que abre o modo Blocos (`initialBundleBudget.test.ts`). Sem o leitor, o cenário é recusado. Põe os
  triângulos em malhas e o relevo em campo em placas de heightfield (placa com buraco vai como
  malha). As definições têm o prefixo `cenario-molda-` (`moldaSceneIds.ts`, sem o índice do Core):
  a réplica delas não tem peça; quem desenha o cenário é o jogo, com o módulo das cenas no documento
  da partida (`runtime/javascript/multiplayerDocument.ts` leva o transporte das cenas; as quatro
  variantes do runtime abrem a partida, `GAME_3D_MULTIPLAYER_VARIANTS`). Um `loadScene` só, com o
  nome fixo; o que não cabe é recusado com o quadro mais carregado e o que mudar no Molda. Mudou o
  caminho da colisão da cena, o kernel ou as peças: rode `adapters/moldaSceneParity.test.ts`
  (1 cm, decidido antes). No Mundo 3D o cenário entra desde a MP-38 (seção do topo; no Jogo 3D Avançado
  ele entra desde a MP-37, acima).
- **A ponte do Mundo 3D é malha** (`world-3d/multiplayerBridge.ts`): a faixa em 64 trechos e as
  meias-luas das pontas, com as alturas das pontas no chão da foto. Sobre a água ou não, ela entra
  no mapa (`map-ponte-…`); a recusa `MAP_BRIDGE_WATER` saiu. Diferença declarada: no motor o
  tabuleiro só conta para quem está a menos de 80 cm abaixo dele; no kernel ele é sólido.
  `adapters/world3dBridgeParity.test.ts` confere a conta contra o motor real e o kernel a 1 cm.

## MP-31: a troca de motor do Multiplayer (26/12/2026)

Recibo: `docs/qa/multiplayer/MP-31-TROCA-DE-MOTOR-20261226.md`. O que não pode regredir:

- **O registro acompanha o motor que a loja pôs, nunca em silêncio.** Quem troca o motor é a loja de
  extensões (tirar um motor e pôr outro, com o aviso de blocos em uso). O registro Multiplayer do
  formato 3 (`project.multiplayer`) só muda de motor por `planMultiplayerEngineSwitch`
  (`core/multiplayerEngineSwitch.ts`, carregado sob demanda) ou pela ação do store
  `switchMultiplayerEngine()`. `multiplayerConfiguration` RECUSA trocar o motor (só muda o mínimo de
  jogadores ou a versão do mesmo motor). O código da criança nunca é tocado pela troca.
- **Pares:** mesma linguagem e mesma dimensão (Jogo 2D ↔ Jogo 2D Avançado; Jogo 3D, Jogo 3D Avançado e
  Mundo 3D; Turtle, Pygame Zero, pygame-ce e Raylib 2D). O resto é recusado com o lugar ("na
  configuração da partida em 🧩 Meus moldes") e o que trocar, terminando em "Nada mudou.".
  Só a versão do mesmo motor mudar também passa pela troca: nada sai e os nomes do próprio motor ficam.
- **Mapa explícito e estável (registro versão 2):** `engineSwitch.ids` leva cada id da cópia anterior
  (peças, objetos, ações, valores, objetivos, fases, equipes, formas e as quatro vagas) ao MESMO id;
  `engineSwitch.removed` lista o que era do motor antigo (prefixos `aventura-`/`map-` do Jogo 2D
  Avançado; `terreno-`/`map-`/`agua-` do Mundo 3D). Com algo removido, a cópia das regras sai (era
  daquele motor; a próxima conferência faz a do novo). Um id da criança com prefixo que o motor NOVO
  guarda é recusado com a peça e "Troque esse nome". `assertMultiplayerRecord` confere que o mapa
  cobre exatamente os ids da cópia anterior e os da cópia atual, sem renomear (o mapa da versão 1
  é identidade: um motor que renomeie precisa de mapa novo e da migração do código).
- **Desfazer:** `engineSwitch.previous` é a cópia EXATA do registro anterior (o backup antes de
  migrar). Pôr o motor anterior de volta devolve essa cópia byte a byte, com o manifesto. Um passo só:
  o anterior guardado nunca guarda o anterior dele. Uma configuração nova ou uma compilação nova
  (`compiledMultiplayerRecord`) gravam a versão 1 e encerram a troca.
- **Versões:** registro sem troca continua versão 1, byte a byte igual (impressão do conteúdo igual).
  Versão 3 ou mais é formato futuro ("atualize a página"), também dentro do anterior guardado.
- Testes: `src/core/multiplayer-engine-switch.test.ts` (compilação real), com o caso de só a versão mudar, e
  `src/state/multiplayerEngineSwitchFlows.test.ts` (store, IndexedDB, arquivo levado); Core:
  `core/tests/studio-project-multiplayer.test.ts`.

## Passo 3, lote D: o chão e a água do Mundo 3D no kernel, o Molda recusado com o lugar (26/12/2026)

Recibo: `docs/qa/multiplayer/PASSO3-MOLDA-AGUA-LOTE-D-20261225.md`. O que não pode regredir:

- **O chão do kernel é a grade em que o motor anda.** O script da foto (`world3dCapture.ts`) mede a
  grade pelo `groundHeight` público (`world-3d/multiplayerField.ts`) e embrulha `campfire`/`bridge`
  antes do código da criança; o motor individual não muda. Sem `field` na foto, o mapa é recusado
  (falha fechada): foto de teste feita à mão precisa da grade (`__tests__/world3dMap.ts`).
- **Grade de 64 (ou divisor): o mapa de sempre**, mesmos bytes e hash (fixados em
  `multiplayerLoteD.test.ts`). Outra grade: placas `packed-heightfield` (`multiplayerTerrain.ts`),
  com `rows` = amostras em z e `columns` = amostras em x (as amostras vão coluna por coluna); trocar os
  dois numa placa não quadrada põe o chão no lugar errado. Mudou o mapa ou o kernel: rode
  `world3dTerrainParity.test.ts` (1 cm, decidido antes; hoje < 1 mm).
- **A água é a regra do jogo individual a pé** (`multiplayerWater.ts`): só entra quando o chão desce
  mais de 1,1 m abaixo dela; o campo da fogueira é público (decide um `transform`). A ponte sobre a
  água entra como malha desde a MP-38 (acima).
- **O cenário do Molda é recusado na compilação** (`$.scene`, `isMoldaSceneRefusal`,
  `LabProblem('scene')`) com o bloco, o lugar e o que trocar, no Mundo 3D (no Jogo 3D ele entra
  desde a MP-36 e no Jogo 3D Avançado desde a MP-37, acima).

## Passo 3, lote C: a aventura do Jogo 2D Avançado na partida (25/12/2026)

Recibo: `docs/qa/multiplayer/PASSO3-FISICA-LOTE-C-20261225.md`. O que não pode regredir:

- **A aventura é regra do kernel.** `multiplayer/adapters/game2dAdvancedCampaign.ts`
  (`withCampaignStages`) junta às regras o que os blocos de aventura declaram (lidos como literais
  no nível principal por `compiler/lower-js.ts`); recusa com fase, lugar e sugestão o que não cabe
  (`isCampaignRefusal`, `LabProblem('campaign')`). Os nomes e o desenho do mundo (fases a 600 tiles,
  `campaignStageOfX`) moram em `game2dAdvancedCampaignIds.ts`, SEM o índice do Core: a ponte vai ao
  editor.
- **As peças da campanha entram na partida** (MP-35, 27/12, recibo
  `docs/qa/multiplayer/MP-35-PECAS-20261227.md`): água, escada, plataforma de passar por baixo,
  bloco de prêmio, poder e tijolo (com poder), e o buffer, o corte e o correr do pulo. A água, a
  escada, a plataforma fina e os espinhos são ZONAS (`tile-water`, `tile-ladder`, `tile-one-way`,
  `tile-zone`, prefixos em `CAMPAIGN_ZONE_PREFIXES`); o bloco de prêmio (e o tijolo, só com poder)
  é um bloco sólido por peça, tirado pela cabeçada; a forma do herói (`forma`, `protegido-ate`)
  segue `hurtHeroForm` sem vidas. O andar da aventura é `(x, y, correr, segurando, pulo)`: a ponte
  usa as teclas da campanha (cima nas setas e W, pular no espaço e no X, correr no Shift e no Z),
  manda o pulo SEGURADO como contínuo e o aperto como pulso. A tela tira do cenário o bloco que a
  partida tirou (`campaign.setTile` da porta nativa). Os gatilhos também entram (pela porta nativa
  `campaign.emit`).
- **Os inimigos entram na partida** (MP-35, parte 2, 28/12, recibo
  `docs/qa/multiplayer/MP-35-PARTE2-20261228.md`): terrestre, com espinhos, casco, voador e
  guardião são definições `aventura-inimigo`, `-espinhoso`, `-casco`, `-voador` e `-guardiao`
  (`CAMPAIGN_ENEMY_DEFINITIONS`) com os controles do kernel `tile-walker`, `tile-spiky`,
  `tile-shell`, `tile-flyer` e `tile-boss` (`multiplayer-sim/native/src/tiles2d.rs`), que andam
  como `proStepCampaignEntity`/`proGroundEntity` e resolvem a pisada (9 px), o quique (180 px/s) e
  o dano NO PASSO. O estado de cada um são os campos dele (`velocidade`, `direcao`, `no-chao`,
  `casco`, `graca`, `alcance`, `origem-x/y`, `vida`, `vida-inicial`): o kernel lê no `sync` e
  escreve no `read`; o derrotado sai do mundo (despawn do kernel). Só os inimigos da fase da
  partida existem: `enter` tira todos e põe os da fase nova (`proLoadStage`), e o `maxInstances`
  de cada tipo é o maior número dele numa fase. A saída `requiresBoss` olha o global
  `aventura-guardiao-vivo`, refeito só no tick em que um herói encosta nela (cada escrita de um
  valor público é um aviso às telas), e, com guardião vivo, põe o herói antes dela. A régua tick a tick é `tests/multiplayer/controller-parity-inimigos.test.ts`
  (dez trechos, o herói e cada inimigo a 1 px). Não mude o compilador sem rodar ela.
- **Os avisos da campanha ao projeto chegam na partida** (MP-35, fim, 30/12, recibo
  `docs/qa/multiplayer/MP-35-FIM-20261230.md`): coleta, bloco, ponto de retorno, fase, fim,
  guardião e saída bloqueada, além dos gatilhos. As regras escrevem `aventura-avisos` com
  `campaignNotice(tipo, detalhe)` (`tipo + 8 × detalhe`; o detalhe de um personagem é
  `fase × 128 + posição na lista da fase`, o do bloco é a posição entre os blocos que a cabeçada
  tira, o da fase é `fase × 4 + motivo`) no tick em que a partida decide; a ponte manda cada número
  à porta nativa (`campaign.notify`), que acha o personagem, o bloco ou a fase pelas fases do
  próprio motor e chama os ouvintes com os dados da campanha. Moedas, gemas, poderes, blocos e o
  guardião levam o número no campo `aviso`; o ponto de retorno avisa uma vez por entrada na fase
  (`tocado`, zerado em `enter`). O guardião sai do mundo no passo do kernel: a ponte guarda o
  número da réplica que sai (`defeatNotice`) e avisa quando o efeito `despawn` confirma a saída
  NA FASE MOSTRADA (a troca de fase também tira os inimigos e não avisa). Mudou a ordem das fases,
  dos personagens ou dos blocos no compilador: mude a porta junto (`multiplayerHost.test.ts`
  confere a leitura de cada número).
- **A física é a da campanha, medida.** O herói da aventura é um corpo de peças
  (`tile-platformer`, lote C2 de 26/12, `multiplayer-sim/native/src/tiles2d.rs`): o kernel o
  resolve contra as caixas paradas com o MESMO resolvedor de peças da campanha (60 Hz, sonda de
  1 px, varredura em meias células, coiote) e, desde as peças (27/12), faz o pulo DENTRO do passo,
  depois da gravidade, como a campanha: o impulso é o dela, J = v
  (`campaignKernelPhysics().adventureHero`). Correr, água, nado, escada, corte e buffer são
  constantes do `tiles2d.rs` (px / 16); `game2dAdvancedPhysics.test.ts` confere o texto contra
  `CAMPAIGN_PHYSICS`. O `hero` (J = v + g·(1/60 + 1/240)/2, Rapier a
  240 Hz) segue só para o herói dinâmico das regras da MP-35. Mudou `campaignPhysics.ts`,
  `runtime.ts` (colisão de peças) ou o kernel: rode `game2dAdvancedPhysics.test.ts` e
  `tests/multiplayer/controller-parity.test.ts`.
- **`controller-parity` no harness** (Jogo 2D Avançado, três modos): os quinze trechos (controle,
  com corte, buffer e correr; contato: pouso, borda, quina; a carona na plataforma móvel; e as
  peças: água, escada, plataforma fina e bloco de prêmio, com as moedas iguais nas duas pontas) a
  1 px em todo tick. A vez dos turnos dura 180 ticks no roteiro (o trecho mais longo cabe nela). A campanha
  anda o tick de abertura da sala (dois passos sem tecla) como o kernel; sem isso as duas pontas
  ficam um tick fora de fase. Entra na evidência do `adapter-support.json`. O motor individual NÃO
  muda para isso: quem reproduz a campanha é o kernel. O trecho `plataforma-movel` (tipo
  `carona`) mede o herói EM RELAÇÃO à plataforma: o caminho dela é diferença declarada
  (`CAMPAIGN_KERNEL_DIFFERENCES`: seno na campanha, vai e volta constante no kernel).
- **A plataforma móvel da campanha segura quem está em cima** (27/12, recibo
  `docs/qa/jogo2d-avancado-plataforma-movel-20261227.md`). O contato de `proStepCampaignEntity`
  (`runtime/campaign.ts`) põe o pé no TOPO (`y = topo − h`), como as peças sólidas resolvem.
  Antes ele só zerava `vy` e levava o deslocamento: a gravidade de cada passo (g·dt² ≈ 0,14 px)
  se acumulava, o pé saía da faixa de 4 px e o herói caía através da tábua ~1 s depois do pouso.
  Não alargue a faixa nem empurre o herói fora do contato: `campaignMovingPlatform.test.ts` mede
  o pé no topo quadro a quadro por 4 s.
- **A fase é do kernel.** A porta nativa (`runtime/multiplayerHost.ts`, só a variante Multiplayer)
  tem `campaign.show(index)`: a aventura local para e a tela desenha o cenário da fase confirmada;
  a ponte põe cada réplica na fase dela (`campaignPhase`, chamado antes das réplicas). O motor
  individual conserva os bytes.

## Passo 3 Python do Multiplayer: harness comum, adapter-support.json e a criança põe o Multiplayer (24/12/2026)

Recibo: `docs/qa/multiplayer/PASSO3-PYTHON-20261224.md`. O que não pode regredir:

- **O harness comum roda os dez motores.** `tests/multiplayer/adapter-harness.ts` registra os cinco
  adaptadores Python (`OFFICIAL_ADAPTERS`) e o ambiente deles mora em `pythonHarness.ts`: as regras da
  família (as mesmas do JavaScript) em `sz.rules.*` no `main.py`, compiladas pelo compilador real com o
  analisador em CPython 3.14.2 (`pythonFamily.ts`), e as telas de `pythonPresentation.ts`: o
  renderizador REAL com a camada da partida (o do Pygame Zero hospeda pygame-ce e Raylib; o do Turtle,
  o Turtle), a ponte real e o jogo da criança. O que a tela mostra é lido da camada
  (`presentation.inspect()`), nunca do que o adaptador pediu. A camada recebe os lotes numa
  microtarefa: o `Match` espera `settle()` antes de inspecionar (`present` e `detach` são assíncronos).
  As vagas pares jogam numa janela maior (resolução, MP-42). O Turtle e o Raylib 3D não mostram o giro
  do kernel (`rotationPresented: false`): o Turtle mostra o rumo do caminho; a camada do Raylib 3D é um
  marcador de frente para a câmera. O canvas de prova do Pygame Zero e o do Turtle trocam o
  `getContext` da janela: só um fica instalado (`installCanvas`), e os motores JavaScript rodam antes.
- **Cenário `valores` e a checagem `action-values`.** A família ganhou a ação `escolher` (argumento
  `choice`) e o campo público `escolha` do herói. A opção que não existe é recusada na borda
  (`INVALID_INPUT`); a moeda numa geração que ela não tem e o herói no lugar de uma moeda, pelo kernel
  (`RULES_INVALID`); a cor válida chega a todas as telas.
- **`adapter-support.json` é GERADO** (`src/official-extensions/multiplayer/adapter-support.json`):
  `bun run --cwd packages/studio gen:adapter-support` (com `STUDIO_MULTIPLAYER_PYTHON` no CPython
  3.14.2) roda o harness nos dez motores × três modos e guarda o SHA-256 de cada evidência aprovada e os
  hashes dos artefatos. Mudou adaptador, ponte, runtime/camada do motor, kernel, regras da família ou o
  resultado de um cenário: regenere; `tests/multiplayer/adapter-support.test.ts` reprova no CI e a
  mensagem traz a entrada calculada. O catálogo só expõe o homologado: `labSupport` (laboratório e sala)
  só abre motor com os três modos no arquivo; um manifesto de outra versão falha fechado (nenhum motor
  abre) e o gerador não o sobrescreve.
- **A criança põe o Multiplayer no Python** pelo painel de extensões, com o MESMO portão do JavaScript
  (`useStudioMultiplayerLab` ou `useStudioMultiplayerChild`); numa aula ou biblioteca, só com o
  Multiplayer na lista de ferramentas da tarefa (`allowExtensions`). A aba "Jogar junto" aparece
  depois de instalar. Blocos do Multiplayer ganhos num curso não abrem sozinhos a criação livre
  (`opensPythonCreation` em `python/course-unlocks.ts` e `hasStudioLanguageAchievement`).
- **Ensaios Python no CI** (job `multiplayer-python-browser`): autoria, laboratório do Turtle (três
  navegadores), bancadas do Turtle e do Pygame Zero, `python-pygame-lab.spec.ts` (quatro telas, sem
  rede e sem vaga, troca de motor sem quadros nem memória para trás; a bancada troca o motor por
  `labBench.switchEngine`) e o Raylib no WebKit, com a perda do WebGL no laboratório.

## MP-52: o Zappy no jogo com Multiplayer (24/12/2026)

Recibo: `docs/qa/multiplayer/MP-52-ZAPPY-20261224.md`. O que não pode regredir:

- **Uma fonte de fatos.** `official-extensions/multiplayer/ai.ts` tem os fatos gerais (sala, jogador,
  autor, quem abre a sala, 3 salas, 4 pessoas, o que é da sala e da tela, onde cada bloco mora, os
  três jeitos de jogar, prévia × sala, o que não existe) e as frases das telas que o Zappy repete.
  Ele entra no pacote do editor: nada de importar catálogo, blocos ou exemplos ali.
- **A seção de cada motor** (`multiplayer/knowledge.ts`, só no servidor, exportada por
  `@sistemazero/studio/server-knowledge`): `getMultiplayerKnowledge({engineId, language, mode,
  capabilities})` junta os fatos, onde o motor roda (`MULTIPLAYER_ENGINE_SUPPORT`, conferido contra
  `labSupport`, a recusa da cópia web do Python e o aviso da prévia), a ordem de aprender
  (`MULTIPLAYER_PROGRESSION`: as cinco famílias da paleta, na ordem, e "Misturar") e os jeitos de
  jogar dos exemplos da MP-51, sem nome de exemplo. Blocos só os oficiais da paleta E da paleta de
  quem pergunta (`allowedBlockIds`); o Pro não recebe bloco.
- **Segurança sem o modelo** (`studio/tutorSafetyMultiplayer.ts`, reexportado por `tutorSafety.ts`):
  `multiplayerTutorSafetyDecision` decide por critério (quem, o quê, para quê), nunca por frase:
  passar por cima de quem cuida (qualquer projeto), rede fora da sala e chat ou dado pessoal (só com o
  Multiplayer). Só regex literal e funções puras, para o editor descartar o que não usa.
- **Texto da criança:** "a sala", "Regras da sala", "só as regras" (escopo do valor); nunca
  "servidor" nem "pais" nas dicas, seções e manual (o `knowledge.test.ts` confere JS e Python).
- Testes: `multiplayer/knowledge.test.ts` e `tests/multiplayer/tutor-safety.test.ts` (o caso do plano,
  19 pedidos hostis e 12 legítimos parecidos).

## MP-51: a tela de cada exemplo e o pacote local (29/12/2026)

Recibo: `docs/qa/multiplayer/MP-51-E2E-E-NATIVO-20261229.md`. O que não pode regredir:

- **"O que a sala confirmou"** (`editorHost/LabRoomState.tsx`, no laboratório da equipe): fechado,
  não desenha nada; aberto, uma linha por tela (passo, vez ou fim, valores, equipes e metas) e o
  mesmo estado em `data-lab-room-state` (JSON do `RoomSnapshot`: `stats` e o `confirmed.publicState`
  de cada vista). Os e2e dos exemplos leem esse atributo; não mude a forma sem mudar
  `e2e-runtime/fixtures/multiplayer-reference-examples/sala.ts`.
- **e2e da tela de cada exemplo:** `e2e-runtime/multiplayer-reference-examples.spec.ts` (os 17
  JavaScript no playground, `playwright.multiplayer-reference-examples.config.ts`) e
  `e2e-runtime/python-multiplayer-reference-examples.spec.ts` (os 16 Python na bancada do "Baixar
  o código" com `laboratorio: true`, que liga `multiplayerLab` e `showExamples`). O plano de cada
  exemplo sai do catálogo (`scripts/multiplayer/exemplos-de-referencia.ts`, também usado pelo
  pacote local). Job `multiplayer-exemplos` (três navegadores em duas partes) e
  `multiplayer-exemplos-nativo` (os zips Python baixados, nos três sistemas).
- **O personagem ligado, nos 33.** A tela só manda as setas para o objeto que o programa liga
  (`sz.bind_player`/`mp.bindPlayer`) e pede (`sz.use_player_controls`/`mp.usePlayerControls`); o
  pacote local também (`Partida._controles`). Os exemplos Python criam um objeto do motor por
  jogador quando a partida começa (`pyCharacter` em `programs.ts`); os JavaScript, no "Para cada
  jogador" do começo do programa (`jsCharacters`; no Jogo 3D Avançado, quando o jogo entra em
  "jogando", com um molde por cor, e o menu passa direto para o jogo, porque `spawn` só vale
  jogando; o Jogo 2D Avançado começa em "jogando", senão o motor não anda). O Mundo 3D tem uma
  pessoa a pé só (`person` é sempre a mesma): o exemplo liga só a de quem joga, e ligar a mesma
  pessoa a outro jogador falha com "já tem um vínculo". O `requiredBlocks` exige `bind_player`,
  `my_player` e `use_player_controls` nas duas linguagens, e `for_each_player` fora do Mundo 3D.
- **Jogo 2D Avançado visto de cima** (`game2dAdvancedControls`): além de `(x, pular)` (plataforma)
  e da aventura, o andar `(x: -1..1, y: -1..1)` vira `topDown`: setas e WASD nos dois eixos, sem
  pulo. Antes a ponte ignorava esse andar e nada andava.
- **O Espaço é botão do controle no Jogo 2D e no Python** (`GAME_2D_BUTTON_KEYS`,
  `LAB_PYTHON_ACTION_KEYS`): com os controles ligados, ele manda a primeira ação sem valores das
  regras. Os exemplos desses motores não pedem marcar nem pegar a bandeira no programa
  (`SPACE_SENDS_FIRST_BUTTON`), senão cada aperto viraria dois pedidos (o e2e viu uma marca do
  Turtle virar duas no Firefox). O teste "o Espaço que já é botão do controle" amarra a lista às
  teclas reais. O Pygame Zero usa o
  desenho `jogador` da galeria (Bolhas que se Dividem), que vai em `project.assets` e que a seção
  acrescenta ao projeto antes de trocar o `main.py` (`addAsset`).
- **Um pedido por aperto.** O kernel confere `expectedRevision` e TODO comando processado (aceito
  ou recusado) sobe a revisão: dois pedidos da mesma tela no mesmo quadro, o segundo é recusado
  como velho. Os híbridos pediam os três baús num laço e só o primeiro valia (achado da execução
  nativa); agora cada baú tem a sua tecla (1, 2, 3, também `Digit1..3` no Jogo 3D), com os baús em
  fila da esquerda para a direita. Não volte a pedir em laço num exemplo.

## MP-51: os 33 projetos de referência do Multiplayer (24/12/2026)

Recibo: `docs/qa/multiplayer/MP-51-REFERENCIAS-20261224.md`; guia da equipe:
`docs/estudio-evolucao/multiplayer/guia-pedagogico.md`. O que não pode regredir:

- **Um catálogo só** (`src/examples/multiplayer/catalog.ts`): dez motores × cooperação, turnos e
  ação, mais três híbridos (Jogo 2D, Jogo 3D, Pygame Zero). `referenceExamples` e
  `hybridReferenceExamples` são recortes do mesmo array. As regras saem dos arquétipos de
  `rules.ts` e viram código pelos construtores do contrato (`source.ts`: `mp.rules.setShared`,
  `sz.rules.declare_winner`...); a parte da tela sai de `programs.ts`, só com APIs que os exemplos
  oficiais de cada motor já usam e sem arte nova.
- **Prova:** `tests/multiplayer/reference-examples.test.ts` (o teste do plano) roda cada exemplo
  pelo executor `reference-examples.ts`: abre no editor (Ponte no JavaScript; analisador CPython
  3.14.2 e blocos no Python), compila pelo compilador da MP-08 e confere as regras byte a byte com
  o catálogo, joga na sala local do laboratório com o kernel qualificado (4 pessoas; turnos e
  híbridos também com 2) e passa pelos alvos (Pro e cópia web no JS; cópia web recusada e pacote
  local no Python). Mudou um arquétipo, um texto ou um motor: rode o arquivo (sandbox desligado) e
  `bun run gen:multiplayer-examples` (o índice leve do servidor e os dados do editor, conferidos no
  CI por `check:multiplayer-examples`).
- **Só a equipe vê:** a seção "Exemplos de referência" mora na aba "Quatro jogadores"
  (`multiplayerLab`) e ainda pede `useStudioExamplesVisible` (`ReferenceExamplesSection.tsx`, `lazy`
  no painel). ⚠️ Ela baixa SÓ `examples/multiplayer/__gen_editorData.ts` (gerado, sem import) e a
  entrada que a galeria já usa (`projects/projectFromIR`). Importar sob demanda a Ponte, o gerador ou
  os blocos daqui reprovou o `initialBundleBudget` (BlocksMode com 23 arquivos, teto 20): import
  dinâmico de um módulo que o modo já carrega vira um pedaço próprio.
- Texto da tela da criança: "a sala", "a sua vez", sem "servidor" nem "pais" (o teste confere).

## O Estúdio nas peças do design system, do Construtor ao Realizador (25/12/2026)

As telas são as dos canvases das faixas ("Editores"). Quem manda é `usePecasDoKids()`: ligado (community-kids,
playground com `?faixa=`), o Estúdio usa `@sistemazero/ui/kids`; desligado (Admin, Família, testes), o desenho de
sempre. A barra do alto é a `BarraDaFaixa` nas sete faixas (`useBarraDoKids()`: Faísca e Explorador sempre, as outras
no Kids). Na Faísca ela leva o Desfazer com a palavra, e "Mais opções" só existe quando algo não coube; dentro
da aula em tela cheia ela recebe os botões da aula. O miolo (palco claro, mesa, gaveta de baixo) segue
`useTelaDoKids()`: Explorador sempre, do Construtor em diante só no Kids; a Faísca tem o palco dela.

**Antes de desenhar algo, procure aqui.** Nenhuma tela do Estúdio monta botão, campo, aviso ou espera à mão:

| Para | Use |
|---|---|
| Botão | `Button` (`ui-internal`): `variant` diz o papel, `icone` só aparece no Kids e tira o emoji do texto |
| Janela | `Modal` e `ConfirmDialog`; `kids={{ largura }}` escolhe a medida; o X fecha, então `closeLabel` só vale fora do Kids |
| Pé da janela | `PeDaJanela` (no Kids o principal vem primeiro) e `BotaoDeDesistir` ("Agora não") |
| Escrever, escolher numa lista, marcar | `CampoDaJanela`, `ListaDaJanela`, `CaixinhaDaJanela` |
| Coisas guardadas, uma por linha | `LinhasDaJanela` e `LinhaDaJanela` |
| Nota e falha numa janela | `NotaDaJanela` |
| Parte pequena abrindo | `Abrindo`; área inteira é `EditorSkeleton` ou `EsperaDoEstudio` |
| Recado curto em cima de uma área | `AvisoDaArea`; a área que não abriu é `EstudioNaoAbriu` |
| Problema do jogo ou do código | `layout/CartaoDeProblema` |
| Abas da gaveta de baixo | `layout/AbasDaGaveta`, com o conteúdo de `classicDockTabs` ou do `ProDock` |
| Partes em tela menor (Blocos e Jogo; no Pro do celular, Arquivos, Código, Jogo e Saída) | `AbasDaTela`, por `TabStrip daTela` ou direto |
| Alto do jogo e Rodar/Parar | `preview/CabecalhoDoJogo`; mostrar ou esconder o jogo é `useLadoDoJogo` |
| Desenho do tipo de arquivo | `code/LadrilhoDoArquivo` |
| Materiais do projeto | `assets/tabs/common` (`CartaoDoMaterial`, `GradeDosMateriais`, `AcaoDoMaterial`) |
| Galerias de trazer | `assets/pecasDaGaleria` (procurar, cartão, "abrindo, não abriu, vazia", revisão do Molda) e `trazer/TrazerPecas` |
| Extensão ou exemplo em "Mais blocos" | `extensions/CartaoDoConjunto` |

- **CSS:** `styles/kids.css` (barra, jogo, painéis), `gavetas.css` (Blockly), `codigo.css` (Monaco), `pro.css` (Estúdio
  de código) e `janelas.css`. As quatro últimas ficam fora de `@layer`: o CSS que o Blockly injeta e as utilitárias
  venceriam. Toda regra que muda uma tela de outros apps começa em `[data-sz-kids]`.
- **Gavetas:** `blockly/drawerCategory.ts` desenha a linha da coluna, `titledFlyout.ts` abre espaço para o título e
  `blocks/AltoDaGaveta.tsx` escreve o nome e o "Fechar a gaveta". Os nomes das gavetas não mudam: os cursos gravados
  falam deles.
- **Painel do Zappy:** no Kids abre no lugar do jogo (`lugarDoPainel` do `Shell`, por portal), e não por cima.
- **Textos:** `core/i18n/shared` é só o que a LISTA de projetos usa; o do editor mora em `editor` e o do código em
  `pro`. Chave do editor em `shared` reprova `initialBundleBudget.test.ts` (120.000 bytes comprimidos).
- ⚠️ No playground, os blocos Python, o Pro rodando e a imagem do Zappy não existem: fotografe até "Preparando".

## O Estúdio do Explorador no design system (25/12/2026)

É a página 7c do canvas do Explorador. Vale no Estúdio livre e no bloco de aula, com as peças de
`@sistemazero/ui/kids`. O jogo escuro continua só na Faísca.
- **Barra:** `layout/topbar/BarraDaFaixa.tsx` sobre a peça `BarraDoEditor`; a `Topbar` guarda o que cada botão
  faz. Sem espaço, os botões entram em "Mais opções": abaixo de 896px Versões, Apoios e a ajuda; abaixo de 640px,
  também Desfazer e Refazer (`layoutBreakpoints.ts`). "Mais opções" e a ajuda abrem no lugar do jogo.
- **Mesa:** Achar os blocos, Aumentar, Diminuir e Lixeira são botões de verdade (`BotoesDaMesa`), fora do SVG. Os
  controles do Blockly ficam escondidos. A lixeira é `[data-sz-lixeira]`: roteiro e teste procuram por ela, e não
  por `.blocklyTrash`, que continua nas outras faixas.
- **Jogo:** `.sz-jogo` em `styles/kids.css`. O selo é `[data-sz-selo-do-jogo]`; o lembrete é o `.sz-lembrete`;
  Personagens e Cenários estão em `ArrumacaoExplorador.tsx`, com as ações escritas ao lado do título. Quando falta
  altura, quem diminui é a cena.
- **Recados por cima do jogo:** `AvisoDaPrevia` (travou, preparando, não abriu) e `ProStageState` (parou). No Kids
  usam a peça `AvisoNoPalco`; no admin e na Família, o cartão de sempre.
- **Primeiros passos** (`FirstStepsTour`): dois balões, um ao lado das gavetas e outro ao lado do jogo.
- **Na aula**, a atividade põe Recomeçar, Reduzir e Enviar na barra pelo `useStudioHostChrome().actions`; depois do
  envio, "Compartilhar" chama `StudioHandle.openShare()`, só quando a aula deixa compartilhar.
- ⚠️ O playground só fica igual ao app com `?faixa=explorador`, que liga o `PecasDoKids`, o `data-band` e a régua.
- ⚠️ O "Começar" pulsa sem parar: no Playwright, toque no ponto da tela (`page.mouse.click`).

## MP-50: a cópia exportada de um jogo com Multiplayer (24/12/2026)

Recibo: `docs/qa/multiplayer/MP-50-EXPORT-WEB-20261224.md`. O que não pode regredir:

- **A cópia nunca fala com o servidor das salas.** "Baixar para publicar" e "Baixar o código" (clássico
  e Pro) trocam, SÓ na cópia, o runtime do Multiplayer da plataforma (`runtime.ts`) pelo runtime da
  cópia (`official-extensions/multiplayer/exportCopy.ts`): mesmo contrato (`SZMultiplayer.attachRun`,
  `mp` que o aluno não troca), `mp.*` para com o aviso, aviso fixo fora do código do jogo, e nada de
  `fetch`/socket/XHR/`EventSource`/beacon nem escuta de `message`. Sem bilhete, sala, convite,
  segredo ou endereço da borda no pacote.
- **O botão abre só o player oficial da publicação** (`https://<origem oficial>/jogar/<id>`, lançador em
  `multiplayer-client/src/export-launcher.ts`, quatro origens fixas). A origem vem do app em que o
  Estúdio está aberto (`platformOrigin` = `window.location.origin`, passado pelo `ExportDialog` e pela
  `Topbar`) e só vale se for oficial; o id é o link do Mural do projeto. A janela nova perde o `opener`
  (e os apps têm COOP `same-origin`): nenhum canal volta para a cópia. Quem decide se joga é a
  plataforma, na hora (MP-26). Janela bloqueada mostra o endereço para abrir à mão.
- **A fonte fica como está.** O mapa clássico recebe a cópia por `options.multiplayer` (a conversão
  para o Pro recusa a opção: ela precisa da cópia da plataforma, que a MP-44 confere pelo hash). No
  Pro, só a cópia INTACTA da plataforma é trocada (`applyProMultiplayerExport`); uma cópia alterada
  pelo aluno vai como está, com aviso, e o projeto não muda. `sz-multiplayer/manifesto.json` leva o
  registro conferido (motor, mínimo, `rulesHash`, manifesto da compilação) e o player; o PWA o conhece.
- **Python:** a cópia web com Multiplayer é RECUSADA (`PYTHON_MULTIPLAYER_EXPORT_REFUSAL`, botão
  desligado no diálogo): o executor do ambiente Python recusa o Multiplayer sem a ponte da
  plataforma, e o pacote não rodaria. Falta uma release do ambiente com o `sz` da cópia.
- **Harness `--target=web-export`** (`tests/multiplayer/webExportTarget.ts`): sem cenários (a partida da
  cópia é a do player oficial, alvo `browser`); confere manifesto, fonte, motor igual ao da plataforma,
  origem externa, arquivo local com janela bloqueada, ausência de segredo e o Pro convertido. Python:
  a recusa. E2E: `e2e/export-multiplayer.spec.ts` (Chromium, Firefox e WebKit).

## MP-44: o Multiplayer no Pro JavaScript, provado pelos bytes das cópias (24/12/2026)

Recibo: `docs/qa/multiplayer/MP-44-PRO-20261224.md`. O que não pode regredir:

- **O descritor sai das cópias, nunca de nome, texto ou npm.** `resolveProMultiplayerDescriptor(tree,
  metadata)` (`modes/pro/multiplayerDescriptor.ts`) lê a declaração preservada pela conversão
  (`installedExtensions`: um dos cinco motores JavaScript + o Multiplayer na versão de autoria) e
  confere o sha256 da cópia do motor e da cópia do Multiplayer nos caminhos que a conversão escreve:
  `public/sz-ext/<id>.js` nos 2D (scripts clássicos) e `src/converted/sz-ext/<id>.js` nos 3D
  (módulos). Lista vazia, cópia com um byte trocado, cópia de outro motor, variante com cenário
  (Pinta/Molda), cópia publicada antes (pede "Atualizar o motor") e SDK alterado recebem
  diagnóstico; a árvore nunca muda. Bibliotecas do `package.json` não contam como extensão.
- **A tabela é a de agora, conferida pela porta nativa.** `multiplayerCopies.generated.json` sai de
  `gen:pro-engine-copies` (`currentProMultiplayerInventory` em `proEngineCopies.ts`): para cada
  variante que a conversão pode escrever, é qualificada só a que o `multiplayerRuntimeFor` da linha
  do motor (`official-extensions/multiplayer/preview/*Prelude.ts`) troca pela variante com a porta
  nativa. Não acumula histórico (ao contrário do inventário 2D do Core); o gerador formata com o
  Biome do repositório. O teste `multiplayerDescriptor.test.ts` reprova quando um motor ou o
  Multiplayer muda sem regenerar. O inventário do Core (`pro-engine-copies`) e os arquivos de
  plataforma isentos do teto de 256 mil continuam só os dos 2D.
- **O compilador do servidor confere as cópias no Pro JavaScript.** O descritor de quem chama precisa
  ser igual ao das cópias; só os dois caminhos conferidos e os arquivos `.d.ts` (nunca rodam no jogo)
  ficam fora da leitura das regras. Antes, um projeto convertido de verdade não compilava (o motor
  copiado estourava o limite de análise). O Pro dá as mesmas regras do Clássico nos cinco motores.
- **SDK tipado.** O contrato do `mp` mora em `multiplayer-client/src/authoring/sdk-contract.ts`; a
  sessão e `rules.ts` o cumprem com `satisfies` (método a mais, a menos ou com outra assinatura não
  compila). `gen:pro-runtime-declarations` emite dele `src/sz-platform/multiplayer/*.d.ts`, e
  `proRuntimeDeclarations('multiplayer')` acrescenta o `globals-multiplayer.d.ts` (`var mp`). A
  conversão de um projeto com Multiplayer leva esses tipos; o Monaco do Pro aponta método inexistente.
- **Laboratório e sala:** desde 28/12/2026 abrem o Pro com a projeção das cópias (ver a seção
  "MP-44 e MP-50: a ponte do Pro com o host"). `lab.problem.pro` ficou só para as cópias que não
  dão o descritor; o Mundo 3D do Pro abre desde a MP-44 (29/12/2026, a foto da árvore do Pro).
- **Harness `--target=pro`.** `tests/multiplayer/proTarget.ts` converte o projeto da família pela
  conversão real, confere `pro-descriptor`, `pro-altered-copy`, `pro-native-port` e `pro-rules` e
  roda os cenários com o runtime copiado no projeto Pro (as janelas da bancada aceitam `runtime`).
  `adapter-harness-pro.test.ts` roda o Jogo 2D nos três modos e os outros quatro no cooperativo; o
  runner cobre os cinco nos três modos.

## Os personagens prontos em 3D na mesa da Cena Viva (23/12/2026)

Pedido dela: a mesa era 3D e os personagens prontos eram figuras planas em pé. Agora os nove têm modelo.
- **Troca automática** (`cena-viva/readyModels.ts`): `pronta:<nome>` segue nos blocos e no projeto. Na mesa 3D, a
  prévia, a capa e a exportação acrescentam o modelo da biblioteca dos cursos (`modelo-curso:<sha>`) de quem está em
  cena. No palco 2D nada muda. Jogos antigos na mesa ganham os modelos sem migração. Desenho do Pinta continua plano.
- **Vista** (`runtimeView3D.ts`): `playClip` toca `parado`, `andar` e `pular`; `dress` liga a pose do Trocar pose e o
  rosto do Carinha. O balão roxo só aparece em quem não tem aquele rosto (Molda e Zappy).
- **Dois na mesma casa** ficam lado a lado (`sideBySide`, `LADO_A_LADO`), cada um do lado de onde veio. É só o
  desenho: a casa, o Encostar e o estado são os de sempre.
- **No palco 2D, quem anda passa na frente** (decisão dela, 25/12/2026): `P.frente` é a ordem de desenho e de
  toque durante o jogo. `P.order` é a ordem da criança ("Pôr atrás", "Pôr na frente"), que volta no recomeço.
- ⚠️ `runtimeStage.ts` e `runtimeView3D.ts` viram UM texto só, no mesmo escopo: função com o mesmo nome nas duas
  substitui a outra em silêncio (um `animate` da vista apagou a estrela que voa e o pulso dos botões).
- ⚠️ No Windows, o Chromium do Playwright trava quando é aberto pelo Bun: os roteiros de navegador rodam no Node.
- Modelos, folha de conferência e desenhos para os vídeos: `arte/cena-viva-mesa/README.md`. Testes:
  `cena-viva/__tests__/readyModels.test.ts` e o caso "quem chega na casa de outro" em `stage3d.test.ts`.

## As gavetas do Explorador direto na coluna (24/12/2026)

- Vale no Estúdio livre e no bloco de aula: os dois ligam `features.explorador` pelo `cenaVivaEditorSetup`.
- **Paleta:** `exploradorToolbox` (`cena-viva/faisca.ts`) recebe a paleta comum pronta e põe as gavetas da
  Cena Viva no topo. Saem a linha "Cena Viva", Pesquisar, Blocos deste jogo (empurrava as gavetas no primeiro
  bloco) e as Áreas (ofereciam "Ao iniciar", onde bloco da Cena Viva não encaixa). Outros blocos liberados
  ficam embaixo, com as Áreas. Categoria dentro de categoria começa no Construtor (Jogo 2D).
- **Tocar para pôr abre espaço** (`makeRoomBelow`, `blockly/tapToAdd.ts`, também na Faísca): a pilha que cresce
  empurra para baixo a que ela cobriria, no mesmo Desfazer do toque. `passos-cena-viva.mjs` reprova pilha em cima de pilha.
- **A paleta igual não se refaz** (`faiscaKey` no `BlocklyPanel`); ao trocar de personagem ela se refaz e
  `keepCenaDrawerOpen` devolve a gaveta aberta.
- **Barra de baixo:** `useClassicDockTabs` (`components/layout/classicDockTabs.ts`) diz as abas; sem aba, a
  barra não existe. No Explorador, nos blocos, só sobra a de jogar junto; na Ponte tem todas. O
  `FirstStepsTour` tem dois balões na faixa.
- **Palco com 44% da largura** (`BlocksMode`), como na Faísca: com 35% as estrelas saíam cortadas no tablet.
  Em prévia estreita (celular, Ponte) os botões e as estrelas do Explorador encolhem (`runtimeStage.ts`).
- **Sem piscar (24/12/2026):** arrumar o palco (casa, escolhido, pôr, tirar, cenário) não refaz o documento da
  prévia. `cena-viva/arrumacaoAoVivo.ts` separa o cabeçalho da cena dos programas e
  `components/preview/useCenaSemRecarga.ts` manda só ele ao palco aberto (`sz:cena-viva-arrumar`); sem resposta em
  0,7 s, recarrega. Código não entra num documento aberto (CSP por hash): mudança nos programas recarrega, e também
  um personagem pronto da mesa 3D que o documento não trouxe. Quem mudar o formato do cabeçalho em `codec.ts` muda
  `separarArrumacao` junto. Toda troca de documento, de qualquer projeto, é coberta por uma foto do jogo que sai
  (`preview/trocaSemPiscar.ts`, `useTrocaSemPiscar.ts`), pedida já na edição. Prova: `e2e/cena-viva-sem-piscar.spec.ts`.
- **O jogo só começa no Rodar (26/12/2026, pedido dela, só com `features.explorador` na Cena Viva):** o projeto
  abre parado; mudar um bloco para o jogo com cada um onde está e NÃO refaz o documento
  (`useCenaSemRecarga`, `montagem`); o Rodar ganha contorno amarelo e pulsa até o próximo teste. Regra no
  `PreviewIframe` (`montaParado`), palco em `montagemDoPalco` (`palcoExplorador.ts`, mensagem `sz:cena-viva-montagem`).
  Com o programa velho, o Rodar do palco não chama o motor: avisa o Estúdio, que abre o documento novo. A foto da
  troca sai na edição e não vence enquanto o jogo está parado: tirada no Rodar, ela atrasava o começo. Rodar com o
  jogo escondido traz o jogo já rodando (`uiStore.cenaRodarAoAbrir`). Faísca, player e site exportado não mudam.
  O sinal do bloco no lugar é o quique do Encaixe (`snapFeedback.ts`), que o Explorador também tem.
  ⚠️ O Rodar em destaque pulsa: no Playwright, `click({ force: true })`. Prova: `e2e/cena-viva-sem-piscar.spec.ts`.
- **"Uma mudança, um teste"** não conta escolher personagem nem o comentário do alto do código (`codigoDoJogo`), e
  na aula (`features.extensions` desligado) só convida a rodar: a aula manda pôr dois ou três blocos antes.

## A trilha de jogos do Explorador na Cena Viva (23/12/2026)

- **Pergunta por último:** um "Começar" cujo primeiro passo é Se ou Repetir até arranca depois dos outros
  "Começar" (`later` duas vezes, `runtimeEngine.ts`). Sem isso, "apagar a luz" e "pular até acender" davam
  resultados diferentes conforme a ordem na mesa. O simulador dos objetivos
  (`core/learning/cena-viva-result.ts`) segue a mesma regra: mudou um, mude o outro.
- **Segurar para ouvir** também no Explorador: `attachCenaHold` (`components/blocks/faiscaEditor.ts`), ligado
  pelo `BlocklyPanel` com `keepTouchMenu`: no toque, segurar um bloco da bancada fala e, logo depois, o menu
  dele abre (sem mouse, duplicar, colar e perguntar ao Zappy só existem ali). Na Faísca, só fala.
- `sz_cv_andar` no `SERVER_BLOCK_CATALOG` aceita `subir` e `descer` (`ALTURA`): sem elas a autoria recusava
  objetivo da mesa 3D.
- **Quem está rodando não muda de casa:** arrastar no palco pede o jogo parado (Começo ou Parar). A fala da
  aula precisa mandar esse toque.
- Prova dos toques de cada aula no editor: `scripts/cursos/estudio/conferir-passos-explorador.ts`.

## O jogo pronto da aula espera a bandeira verde (23/12/2026)

`StudioProjectPlayer` ganhou `waitForFlag` (só vale em projeto com a extensão `cena-viva`): injeta
`CENA_VIVA_WAIT_FLAG_HINT` (`cena-viva/stageHint.ts`, `__szCenaVivaParado = "bandeira"`), que o motor lê
uma vez. O palco abre parado, a bandeira pulsa até o toque, nenhum personagem fica com o quadro amarelo e
o toque nele não faz nada. O `project-play-activity.tsx` do member-shell liga sempre; o Estúdio, não.
⚠️ A bandeira pulsa sem parar: no Playwright, `click()` espera o botão parar e nunca clica. Toque no
ponto da tela (`page.mouse.click`). Prova: `community-kids/e2e-scenes/project-play.spec.ts` (os sete cursos
da Faísca).

## "Meus jogos": uma galeria só para as sete faixas (25/12/2026)

- **Onde:** `ProjectList` lê a lista, confere o direito de criar e grava; `projects/galeria/` diz o que
  cada toque faz; o desenho é a `Galeria` de `@sistemazero/ui/kids/galeria`, a mesma do Pinta, do
  Molda e do Pensa. Sem faixa (Família, Escola, playground) é a do Realizador, a original. O que muda
  de uma faixa para a outra está em `regrasDaGaleria` (`ui/src/kids/galeria/assunto.ts`).
- ⚠️ A galeria, o "Novo projeto" e os Apoios chegam por `lazy`: as peças e os ícones passariam do teto
  do `initialBundleBudget`. `ProjectList` não importa `@sistemazero/ui/kids` nem `lucide-react`.
- **Começar** (`comecar-um-jogo.tsx`, Faísca e Explorador): "Onde vai ser o seu jogo?" (no palco, na
  mesa 3D ou outro jogo), "Começar de um modelo"/"Mudar um pronto" e "Outros tipos de jogo". Na
  Faísca o jogo nasce com nome (`nomes.ts`); no Explorador a criança dá o nome. A pergunta da Faísca
  sai DENTRO do toque (`perguntar-onde.ts`): o iOS só libera a voz assim. Os prontos são achados PELO
  NOME nos exemplos da Cena Viva (`jogos-prontos.ts`) e só aparecem os que cabem no repertório.
- **Novo projeto** (`components/projects/NewProjectModal.tsx`), do Construtor em diante e no "Outro
  jogo": a linguagem, blocos ou código e o ponto de partida. A linguagem, o jeito e o palco são
  `radio`; os pontos de partida são botões com `aria-pressed`.
- **Trazer** (`trazer-um-jogo.tsx`): até o Explorador, uma janela com um adulto; depois, direto ao
  arquivo. `importProjectFile.ts` lê sob demanda e devolve a recusa por chave (`importRefusal.ts`); a
  frase de cada uma mora em `RECUSAS`. Teste que importa um arquivo carrega o módulo antes.
- **Jogo antigo** (`jogo-antigo.ts`): "Este jogo é antigo e não abriu", com a cópia guardada e o baixar.
- **No celular** (menos de 40rem, Explorador), tocar num jogo abre "Jogar" e o aviso de que os blocos se
  mudam no computador ou no tablet. Python e Pro abrem direto. "Só jogar" e "Ver rodando" são `jogar.tsx`.
- **O selo do lugar** (`lugares.ts`): lê `szCenaViva.palco` da partição de blocos, também no armazenamento
  regional, sem campo novo no formato.
- **Tirar daqui:** some na hora, com 6 s para trazer de volta (`DESFAZER_MS`); depois vira a marca do
  servidor por 30 dias. Sem as marcas (Família, Escola), a pergunta vem antes e o jogo é apagado de vez.
- **Voz:** quem hospeda dá o Ouvir (`PecasDoKids`); sem ele, a galeria sai sem o botão.
- Testes: `projects/__tests__/ProjectList*.cases.tsx` e `projects/galeria/*.test.ts(x)`.
- **Marcas do host** (lote 2, `projects/gameMarks.ts`, `ProjectListProps.gameMarks`, tipo
  `StudioGameMarksAdapter`): o host (Kids) lê as marcas UMA vez por lista montada, depois da
  primeira leitura. Os tirados somem da lista (todas as faixas; os nomes em uso seguem contando
  eles); os tirados há mais de 30 dias que estão neste aparelho são apagados de vez
  (`deleteProject`, que leva a lápide à nuvem) e confirmados (`deleted`); o nome novo do
  responsável é aplicado como dono (`renameProject`) e confirmado (`applied`). Com o adaptador, o
  "Tirar daqui" da Faísca grava a marca (`onRemove` da galeria) no lugar de apagar; se não gravou,
  o jogo volta com "Não deu para tirar agora. O jogo continua aqui.". Sem o adaptador, apaga como
  antes. ⚠️ O gancho entra no pacote da lista (`initialBundleBudget`): o store vem por `import()`.
  Teste: o caso "Faísca com as marcas do host" em `ProjectList.hostChrome.cases.tsx`.


## Tirar um cenário do palco da Cena Viva (17/12/2026)

Pedido dela: só dava para tirar personagem. Decisão: qualquer cenário (pronto ou trazido do Pinta)
sai da fileira Cenários, com Desfazer; o desenho continua nos materiais do jogo.
- **Dado**: `CenaStageData.fora?` / `CenaStage.fora?` (`stage.ts`): nomes válidos, sem repetir,
  nunca o `inicio`, teto `CENA_MAX_HIDDEN_SCENES`; a chave some vazia. Viaja no esquema da IR
  (`ir.ts`) e no código (`fora: ["…"]`, só com a lista; o leitor da Ponte a aceita como chave
  opcional, e lista vazia/repetida/com o começo deixa a cena como código avançado). O motor não lê.
  Projetos sem a lista geram o MESMO código.
- **Pedidos** (só da fila `uiStore.cenaArrumacao`, nunca do iframe): `tirarCenario {cena, inicio?}`
  (o do começo só sai com outro no lugar; `hideCenaScene`) e `porCenario {cena}` (volta já como o
  do começo; `showCenaScene`). Escolher como começo um tirado (`inicio`, inclusive pela gaveta do
  Pinta) também o devolve. Gravados com `{undoable: true}`: um Desfazer.
- **Tela** (`CenaArrumacao.tsx`, `.sz-cena-scene*`): o cenário do começo tem a lixeira no canto
  ("Tirar o cenário <nome>"), só para quem edita e só com outro à vista. O + dos Cenários, com algum
  tirado, abre a bandeja "Qual cenário" (os tirados e o Trazer do Pinta); sem tirados, o de antes.
- **Menu de cenário dos blocos** (`blocks.ts`): esconde os tirados, menos o valor do próprio bloco
  (`ActorPickerContext.current`, passado pelo `FieldActorPicker`; sem ele o valor fora da lista
  viraria "quem?").
- Testes: `CenaArrumacao.test.tsx` ("tirar um cenário"), `__tests__/arrumacao.test.ts` (pedidos e
  Desfazer), `__tests__/codec.test.ts` (Ponte com `fora`) e `__tests__/sceneAssets.test.ts`.

## Contato só no corpo: a caixa de contato dos modelos 3D (17/12/2026)

Plano "Pinta e Molda do Inventor", seção 3. O Molda do Inventor marca peças sem contato (a
bandeira, a antena); no .glb elas saem com `extras: { szSemContato: true }` no NÓ, que o
GLTFLoader copia para `userData.szSemContato`.
- **Carregador comum** (`three3dModelsRuntime.ts`): o `measure` (uma vez por molde) devolve em
  `bounds.contact` a caixa só dos nós sem a marca (nem neles nem num ancestral). Sem marca, ou com
  tudo marcado, `bounds.contact === bounds`. O `fit` escala e posiciona pela caixa INTEIRA (como
  antes) e devolve também `contact: {hw, hh, hd, x, y, z}` (meias-medidas e centro do contato, no
  espaço do pai da raiz).
- **Só a colisão troca**: Jogo 3D (`runtimeModelAssets.ts`) leva o centro do contato para o objeto e
  grava `hw/hh/hd` do contato; o toque, o sólido e o chão (`boxOf`, `solidParts`) pulam a peça
  marcada como pulam a `szSemCaixa` (`outOfBox`). Avançado: a `partBox` do molde usa as
  meias-medidas do contato e soma o centro (`cx/cy/cz`) na união. Mundo 3D: o raio do colisor do
  "Pôr" e do espalhado sai do contato (o círculo continua no meio do modelo).
- Catraca: +~1,1 mil caracteres nas oito entradas (`runtimePayloadBudget.test.ts`). Testes:
  "caixa de contato" em `three3dModelsRuntime.test.ts` e o caso `szSemContato` em
  `game-3d/__tests__/beginner.test.ts`.

## A moldura do Família (17/12/2026)

Lote D do Pensa do Família (canvas "Pensa do Família · proposta", prancha "Um padrão, quatro
editores"). O desenho é compartilhado: `@sistemazero/ui/editor-frame` (`EditorFrameHeader`,
`EditorFrameBar`, `EditorFrameFooter`) e as `.sz-ed-*` do `tool-chrome.css`.
- **Quando**: `StudioHostChrome.frame?: EditorFrameInfo | null` (`studio/host-chrome.ts`, espelho
  do `HostChrome.frame` do member-shell). Só a conta adulta do Família manda (`/estudio` →
  `StudioFullClient` → `useHostChrome`). `components/layout/frame/useStudioFrame.ts` devolve o
  `frame`, menos na Faísca (`null`: a barra dela é a do design system). Sem `frame` a `Topbar` e o `Shell` são os de
  sempre, com o mesmo DOM (o Zappy, o ⋯ e o Compartilhar viraram variáveis usadas nos dois ramos).
- **Cabeçalho marinho** (no lugar da `.sz-bar`): menu do host, `back` do chrome ("Voltar para
  Criar"), o seletor das quatro ferramentas, o título = nome do projeto com o lápis (o `rename` da
  store, o mesmo do `ProjectNameField`), o guardar em palavras (`frameSaveState`: "Guardado na
  conta", "Guardando…", "Alteração ainda não guardada", "Não deu para guardar", "Guardado neste
  aparelho"; nunca "Salvo", por causa do `smoke.spec.ts`), o `HostStatusSeal` só com a nuvem fora
  do `ok`, "Meus jogos" (= `exitToProjects`, o antigo `BackBrand`) e os Apoios
  (`CreatorPresentationControls`).
- **Barra branca** (`EditorFrameBar`, "Comandos do Estúdio"): Rodar/Parar (`ProRunControls`, com
  os `data-live-target`, nas mesmas condições do meio da barra), Zappy, Versões, ⋯ e Compartilhar;
  Desfazer e Refazer no `end`, sempre (a barra quebra linha, então nunca vão para o ⋯).
- **Rodapé** (`frame/StudioFrameFooter.tsx`, montado pelo `Shell` depois do corpo, nos três
  layouts): à esquerda o segmentado Blocos/Ponte/Código (sai da barra); à direita "Testar jogo",
  que chama o MESMO `proRun` do Rodar (`actions.run()` + `revealStage()`). É sempre "Testar jogo":
  rodando, testa de novo do começo (a prévia clássica roda sozinha; um "Parar o teste" ficaria
  quase sempre no lugar do nome da ação); o Parar é o da barra. Desligado, o motivo vem pelo
  `actionHint` da ui (escrito ao lado e no `aria-describedby`; `frameActionReason`: prévia
  desligada pelo host, navegador sem suporte, jogo ainda abrindo). Sem `data-live-target`.
- CSS do Estúdio (`studio.css`, bloco final): as peças `.sz-bar-*` leem `--sz-bar-*`, que só a
  `.sz-bar` define; na moldura elas vêm das `--sz-ed-*` (44px). No Estúdio estreito
  (`data-sz-frame="narrow"` na raiz do `Shell`) o cabeçalho quebra linha e o título tem base de
  8rem: a 320px o nome aparece numa segunda linha e nada corta (conferido no navegador).
- Playground: `?familia=1` (`playground/familiaFrameDemo.tsx`) põe o chrome do Família com as
  quatro ferramentas e `data-sz-system="familia"` no `<html>`; `/editor/familia-demo?familia=1`
  cria e abre um projeto de demonstração. Sem a paleta do Família (que mudaria o kids do
  playground), as cores são as reservas do `tool-chrome.css`, que são as do canvas.
- Teste: `components/layout/frame/StudioFrame.test.tsx` (cabeçalho, renomear, "Meus jogos",
  Desfazer/Refazer no fim, modos no rodapé, "Testar jogo" parado e rodando, motivo do desligado ligado ao botão,
  Faísca e a `.sz-bar` sem moldura, as frases do guardar).

## As janelas "Trazer do Pinta / do Molda" do Construtor ao Realizador (16/12/2026)

Canvas "Trazer do Pinta e do Molda: janelas por faixa" (https://claude.ai/artifact/LC9tYiiNKHAUJqiUxtA1Kq),
a parte das outras faixas. Decisões dela: a janela única "só 13+"; o "mudou no Pinta" só quando o
desenho do jogo ainda é diferente.
- **A lógica de trazer saiu das janelas** (`components/assets/importers/`): `usePintaImporter`,
  `useMoldaImporter` e `useTeamImporter` (lista, cancelamento por projeto, `add`, `busyId`, erro).
  As janelas de uma fonte só usam os mesmos hooks e seguem com os testes de antes. O `add` do Pinta aceita
  `{refresh}` ("Atualizar no jogo": troca a imagem, mantém o nome) e `{background}`; só fecha com
  `closeAfterAdd`. As regras puras moram em `trazer/trazerModel.ts` (busca sem acento, ordem,
  contagens, "mudou" = `drawing.updatedAt > asset.libRevision`, "Novo no Pinta" = fora do jogo e
  das últimas 24 h, tamanho e data curtos).
- **Construtor e Inventor** (`config.construtor`, o Inventor liga os dois): `trazer/TrazerPagina.tsx`
  (sob demanda) TROCA o conteúdo da "Materiais do jogo" (sem modal por cima): Voltar e o caminho,
  busca, Ordem, Grade/Lista, fichas com o número, prévia grande com a dica do tipo e um botão
  ("Adicionar ao projeto", "Atualizar no jogo" ou "Usar como cenário"). Trazido, volta à aba certa
  com "<nome> entrou no jogo." (`role=status`); o `pinta-cenario` fecha como antes. Inventor: lista
  de saída, 6 por linha e "Nome no código". Esc e o fundo voltam aos materiais.
- **Arquiteto, Visionário e Realizador** (`features.arquiteto`, desligado se faisca, explorador ou
  construtor estiver ligado): `trazer/TrazerMateriais.tsx`, uma janela com as fontes que o host dá
  (Pinta, Molda, Equipe), "Tamanho do projeto", filtros TIPO e USADO EM ("Este jogo" e "Fora deste
  jogo": só o jogo aberto), grade de 7 (o "7 por linha" some quando a janela tira colunas), marcar
  vários (Espaço, `/`, Ctrl+A nos visíveis, Enter) e trazer um por vez: erro num não para os
  outros ("3 de 4 trazidos. Não deu certo: …"), o do projeto vira Atualizar, a revisão do Molda
  pergunta na barra. Copiar o nome de código. Abre da "Materiais do jogo" e do trilho do Pro
  (`ProAssetPaths`, só JavaScript).
- Python, adultos, aulas sem faixa e Admin: as janelas `PintaImportDialog`, `MoldaImportDialog` e
  `TeamImportDialog`, com o cartão e os avisos de `pecasDaGaleria.tsx`.
- ⚠️ O `Modal` tem `max-w-[640px]` na base e o `cn` só junta classes: janela mais larga precisa do
  `!` (`max-w-[96vw]!`). Sem ele as duas janelas ficavam com 640 px (a prévia ia para cima).
- ⚠️ O `accent-soft` do tema kids é um azul escuro: ficha escolhida é o azul chapado com texto claro.
- Resumos com dados do cartão, opcionais: `StudioPintaDrawingSummary` ganhou `frames`, `width`,
  `height`, `tiles`, `cols`, `rows` (o Pinta os preenche); `StudioMoldaCreationSummary`, `bytes`.
- Testes: `trazer/trazerModel.test.ts`, `__tests__/TrazerJanelas.cases.tsx` (runner
  `TrazerJanelas.test.tsx`), o caso do Arquiteto em `ProAssetPaths.test.tsx`, `config.test.ts`.
  Playground: `?faixa=construtor|inventor|arquiteto`, "Mais opções" → Imagens → Trazer do Pinta.

## A gaveta "Trazer do Pinta / do Molda" da Cena Viva (Faísca e Explorador, 16/12/2026)

Canvas "Trazer do Pinta e do Molda: janelas por faixa" (https://claude.ai/artifact/LC9tYiiNKHAUJqiUxtA1Kq);
decisão dela: "Implementar as duas". `cena-viva/CenaTrazer.tsx` (sob demanda, do `CenaArrumacao`).
- **Quando**: com `features.faisca` ou `explorador` E a galeria do host (Pinta no palco 2D, Molda
  na mesa 3D). O "Trazer do Pinta"/"Trazer do Molda" da bandeja e o + dos Cenários abrem a gaveta
  no lugar da janela dos materiais. As outras faixas e o host sem galeria seguem pela janela de
  sempre (`libraryImportPending`), com os testes de antes.
- **Onde**: portal no `.sz-pro-stage` (o `ClassicStage` ganha `relative` só com a Cena Viva): sobe
  de baixo por cima do palco, com um véu que fecha no toque; Esc e o X também fecham.
- **O que entra**: Personagens = papel `sprite` do Pinta; Cenários = só `background` (mapas e peças
  são do Jogo 2D); na mesa só `kind: 'model'` do Molda. O desenho que já está no projeto (o
  `personalIdOf`) não é trazido de novo: em cena ganha o visto e tocar só escolhe; num cenário só
  ganha a marca `background`. Trazer usa as mesmas funções da janela (`addPintaCreationToProject`
  com `background` nos cenários, `importRegionalPintaMaterial`, `addMoldaCreationToProject`); a
  revisão do Molda (`needs-review`) é aceita sem perguntar, como o modelo da aula. Depois, o painel
  pede `colocar` (ou `inicio` no cenário) pelas filas de sempre; cena cheia deixa o desenho nos
  materiais e diz isso.
- **Faísca**: escura, sem texto (o nome é só o `aria-label`), 4 colunas; a pergunta falada ao abrir
  ("Quem vai entrar?", "Qual cenário?", "Quem vai entrar na mesa?"); um toque traz e a gaveta desce.
  Galeria vazia: o + grande e "Vamos desenhar no Pinta?". **Explorador**: clara, nome com o hífen
  virando espaço (`nomeFalado`), botão "Trazer"/"Usar como cenário"/"No jogo", filtros Personagens
  e Cenários (o de saída é o do +), busca só com mais de 12 no filtro; fica aberta com a linha
  "<nome> entrou no jogo. A gaveta fica aberta para trazer mais.".
- **Voz**: o título é fala fixa (Zappy); segurar um cartão 600 ms diz o nome na voz do aparelho e
  não traz (o clique seguinte é engolido); "<nome> entrou na cena" também vai ao aparelho (nome da
  criança).
- **"Desenhar um novo"**: `openEditor?()` OPCIONAL nos dois adaptadores (o member-shell abre
  `/pinta` ou `/molda` numa aba nova); sem ele o + some. Depois de abrir, a gaveta relê a galeria
  quando a janela volta ao foco.
- Testes: `cena-viva/CenaTrazer.test.tsx` (as duas faixas, cenário, mesa 3D com a revisão, segurar,
  já no jogo, busca, galeria vazia, erro). Conferido no playground (`?faixa=faisca` e
  `?faixa=explorador`, palco e mesa), que ganhou desenhos de demonstração e o `openEditor`.

## As falas na voz do Zappy (16/12/2026)

Pedido dela: "As vozes tem que ser no Zappy do elevenlabs." Desenho e privacidade:
`docs/voz-do-zappy.md`, "As falas da Cena Viva no Estúdio".
- **O encaixe** (`core/deviceSpeech.ts`, subpath `./zappy-voice`): o host registra um
  `StudioZappyVoice` (`ready(texto)`: as URLs já conhecidas, `null` = sem voz, `undefined` = falta
  perguntar; `resolve(texto, signal)`) com `setStudioZappyVoice`, que devolve quem o tira. O
  registro mora em `globalThis[Symbol.for('sz.studio.zappy-voice')]` (o host e o editor carregado
  sob demanda veem o mesmo) e é uma PILHA de cópias: vale a última, e tirar uma não tira a de outro
  bloco do Estúdio na mesma página. Sem registro, tudo é a voz do aparelho, como antes.
- **`speak(texto, {fixa})`**: só a fala FIXA vai ao Zappy. URLs conhecidas tocam na hora; senão
  pergunta (prazo de 4 s) e toca os MP3 em sequência num `Audio` só. `null`, falha, `play()`
  recusado ou prazo vencido: a fala INTEIRA na voz do aparelho. Uma fala nova cancela a anterior
  (resposta atrasada não toca). `stopSpeech()` para as duas vozes; `speechAvailable()` vale também
  só com o encaixe.
- ⚠️ **iPhone**: `primeSpeech()` toca um silêncio no mesmo `Audio`, DENTRO do gesto (o `onDown` do
  segurar para ouvir, do menu e do fantasma), só com o encaixe e até o primeiro som.
- ⚠️ **Quem diz se a fala é fixa é quem fala**, e nome que a criança escreveu (desenho ou som do
  projeto) nunca é fixo: `cenaBlockSpeechIsFixed` (`cena-viva/faisca.ts`), `isCenaPlatformWord`
  (`pills.ts`, o menu) e `isCenaPlatformName` (`assetPicture.ts`, as miniaturas do
  `CenaArrumacao`). O `blockText` do `holdToHear` pode devolver `{text, fixa}`. Fala nova com nome
  do projeto: sem `fixa`.
- Testes: `core/__tests__/deviceSpeech.test.ts`, as réguas em `cena-viva/__tests__/faisca.test.ts`
  e `pills.test.ts`; o host em `community-kids/tests/studio-zappy-voice.test.tsx`. Conferido no
  playground com um encaixe de teste: "Qual cenário?" e segurar a gaveta tocam o MP3; a miniatura
  de um cenário do Pinta fala na voz do aparelho.

## O Zappy é o personagem do começo da Cena Viva (16/12/2026)

Decisões dela: "Zappy nos dois palcos" (o gato continua entre os personagens prontos) e "um Zappy
só" (o mesmo modelo do Arquipélago).
- **É um material do projeto, não arte pronta** (`CENA_STARTER_ACTOR = 'zappy'`, `cena-viva/zappy.ts`):
  a criação nova nasce com o asset `zappy` (`cenaVivaStarterAssets(palco)`, passado por
  `createProjectFromIR(…, {assets})` → `buildProjectFromIR`). Assim o motor não leva o Zappy e a
  catraca do 2D (72.252, teto 73.150) não mudou. A reserva do Pensa sem "Quem" conhecido é
  `CENA_READY_FALLBACK_ACTOR` (`pronta:gato`).
- **2D**: folha SVG 512×256 com as duas poses do Zappy feliz do ediSVG (`zappyArt.ts`, sem import;
  quadro 2 = "Trocar pose"). **3D**: o modelo da biblioteca dos cursos (`modelo-curso:<sha>`,
  `courseModelStub`; o módulo `core/course-models/m-ed0fdf9e…generated.ts`), o MESMO `zappy.glb`
  do Arquipélago: `__tests__/zappy.test.ts` compara o sha com o arquivo de lá. Trocou o GLB do
  Arquipélago? Publique de novo na biblioteca (`scripts/course-models.ts`) e troque
  `CENA_ZAPPY_MODEL_SHA`.
- ⚠️ Todo import do Zappy passa pelo `art.ts` (reexporta `zappyArt.ts`): importar o `zappyArt`
  direto criava um pedaço a mais e o `initialBundleBudget` (Blocos e Ponte, 20 arquivos) reprovava.
- **A figura do material** (`assetPicture.ts`, `cenaAssetPicture`): o Zappy mostra a pose 1, a
  folha mostra só o 1º quadro, outra peça do Molda a MINIATURA do modelo. Usada no painel de
  arrumação, no seletor de ator do bloco, no `cenaActorPoseArt` (Trocar pose e centro do Andar) e
  no "Começar" fantasma.
- **Miniatura das peças do Molda** (16/12/2026, pedido dela: "fica um cubo"): `cenaModelPicture`
  (`assetPicture.ts`) devolve a imagem pronta de `miniaturasDosModelos` (`three/modelThumbnails.ts`)
  e, sem ela, pede o desenho e mostra o `MOLDA_PIECE_ICON` enquanto isso (e para sempre sem WebGL 2).
  Quando a miniatura fica pronta, `miniaturasDosModelos.aoFicarPronta(ouvinte)` avisa: o
  `CenaArrumacao` redesenha e o `FieldActorPicker` redesenha os campos vivos (um `Set` de módulo,
  assinado só com campo vivo). O three.js continua por `import()`. Teste:
  `cena-viva/__tests__/modelPicture.test.ts`.
- ⚠️ O `initialBundleBudget` da lista (380.000 bytes) conta o `core/deviceSpeech.ts` (a fala do
  "Novo projeto"): o encaixe da voz do Zappy o levou a 380.013 e o CI reprovou. Ele foi enxugado
  (o `stopSpeech` é a própria função, sem embrulho). Fala nova ali pesa na lista.
- **Mesa 3D** (`runtimeView3D.ts`): toda peça do Molda gira para a câmera (`AZIMUTH`, num grupo
  próprio por fora do `fit`); sem isso o Zappy olhava para o lado e as asas ficavam de perfil.
  Peça com os clipes `parado` e `voar` anima pelo `models.animator`: `voar` enquanto anda,
  `parado` no lugar (o mixer é solto no `viewDispose`). Camada 3D maior; o 2D não mudou.
- Playground: `?blocos=todos` dá o catálogo inteiro (sem ele, só o pacote essencial da faixa).

## O bloco Virar da Cena Viva (16/12/2026)

Pedido dela ("um bloco de flip pro personagem"). `sz_cv_virar` na gaveta Jeito (depois do Trocar
pose), figura das duas setas trocando de lado (`CENA_ICONS.virar` no core), sem escolha: cada
Virar espelha o personagem e o seguinte desfaz. Direto, sem animação. Motor: `a.flip` e o método
de palco `flip`; o Começo e o Rodar desviram; `estado().personagens[].virado`. Vista 2D: o
desenho espelhado em volta do próprio meio. Mesa 3D: a figura em pé com a escala x negativa e a
peça do Molda pelo grupo `facing` (`scale.x = -1`, de frente para a câmera). Sem figura no balão de
quem age (como o Trocar pose). Entrou no pacote essencial da Faísca e do Explorador sem subir a
versão: o congelamento do members une as listas da mesma versão (`onConflictDoUpdate`), então
bloco novo chega a quem já tinha o pacote; TIRAR um bloco exige versão nova. Catraca do 2D: 72.589
(teto 73.150). Teste: "virar espelha o personagem" em `runtime.test.ts`.
- **Olhos para o lado** (decisão dela, mesmo dia): de frente e simétricos, o Zappy e as artes
  prontas ficavam iguais depois do Virar. Agora todos olham para a DIREITA: no core
  (`cena-art/index.ts`) o olhar, o focinho e a boca puxados para a direita, olhos na estrela e na
  lâmpada, o peixe virado e o foguete inclinado; no Zappy 2D (`zappyArt.ts`) as pupilas e os
  brilhos dos dois olhos. Mesa 3D: a peça do Molda gira `TURN` (0,6 rad) para a direita da tela e,
  virada, para a esquerda (`facing.rotation.y = AZIMUTH ± TURN`, com o espelho): o modelo do Zappy
  é simétrico, e só o espelho não mudava nada.
- **Endereço curto da arte no motor** (`cenaRuntimeArtUrl`, `runtime.ts`): aspas simples e só
  `%#<>` e o espaço em código, no lugar do `svgDataUrl`. A arte maior passava do teto (73.378); com
  o endereço curto a catraca ficou em **69.984** (teto 73.150 mantido). O teste confere que o
  endereço volta à mesma imagem. O `svgDataUrl` do core não mudou (o Pensa e as telas usam).

## Trazer um cenário: o + da fileira Cenários (16/12/2026)

Pedido dela (o anexo com o + tracejado no fim dos Cenários). Só no palco 2D, só para quem edita.
- **`ProjectAsset.background?: true`** marca um desenho FUNDO (só em imagem; o saneador de lista
  fechada a preserva, o `addAsset`/`updateAssetImage` a aceitam, `addPintaCreationToProject(…,
  {background})`). Nasce quando o Pinta traz um desenho com o papel `background` (por qualquer
  caminho) e quando a criança escolhe pelo + dos Cenários. A Cena Viva trata como cenário o que
  `isCenaSceneAsset` diz (`assetPicture.ts`: `scene` do Pinta Cenários OU `background`): o menu de
  cenário dos blocos o oferece, o de quem faz e a bandeja do + dos personagens não.
- **O caminho** (desde a gaveta, só fora da Faísca e do Explorador, ou sem a galeria do host): o +
  (`data-sz-cena-trazer-cenario`, `CenaArrumacao.tsx`) diz "Qual cenário?",
  guarda os cenários de antes e pede `libraryImportPending: 'pinta-cenario'`. O `AssetsPanel`
  abre o `PintaImportDialog` com `purpose="cenario"`: título "Trazer um cenário do Pinta", só os
  papéis fundo e mapa, botão "Usar como cenário"; o desenho já no projeto só ganha a marca (sem
  trazer de novo). Trazido, a janela do Pinta e a dos materiais fecham juntas, e o painel põe o
  cenário NOVO como o do começo (`{acao: 'inicio'}` na fila de sempre). Fechar sem trazer desiste
  (um desenho de depois não troca o começo).
- Os Cenários quebram linha com 5 por linha (os 4 prontos e o +): um cenário a mais não alarga a
  coluna nem empurra o + dos personagens para baixo.
- ⚠️ Como o `capture`: um Estúdio de antes desta versão descarta a marca ao sanear (o cenário volta
  a aparecer como personagem lá). Só a marca some; a imagem fica.
- Testes: `CenaArrumacao.test.tsx` (o +, a escolha, a desistência), `PintaImportDialog.cases.tsx`
  (o filtro, a marca, o já no projeto), `__tests__/sceneAssets.test.ts` (os menus dos blocos),
  `projectAssets.test.ts` e `editableProjectValidation.test.ts` (ida e volta do disco).

## Blocos, palco e Estúdio da Faísca no desenho do canvas "Cena Viva: blocos e palco redesenhados" (15/12/2026)

Decisão dela: blocos, palco e o Estúdio inteiro iguais ao canvas, com tudo branco no bloco (figura e
palavra) e as palavras TAMBÉM na Faísca (antes a Faísca era só figura e voz).

- **A palavra do bloco** mora no catálogo (`CenaBlockEntry.label`, `\n` quebra a linha, como
  "Trocar\npose"). `blocklyWords.ts` põe um `FieldCenaWord` (rótulo SEM nome, `cv-palavra`, 28 px Baloo
  branco; mede cada linha com `getComputedTextLength`) depois das figuras, com Faísca OU Explorador.
  Mostrar, tamanho e luz trocam a palavra pela escolha (`WORD_FROM_CHOICE`); o "em" do Encostar é
  outro rótulo sem nome. `blocks.ts` monta o `message0` com as figuras primeiro
  (`cenaMessageOrder`): ⚠️ só muda a ORDEM dos `%N`; nenhum campo com nome novo, então valores,
  serialização, IR e código são os de sempre (provado em `pills.test.ts`, "a ordem do bloco").
- **Pílulas** (`pills.ts`): branco sem borda, número azul-escuro `#0f1a33` com as marcas na cor da
  gaveta (`cenaCountIcon`: barras no Andar, bolinhas no Repetir, estrelas), o Esperar com o
  cronômetro e a palavra (Pouco 0,5 s, Mais 1 s, Bastante 2 s: os tempos do motor), o sino com a nota,
  seta "V" azul-escura (`navyChevron`, `<image>` com a classe `sz-cv-seta`). O seletor de ator
  (`FieldActorPicker`) não troca de opções: só o menu ganha a grade. Menu em grade de 88 px com
  palavra embaixo; no `SETA`, a cruz com o personagem do chapéu no meio (`markMenu`).
- **Figuras novas no core** (`core/src/cena-art/icons.ts`): o relógio (Esperar), as duas setas
  (Repetir), o losango com "?" (Se), pegadas (Andar), poses (Trocar pose) e o cronômetro.
- **CSS** (`faisca.ts`, `cenaDrawerCss`): o bloco sem contorno, com uma sombra interna embaixo
  (filtro `#sz-cv-fundo`, posto num `<svg>` escondido por `ensureCenaDrawerStyle`); amarelo dos
  chapéus `#e0960a`. Na Faísca: bancada `#eaf0f8` com pontinhos (no fundo do `.blocklySvg`, o
  `.blocklyMainBackground` fica transparente, então os pontos não andam com a rolagem), a coluna
  das gavetas branca com os cantos da direita redondos e gavetas de 86 px. O zoom vira botões
  redondos desenhados ATRÁS da figura do Blockly, dentro do grupo de cada botão
  (`dressZoomButtons` em `blockly/workspaceControls.ts`; a figura fica transparente e continua
  recebendo o toque), com um traço até a lixeira (`sz-dock-traco`) e sem o cartão. O Explorador tem
  botões próprios (`BotoesDaMesa`).
- **Barra de cima da Faísca**: desde 25/12/2026 é a `BarraDaFaixa` do design system, a mesma das outras
  faixas (ver a seção das peças). O som do jogo mora no alto do palco (`SomDoJogo.tsx`), junto da tela cheia.
- **Palco escuro** (`runtimeStage.ts`, `runtimeView2D.ts`): fundo `#1b2547`, botões redondos com
  degrau (Rodar verde, Parar vermelho, Começo azul), estrelas douradas vazadas; o tabuleiro cobre a
  cena inteira (`LEFT = TOP = 0`, `CELL_W = W/6`, `CELL_H = H/4`), com a grade tracejada branca e,
  parado, a casa do escolhido dourada. Catraca do motor: 72.252 (teto 73.150 mantido).
  O alto do palco é o `CabecalhoDoJogo` das outras faixas. Na Faísca o palco nasce com 44% da largura (`BlocksMode`, `[56, 44]`).
- **Painel de arrumação escuro** (`CenaArrumacao.tsx` + `.sz-cena-*`): o painel vai até o fim da tela
  (pedido dela). Duas colunas em grade: Personagens (as miniaturas QUEBRAM LINHA, nada escondido numa
  rolagem de lado; com rolagem o tracejado do "+" saía cortado) e Cenários com o traço.
  `--cheio` (4+ personagens) põe os cenários em 2 × 2; `--lotado` (9+) diminui as miniaturas
  (`--sz-cena-thumb` 4rem → 3,5rem). Pelo contêiner: abaixo de 42rem os cenários são sempre 2 × 2;
  abaixo de 30rem as fileiras empilham e o cartão do escolhido fica numa linha só, compacto (em
  duas linhas o "Tirar da cena" caía abaixo da dobra). Conferido no navegador com 1 a 9 personagens
  em 1600, 1280 e 1024 px.
- **Trocar pose mostra o personagem** (16/12/2026, pedido dela): o campo `QUADRO` vira um gerador
  (`dressPoseField` em `pills.ts`) com o personagem do `QUEM` do chapéu nas duas poses
  (`cenaActorPoseArt`): arte pronta = `svg`/`svg2`; desenho do projeto = o 1º ou o 2º quadro da
  folha (`asset.sprite.frameW/frameH`, a mesma conta do `frameRect` do palco 2D), e sem 2º quadro
  a mesma figura com o "2" no canto; peça do Molda = `MOLDA_PIECE_ICON`; na paleta ou sem
  personagem, as figuras `desenho1/2` de antes. Os valores seguem '1'/'2' (salvo igual). O
  `render_` do campo escolhe a figura do personagem de agora, e o `setOnChange` do bloco redesenha
  quando o bloco muda de "Quando" ou o `QUEM` troca. O centro da cruz do Andar usa o mesmo
  resolvedor (antes só arte pronta).
- **Mesa 3D no jeito do palco 2D** (16/12/2026, `runtimeView3D.ts`): em volta da mesa o
  azul-escuro do painel (`0x1b2547`; o desenho do Pinta como fundo continua), casas encostadas com
  o xadrez suave, a grade tracejada branca (`dashedGrid`: traços como retângulos numa malha só,
  com `raycast` vazio para não roubar o toque) e o miolo dourado translúcido dentro da moldura do
  escolhido. O motor 3D não tem catraca própria (a de `runtime.test.ts` mede o 2D, que não mudou:
  72.252); a camada 3D foi de 109.728 para 111.186. Prova: `stage3d.test.ts`.
- **O Molda na mesa 3D** (16/12/2026, achado conferindo no navegador): o "Trazer do Molda" do
  painel de arrumação abria a janela com o modelo DESLIGADO ("Instale o Jogo 3D…"), porque a régua
  `projectHas3DConsumer` (`components/assets/has3DConsumer.ts`) não conhecia a Cena Viva. Agora a
  Cena Viva instalada com `blocksState.szCenaViva.palco === '3d'` conta como quem consome modelos
  (no palco 2D, não: a peça vira cubo). Conferido no playground: a nave do Molda entra na bandeja e
  fica de pé na mesa. Teste: `has3DConsumer.test.ts`.
- ⚠️ O playground do Vite NÃO recarrega mudança só no `studio.css`: toque um `.tsx` para o CSS novo
  chegar (sem isso a conferência fotografa o CSS antigo).
- Testes: `pills.test.ts`, `stateWords.test.ts`, `faisca.test.ts`, `stage2d.test.ts`, o teste
  "Faísca: os apoios moram na direita" de `Topbar.test.tsx` e a catraca de `runtime.test.ts`.

## O palco da Cena Viva arrumado no Estúdio (proposta do canvas da Faísca, L1 a L4, 15/12/2026)

- **A arrumação saiu do jogo.** A fileira de personagens, o + e as cenas não moram mais no
  documento do iframe (`runtimeStage.ts` não tem `renderStrip`; `VIEW` é só `{kind}`), então o
  player e o site exportado também não têm botões de arrumar. No jogo ficam Rodar, Parar, Começo,
  placar, palco e arrastar, numa barra de altura fixa (`CENA_STAGE_BAR_PX`, 100 px).
- **O painel** `cena-viva/CenaArrumacao.tsx` (sob demanda, no `ClassicStage`, só num jogo em
  JavaScript com a extensão): fileiras "Personagens" e "Cenários" (só no 2D), o + com a bandeja dos
  prontos que não estão em cena e depois "Desenhar no Pinta" / "Trazer do Molda", e o cartão do
  escolhido (Ouvir, "Tirar da cena"). Faísca: figura e voz, sem palavras nas miniaturas;
  Explorador: a palavra embaixo da figura. Quem só assiste vê, sem pôr nem tirar. O palco ocupa a
  largura toda na proporção 1180×600 + a barra; o painel rola (base 0, mínimo 140 px) e nunca
  aperta o palco.
- **Escreve só por filas** que o `BlocklyPanel` consome com as cercas de sempre (projeto aberto,
  blocos carregados): `uiStore.cenaStageRequests` (escolhido, cenário do começo: os mesmos pedidos
  do palco), `uiStore.cenaArrumacao` (`colocar`/`tirar`, `readCenaArrumacaoRequest`, NUNCA aceitos
  de mensagem do iframe: o `inputBridge` só deixa passar casa, escolhido, início, rodar e parar) e
  `uiStore.cenaVerBlocos` ("Ver os blocos": `showCenaActorBlocks` rola e põe `sz-cv-ver` por 2 s).
- **Tirar tudo, com Desfazer** (`applyCenaArrumacaoToWorkspace`): os chapéus cujo QUEM é o
  personagem e o palco mudam num grupo de eventos só. Para o palco entrar no desfazer,
  `setExtensionWorkspaceData(…, {undoable: true})` grava um `ExtensionDataChange` com o antes e o
  depois (o `run` do desfazer reemite uma mudança SEM desfazer, para o Estúdio regerar).
  Personagem citado em EM/ATÉ de outro programa (`cenaActorUsage(...).citado`) não sai: o
  `settleCenaStageData` o traria de volta como `auto`; o cartão oferece só "Ver os blocos".
- **Parado** (F2): o Parar e o Começo do palco mandam `{acao: 'parar'}`; a prévia guarda
  `cenaHeld` e publica `ProRunState.held` (pílula "Parado", botão "Rodar", sem o cartão por cima).
  Arrumar, pelo palco ou pelo painel (a prévia escuta as filas), também segura o jogo.
- **Controles do Blockly** (A6): na Faísca, zoom e lixeira sem o botão de centralizar; no Explorador,
  `BotoesDaMesa`. **Tocar para pôr** (F5):
  `revealBox` rola o mínimo, fora do cartão, e numa pilha mais alta que a tela mostra o fim dela.
- **Som** (F10): o botão de som do palco da Faísca (`uiStore.soundOff`) só aparece quando o host
  não passa `projectMuted` (que continua mandando; `StudioExecutionPolicy.soundControl`).
- Catraca do motor (`cena-viva/__tests__/runtime.test.ts`): 66.947 antes da proposta, 65.550
  depois do L2 (a faixa saiu do jogo), **68.224 depois do L4**, 68.461 com a conferência
  do canvas (casa de origem tracejada) e 69.047 depois da mudança do `runtimeStage.ts` que veio da
  staging no mesmo dia; teto de 67.800 para 69.250 (+1,5%, decisão dela: "subir com medição").
  Os itens que faltavam do canvas (halo e balão, tremor, "encaixou") levaram a **72.053**; teto
  **73.150** (+1,5%, mesma decisão).
- **O guia da Faísca** (L4, F6): `CENA_VIVA_FAISCA_HINT` (`window.__szCenaVivaJeito = "faisca"`,
  `stageHint.ts`) entra na prévia com `features.faisca` num projeto da Cena Viva (o Explorador
  tem a dele; o player e o site exportado, nenhuma). O motor grava as linhas (`TRACE`) e o palco
  (`P.guia`) mostra o Começo e o Parar que deixa tudo onde está, SEM os textos do Explorador (sem
  nomes, número das estrelas ou "vez N de M"); com três botões eles têm 58 px, senão a terceira
  estrela some na prévia estreita. O bloco aceso (`sz-cv-aceso`) vale nos dois escopos e o
  `BlocklyPanel` acende com Faísca OU Explorador. **Rastro**: `stage.move` guarda as últimas 6
  casas de cada um (`a.trail`, só com o guia; limpo no Começo e a cada partida). A vista 2D as
  pinta como pontinhos; a mesa 3D, como discos brancos com contorno escuro no chão (`V.dots`, um
  conjunto que cresce e esconde as sobras), porque o branco sozinho sumia na areia.
- **Trocar o escolhido** (F7, Faísca e Explorador): `applyCenaStageRequestToWorkspace` devolve se
  o palco mudou; com `escolhido` mudado, `showCenaActorBlocks(…, {onlyHats: true})` rola até os
  "Quando" do personagem (`cenaActorHats`, campo `QUEM` do chapéu) e os destaca por 2 s; no mesmo
  instante os outros programas esmaecem (`sz-cv-vendo` na injeção, só o último pedido a tira).
- **Festa** (A7, no palco do jogo, também no player): a estrela ganha voa do meio do palco ao
  placar, que pula (`flyStar`, só quando o número SOBE); o fim (`fim`) mostra a estrela grande
  (`data-sz-cena-festa`, até 30% do palco, some em 2,2 s); arrastando na vista 2D, a casa de
  destino acende em verde (vermelha se ocupada) e a de onde saiu fica tracejada, e o personagem cresce 15%; na mesa 3D também (`V.alvo` verde, um
  quadrado no chão da casa sob o dedo, nada fora da mesa; o anel do escolhido some enquanto
  arrasta). Prova com o three de verdade e só a GPU trocada: `__tests__/stage3d.test.ts` (o falso
  renderer atualiza as matrizes, como o de verdade, senão o raio do toque erra). Movimento pelo
  `element.animate`, nada com `prefers-reduced-motion` (a estrela grande aparece parada).
- **Quem age** (F6, só com o guia): o motor chama `stage.agindo(quem, método, escolha)` a cada
  passo (só com `TRACE`); o palco guarda `P.agindo` e as duas vistas chamam `drawActing` (halo
  amarelo e balão escuro com a figura do bloco por 700 ms; na mesa 3D, na camada 2D de cima, pelo
  ponto projetado da figura). As figuras vêm do mapa `__SZ_CENA_ACTS__` (`runtime.ts`): o cabeçalho
  do SVG uma vez (`h`) e o miolo de cada figura (`b`), pelo método ou pela escolha do passo e do som.
- **Casa ocupada treme; casa livre "encaixa"** (A7): soltar sobre alguém marca `a.treme` e a
  vista soma `shake(a, t)` ao x por 350 ms (nada com `prefers-reduced-motion`); soltar numa casa
  livre toca `G.playSound(880, 70)` (o som do Jogo 2D, que obedece ao mudo).
- **Pílulas brancas e menus em grade** (L3, A1/F9, Faísca e Explorador): `cena-viva/pills.ts`.
  Segurar um item do menu aberto 600 ms diz o nome (`holdMenuToHear`: o `alt` da figura) e engole
  o `pointerup` seguinte, porque o menu do Blockly escolhe no soltar.
  O editor marca o workspace com `__szCenaPills` (como a `__szBlockWords`) e a extensão de palavras
  dos blocos (`blocklyWords.ts`) chama `applyCenaPills` no nascimento do bloco: a figura branca é
  tingida com a cor da gaveta (`tintCenaIcon`), a quantidade vira número com barras
  (`cenaCountIcon`, no lugar das bolinhas de `CENA_DOTS`) e o menu aberto ganha `sz-cv-menu`
  (grade de 72 px; `sz-cv-menu--cruz` no campo `SETA`). Só a figura muda: valores, IR e código
  iguais, e o mesmo projeto abre como sempre nas outras faixas. ⚠️ O Blockly refaz as classes do
  menu ao mostrar: a classe entra DEPOIS do `showEditor_` original, e o
  `.blocklyDropDownContent` precisa de `height:auto` (o Blockly grava a altura antiga inline).
  O numeral usa Arial (a "Baloo 2" sem aspas dentro do SVG caía em serifa).
- **Encaixe** (A3, Faísca e Explorador): `blockly/snapFeedback.ts` quica o bloco encaixado pela criança
  (`isUserSnap`: `BLOCK_MOVE` com `connect` e `recordUndo`; classe `sz-encaixe`, animação com
  `translate`, que soma ao `transform` do SVG, só sem `prefers-reduced-motion`), toca um "toc" pelo
  Web Audio só com o Estúdio com som (`useStudioExecution().muted`, lido na hora) e a lixeira ganha
  `sz-lixeira-perto` pelos ganchos `onDragEnter/onDragExit/onDrop` da própria instância.
  ⚠️ O Blockly 12 arrasta o bloco numa camada própria POR CIMA do workspace
  (`svg.blocklyBlockDragSurface`, z-index 80): a lixeira nunca fica à frente dele. Por isso os mesmos
  ganchos põem `sz-sobre-lixeira` na injeção, e o CSS deixa a camada translúcida (0,4) e acende o
  cartão do canto. ⚠️ Nada de `scale` no grupo `.blocklyTrash`: no SVG ele escalava em volta da
  origem errada e a lixeira saía do cartão justo com o bloco chegando; o retorno é só o brilho.
- **"Começar" fantasma** (F8, só Faísca): na bancada vazia, editável e com o chapéu na paleta
  (`starterGhostWanted`), um botão tracejado sobre a bancada (abaixo da paleta aberta); o toque
  põe o `sz_frame_cv_comecar` com o escolhido do palco num gesto com Desfazer
  (`placeCenaStarterHat`, que reusa `placeNewRoot` do `tapToAdd`). Some com qualquer bloco.
  Ao lado da bandeira, a figura do escolhido (arte pronta; desenho do projeto: só a bandeira); a
  mãozinha (`__mao`, o ícone `toque`) sai da paleta até ele (parada sem movimento). Ao aparecer
  diz "Comece pela bandeira" (`CENA_GHOST_SPEECH`; o iOS pode recusar sem um toque antes) e
  segurá-lo 600 ms diz de novo, sem pôr o bloco (`attachCenaStarterGhost`, `speak`/`place`
  trocáveis nos testes).
- As gavetas do Explorador ganharam `height:auto` (a altura de 22 px do Blockly as empilhava umas
  sobre as outras) e o ícone escondido da categoria passou a `display:none!important` (o Blockly
  põe `display` inline). O playground liga `features.explorador` como o host
  (`?faixa=explorador`, só num projeto da Cena Viva).
- Testes: `cena-viva/__tests__/arrumacao.test.ts` (pôr, tirar, Desfazer dos blocos e do palco,
  citado), `cena-viva/CenaArrumacao.test.tsx`, `stageRequests.test.ts`, `stage2d.test.ts`,
  `blockly/__tests__/tapToAdd.test.ts`, o "Parado" de `PreviewIframe.test.tsx`,
  `cena-viva/__tests__/pills.test.ts`, o encaixe e o fantasma de `components/blocks/faiscaEditor.test.ts`,
  o guia da Faísca em `explorador.test.ts` e `PreviewIframe.test.tsx`, F7 em `arrumacao.test.ts` e a
  festa em `stage2d.test.ts`.

## A ponte do Pensa Faísca: "Minha ideia" (15/12/2026)

- `official-extensions/cena-viva/pensaStory.ts`: a história do quadro (`PensaFaiscaStory`, só ids)
  vira o palco da Cena Viva (`cenaStageFromPensaStory`: o cenário do Onde, o personagem do Quem já
  escolhido, a figura dos passos numa casa) e a IR (`cenaVivaIRFromPensaStory`). ⭐ Nenhum bloco vem
  colocado: programar é da criança. `pensaStepMethod`/`pensaStepDone(ir, passo, ator)` dizem se o
  bloco da ação do passo já está num "Quando" do personagem.
- Subpath `@sistemazero/studio/pensa-cena` (`projects/pensaCenaProject.ts`):
  `openCenaProjectFromPensaStory(story, {boardId, namespace})` cria e PERSISTE o projeto com o id
  estável `ideia-<32 hex>` (`pensaIdeaProjectId`, do core) ou acha o que já existe. O palco nunca é
  sobrescrito depois (mudar o quadro não apaga os blocos; por isso não há "Trocar o palco?").
  `pensaIdeaProjectsExisting(boardIds, {namespace, signal})` (15/12/2026) devolve os quadros que já
  têm o projeto `ideia-<quadro>` neste aparelho: o selo "No Estúdio" da galeria do Pensa. Só lê.
- Prop `pensaIdea?: StudioPensaIdea {story, projectId, onBack?}`: com o projeto aberto igual a
  `projectId`, o `StudioCore` mostra "Minha ideia" (`studio/IdeaStrip.tsx`, sob demanda), a mesma peça
  da missão (`PainelComResumo`): o palco, os três passos com "Feito" e "Voltar ao meu plano" (`onBack`,
  que guarda antes de sair). "Mais opções" ocupa o mesmo lugar (`use-lugar-das-opcoes.ts`).
- Leitura que falhou: `story: null` com `retry` mostra a linha do pé com "Sua ideia não veio agora"
  (`IDEIA_NAO_VEIO`) e "Tentar de novo". Quadro que não é dela continua sem nada (o host não passa
  `pensaIdea`).
- Testes: `cena-viva/__tests__/pensaStory.test.ts`, `projects/pensaCenaProject.test.ts` e
  `studio/IdeaStrip.test.tsx`.

## A importação do Pinta e do Molda na Faísca (16/12/2026)

`components/assets/FaiscaImportFailure.tsx`: com `useStudioConfig().faisca`, o `PintaImportDialog`
e o `MoldaImportDialog` trocam a frase pequena de erro por um cartão laranja com frase grande ("Seus
desenhos não vieram agora", "O desenho não entrou no jogo", "Seu jogo continua aqui."), "Tentar de
novo" (a lista que não veio relê pelo `reloadKey`) e "Voltar ao jogo"; o texto técnico fica num
`<details>` "Para um adulto". Fora da Faísca, nada muda. Teste: o caso Faísca de
`PintaImportDialog.cases.tsx`.

## A arte pronta e os ícones da Cena Viva moram no core (Pensa Faísca, 15/12/2026)

- `cena-viva/art.ts` e `cena-viva/icons.ts` só reexportam `@sistemazero/core/cena-art` e
  `@sistemazero/core/cena-art/icons` (módulos puros, sem import). O Pensa desenha as mesmas figuras e
  não pode depender do studio. Figura nova entra no core e vale para os dois.
- Figuras novas: sapo, cachorro, pássaro, robô, foguete e o cenário lagoa. O motor da Cena Viva leva
  toda a arte pronta, por isso a catraca subiu para 67.800 (`__tests__/runtime.test.ts`).
- `components/projects/cenaVivaStartSpeech.test.ts` confere que o `art.ts` só importa o core.

## Build e prontidão do WebKit em CI (revisão Família, 12/12/2026)

O build de produção roda em uma etapa anterior ao Playwright, no mesmo runner. Os modos
`serve-e2e.ts --build-only/--preview-only` são exclusivos do checkout de CI: o recibo do build
confere SHA, execução, tentativa e porta, e exige o index gerado. Não há fallback para um
artefato de outra execução. `E2E_PREBUILT=1` escolhe a fase de preview; a prontidão continua
com120s e o job com20min. O fluxo padrão local continua build+preview no mesmo comando.

**WebKit com janela (xvfb, `PLAYWRIGHT_WEBGL_WINDOW=1`) e o trace (MP-35, 30/12/2026):** o teclado
e o mouse do Playwright passam pelo processo da interface do WebKit (`MiniBrowser`). Com telas de
jogo animadas, gravar as imagens da tela e as fotos do DOM no trace ocupa esse processo e cada
`keyboard.down/up` chega à página 0,3 a 0,8 s atrasado (a "soltura da seta atrasada" das quatro
telas Pygame Zero). As configurações dos exemplos de referência (as quatro telas animadas numa
página) usam `WEBKIT_WINDOW_TRACE` (`playwright.webkit-window.ts`: só a linha do tempo, a rede e o
console); `tests/multiplayer/webkit-window-trace.test.ts` confere. As salas online (uma tela por
janela) seguem com o trace inteiro: lá as imagens mantêm a janela de trás pintando, e os e2e que
esperam com `polling: 'raf'` nela dependem disso. Recibo: `docs/qa/multiplayer/MP-35-FIM-20261230.md`.

## Versões nomeadas dentro do projeto de blocos (Explorador e Construtor, 11/12/2026)

- `blockVersions` no documento (`@sistemazero/core/studio/block-versions`, só no clássico em
  JavaScript; chave OMITIDA sem versões): `{id, name, createdAt, blocksState}`, até 10 versões e
  256 KB somados (as mais antigas saem primeiro). Mora no META (é metadado conhecido em
  `projectMetadata.ts`), porque a abertura rápida lê o meta: numa partição que a abertura não lê, o
  autosave regravaria o projeto sem as versões. O preço é o meta maior (os tetos existem por isso).
- `projectStore.saveBlockVersion(name)` e `restoreBlockVersion(id)`: voltar guarda antes os blocos
  de agora ("Antes de voltar a …") e troca o `blocksState`; o `BlocklyPanel` recarrega e refaz o
  código. O saneamento (`sanitizeStoredBlockVersions`) passa cada versão pela allowlist dos blocos e
  deixa de fora a que não reconhece, sem impedir a abertura.
- A publicação tira as versões (`studioPublicProject` no member-shell). "Guardar como versão" do
  Construtor e a janela "Versões" (Explorador e Construtor, Estúdio livre) usam isto; as cópias de
  antes em Meus projetos seguem listadas com "Abrir". Mexer em `core/src/studio` muda o perfil do
  `studio-runtime` (`gen:validation-profile`).

## A marca "veio do Zappy" no bloco (Construtor, 11/12/2026)

- `blockly/zappyMark.ts`: no editor do Construtor (`StudioFeatures.construtor`), tocar num bloco do
  CATÁLOGO na resposta do Zappy arma a sugestão (`highlightStore.armZappySuggestion`, 10 minutos,
  um bloco só); o próximo bloco desse tipo que a criança puser na bancada ganha `{"szZappy": true}`
  no `data` (junto do que já houver, como o `szAssembler`), com desfazer (`updateBlockMetadata`).
- A marca é dado do projeto (viaja no `blocksState`: autosave, conta, publicação; o saneamento já
  aceita `data`). O selo roxo "Zappy" (`ZappyIcon`, sem `saveState`) e o contorno tracejado
  (`.sz-zappy-marca>.blocklyPath`, CSS posto uma vez na página) são derivados, como o cadeado.
- "Tirar a marca do Zappy" no menu do bloco marcado, só no editor ligado. Nas outras faixas a marca
  fica guardada sem aparecer. Carga e desfazer não marcam (`recordUndo` falso na carga).

## A aba "Jogar com a turma" (Multiplayer na escola, 23/12/2026)

- `multiplayerRooms: 'school'` (com `multiplayerOnline`) liga a mesma aba da criança como "Jogar com a
  turma" (`pro.dock.playWithClass`, `useStudioMultiplayerSchool`), com `OnlineRoomSection variant="school"`:
  sem convite nem código, "Quem vê a sala" com `online.classroom.className`, "da sua turma, pediu agora"
  e as recusas de `PLAY_WITH_CLASS` (`playTogetherCopy.ts`).
- O Estúdio da aula não tem a loja: no jogo JavaScript cujo motor abre a sala e ainda sem o
  Multiplayer, a aba aparece e oferece "Pôr o Multiplayer" (`installExtension`); outro motor mostra
  "Este motor ainda não abre a sala online."; no Python sem o Multiplayer, a aba não aparece.
  Vale nos formatos 2 e 3 do documento (ver abaixo).
- ⚠️ **O compilador das regras lê o JavaScript do formato 2** (`compiler/document.ts`, 24/12/2026):
  o Estúdio ainda grava o JavaScript no formato 2 (`createBlankProjectSnapshot`), e é nele que a
  criança põe o Multiplayer. O compilador (servidor, laboratório e porta da publicação) lê o formato
  3 pelo `StudioProjectDocumentSchema` e o JavaScript do 2 como está, sem conversão nem gravação; a
  sala leva o jogo como foi guardado. A conversão de `project-migrations/multiplayer.ts` NÃO serve
  aqui: exige uma release JavaScript de catálogo aprovado (não existe; os catálogos só têm Python) e
  recusaria o motor instalado numa versão fora dela. Recibo: `docs/qa/multiplayer/FORMATO-2-SALA-20261224.md`.
- Ensaio no navegador: `e2e/multiplayer-editor-online-school.spec.ts`
  (`playwright.multiplayer-online-school.config.ts`). A autora abre a sala pela página REAL do
  Estúdio da aula do tablet no app Kids (não pelo playground), depois de pôr o Multiplayer; os alunos
  entram pela entrada real do tablet (`e2e/fixtures/school-tablet-entry.ts`). O Turtle da escola
  segue na bancada do Python (`e2e-runtime/python-online-kids.spec.ts`, `&escola=`): no Python
  sem o Multiplayer a aba não aparece, e o modelo de aula não traz o Multiplayer.

## A aba "Jogar junto" da criança e a sala de quem entra (MP-45, 23/12/2026)

- `multiplayerRooms: 'child'` (prop do host, latchada; só com `multiplayerOnline`) liga a aba
  "Jogar junto" no `ClassicDock` com o Multiplayer instalado: `PlayTogetherPanel` monta só a
  `OnlineRoomSection` com `variant="child"` (texto em `editorHost/playTogetherCopy.ts`, convite
  como link pelo `online.invitationLink`, gerado ao abrir a sala; sem o código da sala da equipe;
  `PlayerSeal` com número, forma e cor). A loja oferece o Multiplayer oculto também nesse caso.
- A montagem do jogo da sala mora em `editorHost/onlinePresentation.ts` (`presentOnlineRoomGame`):
  a seção do editor passa o ambiente Python; a sala de quem entra não (Python recusa com
  `python-runtime`).
- `@sistemazero/studio/multiplayer-room` (`roomPlayer/index.ts`): `createRoomPlayer` para a página
  da sala do Kids (`enter`, `ready`, `start`, `end`, `leave`, `react`, `subscribeReactions`), com a
  política padrão da prévia e o jogo vindo da sala. A sessão (`labOnline`) ganhou `react` e
  `subscribeReactions`.
- A sala do jogo PUBLICADO (MP-45, 24/12/2026): `OnlineRoomPanel` é a tela da sala sem o editor (a
  `OnlineRoomSection` só cria a sessão e monta o painel); o subpath exporta `createRoomHost` (a
  sessão de quem abre, com o "projeto" fixo na publicação; `roomPlayer/roomHost.ts`) e
  `PublicationRoomSection` (a aba "Jogar junto" com `intro.published`). A página é a
  `/jogar/<id>/sala` dos apps (member-shell `SalaDoJogoPublicado`).

## Sala online do laboratório do Multiplayer (Etapa 6.4, 08/12/2026)

- Prop `multiplayerOnline` (`studio/multiplayer-online.ts`), latchada e só com `multiplayerLab`. Sem
  ela, a aba "Quatro jogadores" fica só com a sala local.
- `labOnline`: a criação leva a `idempotencyKey` do PEDIDO (a mesma em cada repetição até chegar uma
  sala; outro projeto, chave nova), e a entrada nova aborta a abertura que ainda estava pendente.
- `editorHost/labOnline.ts` + `OnlineRoomSection.tsx`: abrir a sala do projeto salvo, entrar com o
  código (`<sala>.<geração>`), pronto/começar, revogar ao trocar de projeto ou fontes, ao entrar
  noutra sala, ao perder o direito e ao sair. A tela usa `buildSavedMultiplayerDocument` com o
  projeto que o servidor conferiu e a execução online (`bridge/onlineExecution.ts`, a mesma
  interface de `localExecution.ts`). O bootstrap do iframe não mudou.
- A volta da sala ao lobby (`info.status === 'lobby'`: o Recomeçar, ou a rodada que o servidor tirou
  do ar) revoga a tela da rodada que acabou e tira o quadro, sem sair da sala; a tela nova só monta
  quando a sala diz que a rodada começou (no lobby, o último estado guardado ainda é o da rodada
  velha). Até 24/12/2026 a tela ficava "Jogando" no lobby e ninguém conseguia dizer "Estou pronto".
- Provas da ponte online no navegador (MP-21): `e2e/multiplayer-online-bridge.spec.ts`, na pilha do
  `playwright.multiplayer-online.config.ts` (fora do `playwright.config.ts`, pelo `testIgnore`), com
  a sonda só de teste `e2e/fixtures/multiplayer-online-probe/bridgeProbe.ts` (init script: guarda a
  porta e a função de cada execução do lado do host, forja pacotes e conta timers por ciclo; o lado
  do teste é `probeClient.ts`). A sala online do Turtle usa a mesma sonda para o executor antigo
  (MP-22, `e2e-runtime/python-turtle-online.spec.ts`).
- `@sistemazero/studio/multiplayer-saved-project`: as regras do projeto salvo compiladas no
  servidor (o mesmo compilador, descritor e kernel do laboratório; sem DOM; só JavaScript).
- Lote B do passo 3 (25/12/2026, `docs/qa/multiplayer/PASSO3-ONLINE-LOTE-B-20261225.md`): os cinco
  motores JavaScript online em ação (queda da borda e fim do direito com a tela aberta) e em turnos
  ficam em `e2e/multiplayer-editor-online-modes.spec.ts` (job `multiplayer-online-modos`); os
  `project.ts` dos ensaios do laboratório aceitam o modo das regras no argumento. O host do navegador
  (`multiplayer-client/src/host.ts`) acaba como `access-ended` quando a sala recusa a vaga com código
  de direito antes de encerrar, e manda de novo, na volta de uma queda, a última intenção de cada
  movimento. Nos turnos, a soltura fora da vez é recusada pelo kernel; desde o lote C2 (26/12,
  `docs/qa/multiplayer/PASSO3-KERNEL-CONTATO-TURNOS-C2-20261226.md`) o kernel solta o controle de
  quem perde a vez (`turns::release`), e o ensaio prova também a vez passando com a seta apertada.
  Desde 29/12 (`docs/qa/multiplayer/MP-34-KERNEL-FIM-20261229.md`) o fim da rodada (`result` ou
  `round end`) solta o controle de tudo o que anda (`turns::release_all`: o andar para, a queda
  continua) e a fase de turnos que vem de uma fase sem vez solta todas as vagas fora da vez.

## Pygame Zero na partida: a execução protegida do Actor (23/12/2026)

- A mesma corrente do Turtle (MP-30), com o motor como parâmetro: `nativeProtocol.ts`
  (`TURTLE_NATIVE`/`PGZERO_NATIVE`), `turtleWorkerOwner.ts` (`preparePythonNativeWorkerOwner`),
  `turtleFrameOwner.ts` (`createPgzeroFrameOwner`), `turtleFrameSession.ts`
  (`preparePgzeroFrameSession`) e `frameBootstrap.ts` (`readPythonNativeFrameData`). O motor vem
  sempre da extensão de tela do snapshot; o Turtle segue com as mesmas entradas e mensagens.
- Modo imediato: o Actor vinculado sai do desenho da criança no próprio `Actor.draw()`
  (`_sz._native_draw_guard`) e a camada da partida (`pgzero/hostPresentation.ts`, `adopt`) mostra a
  imagem dele pelo id do registro; atrasada, vale a aparência da definição. A pose confirmada é
  escrita direto no rect por `multiplayer/pgzero_native.py` (pixels a partir do centro, y para
  baixo); `Actor.__setattr__` trava `pos`/`x`/`y`/`angle`/`anchor` e o rect do Actor vinculado.
- **O laço redesenha com o que a sala muda** (31/12/2026, recibo
  `docs/qa/multiplayer/PGZERO-REDESENHO-20261231.md`). O Pygame Zero só chama o `draw()` com
  `update`, evento com tratador, relógio ou tela nova; um programa sem `update` (o exemplo de
  referência) deixava parado o que desenhava na pose do Actor. Na partida, a sala também é mudança:
  `_sz.request_redraw()` marca e o `game.py` consome (`_sz.take_redraw()`) no mesmo quadro. Pedem o
  vínculo novo e a pose confirmada que MEXE o Actor (`pgzero_native.py`, `claim`/`apply_pose`; a
  mesma pose não pede, e a comparação só olha números exatos) e, no ponto seguro de cada quadro
  (`interpreter.py`, `_checkpoint`), o aviso do dono da execução de que a sala mudou o que as
  consultas leem (jogadores, vez, fim, valores, equipes, rodada e vencedor; o tick sozinho não) ou
  entregou eventos ao programa: `takeChange()` da sessão do `backend.ts`, exposto como
  `native.changed()` pelo `turtleWorkerOwner.ts`, que só o `install_pgzero` liga
  (`_multiplayer_room_changed`/`_multiplayer_redraw`). O `poll` e o `authoring.py` NÃO mudaram: o
  `autoria.py` do pacote local é cópia exata dele (`gerar.ts --check`). Fora da partida, nada muda.
  Não ponha `update` vazio em programa de teste para esconder isso. Provas: `pgzero_native_test.py`
  e `pgzero_installer_test.py` (o laço sem `update`), `module_test.py`, `interpreter_owner_test.py`,
  `backend.test.ts`, `scripts/tests/python-pgzero-worker-owner.test.ts` e o `circuloNaPose` de
  `e2e-runtime/python-multiplayer-reference-examples.spec.ts`.
- Mexer em `pgzero/py/pgzero/actor.py`, `_sz.py`, `game.py`, nos `.py` de `multiplayer/`, no
  `backend.ts` ou no `turtleWorkerOwner.ts` muda a distribuição Python (release nova): rode
  `pgzero/__tests__/module_test.py` e `multiplayer/__tests__/pgzero_*_test.py` (CPython 3.14.2).
- A distribuição declara `python-multiplayer-pgzero-v1`; a release só abre o Pygame Zero na partida
  quando a entrada revisada pede `multiplayerPgzero` (`studio-runtime/scripts/python-promotion-plan.ts`).
  Registro: `docs/qa/multiplayer/PGZERO-EXECUCAO-PROTEGIDA-20261223.md`.

## pygame-ce na partida: o Sprite da criança (MP-41, 23/12/2026)

- A corrente do Pygame Zero com o motor `python-pygame`: ponte de canvas comum
  (`adapters/pythonCanvasRuntimeBridge.ts`, o motor é parâmetro; `pythonPgzeroRuntimeBridge.ts` e
  `pythonPygameRuntimeBridge.ts` são finos), `PYGAME_NATIVE`, `createPygameFrameOwner`,
  `preparePygameFrameSession`, `PYGAME_WORKER_ENGINE` e `install_pygame` com o controlador real.
- O personagem é um `pygame.sprite.Sprite` com `image` e `rect`. O jogo continua desenhando o Sprite
  nos pixels, na pose confirmada (`multiplayer/pygame_native.py` escreve o `rect.center`); a camada
  adota o ator (`adoptSprite`) e não pinta o corpo dele. A camada do renderizador só nasce no
  pygame-ce com a execução protegida (o solo continua com um canvas só). Sem imagem na aparência.
- ⚠️ No pygame-ce 2.5.7, `image`/`rect` do Sprite são propriedades que guardam em
  `_Sprite__image`/`_Sprite__rect`. A trava troca o `rect` vinculado por um Rect/FRect travado e
  guarda o setter da propriedade `rect` (trocar o rect mantém o centro confirmado).
- O recurso por motor mora em `runtime/python/multiplayer/engineFeatures.ts` (sessão do anfitrião,
  laboratório e promoção); o pygame-ce exige `python-multiplayer-pygame-v1`. Provas CPython com o pygame-ce real:
  `multiplayer/__tests__/pygame_*_test.py` (job `studio-python-extensions`). Registro:
  `docs/qa/multiplayer/MP-41-PYGAME-CE-20261223.md`.

## Raylib 2D e 3D na partida: o struct da criança (MP-42 e MP-43, 23/12/2026)

- A corrente do pygame-ce com os motores `python-raylib-2d` e `python-raylib-3d`: a mesma ponte de
  canvas (`pythonRaylibRuntimeBridge.ts` é fino), `RAYLIB2D_NATIVE`/`RAYLIB3D_NATIVE` (uma mensagem
  de uma extensão nunca vale na outra), `createRaylibFrameOwner`, `prepareRaylibFrameSession`,
  `RAYLIB2D_WORKER_ENGINE`/`RAYLIB3D_WORKER_ENGINE` e `install_raylib` com o controlador real
  (`multiplayer/raylib_native.py` + o controlador comum `pgzero_controller.py`).
- O personagem é o struct do pyray em que a criança guarda o lugar dele: `Vector2` ou `Rectangle`
  no 2D (pixels do centro da janela, y para baixo; o `Rectangle` mantém o tamanho), `Vector3` no 3D
  (unidades do mundo, y para cima, como o kernel). A trava troca `__setattr__`/`_assign` das classes
  do `_szraylib._structs` só na partida; o ponto seguro é o `end_drawing()`. Os structs não têm
  `__weakref__`: o controlador guarda a referência forte (`engine.reference`, até o limite).
- A camada (`pgzero/hostPresentation.ts`, `adoptRaylib`) é um canvas 2D por cima do WebGL do
  Raylib (`raylib/renderer.ts`, `presentation: true` só na execução protegida). No 2D desenha na
  Camera2D do último quadro pintado; no 3D projeta cada ator com a câmera do jogo (o ator leva `z`
  e o tamanho em unidades). A vista "seguir" (C ou `follow_player`) é a câmera do JOGO, nunca um
  zoom só da camada: no 2D a Camera2D do `begin_mode_2d` centraliza o próprio personagem (sem
  `begin_mode_2d`, nada se move), no 3D a câmera 3D mira nele (`Raylib3DHost.follow`). O toque 2D
  chega à ponte no mundo do jogo (a Camera2D desfeita). O cenário sólido parado do 3D (`scenery`)
  fica só com o jogo.
- Marcas `python-multiplayer-raylib2d-v1` e `python-multiplayer-raylib3d-v1` (`engineFeatures.ts`,
  promoção com `multiplayerRaylib2d`/`multiplayerRaylib3d`). Provas CPython:
  `multiplayer/__tests__/raylib_*_test.py`. Registros: `docs/qa/multiplayer/MP-42-*.md` e `MP-43-*.md`.

## Oferta de extensões JavaScript (L0, 08/12/2026)

- `extensionPresentation` em `StudioProps`, `LearningConfig` e `ProjectListProps` só organiza
  **novas escolhas**: `offeredIds`, `initialIds` (até dois) e `detail: initial | expanded`.
  Ausente conserva a vitrine anterior; `offeredIds: []` oferece nenhuma extensão. Python mantém
  seu catálogo verificado. `allowExtensions`/`allowedExtensions` continuam sendo os direitos
  de abrir, executar e importar; nunca usar a oferta para filtrar um documento salvo.
- A janela nova e o painel de extensões mostram as escolhas adicionais em **Mais criações**.
  Uma criação instala só o motor escolhido. Extensões já instaladas permanecem visíveis para
  continuidade, inclusive fora da oferta. Se a preferência chega com a janela aberta, a escolha
  atual permanece visível; se o direito ou a oferta a retiram, a pessoa precisa escolher de novo.
- `starter-blocks.ts` confere os blocos materializados de um modelo contra o repertório e o
  catálogo, antes de gravar. As áreas estruturais e sombras literais de fábrica conservam a
  semântica da paleta; conquistar um comando não autoriza os demais comandos do modelo.
  A conferência nunca saneia ou recorta blocos de projetos existentes. Os sete pontos de partida
  iniciam sem programas prontos; Cena Viva também prepara palco e elenco nos dados do projeto.

## Cena Viva: estados visuais e sinais (CV1–CV4, 08/12/2026)

- A extensão `cena-viva` 0.2.0 acrescenta oito blocos aos 23 anteriores, nas mesmas seis
  gavetas. Os tipos, campos e argumentos antigos continuam iguais. A gaveta com id `repetir`
  passa a se chamar "Repetir e decidir"; o id e a cor não mudam.
- **Vocabulário fechado:** `stateVocabulary.ts` concentra seis condições (`luz-acesa`,
  `luz-apagada`, `estrelas-0` a `estrelas-3`), três sinais (`sol`, `lua`, `coracao`) e os limites
  operacionais. Não há variáveis livres, expressão booleana, `senão` nem sinal com texto livre.
- **Decisão e término:** `eu.se(condição, function () { ... })` e
  `eu.repetirAte(condição, function () { ... })` usam o campo pictórico `COND` e o corpo `FAZER`.
  Consultam o estado na execução; estrelas significam quantidade **exata**. Repetir até testa
  antes da primeira volta (pode executar zero vezes), cede a interface e encerra somente a
  sequência responsável ao atingir 1.000 voltas ou 60 segundos ativos. A pausa não conta; uma
  guarda não executa a continuação nem uma comemoração.
- **Contagem:** `iniciarEstrelas(0..3)` define o valor atual e seu começo;
  `acrescentarEstrelas(1..3)` / `retirarEstrelas(1..3)` saturam no placar de zero a três;
  `reiniciarEstrelas()` restaura o começo escolhido (zero por padrão). O antigo `estrela()`
  permanece. `Quando juntar` reage somente a um acréscimo que muda o total para o alvo.
- **Comunicação:** `enviarSinal(sinal)` e o chapéu `sz_frame_cv_sinal` (`QUEM`, `SINAL`) usam a
  mesma figura. A entrega cede um quadro e não espera a conclusão do receptor. A trilha causal
  e o orçamento compartilhado limitam ciclos entre programas, inclusive por eventos de luz,
  estrelas, contato e troca de cena. Parar/reiniciar/descartar cancelam as entregas pendentes.
- **Uma semântica nos dois palcos:** o motor e a barra observável são comuns ao 2D e à mesa 3D.
  O início da contagem, o último teste e o sinal enviado aparecem quando usados. O placar atual
  permanece visível; o painel adicional não aparece em projetos que só usam os blocos antigos.
- **Persistência e aulas:** o catálogo continua sendo a fonte de tipos, validação de argumentos,
  importação, níveis, IR e Ponte. Os comandos novos usam o `cv:command` existente e seu corpo;
  não se amplia a união principal de `JSStatement`. A avaliação de objetivos visita esse corpo.
  O host continua responsável pelo repertório de blocos e pela extensão permitida.
- Quatro exemplos novos, um conceito por criação: "Pula com a luz", "A luz manda parar",
  "Monte seu céu" e "Chame o amigo". Os quatro exemplos anteriores permanecem. Ao alterar os
  exemplos, atualizar os contratos QA e regenerar o índice com `bun run gen:server-examples`.
- Provas: `cena-viva/__tests__/stateCodec.test.ts`, `runtimeStates.test.ts`, `stateWords.test.ts`,
  regressões em `codec.test.ts` / `runtime.test.ts`,
  `blockly/__tests__/cenaVivaExpansion.integration.test.ts` e
  `e2e/cena-viva-expansion.spec.ts` (Chromium, Firefox e WebKit).

## Cena Viva no jeito do Explorador (L8, 11/12/2026)

- **A dica**: com `features.explorador` num projeto da Cena Viva, a prévia põe
  `CENA_VIVA_EXPLORADOR_HINT` (`window.__szCenaVivaJeito = "explorador"`, `cena-viva/stageHint.ts`)
  junto dos scripts confiáveis. Só o Estúdio a tem: player, site exportado e conferência rodam o
  palco de sempre. O motor a lê no `setup` e o palco no `build`.
- **Bloco aceso**: com a dica, cada passo gravado guarda `l`, a linha do script do aluno (stack com a
  cauda `__SZ_USER_JS_TAIL`, como o `userFrame` do interceptor). O motor chama `stage.passos(linhas,
  volta)` (60 ms de junção; vazio quando nada roda) e o palco repassa as linhas à ponte
  `__szCenaVivaPassos` (`inputBridge.ts`, sem exigir toque: só inteiros). A prévia confere
  (`readCenaRunningLines`), grava `highlightStore.cenaRunningLines` (vazio a cada documento) e o
  `BlocklyPanel` acende os blocos pelo mapa de origem (`setCenaLitBlocks`, classe `sz-cv-aceso`, CSS
  em `cenaDrawerCss` no escopo `[data-sz-explorador]`).
- ⚠️ **Mapa de origem da cena**: `CenaCodeTools.body(statements, extra, line)` recebe a linha do corpo
  de cada "Quando"; antes todos os roteiros eram mapeados logo abaixo do `cena({` (o bloco aceso e o
  "Mostrar o bloco" apontavam errado). O código gerado não mudou.
- **Palco**: nome embaixo dos botões, Começo (volta casas e estrelas), Parar que deixa tudo onde está,
  "Estrelas" com o número (`data-sz-cena-estrelas`) e o selo "Repetindo: vez N de M"
  (`data-sz-cena-repetindo`). Catraca do motor: 67.800 (medido 66.947 em 15/12/2026, com as
  figuras novas do Pensa Faísca; era 59.500).
- **"Uma mudança, um teste"** (`components/preview/UmaMudancaUmTeste.tsx`, no `ClassicStage`) e
  **Versões** (`components/layout/ExploradorVersoes.tsx`, na `Topbar`, só com `config.extensions`):
  `uiStore.cenaRodadas` (a prévia soma a cada Rodar) e `uiStore.versoesAbertas`. A versão é cópia
  por `duplicateProject` com a lista em `localStorage` (`sz:estudio:versoes-explorador:<id>`).
- Testes: `cena-viva/__tests__/explorador.test.ts`, `components/blocks/faiscaEditor.test.ts`,
  `UmaMudancaUmTeste.test.tsx`, `ExploradorVersoes.test.tsx` e o "jeito do Explorador" de
  `PreviewIframe.test.tsx`.

## Virada, lote V6 (07/12/2026)

A nuvem das criações desta ferramenta vem da fábrica `creationsCloudFor` do member-shell
(`lib/canonical-creations-cloud.ts`): em `legacy`, a nuvem V1 de sempre; com a fonte canônica, o
transporte canônico, com as mesmas marcas. Detalhes: `docs/implantacao/escola/README.md`.

## A Cena Viva liberada e a nova criação com o palco (C7b-a, 07/12/2026)

- **Liberada:** sem `catalogVisibility: 'unlisted'` (e fora de `STUDIO_UNRELEASED_EXTENSION_IDS` do
  core, paridade em `extensions/unreleasedParity.test.ts`). Aparece na loja para quem tem a extensão
  em `allowExtensions` (quem ganhou os blocos dela). Colar blocos `sz_cv_*` num projeto sem ela
  continua recusado (`blockClipboard.ts`).
- **Nova criação** (`ProjectList.cenaVivaCreation?: 'faisca' | 'explorador'`, decidido pelo host):
  com a Cena Viva em `allowedExtensions` e o JavaScript liberado, começar um jogo abre a escolha do
  lugar (`projects/galeria/comecar-um-jogo.tsx`): "No palco" ou "Na mesa 3D" e, quando há outros,
  "Outro jogo", que abre os outros tipos ou o `NewProjectModal`. A escolha do palco: passa pelo `authorizeJavaScript('classic')`
  do host e cria pelo `projectStore.createProjectFromIR` com `cena-viva/starter.ts`
  (`cenaVivaStarterIR`: o palco nos dados `szCenaViva`, o gato pronto em cena e escolhido, nenhum
  chapéu). O nome é o padrão da lista ("Meu projeto N").
- **Revisão do C7b-a:**
  - **"Outro jogo" na Faísca** quando há outro jogo liberado (nada liberado é retirado): outra
    extensão em `allowedExtensions`, `pythonCreation` ou `ProjectList.cenaVivaOtherGames` (o host
    sabe dos blocos do núcleo). Com figura e "Ouvir", sem dica escrita.
  - **A pergunta é dita no toque de "Novo projeto"** (`ProjectList.openCreation` →
    `components/projects/cenaVivaStartSpeech.ts`), não num efeito da janela: o iOS recusa a
    primeira fala fora de um gesto. Todo texto falado tem também o "Ouvir" com toque.
  - **A falha é dita e escrita, em duas frases:** "não está liberado" para a recusa do servidor
    (`isStudioCreationRefusal`, `core/studio/creation-refusal`, que o host lança ao autorizar) e
    "confira a internet" para o resto.
  - **Janela leve:** as figuras usam `cena-viva/stageGrid.ts` (medidas, cena, gato e casa do
    começo, sem import) e `art.ts`; `stage.ts` reexporta as medidas e `starter.ts` as usa. O teste
    `components/projects/cenaVivaStartSpeech.test.ts` confere os imports da janela.
- **Um caminho para "projeto a partir da IR":** `projects/projectFromIR.ts` (`buildProjectFromIR`),
  usado pela galeria (`buildProjectFromKitEntry` delega) e pela nova criação.
- **Jeito da Faísca:** `resolveStudioConfig` desliga o passeio de primeiros passos quando
  `features.faisca` (é todo em texto). O host liga `faisca` só num projeto da Cena Viva, com
  `allowedModes: ['blocks']` (`member-shell/lib/cena-viva-band.ts`).
- Testes: `cena-viva/__tests__/starter.test.ts`, `projects/__tests__/ProjectList.cases.tsx` (a
  escolha do palco na Faísca e no Explorador e a janela de sempre sem a Cena Viva) e
  `studio/config.test.ts`.

## Cena Viva: a Ponte guarda quem entrou sozinho no palco (C7b-b, 07/12/2026)

- `CenaCastMember.auto?: true` (`cena-viva/stage.ts`) viaja nos dados do palco (`szCenaViva`), na
  IR (`cv:scene.stage.elenco`, no esquema de `cena-viva/ir.ts`; sem ele o `z.object` apagava a
  marca) e no código: `{ quem: "pronta:peixe", coluna: 1, linha: 2, auto: true }`. O parser só
  aceita a marca escrita `auto: true`; qualquer outra forma deixa a cena como código avançado.
- `resolveCenaStage` marca `auto` em quem entra sem casa guardada (citado por um bloco). Antes, a
  ida e volta pela Ponte transformava todo o elenco em escolha da criança (e quem saía dos blocos
  ficava em cena).
- O código gerado passa a trazer `auto: true` nos citados (o motor ignora a chave: lê só quem,
  coluna e linha). Código antigo, sem a marca, continua entrando pela Ponte (a casa vira escolha da
  criança, como antes).
- Teste: `cena-viva/__tests__/codec.test.ts` ("Ponte: quem entrou sozinho no palco").

## A marca da fala gravada (proteção do menor, 07/12/2026)

- `ProjectAsset.capture?: 'microphone'`: o `SpeechRecorderDialog` grava a fala com a marca pelo
  `addAsset` (`NewAssetInput.capture`, só vale em `kind: 'audio'`). O saneador de lista fechada
  (`sanitizeProjectAssets`) preserva a marca só em som e o `renameAsset` a leva junto (copia o
  asset). A marca é o ÚNICO sinal da voz da criança que os servidores leem
  (`@sistemazero/core/studio/recorded-voice`): um som `fala-1` enviado do computador é um som
  qualquer.
- ⚠️ `assertProjectContentPreserved`: um Estúdio de antes desta versão recusa abrir um projeto com a
  marca (campo desconhecido some no saneador). Só nasce em projeto da Cena Viva (liberada no C7b-a:
  publicar o Estúdio antes dos hosts que abrem o projeto).
- `Topbar`: com fala gravada, o Compartilhar fica inerte com a frase do core
  (`STUDIO_RECORDED_VOICE_REFUSAL`) e volta sozinho quando as falas saem do projeto.
- Testes: `SpeechRecorderDialog.test.tsx` (marca, renomear, só em som), `projectAssets.test.ts`,
  `state/editableProjectValidation.test.ts` (ida e volta do disco) e `Topbar.test.tsx`.


## A revisão de Maestria saiu (07/12/2026, trilhas por faixa, lote FK)

Saíram o subpath `./mastery-review-runtime` e `src/runtime/masteryReviewEnvironment.ts` (+ teste);
`contextEnvironmentCore.ts` não conhece mais o contexto `mastery-review` (só público e mural da
escola são "só executar").

## Jogo de Treino: extensão com áreas próprias (04/12/2026)

Extensão oficial `jogo-de-treino` (`official-extensions/training-game/`, blocos `sz_jt_*`, motor
`window.SZTreino`): jogos educativos de matemática e computação que a criança monta e depois joga.
Aparece no "Mais blocos" pela regra dos cursos de sempre (um bloco `sz_jt_*` em `studioUnlockBlocks`
liga a extensão; a equipe vê tudo). Repasse do que falta nas bibliotecas:
`docs/implantacao/fase-1/repasse-jogo-de-treino.md` (raiz do repo).

- **Áreas de extensão** (`blockly/extensionAreas.ts`): a extensão declara as próprias áreas num
  `ExtensionAreaSet` (`training-game/areas.ts`): "🎨 Aparência do jogo" (`sz_frame_jt_look`),
  "🧩 A regra do desafio" (`sz_frame_jt_rule`) e "🏁 Rodadas" (`sz_frame_jt_rounds`). É aditivo: as
  áreas do núcleo (`core/behaviorAreas.ts`) não mudaram, nenhum projeto salvo migra. O `buildIR`
  junta as três num único `jt:game` na seção `start`; o `workspaceState` devolve apenas um `jt:game`
  final para as três áreas lado a lado, preservando jogos anteriores e a ordem dos demais comandos.
  Os tipos seguem `sz_frame_<ext>_<área>` (`ExtensionAreaFrameType`) para a
  conferência de estrutura do core contar os blocos sem mexer no core. Outra extensão que precise de
  áreas próprias entra em `EXTENSION_AREA_SETS`.
- **Caminho na paleta:** `blockly/paletteMap.ts` percorre a mesma `trainingGameToolboxCategory`
  oficial que o catálogo e o editor. O Zappy recebe o caminho completo de cada `sz_jt_*`;
  as molduras `sz_frame_jt_*` continuam em Áreas do projeto. A prova de conformidade
  `paletteMap.test.ts` inclui essa extensão na toolbox real, sem afrouxar os níveis da aula.
- **IR em poucos nós** (padrão catálogo + codec do `scene-2d`): `jt:command`, `jt:event`, `jt:value`
  e `jt:game`. O catálogo (`catalog.ts`) é a fonte única de método, bloco, argumentos e família; as
  fachadas (`ir/schema.ts`, `parsers/js.ts`, `blockly/buildIR.ts`, `generators`) só têm ganchos de
  uma linha. Código gerado: `SZTreino.jogo({ visual: function () {…}, regra: …, rodadas: … });`.
- **A regra roda a cada rodada:** o motor chama `regra` de novo em cada rodada (sorteia, monta a
  pergunta e a resposta certa). Em "caixas", roda de novo para cada item ao classificar.
- **Começa sozinho**, sem tela de "Começar": a conferência por execução (`check-objectives.mjs` do
  studio-runtime) funciona sem mudar o Worker. Ciclo de vida: alvo `jogo-de-treino`
  (`SZTreino.runProject`), e o envelope está em `parsers/project.ts` (`GENERATED_LIFECYCLE_OPENERS`
  e o `restart` do contexto). ⚠️ Alvo novo de ciclo de vida precisa entrar ali, senão o projeto
  volta da Ponte como código avançado.
- **Artes prontas no seletor de imagem:** `blockly/fields/assetPickerBuiltins.ts` (registro puro,
  sem Blockly) + `FieldAssetPicker` com `builtins` no JSON do bloco mostram "Artes prontas" e
  "Meus desenhos". O bloco guarda `pronta:<id>`; a arte fica UMA vez na extensão (`art.ts`) e só
  vai para o projeto quando a criança pede para mudar no Pinta (`__szAddAsset` no `BlocklyPanel`).
  Nome sem `pronta:` é desenho do projeto, lido de `window.__SZGAME_ASSETS` na prévia.
- **Aviso de rodada:** `preview/inputBridge.ts` expõe `window.__szReportRound`, que manda
  `{ type: 'sz:round-played', round, total, correct, firstTry }` para quem hospeda.
- Cores: extensão `#0e7490` (azul-petróleo; o anil `#4f46e5` já era do Jogo 3D Avançado) e
  áreas `#164e63`.
- Testes: `training-game/__tests__/` (codec, motor com `new Function(trainingGameRuntimeSource)`,
  exemplos abrindo nas três áreas e voltando iguais) e `generators/__tests__/lifecycle.test.ts`.
- **Metadados guiados:** `blockly/blockMetadataEvents.ts` usa o histórico nativo para flags e
  marcas de cartões. Não criar segunda pilha de undo. `guidedMetadata.ts` faz a Ponte ficar de
  leitura quando há travas, lacunas ou cartões; editar código não pode apagar essas marcas.
  O montador só escreve em campos marcados/elegíveis de um workspace editável.
- **Arte oficial e prova remota:** `scripts/gen-training-art.ts --check` confere o Zappy empacotado
  em `art.generated.json` e `visual/celebration.generated.json` contra a origem canônica. A paleta usa a primeira imagem. Carregue a segunda apenas com o jogo para preservar o tamanho de abertura do editor. O workflow `studio-training-game.yml` executa
  `scripts/qa/training-game-browser.ts` nos três motores. Nenhuma suíte/build pesado local.
  Relatório: `docs/qa/2026-12-04-jogo-de-treino.md`; não confundir as 16 peças atuais com todas as
  representações da proposta, nem o motor com a conclusão das integrações P1-10/P1-11.

### O Jogo de Treino é o essencial do Realizador e do adulto (31/12/2026)

Decisão dela: o pacote essencial do **Realizador** (`core/essentialPackages.ts`), que é também o do
adulto do Família, trocou o Jogo 2D pelo **começo do Jogo de Treino** (trocou, não somou). A pessoa
já monta sozinha uma história com escolhas, o caminho do robô e as caixas com uma regra simples.
Contas e sorteios, padrões, "e / ou / não", dificuldade, tempo e os sons e recados de acerto e erro
ficam para os cursos.

- **Versão 2 do pacote.** TIRAR bloco exige versão nova: a concessão do members é congelada por faixa
  e versão, então quem já tinha a versão 1 fica com o Jogo 2D e ganha o Jogo de Treino.
- As três áreas (`sz_frame_jt_*`) não entram na lista: não estão no `SERVER_BLOCK_CATALOG` e aparecem
  quando a paleta oferece um bloco da extensão.
- **Projeto novo:** `JS_STARTING_EXTENSIONS` (`ProjectList.tsx`) oferece o Jogo de Treino também sem a
  apresentação da faixa (o Realizador usa o Estúdio original). Quem só tem essa extensão abre a janela
  com ela já escolhida (`initialExtensions` do member-shell); "Em branco" continua ao lado e continua
  em branco.
- **Pensa:** `jogo-de-treino` é um motor 2D em `core/pensa/limits.ts`. Sem isso, quem só tem o Jogo de
  Treino não conseguia fechar plano nenhum por blocos.
- **História com escolhas:** a consequência de uma escolha “repensar” ocupa o lugar da pergunta só até a
  escolha seguinte (`round.asked` em `runtimeMechanics.ts`). Antes ela continuava na cena de depois.
- Testes: `core/essentialPackages.test.ts` (os três jogos cabem no pacote; os outros exemplos não),
  `ProjectList.hostChrome.cases.tsx`, `member-shell/tests/studio-unlocks.test.ts` e
  `pensa-scenarios.test.ts`. O `e2e/pedagogical-presentation.spec.ts` procura a gaveta Jogo de Treino
  no Realizador (não há gaveta de Programação).

## Executor dos testes isolados (05/12/2026)

`bun run test` primeiro confere o executor com quatro testes Node, depois mantém os
mesmos arquivos, grupos, ordem e processos Bun de `scripts/test-isolated.mjs`.
`test-group-runner.mjs` reúne falhas de todos os grupos para expô-las numa rodada,
sem encerrar na primeira asserção. Qualquer exit não zero ou sinal reprova a suíte;
falha ao iniciar o processo continua lançando erro imediatamente. `--list` não executa
as suítes e mantém a descoberta original. Não substituir o CI obrigatório por essa lista.

## O canvas descartado não escreve no projeto (04/12/2026)

O callback de pós-carga em `BlocklyPanel` pertence ao efeito que carregou aquele canvas.
Ele confere `cancelled` antes de serializar ou regenerar: trocar de modo ou de layout pode
descartar o workspace enquanto o projeto continua aberto. Serializar o canvas descartado
produz um programa vazio e pode apagar blocos, IR e arquivos pelo autosave.
Regressão com Blockly e editor reais: `community-kids/e2e-lesson-layout/workspace-lifetime.spec.ts`,
incluída no CI obrigatório. Evidência e implantação: `docs/qa/2026-12-04-estudio-preservacao-entre-partes.md`.
Toda promoção segue os critérios de preservação das funcionalidades existentes em
`docs/ambientes-e-fluxo.md`, inclusive a conferência do artefato publicado e dos trabalhos anteriores.


## Compartilhar: a escolha do mural (29/11/2026, Famílias e Escolas, lote 17)

Contrato: `docs/familias-e-escolas/contratos/lote-17-mural.md`, seções 4.6, 13.2 e 15.3.
- **Adapter** (`studio/share.ts`): `walls?(signal)` → `StudioShareWalls {walls: StudioShareWall[]
  ({id, name, audience}), defaultWall}` (tipos exportados no índice); `StudioSharePublishInput.wall?`,
  `StudioShareStatus.wall?` (o mural do post de agora), `StudioShareResult.moved?` e
  `StudioShareResult.notice?` (aviso pronto do host).
  `STUDIO_CREATORS_WALL_ID` (`mural-dos-criadores`, interno) espelha o `CREATORS_WALL_SLUG` do core
  (o teste confere: o pacote não importa `@sistemazero/core/institutions` no pedaço do editor).
- **ShareDialog:** sem `adapter.walls` NADA muda (o adulto, a oficina ao vivo, os testes de antes).
  Com ele, a lista carrega junto com o `status` (`readShareWalls` confere a forma; leitura que falha
  ou forma torta = como sem `walls`) e o botão espera a lista. Zero murais: `share.wall.none` e o
  botão desligado. Um mural: sem escolha; com só o Mural dos Criadores o diálogo e o pedido são os
  de antes (`share.title`, `share.update.title`, `share.success.body`, sem `wall` no publish); outro
  mural sozinho usa `share.title.wall`/`share.update.title.wall`/`share.success.body.wall`/
  `share.intro.wall` e mostra quem vê. Dois ou mais: o `fieldset` "Onde publicar"
  (`share.wall.heading`, rádio `share-wall` com nome e quem vê), começando no mural do post de agora,
  senão no `defaultWall`, senão no primeiro; o `wall` vai no publish. O desafio do mês só aparece
  com o Mural dos Criadores escolhido.
- **Troca:** o post de agora (`status.wall`) num mural diferente do escolhido = a nota
  `share.wall.moveNote` (ou `share.wall.moveNoteUnknown` quando o mural de agora não está na lista,
  por exemplo a clínica que a criança deixou) no lugar do aviso amarelo, sem a intro de atualizar, o
  botão `share.wall.moveAction` ("Mudar de mural"), o `share.unchanged` NÃO segura o botão e o
  "Publicar como jogo novo" some (só vale no mural do post de agora; trocar de mural com ele marcado
  o desmarca). Sucesso com `moved`: `share.success.movedHeading`/`movedBody`; com `notice` (a troca
  entrou, a atualização do post não), a frase do host aparece embaixo, em `role="status"`.
- Chaves novas em `pt-BR` e `en` (paridade em `core/i18n/index.test.ts`). Testes:
  `ShareDialog.test.tsx`, bloco "onde publicar (lote 17)".

## LG07 — origem da casca e foco no WebKit (29/11/2026)

A página/executor vem sempre de Core classic-shell. Os layouts usam o user-agent só para
escolher a entrega: WebKit (também CriOS/FxiOS) recebe o caminho fixo
/v1/classic-shell/1.html da própria origem; Chromium/Firefox conservam o Worker em outro
site. WebKit recusa Element.focus na casca de outro domínio sem interação anterior; mudar
timers não remove a regra. Prova remota 46250229516: bytes idênticos na origem do host,
foco em 64 ms e ArrowUp nativa/trusted, sem clicar no jogo. Isso não oferece isolamento de CPU
em WebKit. Não duplicar o script nem criar seletor.

PreviewIframe só aceita a exceção local quando shellUrl é EXATAMENTE esse caminho fixo.
O validador de URL autoral/publicação continua exigindo outra origem, inclusive em WebKit;
originAdapter/requireIsolatedPreview continuam prevalecendo. O jogo interno conserva
sandbox sem allow-same-origin, admissão e gravação canônicas. A rota responde 404 com chave
desligada e 405 fora de GET/HEAD. CSP de embutimento self e X-Frame-Options SAMEORIGIN ficam
nessa rota exata; aulas/vídeos não recebem COEP global. Aceite definitivo só com endpoint
publicado e fonte/CI qualificados; experimento interceptado não substitui isso.

## LG07 — casca no perfil conectado (29/11/2026)

`PRIVATE_REGIONAL_PROJECT` é a identidade/capacidade de leitura do perfil, fornecida também a
projetos vazios. Não deve desativar a casca do Clássico. `PreviewIframe` continua admitindo os
materiais regionais pelo leitor canônico antes de montar o documento autossuficiente; a casca
apenas recebe esse documento por mensagem e o coloca no sandbox, sem armazená-lo no Worker.
Manter os hashes/pixels, limites, cancelamento do perfil e retenção do documento válido.
`originAdapter` e `requireIsolatedPreview` conservam seus percursos e restrições. A regressão em
`PreviewIframe.regional.test.tsx` cobre perfil real, escopo privado, ambos os motores e recusa
de material corrompido; a prova publicada deve usar também o app conectado, além do playground.

## Identidade portátil do motor (28/11/2026)

`createProjectRunContext` continua sendo a única implementação do ciclo de execução. O texto que
viaja no motor vem de `projectRunContextFactory.generated.json`, gerado com Bun 1.3.11 por
`gen:project-run-context`; não serializar a função depois da minificação da aplicação.
`check:pro-engine-copies` confere também essa origem e as equivalências registradas no Core.
O fixture publicado de 28/11 guarda a factory e o hash do chunk de staging que a emitiu; seus
sha256 mantêm as cópias intactas anteriores, sem atualizar arquivos autorais automaticamente.
A equivalência para a projeção regional exige o mesmo corpo do motor atual, não apenas qualquer
versão histórica conhecida. Os diagnósticos autorais e a recusa de cópias alteradas permanecem.


## LG05 — contratos portáteis na conversão Pro (27/11/2026)

A conversão dos motores 2D leva as declarações `.d.ts` para `src/sz-platform/`, junto do projeto. `scripts/gen-pro-runtime-declarations.ts` emite os contratos existentes de Game 2D, Avançado, mapas, objetos do Core e ciclo de vida; não manter assinaturas manuais paralelas. Ao alterar esses contratos, rodar `gen:pro-runtime-declarations`; o CI confere `check:pro-runtime-declarations`. O objeto do cenário sai estruturalmente do tipo inferido pelo schema, sem depender de Zod no projeto da criança.

`modes/pro/runtimeDeclarations.ts` atende conversão e BFF. Projetos Pro anteriores com motor intacto recebem os mesmos tipos na cópia derivada do build, sem alterar a árvore autoral; um caminho de tipos ocupado por conteúdo diferente é recusado e preservado. O Worker envia ao compilador hashes dos motores reconhecidos no inventário e dos materiais gerados já conferidos. O compilador revalida os bytes e conserva as verificações de sintaxe/importação; checagem semântica autoral continua inclusive nos arquivos fechados e nas cópias de motor não reconhecidas.

O serviço de linguagem do Pro também confere os hashes do inventário comum: bibliotecas compiladas recebem verificação de sintaxe, enquanto arquivos autorais e cópias alteradas conservam a checagem semântica. Uma prova antiga não isenta texto novo. A fonte do gravador único 8/nativo 9 só é promovida depois dos leitores; implantação e recibos ficam no plano LG05.

## Miniaturas dos modelos 3D (23/11/2026)

Pedido dela: no seletor de modelo do bloco só aparecia o 📦, e a criança escolhia pelo nome.
`three/modelThumbnails.ts` desenha cada modelo uma vez, na hora em que a grade do bloco
(`FieldAssetPicker`) ou a aba "Modelos 3D" (`ModelThumbnail` em `Models3DTab.tsx`) pede, e guarda a
imagem na memória da página (as últimas 64, chave = id + conteúdo). Nada muda no projeto.

- Um desenho por vez num único quadro WebGL 2 de 96 px; sem WebGL 2 o three.js nem é baixado e fica
  o 📦 (também quando o arquivo não abre). O modelo dos cursos (referência compacta) é resolvido antes.
- ⚠️ O enquadramento sai dos PIXELS do primeiro desenho (`recorteDoDesenho` + `setViewOffset`), não
  da caixa calculada: num boneco espelhado com ossos (o espelho do Molda) a caixa e o desenho não
  batem, e a miniatura saía minúscula num canto. Vazio ou encostado na beirada: afasta e tenta de
  novo (até 4 vezes).
- O three.js entra por `import()`: o seletor não o põe na carga dos modos
  (`initialBundleBudget.test.ts` conta só os imports estáticos).
- Provas: `three/__tests__/modelThumbnails.test.ts` (fila, memória, cursos, recorte) e
  `components/assets/tabs/Models3DTab.thumbnail.test.tsx` (a aba e a grade, com quem desenha trocado
  por `trocarDesenhoDasMiniaturasParaTestes`). O desenho com WebGL é conferido num Chromium de
  verdade (o happy-dom não tem WebGL).

## Regiões 3D e os exemplos grandes da galeria (22/11/2026)

Lotes 5 a 7b e 9 da conclusão do plano (especificação em
`docs/estudio-evolucao/regioes-3d-especificacao.md`; o jogo E em
`docs/estudio-evolucao/evidencias/jogo-e-regioes-2026-11-22/`). O que não pode regredir:

- **Pertença conferida na leitura.** A cena compilada traz `regioes` com as listas `nos`,
  `colisoes` e `aguas` de cada região; o compilador e o leitor usam a MESMA função pura
  (`calcularPertencaDasRegioes`/`conferirPertencaDasRegioes`, `molda-cenarios-core/src/compilar/schema-regioes.ts`):
  lista velha ou incompleta é recusada antes de desenhar. Fixture congelada nova
  `testing/contracts/molda-scene3d-regioes-v1.json`; a v1 sem regiões continua abrindo.
- **A carga por regiões mora no motor dos cenários e no SDK, nunca nos motores.** `carga: 'tudo' |
  'regioes'` (padrão `'tudo'`: o Arquipélago, o GLB único e a exportação portátil não mudam); o
  SDK do Estúdio (`three/scene3d.ts`) pede `'regioes'`. Cada regra mora num lugar:
  `REGRAS_DA_CARGA` (`molda-cenarios-core/src/compilar/carga-das-regioes.ts`) guarda só os números
  (0,5 m de tolerância, pré-carga até `max(40 m, câmera)`, descarte além de +20 m depois de 2 s), e
  as funções do mesmo arquivo decidem a região segura e as vizinhas sempre carregadas; o teto de 48
  malhas e 128 MiB por janela é o `LIMITES_DA_EXPORTACAO.janela`
  (`molda-cenarios-core/src/compilar/limites.ts`), contado por janela em `compilar/janelas.ts`; as
  novas tentativas em 1, 4 e 15 s são o `NOVAS_TENTATIVAS` de
  `molda-cenarios-motor/src/compilar/runtime-three.ts`, que também expõe o `estadoDasRegioes()`.
  O estado do jogo (moedas, placar) nunca descarrega; onde a região não carregou, vale o relevo
  global (ninguém cai). ⚠️ O céu do cenário (esfera de 3000 m na oficina) ajusta o raio a 90% do
  alcance da câmera no `quadro` do ambiente: a câmera dos motores 3D do Estúdio enxerga 1000 m, e
  com o raio fixo o céu saía preto (conferência no staging, 22/11/2026).
- **O bloco** "Quando … entrar na região" é o valor `event: 'regiao'` da regra `onGame` (não um
  membro novo da união, pelo TS2590) e o `onEnterRegion` nos três motores 3D (`SZGame3D.onEnterRegion` no Jogo 3D; no Mundo 3D e no 3D Avançado pelo objeto do próprio motor, a partir das regras comuns de `game3dRules`), pago com o
  `fisica.apoio` do SDK (`three/scene3dPhysics.ts`) no lugar do laço de apoio de cada motor. O campo
  `FieldSceneRegionPicker` lê as regiões da cena trazida e guarda o NOME.
- **Python:** o `cenario.py` carrega por regiões com as mesmas regras (casos compartilhados com o
  TypeScript em `runtime/python/raylib/__tests__/regioes-casos.json`, gerados por
  `scripts/gen-raylib-region-cases.ts`); os blocos de cenário do Raylib 3D só ligam com o recurso
  `molda-scene-regions-v1` da distribuição (`core/src/studio/python-runtime-features.ts`). O relevo de
  mundo grande (plano "Mundos de 2 km", lote 6): o `cenario.py` lê o campo (alturas e pesos em PNG
  com `zlib`) e monta pedaços com a cor no vértice (o Raylib do Estúdio não tem neblina nem o
  material do editor): completos até 1,5 pedaço do foco, grossos longe, um completo por quadro, nada
  atrás da câmera nem além de 1000 m. A conta é a de `molda-cenarios-core/src/compilar/relevo-pedacos.ts`,
  conferida byte a byte pelos casos `__tests__/relevo-casos.json` (`scripts/gen-raylib-relevo-cases.ts`).
  O Estúdio só pede o campo num projeto Python com o recurso `molda-scene-relevo-v1`
  (`scene3DRuntimeReadsRelevo`). No jogo exportado para o computador (raylib do pip) a malha de cada
  pedaço é memória do C (`_memoria`, solta no `unload_model`); prova local com o raylib instalado:
  `__tests__/cenario_nativo_test.py` (pulado sem ele).
- **Ordem segura:** leitores em todo lugar antes do escritor; o interruptor `CENARIOS_REGIOES` do
  Members (desligado por padrão) mostra a ferramenta Regiões e deixa o servidor aceitar `regioes`.
- **Exemplos grandes na galeria** (`examples/bigExamples.ts`): entram no grupo do motor com nome,
  descrição e capa, e o jogo só carrega no clique. O jogo D vem num pedaço do pacote; o jogo E
  (20 MB) mora no R2 do ambiente (`estudio-exemplos/jogo-e/<sha256>.json`, gerado por
  `scripts/gen-jogo-e-galeria.ts`) e chega pela rota do host (`exampleFilesBaseUrl`, no Kids e no
  adulto `/api/studio/example-files`, ligada por `STUDIO_EXAMPLES_ORIGIN`); sem o endereço o card
  não aparece, e o arquivo só abre com o tamanho e o hash certos (e com programa: arquivo de IR
  vazia é recusado). ⚠️ A galeria continua só para a equipe nos dois apps (decisão dela).
- ⚠️⚠️ **A galeria monta os blocos ANTES de o editor registrar as extensões do projeto**: o
  `buildProjectFromKitEntry` registra as regras (contratos) dos blocos das extensões do exemplo
  antes do `buildWorkspaceStateFromIR`. Sem elas o construtor não sabe que um bloco está fora do
  lugar (não o troca por código) e a carga inteira do editor falha com "Não deu para abrir estes
  blocos" (o jogo E no staging, 22/11/2026; `projects/KitGallery.placement.test.ts`). Teste de
  blocos sem navegador precisa das regras registradas, senão passa por sorte. O gerador do jogo E
  recusa qualquer linha que vire código cru.
- Provas: `e2e/engine-regions.spec.ts` (no `studio-engines.yml`), `moldaFullScenario.contract.test.ts`,
  os testes do bloco nos três motores, `__tests__/cenario_test.py`, `e2e-runtime/python-raylib.spec.ts`
  e `examples/bigExamples.test.ts`. O mundo do jogo E tem 384 m: 1 km passa dos tetos de hoje pela
  GEOMETRIA do relevo (um vértice por metro, nos lotes e na colisão do chão), não pelo chão pintado
  (2 px/m). Os mundos de 2 km: `docs/plans/2026-11-23-mundos-de-2km.md`. A medida numa placa de
  vídeo de verdade é local e com janela: `e2e/grande-gpu.spec.ts` (`playwright.gpu.config.ts`,
  recusa a placa emulada; a rota e os números saem de `src/medida/mundoGrande.ts`). No aparelho de
  verdade (o notebook simples do aceite) a medida é a página `/estudio/medida-mundos` do staging, só da
  equipe (CLAUDE.md do member-shell); o projeto dela sai de `scripts/gen-medida-mundos.ts`, e o mundo de
  2 km entra na galeria por `scripts/gen-jogo-e-galeria.ts --mundo mundo-2km`.

## O jogo D: o 2D de grande porte (22/11/2026)

O exemplo "Mundo das Portas" (lote 8 da conclusão do plano; detalhe e números em
`docs/estudio-evolucao/evidencias/jogo-d-2026-11-22/`): mundo do Pinta de 96 × 72 peças, seis
regiões, três cavernas, quatro casas, 14 portas, 603 entidades, só com blocos que já existem.

- **Tudo é gerado por código** (`scripts/jogo-d/` arte, cenas e sons; `scripts/gen-jogo-d.ts`):
  mudou a arte, uma cena ou `src/examples/jogoDSource.ts`? `bun run gen:jogo-d`. O
  `check:jogo-d` roda no `studio-engines.yml`, e o `jogoD.test.ts` compara os bytes também.
  ⚠️ `jogoD.generated.ts` (1,75 milhão de caracteres) fica fora do biome; não o importe de código
  do app sem pensar no pacote. O jogo D já está na galeria, só para a equipe, num pedaço do pacote
  carregado no clique (`examples/bigExamples.ts`, com `import('./jogoDExample')`).
- **Contratos das cenas que o programa usa**: porta com `destino` (nome do desenho) e `chegada` (id
  do objeto no destino, no MEIO de uma peça e nunca dentro de uma porta, senão o herói volta na
  hora: no mundo, a peça abaixo da porta; nas cavernas e casas, duas peças acima da saída); região
  `role: 'region'` com `vizinhas` em par e 1 px a menos na largura e na altura (o tocador confere
  as bordas incluídas; assim a borda comum fica numa região só); entidade com `chave`
  (`lugar/objeto`), porque o bloco "dado do objeto" não lê o id. Nenhum inimigo nasce a menos de
  `RAIO_SEM_INIMIGO` (6 peças) de uma chegada, do início ou do centro de uma região: ele persegue a
  140 px. ⚠️ Camada de tiles com `collision` é só de colisão: o tocador NÃO a desenha (a peça
  visível segura pelo `solid` do tileset).
- **A porta**: o programa sabe que trocou de lugar quando a porta usada não está mais entre as
  portas da cena (`!SZGame2D.mapObjects("mapa", "door").includes(porta)`): pela PORTA, não pelo
  nome, que num remix se repete ("Saída", "Objeto 3"; full review final). Destino quebrado: o `useMapDoor` avisa uma vez e nada muda. Chegada que falta: o herói fica no
  início do outro lugar e o resto muda.
- **Guardar**: uma chave só para o que foi pego (`jogo-d-pegos`, a lista unida por vírgula) e o
  `jogo-d-salvo` por último. ⚠️ O armazenamento da prévia aceita no máximo 500 chaves
  (`PRO_STORAGE_LIMITS.maxKeys`): uma chave por item quebrava a cama na prévia.
- Provas: `src/examples/jogoD.test.ts` (rodadas no motor de verdade, sem navegador) e
  `e2e/jogo-d.flow.ts` (`playwright.jogo-d.config.ts`, dois servidores: a prova e o Estúdio do
  playground). A sessão longa usa `JOGO_D_SESSAO_MS` (10 minutos no CI, pelo menos 3 voltas) e
  PÕE o herói em cada região e porta (não anda; quem anda é a prova de desempenho). O programa das
  provas de navegador ganha a sonda `window.__jogoD` (e o contador `__comecos`), só de leitura.

## Áreas do projeto no Python (22/11/2026)

O editor de blocos do Python tem as seis áreas do JavaScript (📦 🎛️ 🧩 ⚙️ ⚡ 🔁), que no Python
são TRECHOS do arquivo na ordem em que ele roda. Proposta aprovada e desenho técnico em
[`docs/plans/2026-11-22-python-areas-do-projeto.md`](../../docs/plans/2026-11-22-python-areas-do-projeto.md)
(substitui a área única "Programa", `sz_py_program`, que saiu). O que não pode regredir:

- **O código manda.** A área de cada linha vem do tipo da linha (`python/blocks/areas.ts`); o
  comentário `# 📦 Bibliotecas` etc. só acompanha, e quem o escreve e apaga é a fase 2 da
  transação visual (`python/language/areaMarkers.ts`). Comentário de área = linha inteira, coluna
  0, texto exato (espaço no fim não conta), nunca acima de shebang ou da codificação
  (`pythonModuleHeaderEnd`, PEP 263, linha 1 ou 2). As proteções de comentário só aceitam soltar
  um comentário de área (`droppedComments`).
- ⚠️⚠️ **Organizar nunca muda o programa.** Duas linhas com efeito nunca trocam de lugar; só
  troca quem só cria nomes e não pode dar erro, e o registro de tecla/relógio. Mexeu no modelo de
  efeitos de `areas.ts`? Rode `areas.differential.test.ts` com Python 3.13+ no PATH (sem ele a
  prova é PULADA com aviso, e verde não diz nada; o `analyzer.py` recusa tudo num 3.12). O 1º
  modelo mudava programas reais (revisão de 22/11, M1 a M12) e passou em todos os testes de tabela.
- **🎛️ são as constantes, ⚙️ as variáveis** (decisão dela, 22/11/2026): lista, dicionário e
  conjunto em MAIÚSCULAS com valores fixos vão para Configurações só se nada no arquivo os muda
  (`fixedValue` + `changedInPlace` em `areas.ts`; o `reach` diz a quantos `[…]` há algo que muda).
  Na dúvida (entregue a uma função qualquer, guardado noutro nome) fica no Ao iniciar. A troca de
  lugar é segura de qualquer jeito: a conferência só decide a área.
- **Todo programa cabe**: o ⚙️ Ao iniciar aceita qualquer bloco; a linha que não pode ir para a
  área dela fica onde está, com a nota `python-area` e "Levar para <área>". O bloco que liga ou
  desliga o jogo fica no fim, e tudo depois do laço do jogo é terminal.
- **Guardas** (`areaGuards.ts`): ignoram eventos com `recordUndo` desligado e as cargas; o
  conserto entra no MESMO grupo de eventos do gesto (um Ctrl+Z desfaz os dois). ⚠️ No workspace
  headless não há `isDragging` nem `moveTo` (são do `WorkspaceSvg`/`BlockSvg`): o `next build`
  do Kids reprovou por isso. ⚠️ Os eventos do Blockly headless chegam na tarefa seguinte; o
  teste espera um tique. O fim do jogo é o bloco que liga o jogo MAIS a cauda dele (o que vinha
  depois sem mexer no gesto): ele vai para o fim só quando o gesto mexeu nele ou pôs uma LINHA
  depois dele (nunca por uma edição dentro de uma linha que já estava lá), e os grupos do
  organizar (`PYTHON_ORGANIZE_GROUPS`) ficam de fora. ⚠️ O Blockly religa embaixo da pilha solta
  o que estava ali, e esse resto também recebe evento de movimento: é ele que separa a pilha nova
  da cauda antiga. MAIÚSCULAS só se o nome não existe em outro bloco nem já em MAIÚSCULAS.
- **Rascunho que não reabre fica guardado**: `preparePythonScratchRestoreKeeping` reabre bloco a
  bloco e devolve os que não reabrem crus (`kept`); o editor os passa a TODA gravação
  (`capturePythonWorkspace(…, kept)` e `commitPythonWorkspaceGesture({ keptScratch })`). Gravar
  só o que está na tela apagava o rascunho da criança.
- **Linha com `;`**: os comandos de uma linha são uma peça só no `statementMoves.ts` (andam
  juntos); o `;` sozinho no fim não prende a linha. A edição de vários comandos da mesma peça vai
  numa cópia só (`visualTransaction.ts` junta os filhos por cópia: o `composePythonCopiedEdit`
  recusa dois filhos na mesma cópia).
- **Layout fora do desfazer**: `pushOverlappingPythonAreas` (a área que cresce empurra a
  vizinha) roda com `Events.setRecordUndo(false)` e só fora do arraste.
- **Organizar sozinho só depois de carga vinda do código** (abrir, Ponte, modo Código), no
  primeiro `pointerup`/`focusin` nos blocos e só para quem edita; nunca enquanto a criança digita
  nem com um campo do Blockly aberto, e o pedido só é gasto quando organizou (`incomplete`).
  O `sz_organize` do JavaScript some quando o workspace tem `__szOrganizePython`.
- **Rascunhos**: áreas vazias e blocos soltos são rascunho e sobrevivem à Ponte; rascunho com a
  área antiga `sz_py_program` é descartado (não há alunos de Python).
- ⚠️ **Os exemplos do repositório só mudam junto com os recibos novos**: o catálogo entra no
  `codecOrderSha256` e o `check:python-visual-examples` do CI reprova. Por isso o bloco novo do
  Turtle (`sz_py_turtle_every`, lote 5) espera a requalificação. Pipeline: fixtures de edição
  (`scripts/python/example-edit-fixtures.ts --check`) → `organize-examples.ts --out <pasta>` →
  `requalify-gallery.ts` → `gen:*` → `check:*`.
- e2e (`e2e-python-editor/program-areas.spec.ts`, `workspace-layout.spec.ts`, job
  `python-browser-isolation`): clicar nos blocos procura um ponto LIVRE do
  `blocklyMainBackground` (num ponto fixo a paleta intercepta) e esperar a gravação pede 6 s sem
  mudança; as fixtures contam rascunho sem os `sz_py_area_*`. No Windows o servidor de provas
  exige Bun 1.4.3. As fixtures do `e2e-runtime` montam o programa NAS ÁREAS
  (`pythonVisualToWorkspace(…, { areas })`): no modo antigo de pilhas soltas o programa é gravado
  como rascunho. As configs `python-pgzero`/`-raylib`/`-pygame` não sobem o servidor de provas
  (suba `experiments/studio-python-runtime/server.ts` antes, porta 5297).

## "Mostrar o bloco" em projeto grande: corpos escondidos e abertura só para mostrar (22/11/2026)

Detalhe e números em `docs/estudio-evolucao/classico-em-escala.md` (seção do lote 2 da conclusão).
O que não pode regredir:

- **Cauda adiada (`blockly/deferredTail.ts`)**: o corpo escondido de um bloco recolhido continua
  adiado até ele abrir (`revealBody`, gancho em `setCollapsed`); `RenderedConnection.startTrackingAll`
  não liga conexão de bloco adiado; a medição do lote de desenho (`measuringOnce`) roda com
  `Blockly.Events.disable()` (desenhar um bloco recolhido refaz o rótulo dele, e isso saía como
  mudança de campo, no desfazer e na regeneração), mas o `triggerQueuedRenders` do `settle` roda
  com os eventos ligados (é ele que afasta pilhas soltas, e afastar sem evento escondia a mudança);
  o corpo comprido em volta do alvo é cortado depois do alvo + 1,5 tela
  (`renderAround`) e completado antes da unidade seguinte (`completeBodyAbove`); centralizar num
  bloco escondido para na unidade que o contém. ⚠️ A fronteira deixada dentro da função fica
  escondida quando a função (ou a área) é recolhida: `hiddenByCollapsed` olha TODOS os blocos
  acima, e o `revealBody` completa o corpo se algo embaixo já foi desenhado (revisão do lote 2).
- **Abrir só para mostrar (`blockly/transientExpansion.ts`)**: `revealBlockInWorkspace(…, {transient:
  true})`, só do `BlocklyPanel` (a busca, o cartão do palco, os Problemas e o Investigar; o cursor
  do código só seleciona, e o Python abre como antes). A abertura não emite evento; o
  `saveWorkspaceState` grava o bloco recolhido (`keepShownBlocksCollapsed`, na ordem de chaves do
  Blockly) até a criança mexer nele. ⭐ O gesto inteiro (abrir, centralizar, selecionar) roda no
  `withShowingScope`: um grupo de eventos PRÓPRIO, com o desfazer desligado, e a fila de desenho
  esvaziada antes de sair. O Blockly lê o grupo e o "vai para o desfazer" quando o evento NASCE, e o
  `bump` que o desenho faz nasce ali dentro: ele é reconhecido pelo grupo (`isBumpWhileShowing`,
  não grava layout), não entra no desfazer (apagava o refazer) e não tira a marca. ⚠️ Nada de
  relógio: a janela de 2 s de antes começava antes do desenho caro, e numa máquina lenta o evento
  chegava depois dela e o projeto salvo mudava (full review final). A gravação de saída e o Rodar
  ignoram a diferença só de posição (`differsOnlyInStackPositions` no
  `flushScheduledRegeneration`). ⚠️ Todo estado que
  sai do Blockly do Clássico JS precisa passar pelo
  `saveWorkspaceState`, senão a abertura vira mudança do projeto.
- Provas: `e2e/collapsed-reveal.spec.ts` (na config `offscreen-lifecycle`, três motores),
  `e2e/classic-reveal-scale.spec.ts` (o gesto no Reino Zero Ultra com a CPU 4× mais lenta: projeto
  salvo igual, "Desfazer" como estava e trabalho limitado), `transientExpansion.test.ts` (o grupo
  do gesto, o desfazer e o refazer) e as guardas do Blockly 12.5.1 no `deferredTail.test.ts`.

## Compartilhar de novo atualiza o jogo no Mural (20/11/2026)

O adapter do Compartilhar ganhou `status?({project, compare}, signal)` (`StudioShareStatus`,
exportado), `allowNewPost?` e `unchangedMessage?`; `StudioSharePublishInput` ganhou `keepCover?` e
`asNewPost?`; `StudioShareResult` ganhou `updated?`. O `publication.update` SAIU (o histórico só
restaura e desativa; pôr a versão de agora no link é o botão principal).
- **Topbar**: com `status` dizendo `published`, o botão vira "Atualizar no Mural"
  (`share.updateAction`; consulta leve `compare: false`, refeita ao trocar de projeto e ao fechar o
  diálogo).
- **ShareDialog**: abre pedindo `status({compare: true})`; já publicado vira "Atualizar no Mural dos
  Criadores" com a descrição, o título e a capa do post (`Cover` `current`, "Manter a capa de
  agora"), sem rascunho da IA, sem o desafio do mês (fica no mês da 1ª publicação) e com o aviso
  `share.unchanged` (ou o `unchangedMessage` do host) quando o jogo não mudou, que desliga o
  "Atualizar". "Publicar como jogo novo" mora num `<details>` "Outras formas de publicar", só com
  `allowNewPost`. ⚠️ Não use "Mais opções" ali: é o nome do menu ⋯ da barra. Uma atualização
  mostra sempre a própria tela de sucesso, mesmo com `onPublished`.
- **ProPublicationHistory**: "Versões do jogo", só restaurar e desativar; aparece também para o
  jogo clássico (o `playId` vem do `status.history`).
- Testes: `ShareDialog.test.tsx` (bloco "republicar atualiza"), `Topbar.test.tsx` e
  `ProPublicationHistory.test.tsx`.

## Cenários do Pinta nos jogos 2D: correções da revisão (18/11/2026)

O fragmento `map-2d` (blocos "Criar cenário do meu desenho", "Desenhar cenário", "Colidir com
cenário"...) serve ao Jogo 2D e ao Jogo 2D Avançado. O que vale desde esta data:

- **Variante do motor**: `''` (sem contexto) é o motor COMPLETO, com cenário; o motor sem
  cenário tem a chave `sem-cenario-pinta` (`map-2d/bootstrap.ts`), na convenção do
  `game-3d/platformKitVariant.ts`. A chave reduzida nunca pode ser `''`: para `''` o host troca
  o contexto por `undefined` (`extensions/runtime.ts`) e o completo volta. Era o defeito: todo
  jogo 2D levava os ~11 mil caracteres do cenário. O teste que vale é o do caminho do host
  (`map-2d/__tests__/hostVariant.test.ts`), não o do fragmento chamado na mão.
- **Tetos**: motor sem cenário nos tetos de sempre (422.500 e 415.000); com cenário, teto
  absoluto em `MAP_TWO_D_FULL_BOOTSTRAP_MAX_CHARS` (medido 431.468 e 419.766). Desde 21/11/2026 o Jogo 2D sai
  sem os comentários de bloco (`stripBlockComments`): tetos 369.500 bytes sem cenário e 393.500 (desde 22/11)
  caracteres com cenário (`docs/estudio-evolucao/motores-inventario.md`).
- **A pergunta "usa cenário?" é uma só** (`codeUsesPintaScenePlayer`, em
  `@sistemazero/core/studio/pinta-limits`, sem dependências porque entra no pedaço inicial):
  decide o motor E se a cena vai nos metadados do documento. `assetMetaManifest(assets,
  contexto)` recebe o mesmo `extensionBootstrapContext` do motor; sem contexto a cena vai (lado
  seguro). Jogo que não usa cenário leva só `hasScene: true`, e é por ele que o bloco antigo de
  mapa diz "é um cenário. Use o bloco Criar cenário do meu desenho". `tilemapFront` não vai ao
  documento: nenhum motor o lê.
- **Colisão no Avançado**: o motor lê `m.solid[idx]`, então o host passa objeto de índices
  (`{0:true}`), nunca `Set`. `map-2d/__tests__/engines.test.ts` executa o texto dos dois motores
  e confere o personagem parando no chão. Sem `@napi-rs/canvas`, `map-2d/runtime.test.ts` pula
  só os casos de pixel, com aviso no console.
- **Áreas** ("Quando entrar em área"): conferidas a cada quadro pelo relógio do host
  (`host.frame`), e também ao desenhar e ao colidir. Não dependem mais de desenhar a camada de
  trás.
- **Desenho com cena manda no mapa inteiro**: `tilemap`/`tilemapFront` que ele não traz SAEM
  do material (store e `mergeDrawingIntoAsset`), sem herança por geometria. `drawingNeedsSync`
  compara só bytes, cena e mapas; `tileset`/`sprite` são do Estúdio e não entram.
- **Orçamento**: a cena conta no total do projeto na escrita e na leitura
  (`projectAssetBudgetChars`). Na leitura, cena que não cabe sai sozinha, com aviso
  (`options.warnings` + console); a imagem fica.
- **"Jogar meu mapa"**: o início e o tamanho do mundo são blocos que leem a cena
  (`mapSpawn`, `mapSize`); nenhum número do mapa fica no programa.

## O redesenho do Estúdio clássico (08/11/2026)

Blocos e Ponte, JavaScript e Python, com as peças do Pro (proposta "Estúdio Clássico —
Redesenho", `docs/plans/2026-11-08-estudio-classico-redesenho-proposta.md`). Vale para todos os
hosts. Só CSS e API pública do Blockly 12 dentro dos blocos.

- **Rodar/Parar na barra**: `PreviewIframe` e `PythonEditorPreview` publicam fase + ações no
  `proRun` (sem barra própria); `ProRunControls` no meio da Topbar (fora do celular). O olhinho
  virou "Mostrar o jogo" no ⋯. `ClassicStage` (`components/preview/`) é o palco: título
  Jogo/Página/Programa, pílula, Jogo maior, tela cheia, cartões "Aperte Rodar" e "Opa, o jogo
  parou". A tela cheia é o MESMO botão para entrar e sair (`hooks/useFullscreen.ts`, que segue o
  `fullscreenchange`: sair pelo Esc também volta o botão), também na prévia do Python (23/11/2026). `useClassicStage` liga o `PanelGroup`, o `revealStage` e os pedidos do estreito.
- **Âncoras das aulas gravadas** (robô `palco-gravacao`): o Rodar da barra
  (`[data-live-target="studio-run"]`, que se chama "Rodar" ou "Rodar de novo" conforme a fase; o
  antigo "Atualizar o preview" do palco não existe mais desde o redesenho, conferido em 17/11/2026),
  selo "Salvo"
  (único; a frase da nuvem do host vai na dica, e a nuvem só aparece com aviso/erro), rótulos do
  Compartilhar, `iframe[title="Pré-visualização"]`, "Organizar blocos", o TEXTO dos rótulos das
  categorias (ícones vêm por classe/`::before`, nunca no texto), `.blocklyTrash` (no Explorador,
  `[data-sz-lixeira]`), um
  `studio-run` e um `studio-stop` visíveis.
- **Gaveta** `ClassicDock` (sempre à vista, fechada com contadores; no estreito vira a aba
  "Mensagens"): Mensagens do jogo (sem os erros, no JS) e Problemas (erro do jogo, código da
  Ponte que não vira blocos via `diagnosticsStore.codeIssue`, avisos de bloco, rascunhos).
- **Erro num caminho só**: a prévia guarda o 1º erro do documento (`errorKind: 'runtime'`,
  `errorAt`) e põe `highlightStore.runtimeMark`; `BlocklyPanel`/`PythonBlocklyEditor` marcam o
  bloco (`blockly/runtimeMark.ts`, `setWarningText` com id próprio + classe `sz-runtime-error`).
  "Mostrar o bloco" = `highlightStore.revealBlock` (centraliza só no bloco: `centerOnBlock(id,
  true)`). O Jogo 2D avisa o erro apanhado por `window.__szReportCaughtError` (o interceptor
  acha a linha do script do aluno no stack). Python: o `diagnostic` traz arquivo e linha.
- **Blockly**: `blockly/workspaceControls.ts` (lixeira e zoom mais altos por um componente
  posicionável invisível; desde 20/11/2026 também a lixeira POR CIMA dos blocos, que o Blockly 12
  punha antes da camada dos blocos, e os desenhos no `sprites.svg` do SDK, em vetor; baixado logo
  depois da injeção por `cornerSpacer.ts`, fora do pacote de abertura; até chegar, o CSS esconde os
  dois pelo `data-sz-controls="pending"`, que só os editores do Estúdio marcam); zoom 1,0 e blocos no alto na 1ª carga; `blockly/categoryNames.ts`
  (D3, nomes de exibição — a curadoria segue pela chave); `contextMenuWords.ts` (palavras de
  criança + "Perguntar ao Zappy", o "Arrumar blocos" nativo sai); `moreBlocksItem.ts` ("Mais
  blocos" no pé da paleta); a busca (`searchCategory.ts`) aceita um resolvedor por workspace
  (`__szSearchItems`, usado pelo Python).
- **Python**: `PythonBlocksHeader` (uma linha), paleta em coluna no computador,
  `literalTint.ts` (valores com o tom do bloco de extensão; aplicado também depois das cargas,
  que rodam com eventos desligados), abas da Ponte só `.py`.
- **Criar**: `NewProjectModal` em 3 estados; "Em branco" sem áreas nem extensão; Turtle/Pygame
  Zero instalados ao abrir (`python/extensions/startingExtension.ts`).
- **Passeio** `FirstStepsTour`: só com `features.firstStepsTour`, que SÓ o host do Estúdio livre
  liga (`studio-full-editor` do member-shell). O `StudioEditor` NÃO liga sozinho: ele também monta
  a oficina ao vivo e a demonstração da professora (o balão roubaria a tela compartilhada), e o
  playground dos e2e. Uma vez por perfil, sem roubar o foco.
- **Jogo escondido** (⋯ → "Mostrar o jogo" desligado, no largo): a prévia sai de cena; o
  `useClassicStage` publica no `proRun` um Rodar que traz o jogo de volta já rodando.
- **Erro do documento anterior**: o iframe guarda a mesma janela entre `srcDoc`s; a `PreviewIframe`
  só aceita `runtimeError` com `timestamp` depois da troca do documento (ref num layout effect).

## O redesenho do Studio Pro (08/11/2026)

Pedido dela: o Pro (JavaScript e Python) bonito, intuitivo e fácil para uma criança, no tema da
plataforma. Proposta aprovada no Canvas "Studio Pro — Redesenho"; mapa técnico em
[`docs/architecture.md`](docs/architecture.md) §"Redesenho do workspace Pro". Decisões dela:

1. **"Rodar / Rodar de novo / Parar" em TODA prévia**, também na Ponte Python clássica (família
   `run.*` do i18n). O player público continua com "Jogar", que é outra ação.
2. **O `print()` fica na gaveta "Mensagens do programa"**; no palco só a tela do programa e a
   "Conversa com o programa" do `input()`.

O que vale lembrar:

- ⭐ **Um botão manda.** Rodar e Parar moram no MEIO da Topbar no Pro (`ProRunControls`, lendo a
  store `proRun` da instância) e carregam os `data-live-target` da professora; no celular eles
  vão ao botão flutuante e ao par embaixo do palco. ⚠️ Sempre exatamente UM `studio-run` e um
  `studio-stop` na página (o cursor usa `querySelector`): no Pro a prévia Python não desenha os
  seus (`controls="hidden"`).
- ⚠️ **Parar no WebContainer mata install e dev-server, mas a posse do FS fica** (só sai no unmount
  ou na troca de projeto): Rodar de novo é rápido. O remoto, parado, só esconde o resultado e
  aborta o build em voo.
- ⚠️ **Regra 12 nos três tamanhos do Pro** (`proLayoutTier`: 1200/720): trilho, painel lateral,
  `PanelGroup`, gaveta e abas do celular são sempre o mesmo DOM. `ProWorkspaceLayout.test.tsx`
  conta uma montagem por painel através de largo → tablet → celular.
- **Vocabulário de criança, poder de profissional** (nada saiu, mudou de nome e lugar): Procurar,
  Arrumar código, Mapa do arquivo, Onde isto é usado, Trocar nome em todo lugar, Todas as ações
  (Ctrl+Shift+P agora abre de verdade), Ir para um arquivo, Fechar as outras abas, Trazer
  materiais, "Testar" no Python, "Abrir o terminal". Os nomes acessíveis que os e2e usam estão
  nos testes; "Comando Python", "Nome do novo item", "Novo nome do símbolo", "Conferir
  referências" e o `treeitem` com o caminho continuam iguais.
- **Materiais em UM lugar** (o trilho). A cópia recolhida "Usar materiais no código" saiu da
  janela "Materiais do jogo".
- **"Extensões" some do menu só no Pro em JavaScript** (o Python instala Turtle, Pygame e Raylib
  por ali). O Terminal some para o Python (não existe lá). "Atalhos do teclado" entra no modo
  Código.
- **`ProWorkspacePreferences.sizes` é `[código, palco]`** (tipo público); os três números antigos
  migram mantendo a proporção. `panel` e `bottom: 'repl'` são novos.
- A lista inicial usa `studio/shared-i18n.ts`, sem os dicionários `core/i18n/pro/`. O editor
  carrega o vocabulário completo; ambos respeitam o mesmo contexto de idioma por instância.
  Após a correção do review de 08/11, a lista mede 351 912 bytes crus e 114 511 gzip, abaixo
  dos tetos preservados de 380 000/120 000. O teste do bundle também guarda essa separação.
- Receitas `.sz-pro-*` e o token `--color-sz-joy` (o amarelo do Compartilhar no Pro) em
  `styles/studio.css`, só com tokens.
- **Full review do mesmo dia**, o que ficou de regra: o tablet ABRE com a gaveta fechada (só o
  largo abre o painel); o Esc da gaveta só vale dentro dela e fora de campos, menus e janelas; no
  celular os `data-live-target` só existem no que está à vista (o botão flutuante na aba Código, o
  par do palco na aba Jogo, nenhum nas outras); a aba do editor e as abas do celular são BOTÕES
  (`aria-current`/`aria-pressed`), porque uma `tablist` exige painéis; a gaveta só mostra o ✓ com
  a análise pronta; o "Experimentar comandos" depende só do portão do host (esconder "Mensagens
  do programa" não o leva junto); "Atalhos do teclado" só no Pro e só com o que vale ali (Ctrl+Alt+K
  com o Zappy, Ctrl+Enter no Python, ⇧⌘Z para refazer no Mac); cada árvore de arquivos tem a sua
  parada de Tab; `sizes` sempre volta somando 100, entre 20 e 80. "Mostrar na lista de arquivos" e
  "Deixar esta aba aberta" entraram no menu Mais (o teclado também fixa a aba temporária).
- **Folhas no celular** (`studio/sheet-context.ts`): o `Shell` liga `StudioSheetProvider` só no
  Pro abaixo de 720px, e o `Menu` e o `Modal` (portalados, fora do `[data-sz-pro-tier]`) trocam a
  forma do MESMO painel para `.sz-sheet` (`data-sz-sheet`); nada remonta ao trocar de tamanho.
  Vale para a Topbar e as janelas do Shell. Fora do Pro o contexto é `false` e nada muda.
- **Pinta e Molda nos Materiais**: com os adapters do host, a aba Imagens ganha "Trazer do
  Pinta" e a 3D "Trazer do Molda" (as mesmas janelas da "Materiais do jogo", lazy), só para quem
  edita; o material trazido fica escolhido. "Trazer", não "Desenhar": a galeria traz o que já foi
  desenhado, o Studio não abre o editor do Pinta. O Molda some no Python pelo próprio hook.
- **Comandos úteis do terminal** (`components/terminal/terminalCommands.ts`): Ver os arquivos,
  Ver as peças do jogo, Ver as bibliotecas, Instalar uma biblioteca (só digita `npm install `),
  Limpar a tela, Parar o que está rodando (Ctrl+C) e o "Travou? Reiniciar terminal", na faixa que
  só existe com o shell pronto. ⚠️ Sem `npm run dev`: o `server-ready` da prévia não filtra porta
  e trocaria a prévia para o servidor aberto no terminal.

## Studio dentro de um diálogo modal: `StudioPortalContainerProvider` (01/11/2026)

O `Menu` e o `Modal` portalavam para o `document.body`, e o Blockly também põe lá o editor de
campo, a lista de opções, o menu do botão direito e a dica. Dentro de um `<dialog>` com
`showModal()` (o Estúdio de desafio do Arquipélago) tudo isso ficava inerte. O host agora passa o
contêiner: `StudioPortalContainerProvider` (`studio/portal-container.tsx`, exportado no índice).
Sem ele, nada muda (`document.body`). Com ele, `Menu` e `Modal` portalam ali, e o `BlocklyPanel`
e o `PythonBlocklyEditor` chamam `blocklyPortalsInside` (`blockly/dialogPortals.ts`): um plano
fixo, sem tamanho, no canto da janela, dentro do contêiner, que recebe os portais e vira o
`setParentContainer` do Blockly; contagem por contêiner (largo e estreito podem montar juntos) e
o último a sair devolve tudo. Prova: e2e `e2e/modal-dialog-portals.spec.ts` com o playground em
`?modal=1` (`playground/modalHarness.tsx`); sem o provider, o "Colar blocos" do botão direito
aparece e não aceita clique. Teste do `Menu`: `ui-internal/Menu.portal.test.tsx`.

## Teclas dos controles de toque do Jogo 2D (29/10/2026)

Os botões do pad também entregam a borda à tecla canônica: direções para setas, A para
Espaço, B para x, selecionar para Backspace, começar para Enter e pausa para Escape.
`_dispatchGameKeyInput` é compartilhado com o teclado real; não despachar KeyboardEvent
sintético, que duplicaria a ação semântica. Os atalhos alternativos z/Shift/p continuam
atalhos físicos, sem disparos extras no toque. `onKey` recebe a borda; `actionDown` continua
sendo a leitura de ação mantida pelo dedo. Reinício durante a ação cancela o restante da
geração antiga. Provas em classicPlatformer.test.ts e no navegador dos quadros do Bosque.

## Desafio do Arquipélago (C02b, 30/10/2026)

`challenge-runtime` (`createArquipelagoChallengeRuntimeEnvironment`) é o núcleo contextual com o
contexto `arquipelago` (`audience`, `desafioId`, `revisao`, `projectId`) e SEM análise remota:
o Python clássico na Ponte usa o quadro de análise do próprio runtime. Recusa o REPL antes de
pedir; a decisão só aceita editar, executar e pausar. Teste: `src/runtime/challengeEnvironment.test.ts`.

## Revisão imutável de Maestria (25/10/2026)

`mastery-review-runtime` cria um ambiente Python de execução vinculado ao UUID da entrega e à
conta própria ativa da equipe. O navegador envia essa identidade e a operação (`execute`/`analyze`);
Members deriva runtime, subject e digest integral do snapshot persistido. Para galeria, o BFF
assina somente as chaves dessa cópia e Members materializa o projeto e seus assets com limites e
hashes. `contextEnvironmentCore` verifica identidade, contexto, digest e validade. A análise usa
apenas o parser da representação em blocos, sem conceder edição, LSP, assistência, exportação ou REPL. `PythonRuntimePreview` é
exportado para esse host: no Admin, executar a entrega e inspecionar seu código em `observer`
são superfícies separadas. Não usar `authoring` com um rascunho inventado para revisar entregas.

## O desenho da vaga de arte: `source: 'lesson-art'` (29/10/2026)

Etapa 4 de `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`. `ProjectAsset.source`
ganhou `lesson-art`: o desenho que a criança fez no bloco de Pinta da aula, posto pelo HOST
(member-shell) nos materiais do jogo com o nome da vaga. `sanitizeProjectAssets` o preserva (origem
desconhecida segue virando `upload`; `libId` continua só da biblioteca); a impressão do conteúdo do
core (`content-fingerprint.ts`) o ignora como ignora a biblioteca do curso, senão toda abertura
marcaria o projeto como mudado. Na aba Imagens ele aparece com o selo "Seu desenho da aula", sem
renomear nem apagar (o nome é o da vaga; o desenho volta a cada abertura) e sem as ações de peças.
O `addAsset` da store aceita o tipo mas grava como `upload`: só o host cria `lesson-art`. Testes:
`core/__tests__/projectAssets.test.ts`, `components/assets/AssetsPanel.test.tsx` (a aba) e
`core/tests/submission-up-to-date.test.ts` (a impressão, com anti-vácuo).

## Jogo 2D: o sprite guarda o nome da imagem (`imageName`, 29/10/2026)

O objetivo de execução da Chave do Farol passou a aceitar qualquer farol (os de fábrica ou um
desenho da criança, `docs/plans/2026-10-29-desenho-da-crianca-no-jogo-design.md`, etapa 7) e
confere que a imagem do farol MUDA ao vencer. O endereço da imagem (`sprite.image.url`) é um data
URL que pode passar dos 20 mil caracteres que o leitor do executor aceita, então o runtime agora
guarda o NOME curto: `sprite.imageName` (`runtime/sprites.ts`; `createSprite` com `image`,
`setImage`, e `null` em figura, animação, texto e ao destruir). Tipado em
`runtimeContract.ts`. Prova no executor de verdade: `docs/aulas-interativas-tecnico/qa/desafio-farol-browser.ts`
(correto, farol que não muda reprova, farol desenhado passa).

## A luz do Jogo 3D é a cor escolhida (27/10/2026)

O Jogo 3D cria em toda cena `AmbientLight` 2,1 + `DirectionalLight` 1,7 (`LIGHT_AMBIENT` e
`LIGHT_SUN` no runtime; vale também para o Kit Empilhar). Com a luz fisicamente correta o three.js
divide a luz por pi, e a soma antiga (0,6 + 0,9) mostrava ~78% da cor: tudo saía apagado. Medido
com os novos números, a frente sai com 0,99 da cor, o topo com ~1,03 e a face sem sol com 0,83.
Os blocos de luz da criança SOMAM a esta luz e não mudaram.
- A oficina do Molda (`molda/src/viewport/workshopLights.ts`) usa os MESMOS números;
  `game-3d/__tests__/workshopLights.test.ts` compara os dois pelo texto (os pacotes não se importam).
- ⚠️ O Kit Travessia (`setupCrossingLights`) ficou com a luz de antes: a paleta dele foi escolhida
  para ela, e com a nova a grama virava verde-limão.
- **Quem não faz sombra** (carregador comum dos três jogos 3D, `castsNoShadow` em
  `three3dModelsRuntime.ts`): a parte translúcida de um `.glb` (água, feixe de luz) e o material com
  `szSemSombra` nos extras (o chão de um cenário, uma folha aberta que faria sombra nela mesma nas
  encostas). Elas continuam RECEBENDO sombra. Sem isso, o mar translúcido da Ilha do Farol
  escurecia tudo embaixo dele num retângulo do tamanho da área da sombra.
- ⚠️ Mundo 3D e Jogo 3D Avançado NÃO mudaram: usam ACES (no renderer e no composer com bloom),
  ciclo de dia e noite e grama com shader próprio. Qualquer tone mapping desloca a cor (medido:
  ACES e Neutral mudam o matiz); igualar a cor lá é um projeto do pipeline inteiro, com revisão
  dos 34 exemplos.

## A vista do jogador no `frameScene` (28/10/2026)

Pedido dela na Ilha do Farol: câmera mais perto, zoom e girar. É do motor, sem bloco novo
(`game-3d/runtime.ts`, `placeFramedCamera`/`wireFramedControls`), e só vale no modo `framed`:
- Começa a 75% do enquadramento antigo e a proporção do painel conta no máximo como 1,2 (painel
  estreito não afasta mais a câmera). Mira em um quarto da altura, não na metade.
- Rodinha (`wheel` com `passive: false` e `preventDefault`, senão a página da aula rola) e dois
  dedos dão zoom de 0,35 a 1,6; arrastar gira (só depois de 4 px, para o clique continuar clique),
  elevação entre 0,2 e 1,25 rad; duplo clique volta. `touch-action: none` no canvas.
- A vista acompanha quem anda pelo `topDown` (`_framedView.focus`): 35% na vista inicial, 100% no
  zoom mínimo, nada no máximo. ⚠️ `controlWithKeys` gira as setas pelo ângulo da câmera SÓ no modo
  `framed` com ângulo diferente de zero: em qualquer outro jogo o movimento continua igual.
- O `orbitCamera` ("câmera em volta") já existia, mas é outro bloco: troca o modo da câmera e não
  enquadra a área. Testes: `game-3d/__tests__/beginner.test.ts` §"a vista do jogador".
- **Botões da vista (29/10/2026, pedido dela: "não estou conseguindo visualizar os controles"):**
  `framedButtons` põe no canto de baixo à direita do jogo uma barra (`role="toolbar"`,
  `data-sz-vista`) com aproximar, afastar, girar para os dois lados e voltar ao começo, os mesmos
  da rodinha, do arrastar e do duplo clique. Os botões têm `tabIndex = -1` e o `mousedown` é
  cancelado: o foco fica no jogo e as teclas continuam andando. Somem quando a câmera troca de modo
  (`activateCameraMode`) e saem da página no descarte do mundo (`_disposers`). Vale para todo
  projeto com "Mostrar a cena inteira", então para os cinco jogos 3D dos cursos (Ilha do Farol,
  Jardim Secreto, Moedas, Cabana e Ponte). O `platformHarness` ganhou `realDom` para o teste.
- **Nomes que a criança lê (28/10/2026, só o texto; campos iguais):** o bloco do `frameScene` é
  "Mostrar a cena … inteira" (era "Enquadrar a cena"; não começa com "Câmera" para não parecer um
  sétimo modo do "Câmera da cena …"). Mudaram junto: "Fazer … andar com as setas (ou WASD)"
  (`topDown`), "Animar …: parado toca …, andando toca …", "Levar … até x y z aos poucos"
  (`moveTowards`), "Colocar o objeto … em x y z" (`setPosition`), "Escrever na tela …" (o meio é
  "⊕ no centro") e "Reiniciar o jogo" (o mesmo nome do Jogo 2D) nas regras de jogo dos três 3D.

## Jogo 3D: quem anda com as setas respeita o "sólido" (29/10/2026)

Pedido dela: nos jogos 3D dos cursos o personagem atravessava a pedra e os coqueiros. Decisão
dela: usar o bloco que já existia, sem bloco novo. "Marcar … como sólido" (`setSolid`) só valia
para a física (`sz_g3d_physics`); agora também vale para o `topDown` ("Fazer … andar com as
setas"), e o bloco desceu para o `iniciante-3d` (`INICIANTE_3D_G3D`) e para a gaveta "Andar com o
teclado", logo depois de "Andar só dentro da área".
- **Uma caixa por PEDAÇO do modelo** (`solidParts`/`solidBoxes` no runtime): cada malha vira uma
  caixa no mundo, e as peças com `szSemCaixa` nos extras ficam de fora (folhas do coqueiro,
  pedrinhas do pé da pedra). Uma caixa só da pedra inteira cobriria a trilha e a chave escondida
  atrás dela. O sólido só barra o que sobe acima dos pés de quem anda (o chão não barra).
- Quem anda é medido pela caixa dele; um modelo (personagem) usa 60% da caixa na largura e na
  profundidade (a caixa tem os braços e a folga do Blender). Bater de lado DESLIZA (tenta só x,
  depois só z); quem já começou dentro de um sólido pode sair dele.
- Os cenários da Ilha (`docs/design/ilha-do-farol-blender/cenario.py`, `exportar_em_pedacos`)
  saem com a base juntada e marcada `szSemCaixa` e os obstáculos (troncos, rochas) como nós
  próprios; a pedra sai em quatro blocos. Os jogos da Ilha, Moedas, Cabana e Ponte marcam
  `cenario` e `pedra` como sólidos. O Jardim Secreto não precisou: o que ele tem fica fora da área.
- O robô do executor contorna os mesmos obstáculos (`ILHA_OBSTACULOS` + `recortarObstaculos` em
  `docs/aulas-interativas-tecnico/qa/ilha-do-farol-observacao.ts`); `ilha-obstaculos.test.ts`
  confere as caixas contra os GLB publicados. A área A da Ilha foi até x 1 (era 0,7): o corredor
  entre a pedra e o cais ficava estreito demais para o robô.
- O robô planeja a ida com um custo por CURVA (`planApproach3d` em
  `studio-runtime/runtime/check-approach-3d.mjs`, Dial sobre casa + direção; uma curva vale uma
  unidade de caminho): cada curva termina numa parada precisa com pulsos lentos, e a escada de seis
  trechos curtos em volta da pedra estourava os 7,5 s da ida ao farol (agora são três curvas). O
  teto de retângulos de chão da ida 3D subiu para `MAX_WALKABLE_RECTS` (32) no core.
- Testes: `game-3d/__tests__/beginner.test.ts` §sólido (parar, deslizar, sair, um pedaço por caixa).
- ⚠️⚠️ **O cubo de reserva do modelo não conta (29/10/2026).** `createModelFile` nasce como um cubo
  do tamanho do lado MAIOR e o `.glb` entra como filho; carregado, o cubo só perdia a tinta. Ele
  seguia medido: a área de toque do farol da Ilha (5,3 de altura, 1,8 de largura) virou um cubo de
  5,3 que cobria o cais, e o cubo do cenário (140) envolvia o personagem, que por começar "dentro
  de um sólido" NUNCA era barrado pela pedra (o sólido acima estava desligado na prática, e os
  testes não pegavam porque usavam cubo de reserva do tamanho do modelo). Hoje `isModelReserve`
  (o nó com `sz.modelRoot`) tira a forma dele de `boxOf`, `expandWithoutEffects` e `solidParts`,
  e `quietReserve` (`runtimeModelAssets.ts`) zera o `raycast` dele e das cópias: mira e clique
  só no modelo. Sem modelo carregado, o cubo segue valendo inteiro. Testes com cubo MAIOR que o
  modelo, provados por mutação: `gameRules.test.ts` (toque) e `beginner.test.ts` (sólido).

## O executor espera os modelos do Jogo 3D (28/10/2026)

O Jogo 3D publica `window.__szModelosPendentes` (quantos modelos ainda estão sendo lidos e
aquecidos, pelo `trackPending` do carregador comum em `game-3d/runtimeModelAssets.ts`). O
executor dos objetivos (`studio-runtime/runtime/check-objectives.mjs`, `waitForModels`) só
aperta a primeira tecla com zero e depois de uma janela de 2 s sem quadro acima de 400 ms: sem
placa de vídeo, o primeiro desenho com os modelos trava os quadros por 4 a 6 s, e teclas
apertadas ali não andavam nada. O robô de navegação 3D segura a seta nos trechos longos
(`check-approach-3d.mjs`). Declarado no `HOST_CONTRACT` do `runtimeTypecheck` do Jogo 3D.

**Mesa 3D da Cena Viva (07/12/2026, C7b-b):** a mesma espera vale quando o palco 3D da Cena Viva
se apresentou (`SZCenaViva.__palco === '3d'`, posto por `cena-viva/runtimeStage.ts`): a vista 3D
conta as peças do Molda no mesmo `__szModelosPendentes` (`runtimeView3D.ts`). O teste é
`usesSharedModelLoader` em `check-models-ready.mjs`; o palco 2D da Cena Viva não espera. Mudar o
nome ou o valor de `__palco` exige mudar o executor junto (e o perfil de validação do runtime).

## Jogo 2D: "Quando começar a encostar em algum do grupo" (29/10/2026)

Decisão dela, para o Poder "Moedas no caminho": alinhar o 2D ao 3D no encontro com GRUPO.
Antes, o catálogo inteiro foi conferido: o 2D tinha o evento sprite×sprite (`sz_g2d_on_overlap`)
e o laço por quadro "Para cada sprite do grupo que colidir" (`sz_g2d_on_sprite_group_overlap`),
mas não o EVENTO de grupo que o 3D tem (`sz_g3d_on_touch_group`). Bloco novo
**`sz_g2d_on_touch_group`** ("Quando o sprite … começar a encostar em algum do grupo …, chamando
de …", ⚡ Quando acontecer, núcleo de entrada do iniciante), IR `g2d:onTouchGroup`
(`spriteVar`/`groupVar`/`itemName`), runtime `onTouchGroup(() => sprite, () => grupo, (item) =>
{…}, id)`, o mesmo nome do 3D.
- Mora na MESMA tabela do `onOverlap` (`overlapHandlers`, `worldEvents.ts`): herda pausa,
  reinício, geração e o desligamento do handler que falha. Guarda o `Set` dos membros que
  encostavam no quadro anterior: um disparo por membro a cada encontro; quem sai do grupo sai do
  conjunto.
- O laço antigo não mudou (regra do bloco congelado) e continua para o que é contínuo.
- Catracas medidas e registradas: runtime cru 421.105 (teto 422.500), +4 parâmetros (1495).
- Testes: `game-2d/__tests__/touchGroup.test.ts` (provado por mutação) e
  `blockly/__tests__/gameCtxRoundtrip.test.ts` (Ponte).

## O recurso tem nome, sem "IA" solta (20/10/2026)

Pedido da dona, o mesmo dos dois apps (vocabulário completo nos CLAUDE.md de `community` e
`community-kids`): a tela diz **o Zappy**, **o Pensa** e **créditos** (no Kids, na tela da
criança, **ideias**). Aqui: `ZappyCredits` adulto "Vale para o Zappy e o Pensa." e "O Pensa usa
os créditos da sua conta."; `ProBuilderPanel` conta "passos do Zappy" (era "chamadas de IA") e
diz "não gasta créditos/ideias" pela `audience`; `ZappyPanel` "pode gastar mais créditos/ideias";
`ShareDialog` "Escrever com ajuda do Zappy" / "Gerar resumo com o Zappy" (quem escreve é o
Zappy: a rota `/api/studio/describe` usa o modelo e os créditos dele). Transparência para a
criança (decisão da dona): `ZAPPY_KIDS_DISCLOSURE` no topo do painel do Zappy, só fora do adulto:
"O Zappy é um assistente virtual, não uma pessoa da equipe." A IA de jogo (o computador
adversário) também saiu da tela: "computador", "robô adversário", "O jeito de lutar do chefe".
Ficam com "IA" só os prompts do modelo (`ai.ts`) e o módulo legado `src/ai/` (sem consumidor vivo).

## JavaScript e Python no Estúdio (conciliação, 18/10/2026)

`EditableStudioProject` representa as duas linguagens; `Project` continua sendo o tipo JavaScript legado. Projetos sem linguagem explícita continuam JavaScript. Documentos Python usam formato 3 e referência de runtime validada; não enviar seu código ao compilador JavaScript nem converter formatos por cast.

Os módulos Python, a paleta de Programação e a extensão Turtle são carregados conforme a linguagem do projeto. `StudioProjectPlayer` escolhe o player antes de carregar a cadeia de execução, inclusive na página pública. O ambiente Python vem da autorização do contexto (autoria, aula, sala, Estúdio livre ou publicação); nome de perfil e URL enviados pelo navegador não concedem acesso.

D2 (Sistema Zero Escola, 06/12/2026): `@sistemazero/studio/school-wall-runtime` (`createSchoolWallPythonRuntimeEnvironment`) é o ambiente de jogar do mural da escola: contexto `school-wall` do core (o envio, a revisão e a impressão), só execução (como a página pública), mas com quem joga no ator (`userId` da página). O host manda só o envio; nenhuma análise, exportação, terminal ou paleta.

Os objetivos da parte substituem a antiga atividade do bloco nas duas linguagens. `src/activity/python.ts` permanece como avaliador interno da simulação formativa do Admin; sua existência não restaura nota, atividade do bloco ou aprovação reportada pelo cliente. O estado e os gates restantes da implementação estão em `docs/superpowers/plans/2026-10-16-studio-python-execution-state.md`; testes funcionais isolados não aprovam desempenho.

## Pygame-ce no Estúdio (25/10/2026)

A extensão `python-pygame` roda o **pygame-ce 2.5.7 real** (a wheel do Pyodide) no mesmo worker
protegido do Turtle e do Pygame Zero. Arquitetura e limites: `src/runtime/python/pygame/README.md`;
estudo e decisões: [`docs/plans/2026-10-24-pygame-ce-study-and-extension.md`](../../docs/plans/2026-10-24-pygame-ce-study-and-extension.md).

- **A ponte é fina:** `_szpygame` só troca o que fala com o host (flip/update viram o quadro
  `PIXELS`, eventos, teclado e mouse, `Clock`, `set_timer`, mixer pela fila de áudio). O resto é o
  pygame-ce de verdade, então o jogo exportado roda igual no computador (`pygame-ce==2.5.7`, o
  mesmo da página). A exportação leva `pinta.py` e as fontes, nunca `_szpygame`.
- ⚠️ **O SDL do pygame avalia trechos de JavaScript com `eval`**, que a CSP do worker proíbe. O
  build troca esse `eval` por uma tabela de trechos APROVADOS (`scripts/python/approved-eval.ts` +
  `pygame/approved-js-snippets.json`, gravada por `record-pygame-js-snippets.mjs`). Wheel nova =
  gravar a tabela de novo; trecho fora dela lança `EvalError` com recado.
- **Material do Pinta vira dado no PNG** (`iTXt` `pinta`): o módulo `pinta` do aluno lê sprite,
  tileset e mapa (`carregar_sprite`, `carregar_mapa`). A galeria é desenhada por código em
  `packages/pinta/scripts/pygame-gallery/` (32 px, importada x2) e empacotada por
  `scripts/generate-pygame-games.ts` (`check:pygame-games` no CI). Blocos: `bun
  scripts/python/pygame-block-coverage.ts` grava os ids de cada jogo e exige zero nó opaco.
- ⚠️ **Os arquivos da galeria são LF.** O empacotador normaliza as quebras de linha; o script de
  cobertura também, senão o digest dos blocos não bate com o pacote.
- ⚠️ **Nome de módulo não é método.** `guardedAttributes` (`python/blocks/projection.ts`) separa os
  nomes que só existem num caminho de módulo (`pygame.image.load`, `pygame.draw.rect`) dos métodos
  de qualquer objeto: os primeiros só contam como substituição de API numa escrita sobre o
  módulo. Antes, um `self.image = …` num Sprite desligava os blocos de pygame do arquivo inteiro
  (o Space Shooter, de arquivo único, abria só com blocos genéricos).
- ⭐ **Escrita em atributo: UMA regra** (`python/blocks/scope.ts`, review de 25/10/2026; valia
  `self.fps = 12` num Sprite desligar o arquivo, porque `fps` é método do Pinta):
  1. Escrita nos namespaces do interpretador (`builtins`, `__main__`, `sys`) desliga o arquivo.
  2. Escrita DIRETA `self.<nome> = …` (alvo `Attribute(Name self)`, não cadeia) num método de
     INSTÂNCIA (sem `@staticmethod`/`@classmethod`/outro decorador além de `@property`), com o
     `self` nunca reatribuído, é estado do objeto e não desliga nada, qualquer que seja o nome.
     Dunder continua desligando; privado `_…` também, salvo numa classe que não pode herdar
     classe oficial (só bases da própria criança ou nenhuma).
  3. Escrita sobre objeto PROVADO de construtor oficial (`jogador = pygame.sprite.Sprite()`,
     inclusive o caminho com ponto) é estado do objeto: `jogador.image = …` é inofensivo; trocar um
     método oficial (`jogador.kill = f`) tira o bloco oficial SÓ daquele receptor, e só enquanto
     nenhum outro nome segura o objeto: com apelido ou passado como argumento, o arquivo inteiro
     desliga (regra que veio do staging na mesclagem com a Raylib). Objeto de classe da própria
     criança (`b = Bola()`, sem ancestral que possa ser oficial) também só mexe nele mesmo.
  4. Qualquer outra escrita de nome oficial que possa atingir um módulo (raiz módulo, alias de
     módulo, origem desconhecida, `self.x.y` quando `self.x` pode ser módulo, 1º parâmetro de
     método estático) continua desligando o arquivo.
  - **Método da criança não é bloco oficial:** `self.m(…)` não mostra o bloco oficial de `m`
    quando a família da classe (ela, as classes da criança que ela herda e as que a herdam)
    define `m` (`def`, atributo de classe ou escrita direta `self.m = …`), nem quando a classe
    não pode ser um objeto oficial. Objeto de classe da criança (`j = Bola()`) já não tinha prova.
    Receptor desconhecido (`self.heroi.desenhar(tela)`, parâmetro) segue mostrando o bloco: sem
    prova contrária, a escolha é a mesma de antes. ⚠️ Atributo de dado em `self` não conta fora
    do próprio objeto (contar faria `self.quadro = 0` apagar o bloco `folha.quadro(…)`).
  - Testes: `extensions/pygame/catalog.test.ts`.

> **Objetivos do Estúdio (18/10/2026):** a antiga atividade de auto-correção do bloco saiu ([`docs/plans/2026-10-18-objetivos-do-estudio.md`](../../docs/plans/2026-10-18-objetivos-do-estudio.md)): os antigos módulos JavaScript de `src/activity/`
> (runner, harness, sandbox, nota), `ActivityPanel`, `checksStore`, `studio/activity.ts`, a prop
> `activity` do `<StudioLesson>`, os tipos `LessonActivity`/`ActivityCheck` e
> `StudioHandle.getActivityResult()`. Quem confere agora são os objetivos da parte, no SERVIDOR,
> pelo `server-project-checks` (`evaluateStudioSectionObjectives`; `studioSectionCompletionIssues`
> recusa obrigatório que o `content.solutionProject` não cumpre). As menções a esses nomes mais
> abaixo são históricas.

> **Objetivos lidos no código (18/10/2026, etapa 2):** `blockly/codeIdeas.ts` procura as ideias
> de programação (laço, variável, função, chamada) na árvore sintática do Babel, para os objetivos
> valerem no projeto Pro (a árvore Vite, sem configuração nem `node_modules`) e no código digitado na
> Ponte (os nós `rawJS` da IR; sem IR, o `script.js`). `evaluateStudioProjectStructure` tenta o código
> primeiro e cai no avaliador de blocos; `usesBlock` segue só de blocos e a autoria o recusa no Pro.
> Com a Ponte liberada, a autoria não exige mais que o bloco da ideia esteja na paleta.
> ⚠️ **Só conta o que MUDOU desde o projeto inicial** (review da etapa 2): `codeIdeas` CONTA
> ocorrências e `codeIdeasPass(rule, ideas, baseline)` compara com o `initialProject` (os kits Pro
> já trazem laço e funções no modelo). Os três avaliadores recebem o `baseline?` opcional; o members,
> o "Testar agora" e o ensaio passam o projeto inicial do bloco. `studioSectionCompletionIssues`
> recusa publicar objetivo obrigatório que o projeto inicial já cumpre.

> **Objetivos que RODAM o jogo (18/10/2026, etapa 3):** subpath novo **`./server-check`**
> (`src/check/serverCheck.ts`, server-safe; o `serverProjectChecks.test.ts` trava o bundle):
> `prepareClassicCheckDocument(project, scope)` é o documento de prévia de sempre
> (`renderProjectToPreviewDocAsync`, perfil `strict`) com o **leitor de variáveis** que o
> `instrumentCheckScript` injeta no `script.js` (no topo do arquivo e no começo de cada
> `__szProjectRun`: lê pela closure, numa propriedade NÃO enumerável de `globalThis` com nome
> sorteado `__sz<24 hex>`; nomes `__sz*` do motor ficam de fora; código que não analisa volta
> igual; as linhas não mudam de número). Para isso o `renderProjectToPreviewDocAsync` ganhou
> `transformScript` (roda DEPOIS do `prepareProjectForHost`, que refaria o arquivo). Pro:
> `proCheckSourceFiles`/`proCheckBinaries`. A autoria (`projectCheckAuthoring.issues`) conhece
> `behavior`/`functionReturns`: 3D clássico (Jogo 3D, Mundo 3D, 3D Avançado ou `import three`)
> não roda no teste (sem internet); `value` só no clássico; `game` só nos kits Pro; função no Pro
> pede `module`, no clássico pede a Ponte. `evaluateStudioSectionObjectives(…, executed?)` recebe o
> resultado do executor; sem ele, objetivo de execução não passa. `studioSectionCompletionIssues`
> exige o gabarito quando há objetivo de execução e confere inicial/gabarito só na ESTRUTURA (a
> execução é do "Testar agora"; a publicação não depende do executor). O executor de verdade
> (Chromium) é testado em `src/check/__tests__/checkRunner.test.ts` (pulado sem Chromium).
> ⚠️ Review da etapa 3: todo nome interno do leitor começa com `__sz` (um `var g` escondia a
> variável `g` da criança e o teste lia o `globalThis`), e o leitor é CONGELADO numa propriedade
> não gravável (o jogo não troca o `get` por um que aprova tudo). A autoria também recusa função
> em 3D clássico (o arquivo inteiro para na importação do three.js), clique fora da tela do teste
> (`CHECK_VIEWPORT`, 1024×640), regra em JavaScript fora da Ponte e do Pro ou com erro de escrita
> (compila sem rodar; com CSP sem `unsafe-eval` não acusa) e parte cujos objetivos de execução
> somam mais que `EXECUTION_LIMITS.maxSectionWaitMs` (40 s, `executionRuleBudgetMs`).

> **Escrita com namespace explícito (10/10/2026):** `replaceLocalProject(project, {namespace})`
> captura o armazenamento antes de persistir. Os rascunhos das aulas usam `namespace: ''`, inclusive
> para cópias de conflito, sem depender do namespace que o Estúdio Completo ativou durante o download.

> Arquitetura e comandos atuais: [`docs/architecture.md`](docs/architecture.md).
> Este arquivo também contém um diário histórico; em caso de conflito, o mapa
> canônico, o código e os testes atuais prevalecem.

> **Player de jogos de aula (26/09/2026):** `StudioProjectPlayer.onReady` informa o `load`
> do documento final, nunca do placeholder. O bridge de preview envia `sz:game-interaction`
> à origem do host uma vez por documento, somente com teclado/toque real (`isTrusted`);
> Tab, Escape, modificadores, hover e restauração sintética não contam. As pontes opcionais
> `__szReportGroupClick` e `__szReportGameReady` atendem os jogos por alvos. O jogo exportado
> continua sem essas pontes do preview; não ampliar o sandbox ou a CSP para esse recurso.

> **As setas do jogo não rolam a página de fora (03/10/2026):** relato dela, no jogo pronto da
> aula, andar com as setas rolava a aula junto. A seta que o documento do iframe não tem o que
> rolar SOBE para a página que o embute, e nenhum runtime de jogo cancelava a tecla; o host não
> alcança esses eventos. `preview/scrollKeyGuard.ts` (`buildScrollKeyGuardRuntime`, string pura,
> `trustedScriptTag` no `<head>` logo depois do `inputBridge`) cancela o padrão de setas, Espaço,
> PageUp/PageDown e Home/End SÓ quando nada no jogo consegue rolar NAQUELE SENTIDO (nem o
> documento, nem uma caixa rolável em volta do foco). ⚠️ O sentido conta (com o documento do
> jogo no fim, a próxima seta para baixo também subiria para a aula), e `overflow: hidden` no
> `<html>` ou no `<body>` (que propaga para a janela) quer dizer "não rola", mesmo com o canvas
> maior que a janela: é o caso comum dos jogos, e o full review do lote pegou a primeira versão
> deixando a tecla passar ali. Ficam de fora: campos e controles que usam as teclas (texto,
> seleção, slider, menu, abas, áudio e vídeo com controles) e o Espaço em botão ou link (é o
> clique). Custo no documento: ~2 KB (o Reino Zero mediu 738.281 de 790.000). Só `preventDefault`,
> nunca `stopPropagation`, na CAPTURA do `window`: o jogo continua recebendo a tecla. Vale no
> jogo pronto, no Estúdio da aula, no editor e na página pública de jogar; o site EXPORTADO não
> tem a guarda. Testes: `preview/__tests__/scrollKeyGuard.test.ts` + a rede da crase; e2e no kids
> (`e2e-scenes/project-play.spec.ts`, provado por mutação: sem a guarda a página foi de 122 a
> 1800px).

`server-project-checks` (12/09/2026) expõe validação de autoria e avaliação estrutural para
Members/Admin. Importa apenas contratos puros do catálogo e Core; o teste de bundle rejeita
Blockly, React e Monaco nessa fronteira. Cores de categorias, nomes de extensões de blocos,
tipos de toolbox e vocabulário de campanha vivem em módulos puros, reexportados pelos módulos
anteriores. O catálogo inclui conexões e parâmetros; sombras de valores são reconhecidas pelo
contrato de saída do bloco e a simulação usa o mesmo avaliador do servidor.

> Sempre consulte o Context7 (docs atualizadas) antes de mexer em qualquer lib/framework, e use Octocode para pesquisa/exploração de código no GitHub.

IDE educacional embarcável (Sistema Zero Studio) — biblioteca INTERNA do monorepo, consumida como TS source (modelo do `@sistemazero/ui`). Migrada do repo standalone `sistema-zero-studio` em 2026-06-10; os 11 sub-packages `@sz/*` viraram pastas de `src/` referenciadas por subpath imports `#core`, `#ir`, `#blockly`, `#monaco`, `#parsers`, `#generators`, `#preview`, `#extensions`, `#official-extensions`, `#ai`, `#ui` (ver `imports` no package.json).

## O que é

Editor com 3 modos — Blocos (Blockly), Código (Monaco) e Ponte (sync bidirecional blocos⇄código via worker de reverse-parse) — + preview sandbox, console, terminal (WebContainer), painel de IA (OpenRouter) e extensões.

**Missões do Pensa:** `StudioEditorProps.taskSession?: StudioTaskSession` recebe o contrato compartilhado `PensaMissionSession` de `@sistemazero/ui/pensa-mission-session`. O nome da prop permanece uma integração de editor; seu conteúdo é a missão canônica, sem passos ou schemas locais.

`TaskGuidePanel` usa `PensaMissionPanel` e mostra objetivo, regras, conferências, referências e anotação “Onde parei”. A preparação instala as extensões recomendadas somente após clique, através de `findExtension`/`installExtension` e da store da instância atual. Extensões já instaladas não duplicam; conflitos aparecem como recado. A mesma criação, assets, código e histórico de undo permanecem no editor.

`withTaskSessionSave` chama o flush antes de concluir, continuar, pedir ajuda ou voltar. Falha de gravação impede a ação e permanece visível com o painel recolhido. A confirmação da gravação na conta e a evidência das extensões são responsabilidade do host/BFF. O Studio não cria progresso fictício nem decide a próxima missão.

A sessão não é latchada no `StudioCore`: uma atualização do progresso substitui o painel sem remontar o editor. O host abre `/estudio?missao=<id>` ou `/estudio/pro/<id>?missao=<id>`, sempre no jogo canônico `pensa-<32 hex>`. A entrada, saída ou troca de jogo Pro usa troca completa de documento; trocar apenas a missão no mesmo jogo mantém o editor montado. O Pro não instala extensões de blocos.

O desenho, os estados e a acessibilidade vêm de `@sistemazero/ui/pensa-mission-panel`. "Mais opções" ocupa o mesmo lugar (`use-lugar-das-opcoes.ts`): enquanto ela está aberta, a missão é a linha do pé. Testes: `src/studio/TaskGuidePanel.test.tsx`; salvamento/navegação canônicos ficam em `community-kids/tests/pensa-mission-session.test.tsx`. Especificação: [reestruturação do Pensa](../../docs/plans/2026-10-16-pensa-reestruturacao-spec.md).

**API pública** (`src/index.ts` — TUDO fora dela é interno; Fase 5 somou
**`importProjectSnapshot(raw, {name?})`** — `src/projects/importSnapshot.ts`, importa um snapshot
jogável/`.szproject.json` como projeto NOVO no namespace atual via `importProjectFromJSON` do
projectStore, com `name` opcional sobrepondo o do snapshot — é o "Fazer a minha versão"/remix do
Mural kids; o host chama `setStudioStorageNamespace(viewerId)` ANTES): DOIS componentes finos sobre um **núcleo comum** (`StudioCore`, interno) — `<StudioEditor>` (editor COMPLETO independente; sem conceito de aula/atividade; desde 07/2026 TAMBÉM aceita as props de curadoria `StudioLearningProps` — o kids abre o `/estudio` com o degrau derivado do RANK via `resolveStudioTier` do member-shell; `level` aceita a escada NOVA de 6 (`iniciante-2d`…`avancado-3d`) E os 3 valores legados (normalizados na fronteira `resolveLearning`); sem `level` segue o default `avancado-3d` [topo], zero regressão) e `<StudioLesson>` (bloco de AULA configurável: curadoria de aprendizado `level`/`allowBlocks`/`allowCategories`/`allowLevelReveal` + defaults restritos terminal/IA/profissional/export/download OFF + prop `activity` fiada p/ a auto-correção). Ambos uncontrolled (`initialProject` + `onChange`/`onSave`/`onError`; `persistence: 'local'|'none'|adapter`; `allowedModes`/`initialMode`; `theme`/`locale`; `limits`; **`share?: StudioShareAdapter`** (liga o botão Compartilhar); `ref` → `StudioHandle`). `<Studio>` (+ `StudioProps`) **@deprecated** = alias do `StudioCore` (compat; migrar p/ Editor/Lesson). Também: `<ProjectList>` (IndexedDB local; aceita `theme?` p/ o host FIXAR claro/escuro e esconder o toggle — espelha o `theme` do Editor/Lesson), `createLocalPersistenceAdapter`, **`setStudioStorageNamespace(ns)`** (namespeia o IndexedDB local por VIEWER — app-agnóstico: o host seta o id do perfil (kids) OU da conta (adulto) ANTES de usar a `ProjectList`/editor; vazio = store histórico `sistema-zero-studio`; é o que isola a lista do Estúdio Completo entre perfis/contas no mesmo navegador — a lição reseta p/ `''`), `createEmptyProject`, `prefetchStudioModes`, os tipos `LessonActivity`/`ActivityCheck`, **`captureCoverFromProject(project)`** (capa PNG da vitrine "Mural dos Criadores" — `src/cover/coverCapture.ts`: roda o projeto num iframe via `buildPreviewDoc` + harness que fotografa e posta ao parent autenticado por `ev.source`. **DUAS passadas:** (1) **canvas** — lê o MAIOR `<canvas>` com `toDataURL` (jogos 2D/3D), pipeline atual; (2) só se a 1ª voltar `null`, **DOM via html2canvas** carregado do esm.sh DENTRO do iframe (`extensionImports.html2canvas` → importmap + origem no `script-src`, igual ao `three` do Jogo 3D) rasterizando o `document.body` — cobre páginas HTML/CSS sem canvas. ⚠️ o iframe NÃO usa mais `visibility:hidden`/off-screen (parava o rAF → "sem foto" nos jogos): fica na viewport com `opacity:0`. Canvas tainted/timeout/falha do html2canvas → `null`, o chamador cai na capa do admin / upload; mesmos invariantes do `runSandboxChecks`, NUNCA `allow-same-origin`/`targetOrigin` no postMessage; happy-dom não roda o iframe → verificar em BROWSER real), **`<StudioProjectPlayer project>`** +
**Atualização 10/08/2026 da captura descrita acima:** a segunda passada não usa mais html2canvas/esm.sh;
usa `preview/domRasterizerRuntime.ts` (SVG/foreignObject) em comum com o snapshot e cobre DOM-only.
**`renderProjectToPreviewDocAsync(project)`** (`renderProjectToPreviewDoc` = alias depreciado; player AUTÔNOMO do jogo — só roda o jogo num iframe sandbox,
autostart, SEM editor — para a página PÚBLICA de jogar do community-kids; subpath LEVE
**`@sistemazero/studio/player`** = só a cadeia de preview, sem Monaco/Blockly), o adapter
**`StudioShareAdapter`** (botão "Compartilhar" — ver seção própria), e o CSS
`@sistemazero/studio/styles.css`. **Como consumir: ver `docs/embedding.md`** (transpilePackages, `@source`, ssr:false, headers do terminal).

**i18n por instância:** `StudioI18nProvider` cria um tradutor puro para cada
`StudioCore`; `locale="en"` usa o dicionário inglês real e duas instâncias na
mesma página não disputam singleton. A store recebe o mesmo tradutor na factory.
O inglês não vem com o Estúdio: `StudioCore` carrega `core/i18n/ingles.ts` sob demanda (nenhum app usa,
e ele pesava no editor de toda criança). Teste que lê o inglês sem o `StudioCore`
chama `acrescentarIngles`. Import dinâmico que alcança o `StudioCore` muda a divisão dos arquivos e
engorda o modo Blocos: meça com `initialBundleBudget.test.ts`.

**Núcleo + dois componentes** (`src/studio/`): `StudioCore.tsx` é o motor (provider de stores POR INSTÂNCIA + corpo: resolução de config, memoização de chave primitiva `allowedModesKey`/`resolvedModesKey`, sanitize/hydrate, `StudioHandle`, locale latch). A resolução de config (`resolveStudioConfig`/`resolveLearning`/`resolvePreviewSecurity`) fica AQUI; os wrappers só passam props cruas + defaults — duplicar a resolução re-hidrataria por cima das edições do aluno (guardado em `Studio.test.tsx`, que segue testando o `StudioCore` pelo alias). A **atividade com auto-correção** (fase 2) entra por contexto próprio (`src/studio/activity.ts`: tipos `LessonActivity`/`ActivityCheck` — união `structure`/`behavior`/`testcase`/`code` — + `StudioActivityProvider`/`useStudioActivity`, default `null`); o `ActivityPanel` é self-gating → `<StudioEditor>` nunca provê o contexto, então o editor puro não paga pela feature de aula. É **responsivo e montado nos DOIS layouts** (6º review): coluna lateral `w-80` no wide, faixa de topo `w-full max-h-[45%]` no narrow — sem isso o aluno em tela estreita (kids no celular) ficava sem "Verificar" e o gate reprovava em silêncio. O enunciado é markdown (autorado no admin/TipTap) renderizado por `renderLessonMarkdown` (`components/layout/lessonMarkdown.ts`, puro, escape-FIRST + subconjunto seguro). **Runner** (`src/activity/`): `structure.ts` (anda o IR, PURO — espelhado no members p/ recálculo server-side, mesmas fixtures), `harness.ts` (STRING pura injetada no sandbox: roda behavior/testcase/code no `load` e posta `checkResult`), `sandbox.ts` (iframe OCULTO via `buildPreviewDoc`, autentica por `ev.source`), `grade.ts` (nota ponderada), `useActivityRunner` (botão "Verificar" → `checksStore` por instância; `StudioCore` zera o `lastResult` no hydrate/unload p/ não vazar nota entre projetos). `StudioHandle.getActivityResult()` expõe o último resultado p/ o host anexar no envio (correção híbrida). Canal `checkResult` em `src/preview/types.ts`. Só CLÁSSICO (pro/WebContainer fora). ⚠️ **A CSP do preview NÃO libera `'unsafe-eval'`** (só `'unsafe-inline'`): por isso o harness roda o `code` do professor e LÊ globais (`readGlobal`) via `<script>` INLINE injetado (`createElement('script')`+`textContent`) — NUNCA `eval`/`new Function` (bloqueados pela CSP) — e isso também alcança as globais LÉXICAS (`let`/`const` de topo, que NÃO viram `window[...]`). Mexeu no harness? Re-verifique num BROWSER real (o `bun test` não enforça CSP). ⚠️ As definições da atividade VÃO ao aluno (feedback instantâneo) — anti-cola do gate é o `structure` recalculado no servidor.

**Arquitetura de estado**: stores Zustand POR INSTÂNCIA (factories + `StudioStoresContext`); os hooks `useXStore(selector)` caem na store DEFAULT de módulo fora de um `<Studio>` (lista/testes), e as estáticas `useXStore.getState/setState` operam SEMPRE na default (contrato dos testes). `settingsStore` é singleton de propósito (preferência do usuário). Persistência = `PersistenceService` por instância (`src/persistence/service.ts`): qualquer adapter ganha autosave debounced + flush (pagehide/unmount/Salvar); antes de cada limite de snapshot o serviço drena `pendingEditorEdits`, portanto um editor ainda dentro do debounce também entra na gravação; `onChange` SEMPRE no debounce, inclusive com 'none'.

**Paleta**: tokens `--color-sz-*` em `src/styles/studio.css` espelham a paleta oficial do sistema-zero (referência comunidade-sistema-zero) em oklch, dark E light, com identidade dual (accent = brand-lime no dark, cyan no light). Blockly tem temas `sz-dark`/`sz-light` em HEX equivalentes (`src/blockly/theme.ts` — manter em SINCRONIA com o CSS); Monaco segue o tema da instância. Toggle sol/lua na Topbar (some quando o host fixa `theme`). **Revamp visual estilo MakeCode (público kids):** o tema PADRÃO virou CLARO/creme (`#fef9ef`; era dark) — flip em `settingsStore` (init + fallback `?? 'light'`), `studio/theme.tsx` (context default) e `theme.ts`; toggle e host que fixa `theme` seguem. **COR = IDENTIDADE DA CATEGORIA em arco-íris** (`CATEGORY_COLORS`): cada categoria de topo tem 1 cor BEM distinta (Pesquisa cinza · HTML azul-escuro · CSS vermelho · SVG verde · Programação laranja · Canvas roxo · Avançado azul-céu · Jogo 2D rosa · Jogo 3D amarelo) e as SUB-categorias são TONS dela via `categoryShades(base, n)` (`blockly/colorShades.ts`, PURO/sem Blockly, viés-ESCURO — o texto do bloco é BRANCO em TODOS via `.blocklyText`, por isso os tons não podem clarear demais). Mudar a cor base RE-DERIVA os tons; cada `blocks/*.ts` e as extensões game-2d/3d aplicam `categoryShades` + um loop `COLOUR_BY_TYPE`. Fonte redonda `Baloo 2`/`Nunito` (`--font-family-sans` + `FONT_STYLE`, sem `@font-face`) na interface do Studio; os iframes e exports das extensões com HUD usam a fonte que a criança ESCOLHEU entre cinco (bloco "Usar a fonte"), local e incorporada por `official-extensions/gameUiFont.ts` + `gameUiFonts/`, com as licenças em `official-extensions/fonts/`. Toolbox = chips arredondados coloridos (só CSS no `studio.css`, faixa colorida por categoria). ⚠️ renderer custom foi TENTADO e REVERTIDO (dobrar o raio distorcia as "bocas" em C dos blocos com statement-input) — usa `zelos` puro; QA de bloco DEVE incluir blocos com statement-input. Logo oficial: `BrandLogo` (`src/ui-internal/BrandLogo.tsx`) = o SÍMBOLO 160×160 usado na Topbar compacta, extraído do `logoszs.svg` oficial. O símbolo mantém o gradiente lime→cyan e a moldura branca; os ids dos gradientes vêm de `useId()` para preservar a multi-instância.

## Modos: básico × profissional (regra D2)

`src/core/modes.ts`: `modesForKind(kind)` decide a barra de modos pelo TIPO de projeto — **básico**
(`kind` ausente/`'classic'`) = **Blocos + Ponte** (editam só os 3 arquivos canônicos via UI);
**profissional** (`kind: 'pro'`) = **Código** (Monaco sobre a ÁRVORE Vite inteira). `normalizeClassicMode`
migra o legado `'code'` (quando o básico tinha Código standalone, pré-D2) para `'bridge'`. A Topbar
interseca `modesForKind(kind)` com o `allowedModes` do host. O preview profissional escolhe o runtime
em `src/modes/pro/ProPreview.tsx`: sem `proRuntime`, aponta para o **dev-server do Vite dentro do
WebContainer**; com o adapter, `RemoteProPreview` envia o snapshot ao BFF e renderiza o HTML compilado
em iframe sandbox. Aulas e Admin usam o remoto para não exigir COOP/COEP; o Estúdio Completo usa o
local. No caminho local, mount → `npm install` → `npm run dev` → `server-ready` → iframe e exceções
cross-origin chegam por `preview-message` ao Console. Na fase ready há a **barra** (nome do projeto — o `<title>`
vivo não é legível, iframe cross-origin — + "⟳ Atualizar" que REMONTA o iframe via key + "⏻ Reiniciar"
= attempt++, mata o dev e re-roda install morno+dev). O **console.log do app chega ao Console da IDE**
via `proConsoleBridge.ts`: script STRING PURA injetado em toda página pelo `setPreviewScript` do
WebContainer (embrulha console.*, postMessage com targetOrigin do HOST — nunca `'*'`); o preview local
valida ORIGEM (a do dev-server corrente) + forma (`isProConsoleMessage`) antes do logsStore. O sync host→container é um `FsDiff` (`src/modes/pro/fsDiff.ts`
+ `useWebContainerSync.ts`): diff puro entre dois snapshots planos que calcula writes/removes/**mkdirs/
rmdirs** e o **conflito arquivo↔diretório** (`removeFirstPaths`, removido RECURSIVAMENTE ANTES de
mkdir/write — senão a colisão trava o sync). Ordem fixa: removeFirst → mkdir → write → remove → rmdir.

## Layout responsivo (wide × narrow)

O Studio é embarcado em LARGURA VARIÁVEL (community/kids/member-shell), então a medida que decide o
layout é a largura do PRÓPRIO root, via `ResizeObserver` (`src/studio/layoutContext.tsx` →
`useStudioWidth`/`useStudioLayout`), NÃO o viewport. Limiares em `src/components/layout/layoutBreakpoints.ts`:
`STUDIO_NARROW_MAX_PX` (1024) e `STUDIO_COMPACT_MAX_PX` (440).

- **wide** (≥1024): split vertical `[ModeArea] / [BottomPanel]`; cada modo desenha seu split horizontal
  `[editores | preview]` (BlocksMode/BridgeMode/CodeMode/ProCodeMode).
- **narrow** (<1024): o `Shell` troca para o `NarrowLayout`; cada modo, lendo `useStudioLayout().isNarrow`,
  renderiza um `NarrowPanels` (`src/components/layout/NarrowPanels.tsx`) — UMA tira de abas plana:
  editores do modo (Blocos/Código) → Pré-visualização → Console/Terminal/IA. O explorador de arquivos
  (modos Código) vira GAVETA sobreposta (botão "Arquivos"). O `TabStrip` mantém TODOS os painéis montados
  (só alterna `hidden`), igual ao wide — preserva xterm/Monaco/Blockly/iframe ao trocar de aba. ⚠️ **EXCEÇÃO
  do preview:** a aba **Pré-visualização** é `keepLiveIds` no `TabStrip` — quando INATIVA fica RENDERIZADA
  (composta, na viewport) mascarada por `absolute inset-0 opacity-0 pointer-events-none` + `inert`, NÃO
  `display:none`. Motivo: o navegador PAUSA o `requestAnimationFrame` de um iframe não renderizado, então um
  erro de runtime DENTRO do loop de jogo só apareceria no Console depois de abrir a aba do preview (bug do
  "console só atualiza depois de ver a pré-visualização"). Mantendo o preview vivo, o loop roda em background
  e os erros chegam ao Console em tempo real. Mesmo motivo do rAF em `cover/coverCapture.ts` (opacity:0 =
  composto; visibility/display = pausado). ⚠️ verificar em BROWSER real (headless NÃO estrangula o rAF).
- **compact** (<440): só micro-ajustes de identidade na Topbar (logo vira símbolo, badge vira bolinha).

**Responsividade POR SEÇÃO (não pela página)**: o cabeçalho do Monaco e a barra do Preview compactam
conforme o PRÓPRIO contêiner, NÃO o root — em modo Ponte (3 painéis) ou quando o aluno encolhe o split, o
Monaco/Preview podem estar estreitos mesmo num Studio largo. Cada um mede a própria largura via
`useMeasuredWidth` (`src/hooks/useMeasuredWidth.ts` — ResizeObserver, dispara no arraste do handle):
`MonacoTabs` < 480px → botão "Formatar" vira ícone; `PreviewIframe` < 400px → botões só-ícone + esconde
"Executando/Parado". `useStudioWidth` (root) decide só a ESTRUTURA (Shell wide×narrow, identidade da
Topbar); as seções NÃO herdam `isNarrow` do root.

⚠️ **Monaco precisa de `min-h-0` para ENCOLHER na vertical**: a raiz do `MonacoTabs` (`flex h-full
flex-col`) e o contêiner do `<Editor>` (`flex-1`) levam `min-h-0`. Em coluna flex, `flex-1` tem
`min-height:auto` e se recusa a encolher abaixo da altura do conteúdo — sem o `min-h-0` o editor TRANSBORDA
e CORTA o código de baixo quando o painel encolhe (ex.: ao subir o console inferior). Com ele, o
`automaticLayout:true` do Monaco relayout-a sozinho (não trocar por `editor.layout()` manual — ver comentário
no arquivo). Blocos (ResizeObserver→`svgResize`) e preview (iframe) não dependiam disso.

⚠️ **GATE de medição (regra 12)**: o `Shell` NÃO monta nenhum dos dois layouts enquanto `layout.width === 0`
(estado inicial = wide). Sem o gate, a 1ª pintura cairia no wide e o frame seguinte (já medido) trocaria
para narrow, REMONTANDO Blockly/Monaco — o que abria a corrida `Blockly.updateToolbox` ("Existing toolbox
has no categories. Can't change mode."). A medição é síncrona (`useLayoutEffect` antes do paint), então o
estado não-medido nunca chega à tela. Cruzar o limiar wide↔narrow EM USO ainda remonta (custo raro, aceito).

**Mostrar/esconder painéis** (espelho do `showPreview`): `showConsole`/`showTerminal`/`showAI` no `uiStore`,
togglados no menu "⋯" → Mostrar da Topbar, **cada um no contexto em que aparece** (Console em todo modo;
Terminal/IA só em `mode === 'code'`). `useVisibleBottomTabs` (`src/components/layout/bottomTabs.tsx`) é o
ponto único que cruza features×contexto×preferência — consumido pelo `BottomPanel` (wide), `NarrowPanels`
(abas) e `Shell` (decide se a barra inferior existe). No wide, esconder tudo COLAPSA a barra inferior.

## Busca e filtro de modo na lista de projetos (18/08/2026)

A `ProjectList` já tinha busca por nome (substring) e ordenação; ganhou a mesma régua do Pinta:
`projects/projectSearch.ts` (puro) normaliza sem acento/minúsculas/espaços→hífen e casa vários
termos (`matchesProjectSearch`), e um filtro de MODO em chips (`aria-pressed`): Blocos (`blocks`
e `bridge`) × Código (`code`) (`matchesProjectMode`). Contador "N de M projetos" (`role="status"`)
quando há filtro, vazio com "Limpar busca", Esc limpa o campo. Chaves i18n `projects.search*`/
`projects.filter*` em pt-BR e en. A lista nunca teve teto de quantidade; a busca é o que a mantém
navegável. Testes: `projects/projectSearch.test.ts`, `projects/ProjectList.test.tsx`.

## Espelho da nuvem: "guardado na sua conta" (18/08/2026)

O host do Estúdio Completo sobe cada projeto para a conta da criança depois do autosave e desce o
que falta em outro computador (`community-kids/src/lib/studio-cloud.ts`; design em
`docs/plans/2026-08-18-guardar-na-conta-design.md`). O pacote entrega quatro coisas, e só isso:

- **`setStudioCloudMirror(mirror | null)`** (`state/persistence.ts`, exportado): gancho ÚNICO
  chamado depois de TODA escrita/apagamento de PROJETO local — `persistProject`,
  `renameProjectMeta`, `persistProjectAssets` (sincronia de desenhos do Pinta) → `onChanged(id)`;
  `deleteProject` → `onDeleted(id)`. Por aqui passam autosave (`PersistenceService`),
  renomear/duplicar/apagar do `ProjectCard`, `ImportButton` e `importProjectSnapshot` — nenhum
  componente sabe que a nuvem existe. O `game-storage` NÃO avisa (não viaja). A CAPA do card
  avisa por um gancho PRÓPRIO, `onThumbChanged(id)` (opcional), e viaja desde 26/09/2026: ver
  "A capa do card viaja e pode ser escolhida" abaixo. Best-effort: espelho que lança não derruba
  a gravação. `null` desliga (aula, playground).
- **`persistProject(project, {silent, replace})`**: `silent` grava SEM acordar o espelho (o que
  acabou de descer não pode subir de novo); `replace` trata o snapshot como verdade COMPLETA —
  apaga a partição de blocos quando ele não traz `blocksState` (o canvas vazio sanitiza para
  `null`) e a capa antiga, NA MESMA transação dos `put` (desde 11/09/2026, ver "Gravação de saída";
  falha de quota aborta tudo e não deixa o local sem blocos). Sem `replace`, blocos apagados
  noutro computador ressuscitavam aqui e subiam por cima da nuvem.
- **`restoreProjectFromCloud(raw, {expectedId})`** (`projects/importSnapshot.ts`) →
  `projectStore.restoreProjectSnapshot`, e **`validateCloudProjectSnapshot`** (o mesmo, SEM
  gravar — o adaptador confere no `fetch`, antes de fazer cópia de conflito): o MESMO saneamento
  do import (`sanitizeImportedProjectSnapshot`, que o `importProjectFromJSON` também usa) mas
  PRESERVANDO `id`/`createdAt`/`updatedAt` do JSON — o id é o vínculo com a nuvem e com o
  `pensa-<id>` — e ESTRITO (`sanitizeCloudProjectSnapshot`): um snapshot cujo saneamento
  DESCARTARIA blocos ou o programa (bundle antigo lendo jogo salvo por bundle novo: bloco
  desconhecido) é RECUSADO em vez de gravado com aviso — gravar + `replace` apagava a partição de
  blocos local, o autosave subia o vazio e o outro aparelho baixava o vazio por cima (a classe de
  defeito de allowlist que o Jogo 2D já pagou cinco vezes, agora destrutiva e propagável). O
  canvas VAZIO da origem (`{szBehaviorAreasVersion}`, `isEmptyWorkspaceState`) não é "descartado":
  sem aviso, e a partição cai. Recusa (lança) ANTES de gravar se o id do JSON não é o esperado/é
  inválido (nada de ulid inventado) e se o projeto está ABERTO em QUALQUER editor da página
  (`isProjectOpenAnywhere` em `persistence.ts`, registro alimentado por TODAS as stores no
  `createProjectStore` — a guarda que olhava só a store default era falsa em produção, onde o
  `<StudioEditor>` usa store por instância). O import continua mintando ulid novo. Depois de
  gravar, `reconcileDrawingsFromRestoredProject` (ver "Meus desenhos").
- **`loadProjectSnapshotForCloud`** (= `loadProjectById`, COMPLETO, com blocos e assets) é o que o
  host relê na hora de subir — o `load` do adapter local é o SHELL (sem blocos) e não serve.
  **`loadProjectAssetsSnapshotForCloud(id, {namespace})`** (19/08) = `loadProjectAssetsById` com
  escopo de perfil: SÓ a partição de assets (sem meta/blocos) — a descida de um projeto guardado em
  PARTES reaproveita por hash o que já está neste aparelho e baixa só o resto. Por isso
  `loadProjectSnapshotForCloud` devolve os assets SANEADOS (`sanitizeProjectAssets`): o hash que
  sobe é o que a descida compara. Irmãs (v3): `listProjectSummariesLightForCloud({namespace})`,
  `loadProjectSummaryForCloud(id, {namespace})`, `isProjectOpenAnywhere` (exportado: a descida
  nem copia nem restaura projeto aberto). Os scopes por `{namespace}` são MEMOIZADOS
  (`getProjectStorageScope`; idem `getStoreHandle(namespace)` da biblioteca pessoal) — cada
  `createStore` novo abria uma conexão com o IndexedDB a cada item da nuvem.
- **Lista e varredura mais leves (19/08):** `listProjectSummariesLight(scope?)` /
  `loadProjectSummaryById(id, scope?)` (exportados; `listAllProjects` segue COM capas — o
  `StudioPersistenceAdapter.list` não muda) — a varredura de desenhos (`personalSync.sweep`) lista
  sem capas, cede a main thread a cada 4 projetos (`yieldToMain`) e o `adopt` lê em lote
  (`getPersonalAssets(ids)`); **`PROJECT_CHANGED_EVENT`** (`sz:project-changed`, `detail: {id,
  deleted?}`) sai ao lado do espelho em toda gravação (inclusive `silent`) e a `ProjectList` relê
  SÓ aquele card (`refreshProject`: ids coalescidos em 40 ms, um `getMany` só via
  `loadProjectSummariesByIds`; ids que chegam ENQUANTO a primeira leitura está em voo ficam
  em `missedIds` e entram logo depois — a descida da nuvem começa antes de a lista montar;
  leitura incremental que falha cai no `reload()`), sem `reload()` completo; `ProjectCard` é
  `memo` com `onOpen(id)`/`onChanged(id?)` estáveis, `DATE_FORMAT`/`COLLATOR` de módulo, e o
  botão "Abrir projeto" (que cobre o card) tem anel de foco POR DENTRO (`ring-inset`: o
  `content-visibility: auto` do card recorta no padding box); `takenNames` memoizado pelo
  conjunto de nomes (uma capa pronta não re-renderiza todos os cards); a busca usa
  `useDeferredValue` + índice pré-normalizado (`matchesNormalizedName`); `.sz-project-card` tem
  `content-visibility: auto`. `persistProjectAssets` lê o meta PRIMEIRO e não recria a
  partição de um projeto já apagado. Medição: `src/core/perf.ts` (flag `sz:perf`; spans `studio:list:load|
  rendered`, `studio:projects:list`, `studio:drawings:sweep`, `studio:thumb:capture`);
  `projects/ProjectList.perf.test.tsx` registra tempo sem assertar.
- `persistProjectAssets` bumpa `updatedAt` no meta (como o rename): é a régua do "quem é mais
  novo" da nuvem — sem isso a troca de desenho pelo Pinta subia com o mesmo `updatedAt` e o outro
  computador nunca baixava.
- Testes: `state/persistence.test.ts` ("espelho da nuvem": avisos, `silent`, `replace`, guardas de
  id/aberto, `updatedAt` dos assets, espelho `null`, `loadProjectAssetsSnapshotForCloud`, lista
  light sem capas, `PROJECT_CHANGED_EVENT`).

## A capa do card viaja e pode ser escolhida (26/09/2026)

Relato dela: a capa dos cards de "Meus Jogos" não sobrevivia a abrir em outro navegador, e ela
queria deixar a tela de abertura como capa. Decisão dela: a criança ESCOLHE uma imagem do projeto
como capa fixa (vence a foto automática); sem escolha, a foto automática segue e passa a viajar.

- **`Project.coverAssetName?: string`** = o NOME de um asset de imagem (o idioma dos blocos; o
  `updateAssetImage` nunca toca o nome). Custa uma string, mora no META (`projectToMetaRecord`) e
  viaja no `program` do manifesto da nuvem sem mexer no protocolo de partes. ⚠️ **Saneado por
  FORMA (`sanitizeCoverAssetName`), nunca pela existência do asset:** o `program` do manifesto
  viaja com `assets: []`, o BFF o valida com o mesmo saneador e o meta é lido sem os assets;
  exigir o asset presente apagaria a escolha em silêncio nesses caminhos. A resolução nome →
  asset é na hora de usar (`cover/coverAsset.ts`, `resolveCoverAsset`); nome pendurado = foto
  automática. Chave OMITIDA quando não há capa (projetos antigos byte-idênticos).
- **Store:** `setCoverAsset(assetId | null)` só grava o nome (com `bump()`: o `updatedAt` sobe e
  a escolha vai pela nuvem como qualquer edição); `removeAsset` da capa limpa a chave;
  `renameAsset` a segue. Quem regrava a miniatura NA HORA é o `AssetsPanel`
  (`captureAndStoreProjectThumb`, best-effort); no `resolveThumb` do `thumbCapture` a capa
  escolhida é o PRIMEIRO passo (derivada da própria imagem por `downscaleToThumb`; `null` sem
  canvas não grava nada, e a capa anterior fica — o invariante do `thumbNeverErases`). A saída do
  editor (`StudioCore`) fica intocada e nunca sobrescreve a escolhida; o `PreviewIframe` para de
  pedir fotos com capa escolhida.
- **UI:** aba Imagens da janela "Materiais do jogo": "⭐ Usar como capa" por imagem
  (`aria-label` "Usar {nome} como capa do jogo"); na escolhida, o selo "Capa do jogo" + "Voltar
  para a foto automática". Chaves `assets.cover.*`. ⚠️ O menu ⋯ do `ProjectCard` NÃO ganhou a
  opção (exigiria seletor de imagens de projeto fechado e o `MENU_HEIGHT` em lockstep).
- **A foto AUTOMÁTICA viaja** pelo `meta.thumb` da reserva, que já existia de ponta a ponta
  (DTO, BFF, tabela, cliente) e nenhum adaptador preenchia: `loadProjectThumbForCloud(id,
  {namespace, maxChars})` lê a capa gravada e a reduz com `cover/cloudThumb.ts`
  (`buildCloudThumb`: escada 240×144 q0,6 → q0,45 → 200×120 → 160×96, a primeira que cabe em
  **12 000 chars**, o teto do índice — acima disso o servidor DESCARTA sem erro; a foto do
  bridge, 320×192 q0,75 ≈ 20 k, não cabe). Sem mudança de servidor.
- **`writeProjectThumb(id, dataUrl, {silent?}, storageScope?)`** agora dispara o
  `PROJECT_THUMB_UPDATED_EVENT` (era o `thumbCapture` que disparava) e acorda o espelho por
  `onThumbChanged` (não por `onChanged`: a capa não muda o `updatedAt`, e o produtor do host
  devolve `null` quando a marca já é o `updatedAt`). `silent` (a descida) não acorda. ⚠️ O host
  sobe SÓ pela capa apenas enquanto a nuvem não tem miniatura nenhuma do jogo; depois ela vai de
  carona nas edições — uma revisão nova por saída do editor invalidaria a base dos outros
  aparelhos e um editor aberto lá cairia em cópia "(de outro aparelho)" por causa de uma FOTO.
- **A descida grava a miniatura que veio:** `persistProject(_, {replace, thumb})` põe a capa na
  MESMA transação dos `put` (com `replace` e sem `thumb`, a antiga é apagada, como sempre);
  `restoreProjectFromCloud(raw, {thumb})` a repassa e, sem `thumb` mas com capa ESCOLHIDA,
  deriva daqui (`storeChosenCoverThumb`, silencioso). **`adoptCloudProjectThumbs(items,
  {namespace})`** (`adoptProjectThumbs` na persistência) grava as capas que a nuvem listou nos
  projetos que já existem aqui SEM capa (sincronizados antes disto, ou nunca abertos neste
  aparelho), uma leitura em lote e sem baixar blob; projeto que já tem capa fica com a dele.
- ⚠️ Cliente VELHO lendo o manifesto novo descarta `coverAssetName` em silêncio (mostra a
  automática; se reeditar e subir, a nuvem perde a escolha até um aparelho novo re-escolher).
  Janela curta (F5), sem erro. ⚠️ A capa fixa de um jogo FECHADO cujo desenho o Pinta trocou só
  se atualiza na próxima abertura (o `persistProjectAssets` não re-deriva).
- Testes: `cover/__tests__/coverAsset.test.ts`, `cloudThumb.test.ts` (canvas de mentira),
  `thumbNeverErases.test.ts` (a escolhida vence a foto do preview), `state/projectThumbs.test.ts`
  (restauro com miniatura, adoção, `onThumbChanged`), `projectValidation.test.ts` (por forma; o
  manifesto preserva), `projectStore.coverAsset.test.ts`, `AssetsPanel.test.tsx`; no kids,
  `tests/studio-cloud.test.ts` §"a capa do card viaja".

**Full review do mesmo dia (26/09/2026), o que mudou aqui:**
- `adoptProjectThumbs` decide pela EXISTÊNCIA da chave (`readAllKeys`, uma transação), não pelo
  VALOR (`readValues` lia todas as capas locais a cada passe da descida, dezenas de KB por projeto
  para nada). `projectThumbs.test.ts` prova pelo registro do fake que nenhuma chave
  `sz:v2:project-thumb:*` é lida por `get`.
- `importProjectSnapshot(raw, {thumb})` → `importProjectFromJSON({thumb})` → `persistProject({thumb})`:
  a cópia de conflito "(de outro aparelho)" nasce com a capa que a nuvem listou.
- `captureAndStoreProjectThumb` devolve `boolean` (gravou uma miniatura nova?). O `AssetsPanel`
  usa isso: escolher uma imagem que não vira miniatura (não decodifica, ou maior que o teto mesmo
  reduzida) DESFAZ a escolha (`setCoverAsset(null)`) e avisa (`assets.cover.failed`, pt-BR e en),
  só se ela ainda é a vigente; voltar à automática nunca é desfeito. A captura é injetável pela
  prop `captureThumb` (o happy-dom não tem canvas), default `captureAndStoreProjectThumb`.
- `PreviewIframe` para de pedir fotos pela capa RESOLVIDA (`chosenCoverPausesSnapshots`, exportada
  e testada), não pelo nome cru: um `coverAssetName` pendurado deixava o preview mudo e o
  `resolveThumb` caía na reserva sem foto nenhuma.
- `cloudThumb.ts`: `loadImage` com prazo (`CLOUD_THUMB_LOAD_TIMEOUT_MS` = 3 s; `buildCloudThumb(_,
  _, {loadTimeoutMs})`) e o cache de tamanho 1 NÃO guarda `null` (uma falha passageira grudava e a
  capa nunca mais subia).
- M2, conferido e NÃO era defeito: `reconcileDrawingsFromRestoredProject` bumpa o `updatedAt` do
  projeto restaurado quando muda os assets (desde 19/08, `personalSync.ts`), então o restauro que
  religa sobe com data nova e o outro aparelho não cai no atalho "mesma data ⇒ mesmo conteúdo".
  Agora há teste disso em `personalSync.test.ts` §M2 (data nova + espelho acordado; sem mudança,
  data da nuvem + silêncio). `projectDatabaseInvariant.test.ts` enumera `loadProjectThumb` e
  `adoptProjectThumbs`.

## Gravação de saída: toda transação com `commit()` explícito (11/09/2026)

### Plataformas de prova (15/10/2026)

O CI Linux executa a prova `projectStorageBrowser.test.ts` com `STUDIO_STORAGE_BROWSER=chromium`.
O job obrigatório `studio-storage-macos` executa o MESMO teste completo em Chromium e WebKit;
o E2E de WebKit também roda no macOS. Sem a variável, a prova local continua cobrando os dois.
WORKAROUND do port Linux do WebKit 1.60: com um CAS grande em voo, a recarga perdia o journal
de saída, mesmo com `commit()` explícito. A reprodução com o mesmo fixture passou em Windows
e no macOS do run 38838008325; retirar o CAS em voo também fez a reprodução Linux passar.
Não houve mudança no armazenamento nem redução das asserções. A prova em macOS segue a
[orientação do Playwright para maior proximidade com Safari](https://playwright.dev/docs/browsers#webkit).
Ao atualizar o Playwright, repita o fixture completo no Linux antes de retirar esta divisão.

O `PersistenceService` grava o que está pendente no `beforeunload`/`pagehide`, e a gravação SAÍA,
mas morria com a troca de documento. Três mecanismos, os três consertados no mesmo dia:

1. **A gravação em auto-commit.** O `setMany`/`delMany` do idb-keyval só terminam depois que a
   página recebe o resultado de cada `put`, e na saída a troca de documento chega antes.
   Recarregando logo depois de gravar um arquivo grande, a mudança voltou em 0 de 10 recargas no
   WebKit (o motor do iPad) e 8 de 10 no Firefox, trazendo os três arquivos do Molda, e em 4 de 10
   no Chromium com a CPU lenta, enviando só o céu de 1,5 MB.
2. **A leitura em auto-commit ainda aberta** no mesmo store: a gravação espera as transações
   anteriores (regra do IndexedDB), a leitura só termina se a página processar o resultado, e as
   duas morrem juntas. Trazer do Molda/Pinta grava na biblioteca pessoal e acorda a varredura dos
   desenhos, que LÊ o banco: com o 1º conserto, o Chromium ainda perdia 2 de 46.
3. **A fila que esperava o disco.** O flush entrava na fila atrás de um autosave em voo e só
   pedia a própria gravação quando aquele terminasse, e na troca de página esse fim não chega.

O que ficou:
- **`state/idbTransaction.ts`** é o jeito de ler e gravar o banco dos projetos:
  `writeInOneTransaction(store, { puts, deletes })`, `readValues`/`readValue`/`readAllKeys`. Tudo
  passa por `inOneTransaction`: TODOS os pedidos dentro do callback, `commit()` explícito
  (auto-commit onde o navegador não tem o método), `abort()` quando um pedido LANÇA (sem ele, os
  de antes iriam ao disco pela metade), e a rejeição com o motivo do `abort`, nunca `null`.
  ⭐ A regra: nenhuma transação deste banco pode depender da página continuar viva para terminar.
  Quem LÊ para decidir o que gravar (renomear, a capa, a troca de desenho) faz duas transações na
  fila por projeto; uma leitura e uma escrita presas na mesma transação só terminariam se a página
  processasse a leitura. Por isso também o `persistProjectAssets` grava os assets e o `updatedAt`
  do meta numa transação só (eram duas).
- ⚠️⚠️ **O Chromium inverte `complete` e `success` numa leitura com `commit()`** quando o valor é
  grande (medido: 0 de 5 até 1 MB; 5 de 5 com 1,5 MB e 5 MB, bloqueada ou não; Firefox e WebKit
  seguem a especificação). Ler o `request.result` no `complete` lança InvalidStateError ("the
  request has not finished"). A 1ª versão deste lote lia ali, e o e2e pegou: o editor não
  reabria o projeto com o céu (o playground mostrava "Projeto não encontrado"). O protótipo da
  medição anterior não viu porque só lia o banco cru. Hoje a leitura espera o `success` de cada
  pedido E o `complete`. O fake de testes imita a inversão SEMPRE, com o `success` numa TAREFA
  seguinte (numa microtask ele chegava antes de o código ler, e a sabotagem passava).
- **Fila por projeto** (`projectStorageRuntime.ts` `runSerializedProjectWrite`): anda quando a
  operação da frente PEDIU a sua escrita (a tarefa devolve `{ done }`), não quando o disco confirma.
  A ordem fica com o IndexedDB (readwrite do mesmo store na ordem em que nascem; leitura nascida
  depois de uma escrita espera por ela).
- **Serviço**: o adapter que já aplica os saves na ordem das chamadas declara
  `appliesSavesInCallOrder: true` (o local declara) e não é encadeado; um adapter remoto segue
  encadeado (o POST antigo não pode confirmar por último).
- **Teto do autosave**: o debounce (1 s) é só de borda final; com o teto, a gravação sai no máximo
  5 s depois da PRIMEIRA edição ainda não gravada (`AUTOSAVE_MAX_WAIT_DEFAULT`,
  `setAutosaveMaxWaitForTests`).
- **Aba escondida**: `visibilitychange` → `hidden` faz o mesmo flush da saída (no iPad o Safari
  descarta aba em segundo plano sem `pagehide`). O dedupe do `flushed` evita gravar de novo no
  `pagehide` que vem depois.
- **Preferências em banco próprio** (`settingsStore.ts`, `sz-studio-settings`): moravam no banco E
  no store dos projetos do namespace padrão, gravadas por `update` (leitura e escrita presas na
  mesma transação, que só termina se a página processar a leitura). A primeira carga traz de lá
  (leitura com commit); o original fica. ⚠️ Nome fora da família `sistema-zero-studio-<ns>`.
- É helper LOCAL de propósito, sem importar nada novo do idb-keyval (`promisifyRequest` incluso):
  um export novo que um dos mocks da suíte não tenha quebra o linker só na ordem de arquivos do CI.
- Testes: `state/projectDatabaseInvariant.test.ts` roda toda operação que toca o banco e exige
  `commit()` no fim de cada transação (com anti-vácuo), e trava os imports do idb-keyval no `src/`
  (só `createStore` e os bancos próprios); `idbTransaction.test.ts` (leituras, a inversão do
  Chromium, o escalonamento do fake); `persistence.test.ts` (a fila que anda no pedido, o rename
  que lê depois do autosave em voo, o flush pedido com o autosave em voo); `service.test.ts` (o
  adapter que ordena, o teto, a aba escondida); `settingsStore.test.ts` (o banco novo e a cópia).
- e2e `e2e/reload-flush.spec.ts` (o único que recarrega SEM esperar o "Salvo"), com o autosave
  SEGURADO pelo gancho `?autosave-ms=` do playground (sem ele, no WebKit o autosave chegava antes
  do reload em metade das rodadas): o céu enviado com a CPU 6× lenta (1º mecanismo), os três
  arquivos do Molda com a modal aberta (2º) e a aba escondida. Roda no Chromium e no WebKit (job
  `studio-e2e-webkit` do CI; `bun run e2e:flush` local). Medido com tudo isto: Chromium 30 de 30
  (10 de cada teste), WebKit 30 de 30, e o fluxo do Molda instrumentado 20 de 20, cinco delas com
  uma leitura do banco ainda aberta no instante do `beforeunload` (o caso que antes perdia).

## Persistência do programa do aluno (guardar/ler que PERSISTE)

O programa que o aluno cria (jogo/app) pode **guardar e ler estado entre execuções** — não só o CÓDIGO
do projeto. Duas peças:
- **`src/preview/storageBridge.ts`** — shim de `localStorage`/`sessionStorage` injetado como `<script>`
  no `<head>` do iframe (origem opaca = `SecurityError` nativo ao tocar em storage). É **string pura**
  (entra num `<script>`): sem imports, sem refs externas. `localStorage` ("permanente") é semeado com o
  snapshot no boot e cada mutação é espelhada ao parent via `postMessage` **com `targetOrigin`** (nunca
  `'*'` — não vaza o snapshot); `sessionStorage` é efêmero em memória (não vai ao parent, zera a cada
  run). Snapshot via `JSON.parse` (não literal) — evita o gotcha de `__proto__`.
- **`src/state/gameStorage.ts`** — o parent persiste o snapshot POR NAMESPACE + PROJETO no IndexedDB
  (`sz:game-storage:<projectId>` na store capturada do viewer), clampado por quota; `writeGameStorage`
  apaga o registro se vazio (best-effort: quota cheia / sem IndexedDB = no-op, nunca quebra o preview).

**`src/state/persistence.ts`** virou **3 partições** por projeto no IndexedDB — `sz:project-meta:<id>` /
`sz:project-files:<id>` / `sz:project-state:<id>` (legado `sz:project:<id>` em doc único). Escritas por
namespace+id são **serializadas FIFO** (`runSerializedProjectWrite(scope, id, task)`) — autosave não intercala com rename
(leitura+escrita não-atômica). Desde 11/09/2026 a fila anda quando a operação da frente PEDE a sua
escrita (a tarefa devolve `{ done }`), e não quando o disco confirma: ver "Gravação de saída" acima.
**Cerca de exclusão** (`fenceGameStorageDelete`/`isGameStorageDeleted`,
janela de graça ~60s + poda lazy): um flush de game-storage OU um autosave em voo que chegue DEPOIS do
delete é descartado — **não ressuscita registro órfão**. O mesmo mutex cobre projeto e game-storage; o
`settingsStore` agora CEGA a ausência de IndexedDB (modo privado/contexto restrito) — cai p/ defaults em
memória com `loaded:true` em vez de lançar.

## Segurança do preview (defesa em camadas — 4º full review)

Quatro guardas ortogonais ao sandbox do iframe, todas testadas (`src/preview/__tests__/`):
- **`csp.ts`** — CSP interna do srcdoc: libera subrecursos PASSIVOS de `https:` (img/font/media/css/
  frame), mas `script-src` NÃO inclui `https:` genérico. Scripts gerados são autorizados pelo hash
  SHA-256 exato; ESM oficial entra só pela URL declarada e, no `esm.sh`, pelo prefixo do pacote com
  versão pinada (nunca pela origem inteira),
  `connect-src 'none'` por default (sem fetch/XHR/WS a menos que o professor libere origens) e
  `worker-src 'none'`. Trade-off aceito: img/media/font/frame de `https:` = GET passivo de mão única
  (sem resposta legível, sem cookies) — NÃO alterar.
  ⚠️ `script-src` inclui `data:` quando há scripts autorizados: fora do Chromium, hash não casa com
  script EXTERNO, e todo JS do aluno é externalizado em `data:`. Esses recursos NÃO levam
  `integrity`, pois Firefox recusa SRI em URL não elegível. O `scriptSourceGuard` cobre a injeção
  dinâmica que essa liberação tornaria possível.
- **`scriptSourceGuard.ts`** — fecha `HTMLScriptElement.prototype.src` e
  `setAttribute`/`setAttributeNS` contra scripts `data:`/`blob:` criados em runtime; os scripts
  autorizados nascem no parse do srcdoc e não passam pelos setters.
- **`loopGuard.ts`** — instrumenta `for/while/do-while/for-of/for-in` (parse Babel + walk AST; clássico
  1º, cai p/ módulo com errorRecovery) injetando `__szLoopTick()`, que estoura um **orçamento contínuo**
  (`budgetMs`, default 4000) reiniciado a cada macrotask. `performance.now()` é capturado/bindado no
  BOOT (o aluno não congela o relógio) e `window.__szLoopTick` é **travado** (`writable:false,
  configurable:false`) — não dá p/ neutralizar.
- **`permissionGuard.ts`** — enforcement em runtime das permissões de extensão (camada dupla com a CSP).
  Baseline sempre liberada (canvas/teclado/mouse/áudio/storage); **rede bloqueada por default** —
  `fetch`/XHR/WebSocket/EventSource lançam, a menos que a extensão declare `network` (1st-party
  auditado) OU o professor libere `fetchAllowedOrigins` (allowlist por origem esquema+host+porta;
  protocolo não-http(s) barrado ANTES de comparar origem). Injetado ANTES dos bootstrap de extensões.

## Exportar & Virar profissional

- **Exportar (deploy)** (`src/export/`, Topbar → menu ⋯ → `ExportDialog`): `exportProject(project, opts)`
  monta um **ZIP pronto p/ deploy** (`fflate`, carregado sob demanda) com `onProgress`. Clássico →
  `public/` minificado + index.html de produção + Dockerfile/railway.json; profissional → árvore Vite real
  + templates de deploy (`deployTemplates.ts`). **Minificadores são injetáveis** (`defaultMinifiers()` =
  terser/csso reais; testes usam `identityMinifiers` no-op). Nome saneado (`sanitize.ts`); avisos não-fatais
  (extra quebrado, lib 3D via CDN) exibidos APÓS o download. Deps: `terser`/`csso`/`fflate`. Gated por
  `features.export`.
- **Baixar (fonte p/ continuar no VSCode)** (`src/export/sourceExport.ts`, Topbar → botão "Baixar" ao lado
  do Salvar, gated por `features.download` — ON no `<StudioEditor>`, OFF no `<StudioLesson>`):
  `exportProjectSource(project)` / `buildSourceFiles(project)` reusam `buildClassicFileMap` SEM minificar e
  **removem o prefixo `public/`** (as referências do index.html já são relativas) → ZIP de FONTE legível na
  RAIZ (index.html/style.css/script.js + `sz-ext/<id>.js` dos runtimes de extensão + `sz-assets.js` das
  imagens embutidas) + `LEIA-ME.txt`, SEM Dockerfile/railway. Pro → árvore Vite (`buildProFileMap`). Nome
  `<slug>.zip` (sem `-deploy`). Roda e edita; é o "abrir no editor", distinto do "Exportar" (publicar).
  - **Python com Multiplayer (MP-49, `export/pythonMultiplayerLocal.ts`):** o zip leva o pacote local
    (`packages/multiplayer-python`, gerado em `multiplayerPythonPackage.generated.ts`): sala da rede de
    casa, `jogar_em_rede.py`, o kernel qualificado e o `partida.json` (regras compiladas no editor pela
    porta `editorHost/pythonDownloadPort.ts`, o mesmo compilador/analisador do laboratório, e o hash de
    cada `.py` do zip). Sem a porta (outro host), no Pro ou com nome ocupado, a fonte sai e um aviso
    diz por que o pacote não entrou. Projeto sem Multiplayer: nada muda (a porta nunca é chamada). Nada
    de URL, conta ou token no zip (teste `export/__tests__/pythonMultiplayerLocal.test.ts`).
- **Exportar/Importar JSON (lista de projetos)** (`ProjectCard.downloadAsJSON` → `*.szproject.json` = o
  `Project` inteiro: files/extras/assets `data:`URL/extensões/ir/blocksState/tree; `importProjectFromJSON`
  no `projectStore`): o import cria um projeto NOVO (ulid novo, `createdAt`/`updatedAt` zerados) e SANEIA
  tudo pelos MESMOS tetos do load — as constantes de cota são **COMPARTILHADAS import↔load↔save↔preview**
  (`projectStore.ts` ~l.135 + `core/project.ts`; subir uma sobe em todos sem re-recorte ao reabrir).
  Devolve **`{ project, warnings }`**: descartes silenciosos (imagem/extra/extensão fora da cota, blocos com
  tipo desconhecido, pro→classic) viram avisos que o `ImportButton` mostra. ⚠️ `blocksState` é
  **tudo-ou-nada** (`sanitizeImportedBlocksState`): um bloco fora de `CORE_BLOCKLY_BLOCK_TYPES` (ou da
  allowlist da extensão) zera TODOS os blocos — todo bloco novo PRECISA entrar no allowlist (guardado pelo
  drift `blockAllowlist.test.ts`).
  **A recusa fala com a criança (02/10/2026):** `components/projects/importRefusal.ts` escolhe a
  FRASE (`projects.importRefused.*`: mais nova, blocos, partes, grande demais, genérica) e o
  detalhe técnico vai só ao console. Os tetos de tamanho lançam **`ProjectTooLargeError`**
  (`core/projectDocument.ts`), que NÃO estende `ProjectDocumentError` de propósito: o `/jogar` e a
  migração local leem aquela classe como "aguardando conversão", e grande demais é permanente.
  Depois do `importProjectFromJSON` o projeto já está gravado: o aviso de ferramenta bloqueada usa
  o NOME (`extensionDisplayName`, exportado pela store) e um tropeço do host ao abrir não vira
  "Nada mudou na sua lista". ⚠️ O botão mora na lista INICIAL: um `import()` novo ali (a primeira
  versão buscava o catálogo de extensões por conta própria) parte o pacote em mais um arquivo e
  reprova o teto de 20 do `initialBundleBudget.test.ts`. Use o que a store já carrega.
- **Virar profissional** (`src/state/convertToPro.ts` → `convertClassicToProTree`, ação `convertToPro`
  no `projectStore`): graduação **one-way** do básico (3 arquivos) p/ a árvore Vite — reusa
  `buildClassicFileMap` SEM minificar (é código que o aluno vai editar), index.html na raiz, assets p/
  `public/`, referências relativas → absolutas, config do template vanilla (mas não os src/index do
  template). `ConvertLegacyPrompt.tsx` (no `Shell`) oferece a conversão automaticamente ao abrir um
  básico **legado com `extraFiles`** (Blocos/Ponte não editam extras) — "Transformar" ou "Agora não".

## Topbar: o menu ⋯ e os materiais (18/09/2026)

Relato dela: *"aquele menu de três pontinhos não está claro; e o painel de importação está com
imagem, modelo 3D e som tudo no mesmo lugar dentro de Imagem — como é que a criança vai adivinhar
que som ela vai ter que importar clicando no link Imagem?"*. A régua pedida foi a mesma da
reorganização da paleta do Jogo 2D (13/09): grupo = a COISA do mundo da criança, ordem de uso,
**nenhum grupo de despejo**, cada item em um lugar só, e a árvore como **dado PURO** com a lista
derivada dela.

**A árvore é `components/layout/topbar/menuLayout.ts`** (molde de `game-2d/palette.ts`): só grupo,
ordem e chave de texto. A `Topbar` registra um `Partial<Record<StudioMenuItemId, MenuItemBehavior>>`
com o que cada item FAZ, e as seções saem de um `map` sobre a árvore — item ausente do mapa não
aparece (é assim que as features desligadas pelo host somem, sem um `if` de exibição sequer).

Seis grupos: **Editar** (desfazer/refazer, só abaixo de `STUDIO_BAR_UNDO_MIN_PX`) · **O meu jogo**
(Salvar · Trazer o que eu enviei · Extensões · Virar profissional) · **Materiais** (Imagens · Sons ·
Modelos 3D) · **Mostrar** (Console · Terminal · IA) · **Levar o jogo** (Baixar o projeto · Baixar o
código · Baixar para publicar) · **Estúdio** (Mudar tema · Meus projetos). Saíram "Arquivo" (nome do
sistema de arquivos) e "Exibição"/"Conta", que tinham virado despejo — o gerenciador de materiais
morava em "Exibição".

- ⚠️⚠️ **A linha de apoio (`MenuItem.hint`) não pode entrar no NOME acessível**: o nome viraria
  "Baixar o código um .zip com o código…" e todo `getByRole('menuitem', { exact: true })` dos e2e
  quebraria em silêncio. Mas também não pode SUMIR para quem usa leitor de tela — ela existe porque
  o nome sozinho não basta. O `Menu` aponta `aria-labelledby` para o span do rótulo e
  `aria-describedby` para o da dica. Um `aria-label` cru resolvia a primeira metade e apagava a
  segunda (foi a primeira versão, pega no full review).
- ⭐ **O id do item vai ao DOM (`data-sz-menu-item`)**: perguntar pelo RÓTULO é ambíguo — com dois
  itens de mesmo texto, um item morto passa por vivo. Medido ao sabotar o drift.
- ⚠️ **"Virar profissional" mora em "O meu jogo", não com os três "Baixar"**: ele não leva o jogo a
  lugar nenhum, transforma este projeto e apaga os blocos para sempre. No grupo das saídas, o
  agrupamento ensinava que os quatro são a mesma coisa.
- ⚠️ **Nomes que o review consertou porque MENTIAM**: "Publicar na internet" virou **"Baixar para
  publicar"** (o `ExportDialog` termina num download; nada é publicado, e o nome competia com o
  Compartilhar, que é o único que põe o jogo no ar) e "Levar para o Estúdio" virou **"Baixar o
  projeto"** (dentro do próprio Estúdio Completo, "levar para o Estúdio" mandava a criança para
  onde ela já estava).
- Drift em `components/layout/__tests__/menuLayout.test.tsx`: item da árvore que nenhum contexto
  real constrói, a lista LITERAL de ids do contexto com tudo ligado (um piso numérico deixava um
  grupo inteiro sumir calado), o agrupamento conferido contra os grupos esperados (sem isso,
  achatar o menu numa lista só passava verde) e a régua do despejo com a metade que morde. A
  direção oposta fica com o COMPILADOR: o mapa é tipado pela árvore, e por isso o
  `undoRedoMenuItems` devolve `id: 'undo' | 'redo'` — com `MenuItem` cru era preciso um `as` no
  código de produção, e o compilador deixava de ser rede.

### A janela "Materiais do jogo" (era "Imagens e sons")

Três portas no menu abrem a MESMA janela, cada uma na SUA aba. O `AssetsPanel` virou a CASCA (tira
de abas, cota do projeto, recado de erro, inputs de arquivo, modais aninhadas) e cada aba mora em
`components/assets/tabs/` (`ImagesTab`, `SoundsTab`, `Models3DTab`, mais o `common.tsx` com a tira
e as peças repetidas). O estado caro — biblioteca pessoal, catálogos do Pinta e do Molda — fica na
casca e desce por props: carregá-lo por aba refaria a varredura de desenhos a cada troca.

- ⭐⭐ **A régua da aba 3D tem TRÊS motivos independentes** e é FONTE ÚNICA
  (`projectHas3DMaterials` em `components/assets/has3DConsumer.ts`, consumida pela aba E pela porta
  do menu): há quem consuma 3D; o projeto TEM arquivo 3D (um órfão precisa continuar gerenciável);
  ou o host deu o "Trazer do Molda" — sem o terceiro, a porta do Molda sumiria justo para quem
  ainda não instalou nada de 3D, inclusive para trazer TEXTURA, que é imagem e entra em qualquer
  projeto. As duas cópias da conta viveram um commit separadas; o review as juntou antes de
  divergirem.
- ⚠️⚠️ **`projectHas3DConsumer` faz `JSON.stringify(blocksState)` e passou a rodar no caminho
  QUENTE**: a Topbar nunca desmonta e o seletor do zustand reexecuta a cada `set()` da store — cada
  tecla na Ponte, cada lote de 120 ms do Blockly. Medido no Reino Zero (blocksState de 216 KB):
  1,15 ms por chamada, **+66% no tempo de cada atualização** de um projeto sem 3D. Hoje há cache por
  IDENTIDADE do `blocksState` (WeakMap), que mata o caso pior — digitar no Monaco troca `files`,
  nunca o `blocksState`. E o seletor devolve um BOOLEAN, nunca a referência do projeto (devolvê-la
  re-renderizaria a barra a cada tecla).
- ⭐⭐ **A aba não é um interruptor.** `openAssetsTab` é a ação das PORTAS (fechada abre; outra aba
  troca; a mesma aba fecha, porque a porta é a entrada e a saída); `setAssetsTab` é a da TIRA. Ligar
  a tira à ação da porta fazia o clique na aba já ativa fechar a janela inteira — achado no
  navegador, com a janela aberta.
- ⭐ **A fiação mora num lugar só** (`components/assets/useAssetsPanel.ts`): o `Shell` e o teste
  consomem o MESMO hook. Um teste que refizesse a fiação à mão estaria testando a própria cópia —
  reverter o `Shell` passava verde, e foi o que o full review provou.
- ⚠️ **O fallback de aba avisa o host**: a aba pode sumir COM a janela aberta (excluir o último
  `.glb` de um projeto sem extensão 3D). Sem devolver a escolha à store, ela ficava em `models3d`,
  nenhuma porta do menu aparecia ligada e "Imagens" precisava de dois cliques para fechar.
- ⚠️ A janela ESPELHA a aba pedida em estado próprio (padrão "ajustar estado quando a prop muda",
  sem efeito): controlada só por fora, ela ficava inerte para qualquer host que não religasse o
  callback.
- ⚠️ **Só a aba ATIVA leva `aria-controls`**: a janela renderiza um painel só, e referência
  pendurada é atributo ARIA inválido que o axe classifica como *incomplete* — ou seja, não reprova
  ninguém.
- ⚠️ O `Tabs` de `components/layout/TabStrip.tsx` NÃO serve aqui: é para painel de ALTURA FIXA e
  mantém todos os filhos montados (xterm/Monaco/Blockly/iframe). Numa modal rolável, `h-full` +
  `overflow-hidden` cortariam a lista.
- ⚠️ O emoji da aba "Imagens" colide com o do card da galeria do Pinta, e `getByText` **não**
  respeita `aria-hidden`: teste que procure emoji nesta janela tem de escopar no `role="dialog"` ou
  no `role="tabpanel"`.
- **A copy toda aponta a aba certa** (som → `"Sons"`, modelo/céu → `"Modelos 3D"`, imagem →
  `"Imagens"`, sempre com "no menu ⋯"): campos do Blockly, avisos dos runtimes das cinco extensões,
  manuais, `ai.ts` do Zappy e o `audioBridge` do núcleo. ⚠️ O manual do Jogo 2D está a ~90
  caracteres do teto de 60.000 do manifesto: medir o delta antes de commitar (este lote ENCOLHEU 23).

## Topbar: ações (06/2026, histórico)

A `Topbar` (`components/layout/Topbar.tsx`) deixa SOLTO só o botão **"Compartilhar"** (quando há
`share`) + o toggle de Preview + o menu **⋯**. **Salvar e Baixar VIVEM no ⋯** (à época na seção "Arquivo", junto
de Exportar/Virar profissional; ver a seção de 18/09/2026 acima para os grupos de hoje) — decisão de UX do estúdio-produto kids (Topbar enxuta). O badge de
status ("Salvo"/"Não salvo"/"Erro") continua visível na Topbar comunicando o estado. Mudança no
componente COMPARTILHADO → vale p/ `<StudioEditor>` E `<StudioLesson>` (na aula o Baixar já era oculto
por `features.download:false`; o Salvar agora também fica no ⋯).
**Mais 2 itens no ⋯ → Arquivo (28/06; hoje em "Levar o jogo" e "O meu jogo"):**
- **"Exportar para o Estúdio"** (SEM gate, vale nos DOIS componentes): baixa o projeto ATUAL como
  `.szproject.json` — o MESMO formato que a listagem importa (`downloadProjectAsJSON` em
  `export/download.ts`, reusada também pelo `ProjectCard`). É como a criança leva o projeto da AULA
  para o **Estúdio Completo** (importar lá). i18n `topbar.exportStudio`.
- **"Sincronizar com o enviado"** (OPT-IN, só na aula): aparece quando o host passa
  **`onCloudSync?: () => void`** (`StudioCommonProps`; contexto `studio/cloud-sync.ts` —
  `useStudioCloudSync`; latchado no `StudioCore` como o `share`). O Studio só dispara o callback; o
  HOST (member-shell) puxa a entrega do servidor e troca o projeto via `StudioHandle.replaceProject`.
  i18n `topbar.cloudSync`; ícone `IconRefresh` (novo em `ui-internal/icons.tsx`).

## Chrome do HOST na Topbar e na lista (07/09/2026)

O kids parou de sobrepor o selo "Guardado na sua conta" ao Estúdio (overlay no canto da lista e
do PRO; o editor nem tinha) e de reservar uma calha ao lado para o puxador do menu: os dois
entraram na `Topbar` e no cabeçalho da `ProjectList`, desenhados AQUI. O contrato é
`StudioHostChrome` (`src/studio/host-chrome.ts`, espelho estrutural do `HostChrome` do
community-kids — **só dados, nunca `ReactNode`**: `menu: {hidden, label, onToggle} | null` e
`status: {tone, icon, label, text} | null`), num contexto PRÓPRIO e VOLÁTIL como o
`StudioShareDisabledContext` (muda a cada saving↔saved; fora do `StudioCore` para não
re-renderizar o editor): **`StudioHostChromeProvider`** + `useStudioHostChrome()`, exportados no
index. O host embrulha `<ProjectList>` + `<StudioEditor>` (e o `StudioProEditor` do member-shell —
mesma instância do módulo no bundle do kids) num único Provider. Default `null` = nada aparece
(playground, bloco de aula, admin, adulto).

- O botão do menu é `components/layout/HostMenuButton.tsx` = a receita COMPARTILHADA
  `.sz-tool-btn-menu` de **`@sistemazero/ui/tool-chrome.css`** (44px, borda 2px, fundo de
  painel, sombra dura; "menu escondido" = borda e tinta suaves do acento via
  `[aria-pressed="true"]`; sem `title`: com `aria-label`, `title` vira descrição e o leitor
  repete — regra do kids), a MESMA do Pinta e do Pensa (lote do mesmo dia: ela reclamou que os
  três tinham saído diferentes). ⚠️ Foi uma **ABA colada na linha da sidebar** até 11/09/2026;
  desde as telas-modelo é o QUADRADO de cantos de 12px DENTRO do padding (40px no mouse, 44px no
  toque), e o `--sz-tool-inset` saiu da Topbar e da `ProjectList`. Mora ali, e não em `studio/host-chrome.ts`, porque aquele é o
  contrato de DADOS `.ts` que o kids consome. Topbar: o menu é o PRIMEIRO botão do `<header>`
  (antes da marca). O status vem logo após o "Salvo": desde 11/09/2026 só a NUVEM em repouso e a
  frase curta quando algo acontece (ver "A barra do editor das telas-modelo"), e a **BOLINHA**
  (`h-2.5 w-2.5`, texto no `aria-label`/`title`) abaixo de 1400px (`STUDIO_BAR_LABELS_MIN_PX`, o
  que inclui o estreito e o compacto) — a Topbar não tem wrap, e o
  selo do host cede antes do "Salvo" (`HOST_STATUS_DOT_CLASS` no `host-chrome.ts`; o
  `HOST_STATUS_BADGE_TONE` saiu com o `Badge`). Ícones `IconPanelLeftClose/Open`.
- `ProjectList`: menu antes do bloco do h1 (`.sz-tool-header__lead`), status como 1º item das
  ações na PÍLULA compartilhada `.sz-tool-status(--tom)` com a frase inteira (o `title` é o nome).
- ⚠️ Nenhum texto do host contém "Salvo": `e2e/smoke.spec.ts` usa `getByText('Salvo')` estrito.
- ⚠️ A `ProjectList` DEPENDE do `tool-chrome.css` no host (kids e playground importam; ver
  `docs/embedding.md`); o editor NÃO (admin/adulto não importam, e lá o menu do host não existe).
- Testes: `components/layout/Topbar.test.tsx` (o primeiro teste da Topbar: wide/narrow/compact,
  sem Provider), `projects/ProjectList.hostChrome.test.tsx` e `styles/tokens.test.ts` (a ponte
  `--color-sz-*` → `--sz-tool-*` nos dois blocos de tema; o `@theme` intocado).

## A barra do editor das telas-modelo (11/09/2026)

A `Topbar` segue a imagem-modelo do Estúdio dela (plano `o-design-da-plataforma-composed-gray.md`,
lote 7, passo 9). É o MESMO componente do Estúdio Completo, do bloco de aula, do admin e da
comunidade adulta, então o desenho vale em todos, cada um com as cores dele: as regras são as
**`.sz-bar-*` do `studio.css`** (na `@layer components`), pintadas com os `--color-sz-*`. Onde a
imagem pede um tom que só o kids tem, a cadeia tenta o `--sz-tool-*` e cai num `--color-sz-*`
(o círculo creme do voltar é o `--color-sz-panel-soft` fora do kids, nunca um creme literal).
Conferido no playground com os primitivos e com todos os `--sz-kids-*`/`--sz-tool-*` anulados
(`initial`), que é o que o admin e o adulto veem.

- **Três grupos** (`.sz-bar__start|__center|__end`): à esquerda [menu do host][← marca][nome ✎]
  [Salvo][nuvem]; no meio o segmentado dos modos; à direita [Zappy][desfazer][refazer][olho][⋯]
  [Compartilhar] (desfazer e refazer desde o passo 10, abaixo). O
  segmentado fica no meio do espaço LIVRE entre as pontas (margens automáticas), que é o que a
  imagem mede (a 1440px ele começa em 668, não no centro exato). ⚠️ A primeira versão tinha as
  duas pontas crescendo por igual: a esquerda ficava presa na metade dela e o NOME do projeto
  sumia com a direita sobrando (visto no playground). Sem espaço, só o nome encolhe.
- **Largo** (a partir de 1024px) = 68px; **estreito e compacto** = 52px, com o segmentado, o Zappy
  e o Compartilhar só no ícone (o rótulo vira `sr-only` e o nome acessível não muda; o modo ganha
  `title`). Quem abre o painel do Zappy no largo agora começa em `top-[4.25rem]`.
- ⭐ **Os limites da barra (full review de 11/09/2026)**, medidos no playground com o chrome do host
  e no pior caso de texto ("Alterações não salvas" + "Não consegui guardar"): com desfazer e
  refazer na barra, os limites antigos deixavam a esquerda passar por baixo do segmentado. Hoje,
  em `layoutBreakpoints.ts`: **`STUDIO_BRAND_MIN_PX` = 1600** (era 1360), **`STUDIO_BAR_LABELS_MIN_PX`
  = 1400** (abaixo dele o segmentado, o Zappy e o Compartilhar ficam só no ícone, ainda na altura
  larga, e o selo do host vira a bolinha), **`STUDIO_BAR_UNDO_MIN_PX` = 720** (abaixo dele
  desfazer e refazer moram no "⋯") e **`STUDIO_BAR_COMPACT_MAX_PX` = 520** (a BARRA fica compacta
  antes do `STUDIO_COMPACT_MAX_PX`, que também decide a paleta do Blockly e por isso não mudou).
  O nome tem piso de 4.5rem fora do compacto e, depois dele, quem cede é o TEXTO dos selos, com
  reticências (`.sz-bar-seal__text`, a frase inteira no `title`). De 1600 a 390px, nada passa por
  baixo do segmentado. ⚠️ O "Salvo" ganhou um span próprio para o texto: nos testes, a pílula é o
  `parentElement` do `getByText('Salvo')` (o e2e `smoke.spec.ts` segue achando o texto).
- Peças em `components/layout/topbar/`: **`BackBrand`** (UM botão, o círculo da seta + a marca
  "Sistema Zero Studio"; nome e `title` "Voltar à lista de projetos" intactos para os e2e; abaixo
  de **`STUDIO_BRAND_MIN_PX` = 1600** a marca vira `sr-only` e a divisória sai, porque com o menu
  do host, a nuvem, o Zappy, desfazer, refazer e o Compartilhar ela comia o nome; sem `onExit` é a
  marca estática, só quando cabe), **`ProjectNameField`** (a pílula com o lápis, sem o lápis no compacto; clicar
  leva o FOCO ao campo com o texto selecionado, Enter grava e Esc desiste, os dois devolvendo o
  foco à pílula; antes o botão sumia e o foco caía no `body`), **`SavePill`** (a pílula menta
  com o visto; "não salvo" e erro sobre o painel com o fio; SEM `role` no largo e no estreito, a
  bolinha com `role="status"` na barra compacta, abaixo de 520px), **`HostStatusSeal`** (em
  repouso só a nuvem, nome no `title`; com algo acontecendo a frase curta; bolinha abaixo de
  1400px), **`ModeSegment`** (um
  `fieldset` com a legenda `sr-only` "Modo de edição", ícones `IconBlocks`/`IconArrowLeftRight`/
  `IconCode`, o ativo no azul da marca) e **`BarIconButton`** (o círculo quieto do olho). O "⋯" é
  o `Menu` com `triggerVariant="bar"` (o `cn` daqui não tem tailwind-merge, então trocar a classe
  de base pedia uma variante). O mapa de ícones do selo mora em `layout/hostStatusIcons.ts`,
  compartilhado com a `ProjectList`.
- Contraste medido nos quatro cenários (kids e sem kids, claro e escuro), régua 4,5:1 para o texto
  de 13 a 15px em negrito: o pior par é o "Salvo" sem kids no claro (4,69). Os fundos tingidos
  misturam pouco do tom (10% no "Salvo", 8% no Zappy), e o vermelho do erro leva um quarto da
  tinta do texto: puro, ele dava 3,9:1 sobre o painel navy do kids.
- Testes: `components/layout/Topbar.test.tsx` (os grupos, a marca que vira `sr-only`, a marca
  estática, o segmentado, o "Salvo" nos três tons e no compacto, o foco do nome, o Zappy e o
  Compartilhar com e sem motivo de bloqueio, além dos casos do chrome do host).

### Desfazer e refazer na barra (11/09/2026, lote 7, passo 10)

Os dois círculos da tela-modelo entre o Zappy e o olho da prévia (abaixo de 720px, a seção
"Editar" do "⋯"). Nome acessível fixo "Desfazer"/"Refazer"; a dica diz ONDE ("Desfazer nos blocos
(Ctrl+Z)", "no código"; ⌘Z no Mac); sem nada a desfazer, desligados.

- **Registro por instância** `state/editorHistory.ts` (no molde do `pendingEditorEdits`, dentro das
  `StudioStores`, `useEditorHistory()`; `null` fora de um <Studio>, e aí a barra não mostra os
  botões): cada editor REGISTRA um adaptador com a pilha dele (`undo`/`redo`/`canUndo`/`canRedo`/
  `subscribe`), e a barra lê pelo `useSyncExternalStore` (`topbar/UndoRedo.tsx`, `useUndoRedo`).
  A saída de um editor antigo não derruba o novo do mesmo alvo (a remontagem wide ⇄ narrow).
- **O alvo** (`historyTargetFor`): os blocos no modo Blocos, o código no Código e, na Ponte, o
  ÚLTIMO editor tocado (os blocos até a criança tocar no código). Só um gesto dela troca:
  `pointerdown`/`focusin` no contêiner do Blockly, `onDidFocusEditorText` do Monaco e, no
  estreito, escolher a aba (`NarrowEditorPane.onSelect`). Clicar na barra ou uma mudança feita
  por programa não troca.
- **Blocos** (`components/blocks/blocklyHistory.ts`): a pilha do próprio Blockly (a mesma do
  Ctrl+Z): `workspace.undo(false|true)` depois do `hideChaff`, fora de arrasto e de workspace só
  de leitura; a barra só re-renderiza quando o TAMANHO de uma pilha muda. ⭐ **O Blockly nunca
  limpa a pilha sozinho** (nem `load` nem `clear` chamam `clearUndo`, conferido no
  `blockly_compressed`): depois que a Ponte reconstruía os blocos a partir do código, o desfazer
  (inclusive o Ctrl+Z de antes deste lote) repetia passos de ANTES da recarga. O `BlocklyPanel`
  chama `forgetBlocklyHistory` só nas recargas vindas de FORA do canvas (o efeito de restauração,
  que já ignora o que o próprio workspace gravou). Provado no e2e: sem o esquecimento, o botão
  seguia ligado depois da recarga. Ele é o `clearUndo` (que no Blockly 12 já esvazia a fila
  pendente; a chamada à parte ao `clearPendingUndo` saiu no full review de 11/09/2026) mais o
  AVISO à barra: o `clearUndo` não gera evento, então uma recarga sem evento nenhum (canvas que
  já estava vazio) deixava o "Desfazer" ligado. O aviso vem de um `WeakMap` workspace → conferir
  as pilhas, preenchido no `createBlocklyHistory`; o `dispose` só apaga o PRÓPRIO registro (na
  remontagem wide ⇄ narrow o adaptador novo pode já estar lá).
- **Código** (`monaco/monacoHistory.ts`, importado pelo CAMINHO para não arrastar o Monaco para o
  chunk dos modos; `components/code/useCodeHistory.ts` + o `onEditorReady` novo do `MonacoTabs`,
  ligado no `BridgeMode` e no `ProCodeMode`): o Ctrl+Z do Monaco é `editor.getModel().undo()`
  (`CoreEditingCommands.Undo`), e é o que se chama, direto no modelo DESTE editor. ⚠️ O comando
  global (`editor.trigger(…, 'undo')`) sem o foco no editor manda o desfazer para o último editor
  ATIVO da página. O TextModel da 0.52 tem `canUndo`/`canRedo` (fora do `.d.ts`); sem eles, cai
  no comando e o botão fica sempre ligado. A barra só é avisada quando `canUndo`/`canRedo` MUDA,
  como no Blockly (cada aviso re-renderiza a barra inteira, e avisar a cada tecla fazia isso a
  cada letra); trocar de aba avisa sempre e passa a comparar com a aba nova. ⚠️ O Monaco agrupa a digitação por palavra: cada
  clique desfaz um grupo, como o Ctrl+Z. O `setValue` que a Ponte faz quando os blocos mudam o
  código zera a pilha do código, então cada editor desfaz só enquanto é ele quem manda.
- Os ↶↷ do `WorldComposerPanel` passaram a se chamar "Desfazer no mundo"/"Refazer no mundo" (dois
  "Desfazer" na mesma tela confundiam o leitor e os testes).
- Testes: `state/editorHistory.test.ts`, `components/blocks/blocklyHistory.test.ts` (workspace
  headless de verdade, com o `load` e o `clear` que não limpam a pilha), `monaco/__tests__/
  monacoHistory.test.ts`, `components/layout/Topbar.test.tsx` (os círculos, a dica por alvo, a
  Ponte, o modo Código e o compacto) e o e2e `e2e/topbar-undo.spec.ts` (Blocos, Ponte com o
  código, a recarga que esquece e o celular).

## Compartilhar (publicar no Mural dos Criadores)

Botão **"Compartilhar"** na Topbar (solto, ao lado do ⋯) que publica o projeto no **Mural dos
Criadores** + gera um **link PÚBLICO de jogar**. **Opt-in**: só aparece quando o host passa um
`share?: StudioShareAdapter` (prop em `StudioCommonProps` → vale p/ `<StudioEditor>` E `<StudioLesson>`).
A capacidade é GENÉRICA de propósito — serve ao estúdio de AULA hoje e ao estúdio-produto standalone
no futuro, sem retrabalho. **Desabilitar o botão** (sem escondê-lo): prop **`shareDisabledReason?: string`**
(também em `StudioCommonProps`) — texto presente = botão VISÍVEL porém desabilitado, com o texto como
tooltip; `undefined` = habilitado. ⚠️ Ao contrário do `share` (latchado em `useState`), é VOLÁTIL: vive
no `StudioShareDisabledContext` (NÃO latchado, lido ao vivo no Topbar via `useStudioShareDisabledReason`)
— o host troca conforme o estado. O kids usa p/ só liberar o Compartilhar APÓS a entrega ao professor.

- **Adapter** (`src/studio/share.ts`, contexto INTERNO latchado como o `activity` — só os TIPOS saem no
  index): **`generateDescription?`** ({project,title}) → Promise<string> (rascunho da IA, SERVIDOR — nunca a
  BYOK do aluno; **OPCIONAL** — ausente = SEM IA: o dialog não gera nem mostra o botão; é o caso do Estúdio
  da AULA, onde o admin define o resumo e a criança só ajusta; presente = Estúdio Completo, projeto livre) e
  `publish({project,coverDataUrl,useAdminCover?,title,description}) → Promise<{muralUrl?,playUrl?}>`.
  Toda a rede/R2/hub/IA-de-servidor vive no HOST (community-kids via member-shell); o Studio só ORQUESTRA
  a UX. Campos novos do adapter: **`presetCoverUrl?`** (capa padrão do curso/admin — fallback do print +
  preview) e, no publish, **`useAdminCover?`** (`true` = usar a capa padrão; o HOST re-resolve a URL no
  servidor, não confia no cliente — mutuamente exclusivo com `coverDataUrl`).
- **Dialog** (`src/components/layout/ShareDialog.tsx`, sobre o `Modal` de `#ui`): **UM MODAL SÓ** (redesenho
  06/2026 — enxugou a máquina de passos antiga): texto do que vai acontecer + **aviso de SNAPSHOT** → campo
  **Título** (editável — oculto quando `titleEditable:false`, ex.: aula) → campo **Resumo** (editável; o botão
  "Gerar/Regerar" com IA aparece SÓ quando o adapter tem `generateDescription` — Estúdio Completo) → **Capa**:
  botão **"Gerar capa"** (`variant="primary"`, ação principal) que tenta o `captureCoverFromProject`; se voltar `null` usa a capa do curso (`presetCoverUrl`)
  e, faltando ela, pede **upload** de imagem da criança (`<input type=file>` → dataURL); também há "Usar a capa
  do curso" e "Enviar uma imagem" sempre disponíveis. **Publicar só HABILITA com título + resumo + capa**
  preenchidos (nada em branco). **Preset (economia de IA):** `presetTitle`/`presetDescription` (admin da aula)
  abrem o modal já preenchidos e, com `presetDescription`, NÃO chamam a IA (a criança edita ou clica "Gerar").
  Sem preset (Estúdio Completo) → a IA gera o rascunho na abertura. Se o adapter define **`onPublished`**, a
  tela de sucesso interna é PULADA: o dialog FECHA e entrega os links ao host (kids comemora com o Zappy +
  "Jogar"); sem ele (Estúdio Completo) → tela de sucesso padrão. ⚠️ **Captura (`coverCapture.ts`):** o iframe
  oculto NÃO usa mais `visibility:hidden`/off-screen (parava o `requestAnimationFrame` → "sem foto" nos jogos
  2D); agora fica na viewport com `opacity:0` (composto, rAF roda). Mesmo assim, projeto sem canvas / falha →
  `null` e a UI cai na capa do curso / upload.
- ⭐ **A capa "toda preta" (08/2026) — quatro fatos que só juntos viram o defeito.** Ela relatou um jogo
  de fundo LARANJA cuja capa saía um retângulo preto. Na ordem:
  1. **O fundo do palco é CSS, não pixel.** `game-2d/runtime/stage.ts` faz `c.style.background = cor` (e
     no `document.body`), e o `clear()` de cada quadro usa **`clearRect`** — nunca um `fillRect` de fundo.
     O gk faz igual, por regra CSS injetada (`game-2d-advanced/runtime/shell.ts`).
  2. **`toDataURL` lê só o drawing buffer** → o PNG sai com o desenho sobre TRANSPARENTE, sem o laranja.
  3. **A miniatura do card é JPEG, que não tem alfa** (`thumbCapture.ts`) → transparente vira **PRETO**.
  4. **A passada 1 corta a passada 2** (`if (canvasUrl) return canvasUrl`): bastava a do canvas "dar certo"
     para a passada DOM — a única que enxerga o CSS — nunca rodar.
  ⚠️ **Funcionava por acidente** até 08/2026: o harness só agendava por `requestAnimationFrame`, que não
  dispara em aba de fundo/página saindo; a passada 1 estourava o timeout e caía na 2. Quando o `2b918afb`
  somou um `setTimeout` como rede, a passada 1 passou a "vencer" e a capa preta apareceu.
  **Hoje o harness COMPÕE o fundo dentro do iframe** (único lugar onde a cor existe): copia para um canvas
  2D próprio, DETECTA quadro em branco (todo alfa 0 → `post(null)`, devolvendo a vez ao rasterizador DOM — é o
  que cobre o 3D cujo buffer WebGL já foi descartado, já que nenhuma extensão passa `preserveDrawingBuffer`)
  e pinta a cor em **`destination-over`** (`getComputedStyle(canvas).backgroundColor` → `body` → branco).
  O `thumbCapture` ainda preenche branco antes do `drawImage`, como rede para qualquer print futuro.
  Provado em `cover/__tests__/` (o harness é string de JS puro: avaliado com `new Function` sobre um
  `document` falso, mesmo padrão dos testes de runtime das extensões). **Nunca havia teste nenhum da
  captura** — só do elo card ⇄ miniatura —, e foi por isso que a regressão passou batida.
- ⭐⭐ **A capa do CARD não é mais tirada na saída: ela vem do preview que já está
  rodando (08/2026).** Relato dela: *"não é toda vez que tira o print, e às vezes aparece a tela
  desatualizada… precisei entrar e sair várias vezes, e quando apareceu foi só a cor de fundo, sem o
  texto do placar"*. A causa é estrutural: fotografar AO SAIR exige que o navegador entregue quadros
  exatamente no instante em que a página está sendo desmontada, e ele estrangula o `requestAnimationFrame`
  justamente ali. Nenhum ajuste de espera conserta isso — o caminho depende de um recurso que o navegador
  está retirando. Peças: **`preview/snapshotBridge.ts`** (string pura injetada no iframe, inerte até o
  editor PEDIR; responde por `postMessage` com `targetOrigin`, autenticando `e.source === window.parent`)
  + **`cover/latestSnapshot.ts`** (última foto boa por projeto, em memória de MÓDULO porque o
  `PreviewIframe` que escreve e o `StudioCore` que lê são desmontados em ordens diferentes; prazo de
  validade de 5 min) + o pedido periódico no `PreviewIframe`.
  - ⭐⭐ **A foto sai em DUAS fases, e é isso que a torna barata.** Medido em Chrome real (palco
    800×480 com 40 sprites e texto, 150 amostras): a foto inteira custa **1,7 ms** na mediana, mas o
    `toDataURL` sozinho chegou a **17,5 ms** no pior caso — mais que um quadro inteiro (16,6 ms). Só
    que a parte que PRECISA acontecer dentro do quadro é a cópia do canvas (`drawImage`), e ela custa
    **0,02 ms** — o mesmo que o jogo gasta desenhando um quadro. Então a fase 1 (copiar) fica no
    `requestAnimationFrame` e a fase 2 (codificar em JPEG) sai para `requestIdleCallback`, **com
    `timeout`** — sem ele, uma página que nunca fica ociosa deixaria a foto pendurada e o `emVoo`
    travado. ⚠️ Adiar as DUAS fases devolveria foto preta em jogo 3D: canvas WebGL sem
    `preserveDrawingBuffer` volta vazio se lido fora da janela do quadro.
  - **Orçamento**: primeira foto 2,5 s depois de o preview subir, depois uma a cada 20 s, **pulando
    quando `document.hidden`** (aba escondida não recebe quadros, então ali a foto seria velha) e com
    **um pedido em voo por vez**. O `emVoo` só é liberado no FIM das duas fases — liberar entre elas
    deixaria uma cópia nova sobrescrever a que ainda espera codificação.
  - ⚠️ **`loadedSrcDoc` fica FORA das dependências do efeito de propósito** (o `useExhaustiveDependencies`
    do biome pede isso, e aqui a razão é performance, não lint): o preview recarrega a cada edição, e
    reiniciar o ciclo a cada recarga dispararia uma foto poucos segundos depois de CADA mudança.
  - ⭐ **Quadro EM BRANCO não vira capa.** O caminho antigo já descartava (varredura de alfa) e o
    novo nasceu sem — então um jogo que ainda não desenhou, ou que quebrou no meio de uma edição,
    sobrescreveria uma capa BOA por um retângulo liso: exatamente o sintoma que originou a peça. A
    varredura custa até 6,4 ms, então mora na fase 2. ⚠️ Ela lê o ALFA, então o fundo entra DEPOIS
    dela e por baixo (`destination-over`) — pintar o fundo antes deixaria tudo opaco e a checagem
    nunca acusaria nada. ⚠️ Canvas contaminado não dá para inspecionar: ali NÃO se descarta (o
    `toDataURL` lança no mesmo caso e o catch resolve).
  - ⭐⭐⭐ **Tela DOM por cima do palco entra na foto — via `<svg><foreignObject>` (08/2026).**
    Relato dela: *"no Jogo 2D, o print pega a tela de início certinho; no Jogo 2D Avançado, fica só
    a cor de fundo"*. A causa é estrutural: as telas do gk são `<div class="szgk-panel">`
    **sobrepostos** ao canvas (`runtime/shell.ts makeScreen`), enquanto o g2d desenha as telas NO
    canvas. Fotografar só o canvas nunca as veria. ⚠️ **Isto NÃO é html2canvas** — aquele CLONA o
    documento num iframe interno e lê o `contentWindow` dele, o que é cross-origin até para si mesmo
    numa sandbox de origem opaca, e por isso nunca funcionou aqui. Serializar e desenhar não usa
    iframe nenhum: **medido em sandbox `allow-scripts` SEM `allow-same-origin` — carrega, desenha,
    NÃO contamina o canvas** (o `getImageData` de volta leu os 1293 px do texto) e exporta JPEG.
    - **Gate O(1)**: `document.elementFromPoint` no CENTRO do palco. Diferente do canvas ⇒ tem algo
      por cima ⇒ rasteriza. Assim o jogo comum (que desenha tudo no canvas) não paga nada.
    - ⚠️⚠️ **O enquadramento tem DOIS jeitos de dar errado, e eu caí nos dois em sequência.** (1)
      Encaixar a rasterização pela proporção da **página** faz a foto sair com zoom — relato dela:
      *"parece que foi feito um zoom e pegou só as palavras"* —, porque o painel do editor tem a
      forma que a criança deixou, não a do palco. (2) Recortar pelas coordenadas do canvas **na
      página** cai no vazio — *"voltou a mostrar só a cor do fundo"* —, porque dentro do
      `foreignObject` o layout de FORA não existe: o body que centraliza o palco não centraliza
      nada ali, e o conteúdo fica no canto. **A resposta é ancorar no CONTÊINER do palco**
      (`canvas.parentElement`): o SVG tem o tamanho dele e o recorte usa coordenadas RELATIVAS a
      ele. Provado em Chrome nos quatro layouts (centralizado em página alta, centralizado em
      página larga, canto superior esquerdo, com padding): foto idêntica nos quatro.
    - ⚠️ Os estilos de LAYOUT do contêiner (`display`/`flex*`/`padding`/`boxSizing`/`overflow`) vão
      para o **wrapper do foreignObject**, não para o clone: só os `childNodes` do clone são
      serializados, então estilo posto no clone é JOGADO FORA. Os `<canvas>` do clone são
      **escondidos**, porque canvas serializado vem SEM os pixels e viraria um retângulo vazio
      tapando o jogo.
    - ⚠️⚠️ **`background` NÃO entra na lista de layout, e `position` também não.** O `#szgk-stage`
      pinta um fundo OPACO (`background: config.bg`): copiá-lo faria a rasterização TAPAR o jogo —
      e as telas de lá são semitransparentes (`rgba(0,0,0,.35)`) justamente para o jogo aparecer
      atrás. E o palco é `position:fixed`, que herdado tiraria o wrapper do lugar.
    - ⚠️⚠️ **Geometria real do gk, que nenhum cenário inventado reproduz:** `#szgk-stage` é
      `position:fixed; inset:0` (a JANELA inteira) com o canvas centralizado, **transbordando**
      quando o jogo é maior que o painel do editor. Janela 500×700 com canvas 800×480 ⇒ origem do
      recorte em **x = −150**, negativo — e isso é correto: a parte do palco fora da janela também
      não existe na tela (`overflow:hidden`), e origem fora do SVG desenha transparente, que em
      `source-over` preserva o jogo já copiado embaixo. Travado em `previewSnapshot.test.ts`.
    - ⚠️ Um recurso externo (imagem de rede) derruba o SVG inteiro: `onerror` + timeout de 1,5 s
      seguem sem a sobreposição em vez de perder a foto.
    - ⭐ Com tela por cima, palco em branco **não** descarta — a tela de início é foto legítima com
      o canvas ainda sem um pixel, que é o estado do gk antes de "começar".
  - ⭐⭐ **A FRONTEIRA DE CONFIANÇA é o `rememberProjectSnapshot`, não o bridge.** O bridge roda no
    mesmo contexto do programa da criança, que pode postar a mensagem à mão — validar lá dentro não
    vale como garantia. Ali se exige `data:image/` e o teto **da gravação**
    (`MAX_PROJECT_THUMB_CHARS`). ⚠️ Os dois tetos já divergiram: a ponte aceitava 400 KB e o
    `writeProjectThumb` recusa acima de 300 KB **em silêncio** — no meio, a foto era guardada,
    escolhida em vez da reserva, e depois descartada sem que ninguém soubesse.
  - ⚠️⚠️ **Crase crua dentro do template literal do runtime = arquivo quebrado.** Aconteceu a 3ª e a
    **4ª** vez no mesmo dia — a 4ª escrevendo o comentário sobre a 3ª —, e as duas chegaram à tela
    da dona pelo HMR. Repetir o aviso não resolveu, então virou rede:
    **`preview/__tests__/bridgeTemplateCrase.test.ts`** monta os DEZ runtimes injetados no preview e
    compila cada um com `new Function`. ⭐ A régua não é contar crases (os arquivos têm vários
    templates legítimos, e um par de crases pode deixar o arquivo parseável mudando o SENTIDO do
    código): é que **o runtime gerado seja JavaScript válido** — o TypeScript não olha dentro da
    string, então sem isto o erro só aparece no navegador da criança.
  - ⚠️⚠️ **O painel do navegador desta sessão fica OCULTO, e ali a viewport do iframe é 0×0**:
    `visibilityState: 'hidden'` ⇒ nenhum elemento tem layout, todo `getBoundingClientRect` volta
    zero e `elementFromPoint` devolve `null`. Consequência prática: **qualquer coisa que dependa de
    layout dependente de VIEWPORT é inverificável aqui** — inclusive esta rasterização inteira, cujo
    gate é `elementFromPoint`. ⭐ E a armadilha é pior que "não dá para testar": um cenário de teste
    com contêiner de tamanho FIXO em px passa, porque não depende da viewport, e dá a impressão de
    ter provado o caso real. Foi exatamente o que aconteceu — a rodada anterior declarou "quatro
    layouts provados" com um contêiner `width:400px`, que nunca exercitou o `position:fixed` do gk.
    Ao medir layout aqui, **use o CSS de produção** e desconfie de zero.
  - O caminho antigo (`captureCoverFromProject` + `downscaleToThumb`) continua como **RESERVA** e não
    é decoração: cobre quem nunca abriu o preview, quem o deixou parado e a foto que envelheceu.
    `resolveThumb` (`cover/thumbCapture.ts`) prefere a do preview e cai nele. ⚠️ Ele também é o único
    caminho do **ShareDialog** ("Gerar capa"), que é síncrono com o clique e precisa de um print sob
    demanda — os dois usos não se confundem.
  - Testes: `cover/__tests__/previewSnapshot.test.ts` (o bridge é string de JS puro, avaliado com
    `new Function` sobre window/document falsos, mesmo padrão dos runtimes de extensão) — inclusive os
    dois testes simétricos que travam o corte entre as fases. ⚠️ **O round-trip real precisa de um
    navegador com o painel VISÍVEL**: com a aba oculta, `document.hidden` é true e o editor
    (corretamente) nem pede a foto, então esse caminho não é verificável aqui.
- ⭐⭐ **A 2ª passada usa o runtime compartilhado `preview/domRasterizerRuntime.ts`.** Ele serializa
  o DOM num `<svg><foreignObject>`, sem clone via iframe, e funciona na sandbox de origem opaca.
  Tanto `coverCapture` quanto `snapshotBridge` o usam; página sem canvas agora produz foto.
  ⭐ O que segura a peça: a
  captura devolvendo `null` **não apaga a capa que já existe** (`captureAndStoreProjectThumb` sai
  antes de gravar), então uma falha nunca destrói uma foto boa.
- **Player público** (`src/components/preview/StudioProjectPlayer.tsx` + `src/preview/renderProject.ts`):
  `renderProjectToPreviewDocAsync(project)` é a MESMA receita do `coverCapture`/`PreviewIframe` (extensões →
  permissões → assets → `buildPreviewDoc`), extraída, pura e defensiva para snapshots legados
  (sem `files` ou com `installedExtensions`/`extraFiles`/`assets` ausentes/não-array), deduplica extensões
  e devolve `Promise<string>` porque os runtimes são lazy. O nome sem `Async` é alias depreciado que
  também devolve Promise. O componente mantém estado `loading|ready|error`, ignora resposta obsoleta e renderiza o srcdoc num iframe
  `sandbox="allow-scripts allow-modals allow-pointer-lock"` (NUNCA `allow-same-origin`), autostart. Exportado no index E no
  subpath leve `@sistemazero/studio/player` (sem Monaco/Blockly — importante p/ a página pública não
  carregar o editor inteiro). O player usa CSP `strict` por padrão (sem rede passiva) e aceita
  `originAdapter` para trocar `srcDoc` por uma URL HTTP(S) em outra origem; URL same-origin/data/blob
  é recusada. `securityProfile="creative"` é opt-in para conteúdo público que dependa de recursos https.
- ⭐ **`sz:stage` — o iframe informa o FORMATO do palco (20/08/2026):** 4º par de mensagens do
  `buildPreviewControlsRuntime` (`preview/inputBridge.ts`), ao lado de gamepad/áudio/screenshot e,
  como eles, FORA do site exportado. O host pergunta `{type:'sz:stage?'}` e o iframe responde
  `{type:'sz:stage', w, h}` com `c.width`/`c.height` do MAIOR canvas, no `e.origin` de quem
  perguntou.
  - ⚠️ **Maior, e NÃO o `getCanvas()` do ponteiro:** aquele cache aponta para a última tela TOCADA
    (o `at(e)` o remaneja no `pointerdown`), então encostar num canvas secundário — um mini-mapa —
    faria o palco mudar de tamanho no meio da partida. "Maior" é a mesma convenção da captura de
    capa. Travado por teste que toca no secundário antes de perguntar. Nasceu porque a página pública de jogar tinha o palco 5:3 CRAVADO e encaixotava jogo de
  outro formato (um 320x480 saía com ~147px de largura no celular); o host não pode ler nada de
  dentro do iframe, então quem sabe informa.
  - É pergunta/resposta, e não aviso espontâneo, por dois motivos: a resposta ganha um targetOrigin
    de verdade em vez de `'*'`; e o canvas NASCE DEPOIS (quem o cria é o "Ao iniciar" do jogo) e
    ainda pode ser trocado, então quem insiste é quem espera.
  - Respondemos a resolução INTERNA: depois do resize de nitidez ela vale DPR vezes a lógica, mas a
    PROPORÇÃO — que é tudo o que o host usa — continua exata. **Sem canvas responde 0 por 0**, que
    significa "não tenho palco" (página só de HTML e CSS) e não silêncio.
  - ⚠️ Comentário dentro deste runtime VAI para todo documento de preview: escrever o literal
    `allow-same-origin` numa explicação reprova o teste que garante que o doc não o concede. Pego
    por `__tests__/renderProject.test.ts` no mesmo dia em que a peça nasceu.
- ⭐⭐ **`./controls` — o Estúdio diz quais CONTROLES um projeto pede (21/08/2026).** Subpath leve
  (`src/controls/projectControls.ts`, PURO, no molde de `./server-catalog` e `./server-examples`):
  `describeProjectControls(project)` varre a IR e devolve o direcional, as quatro casas A/B/X/Y, as
  pílulas SELECT/START e se o jogo desenha o pad dele. Nasceu porque a página pública de jogar
  mandava 6 teclas fixas enquanto o Jogo 2D já oferece 11 no dropdown (A/D/W/S e F entre elas).
  - ⭐ **A tabela `key`+`code` é ÚNICA e mora aqui.** Os runtimes divergem: o 3D lê `event.code` CRU
    (um botão com `code: 'w'` em vez de `KeyW` é um botão MORTO com cara de certo), o Avançado lê
    `event.key` minúsculo, o Jogo 2D aceita os dois. Nada disso pode ser escrito à mão noutro lugar.
  - ⭐ **Tecla sintética já aciona todas as camadas de AÇÃO** (`z`/`Space`→pular, `x`/`Shift`→correr,
    `Enter`→começar, `Escape`→pausar, e as dez do Avançado), então um canal só cobre as seis
    extensões — sem protocolo novo de entrada.
  - ⚠️ **Direção quase nunca aparece como tecla**, e mesmo assim NÃO existe tabela de helpers de
    movimento aqui: todos eles leem as SETAS (o 3D faz `keys.KeyA || keys.ArrowLeft`, o Jogo 2D manda
    `ArrowLeft` e `a` para a mesma direção). WASD entra junto da seta só quando a criança usou o
    bloco de tecla explícito, que é o caso que ficava sem resposta.
  - ⚠️ Varre por FORMA (procura `type` em todo objeto aninhado), com pilha explícita e `WeakSet` —
    mesmo molde do `gameUiFonts/resolve.ts`, e pelo mesmo motivo (a IR de um exemplo grande passa de
    30 mil nós). Com rede no `script.js` para snapshot sem IR.
  - ⚠️ O subpath é LEVE: só `import type` do núcleo, travado por teste (Blockly aqui colocaria o
    editor inteiro no bundle de quem só quer jogar).
- ⭐ **`sz:pad-interno` (21/08/2026):** o host manda o jogo ligar/desligar o pad que o RUNTIME
  desenha (`SZGame2D.enableClassicControls`). Sem isso o Reino Zero mostrava DOIS direcionais no
  celular. Também é a saída quando o próprio jogo toma a tela cheia: ali o `<iframe>` vira o elemento
  em tela cheia e o console fica fora dele, e promover o pedido é impossível (o gesto foi dentro do
  iframe, o navegador recusa com `Permissions check failed` — medido), então pedimos o pad de dentro.
- **Desafio do mês (Fase 5, 07/2026):** `StudioShareAdapter.challenge?: { key, title }` — presente
  (o host SÓ passa quando a criança possui Clube+Estúdio), o `ShareDialog` mostra o checkbox
  "🏆 Participar do Desafio do mês: {title}" (opt-in explícito, reseta a cada abertura); marcado, o
  `publish` recebe `challengeKey` (`StudioSharePublishInput.challengeKey?`). O gate REAL
  (posse + mês corrente) é do SERVIDOR (hub), com drop silencioso da tag — a publicação nunca
  falha por causa do desafio. i18n `share.challenge.*`.
- **No playground** (`bun run dev`): o `EditorScreen` passa um `share` de DEMONSTRAÇÃO (IA/publish
  mockados; print real) só p/ ver/testar o fluxo — o botão não existe sem `share`.

## `./arte` — a arte do Jogo 2D como fonte ÚNICA (18/09/2026)

Relato dela: *"nas cenas das experiências e demonstrações a aparência está muito fraquinha; a
extensão Jogo 2D já tem o Dino, a nave, o fundo de estrelas, o fundo da floresta, os cactos, e
está bem melhor — se a experiência é do corredinho, a cena tem que ser com os elementos do jogo
real"*. O obstáculo era estrutural: os personagens do Jogo 2D sempre viveram dentro de TEMPLATE
LITERALS em `game-2d/runtime/*` — strings que o TypeScript não enxerga, que ninguém pode importar
e que já derrubaram o pacote dez vezes por uma crase crua. Como a cena de aula não tinha como usar
aquela arte, ela acabou com um SEGUNDO Dino, desenhado à mão em SVG no member-shell.

**`src/arte/`** é a arte como código de verdade, exportada pelo subpath LEVE
**`@sistemazero/studio/arte`** (molde de `./controls` e `./server-examples`: nada de Blockly,
Monaco, three ou React, e nada que toque o DOM em runtime — a cena renderiza no servidor).

- ⭐⭐ **`Pincel` é um `Pick<CanvasRenderingContext2D, …>`**, e é a peça central. Não é "uma
  interface parecida com o canvas": é literalmente o subconjunto que a arte usa, então o runtime do
  jogo passa o `ctx` DIRETO (custo zero, zero risco de divergir) e o TypeScript cobra do pincel de
  SVG a mesma assinatura. Uma interface escrita à mão em paralelo seria a terceira cópia de um
  contrato que já existe.
- ⭐ **`PincelSvg` é um adaptador, não uma reescrita**: `save`/`translate`/`scale`/`rotate` viram
  `<g transform>` ANINHADOS, o que mantém as coordenadas LOCAIS — achatando a matriz, todo `arc`
  viraria uma elipse girada calculada à mão. Volta inteira sai em DOIS comandos `A` (um `A` cujo
  ponto final é igual ao inicial não desenha nada), o sentido é preservado (o recorte da cidade
  fura os buracos com um arco anti-horário), `shadowBlur` vira `feDropShadow` e os ids de degradê,
  recorte e sombra são determinísticos por instância.
- ⚠️ **Nada de globais nos desenhos.** `now()`, `dinoGround(ctx)` e `world.gravity` viraram
  parâmetros (`Ambiente { t, chao, gravidadeParaCima }`). É o que torna o desenho determinístico e
  o que permite a cena animar pelo relógio DELA.
- ⚠️ **Os FUNDOS têm uma mudança deliberada**: o parallax do runtime sorteia com `Math.random()` e
  MUTA a posição a cada quadro; aqui a posição é função de `(semente, área, deslocamento)`. Uma
  cena que renderiza no servidor e re-renderiza a cada gesto não pode sortear o céu. O teste
  `subpath.test.ts` proíbe `Math.random` no módulo inteiro.
- ⭐⭐ **`__tests__/paridade.test.ts` é o entregável central**: avalia a STRING do runtime de hoje
  num escopo com stubs, roda os dois desenhos contra um `PincelGravador` e compara a sequência de
  operações argumento a argumento. É ele que impede as duas cópias de divergirem enquanto
  coexistirem, e é o portão do dia em que o runtime passar a ser GERADO daqui (ainda não é).
  Provado que morde: um `w * 0.52` virado `0.53` no corpo do Dino reprova quatro casos.
- ⭐⭐ **`arte/hud.ts` — o HUD, e não só as figuras (18/09/2026).** Relato dela, depois de olhar uma
  cena de aula ao lado do jogo: *"o placar, por exemplo, você não fez igual ao da extensão Jogo 2D,
  você fez um outro nada a ver com o estilo do jogo"*. Estava certa, e a causa era a mesma das
  figuras: o coração, a barra e as medidas do placar viviam só dentro dos template literals de
  `game-2d/runtime/arcadeKitsHud.ts`. Agora saem daqui, portados VERBATIM e travados pelo MESMO
  teste de paridade: `CORACAO` (lado 22, vão 6), `CORES_DO_HUD`, `caminhoDoCoracao` (o `top = s*0.3`
  da covinha), `desenharCoracao` (= `drawHeart`), `desenharCoracoes` (= `_drawHeartsVisual`, com o
  teto de 20 do runtime) e `desenharBarra` (= `_drawBarVisual`). ⚠️ `caminhoDoCoracao` é separado do
  preenchimento de propósito: a cena desenha a vida PERDIDA como contorno, e sem isso ela inventaria
  outra geometria. Provado que morde: um `0.3` virado `0.31` reprova dois casos. ⚠️ A paridade
  guarda também as CONSTANTES, não só a geometria: o teste passa `22` ao runtime e deixa o `CORACAO`
  daqui decidir do lado da cena, então lado, vão e cor da vida não podem divergir em silêncio.
  ⚠️ `desenharBarra` ainda não tem consumidor (nenhuma das 45 cenas mostra barra de vida): ela veio
  junto porque o HUD é uma unidade e porque é a OUTRA forma do `drawSpriteHealth`.
- Quem consome: `packages/member-shell/src/components/scene-arte.tsx` (`ArteSvg` e
  `FundoDoCenario`) e `scene-hud.tsx` (o placar e os corações da cena), pelos cenários do
  `packages/core/src/learning/scene/cenario.ts`.
- ⚠️ **Ainda NÃO gerado, e isso é decisão DELA** (18/09/2026, depois do full review: *"vamos deixar
  como está por enquanto; depois a gente pensa"*): `game-2d/runtime/*` continua com as strings de
  hoje. O lote que fecha a duplicação (bundlar `src/arte` e emitir `__gen_arteRuntime.ts`) mexe no
  runtime EM PRODUÇÃO e precisa reancorar a catraca de payload gzip (teto E piso), que está a 0,6%
  do teto. Até lá, quem segura as duas cópias juntas é o teste de paridade — ele não é opcional.

## Regras não-negociáveis

1. **Workers cross-bundler**: todo worker nasce de `new Worker(new URL('./caminho-relativo.ts', import.meta.url), { type: 'module' })` com URL **literal inline** — nada de `?worker` (Vite-only), nada de bare specifier dentro de `new URL()` (Vite não resolve), nada de variável/helper no 1º argumento (quebra a análise estática de Vite/Turbopack/webpack). Os workers do Monaco usam os wrappers em `src/monaco/workers/`. Plano B se um bundler de host falhar: extrair a criação p/ factory injetável via prop.
2. **`loader.config({ monaco })` em `src/monaco/workers.ts` é intocável**: sem ele o `@monaco-editor/react` injeta o loader AMD, que colide com o UMD do Blockly ("Can only have one anonymous define").
3. **CSS**: `src/styles/studio.css` é o CSS exportado — SEM `@import "tailwindcss"`, SEM `@source`, SEM `@custom-variant dark` (sobrescreveria a variant dos apps) e SEM regras globais de app (html/body/scrollbar — vivem no `playground/styles.css`). Tema escopado por `[data-sz-theme]` no root do componente, NUNCA no `<html>` do host. Conteúdo PORTALADO p/ document.body precisa de `<StudioThemeScope>` (ver Modal/ProjectCard/Menu). ⚠️ O dropdown da Topbar (`Menu` de `#ui`) é PORTALADO de propósito: inline (`absolute`) ele ficava ATRÁS do `<iframe>` do preview (iframe = stacking context próprio, vence qualquer z-index local).
3a. **O Studio HERDA a aparência do host (08/2026).** Fundo, painel, borda e texto dos
   `--color-sz-*` apontam para os primitivos `--sz-kids-*` de `@sistemazero/ui/theme-kids.css`,
   com **fallback = o valor literal de antes**: dentro do community-kids (que importa os
   primitivos) o Estúdio fica azul-céu/navy, igual à página; no **admin** e na **comunidade
   adulta**, que NÃO os importam, nada muda. É o que permite um só CSS servir 4 hosts.
   - **Fonte**: `--font-family-sans` encabeça com `var(--font-nunito, sz-none)` (e a display com
     `--font-baloo`). O `next/font` gera famílias com nome HASHEADO, então os literais `"Baloo 2"`
     nunca resolviam e o Estúdio caía em system-ui dentro do kids. `sz-none` é uma família válida
     que não casa com nada e é PULADA fora do kids, preservando a cascata antiga.
     ⚠️ NÃO usar `var(--font-sans, …)`: é token DEFAULT do Tailwind v4 e nunca cai no fallback.
   - **Blockly** lê a paleta do tema em RUNTIME (`blockly/themeColors.ts`): uma tabela HEX fixa não
     consegue estar certa em dois hosts (canvas creme dentro de app azul). A conversão de cor
     PINTA num canvas 1×1 — `getComputedStyle` devolve `oklch()`/`oklab()` crus, que regex de
     `rgb()` não pega. `defineTheme` cacheia por NOME: cada paleta lida vira um nome derivado.
   - ⚠️ Derivado por `color-mix` é substituído no elemento onde é DECLARADO: os tokens derivados
     são RE-DECLARADOS no bloco `[data-sz-theme="light"]`, senão herdariam a mistura do escuro.
   - O host não embrulha mais o editor num card (`studio-full-client.tsx`).
3b. **A raiz do Studio é uma CERCA de stacking (`isolation: isolate` no style inline do
   `StudioCore`, 24/07/2026)**: o Blockly injeta `.blocklyToolbox { z-index: 70 }` e, sem a
   cerca, a paleta vazava por CIMA dos modais do host (o `Dialog` do `@sistemazero/ui` é overlay
   `z-50` SEM portal — bug visto no ConfirmDialog de trocar o tipo do projeto no admin). Com a
   cerca, os z-index internos só competem entre si e o editor inteiro pinta abaixo de qualquer
   overlay da página. NÃO remover; o que precisa flutuar sobre o host (menus da Topbar,
   `.blocklyWidgetDiv`/`.blocklyDropDownDiv`) é PORTALADO pro `document.body` — fora da cerca,
   não é afetado.
4. **Sem react-router**: navegação é do host. Páginas/cards recebem callbacks (`onOpenProject`, `onExit`).
5. **Globais residuais de multi-instância**: WebContainer é singleton por aba; o atalho da busca de blocos (`startSearch`) fica com a última instância (PtSearchCategory desregistra antes de registrar — NÃO remover, era crash na 2ª instância). `deleteProject` cancela autosaves em voo somente nas instâncias do MESMO namespace via registro de serviços.
6. **Testes = bun:test** (`bun test src`). O CI executa a suíte Playwright completa em Chromium, dividida em 3 shards, os cenários de segurança/CSP em Firefox e a gravação de saída (`reload-flush.spec.ts`) em WebKit. Gotchas que esta suíte já paga:
   - `mock.module` NÃO é isolado por arquivo — capture os exports reais antes e restaure no `afterAll` (ver `BlocksMode.test.tsx`); mocks de idb-keyval ficam sem restore de propósito (IndexedDB não existe no happy-dom).
   - ⚠️ **Todo mock de `idb-keyval` devolve `fakeUseStore(dbName)` no `createStore`** (`src/testing/fakeIdbStore.ts`, 11/09/2026) e exporta `get`, `getMany`, `keys`, `setMany` E `delMany`. O banco dos projetos só é lido e gravado por transações abertas pelo próprio `scope.store` (`idbTransaction.ts`), e o store fica em CACHE no escopo de armazenamento, que atravessa arquivos: um mock que devolvesse objeto não chamável quebraria a persistência só numa certa ordem de arquivos. A transação de mentira RESPONDE pelas funções do mock ATIVO (`get` quando lê uma chave, `getMany` quando lê várias, `keys` para o `getAllKeys`, `setMany`/`delMany` para gravar), imita o ESCALONAMENTO do IndexedDB (a escrita espera as transações anteriores do banco; a leitura, as escritas anteriores) e registra o que foi pedido: asserte no registro (`fakeIdbTransactions`, `fakeIdbWrites`, `fakeIdbReads`, `fakeIdbPuts`, `fakeIdbDeletes`), não no `setMany`. ⚠️ Semeie a leitura na função que ela vai chamar (uma chave = `get`): uma semente `mockResolvedValueOnce` não consumida VAZA para o teste seguinte, e foi assim que um erro virou quatro em cadeia. Falhas: `failNextFakeIdbWrite` (aborta), `holdNextFakeIdbWrite` (em voo, e segura quem nasce depois), `throwOnNextFakeIdbPut` (put que lança). ⚠️ O bun congela o CONJUNTO de nomes do módulo mockado pelo PRIMEIRO mock da suíte (medido no 1.3.11): um nome ausente no mock atual aponta para a função VELHA de outro arquivo, sem erro.
   - Sem fake timers — debounce do autosave encurta via `setAutosaveDelayForTests` (`src/persistence/service.ts`); relógio via `setSystemTime` (que RESETA se receber epoch 0). ⚠️ **Um teste que espera o debounce precisa DRENAR antes do próximo limpar os mocks** (`persistence.test.ts`, 19/08/2026): no runner de 2 vCPU do CI (22 pacotes juntos) a gravação de um caso ainda estava em voo quando o seguinte fazia `mockClear`, e caía no contador dele ("recebeu 1, esperava 0") — três casos antigos, local verde até sob carga. O `afterEach` dá um `waitForAutosave()` e a folga é 10× o delay, não 5×. Já tinha reprovado em `b0934ab0` e ficou mascarado por outro vermelho no mesmo run: quando um CI cai por um motivo, leia a lista INTEIRA de `(fail)`.
   - DOM via happy-dom no preload (`bunfig.toml` + `test-setup.ts`).
   - ⚠️⚠️ **`MutationObserver` do happy-dom é flake por COLETOR DE LIXO, não por ordem nem por
     carga.** O `MutationObserverListener` guarda o callback do nó num **`WeakRef`**
     (`callback: new WeakRef((record) => this.report(record))`) e ninguém mais segura aquela
     função: o GC pode levá-la a qualquer momento e o observador PARA de entregar, em silêncio,
     no meio do teste. Medido no `useHostAppearanceRevision.test.tsx` (11/09/2026): o mesmo
     arquivo deu revisões 1, 2, 3 numa execução e 1, 1, 1 na seguinte, sem mudar uma linha — e
     foi assim que o CI Linux reprovou com a suíte inteira verde no Windows. Teste que depende
     da ENTREGA de verdade (mudar um atributo e esperar o callback) não tem conserto por espera
     maior: use um DUBLÊ do observador (o arquivo acima tem o molde) e prove o que o SEU código
     faz — o que ele observa, o que faz a cada entrega, e o `disconnect` ao sair.
   - Componentes que rendem DENTRO de um `<Studio>` precisam de PROBE (mock do Shell lendo hooks) — as estáticas `getState` leem a store default, não a da instância.
7. **Vite playground** (`bun run dev`): `optimizeDeps.entries`/`include` precisam casar com os imports REAIS (sufixo `.js` nos deep imports do Monaco; paths com forward slash — backslash do Windows não casa no glob e o Vite re-otimiza com full reload no meio da navegação). Headers COOP/COEP do dev server são obrigatórios p/ o Terminal.

8. **Storage do aluno**: o `storageBridge` é STRING PURA (sem imports); `postMessage` SEMPRE com
   `targetOrigin` (nunca `'*'`); snapshot via `JSON.parse`. `writeGameStorage` roda no MESMO mutex de
   `deleteProject` + cerca de exclusão — um write em voo NÃO ressuscita `sz:game-storage:<id>` órfão.
9. **Guardas do preview travadas**: `__szLoopTick` e os acessores do `scriptSourceGuard` são
   `configurable:false`; a CSP NÃO libera `script-src https:`, `blob:` nem `connect-src` (só o
   professor abre origens). `script-src data:` é deliberado e necessário ao Firefox. Mexeu em
   segurança de preview? Replique o teste unitário e rode o cenário Playwright no Firefox.
10. **`convertToPro` é one-way**; os minificadores SÃO injetáveis (`identityMinifiers` nos testes,
    terser/csso em prod). No `FsDiff`, o conflito arquivo↔diretório sai de `removeFirstPaths` e é
    aplicado RECURSIVAMENTE ANTES de mkdir/write.
11. **Gerador respeita `MAX_GENERATOR_DEPTH` (200)**: `assertJSDepth` (iterativo, pilha explícita) roda
    ANTES de compilar; IR patologicamente aninhada → `GeneratorDepthError` (tipado, capturável pelos
    chamadores), nunca estouro de pilha do motor.
12. **Layout só monta após MEDIR a largura**: o `Shell` gateia em `layout.width > 0` antes de escolher
    wide/narrow. Renderizar wide-por-default e trocar para narrow no frame seguinte remonta Blockly/Monaco
    e quebra a injeção do Blockly. NÃO remover o gate. Modo novo no narrow? Desenhe via `NarrowPanels`
    (abas planas), não um split próprio — e respeite `useVisibleBottomTabs` para Console/Terminal/IA.

## Áreas do projeto — só gera o que está DENTRO

A geração não depende da posição dos blocos no canvas. Ela coleta somente o que a
criança colocou dentro das seis áreas opcionais definidas em
`blockly/blocks/frames.ts`. Bloco solto é **rascunho**: continua salvo e aparece
com aviso visual, mas não executa.

| Área | `CHILDREN` check | rota IR | arquivo |
|---|---|---|---|
| `sz_frame_structure` (🧱 Estrutura) | `HTMLNode` | `ir.html` | index.html |
| `sz_frame_appearance` (🎨 Aparência) | `CSSEntry` | `ir.css` | style.css |
| `sz_frame_molds` (🧩 Meus moldes) | `JSMoldRoot` | `behavior.molds` | script.js |
| `sz_frame_start` (⚙️ Ao iniciar) | `JSStartRoot` | `behavior.start` | script.js |
| `sz_frame_events` (⚡ Quando acontecer) | `JSEventRoot` | `behavior.events` | script.js |
| `sz_frame_loops` (🔁 Enquanto estiver rodando) | `JSLoopRoot` | `behavior.loops` | script.js |

### 🧩 Meus moldes — a área de definições (08/2026)

Nasceu porque o "Ao iniciar" dos jogos da família ficou grande demais. Medido nos
32 exemplos do Jogo 2D (peso = nós da subárvore de `behavior.start`): **42% do
conteúdo sai** para a área nova, **47% nos dez maiores** (Safári 247→98, Muralha
71%, Sobrevivente 66%). ⭐ O peso vem do `Desenhar a figura ⟨X⟩ assim:` (15 dos 17
exemplos com molde), não dos tipos de inimigo. Os jogos do primeiro degrau (o antigo Kit essencial: Pong,
Dino Run, Pegue a moeda, Sala com paredes) medem **0%**: as crianças clientes não
são afetadas e a área nem aparece para elas.

- ⚠️⚠️ **A seção gera DENTRO do envelope da partida**, como a primeira. Fora dele
  (a leitura ingênua de "antes do início") os tipos de inimigo e moldes morreriam
  no restart — o runtime zera o domínio a cada partida — e uma função declarada
  ali não enxergaria as variáveis do "Ao iniciar": quebra silenciosa em execução,
  sem erro no editor. Dentro, o corpo do molde só roda quando alguém usa a
  receita, então gerar antes não cria dependência sobre o que ainda não existe.
- **Fonte ÚNICA da classificação:** `MOLD_ONLY_STATEMENT_TYPES` (`ir/lifecycle.ts`),
  um subconjunto de `START_ONLY_STATEMENT_TYPES`. `lifecycleAreaForStatement`
  devolve `'molds'` para eles, o preset `mold-declaration` deriva os checks do
  Blockly e a migração de estado salvo lê a MESMA tabela.
- ⭐⭐ **A LEI de dependência (registrada no full review de 10/08): molde só pode
  apontar para outro MOLDE.** Molde roda antes de tudo, então um bloco que precisa
  de um mapa, de um grupo, de um sprite ou de um Mundo desta partida é do
  ⚙️ Ao iniciar. É o que separa `defineEnemyType` (receita pura — quem instancia é
  o "Soltar") de `createWorld` (aponta para o mapa e para o grupo que são o terreno
  dele). O `allEnemiesGroup` cabe em moldes porque só aponta para TIPOS, que são
  moldes. Segunda metade da lei, da v0.66.0: **a família segue o membro mais preso**
  — receita não se parte em duas áreas, então Mundo e Fase ficam inteiros no início.
  ⚠️ Promover um deles a molde não quebra teste de tipo nem round-trip: o projeto
  salvo passa a rodar com a referência vazia e o sintoma é "não acontece nada".
  Por isso a lei virou drift (`docDrift.test.ts`, "nenhum molde do Jogo 2D aponta
  para coisa viva desta partida"). Saída registrada, se um dia valer a pena: o
  terreno virar declarativo (o Mundo guarda o NOME e resolve na primeira colisão).
- ⭐ **A régua é "molde é a receita que EU escrevo", e CARREGAR não é.** Trazer um
  arquivo que já existe (som, folha de quadros, imagem) é preparação de partida e
  fica no Ao iniciar. Além de ser a distinção mais fácil de ensinar, é o que
  mantém a área invisível no primeiro degrau (`iniciante-2d`): som é do PRIMEIRO degrau, e torná-lo
  molde fazia a área aparecer para todo mundo. Pelo mesmo motivo
  `g2d:enemyStateAnim` ficou de fora: ele configura o tipo mas CONSOME a folha.
- **O encaixe é ESTRITO** (o Blockly recusa um molde no Ao iniciar), com **duas
  exceções deliberadas**: **`funcDecl`** (`mold-or-start-declaration`) e
  **variável/constante** (`mold-or-start-command`, que preserva os contextos
  aninhados: criar variável dentro de evento/laço continua valendo). ⚠️ Nos dois
  presets, `start` vem PRIMEIRO no `root` de propósito: `areaForBlockType` lê
  `root[0]` como canônica, e é isso que faz esses blocos **não migrarem** e
  ficarem onde a criança deixou.
- ⚠️⚠️ **A exceção da variável não é conforto, é requisito.** Ela é a ÚNICA receita
  de conserto quando um molde precisa de um número ajustável, e sem ela a
  migração que sobe a dependência junto do molde gera um estado que o Blockly
  RECUSA — o projeto simplesmente não abre. Foi assim que o lote nasceu (a
  exceção estava documentada mas não implementada) e o teste da época não pegou,
  porque asseria a cadeia serializada e nunca se ela CARREGAVA.
- **Classe NÃO é exceção**: ao contrário da função, não é içada, então uma classe
  no Ao iniciar usada por um molde acima quebraria por TDZ.
- ⚠️ **`molds` é OPCIONAL na IR e a chave é OMITIDA quando vazia** (`withMolds` em
  `ir/behavior.ts`). Sem molde, o `behavior` tem a forma IDÊNTICA à de antes da
  área, `normalizeSZIR` devolve a MESMA referência e o gerador não emite o
  marcador — nenhuma fixture, drift ou dirty-check por referência enxerga uma
  mudança que não houve.
- **A Ponte organiza sozinha**: o parser devolve tudo em `start` e
  `partitionMolds` divide por TIPO na fronteira (`parsers/project.ts`). O
  marcador `// Meus moldes` é puramente didático — a Ponte não depende de
  comentário para reconstruir a área, e código escrito à mão no modo Código entra
  organizado. ⚠️ **`stripGeneratedLifecycleEnvelope` ancora na PRIMEIRA seção**, e
  não em "Ao iniciar": contar linhas para trás a partir dali cairia no meio das
  definições, o envelope não seria removido e a Ponte o re-embrulharia a cada
  volta (erro de sintaxe real, pego pelo fixpoint dos exemplos).
- **Migração `BEHAVIOR_AREAS_STATE_VERSION` 6 → 7**: `migrateCurrentLifecyclePlacements`
  move os moldes e ⭐ **arrasta junto as variáveis de que eles dependem**
  (`liftMoldDependencies`, casamento por texto de campo com ponto fixo). Isso só é
  seguro porque variável cabe nas duas áreas. Um falso positivo sobe uma constante
  a mais (programa segue válido); um falso negativo vira erro LEGÍVEL, não quebra
  silenciosa.
- **Validação de ordem entre áreas** (`validateMoldsDoNotLookAhead`, `ir/schema.ts`):
  a validação geral de referências junta todos os nomes do projeto antes de
  conferir qualquer um (responde "existe em algum lugar", não "existe ainda"), então
  um molde que aponta para um nome criado no Ao iniciar precisava de checagem
  própria. A mensagem diz o conserto: mover para cima o bloco que cria o nome.
- ⭐⭐ **Primeira área com gate, e ele é DERIVADO, nunca um degrau escolhido à mão**
  (`offersMoldBlock` em `toolbox.ts`): a área entra quando a paleta já montada
  oferece algum bloco que PERTENCE a ela. Um número fixo abre o pior buraco
  possível — a criança vê "Desenhar a figura assim:", arrasta, e a área onde ele
  encaixa não existe para ela. Medido na primeira versão: SETE blocos órfãos,
  incluindo o som do núcleo. Hoje: `iniciante-2d` sem a área (o primeiro
  degrau limpo), `iniciante-3d` em diante com ela e os 3 moldes do Jogo 2D.
  ⚠️ Três armadilhas neste detector, todas já pagas: (a) contar quem só CABE na
  área (variável/função) fazia ela aparecer no primeiro degrau, sem nada para pôr
  dentro; (b) o flyout DINÂMICO (Funções/Classes) não tem `contents`, então a
  classe escapava da varredura e precisa de marcação própria no `pushSubCustom`;
  (c) ler o REGISTRO global de contratos torna a detecção dependente da ordem de
  inicialização e a área some em silêncio — para o núcleo lê-se a DEFINIÇÃO
  (`definitionBelongsToMolds`), e só as categorias de extensão, que chegam
  prontas, usam o registro. O gate é só de PALETA: área que já existe no projeto
  continua no canvas e continua gerando.
- **Os ~50 exemplos foram ajustados na FONTE**, não normalizados em runtime;
  `__tests__/moldsArea.test.ts` varre os catálogos e falha se algum deixou molde
  em `behavior.start`. ⚠️ O wrapper `beginnerGameExample` (`game-2d/examples/shared.ts`)
  RECONSTRÓI o behavior campo a campo: esquecer `molds` ali apagaria em silêncio
  as figuras de todos os exemplos iniciantes. Mesma armadilha em
  `state/extensionsAdapter.ts`.

### A espera virou um bloco próprio (08/2026)

`sz_js_function` lia **"função ⟨fazerAlgo⟩ assíncrona ☐"**: a palavra aparecia na
cara do bloco mais básico de função, para quem nunca ouviu falar de Promise. O
campo `ASYNC` saiu de `sz_js_function` e de `sz_js_class_method`, e nasceram
**`sz_js_function_async`** e **`sz_js_class_method_async`** no degrau avançado,
junto do `await`. ⚠️ Isso REMOVE um campo de bloco existente (o que a regra de
02/08 proíbe sem cuidado): a cobertura é `blockly/migrateAsyncBlocks.ts`, que roda
ANTES das demais migrações (muda o TIPO, e as seguintes decidem por tipo) e troca
`ASYNC: 'TRUE'` pelo bloco irmão preservando nome, parâmetros e corpo. Contadores
de Programação: 149 → **151** blocos públicos, 156 → **158** registros.

As áreas são chapéus top-level e existe no máximo uma de cada. **Projeto novo
nasce sem áreas**; a criança adiciona somente as que a atividade precisa pela
categoria **🗂️ Áreas do projeto**.

⭐⭐ **Cada área passa pela CURADORIA, como qualquer bloco (08/08).** A categoria
🗂️ nasce VAZIA e `buildCoreToolbox` a preenche no fim: uma área entra quando o
PERFIL dá direito a algum bloco cuja área CANÔNICA é ela. Antes as seis eram
fixas e ficavam fora de todo filtro — o sintoma era silencioso e feio: uma aula
de primeiros passos, sem HTML nem CSS liberados, mostrava 🧱 Estrutura e
🎨 Aparência, e a criança arrastava áreas que não tinham um único bloco para
receber. Medido: `allowBlocks: ['sz_g2d_create_sprite']` → só ⚙️ Ao iniciar;
somar um laço traz 🔁 junto; `['sz_html_text']` → só 🧱. As áreas saem sempre na
ordem em que EXECUTAM, não na ordem da lista da aula.

⚠️⚠️ **A fonte é o UNIVERSO de blocos (`allowedAreasForProfile`, que varre o
`SERVER_BLOCK_CATALOG`), NUNCA a paleta montada.** A primeira versão lia a paleta
e causou um defeito de produção: uma criança no **Construtor**, no Estúdio
Completo, ficou sem ⚡ Quando acontecer e sem 🔁 Enquanto estiver rodando, e não
conseguia montar jogo nenhum. O detalhe que ela deu fechou o diagnóstico —
*"quando criei apareceu, quando saí e voltei sumiu"*: ao criar, a extensão vinha
junto; ao reabrir, a paleta era montada antes de a extensão hidratar. A lista do
Kit essencial de então (hoje, a lista de blocos conquistados nos cursos) é quase toda de blocos do Jogo 2D,
então sem a extensão carregada não sobrava evento nem laço para "provar" um
direito que a criança tinha. Pelo universo, o direito vem do NÍVEL e da lista, e
instalar ou remover extensão não mexe mais nas áreas. Regressão travada em
`moldsArea.test.ts` com a lista REAL do produto e ZERO extensão passada.
- ⚠️ É a área **canônica** (`root[0]`), não todas em que o bloco cabe: variável e
  função cabem em 🧩 Meus moldes de propósito, e contá-las traria a área já no
  primeiro degrau, sem molde nenhum para pôr dentro.
- ⚠️ Três armadilhas do detector, todas já pagas: o flyout DINÂMICO
  (Funções/Classes) não tem `contents` e precisa marcar suas áreas no
  `pushSubCustom`; ler o REGISTRO global de contratos torna tudo dependente da
  ordem de inicialização (para o núcleo lê-se a DEFINIÇÃO); e a moldura legada
  `sz_frame_behavior` é `hidden` e não pode vazar.
- **As áreas entram no `BLOCK_CATALOG`** (categoria `🗂️ Áreas do projeto`), então
  o professor pode listá-las na aula e a IMPORTAÇÃO de lista de blocos do admin
  as aceita (ela valida contra o mesmo catálogo).
- ⭐⭐ **No modo restritivo, a LISTA manda:** área marcada no picker entra mesmo
  sem nenhum bloco dela na paleta. Sem isso o picker vira botão morto — o
  professor marca 🧩 Meus moldes e a área não aparece, que é o oposto do motivo
  de as áreas terem entrado no catálogo. A regra automática continua valendo por
  cima, então marcar é opcional: uma lista só com blocos de sprite já recebe
  ⚙️ Ao iniciar sozinha.
- ⚠️ **Piso:** paleta COM blocos e NENHUMA área derivada garante ⚙️ Ao iniciar.
  Acontece com uma lista só de valores, que não pertencem a área nenhuma — sem a
  rede, a criança via blocos e não tinha onde encaixá-los.
- ⚠️ **`areaFor` (catálogo server-safe do Zappy) não pode achatar frame em
  "structure".** O mapa antigo mandava todo `domain: 'frame'` para lá, e o tutor
  passava a ensinar que ⚙️ Ao iniciar pertence à estrutura da página. O registro
  central `blockly/projectAreas.ts` liga cada área ao frame que representa; lista,
  layout, paleta, normalização e catálogo derivam desse contrato.
- ⚠️ **`ServerBlockCatalogEntry['area']` atravessa a fronteira do pacote**: o
  `member-shell` mantém um espelho em `PensaStudioBlockReference['area']`
  (planner do Pensa). Área nova aqui exige a mesma lá, senão aquele pacote
  deixa de compilar — e o typecheck do studio sozinho NÃO acusa. Excluir uma área desconecta seus filhos no
mesmo grupo de undo, preservando-os como rascunho. Duplicatas recebem o mesmo
tratamento. ⚠️ **O resgate de rascunho NÃO roda sob a cerca de carga**
(`projectAreaSafeDelete` checa `isWorkspaceLoading()`, 25/07): o clear do
serializer do Blockly itera um SNAPSHOT dos top blocks — o filho desplugado
virava um top NOVO fora do snapshot, sobrevivia à limpeza e DUPLICAVA o conteúdo
dos frames a cada reload de workspace povoado (colar código na Ponte). Regressões:
`__tests__/projectAreaSafeDeleteLoad.test.ts` (unitária, roda no CI) +
`e2e/bridge-paste-duplication.spec.ts` (gesto real de colar).

- **Contrato de posicionamento** (`blockly/blockContracts.ts`): é a fonte comum
  para checks físicos, área-raiz, contexto aninhado, exclusões ancestrais
  (`forbiddenNested`), papel e fase. Criadores de recursos aceitam funções e
  eventos, mas proíbem `loop-body` em qualquer profundidade. Eventos e
  loops são raízes e não podem ser aninhados. Comandos contínuos usam o preset
  `loop-command`: cabem em loops e em funções/métodos, nunca diretamente em
  **Ao iniciar** nem no corpo direto de eventos ou construtores; um loop
  aninhado nesses fluxos continua válido. Imports e classes ficam diretamente
  em **Meus moldes**; funções e variáveis podem ficar em **Meus moldes** ou
  **Ao iniciar**. Loops do motor executam callbacks e NÃO contam
  como laço sintático para `break`/`continue`; somente `for`/`while`/`repeat`
  concedem esse contexto. `break`, `continue`, `return`,
  `await`, `super` e valores dependentes de evento só cabem em seu contexto
  sintático. `ir/lifecycle.ts` repete a gramática recursivamente para proteger
  estados importados e a Bridge.
- **Coleta** (`blockly/buildIR.ts`): lê a primeira área de cada tipo e mantém a
  ordem de cada cadeia. `collectFlatFromWorkspace` existe somente para a
  migração do modelo anterior.
- **Migração transparente** (`blockly/normalizeFrames.ts`): migra estados planos,
  parcialmente organizados e a antiga `sz_frame_behavior` por área, preservando
  IDs e a saída. Se a área antiga coexistir com uma área atual, seus filhos são
  anexados ao frame atual em vez de criar uma duplicata. Wrappers/boots antigos são registrados apenas para carregar
  projetos salvos, nunca aparecem na paleta. Conteúdo de áreas antigas
  duplicadas vira rascunho. O marcador `szBehaviorAreasVersion` impede que um
  rascunho criado intencionalmente seja migrado depois. O sanitizador aceita a
  qualquer versão conhecida de 2 a 7 para que ela chegue ao normalizador e vire
  a versão 7 atual;
  versões futuras continuam rejeitadas até ganharem uma migração explícita.
  ⚠️ **O marcador também protege a migração de ESTRUTURA HTML (25/07)**: em estado
  ATUAL (marcado), bloco HTML solto no topo é rascunho deliberado (ex.: filho-de-svg
  que o encaixe semântico recusou) e `migrateHTMLStructure` recebe
  `preserveTopLevelDrafts: true` — NÃO embrulha num svg/ul novo nem promove filhos.
  Sem a cerca, a reescrita fazia o restore do BlocklyPanel RECARREGAR o canvas no
  meio da edição ("o bloco se auto-encaixou e duplicou o resto" — bug real 24/07).
  Estado legado (sem marcador) segue migrando o topo; o conteúdo DENTRO do frame
  Estrutura normaliza sempre. Regressão: `__tests__/svgTitleDupRepro.test.ts`.
- **Execução**: o gerador emite `molds` → `start` → `events` → `loops` e conversa com o
  runtime pelo `RuntimeLifecycleContract` da extensão. O boot é automático;
  blocos antigos de “começar” não devem aparecer em projetos novos. Jogo 2D,
  Jogo 2D Avançado, Jogo 3D (desde o lote 5 do review 3D, com `restartMethod: 'restart'`:
  o “Recomeçar o jogo” das regras de jogo descarta as cenas e roda a fábrica de novo,
  FORA do quadro) e Jogo 3D Avançado declaram `managedProjectRun`: seus runtimes incorporam o
  `ProjectRunContext`; listeners DOM inline ou nomeados recebem o `AbortSignal`
  da partida, e timeouts, intervalos e RAFs avulsos passam pelo contexto para
  serem cancelados antes de uma nova factory. Os schedulers e recursos específicos
  continuam sob responsabilidade do motor. O teste de integração
  `projectRunResources.test.ts` cobre o restart no mesmo documento; o E2E
  `behavior-lifecycle.spec.ts` cobre início, evento, loop cancelável e remontagem
  pelo botão de atualizar o preview.
- **Organizar blocos** (`blockly/organize.ts`): dispõe as seis áreas em duas
  linhas e mantém os rascunhos próximos da família correspondente.
- **World Composer**: adiciona conteúdo apenas numa área compatível já criada.
  Se faltar **Ao iniciar**, orienta a criança em vez de criar a área sozinho.
- **Allowlist**: todos os `sz_frame_*` atuais e o legado de migração pertencem a
  `CORE_BLOCKLY_BLOCK_TYPES`; remover um deles pode zerar estado importado.

## Copiar/colar blocos entre projetos

Menu de contexto: **"Copiar blocos"** (no BLOCO) + **"Colar blocos"** (no canvas) —
`blockly/blockClipboard.ts`, registrados em `setup.ts` junto de Organizar/Imagem. Copiar =
`Blockly.serialization.blocks.save` (bloco + filhos + cadeia ABAIXO, igual ao que se move ao arrastar)
→ `localStorage` `sz:block-clipboard` (durável, cross-tab, SÍNCRONO p/ a precondição do menu). Colar =
`Blockly.serialization.blocks.append` (NÃO limpa o workspace; ids são removidos antes → colar 2× não
colide); o bloco entra SOLTO (rascunho — ver "Rascunho × Ponte") p/ a criança arrastar p/ um frame.
Variáveis viajam no JSON (são `field_input`) — sem remapeamento. Os itens são GLOBAIS (Editor + Lesson),
mas o colar alcança o `projectStore` da instância via `WeakMap` (`registerPasteTarget` +
`PasteTargetHandlers`, ligados no `BlocklyPanel`): auto-ATIVA a extensão de Jogo 2D/3D que falte
(`installExtension` + aviso) e RECUSA tipo desconhecido (`isBlockTypeKnown` do `projectStore` — SEM o
all-or-nothing do `sanitizeImportedBlocksState`). Aviso gentil = toast efêmero no `BlocklyPanel`. Frames
(`sz_frame_*`) não são copiáveis.

### Soltar uma PILHA numa Área ≡ montá-la lá dentro (15/08)

Relato dela: com dois "quando apertar uma tecla" empilhados como rascunho, arrastar os dois de
uma vez para ⚡ Quando acontecer era RECUSADO — ela tinha que separar e encaixar um de cada vez,
chegando ao MESMO arranjo.

⭐ **A causa está em `prospectiveAncestors` (`htmlConnectionChecker.ts`), e é sutil:**
`placementFits`/`programmingTreeFits` iteram `movedRoot.getDescendants(false)`, que INCLUI a
cadeia `next`. Só que o `getSurroundParent()` do Blockly (corretamente) **pula a pilha** — bloco
empilhado não está DENTRO do de cima, é irmão dele. Com a pilha ainda solta, o 2º bloco não
alcançava o `movedRoot` por surround nenhum, saía com lista de ancestrais **vazia** e era julgado
como se estivesse à deriva. Aí a regra "evento e laço são raiz e não podem ser embrulhados"
(`placementFits`, o `if` final) o reprovava. Fix: `statementChainHead` — o topo alcança o
`movedRoot` **pela pilha** também, e não só por aninhamento.

⚠️⚠️ **A metade MUDA era muito maior que a relatada.** A varredura derivada (4 Áreas × todo bloco
de comportamento do núcleo, em `blockContracts.test.ts`) mede **409 pares divergentes** antes do
conserto: só **23 RESTRITIVO** (o que ela sentiu) contra **384 PERMISSIVO** — pilha ACEITA onde o
encaixe um-a-um recusa, ou seja, uma pilha contrabandeando para dentro de uma Área um bloco que
não cabe lá. Ninguém tinha relatado essa metade porque ela não incomoda: ela só produz arranjo
inválido em silêncio.

- ⭐ **O invariante certo é de EQUIVALÊNCIA**, não "aceita o caso da tecla": soltar a pilha tem que
  dar o mesmo veredito de encaixar bloco a bloco. É o que morde nas DUAS direções.
- ⚠️ Conectar UM bloco (o caminho do load e da edição incremental) é **byte-idêntico** antes e
  depois: com `block === movedRoot`, o `statementChainHead` devolve o próprio bloco. O conserto só
  alcança pilha ARRASTADA — que é justamente o caminho que divergia do resto do editor.
- ⚠️ **Piso de custo medido**, porque o helper roda por descendente: o maior exemplo do núcleo
  (Reino Zero Ultra) leva 10,8/9,8 s COM e 10,7/10,0 s SEM. Zero.
- ⚠️ A varredura pula par que **não forma pilha nenhuma** (bloco sem encaixe acima/abaixo) e tem
  DOIS anti-vácuos — `exercidos > 100` e `aceitos > 50`. O primeiro existe porque a 1ª versão do
  teste resolvia a cabeça da pilha na COLETA, antes de os contratos estarem registrados: as quatro
  varreduras saíam vazias e o arquivo passava com 4 testes A MENOS, sem nada acusar.

### "Deletar N blocos" mentia (02/08) — `blockly/deleteContextMenu.ts`

⭐ O item NATIVO de apagar conta `block.getDescendants(false).length` — e, para o Blockly, **cada
soquete PREENCHIDO é um bloco** (bloco-sombra). Como aqui a regra é que todo `input_value` nasça com
sombra (ver "SOMBRA nos soquetes"), um único "Mover o sprite ⟨heroi⟩, velocidade ⟨4⟩ pulo ⟨11⟩"
aparecia como **"Deletar 3 blocos"**: a criança lia três e via um. O mesmo valia para o "apagar tudo"
do canvas (`getDeletableBlocks_` usa o mesmo `getDescendants`). Relato dela no playground.

`patchDeleteContextMenus()` (chamado no fim do `ensureBlocklyInitialized`) **troca SÓ o
`displayText`** dos itens nativos `blockDelete` e `workspaceDelete` — pega o item do registry,
`unregister` + `register` com o resto **espalhado** (callback/precondição/peso/scopeType seguem sendo
os do Blockly; o comportamento de apagar não é nosso). A contagem passa a ignorar `isShadow()`, e o
que já estava certo no nativo fica: **a pilha ABAIXO do bloco não entra** (ela sobrevive, o Blockly
religa). Texto: `Apagar este bloco` · `Apagar este bloco e o de dentro` · `Apagar este bloco e os N de
dentro` · no canvas `Apagar os N blocos` (ali o número informa mesmo). ⚠️ `ActionRegistryItem` NÃO é
exportado pelo Blockly 12 — o tipo sai de `Exclude<RegistryItem, {separator: true}>`. Teste:
`__tests__/deleteContextMenu.test.ts` (contagem com sombra/dentro/pilha/valor-real + os textos).

## 🚫 Bloco que a criança JÁ USA não muda de forma (02/08/2026)

**Regra, não sugestão.** Bloco que já existe em projeto salvo tem a forma CONGELADA: não ganha
campo, não perde campo, não muda a face nem a assinatura do helper. Precisa de uma variação?
**Crie um bloco NOVO ao lado.**

O caso que gerou a regra: em 0.55.2 um full review acrescentou um soquete de "tamanho reservado" ao
**`sz_g2d_random_x`/`_y`** ("um x aleatório na tela" → "um x aleatório para largura ⟨40⟩"), para o
sprite não nascer cortado na borda. A intenção era boa e o problema era real. Só que o bloco **não
tinha soquete nenhum**: todo projeto de criança que já usava o bloco antigo passou a receber a sombra
40 na reabertura (via `migrateValueFields`) e o sorteio encolhia sozinho — **sem erro na tela**.
Revertido por inteiro em 02/08 a pedido da usuária ("avacalhou os projetos que já usavam").

⚠️ **O sintoma é sempre esse:** soquete novo num bloco antigo não fica vazio no projeto salvo — a cura
de sombras o preenche. Um campo novo OPCIONAL (dropdown com o padrão sendo o comportamento antigo, ou
sombra que reproduza a saída anterior byte a byte) é o único acréscimo seguro; foi assim no `NAME` do
"criar sprite no grupo" e no `SHAPE` do "criar o molde".

## Blocos: categorias + como adicionar um

**Categorias** (montadas em `src/blockly/toolbox.ts buildCoreToolbox`; cores em `theme.ts CATEGORY_COLORS` — cada categoria tem 1 cor de arco-íris distinta e as sub-categorias são TONS dela via `categoryShades`):
**🗂️ Áreas do projeto** (`blocks/frames.ts` — os 5 blocos-container, ver a seção anterior), **HTML** (`blocks/html.ts`), **🖋️ SVG** (`blocks/svg.ts` — categoria PRÓPRIA: subgrupos Estrutura/Formas/Texto + **🎨 Aparência** = o CSS específico de SVG `fill`/`stroke`/`stroke-width`/`stroke-dasharray`/`stroke-linecap`/`text-anchor`, que CONECTAM na coluna de CSS), **CSS** (`blocks/css.ts`), **Canvas** (`blocks/canvas.ts` — inclui o `sz_html_canvas` "criar tela de desenho", movido do HTML), **Avançado** (`blocks/advanced.ts` — rawHTML/CSS/JS) e o guarda-chuva **Programação** que junta JS (`blocks/js.ts` via `JS_GROUPS`), **🌐 Página** + **⚡ Eventos** (`blocks/dom.ts`; `EVENTOS_TYPE_ORDER` no toolbox ordena os "Quando…" em Eventos), 🔢 Matemática (`math.ts`), 🔣 Valores (`values.ts`), Funções/Classes/Objetos. Comandos e valores de lista vivem juntos em **📋 Listas**; `Object.assign` vive em **Objetos**. Parâmetros contextuais aparecem somente no flyout de **Funções**, para a função/método/construtor atualmente selecionado — nunca em Classes e nunca por varredura global. Cada arquivo exporta `X_BLOCKS` (+ às vezes `X_GROUPS`) e é somado em `blocks/index.ts CORE_BLOCKS`. Texto de bloco 100% PT didático ([[studio-blocos-portugues]]).

**Curadoria por aula** (`#core/levels.ts`): a paleta é filtrada na CONSTRUÇÃO pelo `LearningProfile`
(`level` + `allowCategories` + `allowBlocks`). **Reforma 2D/3D (07/2026):** `BlockLevel` virou a
escada TOTAL de 6 degraus (`iniciante-2d` < `iniciante-3d` < `intermediario-2d` <
`intermediario-3d` < `avancado-2d` < `avancado-3d` — 2D antes do 3D em cada dificuldade, a MESMA
ordem da jornada do aluno; teto = `MAX_BLOCK_LEVEL`). A API pública aceita TAMBÉM os 3 valores
legados (`AnyBlockLevel`) e a fronteira ÚNICA `resolveLearning` normaliza via `normalizeBlockLevel`
(legado: iniciante→ini-2d, intermediario→int-3d, avancado→av-3d — preserva os conjuntos antigos;
lixo→ini-2d fail-closed); consumidores internos leem `config.learning.level` JÁ normalizado.
`minLevel` das extensões: game-2d=ini-2d, game-3d=ini-3d (porta do 3D), game-2d-advanced=int-2d,
world-3d=int-3d, game-3d-advanced=av-3d (review 3D 10/2026: uma extensão 3D por degrau); sem `minLevel` → `DEFAULT_EXTENSION_MIN_LEVEL` (int-3d)
via helper `extensionMinLevel` (fonte única — nunca `?? '…'` inline). `BLOCK_LEVEL_OPTIONS` é a
fonte dos labels do select do admin. ⚠️ **`allowBlocks` é RESTRITIVO** (06/2026): lista
NÃO-vazia = mostra SÓ esses blocos (+ as 🗂️ Áreas do projeto, que nunca passam pelo filtro), ignorando
nível/categoria; vazia = curadoria por nível. (`isBlockTypeAllowed`/`isCategoryAllowed` ganham o ramo
"tem lista? restringe".) O admin escolhe a lista por um picker alimentado pelo **`BLOCK_CATALOG`**
(export do índice — `blockly/blockCatalog.ts`: id+rótulo+categoria derivados dos `*_BLOCKS`, sem
frames/`hidden`; rótulo = `message0` sem os `%N`, com **`LABEL_OVERRIDES`** p/ os blocos cujo texto vive
nos SOQUETES (senão sobra "de"/"Alterar para" e os pares valor/comando colidem — math função/trig, set-property
texto/cálculo, método em Objetos/Classes); **inclui todas as cinco extensões oficiais, inclusive Mundo 3D** — a restrição também alcança as
EXTENSÕES: `filterToolboxCategory` poda a categoria da extensão p/ só os listados, e `pushSubCustom`
(Funções/Classes — flyout dinâmico) só entra se a aula listou algum bloco dele; ⚠️ bloco de extensão só
APARECE se a extensão estiver INSTALADA no projeto inicial). Catálogo + restrição travados por
`blockly/__tests__/{blockCatalog,toolboxRestrict}.test.ts`. ⚠️ **Poda de vazias:** `buildCoreToolbox`
fecha com `pruneEmptyCategories` (rede de segurança) — categoria/sub-categoria que fica SEM nenhum
bloco visível some (preserva 🔎 Pesquisar e os flyouts dinâmicos `custom`); vale p/ nível E lista.

### 🔎 A busca de blocos (`searchCategory.ts` + `searchHorizontalFlyout.ts` + `searchFlyoutMetrics.ts`)

- **Resultados AGRUPADOS** por `groupSearchResultsByPalette` (pura, exportada): um cabeçalho
  `kind: 'label'` com `Jogo 2D › 🎬 Animação` antes de cada grupo, para a criança ir aprendendo onde
  o bloco mora. O caminho vem do `palettePathOf` (`paletteMap.ts`) — o caminho REAL da paleta, e não
  o `category` do catálogo, que é curadoria do admin. ⭐ Os grupos saem na ordem do MELHOR resultado
  (o `Map` preserva inserção), nunca em ordem alfabética. Bloco sem caminho vai para "Outros
  blocos", no FIM.
- ⚠️ **A reserva do campo depende da orientação.** No flyout vertical, `kind: 'sep'` empurra Y; no
  horizontal ele empurra apenas X e deixaria instrução/blocos atrás do input. Nesse caso a config do
  workspace usa `SearchAwareHorizontalFlyout`: o marcador sem DOM `sz_search_header` desloca os itens
  em Y e entra na altura do painel. A classe estende os pontos oficiais protegidos do Blockly
  (`getInflaterForType`, `layout_`, `reflowInternal_`); sem o marcador, preserva o cálculo nativo.
- ⚠️ **A rolagem vertical ignora o espaço sem DOM.** Como a faixa rolável sai do `getBBox()` do canvas
  e o `getScrollMetrics` DESCARTA o `top` do conteúdo, sobram `gap − MARGIN` px inalcançáveis e **o
  último bloco fica cortado**. O `SearchAwareFlyoutMetrics` devolve essa altura somando
  `max(0, contentTop − MARGIN)` — parcela ZERO nas categorias normais, importante porque o flyout é
  compartilhado por toda a toolbox.
- ⚠️ **Os dois defeitos são simétricos.** Antes, o espaço era feito deslocando o canvas por
  `transform` (atributo que o Blockly reescreve ao rolar) e sumia o PRIMEIRO bloco; o `sep`
  consertou o topo e criou o corte embaixo. Ao mexer aqui, verifique **os dois extremos**: primeiro
  bloco abaixo do campo depois de rolar e voltar, e último bloco inteiro no fim.
- ⚠️ `bun test` não faz layout: os testes provam a ARITMÉTICA (`searchFlyoutMetrics.test.ts`) e o
  agrupamento puro (`searchGrouping.test.ts`). O E2E de `smoke.spec.ts` mede o pixel no desktop e em
  375×812 (flyout horizontal), incluindo halo de foco, instrução, primeiro resultado e autofoco.
- ⚠️ **Armadilha de QA: metade desta tela vive numa `requestAnimationFrame`.** O `matchBlocks`
  fecha agendando `fitFlyoutToContents()` + `positionField()` numa rAF, e **rAF não dispara em aba
  oculta** (`document.visibilityState === 'hidden'` — foi o que derrubou a captura de capa também).
  Num painel de navegador que não está sendo EXIBIDO, `setTimeout` roda e rAF não: a rolagem e o CSS
  dão para verificar, mas a LARGURA do painel (o piso de `MIN_SEARCH_FLYOUT_WIDTH`, reaplicado só
  naquela rAF) não — dá falso negativo, com o campo largo sobrando por cima de uma caixa estreita.
  Quem instala o cálculo de rolagem é o `showFieldWhenReady`, SÍNCRONO na seleção da categoria, e
  por isso ele é verificável mesmo assim.
- ⚠️ **Medir o flyout pelo `.blocklyFlyoutBackground`, nunca pelo `<g class="blocklyFlyout">`**: o
  `getBoundingClientRect()` do `<g>` é a UNIÃO dos filhos, então um bloco largo demais devolve a
  largura do bloco, não a da caixa.

**Adicionar um bloco = ~9 pontos (round-trip blocos⇄código)** — pular um quebra silenciosamente:
1. `ir/schema.ts` — variante na união TS (`JSStatement`/`JSExpr`/`HTMLNode`/`CSSEntry`) **E** no `z.discriminatedUnion` (senão a validação rejeita o IR salvo/importado).
2. `blocks/<cat>.ts` — `BlockDefinition` + entrada num `*_GROUPS` (senão cai em "Mais"). Campo que REFERENCIA um nome já criado (variável/classe/método/propriedade/sprite/cena/objeto/imagem…)? Use um **seletor** (`field_name_picker`/`field_sprite_picker`/`field_asset_picker`), não `field_input` — e, se o bloco DECLARA um nome novo, registre-o no `*_DECL_BLOCKS` do picker (ver "Padrões já usados").
3. `blockly/buildIR.ts` — case bloco→IR (`f()` campos, `exprInput()` valores, `getStatementChildren()` corpos).
4. `generators/{js,expr,html,css}.ts` — IR→código (+ `collectStatementIdentifiers`/`collectExprIdentifiers` p/ variáveis novas, senão o gerador renomeia errado).
5. `parsers/{js,html,css}.ts` — código→IR (Ponte). Expr usável em `se`/valor precisa entrar em `isSimpleValue` (senão vira rawJS).
6. `blockly/workspaceState.ts` — IR→bloco (`statementToBlock`/`exprToValueBlock`/`htmlNodeToBlock`; **5º arg do `block()` = inputs de VALOR**).
7. `state/projectStore.ts` — type em `CORE_BLOCKLY_BLOCK_TYPES` (drift `blockAllowlist.test.ts`; faltar = `sanitizeImportedBlocksState` zera TODOS os blocos).
8. **`blockly/blockLevels.ts` — DEGRAU do bloco** (curadoria por bloco; reforma 2D/3D 07/2026 = escada TOTAL de 6: `iniciante-2d` < `iniciante-3d` < `intermediario-2d` < `intermediario-3d` < `avancado-2d` < `avancado-3d`, a MESMA ordem da jornada do aluno): a categoria **Programação** tem progressão própria e exaustiva em `programmingContract.ts` (orçamento iniciante explícito; bloco novo cai no intermediário, nunca no iniciante por omissão). **Filosofia "kit primeiro, na unha por último" (26/07):** iniciante = jogos (kits) + **HTML/CSS ESSENCIAL** (cor/texto/imagem/caixa — default iniciante-2d); **SVG inteiro = intermediario-2d** (primitivo visual gentil, via `level` do catálogo); **Canvas 2D inteiro = avancado-2d** (prefixo `sz_canvas_` + os não-prefixados `sz_html_canvas`/`sz_val_image`/`sz_js_new_image`/`sz_input_*` no set `AVANCADO_2D`); **HTML/CSS PROFUNDOS = avancado-2d** (tags semânticas/forms via `level` do catálogo; layout/tipografia/animação/mecânica genérica no set); **Canvas 3D inteiro = avancado-3d** (`INTERMEDIARIO_3D` esvaziado → prefixo `sz_t3d_`). **Jogo 3D: só o núcleo (`INICIANTE_3D_G3D`, lista literal no teste) é iniciante-3d**; o resto do `sz_g3d_*` é int-3d (review 3D 10/2026); os pisos por prefixo decidem canvas→av-2d, g3d→int-3d, gk→int-2d, w3d→int-3d, g3k→av-3d, t3d→av-3d. ⚠️ NUNCA pôr bloco 3D nos sets `*_2D` (o split protege a promessa do eixo — travado no teste). Valores LEGADOS (`iniciante`/`intermediario`/`avancado`) seguem aceitos nas props públicas e normalizam via `normalizeBlockLevel` (`core/levels.ts`: legado→`iniciante-2d`/`intermediario-3d`/`avancado-3d`, preservando os conjuntos antigos; lixo→`iniciante-2d` fail-closed). Os testes cobram tipos reais, tiers exaustivos e ausência de duplicação entre o contrato de Programação e os sets genéricos.
8b. **SOMBRA nos soquetes (`blocks/valueSockets.ts`)** — todo `input_value` novo precisa nascer
   PREENCHIDO na paleta (feedback dela 24/07: "vários blocos sem sombra"): número em
   `VALUE_SOCKETS`, texto em `TEXT_SOCKETS`, cor em `COLOR_SOCKETS`, composto (variável nomeada /
   comparação-semente `x > 0` / `sz_val_get_element`) em `CUSTOM_SOCKETS` — reuse
   `OBJ_VAR_SHADOW`/`LIST_VAR_SHADOW`/`COND_COMPARE_SEED`/`ITEM_COMPARE_SEED`. E soquete de
   literal (number/text/color) TAMBÉM entra em `LEGACY_VALUE_FIELDS` (`migrateValueFields.ts`) p/
   a sombra SOBREVIVER à Ponte e ser curada no load (entrada inerte na migração; soquete de tipo
   misto só vira sombra quando o literal casa o kind). Sombra composta (variável/comparação) é
   SÓ de paleta — não entra no LEGACY.
9. teste de round-trip + `bun run typecheck/test/check`.

**Contratos transversais das categorias web:** não replique invariantes nos
switches centrais. Conteúdo HTML phrasing vem de `html/catalog.ts`, e nomes
acessíveis/alternativas textuais de `html/accessibility.ts`; validação e
codificação de famílias CSS ficam em `css/googleFonts.ts`, `css/keyframes.ts`,
`css/mediaQueries.ts` e `css/motion.ts`; declarações e usos de pincel, inclusive
em expressões aninhadas, são descobertos por `ir/canvasContexts.ts`. ⚠️ **O pincel
tem DUAS fontes além do "Preparar a tela" (25/07)**: (1) corpo que LIGA um ctx como
parâmetro (figura do g2d, onDraw/defineLook do gk — fonte única
`boundCanvasContextsForChild` em `ir/programmingExecution.ts`, consumida pelo
coletor com ESCOPO) e (2) runtime instalado que entrega global preguiçoso
(`RUNTIME_PROVIDED_CANVAS_CONTEXTS` — game-2d expõe `ctx` no boot; o schema e o
`semanticDiagnostics` contam como preparado via `runtimeProvidedCanvasContexts`).
Sem as duas, canvas do núcleo num jogo 2D acusava "pincel não preparado" apesar
de funcionar. Extensão nova que expuser pincel global → entra no mapa. Regressão:
`ir/__tests__/defineShapeCtxRepro.test.ts`. Parser,
schema, diagnóstico, Blockly e gerador consomem esses contratos puros. Ao
acrescentar um caso nessas famílias, estenda primeiro o contrato da categoria e
prove o caminho inválido e o round-trip nos testes.

**Bloco de EXTENSÃO** (`game-2d`/`game-3d`, prefixo `g2d:`/`g3d:`) vive em `official-extensions/<id>/blocks.ts` (NÃO no CORE); schema/buildIR/generators/parsers/workspaceState valem igual, mas com 3 pontos PRÓPRIOS além dos acima: (a) `state/projectStore.ts` → `EXTENSION_BLOCKLY_BLOCK_TYPES['<id>']` (não o CORE); (b) `ir/schema.ts` → o `type` no Set `G2D_STATEMENT_TYPES`/`G3D_STATEMENT_TYPES` (testado em `official-extensions/*/__tests__`); (c) o `palette.ts` da extensão → a entrada na família/seção certa da árvore pura (o `extensionPalette.ts` monta cor, ordem e `*ToolboxCategory`); não existe mais o balde "Mais": bloco fora da árvore some da paleta e o drift comum (`official-extensions/__tests__/paletteDrift.ts`) falha. O `manifest.ts` traz a `docs` (markdown do aluno; `description` ≤ ~500 chars) + bump de `version`. Checklist de revisão: `docs/EXTENSIONS.md`.

**Padrões já usados** (clone-os):
- **Seletores de NOME (escolher, não digitar)** — em vez de a criança redigitar a grafia de algo que já nomeou noutro bloco, o campo CONSUMIDOR abre um pop-up com a lista do que já foi criado (à la Scratch/MakeCode); símbolos de Programação que exigem declaração (`mutable-variable`/`group`≡lista/`class`/`function`) não oferecem texto livre e respeitam escopo, ramo e ordem (funções têm hoisting; classes não). Canvas 3D também exige recursos declarados e separa os papéis `scene3d`/`renderer3d`/`camera3d`/`light3d`/`composer3d`/`object3d`/`loader3d`/`physics-world`; `object3d` aceita objetos Three.js genéricos, enquanto `g3d-object` aceita somente objetos ligados a um mundo do Jogo 3D. A validação da IR usa os contratos de `three/canvas3dContract.ts` e `three/game3dContract.ts`; o catálogo semântico de declarações do Jogo 3D também alimenta o registro geral de variáveis, e `GAME3D_OBJECT_EXPRESSION_TYPES` promove resultados de clique/mira guardados numa variável. Os demais domínios mantêm o input de fallback. Três campos, TODOS `extends Blockly.FieldTextInput` (o VALOR continua string → IR/round-trip/serialização/allowlist IDÊNTICOS a `field_input`; só troca o EDITOR — **nunca `FieldDropdown`**, que coage nome desconhecido p/ a 1ª opção e PERDE o nome no round-trip): `field_name_picker` (`blockly/fields/FieldNamePicker.ts`, nomes puros por `kind`), `field_sprite_picker` (com miniatura/swatch), `field_asset_picker` (IMAGENS do projeto, `__szAssets`). **Regra de ouro: só CONSUMIDORES viram picker; o campo que DECLARA o nome segue `field_input`** (a criança nomeia uma vez). `FieldNamePicker` tem **mais de 50 `kind`** (a união `NameKind`; cresceu muito): além dos de programação (`variable`/`group`/`class`/`function`/`property`/`method`) e 3D (`scene3d`/`object3d`/`g3d-object`/`group3d`/`entity3d`/`mold3d`/…), os de jogo 2D — `canvas`/`spritesheet`/`tilemap`/`character`/`screen`/`gamestate`/`mold`/`battler`(fichas de inimigo de batalha)/`npc`/`flag`/`item`/`map`/`region`/`path`/`look`/`sound`/`effect`/`event`/`enemytype`/`shape`/`pkmcreature`/`pkmtype`.
  - **Trocar um campo p/ picker**: `{type:'field_input', name:'X', text:'…'}` → `{type:'field_name_picker', name:'X', text:'…', kind:'…'}` (ou `field_asset_picker`/`field_sprite_picker`). Nada mais muda (nem setup.ts/IR/parser/allowlist).
  - **Miniatura do sprite NO BLOCO (07/2026):** o `FieldSpritePicker` também desenha a miniatura
    (cor OU imagem do asset) AO LADO do nome dentro do bloco — view custom (`initView`/`render_`/
    `updateSize_` deslocam o texto e alargam `size_`; ⚠️ a cor vai em **`rect.style.fill` INLINE** —
    o CSS que o Blockly injeta pinta rects de campo editável por stylesheet e VENCERIA o atributo
    `fill`) + `resolveSpriteVisual` (puro, cache `WeakMap` por workspace) +
    `attachSpriteThumbWatcher` (refresh coalescido em BLOCK_CHANGE/CREATE/DELETE de DECLARADOR +
    FINISHED_LOADING; registrado no inject do `BlocklyPanel` junto de um subscribe da identidade de
    `project.assets` — renomear/trocar asset na aba "Imagens" não gera evento Blockly). Sem visual
    (nome local de laço 🔁/desconhecido/asset sumido sem cor) → só texto, como antes; a serialização
    fica INTOCADA (elementos extras no `fieldGroup_` não entram). Pop-up com swatch 36×36
    (`<img> object-fit:contain` p/ imagem). E o **FieldColourSZ** tem o CÍRCULO CROMÁTICO:
    a "corzinha" na linha HEX é um `<input type=color>` **NATIVO** — prévia da cor atual E botão
    que abre o seletor LIVRE do navegador (arrastar preenche o input com o hex ao vivo; confirmar
    aplica no bloco; digitar hex válido espelha no swatch). ⚠️ Em 08/2026 chegou a ser trocado por
    um painel custom (`colourPickerPanel.ts`), mas a dona REJEITOU o visual e pediu a volta do
    nativo (revert em staging 05/08) — **não reintroduzir painel custom aqui sem ela pedir**.
    Estilos do swatch em `studio.css` (`.sz-hex-input-row input[type=color]` — pseudo-elementos
    não entram em cssText inline); a GRADE da paleta é centrada/espaçada via
    `[data-sz-theme].blocklyFieldColour …` (vence o CSS do plugin por especificidade; o input tem
    `min-width:88px` p/ o código `#rrggbb` COMPLETO ficar sempre visível).
  - **Bloco NOVO que declara um nome de um `kind` existente**: adicione-o ao `*_DECL_BLOCKS` correspondente em `FieldNamePicker.ts` (ex.: `VARIABLE_DECL_BLOCKS`, `SCENE3D_DECL_BLOCKS`, `OBJECT3D_DECL_BLOCKS`), senão o picker reporta "nenhum ainda". Sprite/asset têm o seu (`SPRITE_DECL_BLOCKS` no FieldSpritePicker).
  - **`kind` NOVO**: estenda a união `NameKind` + `NAME_KINDS` + `*_DECL_BLOCKS` + um `collect*` + entrada em `KIND_UI` (ícone/placeholder/empty) + um `case` no `collectGlobals`; então troque os campos consumidores.
  - **Nomes LOCAIS de laço** (o "i" do contar, o objeto da vez do "para cada objeto do grupo"): `LOOP_BINDERS_BY_KIND` + `collectScopedNames(block, binders)` sobem por `getSurroundParent` e só aparecem DENTRO do laço (swatch 🔁 "no laço"). Hoje `variable`, `object3d` e `g3d-object`.
  - **Escopo e ordem de declaração**: variáveis globais só aparecem depois do bloco que as declara; parâmetros, iteradores, `catch`, `fetch`, Promise e callbacks de extensão valem somente no ramo/corpo que os recebe. `FieldNamePicker.ts` protege a autoria e `ir/schema.ts` repete o contrato para projetos importados e para a Ponte. Não adicione um nome ao conjunto implícito para esconder uma declaração ausente.
  - **OOP escopado por CLASSE** (`property`/`method`): `blockly/blocks/classIntrospection.ts` (PURO, extraído do `argsMutator.ts` que o reusa) resolve a classe em contexto pela FORMA do bloco (`resolveContextClass`: campo/tomada `OBJ`→`classOfInstance`; sem `OBJ`→`enclosingClass`) e lista SÓ os membros dela (com herança via campo `SUPER`, guarda de ciclo); sem resolver, cai na lista global. ⚠️ NÃO importe `extendsMutator` de dentro do `classIntrospection` (ciclo via FieldNamePicker) — leia `SUPER` inline.
- **Forward-only** (atalho que não precisa voltar a si na Ponte): os blocos dedicados de CSS (fill/stroke/transform/perspective/grid/var…) e o `sz_js_set_style_text` (cssText) produzem IR GENÉRICA (`CSSRule`/`setStyle`); a Ponte reversa devolve a "Regra"/bloco genérico. Só precisam de block+buildIR+allowlist (IR reusada).
- **Container + filho (sem mutator)** p/ N itens: `sz_css_keyframes_steps`+`sz_css_keyframe_step` (animação multi-passo) e `sz_js_switch`+`sz_js_case` espelham `sz_css_rule`+`sz_css_decl` — um helper junta os filhos no buildIR (`getKeyframeSteps`/`getSwitchCases`); round-trip pelo container.
- **Elementos SVG** = `{type:'element', tag, attrs, children}` no MESMO IR do HTML: o gerador emite qualquer tag, o parser `collectAllAttrs` captura todo atributo; em `workspaceState`, `FIELD_ATTRS`/`ID_FIELD_TAGS` dizem quais atributos viram CAMPO de bloco (o resto round-trippa via `data`). Tags SVG vivem em `HTMLTagSchema` + `SUPPORTED_TAGS`/`CONTAINER_TAGS` (parser). O SVG INTEIRO é **intermediario-2d** (26/07 — primitivo visual gentil, um degrau antes do Canvas imperativo); os blocos cobrem acessibilidade (`title`/`desc`) e reutilização (`defs`/`symbol`/`use`). Formas declaram `ID` em texto; `use.HREF` consome esses ids pelo `field_name_picker` `svg-reference`. Paint usa `field_svg_paint` (paleta + texto livre), pois `none`/`currentColor`/`var(--cor)` precisam sobreviver exatamente. Ao importar código, defaults visuais NÃO podem inventar atributos: ausências ficam vazias e `href` × `xlink:href` é preservado. `svgPedagogy.test.ts` é o contrato exaustivo entre catálogo, níveis, grupos, campos e tooltips.
- **SVG dinâmico**: `createElementNS` só vira SVG quando o namespace literal é exatamente `http://www.w3.org/2000/svg` (outros namespaces permanecem código bruto) + `getAttribute`; `setAttribute`/`appendChild`/loop de quadro (`sz_canvas_anim_loop` = requestAnimationFrame no núcleo) já existem. Em layout compacto, o Blockly usa toolbox horizontal para deixar a largura inteira disponível aos blocos; o E2E `svg.spec.ts` protege o fluxo e a largura em 375 px.
- **`agora: …`** (`sz_val_date_part` → `new Date().getHours()…`, numérico, p/ relógios); `getFullYear` continua sendo o `now` string (NÃO vira `dateGet`).
- **Tela cheia** (`sz_js_request/exit/toggle_fullscreen` + `sz_val_is_fullscreen` + evento `fullscreenchange`): ⚠️ exige `allow="fullscreen"` no iframe (`components/preview/PreviewIframe.tsx` + `StudioProjectPlayer.tsx`), senão `requestFullscreen()` rejeita em silêncio.
- O CSS criativo (variáveis `--x`/`var()`, grid, 3D `rotateX`/`perspective`, pseudo `:hover`/`::before`) JÁ funciona pela "Regra CSS" + "propriedade: valor" genéricas (o parser preserva seletor/propriedade/valor livres); os blocos dedicados são só atalho de UX.
- **VALOR com CORPO de statements** (ex.: `sz_val_new_promise` → `new Promise((resolve) => {…})`, lote P9): um bloco de VALOR (`output`) com um `input_statement`. Três gotchas: (1) `blockToExprInner` (buildIR de valores) NÃO recebe `seen` — passe `getStatementChildren(block, 'DO', new Set())` (árvore de blocos não cicla); (2) o `generators/expr.ts` é a camada de BAIXO (o `js.ts` importa dele) e NÃO compila statements — o `js.ts` INJETA `compileStatements` via `_setExprStatementCompiler(fn)` no load, e o `compileExpr` do valor lê `rec?.indent` (novo campo de `ExprMapContext`, alimentado pelo `recAt` do `js.ts`) p/ indentar o corpo (o corpo compila SEM source map — os dois compiladores usam tipos de mapContext diferentes); (3) `collectExprIdentifiers` do valor tem que recursar o corpo via `collectStatementIdentifiers`.
- **Matcher de VALOR que precisa de `bodyOfFn`/`asRaw`** (lê `source`): o `toExpr(node, ctx?)` NÃO recebe `source`. O `ParseCtx` ganhou o campo **`source`** (semeado no construtor do ctx) — use `ctx.source` (ex.: `matchNewPromise` chama `bodyOfFn(arg, ctx.source, ctx)` de dentro do `case 'NewExpression'`).
- **Comentário** (HTML `<!-- -->` / CSS `/* */`, lote P9): nós `{type:'comment', text}` em `HTMLNode`/`CSSEntry` + blocos `sz_html_comment`/`sz_css_comment`. O parser guarda só o MIOLO (regex `/^\/\*([\s\S]*)\*\/$/` no CSS; `node.textContent` no HTML) e o gerador reconstrói os delimitadores — byte-exato. Antes viravam `rawHTML`/`rawCSS` "avançado" (teste que fixa isso PRECISA ser atualizado p/ o nó `comment`).
- **⚠️ Colisão de nome de bloco**: ANTES de nomear um bloco novo, `grep` o tipo — o lote P9 quase duplicou `sz_js_on_click` (que JÁ existia = `addEventListener('click')`, target por id-string); o `.onclick = () => {}` virou `sz_js_element_onclick`. Um `case` duplicado no `switch` do buildIR não dá erro de TS (o 1º vence, o 2º vira código morto) — a colisão passa silenciosa.
- **Flag booleana num bloco existente** (ex.: função ou método `async`, lote P9): `field_checkbox` no `message0` (valor `'TRUE'`/`'FALSE'`; buildIR `f(block,'X') === 'TRUE'`, workspaceState `X: v ? 'TRUE' : 'FALSE'`). ⚠️ Se o bloco tem MUTATOR, confira que o mutator só mexe no PRÓPRIO input (o `sz_params_mutator` gerencia só o `PARAMS_INPUT`, então o checkbox do `message0` sobrevive) — um mutator que reconstrói o bloco via `jsonInit` apagaria o campo.

## "Trazer do Molda" + os dois blocos 3D do kit iniciante (lote 7 do Molda, 04/09/2026)

O Molda (`packages/molda`) produz `.glb` (modelo), `.png` (textura) e `.hdr` (céu 360°) e o
Estúdio JÁ consumia os três formatos, só que via upload manual e só nas extensões avançadas. O
lote fecha as duas pontas: a criança TRAZ a criação para o projeto e o **kit iniciante Jogo 3D**
ganha os blocos que a usam.

- **Adapter de host `moldaLibrary?: StudioMoldaLibraryAdapter`** (`studio/molda-library.ts`, molde
  exato do `pintaLibrary`: latch no `StudioCore`, contexto, tipos ESPELHO — zero import
  molda↔studio). O host chama o subpath `@sistemazero/molda/studio-library` (`listGalleryForStudio`
  + `exportAssetForStudio`) e GRAVA em `personal-assets` antes de devolver. O playground liga um
  `moldaLibraryDemo` com os três tipos codificados de VERDADE pelo Molda
  (`playground/moldaDemoAssets.json`, gerado das fixtures dele): é o que deixa provar no navegador
  o parse do GLTFLoader/HDRLoader dentro do preview, sob a CSP.
- **`MoldaImportDialog`** (clone do `PintaImportDialog`, chaveado pelo TIPO): busca, selo
  🧊/🧱/🌤️, "✓ no projeto" pelo `libId personal:<id>`, e o `addAsset` leva `kind` +
  `originalFileName` (o mesmo caminho de validação do upload: MIME × extensão × assinatura).
  ⚠️ **Modelo e céu só entram com um CONSUMIDOR 3D no projeto** (botão desabilitado + dica de
  instalar); a textura é imagem e entra sempre. A régua é `components/assets/has3DConsumer.ts`
  (`projectHas3DConsumer`), a MESMA do botão "Enviar modelo 3D" do painel — e ela passou a contar
  o **`game-3d`** (antes só Avançado/Mundo 3D/Canvas 3D), porque o kit agora tem quem use.
- **Biblioteca pessoal com 3D**: `PersonalAsset.kind` virou `'image' | 'model3d' |
  'environment3d'` (+ `originalFileName`; legado sem `kind` = imagem), validado pelo
  `isValidAssetDataUrl` com o kind; `maxTotalChars` 24 M → 40 M. ⭐ **`origin: 'molda'`**: a
  textura do Molda é imagem comum, mas NÃO é desenho do Pinta — sem a marca o painel oferecia
  "✏️ editar desenho" e abriria o Pinta num id do Molda (visto no QA do playground). "Meus
  desenhos" filtra `kind === 'image' && origin !== 'molda'` (o `editableDrawingIds` saiu em 06/09: o
  card decide por `libOrigin`/registro/`kind`, ver §"✏️ Editar de verdade"); a `personalSync` varre
  também os 3D desde 06/09.
- **Blocos novos do Jogo 3D** (`0.29.0 → 0.30.0`): `sz_g3d_create_model_file` ("Criar o objeto ⟨X⟩
  com o modelo ⟨M⟩ na cena ⟨W⟩ tamanho ⟨S⟩", em 🧊 Formas & modelos (hoje 🧊 Objetos › Criar), `field_asset_picker`
  `kind:'3d' filter:'model3d'`, `SIZE` com sombra 1) e `sz_g3d_sky_photo` ("Usar o céu 360° ⟨P⟩ na
  cena ⟨W⟩", em 💡 Luz & céu (hoje 🎬 Cena, céu e câmera › Céu e luz), `filter:'environment3d'`). Os dois `start-only-command`.
  - ⭐ **A IR entra pela porta do Kit Plataforma**: `official-extensions/game-3d/modelAssetsIR.ts`
    declara os nós e `platformIR.ts` os soma ao `PlatformGameThreeDStatement` + aos schemas zod, e
    o `platformCodec.ts` faz bloco→IR (`platformGameThreeDBlockToIR`) e código→IR (declaração
    `createModelFile` e comando `skyPhoto`). Motivo: `ir/schema.ts` (12 793 de 12 800) e
    `parsers/js.ts` (14 108 de 14 109) estão no teto do `architecture.test.ts`; um import novo na
    fachada custa 4 linhas. No `parsers/js.ts` só mudou a forma de montar as ferramentas
    (`createPlatformTools`, uma fábrica do codec chamada com uma linha), porque o var-init do
    Kit Plataforma passou a precisar de `toExpr`/`isSimpleValue` (o tamanho pode ser variável).
  - Runtime: `runtimeModelAssets.ts`, fragmento injetado na IIFE pelo marcador
    `/*__SZ_GAME_3D_MODEL_ASSETS_RUNTIME__*/` (mesmo mecanismo do Kit Plataforma; entra no
    `templateGuard`). Porte enxuto do `game-3d-advanced/runtimeModelAssets.ts`, sem animação/
    molde: `loadModel` (fila por nome, `GLTFLoader.parse` de um ArrayBuffer — a rede é morta —,
    timeout 10 s, orçamento 48 malhas/500 k tris/64 materiais/96 draw calls) e `skyPhoto`
    (`HDRLoader.parse` → DataTexture half/float com `flipY`, `EquirectangularReflectionMapping`,
    `scene.background` E `scene.environment`, clone por mundo). ⭐ `runProject` é SÍNCRONO: o
    objeto nasce como cubo de reserva pelo `addMesh` (já registrado em `_objects`, ligado ao mundo
    — mover/girar/colidir/pintar funcionam) e o clone do GLB é pendurado nele quando o parse
    resolve, com o cubo escondido (`material.visible = false`) e a caixa de colisão trocada pela
    do modelo (lado maior = `size`, centro na origem). Materiais são CLONADOS por objeto ("Pintar
    de" tinge um só); geometrias e texturas ficam no cache e são marcadas `szCachedModel` — o
    `disposeGroup` do descarte por mundo as PULA (senão fechar uma cena mataria os objetos da
    outra) e quem as solta é o `disposeAll`. `setBackground`/`setSky` zeram
    `scene.environment` quando trocam um céu de foto.
  - ⭐ **Carregador compartilhado (review 3D, lote 2, 24/10/2026):** leitura de GLB/HDR, fila,
    prazo, orçamento por modelo (`MAX_MODEL_*`, ossos incluídos), cópia com ossos próprios
    (SkeletonUtils), encaixe (`fit` longest/contain/height × center/floor), animador, pintura
    animada do Molda, `hdrAmbient` e `configureColorTexture` (sRGB) moram em
    `official-extensions/three3dModelsRuntime.ts` (`createSzModels(host)`, marcador
    `/*__SZ_THREE_MODELS_RUNTIME__*/`, `withThreeModelsRuntime`). Jogo 3D, Mundo 3D e Avançado
    injetam o MESMO fragmento; os `runtimeModelAssets.ts` viraram adaptação fina. Os três
    importmaps têm `three/addons/utils/SkeletonUtils.js` (a mesma URL pinada).
  - ⭐ **Molda no Jogo 3D (review 3D, lote 6):** cada objeto com modelo ganha um animador
    (`models.animator`) guardado NÃO-enumerável em `userData.sz.anim`/`modelRoot` (o clone do
    Three copia o userData por JSON; um mixer circular quebraria a cópia de grupo) e atualizado
    pelo laço da cena (`world._animated` + `stepFlipbooks`, pausado = congela). Blocos
    `sz_g3d_play_animation` (núcleo), `stop_animation` e `animation_done` (nó único
    `g3d:modelAnimation` com `op` + expr `g3d:animationDone`, em `modelAssetsIR.ts`/
    `platformCodec.ts`). Pedido repetido a cada quadro CONTINUA (não rebobina); pedido novo ou
    depois de uma pausa recomeça. Cópia de grupo = animador próprio, começando o clipe do
    molde. Remover/podar/recomeçar descartam mixer e ossos; o recomeçar volta a pintura animada
    ao 1º quadro. `set_texture` ganhou "repetindo N vezes" (IR `repeat?`, ausente = 1; cache
    `url|N`). Testes: `three3dModelsRuntime.test.ts` +
    um de integração com a fixture real em cada kit. O teste do Molda
    (`sceneStudioCompatibility.test.ts`) lê os limites deste arquivo.
  - `index.ts` do kit: `esmImports` ganhou `three/addons/loaders/GLTFLoader.js` e
    `HDRLoader.js` (as MESMAS URLs pinadas `?external=three` do Avançado; mesma origem do three,
    nada novo na CSP). `runtimeTypecheck` conhece `__SZGAME_ASSETS_3D`; `FieldNamePicker`
    declara o objeto (`OBJECT3D_DECL_BLOCKS`); contrato (`game3dContract.ts`: declaração,
    referência, aridade 3/2, start-only); `manifest.docs`/`ai.ts` citam os dois.
  - QA no playground (Chrome real): "Cubo girando" + os três itens trazidos do Molda + o código
    da Ponte com `createModelFile`/`skyPhoto`/`setPosition` → a Ponte devolve os blocos (o
    `nave` aparece nos seletores), o preview mostra o céu HDR do Molda como fundo e o modelo ao
    lado do cubo, sem erro de CSP/WASM no console.
- Testes: `components/assets/MoldaImportDialog.test.tsx` (botão, listagem, gate 3D, import dos
  três tipos, not-found, retry, `projectHas3DConsumer`), `asset-library/personal.test.ts` (3D +
  `origin`), `game-3d/__tests__/modelAssets.test.ts` (gerador, contratos, Ponte com tamanho em
  variável, blocos/gavetas/importmap, runtime síncrono), mais o `blockAudit`/`docDrift`/
  `blocksPedagogy`/`templateGuard`/`runtimeTypecheck` de sempre.
- ~~Fora do lote: `export/fileMap.ts` deixa os assets 3D fora do ZIP exportado.~~ Resolvido em
  05/09/2026 (`3bca0f50d`): o export leva o manifesto 3D no `sz-assets.js` (`__SZGAME_ASSETS_3D`,
  data URL + resolvedor de `fetch` por nome de arquivo), e é por ele que os três runtimes abrem o
  GLB/HDR, igual ao preview. Não há `.glb`/`.hdr` soltos no ZIP de propósito: nada os pede por
  URL relativa (o CSS `url()` que justifica o arquivo solto das imagens não existe para 3D), e o
  PWA pré-carrega todo `public/*`, então cada visitante baixaria cada modelo duas vezes.
  Provado fora do Estúdio (24/10/2026) por `e2e/export-3d-assets.spec.ts` (ZIP com terser/csso
  servido numa origem própria: herói do Molda com ossos + céu HDR no Jogo 3D, Mundo 3D e
  Avançado; asset ausente = aviso gentil e forma de reserva) e pelo teste de bytes em
  `export/__tests__/fileMap.test.ts`.

## Extensões 3D: o mapa depois do review 3D (lotes 0-15, 24/10/2026)

Relatório completo: `docs/3d-extensions-review-2026-10-24.md`. As três extensões ainda não tinham
usuário, então o review renomeou, fundiu e removeu blocos SEM migração (a regra "bloco que a
criança já usa não muda de forma" ficou suspensa só para `sz_g3d_`/`sz_w3d_`/`sz_g3k_` nesse
lote). Daqui em diante ela volta a valer para os três prefixos.

- **Escada (uma extensão por degrau)**: Jogo 3D (`sz_g3d_`, `window.SZGame3D`, v0.31.0) =
  `iniciante-3d` SÓ no núcleo `INICIANTE_3D_G3D` (`blockly/blockLevels.ts`, 43 blocos: a contagem visível entrou); o
  resto é `intermediario-3d`. Mundo 3D (`sz_w3d_`, `SZWorld3D`, v4.4.0, 160 blocos visíveis) =
  `intermediario-3d`. Jogo 3D Avançado (`sz_g3k_`, `SZGameKit3D`, v0.23.0, 147 visíveis) =
  `avancado-3d` (`minLevel`). Paletas: 10, 11 e 11 famílias (árvore família → seção em
  `<ext>/palette.ts`; o Jogo 3D termina em "🧰 Kits prontos"). Bloco `sz_g3d_` novo cai no
  int-3d sozinho; só entra no núcleo editando a lista literal (e o teste de níveis).
- **Peças compartilhadas** (`src/official-extensions/`), cada fragmento de runtime entra por
  marcador e é injetado UMA vez (o `with…` recusa marcador repetido):
  | Arquivo | Marcador / API | O que faz |
  |---|---|---|
  | `extensionPalette.ts` | `buildExtensionPalette`, `flatFamily` | árvore → toolbox, cores por família, filtro de `hidden` (Jogo 2D também usa) |
  | `three3dModelsRuntime.ts` | `/*__SZ_THREE_MODELS_RUNTIME__*/`, `createSzModels(host)` | GLB/HDR, ossos (SkeletonUtils), `fit`, animador, pintura animada do Molda (contrato 1), `hdrAmbient`, `MAX_MODEL_*` |
  | `game3dRules/` (`blocks`, `ir`, `codec`, `runtime`) | `/*__SZ_GAME_RULES_3D_RUNTIME__*/`, `gameRulesBlocks(prefix)` | cantos da tela, pontos, vida, telas, fim, recomeçar, contagem, "depois de", sorteio, tremer, piscar e os "Quando…" |
  | `threeRenderBudgetRuntime.ts` | `/*__SZ_THREE_RENDER_BUDGET_RUNTIME__*/`, `createSzRenderBudget` | níveis `alta`/`leve`, resolução pelo canvas real, pixel ratio com teto, sombra, efeitos e MSAA |
  | `threeKeys.ts` | dropdown comum de teclas (`KeyboardEvent.code`) | Mundo 3D, Avançado e o "Quando apertar a tecla" das regras |
  | `__tests__/three3d/` | fixtures REAIS do Molda + `assetFixtures.ts` + `countingThree.ts` | usadas pelos testes dos três kits e pelo e2e |
- **Regras de jogo**: um membro de IR por regra cobrindo os três prefixos (`'g3d:hudText' |
  'w3d:hudText' | 'g3k:hudText'`, contra o TS2590). `GAME_RULES_PREFIX_OFF` tira o que cada
  extensão não usa (Mundo 3D: piscar/tecla/clique/encostar; Avançado: vida, piscar, recomeçar,
  "depois de", tecla/clique/encostar, porque tem os dele). No Mundo 3D a vida é sempre do jogador
  (`GAME_RULES_IMPLICIT_HERO_PREFIXES`). Ciclo de vida: Jogo 3D com `managedProjectRun` +
  `restartMethod: 'restart'` (roda a fábrica de novo); Mundo 3D com recomeçar LEVE, sem
  `managedProjectRun`; Avançado com o modelo de estados dele.
- **Corpo dos "Quando…" do jogo = `game-event-body`** (correção do review, 24/10/2026): vida
  acabou, contagem acabou, encostar, a fase e o "Depois de N s" rodam UMA vez com o jogo
  rodando. O contexto concede também `event-body` (`contextsGrantedByBodyContext`) e o áudio
  do Jogo 3D o aceita. Era `loop-body`: o Blockly recusava a música e a torre que a IR aceitava
  (projeto abria pela metade) e aceitava comando contínuo dentro de um "Se" que a IR recusava.
  O "Depois de N s" mora em 🔁 mas aninha em evento/função (`GAME_RULES_NESTABLE_ROOT_TYPES`,
  nunca em laço), e "Dar … de vida" não cabe em laço (`isGameRulesSetLife`, pelo `op`). Rede:
  `game3dRules/__tests__/blocklyIrMatrix.test.ts` (todo comando × todo chapéu dos três
  prefixos, direto e dentro de um "Se"). O zod do `onGame` confere evento ↔ campos, tecla da
  lista comum e o nome de quem encostou ≠ grupo (`onGameSchema.test.ts`); soquete vazio = a
  sombra (`socketShadowFallback.test.ts`).
- **Unidades do Jogo 3D**: graus e "por segundo" só na BORDA da API (`runtime.ts`,
  `runtimePlatform.ts`); física interna, IR e gerador não mudaram. `move_by`/`rotate_by` são "de
  uma vez"; giro contínuo só no `spin`. Fusões que liberaram a união: `camera_mode` (seis câmeras
  num modo), grupos absorveram os enxames (o kind `swarm3d` saiu), `hit_any` absorveu
  `touches_box`, `every_frames` saiu, `sz_g3d_stop` virou `end_game`.
- **Codecs por extensão** (as fachadas `parsers/js.ts`, `ir/schema.ts` e `buildIR.ts` estão no
  teto do `generators/__tests__/architecture.test.ts`; bloco novo entra pelo codec, com gancho de
  2-4 linhas): Jogo 3D `game-3d/platformIR.ts` + `platformCodec.ts` (+ `modelAssetsIR.ts`); Mundo
  3D `world-3d/worldIR.ts` + `worldCodec.ts`; Avançado `modelIR.ts`/`modelCodec.ts` e
  `gameplayIR.ts`/`gameplayCodec.ts`; regras `game3dRules/ir.ts` + `codec.ts`.
- **Orçamento de render (lote 14)**: os três usam `threeRenderBudgetRuntime`; luz pontual nasce
  SEM sombra (o dropdown "com sombra" vale para no máximo uma); Jogo 3D com zero alocação por
  quadro e `_syncMatrices` uma vez por quadro (trava no harness com THREE contador,
  `__tests__/three3d/countingThree.ts`); Avançado mira pela lista `pickables`; geometria/material
  compartilhados com cópia ao pintar.
- **Kit Plataforma por variante**: `game-3d/platformKitVariant.ts` decide pelo CÓDIGO do projeto
  (`bootstrapVariant(context)`, nome do método do kit como palavra inteira; falso positivo só
  custa bytes). `loadExtensionBootstrapScript(ext, context)` memoriza por (runtime, variante); o
  preview, a capa, o export e o `renderProject` passam o contexto (`extensionBootstrapContext`).
  Sem contexto = runtime COMPLETO.
- ⚠️⚠️ **Armadilha do build minificado**: `compactOfficialRuntimeSource(…, { trimIndent: true })`
  tira a indentação dos três runtimes e RECUSA texto com crase. No build minificado, o
  `toString()` de `createProjectRunContext` (o contexto da partida) contém crase, então o Jogo 3D
  e o Avançado injetam o contexto DEPOIS da compactação. Trava em `runtimeSource.test.ts`. Mexer
  na ordem quebra só no build de produção, não no `bun test`.
- **Catraca de payload** (`runtimePayloadBudget.test.ts`): cru e gzip de cada runtime (Jogo 3D com
  e sem o kit). Os tetos só descem; subir exige a justificativa escrita ao lado do número. Medido
  no fim do review: Jogo 3D com kit 214.754 / 59.981 gzip, sem kit 181.212 / 50.501; Mundo 3D
  335.985 / 99.900; Avançado 205.159 / 60.589. O runtime do Mundo 3D tem teto de 360.000
  caracteres em `world-3d/__tests__/templateGuard.test.ts` (era 390.000).
- **Exemplos**: IR sempre gerada de `__gen_*.ts`. `bun run gen:game-3d-examples` /
  `check:game-3d-examples` (Jogo 3D e Avançado) e `bun run gen:world-3d-examples` /
  `check:world-3d-examples` (Mundo 3D); depois `bun run gen:server-examples`.
  `examples/exampleProgression.test.ts` trava a ordem das vitrines e a escada entre as
  extensões (medida pelos blocos da própria extensão: o CSS de página dos exemplos antigos do
  Jogo 3D é avancado-2d).
- **Molda nos três**: ossos, clipes (seletor `FieldModelClipPicker`, lido do próprio GLB por
  `core/glbSummary.ts`), pintura animada e céu 360°. A aba Modelos 3D mostra os selos 🎬/🦴/🎞️.
  E2E com o GLB do Molda + HDR nos três (`e2e/examples-gallery.spec.ts`).

## Mundo 3D (`world-3d`): árvore e consertos (review 3D, lotes 8-9, 24/10/2026)

- **Paleta** = árvore família → seção em `world-3d/palette.ts` (11 famílias, "Quando…" primeiro
  em cada seção; o despejo "⏱️ Jogo & tela" acabou). O `manifest.docs` tem um `### <família>`
  por família NA MESMA ORDEM e um `**<seção>**` por seção (o `docDrift` confere), mais
  "Créditos e inspirações" — o ÚNICO lugar com marcas de fora (folio/Coastal/Vocation Vista).
- **"Jogador" = o jogador ATIVO** (`focusState()`/`playerXZ()`: a pé, carro ou barco).
  `sz_w3d_player_pos` (`w3d:playerPos`, `SZWorld3D.playerPos`) fundiu `car_pos`/`person_pos`.
  Empurrar, derrubar, explodir (encostar andando), corrida, tornado e fogueira usam o jogador ativo.
- **Cantos da tela**: o runtime injeta `game3dRules` (`withGameRules3DRuntime`) e usa SÓ o
  gerenciador de cantos (`rules.hudText`/`rules.panel`, camada `layerZ: 7`, abaixo dos
  cartazes). Texto da criança (ordem 10) sempre primeiro; painéis automáticos: moedas 25,
  missão 30, corrida 35, conquista 40, minimapa 50. O `hud` aceita a lista única
  (`top-left`…`bottom-right`) e ainda os nomes antigos (`topo-esquerda`…).
- **Teclas**: dropdown COMUM `official-extensions/threeKeys.ts` (`KeyboardEvent.code`); o
  `keyName` do runtime traduz `KeyE`/`Space`/`ShiftLeft`/`Digit1`. A Ponte só vira bloco se o
  valor está na lista (`world-3d/worldCodec.ts`, o codec da extensão).
- **Nascer durante o jogo**: moedas, ícone, missão, pôr coisa/modelo, empurrável, explosivo e
  amigo saíram de `START_ONLY_STATEMENT_TYPES` (placement `command`), com tetos (ícones 32,
  missões 32, explosivos vivos 64, "Pôr" 200, amigos 8, moedas 512).
- **Limpeza**: todo listener passa por `listen()` e o `disposeAll` faz `unlistenAll()`.
  `flatten`/`path`/`crater` depois do mundo pronto só marcam `terrainDirty`; o laço refaz o chão
  UMA vez por quadro, com teto de 64 pedidos da criança. O clima recicla com o `mulberry` do build.
- Testes: `world-3d/__tests__/activePlayer.test.ts` (a pé, cantos, nascer no jogo, listeners,
  chão, clima, teclas). A mochila PERSISTE entre partidas (o "esvaziar" é do lote 10).

## Mundo 3D: regras de jogo, Molda e exemplos (review 3D, lote 10, 24/10/2026)

- **Regras de jogo** (`game3dRules/`): `GAME_RULES_ENABLED_PREFIXES = ['g3d', 'w3d']`. A
  fábrica `gameRulesBlocks('w3d', { implicitHero: true, only: […] })` dá 19 blocos com a MESMA
  cara do Jogo 3D; a vida é SEMPRE do jogador (`GAME_RULES_IMPLICIT_HERO_PREFIXES`: o nó
  `w3d:life` não tem `objVar`, o código sai `SZWorld3D.setLife(3)`/`lifeOf()`/`onLifeOver(fn)`).
  `GAME_RULES_PREFIX_OFF.w3d` tira piscar, tecla, clique e encostar (nem bloco, nem Ponte).
  Fundidos: `sz_w3d_hud` → `sz_w3d_hud_text` (`hudText(canto, texto)`) e o
  `sz_w3d_camera_shake` virou o das regras (`STRENGTH`, sombra 0,3). No runtime, a vida mora
  num objeto `lifeToken` cujo `visible` liga/desliga o jogador ATIVO (o piscar de quem se
  machucou).
- **Recomeçar LEVE** (`restartMethod: 'restart'`, SEM `managedProjectRun`: o projeto NÃO roda
  de novo, os listeners e laços continuam): jogador volta ao começo (`spawnSnap` tirado no
  `start`), moedas e coletáveis do começo voltam (os nascidos durante a partida saem, e os
  modelos postos durante a partida também, com ossos e animador), pontos/vida/contagem zeram
  (`rules.reset(true)` guarda os "Quando…" e as telas) e as chamadas de regra feitas no "Ao
  iniciar" são REFEITAS (`_rulesReplay`: vida, contagem, "depois de", texto). Terreno, cidade e
  natureza NÃO são reconstruídos; a mochila NÃO zera (há `inventory_clear`). Fim de jogo e tela
  de início pausam (`_paused`: jogador, laços, ganchos e `playTime` param; a câmera e o desenho
  seguem).
- **Blocos novos** (IR em `world-3d/worldIR.ts`, codec em `worldCodec.ts`, ganchos de 2-6
  linhas nas fachadas): `collectible` (⭐💎🍎🔑🎁 procedurais, até 256, nascem no jogo),
  `on_collect_item` (seletor `w3dcollect`), `remove_named` (seletor `w3d-thing`: amigo, ponto,
  área, coletável, ícone por tipo), `inventory_clear`, e o Molda: `person_model`/`npc_model`/
  `car_model` (UM nó `w3d:useModel` por `target`, contra o TS2590) e `model_anim` (estado
  parado/andando/correndo/pulando → clipe, com crossfade; sem clipe, balanço procedural).
  `place_model` ganhou tamanho em METROS (lado maior, `fit longest/floor` sobre o `heightAt`) e
  `CLIP` (campo de texto até o seletor do lote 13; teto 24 animados). `scatter_model` avisa
  uma vez que modelo animado fica parado; a pintura animada anda (`stepFlipbooks` no laço,
  `resetFlipbooks` no recomeçar). Céu 360°: `hdrAmbient` pinta a luz ambiente e o sol (os
  materiais toon não reagem ao environment). Frente do Molda = +z = a do boneco e do carro.
- **Exemplo novo** "Caça às Estrelas" (`__gen_cacaEstrelas.ts`, entre o Parque e o Boliche).
- **Achados do revisor (24/10/2026, `__tests__/reviewFindings.test.ts`)**: o que nasce DURANTE a
  partida leva `live: started` (moedas, missões, coletáveis, "Pôr", "Pôr 1", caixas explosivas,
  amigos, ícones, empurráveis) e o `restartLight` tira; o do começo volta (corrida em `idle`,
  missões por fazer, `resetKnockables`, caixas refeitas de `explosiveHome`, empurráveis em casa
  com a malha do tipo compactada em `resetPushables`, amigos em casa). O do Ao iniciar tirado no
  jogo pelo `removeNamed` (amigo, ponto, área, ícone) fica anotado em `_removedStart` e o
  `restartThings` o refaz; coletável tirado no jogo só se ESCONDE. Colisor do "Pôr" sai com
  `colliderCells(c, true)`. O "E: falar" do amigo é `npc.talk` (sai por identidade, não por nome).
  `carPlace` no Ao iniciar cria o `carState` (`newCarState`), que o `buildCar` reaproveita. Ganchos de strike em `strikeHooks` (fora da pista). O E que
  troca de veículo marca `_eSpent` (o `stepBoat` roda depois do `stepPerson` e religava o "E:
  barco"); `exitVehicle` religa o veículo deixado (o piscar do `game3dRules` só restaura o ativo).
  "Passear" = `npcWanderR` (nome → raio). Listener de elemento que some sai por `unlisten(el)`.
  Erro cru do JS vai ao `console.debug` (`warn(msg, err)`), que o preview não repassa ao Estúdio.
- Testes: `world-3d/__tests__/gameRules.test.ts` (pegar → pontos, perigo → vida → fim → recomeçar
  leve com terreno contado, tirar, esvaziar, exemplo) e `molda.test.ts` (fixture real do Molda:
  âncora no chão, clipe tocando, teto, aviso, personagem/amigo/carro, frente, HDR, flipbook,
  descarte de mixer/ossos no recomeçar e no `disposeAll`).

## Jogo 3D Avançado: árvore, regras comuns e Molda (review 3D, lote 11, 24/10/2026)

- **Paleta**: `game-3d-advanced/palette.ts` virou árvore família → seção (24 abas planas → 11
  famílias, "Quando…" primeiro em cada seção). O `manifest.docs` tem um `### <família>` por
  família NA MESMA ORDEM e um `**<seção>**` por seção; o `docDrift` confere e também PROÍBE no
  texto dos blocos "entidade", "gaveta", "fábrica", "recolher", "semente", "emissor/atrator",
  "bússola", "arrasto", "vinheta", "cápsula" e "dt" (a criança lê "objeto", "tirar do jogo",
  "jorro de faíscas", "sorteio repetível com o código"). Nenhuma dica das três extensões 3D
  passa de 220 caracteres (`threeDTooltips.test.ts`, pendências zeradas).
- **Regras comuns**: `GAME_RULES_ENABLED_PREFIXES = ['g3d', 'w3d', 'g3k']`. O Avançado usa da
  fábrica `hud_text`, `add_score`/`score`, `set_screen_text`, `end_game`, a contagem, o
  sorteio e o `camera_shake`; os tipos antigos `g3k:hudText/endGame/cameraShake/setScreenText/
  startTimer/stopTimer/onTimerEnd/randomBetween/randomChance/timeLeft` SAÍRAM da união (os
  tipos de BLOCO continuam os mesmos). `GAME_RULES_PREFIX_OFF.g3k` tira vida, piscar,
  recomeçar, "depois de" e tecla/clique/encostar: ⚠️ `hurt`/`heal` TÊM de estar lá (o global
  é o mesmo, e a vida do Avançado é por objeto, com meio segundo de invencibilidade e derrota).
  O codec das regras agora confere o MÉTODO de cada sufixo de bloco (`BLOCK_SUFFIX_METHOD`),
  senão engoliria o `sz_g3k_hurt` da extensão. No runtime, o fragmento entra no topo da IIFE
  (`rules`, `layerZ: 500`, `random: rand` = o sorteio repetível vale); o tremor é o
  `beforeFrame`/`afterFrame` dele no `updateCamera`; entrar em "jogando" fora da pausa chama
  `rules.reset(!projectFactory)`. **Telas e estados ficam do Avançado**: "Na tela de início"
  escreve no MENU, "Fim de jogo: perdeu/ganhou" vai ao estado `fim`/`vitoria` (as telas do
  fragmento não são usadas aqui: o menu, a pausa, "Jogar de novo" e "Sair para o menu" são o
  modelo de estados). O sorteio virou INTEIRO (como o dos outros); `timeLeft` devolve segundos
  inteiros. `setHud` → `hudText`. Teclas: o dropdown comum (`normKey` traduz `KeyW`, `Digit1`,
  `ShiftLeft`); a pausa aceita `Escape` + a lista.
- **Molda**: a peça "modelo importado" não estica mais o SUPORTE: o cubo de reserva recebe o
  W×H×D e o modelo é ENCAIXADO (`models.fit(…, { mode: 'contain', box, anchor: 'center' })`).
  `mold.partBoxes` guarda a caixa de cada peça e `unionMoldBox` recalcula a colisão quando o
  modelo chega (a colisão é do tamanho do que se vê). Animação (IR em `modelIR.ts`, codec em
  `modelCodec.ts`): `g3k:setStateAnim` com `loop` opcional (ausente = repetindo),
  `g3k:animSpeed` e o chapéu `g3k:onAnimEnd` (item local; registro UM por animador do pool,
  `anim._szEntity` aponta a vida que o usa agora, despacho confere `isEntity` e o dono do
  recurso, `_szOff` sai no `disposeModelResource`).
- **Payload** caiu (212_701 / 58_160 gzip) mesmo com o fragmento: os comentários em bloco do
  runtime viraram comentários de linha.
- Testes: `model.test.ts` (encaixe sem esticar, colisão encaixada contra parede, pé no chão),
  `runtime.test.ts` (fim da animação, vida morta/recurso trocado, velocidade, regras comuns de
  ponta a ponta), `blockAudit` (137 blocos), `schema.test` (112 statements), `docDrift`.

## Jogo 3D Avançado: blocos novos e exemplos (review 3D, lote 12, 24/10/2026)

- **Blocos novos** (11; IR em `game-3d-advanced/gameplayIR.ts`, codec em `gameplayCodec.ts`,
  runtime em `runtimeGameplay.ts` pelo marcador `__SZ_GAME_KIT_3D_GAMEPLAY_RUNTIME__`; ganchos
  de 2-4 linhas nas fachadas, ao lado dos do `modelCodec`). Para poupar a união `JSStatement`
  (perto do TS2590) são 5 membros de statement (`g3k:patrol`, `g3k:bag` com `op`
  dar/tirar/esvaziar, `g3k:saveValue`, `g3k:nextLevel`, `g3k:onLevelStart`) e 3 de expressão
  (`g3k:bagValue` quantos/tem, `g3k:savedValue`, `g3k:levelNumber`).
  - 🏃 Movimento › Perseguir e mirar: `patrol` "Fazer ⟨ela⟩ patrulhar de x z até x z com
    velocidade" (`SZGameKit3D.patrol(e, ax, az, bx, bz, v)`).
  - 🏆 Placar, vida e telas › **Mochila 🎒** (seção nova): `bag_give`, `bag_take`, `bag_count`,
    `bag_has`, `bag_clear` (`putInBag/takeFromBag/bagCount/bagHas/clearBag`).
  - 🌍 Mundo, telas e estados › **Fases** (`on_level_start`, `next_level`, `level`) e
    **Guardar o progresso** (`save_value`, `saved_value` com valor reserva). O manifest ganhou
    a permissão `storage` (o shim do preview já era baseline) e a versão 0.23.0.
  - Seletores: o item do "Pôr na mochila" DECLARA no `item` (com `sz_w3d_inventory_give`) e o
    nome do "Guardar" declara no `stored-value` (com `sz_gk_save_value`).
- **Semântica (decidida aqui)**:
  - Patrulhar é um passo POR QUADRO (como o `seekPoint`): use no "Enquanto … estiver no
    estado" ou no "A cada quadro". Vai de A a B virado para onde anda, para 0,5 s em cada ponta
    e volta; quem deixa de chamar (mudou para "perseguir") para. A perna zera ao nascer.
  - ⚠️ A mochila do Avançado ZERA ao recomeçar a partida (entrar em "jogando" fora da pausa) e
    CONTINUA entre as fases. É o contrário do Mundo 3D, onde ela fica salva no projeto e só o
    `inventory_clear` esvazia. Aparece sozinha no canto de baixo à esquerda (painel `mochila` do
    gerenciador de cantos comum).
  - Guardar: `localStorage` com prefixo `szg3k-val-`; JSON com teto de 20 000 caracteres;
    valor que não vira texto, storage ausente/bloqueado ou cota cheia só avisam UMA vez.
    `savedValue(nome, reserva)` devolve a reserva quando não há nada.
  - Fases: começar a partida é começar a FASE 1 (o "Quando começar uma fase" roda depois do
    "Quando o jogo entrar no estado jogando"). "Ir para a próxima fase" é ADIADO para o começo
    do quadro seguinte (`startPendingLevel` no `gameLoop`, fora dos laços): todos saem do jogo,
    os `startSpawner` saem, a contagem para (e o painel dela sai), faíscas/falas/barras somem,
    e o gancho roda com o número novo. Pontos e mochila continuam. Fora de "jogando" ele só
    avisa. Voltar ao menu e jogar de novo voltam para a fase 1 (`resetLevels`, que também
    esvazia a mochila). Os ganchos de fase são refeitos pela fábrica do projeto.
- **Exemplos** (19, nesta ordem, `GAME_KIT_THREE_D_EXAMPLE_SECTIONS` em `exampleCatalog.ts`):
  primeiros (Tiro ao Alvo → Quadra Maluca → Guardião do Portal → Salto nas Nuvens → Parkour do
  Vulcão → O Chefão das Sombras), completos (**Arena dos Cristais** → **Herói do Molda**, os dois
  novos) e os Profissional (Defesa da Torre primeiro). A Arena (`__gen_arenaCristais.ts`) tem
  guarda que patrulha e persegue, vida, pontos, contagem, chave na mochila que abre a porta, fase
  1 → 2 e recorde guardado. O Herói (`__gen_heroiMolda.ts`) usa o MESMO .glb com ossos do "Meu
  herói do Molda" do Jogo 3D (`game-3d/exampleAssets.ts`, ~10 KB) como peça "modelo importado",
  uma animação por estado, o pulo "uma vez" e o "Quando … terminar a animação".
- **Blocos sem exemplo**: `__tests__/exampleCoverage.test.ts` guarda a LISTA ACEITA (27 hoje:
  som e céu 360° pedem arquivo, tocar/parar animação na mão, ajustes finos de câmera/física/
  faíscas); ela só pode diminuir.
- **Payload**: +4_693 caracteres / +1_489 bytes gzip (217_394 / 59_649; teto 219_600 /
  60_300, justificado na catraca).
- Testes: `gameplay.test.ts` (patrulha vai/volta/vira e para, mochila com o painel e o
  recomeçar, guardar pelo localStorage e sem storage, fases com troca adiada, limpeza, pontos que
  continuam, menu/recomeçar na fase 1, fábrica sem gancho duplicado), `lote12Examples.test.ts`
  (drift, round-trip e partida com three de verdade das duas: fase 2, vitória com recorde,
  guarda que persegue e derrota; o .glb do Molda trocando a animação por estado),
  `blockAudit` (148 blocos), `schema.test` (117 statements), `exampleProgression.test.ts`
  (as seções do Avançado, a Arena como 1ª a usar fases/mochila/progresso).

## "Trazer da equipe" (Pensa em equipe, 14/10/2026)

Quem PROGRAMA um plano do Pensa em equipe traz para o jogo as artes que as colegas entregaram nas
missões do plano (Pinta e Molda). Especificação: `docs/plans/2026-10-16-pensa-reestruturacao-spec.md`.

- **Adapter de host `teamLibrary?: StudioTeamLibraryAdapter`** (`studio/team-library.ts`, molde do
  `pintaLibrary`: contexto + Provider + prop em `types.ts`/`StudioCore`; tipos ESPELHO, exportados no
  index). `list()` devolve `{id, assetId?, name, kind ('drawing'|'model'|'texture'|'sky'), byName,
  missionTitle, thumbDataUrl}`; `import(id, {acceptedReview?})` devolve `{tool: 'pinta', result}` ou
  `{tool: 'molda', result}` com o MESMO resultado do "Trazer do Pinta"/"Trazer do Molda" (inclusive o
  `needs-review`). ⚠️ **NÃO é latchado** (o único dos adapters): o host só descobre a equipe DEPOIS de
  abrir o jogo, e o botão aparece quando ele passa o adapter. O host mantém a referência estável.
- **Botão "👥 Trazer da equipe"** nas abas Imagens e Modelos 3D (`onOpenTeam`, só com o adapter) →
  **`TeamImportDialog`** (busca por arte/missão/quem fez, tipo + "Feita por X" + "Missão: Y", gate 3D
  de modelo e céu pela mesma régua do Molda, consentimento do `needs-review`, guarda de import que
  termina com outro jogo aberto). Cartão já no jogo = "✓ no projeto" + **"Trazer de novo"** (a colega
  pode ter mudado a arte: atualiza no lugar, mesmo nome, e avisa no `role="status"`).
- ⭐ **Um "adicionar ao projeto" só para as três janelas**: `components/assets/addCreationToProject.ts`
  (`addPintaCreationToProject`/`addMoldaCreationToProject`): `libId personal:<id>` + `libOrigin`, nome
  único pelo estado ATUAL do store, e a criação que já está no jogo é ATUALIZADA (`updateAssetImage`)
  em vez de duplicada. `PintaImportDialog` e `MoldaImportDialog` passaram a usá-lo (o Pinta mantém só a
  guarda do "Atualizar vetor"). Mexeu no adicionar? É aqui, e vale para as três.
- ⚠️ A arte da colega entra com `libOrigin` da ferramenta dela: com o Pinta/Molda do perfil, o
  "✏️ Editar" aparece e abre a ferramenta num id que não está na galeria DESTE perfil (o recado de
  "sumiu" de lá). Aceito nesta fase.
- Copy: `teamImport.*` (pt-BR e en). A tela diz "fez"/"terminou", não "entregar"/"entrega". Até
  21/10/2026 o guarda `copy-vocabulario` do Kids reprovava "entrega" e varria o `studio/src`; desde a
  unificação da linguagem ele só confere os rótulos antigos de navegação e envio, nos dois apps e no
  member-shell, e não lê mais este pacote.
- Testes: `components/assets/TeamImportDialog.test.tsx` (botão com e sem adapter, lista, desenho pelo
  caminho do Pinta com animações, "Trazer de novo" no lugar, gate 3D, textura e modelo pelo caminho do
  Molda, consentimento, not-found, lista que falha/vazia, import atrasado com outro jogo, colisão de
  nome na instância, réguas puras).

## Biblioteca pessoal "Meus desenhos" (ponte Pinta → Estúdio, 07/2026)

`src/asset-library/personal.ts` (subpath **`@sistemazero/studio/personal-assets`**) — o Studio é o
DONO do formato/limites/normalização; o Pinta só conhece o callback `sendToStudio` do host, e o
host (community-kids `pinta-client.tsx`) liga os dois via o subpath (zero import pinta↔studio).
Store idb-keyval PRÓPRIA `sistema-zero-personal-assets-<ns>` (um DB por PERFIL), registros
`asset:<id>` com **UPSERT por id** (reenviar o mesmo desenho atualiza, não duplica). API:
`listPersonalAssets` / `savePersonalAsset` (**fail-soft `{ok:false}`** — quota/ambiente sem IDB
nunca derruba o editor; valida `isValidAssetDataUrl` + `normalizeAssetName` do `#core`, dedup de
nome por sufixo contra OUTROS ids, `PERSONAL_ASSET_LIMITS = {maxCount:128, maxTotalChars:24M}`) /
`removePersonalAsset` / `set`/`getPersonalAssetsNamespace`. **`setStudioStorageNamespace(ns)`
virou wrapper** que seta os DOIS namespaces (persistência de projetos + biblioteca pessoal) — 
nenhum host muda. O `AssetsPanel` ganhou a seção **"Meus desenhos"** entre "No projeto" e
"Biblioteca": carrega ao ABRIR o painel, **só renderiza com namespace ≠ `''`** (some na aula e no
adulto — deliberado), "Adicionar ao projeto" copia via `addAsset` com `uniqueName`
(`libId: personal:<id>`), "Excluir" é otimista/best-effort; estado vazio orienta "Desenhe no
Pinta…". Testes em `src/asset-library/personal.test.ts` (mock idb FUNCIONAL Map-por-DB).

### Editar o desenho + ele se atualizar sozinho nos jogos (mão DUPLA, 08/2026)

A ponte deixou de ser mão única. Duas peças:

**1. Botão "Editar"** — prop de host nova **`onEditDrawing?: (drawingId) => void`**
(`studio/types.ts` → latch no `StudioCore` → contexto `studio/edit-drawing.ts`, molde exato do
`onCloudSync`). O `AssetsPanel` mostra `✏️ Editar` em "Meus desenhos" E `✏️ editar desenho` no card
de "No projeto" (⚠️ a exigência "o desenho ainda existe na biblioteca" foi REVOGADA em 06/09/2026: o
botão repara o registro no clique, ver §"✏️ Editar de verdade"). Sem a prop, nenhum botão: aula e admin
seguem intocados. O host (kids) abre `/pinta?desenho=<id>` em aba nova.

**2. Sincronia de volta** — `src/asset-library/personalSync.ts`
(`syncDrawingsIntoProjects(storeApi)`), disparada pelo `DrawingSyncWatcher` (montado no `Shell`, no
`focus`/`visibilitychange`) e ao abrir a janela dos materiais. Alcança **TODOS os jogos da criança**
(decisão dela), não só o aberto:

- **Portão barato:** marcador `localStorage sz:desenhos-alterados:<ns>` (escrito por
  `savePersonalAsset`/`removePersonalAsset`) × relógio em memória da aba. Igual ⇒ sai sem tocar no
  IndexedDB. `localStorage` (e não BroadcastChannel) pelo MESMO motivo do `blockClipboard`: precisa
  sobreviver à aba fechada e ser lido sob demanda. A chave leva o namespace — irmão não dispara
  sincronia do irmão.
- **Projeto ABERTO** vai pela store (`updateAssetImage`, ação NOVA no `projectStore`); os demais pela
  partição de assets (`loadProjectAssetsById`/`persistProjectAssets`, par novo em `persistence.ts` —
  ⚠️ o persist esquece o id no `lastPersistedAssetsRef`, senão o dirty-check por referência mentiria).
- **Bytes iguais são no-op; divergência usa revisão.** `ProjectAsset.libRevision` guarda a revisão
  de `PersonalAsset.updatedAt` cujos bytes entraram no jogo. No restauro,
  `reconcileDrawingsFromRestoredProject` só substitui o lado comprovadamente mais velho; se um asset
  legado diverge sem carimbo, preserva os dois (a versão restaurada vira outro desenho pessoal e o
  projeto é religado). Isso impede tanto reverter o jogo novo com biblioteca velha quanto apagar
  silenciosamente uma edição pessoal mais nova. Assets antigos continuam aceitos pelo sanitizer.
- ⚠️ **`updateAssetImage` NUNCA toca em `name`/`id`/`libId`/`source`** — os blocos referenciam o asset
  PELO NOME (`FieldAssetPicker` serializa a string). Metadados: o desenho novo traz os dele → valem
  os dele; não traz e a geometria é a mesma → preserva o do projeto (peças/mapa do `TileConfigDialog`
  não existem no Pinta); geometria MUDOU → descarta (índices inválidos).
- **Silenciosa no sucesso** (decisão dela), **nunca na recusa**: cota estourada vai para
  `takeDrawingSyncFailures()` e a janela dos materiais mostra ao abrir.
- Preview, miniaturas de bloco e export reagem sozinhos (identidade nova de `project.assets`).

Testes: `personalSync.test.ts` + `components/assets/AssetsPanelEditDrawing.test.tsx`. O playground
liga a feature (`setPersonalAssetsNamespace('playground')` + `onEditDrawing`) — QA em navegador real
feito: jogo aberto, jogo FECHADO, preview e as duas miniaturas.

### "✏️ Editar de verdade", para o Pinta E o Molda (06/09/2026)

Relato dela: "sumiu o Editar do asset que está no projeto". Causas: (1) o botão grande morava em
"Meus desenhos", que MORRE com o `pintaLibrary`, sobrando um link de 10px no card; (2) o card exigia
o registro na biblioteca pessoal (`editableDrawingIds`), e ela é LOCAL por aparelho: um jogo que
desce da nuvem chega com `libId: personal:<id>` e sem registro, e o botão sumia para sempre; (3) o
Molda não tinha nada (nem botão em "Modelos 3D", nem sincronia de volta). Desenho:
- **`ProjectAsset.libOrigin?: 'pinta' | 'molda'`** (`core/project.ts`, saneado junto do `libId`;
  gravado por `PintaImportDialog`, `MoldaImportDialog` e `addFromPersonal`). Legado sem o campo:
  `creationOriginOf` (`components/assets/creationOrigin.ts`) decide NESTA ordem: `libOrigin` →
  `origin` do registro pessoal → catálogos (`pintaLibrary.list()` / `moldaLibrary.list()`) →
  registro pessoal de IMAGEM sem `origin` (o Pinta antigo não gravava o campo) → só o `kind` 3D cai
  em Molda. **Imagem sem evidência nenhuma fica SEM botão** (pode ser textura do Molda; nunca
  presumimos Pinta). A textura do Molda abre o MOLDA, nunca o Pinta.
- ⭐ **`catalogsComplete`**: o card só mostra "Não sei de onde veio este desenho. Traga ele de novo
  pelo Pinta ou pelo Molda." (`text-xs text-sz-warn`) quando os DOIS adapters existem E as duas
  listas resolveram e nenhuma conhece o id. Sem biblioteca (bloco de aula, admin) ou com um `list()`
  rejeitado (vira `console.warn('[estudio] catálogo indisponível', cause)`) o card fica só sem botão:
  "não consultei" e "consultei e ninguém conhece" são respostas diferentes, e a primeira não pode
  pedir reimportação.
- ⭐ **`libOrigin` só é PERSISTIDO com evidência e com namespace pessoal** (`evidencedOriginOf`:
  registro pessoal ou catálogo). O palpite pelo `kind` 3D serve ao botão, nunca ao projeto; e num
  embed sem namespace (`getPersonalAssetsNamespace() === ''`) o efeito nem roda. Antes, abrir o
  painel sujava o projeto (autosave + subida para a nuvem) só de olhar.
- **Prop de host `onEditCreation?: (creationId) => void`** (`studio/edit-creation.ts`, gêmeo do
  `onEditDrawing`; latch no `StudioCore`). O kids só passa com posse do Molda.
- **`EditInOriginButton`** (`aria-label` "Editar <nome> no Pinta|Molda", alvo `min-h-11` = 44px, a
  régua do host kids) no card de "No projeto" E no de "Modelos 3D", sempre que `libId` é
  `personal:*` e o callback da origem existe. ⭐ NÃO exige o registro pessoal e **ABRE PRIMEIRO, de
  forma SÍNCRONA no clique**: `target.open(id)` faz `window.open` no host, e o WebKit/iOS bloqueia
  popup aberto depois de um `await` (o botão ficava morto no iPad). O reparo da biblioteca
  (`repairPersonalRecord`: `savePersonalAsset` a partir dos bytes do projeto, com
  `kind`/`origin`/`originalFileName` e `updatedAt = libRevision`) roda em SEGUNDO PLANO; sem ele a
  guarda `getPersonalAsset` do `resyncToStudio` do host recusaria a volta, então a falha do reparo
  não impede abrir, mas aparece no `role="alert"` dizendo que o jogo não vai se atualizar sozinho
  até dar certo. O efeito de carga tem `.catch` (a rejeição era muda).
- **`removePersonalAsset(id, { namespace })`** espelha `getPersonalAsset`: o painel passa o
  `personalNamespace` capturado no render (era a única operação da biblioteca presa ao singleton).
- **`personalSync` com 3D**: `drawingNeedsSync` aceita `model3d`/`environment3d`, recusa tipo cruzado
  e recusa ORIGEM cruzada (`drawing.origin` e `asset.libOrigin` presentes e diferentes);
  `mergeDrawingIntoAsset` (jogo FECHADO) valida os bytes pelo MESMO `isValidAssetDataUrl(dataUrl,
  kind, originalFileName)` do `updateAssetImage` e devolve `null` na recusa, que entra em
  `pendingFailures` nomeando o jogo. Antes gravava bytes que o load descartaria em silêncio: a
  biblioteca valida imagem SEM `kind`, então um registro `image` com `data:audio/` passa por ela.
  `mergeDrawingIntoAsset` e `updateAssetImage` levam o `originalFileName` (sem ele o load DESCARTA o
  asset 3D); `reconcileDrawingsFromRestoredProject` adota cópias 3D com `kind`/`origin`/
  `originalFileName` e devolve só `{ projectChanged }` (o `adopted`, que era sempre 0, e a compat
  `adoptDrawingsFromRestoredProject` saíram).
- A volta do Molda é do pacote dele (`useStudioResync` + `MoldaHostAdapter.resyncToStudio`, ver
  `packages/molda/CLAUDE.md`); o host regrava a biblioteca com `origin: 'molda'` e esta sincronia faz
  o resto.

Testes: `AssetsPanelEditDrawing.test.tsx` (com `pintaLibrary`, abertura síncrona, reparo em segundo
plano e a falha dele, textura → Molda, legado por registro, catálogos incompletos × ambíguos,
persistência só com evidência e namespace, card 3D, sem callback do Molda),
`creationOrigin.test.ts` (a ordem da régua), `personalSync.test.ts` §3D + bytes inválidos + origem
cruzada, `personal.test.ts` (remoção por namespace), `projectAssets.test.ts` (sanitize do
`libOrigin`) e os dois `*ImportDialog.test.tsx`.

### "Trazer do Pinta" — fluxo PULL (08/2026, substitui a seção "Meus desenhos")

A dona rejeitou a lista "Meus desenhos" (enorme, sem busca, sem saber o que já foi trazido). O
fluxo virou PULL: prop de host **`pintaLibrary?: StudioPintaLibraryAdapter`** (`studio/types.ts` →
latch no `StudioCore` → contexto `studio/pinta-library.ts`, molde exato do `onEditDrawing`; tipos
ESPELHO — o Studio segue sem importar o pinta). Com ela presente, o `AssetsPanel` ganha o botão
**"🎨 Trazer do Pinta"** na barra (a barra renderiza com `allowUpload || pintaLibrary`; os uploads
seguem gated por `allowUpload`) e **a seção "Meus desenhos" some** — o fallback (perfil sem posse
do Pinta → host não passa o adapter) mantém a lista antiga. ⚠️ O EFEITO de carga/sincronia do
painel fica vivo nos dois casos (alimenta o auto-update e o `editableDrawingIds`).

- **`PintaImportDialog`** (modal ANINHADA, precedente TileConfigDialog): busca
  (`filterPintaDrawings` puro + `core/searchText.ts normalizeSearchText`, extraída do KitGallery),
  grade de cards (miniatura ou emoji do papel, selo do tipo, selo `jogo: <nome>`), selo
  **"✓ no projeto"** derivado do `libId personal:<id>` dos assets do projeto; adicionar chama
  `adapter.import(id)` → `addAsset` (clone do addFromPersonal; `uniqueAssetName` compartilhado em
  `components/assets/assetNames.ts`); a modal FICA aberta (multi-import). ⚠️ Card já no projeto
  mostra **SÓ o selinho, sem botão** (decisão da dona — o "Adicionar de novo" com sufixo `-2`
  existiu por um dia e foi cortado: trazer a mesma arte duas vezes não é caso de uso da criança).
  Erro `code: 'not-found'` remove o card.
- **O import do host grava em personal-assets ANTES de devolver** — é o que preserva a mão-dupla
  (guard `getPersonalAsset` do resync) e o botão editar. O Studio usa o `name` DEVOLVIDO (o upsert
  pode sufixar).
- **Lado Pinta**: subpath `@sistemazero/pinta/studio-library` (`listGalleryForStudio` +
  `exportAssetForStudio`); o foguete "Usar no Estúdio" agora só aparece em desenho com
  `projectRef` (missão do Pensa) — ver o CLAUDE.md do pinta.
- ⚠️ **Fix no `Modal` (#ui) que a modal aninhada expôs:** o `cancel` do dialog DE CIMA borbulha
  pela árvore REACT (portal propaga pelo componente, não pelo DOM) e fechava OS DOIS — o
  `onCancel` agora ignora `e.target !== e.currentTarget` (valia também para o TileConfigDialog).

Testes: `components/assets/PintaImportDialog.test.tsx` (⚠️ fixtures com nomes que NÃO colidem com
o starter pack — `heroi` da ASSET_LIBRARY quebra `getByText`). QA browser no playground (:5173,
fake `pintaLibraryDemo` no App.tsx que grava de verdade na biblioteca): busca com acento, import,
selo ✓, sufixo -2, Esc fecha só a de cima, "✏️ editar desenho" aparece após o import.

**Full review (02/08) — 4 correções, todas com teste:**
1. ⭐ **Jogo aberto NO MEIO da varredura perdia a atualização.** O id do projeto aberto era capturado
   UMA vez, antes do laço; a varredura roda no foco da aba, que é exatamente quando a criança clica
   num jogo. Abrir P depois do passo 1 fazia a varredura gravar a partição de P por fora — e o
   autosave do editor (com a cópia VELHA em memória) desfazia, em silêncio. Fix: reler
   `storeApi.getState().project?.id` a CADA volta + repetir o passo do projeto aberto no FIM.
2. **Jogo fechado podia estourar a cota.** O caminho do disco não checava
   `maxAssetsTotalChars`; passar do teto faz o `sanitizeProjectAssets` do LOAD **descartar** imagens
   — o jogo abriria com arte faltando, sem aviso. Fix: mesmo orçamento da store, e a recusa entra no
   `pendingFailures` nomeando o jogo.
3. **Duas varreduras no mesmo evento** (painel aberto = observador de foco + painel): `inFlight`
   compartilha a promessa.
4. `EMPTY_RESULT` era uma constante compartilhada com um array mutável → virou `emptyResult()`.

**Metadados de spritesheet/tileset (Pinta→Estúdio, 07/2026 — seletor por nome):** o `ProjectAsset`
ganhou `sprite?: {frameW,frameH,animations:{name,from,to,fps,loop}[]}` e `tileset?: {tileSize,solid:
number[]}` (os índices `from/to` da animação são os MESMOS que o runtime do Jogo 2D usa — o Pinta
empacota 1 linha/animação). Fonte da verdade do FORMATO = `core/project.ts` (`sanitizeSpriteMeta`/
`sanitizeTilesetMeta`, exportados): metadado inválido é DESCARTADO sem derrubar o asset, tetos
próprios por campo (32 animações / 64 sólidos), NÃO conta na cota de `dataUrl` nem vai ao
`assetManifest` do preview (é só de editor). O metadado viaja Pinta→ponte (`PintaExportedAsset.sprite/
tileset`)→`PersonalAsset`→`ProjectAsset` (`addAsset`/`NewAssetInput` + `AssetsPanel.addFromPersonal`),
todos reusando os sanitizers do `#core`. **Bloco "Animar sprite" (`sz_g2d_animate_sprite`)** ganhou o
campo **`ANIM` (`field_animation_picker`)**: lista as animações da folha pelo NOME (resolve SHEET→bloco
"Carregar folha"→IMAGE→`asset.sprite.animations`) e, ao escolher, PREENCHE os soquetes FROM/TO/FPS (só
shadow `sz_val_number`). ⚠️ É campo de EXIBIÇÃO **não-serializável** — `SERIALIZABLE=false` NÃO basta
(o Blockly 12 serializa campo EDITÁVEL mesmo assim, só avisa); a trava real é `override isSerializable()
→ false`. Assim IR/round-trip/parser/allowlist ficam INTOCADOS (FROM/TO/FPS são a fonte da verdade;
nenhum tipo de bloco novo). **Bloco "Criar mapa de tiles"** trocou o campo `SOLID` p/
**`field_solid_tiles_picker`** (continua string `"0 1 2"` — serialização idêntica a `field_input`; só
grade visual + "Sólidos do Pinta"). O `FieldAssetPicker.applySuggestedSize` AUTO-PREENCHE W/H (sugestão
frame-aware: folha com `sprite` sugere o QUADRO, nunca a folha inteira), FW/FH (valor EXATO de
`sprite` — garante que os índices batem no runtime) e TILE (de `tileset`). ⭐⭐ **Desde 31/08 a
escrita é ALLOWLIST e NUNCA vence a criança** (`SUGGESTIBLE_SOCKET_DEFAULTS` no próprio campo): só
soquete no default de FÁBRICA da paleta — ou na sugestão do asset ANTERIOR do campo — recebe valor,
decidido por PAR tudo-ou-nada. Motivo: a escrita antiga gravava o tamanho da FOLHA (128×32) por cima
do 54×54 digitado no "Criar sprite", e a guarda `isShadow()` não protegia nada — editar sombra NÃO
materializa (Blockly 12) e a Ponte re-sombreia literais no load; a régua é o VALOR, não a
shadow-ness. Exceção deliberada: TILE sobrescreve SEMPRE (tileSize divergente quebra a grade
inteira). `sz_w3d_totem_image`/`sz_g3k_part` (W/H em unidades de MUNDO) estão no
`SUGGESTION_OPT_OUT` — a sugestão em pixels ali era bug latente e PAROU. Drift bidirecional em
`blockly/fields/__tests__/applySuggestedSize.test.ts` (mapa × sombras reais da toolbox; todo bloco
com seletor de imagem + soquete de tamanho no mapa OU no opt-out). Sem metadado (upload/
projeto antigo) → fallback manual. Ambos os campos registrados em `setup.ts` ANTES dos blocos da
extensão. game-2d bump `0.19.0→0.20.0` (tile picker); o manifest atual está em **`2.1.0`** (`src/official-extensions/game-2d/manifest.ts`). Testes: `core/assetMeta.test.ts`, `blockly/fields/__tests__/
FieldAnimationPicker.test.ts` (resolveAnimations/resolveTileset + ANIM não-serializado). **😈 Inimigos (v0.22):** grupos de inimigos por `field_sprite_picker` "inimigo" + comportamentos (perseguir/patrulhar/etc.) em `blocks.ts`. **🎨 Desenho — sprite por código (v0.23):** figura nomeada desenhada em código (`g2d:defineShape` + `paint_*`/Canvas no `runtime.ts`, exemplos em `examples.ts`) vira skin custom do sprite.
**Mostrar a borda da tela (v0.54.0, 01/08):** bloco `sz_g2d_stage_border` em ✨ Aparência
("Mostrar a borda da tela, cor ⟨⟩ espessura ⟨4⟩", `start-only-command`), na família de tornar
visível o invisível (caixa de colisão / FPS): moldura em volta do palco p/ ENSINAR onde começa e
termina a área do jogo. ⭐ A borda vai no **ELEMENTO** (`c.style.border` no runtime
`showStageBorder`), não desenhada por dentro: não gasta pixel do jogo, nada a apaga e custa zero por
quadro; o `box-sizing: border-box` (que `fitScreen`/`setupStage` já usavam justamente p/ isso)
mantém a moldura DENTRO da caixa — sem ele viria barra de rolagem e em tela cheia a borda cairia
fora da janela. Espessura capada em 40 (um `9999` digitado não engole o jogo). ⚠️ **Bloco
`start-only` tem um ponto a mais na cadeia que é fácil esquecer:** o tipo da IR precisa entrar em
**`START_ONLY_STATEMENT_TYPES`** (`ir/lifecycle.ts`) — sem isso o schema ACEITA o bloco aninhado num
evento/laço e o `blockContracts.test.ts` reprova ("preparações exclusivas de Ao iniciar"). Um bloco
NOVO também obriga a mexer em 3 contadores travados: `docDrift.test.ts` (`gameTwoDBlocks.length`) e
duas linhas do `docs/game-2d-audit-2026-07-20.md` (definições de bloco / visíveis / métodos públicos
da API). Teste: `__tests__/stageBorder.test.ts`.

**Sprite de grupo com NOME (v0.53.0, 01/08):** os dois blocos genéricos de criar no grupo
(`sz_g2d_spawn_in_group`/`_image_in_group`) ganharam o campo **`NAME` OPCIONAL** ("criar um sprite
**chamado** …"). Preenchido, a IR leva `varName?` e o gerador emite `const ⟨nome⟩ = SZGame2D.spawn(…)`
— o helper do runtime JÁ devolvia o sprite, então **nada mudou no motor**. É o que destrava ANIMAR um
sprite de grupo: encaixar "Animar sprite ⟨nome⟩" logo abaixo do criar, no mesmo trecho (⚠️ **ISTO MUDOU
em 08/2026, v0.63.0** — `setAnimation` passou a ter GUARDA DE TRANSIÇÃO: re-chamar com os MESMOS
argumentos não reinicia o tempo, então dentro do "a cada quadro" ela roda normalmente em vez de
congelar no 1º quadro. É mudança de comportamento num bloco JÁ enviado, e deliberada: o gk sempre
guardou assim e o comentário de lá chamava isso de "padrão g2d" — que o g2d não tinha. Efeito
colateral: não dá mais para reiniciar uma animação de LOOP re-chamando com os mesmos valores.). ⭐ Vazio ⇒ a chave NÃO entra na IR e a saída fica **byte-idêntica** à de antes
(projeto antigo intocado) — mesma régua do `shape` no `defineEnemyType`. As duas entradas em
`G2D_DECLARATION_FIELDS` (`ir/schema.ts`) dão de graça o símbolo, a recusa de nome repetido e o
ESCOPO (nome criado dentro de um temporizador vale só ali). Parser: `case 'spawn'` no
`tryMatchGame2DVarInit` (forma com `const`) convivendo com o caminho statement de sempre. Os blocos
entraram em `SPRITE_DECL_BLOCKS` (miniatura no seletor); ⚠️ `collectSprites` é GLOBAL (sem escopo),
então o nome aparece no seletor fora do trecho — usar lá é pego pela validação da IR. Testes:
`__tests__/spawnNamed.test.ts` (saída byte-idêntica sem nome, `const` com nome, parser das duas
formas, escopo e runtime: o nomeado É o mesmo objeto do grupo e cada um anima no próprio ritmo).
**"Pôr o sprite ⟨X⟩ no grupo ⟨G⟩" SAIU do backlog (v0.58.0, 05/08):** `sz_g2d_add_to_group` em
📦 Muitos (espelho do "Tirar do grupo"; runtime `addToGroup(grupo, sprite)` — dedup + teto
`MAX_GROUP`, mesma régua do spawn). Nasceu porque o Zappy sugeriu esse bloco sem ele existir.
**Falta ainda** (conversado com a usuária): animação por ESTADO no grupo (espelho do
`setEnemyStateAnimation`).

**Nadar e voar (v0.55.0, 01/08):** três jeitos NOVOS de o sprite se mover em 🕹️ Movimento, todos
`command` como o `platformer` e todos em `runtime/inputAndMotion.ts`. Antes deste lote a extensão tinha
plataforma, 4 direções, ponteiro e nave; **nadar não existia** e voar só existia como COMPORTAMENTO de
inimigo (`voador`/`voador-vertical` dentro do `updateEnemyType`), inacessível ao jogador.

- **`sz_g2d_fly_free`** "voar livre, velocidade ⟨3⟩" → `flyFree(sprite, speed)`: SEM gravidade, acelerando
  enquanto a tecla está apertada e PLANANDO ao soltar. O número digitado é a velocidade MÁXIMA (teto pelo
  módulo, `_clampSpeed`), mantendo o significado do campo igual ao dos vizinhos.
  ⚠️ **A INÉRCIA é a ÚNICA coisa que separa este bloco do `topDown`** — que também anda na diagonal (o
  rótulo dele diz "4 direções", mas o código trata os dois eixos e normaliza) e também não tem gravidade.
  A 1ª versão saiu com 0.35 de aceleração e 0.9 de planeio: arrancada em 3 quadros, virada em 6, deslize
  de 27px. A usuária testou e disse "não vi muita diferença prática" — estava certa, ninguém enxerga 3
  quadros. Retunado para **0.10 / 0.96** (medido com velocidade 3: topo em 0,17s, deslize de 72px por
  2,3s; ao inverter, cruza o zero e muda de direção em ~0,18s, chegando ao teto oposto em ~0,33s).
  Quem mexer nesses dois números precisa medir de novo; o teste
  "a INÉRCIA é o que separa do 4 direções" existe exatamente para isso.
- **`sz_g2d_flap`** "bater as asas, força ⟨8⟩" → `flap(sprite, ctx, force)`: clone honesto do
  `jumpOnGround` (`arcadeKits.ts`) **sem a exigência de estar no chão**. Gravidade do mundo, chão na
  borda visível (por isso leva `ctx`, como o `platformer`) e impulso na BORDA de ↑/W/Espaço **ou de um
  toque** — o mobile vem de graça. ⚠️ A borda é por SPRITE (`sprite._flapHeld`), não a variável de módulo
  do `jumpOnGround`: dois pássaros na mesma tela precisam bater as asas cada um no seu.
- **`sz_g2d_swim`** "nadar, velocidade ⟨2⟩" → `swim(sprite, speed)`: empuxo = `_worldGravityOr(0.6) *
  0.18` (afunda devagar parado, sobe segurando ↑) + arrasto 0.88 nos dois eixos + teto. ⭐ Com a
  gravidade do mundo em **0** o bicho fica BOIANDO — o `gravityConfigured` já distingue "0 declarado" de
  "nada declarado", então isso sai de graça e é coerente com o resto do motor.
- **Animação sem estado novo:** voar livre e nadar chamam `_leaveGroundMode(s)` (as duas linhas de
  `delete onGround/_groundedLastFrame` que o `topDown` já fazia, agora extraídas) — sem isso o
  `_resolveAnimState` classificaria um peixe nadando como **"caindo"**. Assim eles usam
  andando/vertical/parado, que já existem. O bater as asas mantém `onGround = false` de propósito:
  "pulando/caindo" é o certo ali. Migalha de velocidade vira 0 (`< 0.01`), senão "está se movendo?"
  ficaria verdadeiro para sempre e a animação nunca voltaria p/ "parado".
- Contadores: blocos **210 → 213**, API **209 → 212**, manifest **0.54.0 → 0.55.0**, mais as 4 linhas de
  inventário do `docs/game-2d-audit-2026-07-20.md`. Teste: `__tests__/swimAndFly.test.ts` (16).
- **Fora de escopo** (combinado com a usuária): estados de animação "nadando"/"voando" (mexeria no enum
  `G2D_ANIM_STATES`, nos 2 dropdowns de estado, na cadeia de fallback e no parser) e água como LUGAR do
  mapa (entrar na água e passar a nadar sozinho) — ela escolheu "o jeito do sprite o tempo todo".

**Full review do Jogo 2D (v0.55.1, 02/08):** o ponteiro passa a descontar a moldura do canvas ao
converter coordenadas CSS para o palco lógico; formas customizadas aninhadas restauram `_shapeW` e
`_shapeH` com pilha segura; e o reinício recompõe a descrição acessível base, permitindo anunciar a
mesma tela terminal novamente. O contrato do runtime agora valida tipos, ordem e nomes de parâmetros
contra `GameTwoDRuntimeApi`, além da lista de chaves. Os 17 exemplos grandes de Clear Code e Games 2D
moram em módulos individuais sob `examples/clearcode/` e `examples/gamesTwoD/`, com barrels compatíveis
e hashes de conteúdo preservados; seus quatro contratos repetidos de drift/fixpoint/round-trip ficam no
harness único `__tests__/exampleContractHarness.ts`.

**Remediação arquitetural do Jogo 2D (v0.55.4, 02/08):** `_overlapBroadPhase` consome `_hitboxOf`
(mesma geometria do teste exato); `pointerdown` só nasce no `_stageCanvas`; runtime e preview deduplicam
ids preservando a primeira ordem. `_resizeBacking` limita DPR 3, dimensão 8192 e 16.777.216 pixels;
tilemaps manuais limitam 1M caracteres, 512×512 células e 512 sólidos, com `warnOnce`. O player/preview
anunciam a carga lazy e a API principal é `renderProjectToPreviewDocAsync`. Os 31 exemplos têm metadados
editoriais; `KitGallery` mostra o percurso Pegue a moeda → Herói que anda → Mini plataforma → Sala com
paredes, além de busca/filtros e “Ver todos”. A paleta de 211 blocos permanece intacta por decisão explícita.

## Jogo 2D — inimigos COMBINÁVEIS + 18 comportamentos (v0.60.0, 07/08)

A subcategoria 😈 Inimigos tinha 6 comportamentos MUTUAMENTE EXCLUSIVOS num dropdown, e o
despacho era uma cadeia `if/else` sobre `config.behavior` dentro do laço de itens, com cada ramo
sobrescrevendo `vx`/`vy` por conta própria. "Patrulha E atirador" era impossível: para ter três
comportamentos a criança criava três TIPOS (3× gravidade, 3× atualizar, 3× desenhar, 3× derrotado).

- ⭐ **Domínio próprio**: os inimigos saíram do `runtime/arcadeKitsSpace.ts` (l.210-536, onde
  moravam por acidente histórico) para **`runtime/enemies.ts`**, com `_registerRuntimeDomain('enemies')`
  e o reset de `_enemyTypeCreates` junto (saiu do `'arcade-kits'` no `arcadeKitsGorillas.ts`).
- ⭐ **Tabela de EIXOS no lugar do if/else**: `ENEMY_BEHAVIORS` mapeia nome → `{x, y, flying, act,
  immortal, revive, boss, move}`. Por chamada de `updateEnemyType` (não por item) resolve-se
  `ownerX`/`ownerY`/`flying`/`acts`: **por eixo vale o ÚLTIMO da lista que o dirige** (é o que faz
  o "Somar" ter sempre efeito visível) e **as ações rodam todas**. Sem dono do X ⇒ `vx = 0`; sem
  dono do Y ⇒ voa? `vy = 0` : integra vy + `_resolveGravityGround` (o de sempre). Quem dirige os
  DOIS eixos recebe `(ownX, ownY)` e escreve só o que venceu — é isso que faz perseguidor+saltador
  perseguir no chão pulando.
- ⚠️ **A compat é quadro-a-quadro, não "parecida"**: os 6 ramos foram portados VERBATIM para
  funções, e a Etapa 1 rodou com a tabela contendo só os 6 antigos — `enemies.test.ts` (que assere
  posições e cadências EXATAS) e os playthroughs passaram **sem uma edição**. Faça o mesmo se
  mexer aqui: transcreva primeiro, só depois acrescente.
- `config.behaviors: string[]` é a fonte da verdade; **`config.behavior` continua sendo o valor de
  NASCENÇA e nunca é mutado** (o teste o assere no create). Nome desconhecido no ÍNDICE 0 da lista
  resolve como `patrulha` — era o `else` da cadeia antiga, e sem esse ramo o modo Código regrediria
  em silêncio para "parado".
- **`sz_g2d_enemy_add_behavior`** ("O tipo de inimigo ⟨X⟩ também é ⟨Y⟩",
  `placement: 'command'` de propósito: serve a ONDAS). Dedup **move para o fim** (somar de novo o
  que já está passa a mandar). Nome fora do enum é recusado na entrada com aviso 1×/tipo.
- **`sz_g2d_stomp_enemy`** ("Derrotar os inimigos do tipo ⟨X⟩ quando o sprite ⟨Y⟩ pular em cima,
  quique ⟨8⟩") — o pisar no Goomba, que só existia na gk (`stompKill`). Exige `isColliding` E estar
  caindo nele (invertido sob gravidade negativa via `_gravityPullsUp`). Marca `e.hp = 0` **e
  `e.dmg = 0`**: a morte segue sendo do `updateEnemyType` (partículas + "quando for derrotado" +
  aborto de geração num lugar só), e o dano zerado faz o `hurt_by_enemy` do MESMO quadro virar
  no-op de verdade (`damageSprite` sai cedo com `damage <= 0`) — sem isso o pulo certo virava castigo.
- **12 comportamentos novos** (6 → 18), todos determinísticos, **zero `Math.random` no caminho da
  posição**: parado, fugitivo, investida · rondador, mergulhador, teleporte, zigue-zague ·
  atirador-leque, bombardeiro, espinho (nunca morre), ressuscitador (fila `type._revives`, capada
  em 100), chefão (vida ×5 uma vez por inimigo via `s._boss`, `env.speed` à metade).
  `chefao` e `atirador-leque` compartilham a MESMA função de ação, e a montagem de `acts`
  **deduplica por função** — juntos disparam uma rajada só.
- Contadores por ação PRÓPRIOS (`_scd` atirador, `_lcd` leque, `_bcd` bomba, `_tcd` teleporte):
  somar dois atiradores não divide a cadência de nenhum.
- Params: **uma opção nova** no dropdown do "Ajustar no tipo de inimigo" (`voltar` →
  `reviveRate`, default 180). Acrescentar OPÇÃO a dropdown existente é o acréscimo seguro
  (projeto salvo mantém o valor e a saída) — mesmo precedente do `LAYER` da gk que ganhou `'frente'`.
- ⚠️ **Campo por-eixo, não por-comportamento**: `_dir` é a direção do eixo X e pertence a quem
  GANHOU o X; `_dirY` é a do Y. Como só o vencedor de cada eixo roda, dois donos do mesmo eixo
  nunca se atrapalham. O `voador-vertical` chegou a usar `_dir` (herança do código antigo, onde só
  um comportamento existia por vez) e isso fazia a patrulha VIRAR na horizontal toda vez que ele
  batia no limite de cima. Comportamento novo que guarde direção: escolha o campo pelo EIXO.
- Contadores travados que este lote mexeu: `docDrift` 219 → **221**, audit md (221 definições /
  219 visíveis / **220** métodos / **125** arquivos / **22** módulos), catraca de parâmetros
  751 → **829**, e a versão aqui. Testes: `__tests__/enemies.test.ts` foi de 26 para **83** casos.

### Full review dos inimigos (07/08, mesmo lote) — 8 correções

Review adversarial em 3 lentes logo depois de escrever a feature. Achados que viraram correção,
todos com teste de regressão em `enemies.test.ts` (`describe('combinações que já quebraram')`):

1. ⭐ **Espinho pisado virava enfeite para sempre.** `stompEnemyType` zera `e.dmg` contando que o
   inimigo morra no mesmo quadro; o espinho não morre, e nada devolvia o dano. O combo mais natural
   do mundo (plataforma + espinho + pisar) deixava o espinho inofensivo o jogo inteiro. A vida
   restaurada também voltava para `c.hp` em vez do teto do PRÓPRIO inimigo (chefão-espinho ficava
   3/15 na barra para sempre).
2. ⭐ **Perseguidor que só ganhou o X andava a passo de formiga.** O vetor era normalizado em 2D e
   só depois filtrado por eixo: com o alvo 250px acima e 10px ao lado, `vx` saía 0,12 px/quadro.
   Justo no combo-vitrine (perseguidor + saltador). Agora, com posse de UM eixo, a velocidade vale
   naquele eixo.
3. **Somar chefão CURAVA o inimigo** (o comentário jurava o contrário): `setHealth` grava hp E
   hpMax. Virou buff de teto que preserva o dano já levado.
4. **`parado` era um no-op ao ser somado**: não dirigia eixo nenhum, então nunca vencia. O rótulo
   promete "fica no lugar" e o inimigo continuava perseguindo. Agora dirige os dois eixos.
5. **Fugitivo/investida grudavam na CÂMERA**: o clamp usava o retângulo visível, que anda com a
   câmera, então um inimigo parado lá atrás era arrastado pelo mundo colado na borda. Agora só
   segura quem já estava dentro antes de andar (isso também curou o inimigo mais largo que a tela,
   que os dois ifs independentes empurravam para fora).
6. **Mergulhador travava em mergulho eterno** quando outro comportamento tomava o eixo Y: a saída
   do estado olha o `y`, que ele não movia. Agora só mergulha se for dono do Y.
7. **Nome herdado de `Object.prototype`** (`'toString'`, `'constructor'`) passava por comportamento
   válido, e no modo Código o inimigo ficava inerte em vez de cair no padrão. `hasOwnProperty`.
8. **Drift do dropdown**: a auditoria T6 só cobre "opção que não existe no enum". A direção
   perigosa (valor novo no enum esquecido no dropdown, que faz o `FieldDropdown` coagir para a 1ª
   opção e mudar o inimigo da criança sozinho) ganhou teste próprio no `docDrift`.

### Segundo full review, o mesmo dia — 9 correções + a fila de renascer

O primeiro review produziu MUITO código (as 8 correções, os 3 avisos, os renomes) que ninguém
tinha revisado. A segunda rodada mirou só nisso, e valeu:

1. ⭐ **O aviso de "ninguém os desenha" acusava quem estava certo.** O tipo de inimigo É um grupo e
   o seletor de **"Desenhar o grupo ordenado pela base"** o lista: num jogo visto de cima esse é o
   bloco CERTO (é o que faz o herói passar atrás do monstro). O `_drawn` só era marcado em
   `drawEnemyType`, então a criança via o aviso com a tela cheia de inimigos. Agora quem marca é o
   `drawGroup`/`drawGroupByY`, no ponto em que o desenho de fato acontece.
2. ⭐ **O buff do chefão RESSUSCITAVA um inimigo morto.** Sem guarda de `hp > 0`, um inimigo morto
   no quadro anterior (padrão de onda: solta depois do update) tinha o primeiro update dele já com
   vida 0, e o buff o trazia de volta com 12/15 antes da poda.
3. **`parado` derrubava quem voa**: chamava `_resolveGravityGround` sem consultar `flying`, então
   somar "parado" a um fantasma o fazia cair até o chão. O `env` passou a carregar `flying`.
4. **O clamp nunca segurava inimigo nascido EM CIMA da borda** (padrão de onda). A guarda "estava
   todo dentro" era permanente daquele lado; virou "estava ENCOSTANDO na tela", o que também curou
   o inimigo mais largo que a tela.
5. **O mergulhador escrevia `_dir` sem ser dono do X** — a mesma classe do bug do voador-vertical
   que a rodada 1 corrigiu, num arquivo que a rodada 1 mexeu. Somado a uma patrulha, virava a
   marcha dela sozinho no meio do caminho.
6. **Mergulho em curso que PERDE o eixo Y ficava preso**: a saída do estado olha o `y`, que ele não
   move mais. A guarda da rodada 1 cobria só a ENTRADA. Agora aborta.
7. **A janela dos avisos contradizia o próprio comentário.** Eram disparos num quadro FIXO (360);
   o comentário prometia tolerar a "fase 2". Viraram contadores de quadros SEGUIDOS que zeram
   sozinhos quando a criança liga a peça que faltava (desenho e alvo em 360; ajuste órfão em 1800).
8. **O aviso de alvo afirmava algo falso** ("então ele fica parado"): com patrulha + atirador o
   inimigo anda normalmente, só não atira. Se o Console mente uma vez, ela para de ler.
9. **O tooltip do "Ajustar" incluía `teleporte` na velocidade do tiro** e o mapa (corretamente) não:
   o aviso novo passaria a contradizer o tooltip na cara dela.

⭐ **A fila de renascer ganhou dono.** `type._revives` não era esvaziada por nada, e um tipo reusado
entre fases fazia os mortos da fase 1 nascerem nas coordenadas velhas. O gancho certo já existia e
é o gesto que a criança usa: **"Esvaziar o grupo"** (tooltip: "ex.: ao reiniciar a fase"), e o tipo
aparece naquele seletor porque É um grupo. Agora `clearGroup` zera a fila junto. No mesmo lugar, o
slot deixou de sumir em silêncio quando o grupo está no teto (`spawnEnemy` devolve null): ele fica
na fila e tenta no quadro seguinte.

⚠️ **A lição de teste que ficou**: nenhum teste de comportamento soltava mais de UM inimigo, então
todo estado por-inimigo (`_scd`, `_lcd`, `_ang`, `_tside`…) era indistinguível de estado por-TIPO —
trocar `s._ang` por `c._ang` passaria na suíte inteira. Entrou um `describe('dois inimigos do MESMO
tipo')`. Mesma classe: os comportamentos simétricos só eram exercidos para um lado (fugir para a
esquerda, virar na borda direita), então metade de cada `if` nunca rodava.

### Lote de pedagogia do mesmo review (07/08)

A revisão pela lente da criança pegou coisas que os testes nunca pegariam. Vale como molde:

- **Rótulo que descreve o estado ISOLADO mente no mundo combinável.** "atirador (fica no chão e
  atira no alvo)" era verdade sozinho (o fallback do eixo Y resolve o chão) e mentira somado a um
  voador. Regra nova: o rótulo diz só o que aquele comportamento ACRESCENTA.
- **A ordem da gaveta ENSINA a receita.** Os 12 blocos foram reordenados para os quatro primeiros
  serem criar, soltar, atualizar, desenhar: quem arrasta os primeiros que vê tem que ver inimigo
  na tela. O "também é" é tempero e não pode furar essa fila.
- **O dropdown de 18 é agrupado por família** (anda no chão, voa, o que faz) e travado contra o
  enum no `docDrift`. Blockly não tem separador em `FieldDropdown`, então a ordem e o parêntese
  são a única marcação possível; o maior dropdown da extensão (`sz_g2d_play_fx`, 27 opções) já
  resolvia assim.
- **Parêntese de dropdown diz para que SERVE, não de quem é.** O menu do "Ajustar" nomeava um
  comportamento por linha ("alcance do voo (voador)") enquanto o alcance serve a oito deles.
- **Nomes**: `investida`→`arrancada`, `fugitivo`→`medroso`, `ressuscitador`→`renascer` (valor E
  rótulo, para o modo Código não divergir do bloco). Face do combinar virou **"O tipo de inimigo
  ⟨X⟩ também é ⟨Y⟩"** (encaixa na frase do "Criar tipo … que é …" logo acima); a do pisar trocou
  "quique" por "(dando um pulinho de ⟨8⟩)".
- **3 avisos pedagógicos novos** em `_warnEnemySetupOnce`, no molde dos dois que já existiam
  (citam o bloco pela FACE, dizem onde pôr, disparam uma vez, com janela de graça de 360 quadros):
  atualizou e nunca desenhou; ajustou um valor que nenhum comportamento do tipo usa; comportamento
  que precisa de alvo com o campo "alvo:" vazio. ⚠️ A checagem do ajuste roda no UPDATE, não no
  `setEnemyTypeParam`: a ordem normal de montar é ajustar a cadência ANTES de juntar o atirador,
  então conferir na hora daria falso-positivo.
- ⚠️ **O que o `blockContracts.test.ts` NÃO cobre**: os `console.warn` do runtime são copy de
  produto (aparecem no Console da IDE, em português, escritos para criança) e nada vigia travessão
  neles.

## Full review do Reino Zero contra o jogo de referência (v0.74.0, 12/08)

A dona do produto disse o alvo com todas as letras: *"a ideia era criar um Super Mario com
as mesmas fases e mecânicas, porém com a aparência autoral"*. Isso muda a régua — "correto"
deixa de ser "não quebra" e passa a ser FIDELIDADE, com arte 100% vetorial e autoral.

### ⭐⭐ A raiz: a campanha carro-chefe não tinha UM teste que jogasse

`reinoZeroExample` aparecia em dois arquivos, os dois estáticos (`JSON.stringify(ir)
.toContain(...)` e uma auditoria de grade). **25 dos outros 32 exemplos do Jogo 2D já tinham
playthrough; justo o maior não tinha.** Quatro rodadas de conserto passaram por cima disso, e
os defeitos que ela achou JOGANDO eram todos invisíveis para a suíte. É a mesma lição já
catalogada aqui: *os testes asseriam que a bala NASCEU, nunca que ACERTOU*.

- `__tests__/examplePlaythroughHarness.ts` — o `exampleHarness` saiu de dentro do
  `examplePlaythrough.test.ts` e virou módulo, com leitura de `drawPixelText`/`drawPixelScore`.
- `__tests__/reinoZeroPlaythrough.test.ts` — 15 casos que JOGAM, todos aferindo resultado.
  ⭐ Foi a simulação que achou um bloco de prêmio **flutuando sobre o poço da 6-2**, bem no
  arco do pulo: o herói batia a cabeça e caía. Nenhuma auditoria via, porque nenhuma olhava
  ONDE prêmio e perigo ficam.
- ⚠️ **As duas guardas que existiam tinham buraco justo onde o trabalho acontecia.** O
  `templateGuard` listava 22 de 24 arquivos à mão (faltavam `enemies.ts`,
  `classicPlatformer.ts` e `worldSystems.ts`), e o `runtimeArchitecture` fixava 9 de 13
  domínios. As duas passaram a DERIVAR: arquivo e domínio novos entram sozinhos.
- `reinoZeroGeometry` parou de COPIAR a física e passou a lê-la da IR. Um teste que copia a
  premissa que deveria checar mede a si mesmo.

### Física: o pulo do gênero (`runtime/classicPlatformer.ts`)

- ⭐ **Impulso do pulo cresce com a velocidade horizontal.** Correr e pular ia exatamente tão
  longe quanto pular parado — a assinatura do gênero simplesmente não existia.
- Corrida 1,35× → **1,64×**; aceleração derivada do TETO (42 quadros até o topo) em vez de
  números fixos, que davam um herói duro; corrida acelera mais, além de ter teto maior.
- **Zero atrito no ar** (era 0,015, e comia o alcance no meio do voo).
- A altura variável saiu de "10 quadros de impulso extra + corte de 45%" para a **gravidade
  pesar mais na subida quando o botão é solto**, que é como o original faz.

### Casco: estava invertido

- ⭐⭐ Pisar devolvia um casco **já disparado**, e era a segunda pisada que o parava. Agora
  pisar recolhe, **encostar chuta** (no `hurtByEnemy`), casco andando **machuca** (o `dmg` era
  zerado para sempre) e o casco **cai** (só o eixo X era integrado: chutado de uma beirada ele
  flutuava e escapava até do recolhimento fora do mundo).
- `stompEnemyType` reposiciona pela **mesma caixa** que decide (a efetiva) — o conserto de
  d2b826eb trocou a régua da decisão e deixou o pouso na caixa crua.
- O recolhimento fora do mundo passou a valer para TODOS no laço do Atualizar: quem VOA nunca
  passava pelo `_enemyResolveGround` e ficava caindo para sempre, contando no grupo.

### Peça que a criança ATRAVESSA (papel `contact`, lado `inside`)

O contato de tile só nascia da RESOLUÇÃO de colisão, ou seja, só valia para sólido e
plataforma — **exatamente o oposto de moeda, lava e água**. Nasceu `_recordTileOverlaps`
(`worldTiles.ts`), varredura por sobreposição com a caixa efetiva, chamada no fim do
`collideTileMap`. Um papel só, e quem decide o significado é a criança comparando o índice.

### As 32 fases: de sorteio para planta escrita à mão

- ⭐⭐ As grades saíam de `seeded(level, index)` com blocos em colunas fixas deslocadas por
  resto de divisão. Agora são `LEVEL_PLANS`: 32 plantas em que alguém escolheu cada poço,
  cano, bloco e fileira de moeda.
- ⭐⭐ **O tema saiu do MUNDO e passou para o TIPO da fase** (superfície / subterrâneo /
  água / castelo). Era isso que fazia 1-1, 1-2, 1-3 e 1-4 dividirem o mesmo céu azul. São os
  MESMOS 8 temas de antes (4 tipos × duas metades), então a IR não cresceu.
- A ordem do desenho é a defesa: chão primeiro, e nada depois ocupa coluna de poço nem célula
  já escrita. A plataforma da etapa 3 APAGAVA prêmios (medido: 6 dos 9 nas etapas 3 dos mundos
  1, 4 e 7 sumiam, deixando UM prêmio na fase inteira).

### Power-up: era um no-op

`setHealth(lumi, 2)` punha hp = hpMax = 2, e o `changeHealth(+1)` do broto não tinha para onde
subir — pagava 1000 pontos, tocava o som e não fazia nada. Agora pequeno = 1, grande = 2,
levar dano **encolhe** em vez de matar, e a figura acompanha a VIDA (sem variável de estado
para dessincronizar).

### HUD e controles

- ⭐ **Uma tipografia só.** As telas usavam a fonte de pixel e o placar usava a proporcional.
  Como o "Escrever texto pixel" só aceita texto LITERAL e os números são variáveis, nasceu o
  irmão **`sz_g2d_draw_pixel_score`** (rótulo em cima, número embaixo). MUNDO e ETAPA viraram
  um campo só (`1-1`), e **VIDAS finalmente aparece** — existia só na variável.
- `PIXEL_GLYPHS` ganhou `/` `,` `(` `)` `+` e os **acentos** (vogais acentuadas sobem uma
  linha; a cedilha desce). A tela de título mostrava literalmente `1?2`.
- O pad de TOQUE alcança todos os helpers de movimento (`_dirHeld`/`_jumpHeld`): ele alimenta
  só a camada semântica e apenas dois helpers a liam. Para teclado os caminhos são
  equivalentes, então nada muda em jogo existente.
- `visibilitychange` no teclado clássico: são DUAS máquinas de estado paralelas, e a do núcleo
  já soltava as teclas ao esconder a aba. Esta só tinha o blur.

⚠️⚠️ **Crase crua pela 6ª vez neste repositório, e desta vez escrevendo o comentário sobre o
pad de toque.** O sintoma não foi erro claro: a suíte inteira PENDUROU (600s). Rodar o
`templateGuard` sozinho aponta o arquivo e a linha em meio segundo — é o primeiro comando
quando a suíte pendurar.

### As mecânicas que faltavam (mesmo lote)

- ⭐ **MASTRO de fim de fase.** Era um "portal" de 32px encostado no chão: chegar em cima ou
  embaixo dava o mesmo. Agora é um mastro de 9 tiles e a ALTURA do toque paga (×20), que é o
  gesto que fecha toda fase do jogo de referência.
- ⭐ **ESTRELA de invencibilidade**, solta pelo PRIMEIRO bloco de prêmio da fase (o segundo
  solta o cogumelo). Enquanto dura, o encostão DERROTA em vez de machucar — o único momento
  do jogo em que esbarrar é arma.
- ⭐ **PLANTA do cano**, em `voador-vertical` + modo de pisada `spiky`: sobe e desce na boca do
  PRIMEIRO cano e não aceita pisada. Não é o cano do meio de propósito — aquele é o do atalho,
  e uma planta ali transformaria a passagem secreta numa armadilha.
- O voador deixou de ser a **única** posição de inimigo escrita na mão (`x: 520` fixo), furando
  o `firmSpotNear` que existe para nada nascer sobre poço nem dentro de tijolo.
- ⚠️ **Dois `if` seguidos não são if/senão.** O primeiro ramo baixava o contador do prêmio e o
  segundo passava a valer no MESMO toque: uma cabeçada soltava estrela E cogumelo (medido:
  2200 pontos de uma vez). Virou `else` aninhado.
- ⚠️ **Armadilha de sonda:** um inimigo criado pelo "criar no grupo" nasce SEM vida, então o
  "Mudar a vida" não tem o que zerar. Teste de derrota precisa do inimigo que a FASE solta.
  E "voltou para perto do nascedouro" só distingue vivo de morto se o herói tiver SAÍDO de lá
  antes — ele nasce em x=32.

⚠️ **O que segue fora, registrado de propósito:** barra de fogo (precisaria de um comportamento
de rotação em torno de um ponto, que não existe na tabela) e bola de fogo (o terceiro estado de
poder). E o power-up muda a figura e o aguento, **não o TAMANHO** do herói: mexer na caixa
exigiria revalidar a geometria das 32 fases.

## Full review da REMEDIAÇÃO do Reino Zero (v0.76.0 → 0.77.0, 13/08)

Rodada logo depois do lote de 13/08 (`15106f15` + os 4 commits do branch), que reescreveu ~1800 das
2710 linhas de `reinoZero.ts` e mexeu em seis módulos de runtime para fechar o review de 12/08. O
`verification-report` daquela remediação já estava em PASS — e é exatamente por isso que esta rodada
existe: **correção de review é código novo e merece review**, lição que este arquivo já registrou
duas vezes. Baseline 1524/0.

Três lentes adversariais (runtime · cadeia bloco/IR · pedagogia) + leitura própria. A do runtime e a
da cadeia **convergiram sozinhas** no mesmo defeito do filtro de contato, o que é o sinal mais forte
que uma rodada pode dar.

### Os defeitos de motor

0. ⭐⭐ **O lado "dentro" do "Para cada tile" NÃO filtrava: era idêntico a "qualquer".** A régua do
   runtime era uma cadeia à mão com head/feet/left/right, e `'inside'` — o lado que ESTE lote criou
   junto da peça "atravessa e avisa" — caía no `else` que desliga o filtro. Medido: numa cena com
   chão sólido e uma moeda, `inside` devolvia os dois contatos. O gesto que o próprio manual ensina
   (trocar o tile do contato por −1 para coletar) **apagaria o chão sob os pés**. O Reino Zero
   escapava por acidente, porque cada ramo dele confere o índice antes de agir.
   ⚠️ O único teste do lado `inside` montava uma cena onde não existia contato de outro lado: um
   vácuo, que passa idêntico com o filtro quebrado. Fix: a régua saiu da lista (`TILE_CONTACT_SIDES`,
   espelho de `classicContracts.ts`) e ganhou drift; o teste ganhou o par que FALHA.
1. ⭐⭐ **`z` e ESPAÇO viraram PULO em todo jogo de plataforma que já existia.** Para o pad de toque
   alcançar os helpers antigos, o lote os fez ler a camada semântica — e eles herdaram junto o mapa
   de TECLAS dela. O comentário do lote afirma o contrário ("para teclado os dois caminhos são
   equivalentes"), e isso vale só para DIREÇÃO: setas e WASD alimentam os dois mapas, `z`/ESPAÇO só o
   novo. O exemplo oficial "Herói que anda" usa ESPAÇO para atirar, então cada tiro lançava o herói
   no ar. É a regra de 02/08 sendo violada em silêncio. Fix: `_actionDownByTouch` — o pad entra pelo
   DEDO, nunca pelo teclado dele.
2. ⭐⭐ **Chutar um casco parado COBRAVA VIDA no quadro seguinte.** O casco anda 5 px/quadro e o herói
   corre quase isso (na 2ª jornada do Reino Zero, 4,92: fuga de 0,08 px por quadro), então a
   sobreposição do PRÓPRIO chute durava vários quadros e caía no dano. O gesto que o modo existe para
   criar virava castigo. ⚠️ O teste chamava `hurtByEnemy` **duas vezes seguidas**, sem um quadro no
   meio: ele CONSAGRAVA o defeito. Fix: o casco não cobra de quem o chutou enquanto os dois ainda
   estiverem encostados, e o teste passou a rodar quadro a quadro.

### Os defeitos do exemplo

1. ⭐⭐ **Morrer SEM zerar a vida devolvia o herói GRANDE.** O renascimento somava `+2` e tirava `1`
   contando partir do zero, mas o `changeHealth` **satura no teto** (`runtime/utilities.ts:91`) e o
   teto do herói é 3. Só uma das TRÊS causas de morte passa pelo zero: o tempo acabando e a queda
   para fora do mundo entram no mesmo ramo com a vida ainda cheia, então `1 → 3 → 2`. Morrer de
   tempo sendo pequeno chegava a devolvê-lo **maior** do que ele estava. Fix: zerar antes de repor
   (`-99` e depois `+1`), correto nas três causas.
   ⚠️ **Por que passou:** o teste que existia chama-se "o poder ENCOLHE ao levar dano em vez de
   matar, **e some ao renascer**" e nunca mata ninguém — a segunda metade do título não era
   verificada. E o teste de cair no buraco olhava posição e câmera, nunca a vida.
2. ⭐⭐ **Com a estrela, encostar num ESPINHO rendia 200 pontos POR QUADRO e não matava.** O
   comportamento `espinho` é imortal de propósito (`runtime/enemies.ts:1010`, curado em `:1396`
   antes da poda), então o "Mudar a vida em -99" da estrela era desfeito no update seguinte; e o
   `overlapSpriteGroup` **não tem trava** (`runtime/arcadeKitsSpace.ts:192`), então dispara todo
   quadro. Parar em cima de um espinho valia até 120.000 pontos e o bicho seguia vivo — o oposto da
   promessa da estrela justo no inimigo que ela existe para resolver. Fix: **tirar do grupo** em vez
   de mudar a vida (a vista encaminha para o tipo que contém o sprite), que vale para quem morre e
   para quem não morre.
   ⚠️ O teste da estrela usava a BRASA, que é mortal. Comportamento imortal nunca foi exercido ali.
3. ⭐ **A estrela não cobria a barra de fogo nem o tiro do guardião.** No original ela cobre tudo
   menos poço, lava e tempo — e a lava aqui já ficava (corretamente) de fora. Os dois caminhos de
   dano do castelo é que passavam por cima da invencibilidade, que é onde ela mais importa.
4. ⭐ **O casco parado não caía, e a rede da BUG-004 PROTEGIA o defeito.** `updateEnemyType` pula
   qualquer casco vivo (`enemies.ts:1342`) e o `updateEnemyShells` pulava os parados: nada integrava
   a queda. O comentário do próprio runtime prometia "⭐ O casco CAI", e isso só valia enquanto ele
   andava — pisar num casco no ar o deixava pendurado para sempre. ⚠️ A regressão escrita em 12/08
   afirmava "casco parado por 60 quadros: `y` constante", com o casco **no chão**, onde `y` constante
   é o certo. Virou contrato para todo lugar. Fix: o atualizador especializado passou a integrar o
   `vy` do casco parado também, e o teste ganhou o par POSITIVO (pisado no ar, tem que pousar).
   ⚠️⚠️ **E a primeira versão do meu conserto estava errada, com um comentário que provava o
   contrário.** Eu somei gravidade dentro do `updateEnemyShells` e escrevi "com gravidade zero, o
   padrão do motor, nada muda". O padrão é **0.6** (`physics.ts:5`) — o motor só não a APLICA sem o
   bloco. O casco teria virado o único inimigo que cai sem ninguém pedir, escorregando sozinho num
   jogo visto de cima. O contrato certo é o dos outros: **integrar o `vy` que existe**, e quem
   acelera é o "Aplicar a gravidade ao grupo". Ao conferir isso apareceu o resto do defeito: o
   Reino Zero **nunca aplicava gravidade aos `cascos`** (só a brasas, espinhos e guardiões), então
   nem o casco nem o próprio bicho caíam de uma beirada. Uma linha no exemplo.
5. **O `Ç` da fonte de pixel ficava uma linha acima da base das vizinhas** — 6 linhas de corpo em
   vez das 7 do `C`, e o comentário dizia "a letra usa 7". Visível em "RECOMEÇA", na tela de
   continuar do próprio Reino Zero.

### As duas lacunas de fidelidade

6. **O bloco `?` pagava moeda E prêmio na mesma cabeçada.** O `collectCoin` estava uma linha acima
   do ramo do prêmio, então as duas primeiras cabeçadas de cada fase davam moeda **mais** power-up.
   No original o bloco dá uma coisa **ou** a outra — e a conta de "100 moedas = 1 vida" inflava
   sozinha. A moeda virou o último ramo do `senão`.
7. **As partículas de derrota nasciam invisíveis.** Toda derrota do motor já solta um estouro
   (`emitParticles` no `updateEnemyType`), e o exemplo nunca chamava o "Atualizar e desenhar as
   partículas". Uma linha no laço devolve o retorno visual de cada pisada, tiro e estrela.

### A lente de PEDAGOGIA foi a que mais rendeu, de novo

O manual e o contexto da IA descreviam um produto que não existe mais. Nenhum destes é bug de
código, e todos mudam o que a criança tenta fazer:

- ⭐⭐ **O manual ensinava um soquete REVERTIDO em 02/08.** "um x aleatório **para largura …**" com a
  instrução "encaixe a largura do sprite no primeiro" — e o bloco real não tem soquete nenhum
  (`args0: []`). A dona mandou reverter aquele soquete porque ele estragava projetos salvos; o
  manual não voltou. A criança procura um bloco que não existe e a instrução central é inexecutável.
- ⭐ **O manual chamava um bloco por um nome inexistente e a afirmação estava invertida:** "o
  **Escrever o placar** tem letra própria e não muda". Não existe "Escrever o placar"; o parecido é
  o "Mostrar placar", que **segue** a fonte escolhida. Ela troca a letra, lê que o placar não muda,
  vê o placar mudar. Mais seis nomes inventados no mesmo espírito ("Ricochetear nas bordas",
  "Colisão por círculo", "Carregar spritesheet", "Pular no chão", "Para cada tile tocado", e dois
  nomes diferentes para o MESMO bloco de 4 direções — um deles com o jargão "top-down").
- ⭐ **A abertura dos DOIS manuais (g2d e gk) ainda descrevia a fonte embutida no runtime** — o
  desenho que este mesmo lote desfez. O documento se contradizia 420 linhas adiante.
- ⭐ **A regra do `useFont` era falsa nas duas metades:** o texto dizia "dentro de um se ela não muda
  nada e o jogo avisa", e o bloco é `start-only` (o Blockly nem deixa aninhar), enquanto o
  resolvedor varre a IR inteira e a fonte MUDA. O caso real — dois blocos, vale o último — não
  estava em lugar nenhum. E o aviso do runtime mandava a criança fazer o que ela já tinha feito.
- ⭐ **Nenhuma das três superfícies contava o gesto novo do casco** (pisar recolhe, encostar chuta),
  e o rótulo do menu dizia o oposto do instante da pisada ("virar casco **móvel**"). Pior: o
  **"Atualizar os cascos"** é OBRIGATÓRIO — sem ele o casco fica parado para sempre e não há aviso
  nenhum — e o manual nunca o nomeava, nem o `ai.ts` o mencionava.
- **"aba Assets"** em dois pontos de entrada do fluxo de imagens: no produto era o painel **Imagens e
  sons** (desde 18/09/2026, a janela **Materiais do jogo** e as abas **Imagens** / **Sons** /
  **Modelos 3D**), e o próprio manual acerta 300 linhas depois.
- **A dica do "Ajustar" tinha 787 caracteres** — sete vezes a mediana da extensão —, com uma tabela
  de donos de parâmetro em prosa corrida dentro de um balão. Foi para o manual, e o drift que a
  cobrava foi junto. Mais três dicas com duas frases COLADAS por falta de um espaço na concatenação.
- **Travessão** no manual do aluno (2) e em três avisos do Console — as duas superfícies de texto
  mais longas que a criança lê, e as únicas que a regra de voz não alcançava.

### ⭐ O 13º achado veio de uma PERGUNTA dela, não da revisão

Ela perguntou se dava para fazer um shoot-em-up de ONDAS — vários tipos, cada onda com um
subconjunto, virando quando a onda esvazia. Dá, sem bloco novo: **o tipo é um grupo**, e como só os
tipos da onda têm instâncias, o `quantos sprites tem no grupo ⟨todos⟩` da vista derivada É o que
falta da onda (os tiros ficam de fora dela, então bala perdida não trava a virada).

Mas ao medir a receita apareceu o defeito: com 6 tipos criados e 2 soltos, o Console acusava os
**4 que esperavam a vez**. O `warnEnemyTypeEmptyOnce` tinha uma janela de graça de ~6 s pensada
para a PRIMEIRA onda — e o texto do próprio aviso cita jogos de onda. A onda 3 chega aos 40 s.
Fix: com **algum inimigo em campo** (qualquer tipo), a partida está em andamento e o contador
ZERA; ele volta a correr quando a tela fica vazia de verdade, que é o caso real de "criei e nunca
soltei". ⚠️ Sem memória por quadro de propósito — guardar por `_frameStamp` quebraria quem chama os
helpers fora do laço.

É a quinta vez nesta série que o achado é **aviso acusando quem está certo**, e a segunda vez que
quem o encontrou foi ela usando o produto, não a suíte.

### As redes, que são o entregável mais durável

Cada uma existe porque um defeito desta rodada passou por ela:

- **lados de contato e papéis de peça** do runtime e dos dropdowns contra `classicContracts.ts` (o
  contrato tinha CINCO cópias literais; a do runtime foi a que divergiu), e as opções de fonte do
  g2d contra o catálogo — o irmão da gk tinha essa rede, o g2d não tinha nenhuma.
- ⭐ **zod não pode ENGOLIR campo**: dez tipos clássicos têm a forma TS em `ir/schema.ts` e a zod em
  `classicIR.ts`. Os `z.object` não são `.strict()`, então uma chave que a TS declara e a zod
  esquece passa no `safeParse` e é REMOVIDA pelo `parse` — e o `parsers/project.ts` grava o
  resultado stripado. O campo sumiria do projeto ao passar pela Ponte, sem erro. O `success`
  sozinho é cego; agora o `blockAudit` compara as chaves. **Provado que morde** (tirei o `worldVar`
  do casco e ele apontou o bloco exato).
- **todo helper da API é mencionado no `ai.ts`** — a inversa da rede que já existia. ⚠️ A primeira
  versão casava por palavras da FACE e acusou 39 blocos corretos; teste que acusa quem está certo é
  tão ruim quanto aviso que acusa quem está certo, e a régua virou o nome do helper.
- **catraca de tamanho de dica** (580) e **travessão** no manual e nos avisos do Console.
- **`ctx.font` com `var(--…)`** passou a varrer os TRÊS runtimes que leem a fonte, não só o da gk.
  A falha é muda por definição: cobrir só o arquivo onde ela apareceu deixa os outros esperando.

### ⭐ O quique por igualdade: rede, não código

Estrela e bola de fogo quicam com `vy == 0`, o que dispara também no ápice se a gravidade dividir o
impulso exato. **Medi antes de consertar e o defeito NÃO existe hoje**: 4,8 somando 0,42 vai de
−0,18 direto para +0,24. Então em vez de código entrou uma rede que acompanha 120 quadros e cobra
que o quique nunca GANHE altura — quem retunar gravidade ou impulso para um par exato tropeça nela.

⚠️ **E a primeira versão dessa rede acusou um ganho de 284px que não existia.** Eu tinha estacionado
o herói em `x = 1200` numa fase de 1152px: ele morreu, a morte recarregou a fase, a fase guarda a
estrela em `(−100, −100)` e o `−100` virou "altura". **Piloto fora do mundo mede o próprio piloto** —
é a mesma classe do "corredor bloqueado" que este arquivo já anotou no salto dos poços.

### Verde

game-2d **1529/0** (5 casos novos), studio completo, typecheck limpo, biome limpo, e o E2E
`reino-zero-classic.spec.ts` 2/2 em Chromium com servidor e build novos. Contadores de bloco e de
API **não mudaram** (nenhum bloco novo; o exemplo passou a usar três blocos que já existiam).
Hashes travados que este lote moveu: o catálogo lazy do `game-2d` (`examplesLoading.test.ts`) e o
`__gen_serverExamplesIndex.ts` (`bun run gen:server-examples`). **Pende QA dela jogando.**

## Jogo 2D — jogo de NAVE: inteligência, raio e chefão (v0.61.0, 07/08)

Ela quis montar um shoot-em-up com inimigos de cinco níveis de inteligência, um raio de 3s e um
chefão que renasce. O levantamento mostrou que **metade já dava** com os 18 comportamentos
combináveis (burro = patrulha+bombardeiro; avançado = perseguidor+atirador; rei que renasce = 2
tipos + o evento de derrota; bônus = qualquer bloco no corpo do evento; 50% de anular dano = o
"se ⟨tem chance de 50%?⟩" em volta do "Mudar a vida"). O lote fechou só o que faltava.

- ⭐ **`sz_g2d_define_enemy_smart`** — "Criar tipo de inimigo ⟨alien⟩ **com inteligência** ⟨burra⟩ …",
  irmão do define de sempre (regra de 02/08: variação = bloco NOVO ao lado). Cada nível semeia um
  pacote em `config.behaviors` via `ENEMY_SMART_COMBOS`; o "também é" soma por cima, que é como um
  inimigo burro ganha um raio. burra=patrulha+bombardeiro · basica=patrulha+atirador-alinhado ·
  avancada=perseguidor+atirador · ultra=perseguidor+atirador-preditivo ·
  rei=perseguidor+atirador-preditivo+raio+chefao.
- **4 comportamentos novos (18 → 22)**: `perseguidor-lado` (segue só na horizontal, o andar de
  shmup, que antes só existia por acidente com `arrancada`+alcance 9999), `atirador-alinhado` (só
  atira quando o alvo está na frente; a recarga corre SEMPRE e o alinhamento é só o GATILHO),
  `atirador-preditivo` (lead shot: `tempo = distância / tiro`, mira em `centro + velocidade ×
  tempo`; é o que separa ultra de avançada) e `raio`.
- ⭐ **O raio é o primeiro ataque da extensão que NÃO é projétil.** Três fases por inimigo
  (`_beamPhase`): recarrega (`cadencia`) → **avisa 60 quadros** com um risco fino piscando → liga
  (`duracao`, padrão 180). O aviso é o que torna o ataque justo, e é o molde do `swing window` da
  gk (recuo + janela ativa). Geometria: coluna do pé do inimigo até a borda de baixo visível, 60%
  da largura dele, reto para baixo (não precisa de alvo, então serve ao inimigo burro).
  ⚠️ O dano **não** é automático: `sz_g2d_on_enemy_beam_hit` ("Para cada raio do tipo … que acertar
  o sprite …") entrega o DONO do feixe e, ao contrário do `overlapEnemyShots`, **não remove nada**.
  Quem segura o ritmo do dano é a invencibilidade de 45 quadros do "Machucar com o dano de contato".
- **`sz_g2d_on_enemy_hurt`** — "Quando um inimigo do tipo ⟨rei⟩ levar dano". Dispara ao PERDER vida
  e continuar vivo; quem chega a zero vai pelo evento de derrota (disparar os dois no mesmo golpe
  faria o chefão trocar de fase morrendo). Máquina de handlers clonada da de derrota.
- **Campo `NAME` opcional no "Soltar um inimigo do tipo"** — vazio, a chave sai da IR e a saída é
  byte-idêntica (3º uso do idioma, depois do spawn-em-grupo e do `SHAPE`). Preenchido, declara o
  sprite: é o que deixa a barra de vida do chefão apontar para ELE sem laço.
- **2 ajustes novos**: `vida` (dos próximos que nascerem) e `duracao` (o raio). ⚠️ `vida` entra em
  `ENEMY_PARAM_OWNERS` com valor **null** (serve a todos), senão o drift do mapa reprova e o aviso
  de ajuste órfão acusaria quem está certo.
- Contadores: blocos 221 → **224**, API 220 → **223**, manifest **0.61.0**, catraca 829 → **868**.
  Os drifts criados no review anterior (dropdown × enum, tabela do runtime × enum) pegaram sozinhos
  dois esquecimentos meus durante este lote — valeu ter escrito.

### Terceiro full review (07/08, logo depois) — 11 correções, 3 delas graves

O lote da nave foi revisado em duas lentes (runtime novo + integridade de cadeia) e o resultado
mudou a régua do que eu considero "cadeia completa" nesta extensão:

1. ⭐⭐ **O bloco carro-chefe nascia ÓRFÃO.** `sz_g2d_define_enemy_smart` ficou fora de
   `ENEMYTYPE_DECL_BLOCKS` **e** de `GROUP_DECL_BLOCKS` (`FieldNamePicker.ts`). A criança criava o
   tipo "com inteligência" e ele não aparecia em NENHUM dos 8 seletores de `enemytype`, nem nos
   blocos de grupo. O caminho desenhado do produto estava morto e nenhum teste pegava.
2. ⭐⭐ **O corpo do "quando levar dano" recusava o próprio nome que ele declara.** Faltavam os dois
   eventos novos em `g2dLocalNames` (`ir/schema.ts`): usar ⟨chefe⟩ lá dentro, que é literalmente o
   que o tooltip vende, dava "O nome 'chefe' ainda não foi criado neste jogo".
3. ⭐⭐ **O atirador esperto mirava PARA TRÁS com os valores de fábrica.** Uma passada de correção
   de lead inverte o sinal quando `|velocidade do alvo| > velocidade do tiro`, e é o caso comum: o
   bloco de setas tem sombra 6 e o `shotSpeed` padrão é 4. Agora só adianta a mira quando o tiro é
   mais rápido; senão mira direto (interceptar é impossível mesmo).
4. `programmingReferences.ts` não conhecia `defineEnemySmart` nem o `spawnEnemy` nomeado, então a
   barra de vida do chefão (o motivo do campo "chamado") reprovava no zod.
5. **O raio ficava invisível pelo caminho de GRUPO** — que o review anterior legitimou. Agora
   `drawGroup`/`drawGroupByY` desenham o feixe via `_drawEnemyBeamsIfAny` (reconhece o tipo pelo
   formato: só ele tem `config` e `bullets`).
6. **O espinho não disparava o "levou dano" no golpe que o mataria**: a cura rodava antes da
   comparação. Passou a guardar `hpDoQuadro` ANTES da cura.
7. **`clearGroup` deixava os tiros do tipo voando**: a nave renascia e levava dano sem inimigo na
   tela. Esvaziar leva `type.bullets` junto.
8. **`type._drawn` nunca voltava a `false`**, então o aviso da tela vazia não retomava a contagem
   quando o "Desenhar" saía do ar na fase 2.
9. ⚠️ **A coluna do atirador alinhado era o `alcance`** — que já significava voo, raio do círculo,
   gatilho do mergulho e distância de reação. Com `voador + atirador-alinhado` (o arquétipo do
   shmup) o mesmo número controlava o voo E a coluna, e não dava para ajustar os dois. Virou a
   largura dos DOIS sprites. ⚠️ **Essa segunda régua também estava errada e caiu depois** (ver "o
   corredor do tiro", abaixo): a bala sai do MEIO do inimigo, então a largura dele não entra na conta.
10. Guarda espelhada no parser (`createEnemyType({smart:…})` gerava IR que o zod reprova), aviso de
    inteligência desconhecida com `warnOnce` e sem `"undefined"` cru, piso no `tiro` (zero entupia
    o grupo com tiros parados), `overlapEnemyBeams` sem cópia por quadro, `SPRITE_LOOP_BINDERS` e
    `ir/helpers.ts` com os dois corpos novos.
11. Aviso pedagógico novo (o quarto da família): **tem raio e ninguém confere se acertou**. O raio
    é o único ataque cujo dano exige um bloco separado, e sem isso a criança conclui que ele não
    funciona.

⚠️ **A lição que fica**: "cadeia de 9 pontos" está DEFASADA para esta extensão. Bloco que declara
nome tem hoje **cinco** mapas fora do schema (`*_DECL_BLOCKS` do picker, `G2D_DECLARATION_FIELDS`,
`VARIABLE_DECLARATION_FIELDS` do `programmingReferences`, e para bloco com corpo mais `g2dLocalNames`
e `SPRITE_LOOP_BINDERS`). O 4º review escreveu os drifts que faltavam (abaixo).

### Quarto full review (07/08) — o desenho, a régua da cadeia e o pixel

A rodada mirou o que a TERCEIRA acabara de escrever, que é onde o defeito mora quando ninguém
revisou a correção. Rendeu de novo, e a novidade foi um achado que **só o navegador dava**.

1. ⭐ **O feixe era pintado DUAS vezes.** A rodada 3 pôs o `_drawEnemyBeamsIfAny` no `drawGroup`
   (para o raio aparecer pelo caminho de grupo) e deixou o desenho antigo dentro do
   `drawEnemyType` — que chama o `drawGroup`. O halo de 0.35 composto duas vezes dá 0.58: quase
   sólido, comendo a leitura do que está atrás. E, desenhado ANTES dos sprites, o feixe passava
   por baixo dos inimigos de baixo, contrariando a própria promessa. Agora o desenho vive num
   lugar só e sai DEPOIS das figuras.
2. ⭐ **O aviso do raio nascia invisível.** O pisca era `floor(_beamT / 8) % 2`, e `_beamT` DESCE
   de 60: os 5 primeiros quadros caíam no lado apagado. O aviso existe para ela sair da frente, e
   o começo dele é justamente o que importa. A conta virou o tempo DECORRIDO. ⚠️ Nenhum teste de
   unidade pegaria: o ctx falso aceita qualquer sequência de chamadas. Foi lido no pixel, em
   Chrome real, e a prova ficou como teste (o padrão do risco é `11111111 00000000 11111111`).
3. **O buff do chefão ENGOLIA o golpe anterior ao primeiro update** (onda que solta depois de
   atualizar): o `_hpAntes` ficava no valor pré-buff, então o "levou dano" não via a perda. Sobe
   junto com o teto.
4. **A ultra era a avançada com outro nome.** A mira adiantada só existe quando o tiro é mais
   rápido que o alvo (guarda da rodada 3), e a nave anda a 6 contra um tiro de 4 — ou seja, o
   nível que o menu vende como "mira onde você VAI estar" mirava direto. Os presets viraram
   `{ fazer, tiro }` e ultra/rei nascem com `tiro: 8`.
5. **`overlapEnemyBeams` com a lista mudando por baixo** (a criança remove o dono dentro do
   bloco): varredura por SNAPSHOT + `Set` de vivos, o mesmo idioma dos outros varredores.
6. **Sprite adotado pelo "Pôr no grupo" ia para o NaN**: não passou pelo spawn, então não tinha
   `_homeX/_homeY/_dir`, e o rondador fazia a conta com `undefined`. Inicialização preguiçosa no
   laço de itens.
7. **`tiro` zero** agora avisa em vez de aceitar em silêncio (o tiro nasceria parado em cima dele).
8. **Pedagogia**: 9 rótulos reescritos (cada nível de inteligência agora NOMEIA as peças que
   traz), a gaveta reordenada com o criador clássico primeiro, e a seção do manual (80 linhas
   corridas, com "os 18 comportamentos" quando já eram 22) virou cinco subtítulos. Um parágrafo
   estava colado no último item de uma lista — em markdown isso é continuação preguiçosa, e o
   texto sumia para dentro do bullet.

⭐ **Os drifts que a lição da rodada 3 pedia agora existem** (`docDrift.test.ts`): todo tipo em
`G2D_DECLARATION_FIELDS` está em `VARIABLE_DECLARATION_FIELDS`; todo tipo de IR com `itemName` tem
`case` no `g2dLocalNames`; todo criador de tipo está nos `*_DECL_BLOCKS`; e a **ordem** dos cinco
primeiros blocos da gaveta (criar, criar-atalho, soltar, atualizar, desenhar) é lei — inserir um
bloco no meio empurra o "Desenhar" para baixo da dobra e o sintoma é tela vazia sem erro.

⚠️ **A lição de QA que fica**: ctx falso prova ORDEM e CONTAGEM de chamadas; ele não prova cor.
Composição alfa, ordem de camada e pisca-pisca só aparecem lendo `getImageData` num Chrome de
verdade. A pane fica oculta nesta máquina (rAF congelado), então o contorno é a página estática com
o rAF trocado por fila e `window.__passo(n)` bombeado pelo `javascript_tool` — Chrome real, canvas
real, sem depender de print.

### O atirador alinhado passava por cima e não atirava (07/08, relato de jogo)

Ela montou o shmup, parou a nave embaixo e viu o inimigo de inteligência **básica** passar por cima
três vezes sem disparar. Reproduzido e medido: **602 quadros (10 segundos) e 4 passagens** até o
primeiro tiro.

⭐ **A causa era uma inversão de papéis entre recarga e gatilho.** O `_enemyAimedShootAct` saía cedo
quando estava fora da coluna, ANTES de decrementar `_acd` — ou seja, a recarga só corria durante os
poucos quadros de alinhamento. Patrulhando a 2 px/quadro, a coluna de então (a largura dos dois
sprites, 56 px com os padrões) durava ~28 quadros por passagem, contra uma cadência de 90: QUATRO
passagens para carregar um tiro. O comentário no código dizia o contrário do que o código fazia
("continua carregado para o momento em que a nave aparecer na frente").

Agora a recarga corre SEMPRE e o alinhamento é só o gatilho; o contador nasce em 0 (pronto), porque
quem dá a folga aqui é a coluna — ele já só atira se ela estiver na frente, e um tempo de espera
inicial em cima disso é o que fazia o inimigo parecer quebrado. Medido depois, com a nave parada em
três lugares diferentes: dispara **na 1ª passagem** em todos, em 0,8s / 0,0s / 2,1s, e todo tiro sai
com o alvo alinhado. Nenhuma outra ação tinha o problema (leque, bomba, teleporte e raio já
decrementavam incondicionalmente).

⚠️ **A lição de teste**: o teste que existia usava `cadencia: 3` e um alvo TELEPORTADO para dentro da
coluna, então o inimigo nunca precisava chegar lá andando. O caso real exige o cenário INTEIRO
(patrulha de verdade + alvo parado + a cadência de fábrica), e é assim que a regressão está escrita
agora: conta as PASSAGENS por cima da nave até o primeiro tiro e exige que seja a primeira.

### Dano por ATAQUE: por que ele mora no bloco de acerto (07/08)

Ela perguntou como dar danos diferentes aos três ataques do rei (encostar, leque, raio) e como as
armas dela ferirem inimigos com vidas diferentes. **Já dava, sem bloco novo**, e a conversa virou uma
decisão de design que vale registrar antes que alguém "conserte" isto:

⭐ **O tipo guarda UM dano; quem aplica é sempre um bloco de acerto que ela põe.** É ali, no soquete
do `sz_g2d_damage_sprite` ("Machucar o sprite ⟨X⟩ em ⟨N⟩ e deixá-lo invencível por ⟨M⟩ quadros"), que
cada ataque ganha o número dele. Foi cogitado mover isso para o tipo (`Ajustar ... dano do tiro` /
`dano do raio`) e **foi descartado**: os três blocos de acerto são obrigatórios de qualquer jeito, o
número já cabe num soquete que existe, e a versão por-tipo custaria dois blocos a mais no "Ao
iniciar" afastando o número do lugar onde ele age. Do jeito atual o bloco se lê como uma frase
inteira ("quando o raio acertar a nave, tire 4"), e para criança adjacência ganha de organização.

Também foi cogitado **duplicar o bloco de dano na gaveta 😈 Inimigos**, e a dona recusou (nada de
mexer em bloco). ⚠️ **Ainda bem: a suíte PROÍBE isso.** O `docDrift` tem um teste de que todo bloco
visível está na toolbox **em UM lugar só** (`emDoisLugares` tem que vir vazio, junto com a guarda do
balde "Mais"). O montador da toolbox até aceitaria o tipo em dois SUBCATS (o mapa tipo→cor é um
`flatMap` para `Map`, então ele herdaria o tom da última gaveta), mas o teste fecha a porta de
propósito: bloco em duas gavetas é bloco que a criança acha duas vezes e conta como dois. Então quem ensina são três tooltips (`hurt_by_enemy`, `on_enemy_shot_hit`,
`on_enemy_beam_hit`) e duas receitas novas no manual.

⚠️ **O aviso que mais importa é o do raio**: aquele bloco roda A CADA QUADRO enquanto o feixe está
ligado (~180 quadros), então "Mudar a vida" ali esvazia a barra num piscar. Os quadros de
invencibilidade é que dão o ritmo (com 45, o feixe acerta ~4 vezes por disparo).

⭐ Como os três tooltips agora CITAM a face de um bloco de outro arquivo, entrou um drift no
`docDrift.test.ts`: o trecho entre os soquetes do `message0` do `sz_g2d_damage_sprite` tem que
aparecer nos três. Renomear aquele bloco fazia os três mentirem em silêncio.

### Quinto full review (07/08) — a doc mentindo o nome do bloco

Rodada sobre a correção do atirador alinhado e sobre a leva de copy do dano por ataque. Quatro
achados, três deles em texto que eu mesma tinha escrito nas 24h anteriores:

1. ⭐ **O manual chamava um bloco por um nome que não existe.** A lista de blocos dizia "**Quando um
   tiro acertar o sprite**" para um bloco que se chama "Para cada tiro do tipo ... que acertar o
   sprite ...". Na gaveta, os blocos que começam com "Quando" são os EVENTOS de derrota e de dano:
   a criança procuraria e pegaria o errado. No mesmo item, "Machucar o sprite com o dano do inimigo"
   tinha perdido o "de contato", e a frase prometia "os DOIS jeitos de o ataque alcançar você"
   quando são três (faltava o encostão, que agora aparece com o bloco de colisão certo).
2. ⭐ **Estava anotado aqui que dá para listar um bloco em duas gavetas. NÃO dá**: o `docDrift` tem
   um teste de que todo bloco visível está na toolbox em UM lugar só (`emDoisLugares` vazio). O
   montador aceitaria; a suíte não. A anotação errada foi corrigida no lugar.
3. **Duas dicas ficaram do tamanho de um parágrafo** (645 e 530 caracteres, contra mediana de 102
   na extensão). Dica que ninguém lê não ensina; a explicação longa foi para o manual e as duas
   encolheram para ~460 e ~424, na faixa dos outros blocos complexos.
4. **O script de auditoria de citações estava frouxo** e por isso o achado 1 quase passou: o
   casamento por prefixo não exigia tamanho mínimo da FACE, então face curta casava como prefixo de
   qualquer citação. Corrigido, os "2 suspeitos" viraram 7, dos quais 2 eram drift de verdade.

⭐ **Duas redes novas, ambas matando a CLASSE:**
- `docDrift`: cada item da lista de blocos do manual (`- **nome**`) tem que abrir com a cara real de
  um bloco. Cobre o buraco do drift antigo, que só olhava a forma `**Nome** (em **Categoria**)`.
- `enemies.test.ts`: **nenhuma recarga pode ficar atrás de uma condição de POSIÇÃO**. O teste lê a
  FORMA do runtime e exige que, entre o começo da função e o contador, só exista a guarda de "não
  tem alvo". Provado que morde: reinserindo o código antigo do atirador alinhado, ele aponta a linha
  exata. A versão comportamental disso NÃO pegaria um comportamento novo que repetisse o erro,
  porque o inimigo continua atirando, só que tarde demais.
  ⚠️ Duas escolhas que fazem a rede não envelhecer (endurecidas no 6º review): os nomes das funções
  saem da **tabela `ENEMY_BEHAVIORS`** (19 hoje), não de um padrão `_enemy*`, e o contador é
  reconhecido pela FORMA do decremento (`s._x -= 1`), não pelo nome. Comportamento novo entra na
  rede sozinho, batizado como for e com o contador chamado como for.

⚠️ **Observação de jogo, não defeito**: o `rei` dispara os dois ataques de projétil em LOCKSTEP (o
tiro esperto e o leque do chefão nascem com o mesmo `rate` e zeram no mesmo quadro), então saem 4
balas juntas a cada 90 quadros (medido). Lê-se como uma salva só, não como dois ataques. Quem quiser
separar sem feature nova soma o `atirador em leque` DEPOIS (no "quando levar dano", por exemplo): o
contador dele nasce naquele instante e fica defasado para sempre.

### O corredor do tiro: o alinhado atirava ao LADO da nave (07/08, relato de jogo)

Segundo relato de jogo dela na mesma feature. Com a recarga consertada, o inimigo básico passava a
detectar e atirar, mas **a bala saía do lado da nave parada e descia paralela**, sem nunca acertar.
O que ela descreveu como "atirar em arco" é o rastro de balas de um inimigo que continua andando
enquanto cada bala cai reta no lugar onde foi solta (não existe arco: os tiros são integrados sem
gravidade).

⭐ **Havia DUAS réguas para a mesma coisa, e a de disparar era quase o dobro da de acertar.**
- Disparar perguntava "os SPRITES se cruzam na horizontal?" → `(s.w + t.w) / 2`, **28 px** com os
  padrões (inimigo 32, nave 24).
- Acertar depende do **corredor da bala**: ela nasce no MEIO do inimigo, tem raio 4 e cai com
  `vx: 0`, e o `isColliding` é AABB estrito → só encosta com menos de `meia caixa da nave + raio` =
  **16 px**.

De 16 a 28 px ele disparava um tiro **impossível** de acertar: 43% da janela era erro garantido. E
como a patrulha é periódica, o inimigo repetia quase a mesma posição de disparo, então para uma nave
parada não era "às vezes erra", era "não acerta".

⚠️ **A raiz do erro conceitual**: a largura do INIMIGO entrou numa conta em que ela não tem parte. Ela
faria sentido se a bala saísse da beirada do corpo dele; ela sai da barriga. "Passar na frente dele"
não é "os dois se cruzam", é "a bala cai em cima dela".

A pergunta virou literal: `|centroDaCaixaDoAlvo - centroDoInimigo| >= caixa/2 + ENEMY_SHOT_R` → não
atira. Duas escolhas que impedem a régua de divergir de novo:
- **`_hitboxOf`**, o MESMO helper que a colisão usa, então previsão e acerto não podem discordar; e
  uma nave com "área de colisão de N%" encolhe o corredor de graça.
- **`ENEMY_SHOT_R = 4` virou constante** e substituiu os cinco `radius: 4` literais dos atiradores.
  Com dois números soltos, mudar o tamanho da bala desalinharia a mira em silêncio.

Medido em Chrome real, varrendo o desalinhamento de 0 a 30: **dispara em 0..13, acerta em 0..13, zero
tiro que não pode acertar**. No cenário dela (nave parada, básica patrulhando, 1800+ quadros, três
posições de nave): **todo tiro acerta**, um por passagem.

⚠️ **A lição de teste, e é a mais valiosa desta série**: todos os testes do atirador alinhado asseriam
que uma bala **NASCEU**; nenhum que ela **ACERTOU**. Por isso o defeito atravessou três full reviews
com a suíte verde. O `describe('o tiro do alinhado tem que ACERTAR, não só sair')` acompanha a queda
da bala até a linha da nave e cobra o acerto no corredor inteiro, a recusa fora dele, e que o
corredor siga a caixa de colisão.

⚠️ Caí DE NOVO na armadilha da crase crua dentro do template literal do runtime (comentário com
`` `_hitboxOf` `` e com `` `>=` ``). Fecha a string e a suíte inteira fica vermelha de uma vez.

### Sétimo full review (07/08) — os testes do conserto anterior, e o que eu não checo

Rodada sobre o conserto do corredor. Três furos, todos nos testes que eu tinha escrito na hora:

1. **"Do centro às duas beiradas" era falso.** Os deslocamentos testados iam de -10 a +13: a beirada
   ESQUERDA nunca era exercida, apesar do nome do teste. É a mesma classe que o 2º review catalogou
   ("comportamento simétrico só exercido para um lado"), agora dentro da rede.
2. **O teste da caixa de colisão não tinha anti-vácuo.** Ele só afirmava "não atirou" com a caixa
   reduzida; se o disparo quebrasse por inteiro, passaria como se a caixa estivesse agindo. Ganhou a
   metade positiva: com a MESMA caixa reduzida, alinhado, ele atira e acerta.
3. **Nada travava "a bala desce RETA".** Era o pedido explícito dela, e os testes de acerto
   continuariam verdes se alguém desse um `vx` à bala para "ajudar a mira".

⭐ **Drift novo, do jeito que o defeito voltaria**: nenhum atirador pode escrever o raio da bala na
mão. O tamanho da bala e a régua do disparo saem os dois de `ENEMY_SHOT_R`; um atirador novo com
`radius: 8` solto teria bala de um tamanho e mira de outro, em silêncio. Escopado ao módulo dos
inimigos de propósito, para não reprovar literal legítimo de outro domínio.

**Conferido e limpo:** o RAIO usa o MESMO retângulo (`_enemyBeamRect`) para desenhar e para machucar,
então não tem a doença de duas réguas; o objeto de retângulo é compartilhado mas só é lido ANTES do
callback da criança; e os outros atiradores não prometem coluna nenhuma (o comum e o esperto miram no
centro do alvo, o leque é leque de propósito, o bombardeiro solta reto sem olhar).

⚠️ **Limite conhecido, documentado no código e aceito**: o corredor tem 32 px com os padrões, então um
inimigo que ande mais que isso por quadro pula o corredor entre dois quadros e quase nunca atira.
Vale para qualquer porteiro por posição em tempo discreto; a alternativa (soltar a bala na beirada do
corredor) faria a bala nascer longe do corpo dele. Velocidade de patrulha costuma ser 2.

### Comportamento novo: atirador de lado, a TORRE (v0.64.0, 22 → 23 comportamentos)

Pedido dela depois de eu MEDIR que o atirador alinhado confere só o eixo X (mapa das oito posições em
volta: ele atira para cima ou para baixo na mesma coluna, e cala nas laterais). Ela quis o espelho: a
torre de plataforma, que dispara quando o herói entra na mesma faixa de ALTURA.

- **Nome vindo do vocabulário que já existe**: `atirador-lado` → "atirador de lado", espelhando o
  `perseguidor-lado` → "perseguidor de lado". A extensão já usa "de lado" para dizer "no eixo
  horizontal", então a criança não aprende palavra nova. ⚠️ O `atirador-alinhado` NÃO foi renomeado:
  o valor viaja no projeto salvo dela.
- O `_enemySideShootAct` é o irmão vertical com os eixos trocados, e herda as duas lições que doeram:
  contador PRÓPRIO (`_ycd`), **recarga que corre sempre** (a faixa é gatilho, não relógio) e a régua do
  **corredor da bala** medida com o mesmo `_hitboxOf` da colisão, agora pela ALTURA da caixa.
- ⚠️ **O `facing` foge da convenção dos irmãos DE PROPÓSITO.** Os outros só encaram o alvo quando
  `!hasXDriver`, e `hasXDriver` é `!!ownerX` — o que inclui `parado`, que dirige os dois eixos desde o
  1º review. Numa torre (`parado + atirador de lado`) a convenção deixaria o sprite olhando para um
  lado e atirando para o outro. Como o `autoAnimate` roda DEPOIS das ações e só mexe no facing com
  `|vx| > 0.01`, definir aqui acerta a torre parada e é sobrescrito de graça em quem anda.
- Comportamento novo custou 8 pontos e ZERO contador de bloco/API: enum da IR, dropdown (valor **e**
  ordem), tabela do runtime, `ENEMY_BEHAVIOR_LABELS`, donos de `cadencia`/`tiro` em
  `ENEMY_PARAM_OWNERS`, **a prosa do tooltip do "Ajustar"** (tem drift que cobra cada dono), `ai.ts` e
  o manual. Mais a catraca de parâmetros (881 → 884).
- Medido em Chrome real: o mapa das oito posições é o espelho exato do irmão vertical (laterais
  atiram para o lado certo, coluna e diagonais calam); e uma torre parada com o herói andando na
  altura dela deu **20 tiros, 20 acertos, 2 de dano por acerto**, com a torre virada para ele.
- ⚠️ **Armadilha de sonda que quase virou falso defeito**: na primeira medição o herói perdeu 2 de
  vida em 20 acertos. Não era bug: `blinkFrames` (a invencibilidade) só escoa dentro do `drawSprite`,
  e a minha sonda não desenhava o herói. Sonda de dano tem que desenhar o sprite, como o jogo faz.
- ⚠️ E os valores do meu primeiro teste estavam errados porque confundi o TOPO do sprite com o centro
  dele (`naveY` é o canto; o centro é `naveY + h/2`). O teste pegou.

### Oitavo full review (07/08) — o lote da torre

Rodada sobre o atirador de lado. Nada de errado no runtime; os quatro achados são de REDE, e dois são
de testes meus que prometiam mais do que verificavam:

1. ⭐ **Nada travava o manual e a IA contra o enum de comportamentos.** As duas superfícies estavam
   completas (23/23, medido), mas por sorte: um comportamento novo esquecido ali significa uma opção
   no menu que o manual não explica e que o Zappy nunca sugere, porque não sabe que existe. Drift novo
   cruza o enum com o manual (pelo NOME DO MENU, que é o que a criança lê) e com o contexto da IA
   (pelo VALOR, que é o que ela emite).
2. ⭐ **Nenhum teste levava um VALOR de dropdown pela Ponte de volta.** A cadeia é fechada por
   construção (o parser lê o enum em três pontos, sem lista própria), mas "fechado por construção" foi
   o que eu disse do atirador alinhado antes dos dois defeitos que ela achou jogando. Um comportamento
   que o parser recusasse cairia em `rawJS`: o jogo seguiria rodando e a Ponte devolveria um bloco de
   "código avançado" no lugar do bloco de inimigo, verde em tudo. Agora os 23 fazem código → IR nos
   dois blocos que os oferecem (criar e "também é").
3. **O teste da bala reta ligava a gravidade e media ANTES de a bala andar** — não provava nada sobre
   a gravidade. Agora acompanha 40 quadros de voo e exige a altura CONGELADA.
4. **O teste da cruz dizia "com contadores próprios" e não provava**: com o alvo nas duas faixas os
   dois disparam juntos, e um contador único daria o mesmo resultado. O teste novo gasta SÓ a recarga
   do lateral e prova que o vertical dispara na hora em que o alvo entra na coluna.

⚠️ **E eu quase relatei um defeito que não existia**: o round-trip do "também é" falhou para os 23, e
a causa era o meu palpite do nome da IR (`g2d:addEnemyBehavior` em vez de `g2d:enemyAddBehavior`). O
parser estava certo. Confirmar o nome no schema antes de acusar o produto.

### Um grupo com os inimigos de TODOS os tipos (v0.65.0, o bloco 233)

Com vários tipos, cada tipo é um grupo separado, então toda ação COMPARTILHADA pedia um bloco por
tipo (3 tipos × 4 ações = 12 blocos para 4 ideias). O bloco novo **"Criar o grupo ⟨todos⟩ com os
inimigos de todos os tipos"** (`start-only`, em 😈 Inimigos) resolve com 1 + 4.

⭐ **A escolha central: é uma VISTA derivada, não uma cópia sincronizada.** O `items` do grupo é um
getter que monta a lista a partir dos tipos registrados. Motivo: o atalho manual (grupo comum + "Pôr
o sprite no grupo" a cada nascimento) VAZA, porque a morte tira o inimigo do TIPO e não do grupo
dela, e o morto segue colidindo para sempre. Derivar torna o vazamento impossível e pega de graça o
sprite ADOTADO por "Pôr no grupo ⟨tipo⟩", que uma sincronia no spawn perderia.

⚠️⚠️ **E aqui a lição do lote, que um teste meu pegou na hora:** a primeira versão do cache usava um
contador de rotatividade que eu incrementava À MÃO no spawn e na morte. O teste da poda ("Tirar do
grupo quem sair da tela") falhou imediatamente: aquele caminho remove do tipo sem passar pelos meus
dois pontos, e a vista ficava mostrando inimigo que não existia mais — o MESMO defeito que o lote
existe para eliminar. Conserto: o selo do cache é DERIVADO da soma dos `_revision` dos tipos. Todo
grupo gerenciado já bump o próprio `_revision` em qualquer mutação da lista (o proxy de
`_trackGroupItems` embrulha push/splice/sort/atribuição), então nenhum caminho pode ficar de fora.
**Derivar mata a classe; sincronizar sempre deixa um caminho esquecido.**

Três famílias de comportamento no grupo novo, todas conferidas uma a uma no runtime:
- **Funciona igual a qualquer grupo** (só leem): colisões, "para cada", contar, desenhar, desenhar
  ordenado pela base (usa `snapshot.sort`, não mexe na lista) e "impedir de atravessar".
- **Encaminha para os tipos**, porque tem significado óbvio: esvaziar (limpa todos os tipos), tirar
  o sprite (tira do tipo que o contém), podar quem saiu da tela (poda cada tipo).
- **Avisa e não faz nada**: atualizar e aplicar gravidade (o "Atualizar os inimigos do tipo" já move
  cada um; aqui andariam DUAS vezes por quadro), pôr um sprite (em qual tipo?), trazer para a
  frente/mandar para trás (a ordem volta na remontagem).

O `Atualizar` e o `Desenhar` continuam por tipo, e sempre vão: cada tipo tem a própria lista de
comportamentos e os próprios tiros. **As duas formas convivem** (requisito dela): projeto sem o
bloco novo tem saída byte-idêntica, e há teste comparando o andar do tipo com e sem a vista criada.

Medido em Chrome real: 3 tipos (4+3+2) dão 9 na vista; o morto sai NO MESMO quadro do update (9→8);
15 acertos e 7 mortes com UM bloco de colisão para os três tipos; esvaziar a vista zerou os três.
Contadores: blocos 232 → **233**, API 231 → **232**, catraca 884 → **892**.

### Nono full review (07/08) — o lote da vista

Cinco achados, e o primeiro era um buraco de verdade no que eu tinha acabado de escrever.

1. ⭐⭐ **A lista da vista era um array cru devolvido por referência.** Varri o runtime procurando
   quem faz `group.items.push` e achei SEIS criadores fora das minhas guardas: "Criar tiro no grupo",
   "Criar um sprite no grupo" e os spawns dos kits (obstáculo, ovo, asteroide). Apontar qualquer um
   deles para o grupo da vista escrevia no cache: o sprite aparecia até a próxima remontagem e sumia
   sozinho, em silêncio. Guardar os seis um a um seria a mesma sincronia frouxa que o lote existe
   para eliminar, então a lista passou a **se defender sozinha**: sai embrulhada num proxy que recusa
   os métodos mutantes e avisa. Vale para os criadores que ainda nem existem. Idioma emprestado do
   `_trackGroupItems`, que já faz isso nos grupos normais.
2. **Estado morto**: `_enemyMirrors` era populado e nunca lido. Removido.
3. **O teto de 64 tipos descartava em silêncio**: o tipo 65 funcionava mas não entrava na vista.
   Agora avisa, citando a causa provável (criar tipo dentro do laço).
4. **A copy inventava uma regra que não existe**: dica, manual e `ai.ts` mandavam pôr o bloco
   "depois de criar os tipos". A vista é DERIVADA, então a ordem não importa. Virou teste (a vista
   criada ANTES dos tipos enxerga todos) e a frase caiu nos três lugares. Regra falsa é regra que a
   criança vai obedecer e depois estranhar.
5. **Colisão de texto entre avisos**: o meu aviso novo cita o bloco pela face, e um teste antigo
   filtrava por "contém o nome do bloco" — passou a casar com dois. O filtro do teste ficou preciso
   (a frase própria daquele aviso); a copy não foi degradada por causa de um teste.

**Conferido e medido:**
- O bump de `_revision` acontece só na REMONTAGEM. Se fosse por leitura, o `overlapGroups` (que
  compara `_revision` para refrescar o Set de pertencimento) refaria o Set a cada item: O(n) virava
  O(n²). Está comentado no código para não regredir.
- **Custo do selo derivado, medido em Chrome**: 8 tipos, 200 inimigos, 60 tiros, colisão contra a
  vista todo quadro → **0,141 ms/quadro contra 0,127 ms** de um grupo comum com os mesmos 200
  sprites. Sobrecarga de **0,014 ms**, menos de 0,1% do quadro. O selo somar os revisions dos tipos
  a cada leitura não é problema nesta escala.
- O monotônico do selo é sólido: `_revision` só cresce e a contagem de tipos entra na conta, então
  duas composições diferentes não colidem.

### Décimo full review (07/08) — duas lições REPETIDAS, no mesmo arquivo

Rodada sobre a defesa da vista, escrita na rodada 9. Os dois achados são reincidência de lições que
este arquivo já tinha aprendido, o que faz deles os mais úteis da série.

1. ⭐ **Objeto literal vazando `Object.prototype` na guarda.** O mapa dos métodos mutantes
   (`MIRROR_MUTANTES`) era literal, então `toString`, `valueOf`, `constructor` e `hasOwnProperty`
   vinham do protótipo, eram TRUTHY e existem em `Array.prototype`: a guarda devolvia o AVISO no
   lugar da função real. Consequência: qualquer coerção da lista (`String(items)`, concatenação)
   chamava o stub, recebia `undefined` dos dois lados e estourava "Cannot convert object to
   primitive". ⚠️ É a MESMA armadilha do 1º full review neste arquivo (nome herdado passando por
   comportamento válido, corrigido lá com `hasOwnProperty`). Agora com `Object.create(null)`, e com
   teste que lê `toString`/`String()`/`Object.hasOwn` na lista da vista.
2. ⭐⭐ **O aviso de "ninguém os desenha" voltou a acusar quem está certo.** O `_drawn` é marcado no
   grupo que recebe o desenho; desenhando pela VISTA (que o manual apresenta como o jeito de fazer
   uma coisa só para todos), cada TIPO ficava com `_drawn` falso e, em 360 quadros, o Console
   acusava tela vazia com a tela cheia. É exatamente o defeito que o 2º full review corrigiu quando
   o caminho de grupo virou oficial, reaberto pelo bloco novo. Fix: desenhar a vista marca todos os
   tipos registrados, nos DOIS desenhadores. Teste com 500 quadros nos dois caminhos.
3. Um `noPrototypeBuiltins` no teste que eu tinha acabado de escrever (`Object.hasOwn` resolve).

⚠️ **A lição de segunda ordem desta série de reviews**: as reincidências não vieram de esquecimento
do CLAUDE.md, vieram de eu escrever código NOVO que cai na mesma armadilha por outro caminho. Toda
vez que este arquivo ganha um mapa de nomes, ele precisa de protótipo nulo; toda vez que um caminho
NOVO de desenho vira oficial, o `_drawn` precisa acompanhar.

### O que a vista NÃO cobre, e a decisão de 07/08

A vista é montada dos **inimigos** de cada tipo; os **tiros** vivem em `type.bullets`, uma lista por
tipo que nenhum bloco nomeia. Então o grupo geral resolve o dano por ENCOSTÃO e não resolve o dano
por TIRO nem por RAIO: esses seguem um bloco por tipo (o que tem o lado bom de dar dano diferente por
tipo de graça).

⚠️ **Buraco conhecido, deixado em aberto a pedido dela ("deixa assim mesmo por enquanto")**: o campo
do "Para cada tiro do tipo …" é um seletor com texto livre, então dá para DIGITAR ali o nome do grupo
geral. `overlapEnemyShots` sai cedo em `!type.bullets` — não quebra o jogo, mas também não avisa. Se
alguém retomar isto: o conserto natural é um bloco irmão ("Para cada tiro de QUALQUER inimigo que
acertar o sprite …", a mesma vista derivada aplicada às listas de tiros) mais o aviso no caminho
silencioso. O raio seria o terceiro irmão.

### Décimo primeiro full review (07/08) — a tabela do manual virou contrato

Rodada magra, e a magreza é o achado. Zero defeito no runtime; o que faltava era PROVA.

O manual faz 14 afirmações item por item sobre o grupo da vista (sete blocos funcionam igual, três
encaminham para os tipos, quatro avisam). Boa parte existia só na minha leitura do runtime. Duas
nunca tinham sido exercidas: **"Impedir de atravessar os sprites de um grupo"** (o empurrão contra
todos os inimigos) e **"Mandar para trás"** (cuja guarda eu escrevi por simetria com o "Trazer para a
frente", sem teste). As duas estavam certas, e agora a tabela inteira é `describe('a tabela do manual
sobre a vista é contrato')`.

**Não-achados conferidos** (vale registrar para não reabrir):
- `warnEnemyTypeEmptyOnce` é chamado do `updateEnemyType` E do `drawEnemyType`, então quem desenha só
  pela vista NÃO perde o aviso de "tipo criado e nunca solto".
- `_marcarTiposDesenhados` marcar todos os tipos é correto por construção: a vista contém os itens de
  todos eles, então desenhar a vista desenha todos.
- Erros de tipo no meu próprio teste (identificador duplicado na interface `Api` e um helper que eu
  usei sem declarar) foram corrigidos; o typecheck do pacote agora só acusa `moldsArea.test.ts`, da
  outra sessão.

⚠️ **Observação para quando a feature "Meus moldes" da outra sessão pousar**: ela introduz uma área de
DECLARAÇÕES e já experimentou trocar o `placement` de criadores para `mold-declaration`. O bloco novo
da vista é um criador de recurso `start-only-command` e provavelmente vai querer o mesmo tratamento —
decisão de quem estiver conduzindo aquele lote.

### A identidade do inimigo mudou de área: 🧩 Meus moldes (v0.66.0)

A área de moldes (lote da outra sessão) levou só os dois "Criar tipo de inimigo", e a configuração do
tipo ficou em ⚙️ Ao iniciar. Pelo princípio da dona isso está errado: **molde é o que a coisa É**
(preparo, posso nem usar), **Ao iniciar é pôr para funcionar nesta partida**. Ela pediu cada bloco
numa área SÓ, a que lhe cabe — nada de "vale nas duas".

Três blocos trocaram de encaixe: **"também é"**, **"Ajustar no tipo"** e o **grupo com todos os
inimigos**. A **"Animação dos inimigos do tipo"** continua com raiz em ⚙️ Ao iniciar: ela consome uma
folha carregada na mesma partida e precisa vir depois desse carregamento. Ela ainda cabe aninhada em
evento/temporizador para trocar o visual no meio do jogo.

⭐ **A restrição que apareceu, e como saiu sem enfraquecer nada.** O contrato da área de moldes tem um
invariante — `MOLD_ONLY_STATEMENT_TYPES ⊆ START_ONLY_STATEMENT_TYPES` — e `START_ONLY` **proíbe
aninhar**. Só que "também é" e "Ajustar" PRECISAM caber dentro de um evento: é a receita do chefão que
fica furioso na metade da vida e da onda que endurece. Em vez de afrouxar o `MOLD_ONLY`, entrou um
conjunto IRMÃO, **`MOLD_NESTABLE_STATEMENT_TYPES`** ("raiz no molde, aninhado permitido"), com o
preset `mold-command` do lado do Blockly. O invariante da outra sessão segue valendo inteiro e **o
teste cobre os dois conjuntos separadamente**.

⭐⭐ **A migração não custou uma linha**: as duas pontas já leem o contrato. `normalizeFrames.ts`
compara `areaForBlockType` com a área do frame em que o bloco está e re-hospeda o que não cabe;
`liftMoldDependencies` sobe junto as variáveis de que o molde depende; `appendChildrenToArea` CRIA o
frame de destino quando o projeto salvo não tem a área; e `partitionMolds` faz o mesmo do lado da IR,
preservando a ordem e a identidade de quem não tem nada a mover.

⚠️ **Armadilhas do lote, todas pegas por teste:**
- O `'g2d:allEnemiesGroup'` foi para o conjunto ERRADO: a âncora do meu script bateu primeiro no
  `START_ONLY` (os dois conjuntos listam `defineEnemyType`/`defineEnemySmart` em sequência). O
  `blockAudit` acusou na hora, porque o Blockly dizia molde e a IR dizia início.
- Exemplos: **um** statement (a cadência do canhão em `examples/adventure.ts`) estava no `start` e foi
  para o `molds` do exemplo — a dona pediu conserto na RAIZ, e o teste "NENHUM exemplo oficial deixou
  molde em Ao iniciar" cobra isso. Isso mexeu no **hash do catálogo** (`examplesLoading.test.ts`).
- ⚠️ O meu teste da variável que sobe junto FALHOU por culpa dele mesmo: usei tipos de bloco que não
  existem (`sz_js_var` em vez de `sz_js_var_create`). O `liftMoldDependencies` estava certo.
- `BODY_CONTEXTS` é `const` declarado no meio do arquivo: o preset novo precisou nascer DEPOIS dele,
  senão TDZ no carregamento do módulo.

Contadores: `+1` arquivo próprio (127) e manifest **0.66.0**. Teste novo:
`__tests__/enemyMolds.test.ts` (encaixe dos três moldes, animação no início, o aninhado que não pode morrer, o
invariante do conjunto novo, `partitionMolds`, e o projeto salvo se consertando com e sem a área).

#### Décimo segundo full review (07/08) — o lote da área de moldes

Dois achados, e o primeiro é o mais importante do lote inteiro porque muda o SENTIDO de um jogo salvo.

1. ⭐⭐ **A migração pode mudar o significado da receita da onda.** O "Ajustar … vida" existe para
   endurecer a onda seguinte, e a receita natural era pôr o bloco no ⚙️ Ao iniciar ENTRE dois spawns:
   quem nasceu antes fica fraco, quem nasce depois vem forte. Como o bloco agora é molde e **o molde
   roda antes de TUDO**, um projeto salvo desses passa a dar a vida nova aos DOIS spawns. Não é bug de
   código, é consequência da mudança de área — e estava sem uma linha de aviso. O manual agora diz,
   no próprio bullet do Ajustar, que ajuste no molde vale para o jogo inteiro e que endurecer só a
   onda seguinte pede o bloco dentro de um evento ou de um "A cada N segundos".
2. **Concedi um aninhado sem decidir.** A animação continua podendo aparecer em evento ou
   temporizador para o chefão trocar de visual no meio do jogo, mas a raiz foi corrigida para
   ⚙️ Ao iniciar. Ela consome a folha carregada nessa área; tratá-la como molde criava uma referência
   para um nome que só existiria depois. O manual ensina essa ordem e os testes cobram raiz e corpos.

**Conferido:** o `role` do contrato só distingue `event`/`loop`/`value`, então `declaration` × `command`
não muda checagem nenhuma; o grupo geral RECUSA corpo de evento (é preparação e só, e tem teste); e a
ordem dentro do molde continua cobrada pela regra de declaração do schema — pôr o "também é" acima do
"Criar tipo" reprova, como antes.

### O perseguidor com TRÊS modos (v0.67.0, 23 → 24 comportamentos)

Pedido dela: perseguir completo (os dois eixos), só no X e só no Y; e a **avançada** e a **ultra**
passam a perseguir só no X, ficando na altura em que nasceram (o andar de jogo de nave, em vez de
descer em cima do jogador). O REI mantém o perseguidor completo — ela citou só as duas, e o chefão que
caça por todo lado é a escalada do último nível.

⭐ **Os três modos são três LINHAS da tabela, não três funções.** O `_enemyChaseMove` já tratava posse
de um eixo só desde a correção nº2 do 1º full review, então a tabela de eixos entrega os três com a
mesma função (`{x,y}`, `{x}`, `{y}`). E aí o **`_enemyTrackMove` saiu**: ele era o só-X escrito à mão, e
duas implementações da mesma regra é a receita de divergirem no próximo conserto. **A catraca de
parâmetros DESCEU** (896 → 893) — baixar em vez de deixar folga é o que mantém a catraca cobrando.

⭐ **A disciplina que provou a consolidação**: antes de trocar a função, CAPTUREI a sequência de
posições do `perseguidor-lado` numa sonda descartável (103, 106, 109, 112, 115, 118, com passo curto
119 e parada sem alvo). Depois da troca, idêntica. A sequência virou teste permanente, com o comentário
dizendo que os números vieram da implementação anterior — é o que transforma "achei que não mudou" em
prova. Mesma receita da Etapa 1 do lote original dos inimigos.

- Nome pelo par que já existia (`voador`/`voador-vertical`): **`perseguidor-vertical`**, rótulo curto
  "perseguidor (sobe e desce)".
- Copy travada que mudou de sentido: os rótulos da avançada e da ultra ("perseguidor de lado +
  atirador"), os cinco níveis do manual e a família "Anda no chão", que agora apresenta os três modos
  juntos ("só muda o eixo em que ele se mexe; a esperteza é a mesma").
- Medido em Chrome, do mesmo ponto e com o mesmo alvo: completo `108,96 → 156,132 → 204,168`; de lado
  `120,60 → 180,60 → 240,60`; vertical `60,120 → 60,180 → 60,240`. E as inteligências: avançada e ultra
  ficaram em y=40 (nasceram lá) chegando a x=202 sobre a nave em 200; o rei desceu para y=141.
- ⚠️ O drift do 8º review (todo comportamento explicado no manual e conhecido pela IA) pegou o
  esquecimento na hora: eu tinha editado a frase da família sem ACRESCENTAR o modo novo nela.

#### Décimo terceiro full review (07/08) — o teste da gravidade era um VÁCUO

Rodada sobre o lote dos três modos. Zero defeito no runtime; os quatro achados são de copy e de
REDE, e o terceiro é a classe que mais reincide nesta série.

1. **"sem mudar de lado" é ambíguo** (troca de lado? anda de lado?). O irmão diz "sem mudar de
   altura", que é limpo, e o espelho tinha que ser igual de limpo: "sem andar para os lados".
2. ⭐ **A distinção nova deixou o rótulo do REI sob-informativo.** Com a avançada e a ultra dizendo
   "perseguidor de lado", o "perseguidor" seco do rei não conta mais a diferença que importa — que
   ele é o único que vai atrás de você por todo lado. Virou "persegue por TODO LADO", e o item dele
   no manual abre dizendo "diferente das duas de cima". Achado que só existe porque a mudança
   anterior alterou o CONTRASTE entre rótulos vizinhos, não porque algum deles ficou errado.
3. ⭐⭐ **`o vertical não cai com gravidade ligada` passava sem provar nada.** O teste chamava
   `setGravity(0.6)` e afirmava que o inimigo não afundava — só que **gravidade de mundo não derruba
   inimigo nenhum**: quem acelera o `vy` é o bloco "Aplicar a gravidade ao grupo", e sem ele o
   fallback do eixo Y integra um `vy` que é zero. O teste passaria idêntico se o modo não fosse dono
   do Y, que é exatamente o que ele existia para garantir. Agora aplica a gravidade a cada quadro,
   como o jogo de plataforma faz, e tem **anti-vácuo**: no MESMO cenário a `patrulha` (que não é dona
   do Y) afunda até o chão visível, em 280. É a 5ª vez nesta série que um teste meu promete mais do
   que verifica, e a receita que pega todas é a mesma: escrever a metade que tem que FALHAR.
4. **Rede nova de SIMETRIA**: os dois modos de um eixo saem da mesma função, então o de lado e o
   vertical têm que produzir a mesma sequência de passos em cenários espelhados (alvo a +200 no eixo
   de cada um, e a −200 também). É o teste que morde se alguém tratar um eixo diferente do outro —
   a classe do `_dir` × `_dirY`, que já mordeu duas vezes neste arquivo.

**Conferido e registrado no código:** nenhum dos três modos é `flying`, **inclusive o vertical**
(diferente do `voador-vertical`, que é). É deliberado e agora está comentado na tabela: enquanto o
modo é dono do eixo Y a gravidade nunca roda, e quando outro comportamento LEVA o Y quem manda é ele
— marcar `flying` mudaria de tabela o `perseguidor` que já está em produção. Também conferido: as
quatro superfícies de copy (dropdown, os cinco níveis do manual, a família "Anda no chão" e o
`ai.ts`) descrevem os três modos sem divergência, e as duas menções restantes ao `_enemyTrackMove`
são os comentários que explicam a remoção dele, não referências.

## Jogo 2D — fundo de IMAGEM no sprite de texto + seletor de cor (v1.1.0, 14/09)

Pedido dela: *"só posso ter uma cor no fundo do texto; seria interessante poder
escolher uma imagem, aí o sprite teria a forma da imagem e o texto seria escrito por
cima"*. É o que destrava placa, botão, balão de fala e carta de quiz desenhados no
Pinta. Antes era impossível por construção: `skin.kind === 'text'` retorna cedo no
`_drawSpriteBody` (`runtime/sprites.ts`), antes do ramo de imagem.

**Bloco NOVO, não campo no `sz_g2d_set_text_box`** (a régua de 02/08), por três
motivos independentes: (1) um `input_value` novo naquele bloco NÃO ficaria vazio em
projeto salvo — `migrateValueFields.ts` já cura os soquetes dele e a sombra entraria
na reabertura, que é exatamente o defeito do `random_x` que ela mandou reverter;
(2) a semântica é outra — a cor não mexe no tamanho, a imagem MANDA nele, e um
soquete que às vezes redimensiona é impossível de explicar; (3) faltava campo (a
altura do texto só faz sentido com imagem).

**`sz_g2d_set_text_image`** — "Fundo do sprite ⟨resposta⟩ com a imagem ⟨placa⟩, texto
⟨no meio⟩" (`command`, em Sprites › Texto e números). IR `g2d:setTextImage
{spriteVar, image, valign}`; `image` é string literal, como o `g2d:setImage`.
Decisões dela: **a imagem manda no tamanho** (sem deformar; o texto quebra na largura
dela menos a margem, e a placa nunca estica) e **ela escolhe a altura do texto**
(em cima / no meio / embaixo).

- ⭐⭐ **A `layoutKey` ganhou a imagem** (`nome`, `imgW`, `imgH`, `valign`). A imagem
  chega 1–2 quadros depois, como a fonte: sem isso o cache congela a medida do TEXTO
  e a placa nunca aparece no tamanho certo.
- ⭐⭐ **`sizeSource` reancora a escala.** As duas linhas que preservam um
  redimensionamento feito à mão (`sprite.w / measuredW`) viram lixo quando a medida
  troca de dono: o fator do TEXTO multiplicaria a IMAGEM. Ao mudar de `'text'` para
  `'image'` (ou o contrário), a escala volta a 1.
- ⭐ **`_scheduleSpriteImageRedraw` foi EXTRAÍDO** do `_drawSpriteBody` (era um bloco
  inline) e agora serve aos DOIS donos de imagem de um sprite — a imagem fixa e o
  fundo do texto —, cada um dizendo pelo `stillCurrent` se ainda manda quando a carga
  termina. Sem ele, um jogo sem "a cada quadro" mostraria a placa vazia para sempre.
- ⭐⭐ **O full review do mesmo dia achou que a extração estava pela METADE, e é a
  lição do lote: derivei a FUNÇÃO e deixei o ESTADO compartilhado.** `sprite._imgHooked`
  era um booleano único para os dois donos, e isso produziu dois defeitos mudos, os
  dois só visíveis em jogo SEM laço: (1) trocar de placa no meio da carga deixava a
  SEGUNDA sem agendamento nenhum (o booleano ainda estava ligado pela primeira); e
  (2) o `_cancelSpriteImageRedraw` do `setSpriteText`, que existe para soltar a
  IMAGEM FIXA, matava o redraw da PLACA — trocar o texto do botão fazia a moldura
  dele nunca aparecer. Hoje o que marca "já agendei" é o **HANDLE**
  (`sprite._hookedHandle`), um handle novo cancela o anterior e reagenda, e o
  `setSpriteText` só cancela quando o pendente É a imagem fixa. Regressões nos dois,
  com anti-vácuo na imagem fixa.
- ⚠️ **A guarda de "ainda carregando" fica no CHAMADOR, não só dentro do agendador**:
  o callback é uma closure NOVA por chamada e o `_drawSpriteBody` roda para todo
  sprite desenhado, 60× por segundo. Era uma alocação por sprite por quadro no
  caminho mais quente — a mesma classe que o `drawGroupByY` já pagou em 14/08.
- ⚠️ **`setSpriteText` não pode mais zerar a caixa de arte**: ele fazia
  `_applyArtHitbox(sprite, '')`, e trocar o texto de um botão apagaria a moldura dele.
  Hoje consulta `style.image`.
- ⚠️ **O `telaW` do `_crispDraw` é o tamanho FINAL na tela**, não a medida local: o
  desenho roda sob um `ctx.scale`, e ali medida local e tamanho natural são iguais —
  passar a local faria a placa REDUZIDA pela criança sair serrilhada.
- **Texto que não cabe TRANSBORDA e avisa uma vez** (cortar esconderia em silêncio;
  crescer contradiria a decisão dela). ⚠️ O aviso não dispara enquanto a imagem
  carrega: ali a medida ainda é a do texto e ele acusaria quem está certo.

**Parte 2 — o fundo de cor deixou de ser código digitado.** A sombra do soquete
`BACKGROUND` era `sz_val_text('transparent')`: para pintar de azul, a criança digitava
`#3b82f6`. Hoje nasce `sz_val_color_alpha` com **`ALPHA: 0`**. ⚠️ O campo mede
OPACIDADE apesar do rótulo ("0% = invisível, 100% = sólida", diz o tooltip do bloco do
núcleo; `codecs/programming/blockToIR.ts` faz `alpha: ALPHA / 100`), então alfa 0
preserva o padrão histórico de **nascer sem fundo** — um `sz_val_color` puro estrearia
o bloco com um retângulo que ninguém pediu, e o bloco existe sobretudo para quebrar
linha. O runtime ganhou `_paintsBackground`: a régua literal `'transparent'` continua
valendo (projeto salvo e código à mão) e cor com opacidade 0 também não pinta.

⭐⭐ **Duas coisas que o full review mudou aqui, e a segunda virou rede para sempre:**
1. **O rótulo do `sz_val_color_alpha` dizia o oposto do que o campo mede** ("cor ⟨⟩
   transparência ⟨N⟩ %" para uma escala em que 0 é invisível). Virou **"opacidade %"**.
   É bloco do NÚCLEO em uso, mas mexer no `message0` é seguro: não muda campo, valor,
   IR nem forma. Sem isso, a criança escolhia a cor, via o número 0 ao lado e nada
   acontecia — com um rótulo dizendo que ali havia 0% de transparência.
2. ⭐⭐ **Uma sombra de fábrica nunca pode ser de um degrau ACIMA do bloco que a
   contém**, e esta era a **única violação em toda a base**: o "Caixa de texto" é do
   Kit essencial (`iniciante-2d`) e o "cor + opacidade" era do segundo degrau. A
   sombra RENDERIZA estando ou não na paleta, então ninguém perceberia — só a criança,
   que veria a peça e não a acharia. O bloco entrou no primeiro degrau
   (`PROGRAMMING_BEGINNER_BUDGET` 25 → **26**, decisão da dona): o orçamento já estava
   furado na prática, porque a sombra fazia 26 peças aparecerem ali; contá-la acerta a
   conta em vez de inflá-la. A regra virou drift em
   **`blockly/__tests__/shadowLevels.test.ts`**, varrendo as cinco extensões, com
   anti-vácuo e a metade que morde.
⚠️ Isso NÃO muda a forma do bloco (mesmos campos, mesma IR, mesmo helper) — só o que
vem pré-encaixado; `LEGACY_VALUE_FIELDS` continua `'text'`, porque é ele que cura os
`"transparent"` que já existem. A sombra nova é composta, logo só de paleta, e o drift
`restoreShadowLiterals` a pula (só conhece literal simples).

- **QA de pixel em Chrome real** (o `bun test` roda com `ctx` dublê, que prova ordem e
  contagem e **não prova pixel**): sem placa 109×45, com placa 200×80; a faixa de 8 px
  da imagem sai com 8 px **inclusive com o texto em 3 linhas** (é o que denuncia
  deformação); nada vaza além dos 200; o texto sai em 10–29 / 28–47 / 46–65 para
  cima / meio / baixo; e a cor de fábrica (alfa 0) deixa o pixel em `0,0,0,0`.
- ⚠️ **Crase crua pela 9ª vez neste repositório**, escrevendo o comentário sobre o
  `telaW`. O `templateGuard` MORDE (verificado reinserindo-a: 1 fail contra 7 pass) —
  o erro foi não rodá-lo antes. É o primeiro comando, sempre.
- ⚠️⚠️ **O soquete do fundo aceita QUALQUER valor (`JSValue`), e a régua nova lia a
  string**: um número encaixado por engano derrubava a partida com
  `color.slice is not a function`. O Canvas sempre ignorou um `fillStyle` que não
  fosse cor — o motor não pode passar a quebrar por dado da criança. A normalização
  ficou na FRONTEIRA (`setTextBox`, como o `_spriteText` faz com o texto), com guarda
  de tipo na régua e regressão sobre número, booleano, objeto, lista, null e undefined.
- ⚠️ **O default do seletor de imagem nasce VAZIO.** Um nome de fábrica que não existe
  no projeto (`'placa'`) fazia o `loadImage` avisar "a imagem não está no projeto"
  assim que a criança arrastava o bloco: aviso acusando quem acabou de chegar, a
  classe que esta extensão já pagou cinco vezes. Os seletores opcionais dos irmãos já
  nasciam vazios.
- ⚠️ **Teste que passava por VÁCUO, achado no review**: "trocar o texto preserva a
  caixa de colisão" comparava `null` com `null`, porque o manifesto de teste não tinha
  `hitbox` nenhuma. Com a caixa medida no manifesto, ele morde (provado reinserindo o
  `_applyArtHitbox(sprite, '')` antigo).
- Contadores: blocos 283 → **284**, API 291 → **292**, arquivos 168 → **169**, catraca
  de parâmetros 1221 → **1236**, payload 486k → **501k** (teto E piso reancorados),
  Kit essencial 57 → **58**, orçamento do 1º degrau de Programação 25 → **26**. Testes
  novos: `game-2d/__tests__/textSpriteImage.test.ts` (33) e o drift
  `blockly/__tests__/shadowLevels.test.ts` (6).
- **Fora do escopo, de propósito**: exemplo novo na vitrine (mexeria no `sha256`
  travado do `examplesLoading.test.ts`) e o equivalente na gk (que não tem sprite de
  texto). O rótulo do `sz_val_color_alpha` e o degrau dele foram
  corrigidos no full review do mesmo dia (ver a Parte 2).

## Jogo 2D — o TAMANHO do sprite de texto (v1.2.0, 15/09)

Relato dela: *"acrescentamos blocos para criar sprites com texto, mas ficou faltando um
bloco para alterar o tamanho do sprite em si… para sprite de texto com imagem de fundo,
parece que não tem como"*. O bloco existia (`sz_g2d_set_size`) e funcionava com fundo de
COR; com imagem ele era **apagado em silêncio**, e por dois motivos independentes.

### ⭐⭐ A causa: o tamanho era estado DERIVADO

`_layoutSpriteText` recuperava a escala por DIVISÃO (`sprite.w / measuredW`) e, quando a
medida trocava de dono (o texto media, a imagem chegou e passou a mandar), aquele fator
virava lixo — ele multiplicaria a imagem pela razão do TEXTO. O lote de 14/09 resolveu
**reancorando**: jogava a escala fora. Está certo *para uma razão*; o erro é a razão
existir. A dicotomia ("razão errada" × "jogar fora") é falsa, e a terceira saída é parar
de derivar. ⚠️ Havia um teste CARIMBANDO o descarte (`a escala REANCORA`), o que o tornava
permanente.

Medido antes de mexer, na ordem natural dos blocos (criar o texto → pôr a placa → definir
o tamanho): pedido 300×120, entregue **200×80**. E como num jogo sem laço tudo roda de uma
vez e a imagem chega 1-2 quadros depois, **essa é a única ordem que a criança escreve**.

**O conserto:** `sizeW`/`sizeH` (0 = automático) guardam o que ela PEDIU, e `laidOutW`/
`laidOutH` guardam a saída do próprio layout. No topo do layout, `sprite.w !== laidOutW`
significa "alguém de fora escreveu": vira o tamanho pedido. No fim, `_applySpriteTextSize`
é o dono único da regra (`sizeW > 0 ? sizeW : measuredW`) e carimba a saída.
- ⭐ **Ninguém precisa avisar o layout.** `setSize`, `scaleSprite`, os kits e o modo Código
  continuam escrevendo `sprite.w` como sempre; quem detecta é o layout, comparando com a
  PRÓPRIA saída — a única régua que não depende de quem escreveu. Derivar mata a classe;
  uma marca deixada pelo `setSize` deixaria o modo Código de fora.
- `sizeSource` e a reancoragem SUMIRAM: um campo e um invariante a menos.
- ⚠️ **A aparência nasce EM DIA com o sprite** (`laidOutW: sprite.w`), que já vem com os
  32×32 do `createSprite`: com `laidOutW: 0`, a primeira leitura leria esses 32 como um
  tamanho pedido e **todo sprite de texto nasceria travado em 32**. Tem teste próprio.
- ⚠️ A saída antecipada do cache (`layoutKey === key`) também aplica o tamanho — senão o
  `setSize` feito depois da medida ficaria sem carimbo até a próxima remedição.
- **Compatibilidade**: sem `setSize`, `sizeW` fica 0 e nada muda. O único teste que mudou
  de veredito é o que carimbava o descarte.

### A semântica: o tamanho pedido MANDA (decisão dela)

"Largura 300" quer dizer 300 e continua 300 quando o texto cresce. Antes, no caminho da
COR, o tamanho virava um zoom e o sprite crescia junto com o texto — o bloco "a largura do
sprite" respondia um número que ninguém digitou, que é a mesma coisa que ela recusou no
soquete "que às vezes redimensiona". Para o texto quebrar linha em vez de espremer, a saída
é a "Caixa de texto … largura". Com imagem, as duas leituras dão o mesmo (a medida é
constante), então a mudança de comportamento é só no caminho da cor.

### A segunda causa: o bloco estava um degrau ACIMA

`sz_g2d_set_size` e `sz_g2d_scale_sprite` não estavam no Kit essencial, e o piso de
`sz_g2d_*` é DERIVADO dele: os dois caíam no Inventor enquanto os blocos de placa são do
Construtor. **Quem monta a placa não tinha o bloco na paleta.** Kit essencial 58 → **60**,
pelo precedente já escrito no `blockProfiles.test.ts` para o próprio bloco da imagem.

### Descoberta, sem duplicar na paleta

⚠️ A paleta também define a COR e a ORDEM do bloco (`blocks.ts`), então listar o mesmo tipo
em duas famílias mudaria a cor dele — e o `docDrift` proíbe bloco em dois lugares. As
alavancas foram termos de busca ("tamanho da placa", "aumentar/encolher a placa"), os
tooltips dos dois blocos, o manual e o `ai.ts` (que ainda dizia só "a imagem MANDA no
tamanho" — o Zappy responderia "não dá" à pergunta dela).

## Full review do lote acima (15/09) — ⭐⭐⭐ o texto era ESTICADO

Rodado logo depois, a pedido dela. O achado central não é regressão minha: é um defeito
ANTERIOR que eu tinha acabado de promover a Kit essencial, a tooltip e a manual, o que o
torna responsabilidade deste lote. E foi a pergunta dela no meio da revisão ("se eu definir
o tamanho da imagem, o texto escala junto?") que fechou o diagnóstico.

**Medido com um pincel que registra o `ctx.scale`** (o dublê da suíte ignorava o scale, e é
por isso que nada acusava):

| caso | escala aplicada | o que a criança via |
|---|---|---|
| cor, "oi" em 300×120 | 10,7× e 2,4× | letra esticada **4,5× mais na horizontal** |
| imagem 200×80 pedida 300×80 | 1,5× e 1× | moldura E letra esticadas |
| letra 32 → 64, sprite travado | — | 76,8 px → 83,5 px na tela: **+8,7%** |

Ou seja: com o tamanho travado, o bloco "Texto do sprite … tamanho" ficava praticamente
**MUDO** — a medida natural crescia junto e a escala desfazia na mesma proporção. É a classe
"a criança mexe e nada acontece", a mesma do rótulo da opacidade corrigido em 14/09.

⭐⭐ **A raiz: o desenho tinha UM espaço natural para tudo** (`measuredW/H`) e escalava o
conjunto até o tamanho do sprite. Para a imagem isso é o certo; para o texto não —
tipografia não se estica, se compõe dentro de uma caixa.

**Decisão dela: uma regra só — a imagem se ESTICA, o texto se COMPÕE.** E o conserto
SIMPLIFICA o desenho em vez de complicar: **o `ctx.scale` saiu inteiro**.
- O fundo (cor e imagem) preenche `sprite.w × sprite.h`, como em qualquer sprite de imagem.
- O texto é composto em coordenadas do sprite, no tamanho de letra escolhido; `align` e
  `valign` passaram a valer sobre o tamanho final (o valign passou a servir ao botão de cor
  também, de graça).
- O tamanho pedido entra na MEDIÇÃO como a caixa: o texto **reflui** na largura pedida.
  Precedência enunciável: **o tamanho pedido vence a largura do "Caixa de texto", que vence
  a da imagem** — e os três são números conhecidos antes de medir, então não há laço.
- ⚠️ `sizeW`/`sizeH` entraram na `layoutKey`: agora eles mudam a quebra de linha, e fora da
  chave o cache congelaria o texto da medida anterior.
- ⚠️ **Zero mudança para quem não pede tamanho**: ali medida e tamanho coincidem, a escala
  era 1 e a aritmética é a mesma. Travado por dois testes de anti-regressão que comparam o
  `fillText` e o `drawImage` com os valores exatos de antes.
- ⭐ O `_drawTextBackgroundImage` **perdeu** o `telaW`: ele existia só porque o desenho
  rodava sob escala e a medida local mentia sobre o tamanho na tela. Sem a escala, as duas
  são a mesma coisa — a catraca de parâmetros DESCEU 1 por causa disso.
- O aviso de transbordo passou a medir a **altura final do sprite** (`texto-nao-cabe`), então
  cobre a placa E a caixa pedida à mão, e agora "deixe o sprite maior" É uma saída válida —
  com a escala, mandar aumentar seria conselho falso, porque o texto crescia junto.

### ⭐ O bloco 285: "Multiplicar o tamanho do texto" (ideia dela, no meio do review)

Com a letra deixando de acompanhar o sprite, ela perguntou se não caberia um irmão do
"Multiplicar o tamanho do sprite" para o texto. Cabe, e por um motivo mais forte que
conveniência: **o "Texto do sprite … tamanho" é ABSOLUTO e nenhum bloco LÊ o tamanho atual
da letra**, então "dobre a placa e a letra juntas" era inexpressável sem um número mágico.
- `sz_g2d_scale_text_size` → `scaleTextSize(sprite, fator)`, com o **mesmo teto do
  setTextStyle** (512) e piso de 1 px: o valor entra pelo mesmo campo e não pode ter duas
  réguas. NÃO mexe na posição (quem recentraliza é o do sprite).
- Entrou pelo **codec da extensão** (`textIR.ts`/`textCodec.ts`), não pelas fachadas — que
  estão no teto de linhas —, e a allowlist de import é DERIVADA do catálogo, então não há
  ponto manual a esquecer ali. O `blockAudit` varre a toolbox e cobriu o bloco de graça.

### As redes novas (e a sabotagem de cada uma)

- **Nenhuma escala no sprite de texto** e **a letra vai à tela no tamanho escolhido**:
  reinserir o `ctx.scale` antigo derruba 2 (provado).
- **Toda tooltip que manda usar outro bloco cita a face REAL dele**, e **o aviso do runtime
  também** — o runtime é uma STRING, então o nome de bloco ali não era verificado por nada.
  Renomear o "Definir o tamanho do sprite" derruba as duas (provado).
- Os dois invariantes do lote anterior seguem provados por sabotagem (7 e 10 falhas).

### ⚠️ Dois limites que este review deixou registrados

1. **O manual do g2d está a ~90 caracteres do teto de 60 000** do `ExtensionManifest`. Quem
   escrever a próxima frase estoura, e o erro aparece num teste de OUTRO arquivo
   (`blockContracts.test.ts`, "nomes canônicos das áreas") com a mensagem do zod — foi
   preciso enxugar duas vezes neste lote. Texto novo ali pede corte em outro lugar.
2. **Pedir exatamente a medida automática é indistinguível de não pedir nada** (os dois
   desenham igual naquele instante, e só divergem se o texto mudar depois). Distinguir
   exigiria que cada escritor avisasse, e o modo Código ficaria de fora. Comentado no código.

⚠️ **Crase crua pela 10ª vez**, escrevendo o comentário sobre o parâmetro que eu estava
removendo. O `templateGuard` aponta em meio segundo — é o primeiro comando, sempre.

### Verde

studio **8317/0**, typecheck, biome. Contadores: blocos 284 → **285**, API 292 → **293**,
catraca de parâmetros 1236 → **1239** (+2 do `_applySpriteTextSize`, +2 do `scaleTextSize`,
−1 do `telaW`), Kit essencial 58 → **61**, manifest 1.1.0 → **1.2.0**.

## SEGUNDO full review, no mesmo dia (15/09) — a doc que eu mesma tinha escrito

Rodado sobre o review anterior, pela regra da casa (correção de review é código novo). O
achado principal está na RECEITA que a doc nova ensinava, e só apareceu porque desta vez
eu medi em vez de deduzir.

1. ⭐⭐⭐ **A receita do manual falhava ao ENCOLHER.** Eu tinha escrito "multiplique o
   tamanho do sprite e o do texto pelo mesmo número". Medido com "Vidas: 3": os dois em
   0,5 deixam a caixa em 44 e o texto de 16 px precisa de 48 — **a margem não escala
   junto**, o texto quebra em três linhas e o Console avisa. Ao CRESCER funciona (176×100
   com letra 64, sem aviso). A receita certa sem imagem é outra e mais simples: **basta
   multiplicar o texto, que a caixa acompanha sozinha** — ela é derivada da letra. Manual,
   os dois tooltips e o `ai.ts` reescritos; a receita virou teste.
2. ⭐⭐ **O aviso "o texto não cabe" citava as saídas erradas.** Ele mandava diminuir a letra
   pelo bloco de ESTILO (que pede um número absoluto) e não citava o "Multiplicar o tamanho
   do texto", que é exatamente o que resolve o caso que o próprio aviso descreve. O drift
   das faces passou a cobrar as DUAS citadas (provado por sabotagem).
3. ⭐⭐ **O tooltip do "Multiplicar o tamanho do sprite" não dizia nada sobre texto**, enquanto
   o do "Definir o tamanho" dizia. E o comportamento dele MUDOU neste lote: num sprite de
   texto ele agora mexe na CAIXA e o texto reflui dentro dela. Travado por teste.
4. ⭐⭐ **O teste central do lote passava por VÁCUO em potencial.** `expect(scale).toEqual([])`
   continuaria verde para sempre se alguém quebrasse o espião de `scale` no pincel. Ganhou a
   metade positiva: o sprite VIRADO (`facing === -1`) é o caminho real do motor que usa
   `ctx.scale(-1, 1)`, e ele prova que o espião registra.
5. ⭐ **Centralizar a frase num botão de COR já era possível** e ninguém adivinharia pelo nome
   do bloco: o "Fundo do sprite … com a imagem" com o seletor VAZIO grava só a altura do
   texto (medido: y = 60 de 120, o centro exato). Passou a importar quando a caixa deixou de
   ser justa. Virou uma frase no tooltip e um teste com anti-vácuo.
6. A **rede de travessão** mordeu uma frase minha de tooltip, e a **catraca de parâmetros**
   foi MEDIDA (1239 exatos, não estava frouxa).

⚠️⚠️ **Lição de processo, e é a mais importante:** `bun test` verde **não prova typecheck**.
Os quatro erros de tipo dos testes novos (`Api` sem o helper novo, `textAppearance` sem
`size`) só apareceram no `tsc`. Pior: `bun run typecheck | tail -4` **mascara o exit code**
(quem responde é o `tail`), e foi assim que um "TYPECHECK OK" saiu com o typecheck vermelho.
Redirecione para arquivo e leia o `$?`.

### ⚠️ Terceiro limite apertado (com os outros dois já registrados acima)

O **payload do runtime está a 0,6% do teto de gzip** (146 073 de 147 000; cru 496 534 de
501 000). O próximo lote que acrescentar runtime encosta na catraca — que tem teto E PISO de
propósito, então a saída é medir e reancorar os dois, nunca só subir o teto.

### Verde (final)

studio **8323/0**, typecheck **exit 0**, biome **exit 0** (os três conferidos pelo código de
saída, não pela última linha). **Pende QA dela no editor** — o `bun test` roda com `ctx`
dublê, que prova geometria e não prova pixel.

## Jogo 2D Avançado — ver o invisível (v0.54.0, 01/08)

Dois blocos `start-only`, ambos sobre ENXERGAR o que o motor faz:

- **`sz_gk_stage_border`** ("Mostrar a borda da tela, cor ⟨⟩ espessura ⟨4⟩", em 🧰 **O jogo** — na gk,
  🎨 Aparência é o visual dos PERSONAGENS, não do palco). ⭐ **A moldura de fábrica SAIU**: o
  `#szgk-canvas` do `buildCss()` trazia `border: 4px solid #2e2e3e`, então toda partida nascia com uma
  borda cinza que ninguém escolheu e não dava p/ tirar — e era incoerente, porque o ramo "ocupar a tela
  toda" do `resizeCanvas` a apagava (mesmo jogo, moldura num modo e não no outro). Agora o CSS não
  declara borda, o `style.border = '0'` do ramo de tela cheia sumiu junto (se ficasse, **apagaria a
  borda escolhida a cada redimensionamento**) e a escolha vive em `config.border` + `applyStageBorder()`,
  chamado também no fim do `ensureShell` — na gk o canvas só nasce no "Começar o jogo", e o bloco pode
  rodar antes. Espessura capada em 40; `box-sizing: border-box` mantém a moldura DENTRO da caixa (sem
  rolagem, sem empurrar layout, resolução interna intocada). ⚠️ Efeito colateral desejado: os exemplos
  "Profissional" perderam a moldura cinza.
- **`sz_gk_show_hitboxes`** ("Mostrar as caixas de colisão", em 🔧 **Propriedades & direção**, ao lado do
  "Caixa de colisão de …": definir e ver ficam juntos). Chave GERAL (escolha da usuária) — alcança tiros
  e inimigos de molde, que não têm nome. Liga o `debugOverlay` que já existia escondido na crase, mas o
  **`drawDebugOverlay` foi consertado**: desenhava CÍRCULOS a partir de `e.radius` enquanto tudo que o MOTOR
  resolve sozinho (sólido, tiles, plataforma one-way, bordas, golpe, varredura de pares) é RETANGULAR pela
  hitbox — o overlay MENTIA. Agora contorna `hbLeft/hbTop/hbW/hbH`, os mesmos helpers do `touching`.
  ⚠️ **Existe um caminho circular MANUAL** (anterior a este lote): o bloco `sz_gk_touching_circle` ("⟨a⟩ e
  ⟨b⟩ se encostam (círculo)?" → `touchCircle`) — um reporter que a criança põe num "se"; o motor nunca o
  chama. A v0.55.0 (abaixo) fechou a lacuna que sobrava: o overlay desenhava retângulo mesmo em quem
  perguntava pelo círculo.

## Full review do Pong + 5 facilitadores + desempenho (g2d 0.79.0, 14/08)

Ela pediu um full review do **exemplo Pong** e da extensão, com duas perguntas: *precisa
ajustar bloco para o jogo funcionar perfeitamente?* e *como está o desempenho?* Sim para a
primeira; e a segunda tinha um problema que não era do Pong, era de todo jogo.

### ⭐⭐ O teste que "jogava" o Pong nunca jogou o Pong

`examplePlaythrough.test.ts` marcava ponto **teleportando a bola** para fora (450 / −20).
Consequência: o rebote na raquete, o quique no teto e no chão, a IA do computador e as setas
**nunca rodavam com condição verdadeira** — e o `pongExample.test.ts` compensava com
`JSON.stringify(ir).toContain('"fn":"abs"')`, que prova que o TEXTO existe, não que a bola
quica. É a classe que este arquivo já catalogou cinco vezes.

⭐ **A rede pagou na primeira execução**: o caso novo do quique achou a bola **saindo 4 px do
palco**. O quique era feito à mão (`se bola.y <= 0 → vy = |vy|`) e, ao contrário do
`bounceOnEdges` do runtime, **não corrigia a posição** — vazava `|vy| − 1` px, e piorava
conforme a bola acelerava. Foi travado como `expect(vazamento).toBe(4)` com o comentário
dizendo que a linha existia para QUEBRAR quando a dívida fosse paga; ela quebrou na Etapa 3 e
virou `toBe(0)`.

### Os 5 facilitadores (283 → 288 blocos)

- **Rebater a bola na raquete** (`sz_g2d_paddle_bounce`) — eram ~110 linhas de IR no exemplo.
  ⭐ **O eixo sai da GEOMETRIA da raquete**: a bola volta pelo lado COMPRIDO (em pé = Pong,
  deitada = Breakout). É a regra que a criança lê na tela, sem campo novo e sem bloco irmão;
  um campo de eixo faria uma pergunta que ela não sabe responder antes de ver o erro.
  ⚠️ **Três coisas que o `paddleBounce` da gk NÃO tem e este precisou ter**, senão apagaríamos
  220 linhas para entregar algo pior: **guarda de aproximação** (só rebate indo na direção da
  raquete — sem ela a bola gruda vibrando dentro dela), **correção de posição** e **teto de
  velocidade** (`max(4, espessura + lado da bola)`), que é onde o túnel morre.
- **Quicar só num par de bordas** (`sz_g2d_bounce_edge_pair`, dropdown teto-e-chão /
  laterais). O par ABERTO é a passagem: é por ele que a bola sai e vira ponto, e é por isso
  que o "quicar nas bordas" (que fecha os quatro lados) nunca serviu ao Pong.
- **a largura da tela / a altura da tela** (valores). ⚠️ Não era pedido novo: `ai.ts:29` e
  `docs.ts` **já mandavam** "centralize por 'a largura da tela'". O bloco era uma promessa não
  cumprida. Devolvem o tamanho LÓGICO, nunca `canvas.width` (com DPR ou tela cheia o buffer é
  2–3× maior e a criança receberia um número que não bate com o que ela vê).
- **Mover com as setas ↑ ↓** (`sz_g2d_arrows_y`). ⭐ Lê `_dirHeld`, a camada semântica, e não a
  tecla crua: o Pong passou a funcionar com **W/S e com o pad de toque**, que antes não andavam.

⚠️ **Todos são `placement: 'command'`, não `loop-command'`**: os irmãos (`bounce_edges`,
`apply_velocity`, `arrows_x`) são `command`, e `loop-command` PROÍBE `event-body`. Gêmeos com
encaixes diferentes é armadilha — a criança troca um pelo outro e o programa recusa sem dizer
por quê. E **`blockLevels.ts` não muda**: o piso de `sz_g2d_*` é a lista `INICIANTE_2D_G2D`
(até 02/10/2026, o `ESSENTIAL_2D_BLOCK_TYPES`), então os cinco caem no iniciante-3d sozinhos.

### O Pong reescrito: 1036 → 733 linhas de IR

O rebote virou um bloco, o quique virou um bloco, as setas viraram um bloco, e o **440/300
cravado saiu das contas** (`214 = 440/2 − 6` era exatamente "o meio da tela menos meia bola").
Os `createSprite` mantêm x/y literais de propósito: ler a tela ali criaria uma dependência de
ordem invisível que a criança quebra ao reordenar blocos.

### Desempenho: o Pong não era o problema, o runtime era

Com 3 sprites o Pong não custa nada. O que **todo** jogo paga é o runtime injetado em cada
preview e cada jogo exportado. Ele estava em **459 KB** e o design doc de 02/08 registrava
~309 KB: cresceu 150 KB sem nada acusar, porque **não havia teto** — só um piso
(`templateGuard`, > 1000 chars).

- ⭐ **Catraca de payload** em `bundle.test.ts`, com **teto E PISO**. O piso é o que impede a
  catraca de só subir: encolheu mais de 10%? Baixe o teto. Sem ele, um lote de desempenho
  bem-sucedido vira folga grátis para o próximo bloco — que é exatamente como 309 viraram 459.
  A mensagem de falha imprime os maiores fragmentos de `runtime/`, então quem sobe o número vê
  QUAL arquivo cresceu.
- ⭐ **O contador de operações de contexto** (`examplePlaythroughHarness`, o `ctx` já era Proxy)
  é a métrica de desempenho que roda no CI: determinística, sem cronômetro e sem layout.
  `runtimePerf.test.ts` tem os cenários, com **anti-vácuo** (um trap removido deixaria todos em
  zero e o arquivo passaria para sempre).
- **O que melhorou, medido pelo mesmo teste**: o ajuste de nitidez de um mapa de 375 células
  saiu de **1.125 travessias de contexto para 2** (as células têm todas o mesmo tamanho, então
  a decisão é uma só para o mapa); as 400 partículas saíram de **800 `save`/`restore` para 2**;
  `tileMapCols` era O(linhas) rodando 5× por sprite por quadro e virou memoizado com a
  referência de `map.rows` como selo; e o `drawGroupByY` calcula a base uma vez por sprite em
  vez de 4 `_finiteNumber` por comparação (~6.100 chamadas por quadro com 200 sprites).
- ⚠️ **Fato honesto: o lote de desempenho SUBIU o payload em ~4,5 KB.** Ele troca bytes (uma
  vez, no download) por trabalho por quadro (60× por segundo, para sempre). A catraca foi
  reancorada no medido do fim, não no do começo.

⚠️⚠️ **Duas armadilhas que este lote pagou de novo:**
1. **Crase crua pela 8ª vez**, escrevendo o comentário sobre `canvas.width` dentro do runtime.
   O sintoma foi `Expected ";" but found "canvas"`; `templateGuard` sozinho apontou em meio
   segundo. **É sempre o primeiro comando quando a suíte quebrar ou pendurar.**
2. **`Image` de mentira vazando entre arquivos**: o registro de módulos do `bun test` não é
   isolado, e uma `Image` trocada num teste novo fez o `playAnimOnce` do Jogo 2D AVANÇADO
   falhar — um teste distante, por motivo nenhum. `afterAll` restaurando é obrigatório.

### O que foi medido e NÃO feito, de propósito

- ⚠️ **Trocar `save`/`restore` por translate/untranslate no desenho de peça vetorial** era o
  maior número do levantamento (245 peças × 3 travessias = 19% do quadro do Reino Zero). **A
  premissa estava errada**: a peça usa uma figura autorada pela CRIANÇA (`defineShape`), e os
  blocos de Canvas do núcleo funcionam lá dentro — ou seja, ela pode chamar `rotate`, e
  desfazer só a translação vazaria a rotação. Está comentado no código para ninguém tentar.
- **`_motionPreviousPosition` alocando objeto** (400 por quadro num grupo de 200) e o Set +
  `Array.from().sort()` do terreno espacial: ficam para um lote próprio, porque mexem em
  FÍSICA e o retorno é menor que o dos itens acima.
- **Memoizar a fonte do HUD**: medido, **1 escrita de `ctx.font` por quadro**. Não paga o diff.

### Full review do lote acima (14/08) — dois defeitos meus, os dois mudos

Rodada adversarial sobre o que eu tinha acabado de escrever. Os dois achados de verdade são
**meus, deste lote**, e nenhum dos dois quebrava um teste.

1. ⭐⭐ **O aumento de velocidade era COMPOSTO, e transformava o Pong em outro jogo.** Eu pus
   `paddleBounce(bola, jogador, 8)` lendo "8" como "um tiquinho mais rápido"; ele é 8% **sobre
   a velocidade atual**, então cada rebatida multiplica. Simulado: a bola sai de 3,9 e chega a
   **16,8 em 20 trocas** — quatro vezes mais rápida, muito além do teto de tolerância humana, e
   o Pong ANTIGO acelerava de forma quase linear (~9 no mesmo ponto). Ou seja, o facilitador
   que existia para preservar a mecânica a REESCREVEU. Em 4%: 3,7 / 5,3 / 7,9 / 11,7 ao longo
   de 30 trocas, que é a curva do jogo original. ⚠️ Nenhum teste pegaria — todos aferiam que a
   bola VOLTOU, e ela voltava.
2. ⭐⭐ **Uma exceção no meio do mapa de peças deixava o modo pixel LIGADO para sempre.** O lote
   de desempenho trocou "ligar e desligar a nitidez por célula" por "ligar uma vez, desligar no
   fim" — e o desligar ficou fora de `finally`. Uma linha malformada no mapa (o `rows[1] = null`
   do teste) escapa pelo meio e **toda imagem desenhada depois, no jogo inteiro, sai
   serrilhada**, sem erro e sem volta. É a troca clássica de otimizar por lote: o estado passa a
   ter uma janela em que alguém pode sair no meio. ⚠️ A primeira versão do teste NÃO mordia (o
   `_crispDraw` engole a exceção do desenho e eu asseria no lugar errado); a que vale afirma o
   estado no instante seguinte à exceção, e está provada — sem o `finally` dá 6 passa / 1 falha.

**Corrigido também, achado lendo o próprio diff:**
- ⭐ **A minha otimização do `drawGroupByY` trocou 6.100 chamadas por 200 alocações POR QUADRO**
  (um par `{ sprite, base }` por item), e lixo de GC é o custo que este runtime menos pode
  pagar. A base foi para um campo do sprite (`_depthKey`), como o resto do runtime já faz:
  zero objeto novo e a ordem intacta.
- **Três `case` faltando no coletor de identificadores** (`generators/js.ts`) para os helpers
  novos. Não era defeito ATIVO — provei gerando código com um nome que precisa de normalização
  (`a bola da vovó` → `a_bola_da_vov_`, usado certo nas três chamadas) —, mas a ausência é a
  bomba-relógio da cadeia: o dia em que um deles receber uma variável NOVA, o gerador renomeia
  errado. Somados.

**Redes novas** (as duas provadas com a metade que FALHA):
- **Casos degenerados do rebate**, que nenhum teste "normal" cobre e que a criança faz: bola
  PARADA encostando (sai a 1, empurrada para fora, sem NaN), raquete QUADRADA (o empate manda
  pelo eixo em que a bola vinha mais rápido), bola MAIOR que a raquete, e `9999` digitado no
  soquete — o teto anti-túnel segura em **24** exatos (espessura + lado).
- ⭐ **O dropdown do par de bordas contra o contrato**, nas duas direções. A auditoria genérica
  só cobre "opção que não existe no enum"; a perigosa é a inversa, e este repositório já a
  pagou nos inimigos. Provado: com um terceiro par no contrato, 48 passa / 2 falha.
  ⚠️ O runtime é a TERCEIRA cópia e a dele é **implícita** — `bounceOnEdgePair` desvia em
  `'left-right'` e deixa todo o resto cair no ramo do teto e chão. Correto para dois valores,
  defeito mudo no terceiro. Como o ramo que falta não existe no código, o que trava é a
  CONTAGEM.

**Conferido e limpo** (registrado para não reabrir): `arrowsY` é espelho fiel do `arrowsX`,
inclusive por não mexer no estado de chão; `bounceOnEdgePair` usa o MESMO `_visibleWorldRect` do
irmão de 4 bordas, então a câmera se comporta igual; `stageWidth()` só cai para `canvas.width`
quando não há tamanho lógico, e nesse caso os dois coincidem; e o cache de `tileMapCols` é selado
pela referência de `rows`, que nada no runtime muta no lugar. E a Ponte: valor válido volta como
bloco, `"topo"` e `""` viram `memberCall` — a criança vê o código que escreveu, sem coerção.

⚠️ **Achado ADJACENTE, não é deste lote e não foi mexido:** `reinoZeroPlaythrough.test.ts`
(commitado em `d1f0f051`) tem testes colados no **timeout padrão de 5 s** do bun — `nada somente
nas fases aquáticas` mede 3,9 s sozinho e passa de 5 s quando roda junto de outros arquivos. O
sintoma é uma falha que **muda de teste a cada execução** e some ao rodar o arquivo isolado
(37/37 em 30 s). Não é lógica: é `medirSubida` montando três harnesses e jogando até a fase 26.
Conserto barato = timeout explícito nos dois mais pesados; conserto melhor = reaproveitar
harness. Fica para ela decidir, por ser teste de outro lote.

## Escolher a fonte do jogo + tela feita de imagem (g2d 0.75.0 / gk 0.59.0, 12/08)

Dois pedidos dela, os dois sobre a cara do jogo que a criança monta: **poder mostrar uma tela
cheia com um desenho dela** (abertura, vitória, fim) e **escolher a letra** entre cinco — Baloo 2,
Nunito, Press Start 2P, Bungee e Fredoka. Alcance decidido por ela: a fonte nas **duas** extensões
de jogo 2D; a tela de imagem **só na básica** (a avançada já tinha o `sz_gk_set_screen_bg`).

### ⭐⭐ A fonte não é do runtime — é de quem MONTA o documento

O desenho anterior embutia a Baloo 2 dentro do runtime de **quatro** extensões (~45 KB de base64
em cada `sz-ext/*.js` exportado). Cinco fontes por esse caminho seriam ~170 KB em todo jogo.

A primeira ideia era um **alias estável de família** (`"SZ Jogo", "Baloo 2", …`) trocando só o
woff2 por trás, para não mexer nos 34 `ctx.font` nem nos 30 `var(--sz-game-ui-font)`. **Foi
descartada por um motivo que só aparece pensando na cascata:** caractere fora do `unicode-range`
cai na PRÓXIMA família da lista, então numa máquina com a Baloo instalada a criança que escolhesse
Press Start 2P veria Baloo no meio da palavra.

O desenho que ficou tira o carregamento do runtime: `preview/bootstrap.ts` injeta um
`<style>` com a fonte ESCOLHIDA (um chunk por fonte, `import()` estático por id) e publica
`window.SZGameUIFont = { id, family }`. Os quatro runtimes só LEEM a família, defensivamente
(`(window.SZGameUIFont && window.SZGameUIFont.family) || 'sans-serif'`). No export, a mesma CSS
vira `public/sz-font.css` + `public/sz-font.js`, antes dos scripts de extensão.

⚠️ **Sem CDN, e isso é regra da casa:** o perfil `strict` da CSP (o do player público do Mural)
bloqueia `font-src https:` E `style-src https:`. Fonte de CDN funcionaria no editor e falharia em
SILÊNCIO na página de jogar.

### O bloco é uma DECLARAÇÃO; o runtime só confere

`sz_g2d_use_font` / `sz_gk_use_font` ("Usar a fonte ⟨X⟩", start-only). Quem lê a escolha é o
`gameUiFonts/resolve.ts`, ANTES de o jogo existir: varre a IR atrás de `g2d:useFont`/`gk:useFont`
(pilha explícita e `WeakSet` — a IR do Reino Zero passa de 30 mil nós) e cai no `script.js` por
regex quando não há IR (snapshot do Mural, hidratação pendente). **O último vence.**

- ⚠️ **A pilha é LIFO**, então empilhar os filhos na ordem natural fazia "o último vence" devolver
  o PRIMEIRO bloco. Empilhar ao contrário; o teste pegou.
- Por isso o `useFont` do runtime **não troca nada**: ele compara o que o bloco pediu com o que
  chegou e AVISA quando diverge — que é o caso da escolha não-estática (bloco dentro de um "se",
  nome vindo de variável). Sem o aviso, a criança troca a fonte e nada acontece.
- ⚠️ O schema usa **`z.enum`**, não texto livre, e o parser recusa nome fora do catálogo: um id
  desconhecido faria o `FieldDropdown` coagir para a PRIMEIRA opção, **trocando a fonte da criança
  em silêncio**. Recusado, o trecho vira "código avançado" e ela vê o que escreveu.
- **O que a fonte NÃO alcança:** `drawPixelText`/`drawPixelScore` são glifos bitmap desenhados
  célula a célula (é o HUD do Reino Zero). Está dito no tooltip e no manual.

### ⭐ O defeito mudo que o lint achou: a fonte não chegava ao preview do EDITOR

O `PreviewIframe` **esperava** o pacote da fonte (`gameUiFontReady` segura o render) e depois
montava o documento **sem passá-lo**. Nada quebrava: o jogo EXPORTADO saía com a letra certa (outro
caminho) e o preview ficava na de sempre — ou seja, a criança escolhia e não via diferença. Quem
apontou foi o `useExhaustiveDependencies` do biome, reclamando de uma dependência não declarada.
Regressão em `PreviewIframe.test.tsx`, andando pelo caminho do editor.
⚠️ O teste precisa de **extensão instalada**: projeto sem nenhuma não recebe fonte de propósito
(ela é do HUD dos motores; mandá-la seria payload à toa numa página de HTML e CSS).

### A tela feita de imagem (só na básica)

`sz_g2d_show_image_screen` ("Mostrar a tela com a imagem ⟨X⟩", por-quadro como o
`sz_g2d_draw_backdrop`). O runtime reusa o `_paintBackdrop` (cobrir sem deformar) e **acrescenta o
`_announceScreen`** — ⭐ é isso que justifica o bloco existir em vez de "use o Desenhar o cenário":
o cenário não FALA, então uma tela de vitória montada com ele é invisível para quem usa leitor de
tela, e o jogo mudaria de estado sem ninguém saber.

**Na avançada nada foi construído:** o `sz_gk_set_screen_bg` ("Na tela ⟨pausa⟩, pôr fundo cor ⟨⟩ e
imagem ⟨⟩", em 🖼️ Telas) já faz isso, com `background-size: cover`.

### ⭐⭐ A união da IR tem TETO, e este lote foi quem bateu nele

O `bun test` fica verde e o **`tsc` estoura**: `TS2590 — Expression produces a union type that
is too complex to represent`, espalhado por uma dúzia de arquivos que só ENCOSTAM na IR
(`generators/js.ts`, `ir/behavior.ts`, `blockly/workspaceState.ts`, testes…). Os lugares
acusados **mudam de uma rodada para outra**, que é a assinatura de um limite global.

**Como foi atribuído, e vale como receita**: um `git worktree` do HEAD limpo (com
`node_modules` por junção, sem reinstalar) typechecou **verde**; a mesma árvore com **quatro
membros de mentira** somados à união reproduziu o erro IDÊNTICO, nos mesmos lugares. Ou seja:
não era a forma do que este lote somou, era a CONTAGEM — qualquer bloco novo, de qualquer
extensão, teria batido igual.

**O mecanismo, lido do compilador e confirmado por trace** (`tsc --generateTrace`): o evento é
`removeSubtypes_DepthLimit`. A redução de subtipos, que o TypeScript faz ao construir uma união
(o supertipo comum de um literal de array, por exemplo), compara os membros **par a par** e
desiste em **100.000 comparações** — custo quadrático no número de membros. `JSStatement`
estava com **984 membros no HEAD** (passa) e foi para **988** (não passa). O limite é do
compilador (TS 5.9), não configurável.

⚠️ **A tentativa que NÃO funcionou, para ninguém repetir**: trocar `JSStatementCommon & {…}`
por objeto puro com `__id?: string` inline nos 982 membros. Interseção não era o custo; com 20
membros a mais o erro voltou igual.

**O conserto: menos MEMBROS, fundindo os contíguos de forma idêntica** — idioma que o arquivo
já usava (`gk:saveCampaign | gk:loadCampaign | gk:deleteCampaignSave` sempre foi um membro só).
São 44 fusões, **988 → 944**, e a leitura por domínio fica intacta porque só se funde o que já
era vizinho: `{ type: 'somPlay' | 'somStop' | 'somPlayMusic'; name: string }`.
- ⚠️ **Não funda tipo usado em `Extract<JSStatement, { type: 'X' }>`**: com a união no
  discriminante o `Extract` devolve `never` (hoje: `memberCall`, `memberSet`, `rawJS`, `if`,
  `while`, `tryCatch`, `classDecl`, `animationLoop`, `forRange`, `doWhile`, `fetchJson`,
  `g2d:afterSeconds`, `g2d:everySeconds`, `g2d:createTileMap`, `g2d:defineEnemyType`,
  `gk:everySeconds` — conferidos um a um).
- ⭐ Fundir **melhora o estreitamento** e isso desenterrou um defeito real: com a união menor o
  TypeScript passou a estreitar `'body' in loop`, e ali existem statements cujo `body` é TEXTO
  (o totem e a porta do Mundo 3D). O teste do "Jogar meu mapa" perguntava pela PROPRIEDADE;
  agora pergunta pelo TIPO.
- **Ainda cabem ~110 fusões** (famílias de mesma forma não-contíguas), se um dia precisar de
  mais espaço. Cada bloco novo custa 1 membro; hoje há **40 de folga** sobre o HEAD.

### ⚠️ Duas armadilhas de arquitetura que este lote pagou

1. **As fachadas estão no teto de linhas** (`generators/__tests__/architecture.test.ts`:
   `parsers/js.ts` ≤ 14 100, `ir/schema.ts` ≤ 12 800, `buildIR.ts` ≤ 9 400 — as duas primeiras com
   UMA linha de folga). Os codecs novos moram na extensão (`game-2d/classicCodec.ts` e o novo
   `game-2d-advanced/uiFontCodec.ts`); o `uiFontCodec` alcança `buildIR`/`parsers` pelo despachante
   que a gk já tinha (`campaignBlockCodec`/`campaignParserCodec`), sem crescer uma linha.
2. ⭐ **`ctx.font` NÃO resolve custom property.** `campaign.ts:452` e `:497` faziam
   `ctx2d.font = 'bold 12px var(--sz-game-ui-font)'`: o setter DESCARTA e o texto sai na fonte
   anterior — falha muda, sem erro e sem aviso. Quem tem o nome resolvido é o `_szGameUIFont`.
   Virou drift em `uiFont.test.ts` (com a metade que tem que MORDER), e `.style.font` fica de fora
   de propósito: ali a variável resolve, e o Mundo 3D usa esse caminho.

Contadores: gk 363 → **364** blocos, manifests g2d `0.75.0` e gk `0.59.0`.

## Full review do Reino Zero Pro + Jogo 2D Avançado (gk v0.60.0, 14/08)

A régua veio dela com todas as letras: *"a ideia do Reino Zero era ser uma réplica
autoral do Super Mario"*, mais desempenho. Escopo escolhido por ela: **defeitos +
lacunas baratas**, e em desempenho **medir, consertar e travar**.

### ⭐⭐ A raiz: o carro-chefe da extensão não tinha UM teste que jogasse

O Pro é o maior exemplo da gk (32 fases), e **nenhum teste jogava**: o
`reinoZeroProExample.test.ts` é estático, o `proCampaign.test.ts` roda quadros num
quarto sintético 16×8 que só empresta o id `'reino-zero-pro'`, e o e2e atravessa as
fases por **teleporte** (`api.placeCharacter`). É a mesma raiz que o irmão g2d pagou
em 12/08 — *os testes asseriam que a bala NASCEU, nunca que ACERTOU* — e aqui ela
era mais larga: **nenhum inimigo da campanha jamais foi exercido**.

- **Inspetor de campanha** pela porta que já existia (`__SZSTUDIO_RUNTIME_INSPECTORS`,
  opt-in do host, ausente no jogo exportado da criança): sem ele, `proCampaign.entities`
  era inobservável e "o espinho não fez nada" era inverificável.
- **`__tests__/campaignHarness.ts`** joga quadro a quadro pelo caminho REAL da
  entrada (tecla → `keys` → `sampleProfessionalActions` → `proActionDown`).
  ⚠️ Escrever em `proActionDown` direto deixaria o teste cego para regressão de
  binding, que foi o que o g2d pagou com o pad de toque em 13/08.
- **Os oito testes que jogam nasceram VERMELHOS** contra o motor de então. Essa é a
  prova fail-first, e é o que separa uma rede de um enfeite.

### Os consertos do motor (`runtime/campaign.ts`)

1. ⭐⭐ **Inimigo de chão não tinha gravidade.** As entidades da fase nascem alinhadas
   ao TILE e o bicho tem 14 px numa célula de 16: ele **nunca** nasce apoiado. Sem
   queda, a sonda de beirada (`y + h + 2`) lia vazio a cada quadro e **todo walker,
   espinho e casco invertia a direção sessenta vezes por segundo e tremia parado**.
   Em jogo: o inimigo que nunca vem para cima de você. `proGroundEntity` faz os três
   caírem com a MESMA gravidade do herói. ⚠️ Chefe e voador ficam de fora de
   propósito — os dois escrevem o próprio `y` por seno, e o `proCampaign.test.ts`
   (que estaciona um chefe no ar) segue verde **sem uma edição**, que era a condição
   de guarda do lote.
2. ⭐⭐ **`spiky` estava fora do bloco de contato: encostar num espinho não fazia
   NADA.** A guarda de baixo (`stomp && kind !== 'spiky'`) era código morto, e um
   teste travava a EXISTÊNCIA do inimigo no-op. Agora ele cobra vida inclusive na
   pisada — o que quatro evidências independentes já diziam ser a intenção (rótulo do
   catálogo, a guarda morta, a cor da peça de perigo e o irmão clássico).
3. ⭐⭐ **O casco estava invertido**, exatamente como o g2d antes de 13/08: pisar
   DISPARAVA, a segunda pisada MATAVA, e um casco andando cobrava vida de quem o
   chutou. Agora são três fases (anda / recolhido / chutado): pisar sempre PARA,
   encostar num casco parado CHUTA, e quem chutou tem `gracaDoChute` para sair de
   perto. ⚠️ A graça também cobre a sobreposição do PRÓPRIO pisão — o herói sobe a
   −180 e leva ~2 quadros para desencostar; sem ela, toda pisada saía chutada no
   quadro seguinte. ⚠️ `kickGrace = 0` no `proEntityFromSpec`: o pool recicla.
4. ⭐ **A sonda de parede conferia só `'#'`** enquanto o tilemap declarava `#`, `B` e
   `?` sólidos: o bicho **atravessava tijolo e bloco de prêmio**, e só o herói era
   barrado. Hoje as duas pontas leem a mesma tabela (`proTileBlocks`/`proTileSupports`)
   e o mapa que o motor monta é DERIVADO dela.
5. **Duas mortes de chefe e um aviso só**: derrubar o guardião com a estrela pulava o
   `guardiao` que a criança ligou. `proDefeatEnemy` é o dono único da morte.
6. **`PRO_PHYSICS` saiu para `campaignPhysics.ts`** e é interpolado no runtime (molde
   do `campaignEntityCatalog.ts`). Sem isso um teste de geometria COPIA a altura do
   pulo, e teste que copia a premissa mede a si mesmo.

### As 32 fases: de resto de divisão para planta escrita à mão

- ⭐⭐ As grades saíam de `col += 14 + order`, com poço quando `world === 3` e prêmio
  quando `col % 2 === 0`. Ninguém tinha escolhido um poço, um cano ou uma fileira de
  moeda em fase nenhuma, e a única checagem de geometria era "a gema não está dentro
  de sólido", **numa célula só**. Agora são `PRO_STAGE_PLANS`, 32 plantas
  (`examples/reinoZeroProLevels.ts`).
- ⭐⭐ **O TEMA saiu do MUNDO e passou para o TIPO da fase** (superfície /
  subterrâneo / água / castelo). Era isso que fazia 1-1, 1-2, 1-3 e 1-4 dividirem o
  mesmo céu. São os MESMOS oito nomes (4 tipos × duas metades da jornada), então a IR
  não cresce um byte.
- ⚠️ **O `y` de toda entidade de chão é DERIVADO** (`groundRowAt`), nunca autorado. É
  o maior anteparo contra a classe inteira: bicho na rocha, moeda no cano, prêmio no
  poço.
- ⚠️ **A ALTURA das plataformas e dos prêmios também não é autorada.** O pulo sobe
  205²/(2·520) = 40 px, ou **2,5 células**: plataforma a 4 é decoração, e a moeda em
  cima dela é promessa que o jogo não cumpre. A primeira leva das plantas usava 4 a 9
  e **as 32 reprovaram**.
- ⚠️ **Colisão de célula LANÇA na construção** (menos moeda, que é descartada em
  silêncio). O silêncio para todo mundo custou caro: o checkpoint da 1-2 caía na
  mesma célula de um espinho e sumia — a fase inteira ficava sem ponto de retorno,
  sem erro nenhum.

### As invariantes I1–I11, e o que elas acharam

`__tests__/proStageGeometry.ts` + `reinoZeroProGeometry.test.ts`, escritas ANTES de
eu confiar nas plantas — e elas acharam **81 defeitos nas minhas próprias 32 fases**
na primeira rodada. Cada uma tem o par que MORDE.

- **I4/I5** derivam o alcance do pulo da FÍSICA, nunca de um número copiado. O par
  obrigatório: um poço de 9 células que a rede RECUSA e a mesma fase com plataforma
  móvel que ela ACEITA.
- ⚠️ **`linhaDoChao` sobe a partir do piso, e não desce do topo.** A primeira versão
  descia, e um bloco de prêmio flutuando quatro linhas acima passava a ser "o chão
  daquela coluna": todo degrau virava paredão e a checagem reprovou as 32 de uma vez.
  Prêmio empurra, mas **não é piso**.
- **I6** (`pedidas × ocupadas`) é a rede de "a plataforma apagou o prêmio" — no irmão
  clássico 6 de 9 sumiam. ⚠️ Prêmio e plataforma moram na MESMA altura, então alguém
  tem que perder; perde o prêmio DE PROPÓSITO, porque é ele que a I6 conta.
  Plataforma encurtada em silêncio não teria rede nenhuma.
- **I11** é a mais barata e a mais frustrante de faltar: a coisa boa que a criança VÊ
  e nunca pega. ⚠️ Coluna sem superfície fica de fora, e não por descuido — moeda
  sobre poço se pega em pleno voo.
- **Os dois testes que TRANCAVAM defeito foram reescritos**: o do tema (`new
  Set(themes).size === 8` passa igual nos dois esquemas) virou tabela fase a fase com
  asserções que falham no esquema antigo **nas duas direções**; e o do elenco trocou
  presença por quantidade e distribuição — presença é satisfeita por um inimigo
  no-op, que foi exatamente o que trancou o espinho.

### Desempenho: medido, consertado e travado

A rede é uma **sonda de trabalho** no runtime (`perf`, lida pela porta
`game-2d-advanced:perf`) com contadores DETERMINÍSTICOS, e não milissegundos:
relógio em CI é ruído, e o que um lote de desempenho precisa provar é que o
TRABALHO caiu. `__tests__/framePerf.test.ts` trava os números; lote que não é de
desempenho tem que deixá-los iguais.

| | antes | depois | ganho |
|---|---|---|---|
| `overlapGroups`, 300×300 espalhados | **20,3 ms** | **0,295 ms** | **80×** |
| idem, com hitbox redonda | 33,6 ms | ~0,3 ms | ~100× |
| `drawDebugOverlay`, 3200 entidades | **1,40 ms** | **0,146 ms** | **9,6×** |
| a sonda, na cena travada | 1600 pares | **150** | — |
| idem, comparações do overlay | 55 para 11 caixas | **0** | — |
| `drawTilemap`, varredura de linhas | 1,8 µs | ~0 | **não é gargalo** |

- ⚠️ **O broad-phase do g2d é o ERRADO para portar**: `_overlapBroadPhase` ordena por
  borda e ainda varre m/2 por item — medido aqui rende **1,2×**, porque o `touching`
  da gk já é inline-otimizado. O certo é o índice por CÉLULAS, que vive em
  `runtime/overlapIndex.ts`.
- ⚠️⚠️ **O círculo NÃO é a caixa.** O bloco "forma redonda, raio 40" num sprite 32×32
  põe o círculo 24 px para FORA dela: um índice que recortasse pela caixa
  **rejeitaria acerto de verdade**, e o modo de falha é MUDO (o jogo só deixa de
  contar ponto). Por isso o recorte usa `_shapeLeft/_shapeTop/_shapeRight/_shapeBottom`,
  e há anti-vácuo próprio — nenhum outro caso exercita essa geometria.
- ⚠️ **A equivalência assere ORDEM, não só conjunto**: a parada quando o A é recolhido
  torna a ordem observável no placar da criança.
- ⚠️ **NÃO copiar o corte `sameGroup && index >= i` do g2d**: o mesmo molde nos dois
  lados dispara cada par DUAS vezes, e metade dos jogos de molde único sentiria como
  "parou de contar". A dobra é o comportamento de hoje e está travada.
- ⚠️ **O limiar (1600 = 40×40) tem teste exato**, senão um contador travado em zero
  passaria no teste de "cortou trabalho".
- ⚠️ **O carimbo de passada do overlay não pode ser o contador de quadros**: com
  simulação fixa um quadro pode rodar ZERO passos, e o overlay piscaria.
- **Onde o custo de quadro realmente mora, para a próxima rodada:** `stepSystems`
  roda 13 subsistemas incondicionalmente por quadro e `drawByDepth` ordena toda
  entidade viva. Maiores que tudo acima.

### As guardas que faltavam (e que este lote descobriu que faltavam)

- **`templateGuard` DERIVADO** de `readdirSync`, com allowlist de interpolação por
  DECLARAÇÃO (o `campaignInput.ts` exporta duas consts) e o anti-vácuo `it('a regra
  MORDE')`, que a gk não tinha — no arquivo cujo próprio cabeçalho registra sete
  quedas na crase crua. ⚠️⚠️ **Este lote caiu nela mais três vezes**, sempre
  escrevendo comentário sobre o conserto anterior. O sintoma é a suíte PENDURAR
  (600 s, sem erro); `bun test .../templateGuard.test.ts` aponta arquivo e linha em
  meio segundo, e é o **primeiro comando** quando a suíte pendurar.
- **`runtimeArchitecture.test.ts`** pela AST: 9 domínios derivados, sem duplicata, e
  **nenhum hook órfão** — a gk só dispara `resetGame`, `resetProject` e
  `projectReady`, e um hook com nome que ninguém chama não limpa nada e ainda parece
  que limpa.
- **Catraca de parâmetros** (hoje 1145), com a conta de CADA subida escrita no
  comentário. Ela existe porque o `GameKitKnownApi` declara 110 dos 383 métodos
  enumeráveis: o teste de assinatura cobre 29% da API, e ler o verde dele como "a API
  está guardada" é o erro que a catraca dificulta.
- **`bundle.test.ts`** e a doc como provider PREGUIÇOSO (−21% no bundle, −31% gzip).

### Full review do lote acima (15/08) — 5 achados, um deles grave

Rodada logo depois de fechar os seis lotes. Correção de review é código novo e
merece review, e desta vez isso pagou o achado mais caro da série.

1. ⭐⭐⭐ **A camada vertical inteira das 32 fases era decoração, e três fases eram
   INTRANSPONÍVEIS.** O pulo sobe 40 px (2,5 células) e eu usei UMA constante em 3
   para tudo. Medido no motor, com o pulo segurado até o topo: plataforma a **2
   células → pousa**; a 3 e a 4 → **nunca pousa**. Como a plataforma móvel também
   nascia a 3 (numa linha FIXA, ainda por cima), os poços de 8 a 10 células da
   3-2, 6-2 e 8-3 viravam parede: o piloto automático morria com **0 vidas dentro
   do buraco**. A/B com o mesmo piloto: a 3-2 parava na coluna **26,8** e passou a
   chegar na **46,7**.
   ⚠️⚠️ **E as invariantes aprovavam.** A I11 media o alcance do CORPO (que serve
   à moeda, colhida de passagem) e nunca o do PÉ (que serve à plataforma, em que
   se POUSA); a I4 e a I5 aceitavam poço largo só porque uma móvel tinha sido
   **declarada** perto dele, sem conferir se dava para subir nela. Fix: duas
   constantes (`ALTURA_DA_PLATAFORMA = 2` do pé, `ALTURA_DO_PREMIO = 3` da
   cabeçada), a móvel derivada do chão da BEIRADA, e a **I12** nova cobrando as
   duas coisas.
2. ⭐⭐ **Regressão que a gravidade dos inimigos criou**: casco chutado de uma
   beirada caía **para sempre** — medido, y = 8652 e vy = 2973 depois de dez
   segundos, ainda "ativo", pagando passo todo quadro. Antes da gravidade nada
   caía, então isto não podia acontecer. É a mesma classe que o irmão g2d
   catalogou em 12/08 com o inimigo que voa. Fix: quem passa do piso do palco vai
   pelo `proDefeatEnemy`, o dono único da morte.
3. ⭐ **`perf.comparacoes` virou contador MORTO** e ninguém viu: depois do carimbo
   de passada ele ficou com ZERO sites de escrita, e `expect(...).toBe(0)` passava
   por vácuo em dois testes — exatamente o "número decorativo" contra o qual o
   comentário ao lado avisava. Virou `visitas`, que conta quem chegou ao
   contorno; a diferença entre `visitas` e `caixas` É a de-duplicação acontecendo.
4. **Duas réguas para "a móvel cruza o poço"**: a I4 comparava `x ± range` com o
   intervalo e a I5 usava `|x − col| <= vão + 4`. Mesma pergunta, duas respostas —
   é assim que uma passa a aprovar o que a outra reprovaria. Virou `movelCobre`,
   consumida pelas duas.
5. ⚠️ **O piloto automático media a si mesmo.** Ele soltava o pulo em 5 passos, e
   o corte de altura variável deixava o salto em ~25 px em vez de 40. Um piloto
   fraco reprova fase boa e — pior — foi ele que **aprovou** as três fases
   quebradas, porque morria antes de chegar nelas. Agora ele segura o pulo até o
   topo.

**Conferido e NÃO é defeito:** o `_hbShape` redondo no índice espacial (tem
anti-vácuo próprio e a geometria bate); a reentrância do índice (o rascunho vive
dentro do objeto, então "para cada par" aninhado não se atropela); prêmio a 3
células continua levando cabeçada (a cabeça varre os 40 px inteiros, medido); e
o `entity.vx = 0` do casco recolhido é cosmético — quem move o casco é
`entity.x +=`, não a velocidade.

**Declarado, com a diferença medida:** o índice congela as CÉLULAS no começo da
varredura, então um B que o corpo da criança TELEPORTE para perto de um A ainda
não visitado não é encontrado naquela passada (o laço duplo lia posição viva). O
caso é raro de propósito e o índice só entra acima de 1600 pares.

### O que fica de fora, declarado

- **Mecânicas do jogo de referência**: mastro que paga por altura, estrela de
  invencibilidade solta por bloco `?`, planta do cano, som, partículas, segunda
  jornada, elenco nomeado por fase, casco chutado matando outros inimigos.
- **Impulso do pulo escalar com a velocidade** — é *feel*, e invalidaria os limiares
  de I4/I5. As invariantes deste lote são o que torna esse ajuste barato depois.
- **O cache do `_mapCols`** fica SEM teste, e é escolha declarada: montar o ramo do
  mapa-cenário do RPG num teste custa mais do que os 1,8 µs que ele poupa.
- ⚠️ **Orçamento de celular fraco não é verificável em CI** (CI é desktop). O teto de
  90 mil pares foi escolhido pensando em aparelho fraco, e nada aqui prova isso.
- ⚠️ **Tempo de quadro em navegador visível não saiu desta sessão**: o painel fica
  oculto (`visibilityState: 'hidden'`), o rAF é estrangulado e print não sai. O
  contrato do Playwright (`e2e/reino-zero-pro-performance.spec.ts`) está escrito e os
  contadores determinísticos travam sem harvest, mas **quem vai ver o número num
  browser visível é ela**.
- ⚠️ **`onGround` do herói PISCA em quem está parado** (ele afunda 0,15 px por quadro
  e só colide de dois em dois). É inofensivo — o tempo de coiote cobre o pulo —, mas
  teste que o leia direto fica intermitente; a régua certa é "está apoiado no piso".

## Jogo 2D Avançado — a caixa pode ser REDONDA (v0.55.0, 01/08)

"O hitbox sempre é retângulo? Não seria possível escolher para cada sprite?" Agora dá, com uma promessa
ESTREITA de propósito: **o círculo vale para ENCOSTAR** (o bloco "se encostam?", o "para cada par que se
encosta", o golpe `didHit`, o pisar `stompKill` e o clique `pointIn`). **Empurrão sólido, tiles,
plataforma e bordas seguem quadrados** — `resolveSolid` empurra pelo menor eixo de sobreposição, conta que
não existe em círculo, e trocá-la mexeria em todo jogo de plataforma que já existe. Região e "porcentagem
de sobreposição" também ficam de fora (esta pediria a área de círculo ∩ retângulo). A escolha está
registrada no comentário do `setHitbox`, junto do "bordas são sobre o DESENHO".

⭐ **O alcance real é pequeno porque encostar passa por UMA função:** `touching(a,b)` e seus 3 chamadores.
O caminho quente fica INTACTO — `if (a._hbShape || b._hbShape)` desvia para `touchingByShape` e o AABB
inline de sempre continua sendo o que roda nos ~90 mil pares/quadro de dois enxames cheios.

- Campo `_hbShape` (`''` = retângulo, `'circulo'`), nascendo nos 3 pontos dos irmãos `_hb*`
  (`createCharacter`, `blankEntity`, reset do `spawnFromMold`) e NÃO tocado pelo `resetCharacter` (é
  configuração, não estado de partida).
- ⭐ **O raio virou derivado**: `hbRadius(e)` = `e.radius > 0 ? e.radius : min(hbW,hbH)/2`, com centro na
  CAIXA (`hbCenterX/Y`). Para isso o `radius` nasce **0** em `createCharacter`/`defineMold` (era
  `min(w,h)/2` congelado). Conserta de graça dois defeitos do `touchCircle` antigo: o raio ficava velho
  depois de `setProperty(who,'w',…)` e o círculo ignorava o deslocamento do "só os pés colidem". Sem
  caixa configurada os números batem com os de antes, então os 3 usos embutidos não mudaram.
- Bloco **`sz_gk_set_hitbox_shape`** ("Caixa de colisão de ⟨heroi⟩: forma ⟨redonda⟩, raio ⟨0⟩") em 🔧
  Propriedades & direção, irmão do `sz_gk_set_hitbox` e no mesmo degrau (`AVANCADO_2D`). Raio 0 = o motor
  calcula, mesmo idioma do `_hbW/_hbH`.
- **Campo `SHAPE` no `sz_gk_define_mold`** (10º): é o que faz TIRO e INIMIGO de molde ficarem redondos —
  eles não têm nome para receber um bloco próprio. ⭐ Mesma régua do `NAME` do "sprite de grupo com nome":
  no padrão (quadrada) a chave **não entra na IR** e o JS sai byte-idêntico ao dos projetos antigos; o
  parser aceita as duas aridades. A forma viaja `molds[k].shape` → `e._hbShape` no `spawnFromMold` (ao
  lado do `e.radius = m.radius`), então sobrevive à reciclagem do pool.
- `boxOf` do overlay desenha `arc` em quem é círculo e `strokeRect` no resto.
- Contadores: blocos **342 → 343**, API enumerável **341 → 342** (`setStageDescription`), manifest **0.55.0 → 0.56.0**.
- Testes: `__tests__/hitboxShape.test.ts` (13) + o harness compartilhado **`__tests__/kitHarness.ts`**
  (extraído do teste da borda; ⚠️ a api dele é interface NOMEADA — com `Record<string, Fn>` o
  `noUncheckedIndexedAccess` reprova CADA chamada, que foi o erro de typecheck do lote passado). E varre uma
  lista `characters` nova (capada em 200, zerada no restart) além de `pools`/`combatants`: `combatants` só
  recebe quem TOMA DANO, então num jogo sem combate a chave geral não mostraria o herói. `seen` evita
  contornar 2× quem está em duas listas.

Cadeia normal de bloco de extensão + os dois tipos em **`START_ONLY_STATEMENT_TYPES`** (`ir/lifecycle.ts`
— a pegadinha do lote irmão na básica). Contadores travados: `blockAudit.test.ts` 339 → **341** e o
`runtime.test.ts` que fixa o tamanho da API 336 → **338**. Testes:
`__tests__/stageBorderHitbox.test.ts` (CSS sem moldura, borda antes/depois do start, cap, sobrevivência
ao resize em tela cheia, retângulo com deslocamento em vez de círculo, personagem sem combate no
overlay). Verificado também em navegador real (CSS computado `border-box` sem empurrar layout; canvas 2D
real desenhando os mesmos retângulos e ZERO círculos).

**Colisão PLATAFORMA one-way (lote MapperMate F2, 18/07):** o metadado de tileset/tilemap ganhou
**`platform?: number[]`** (índices de peça one-way: pisa por cima CAINDO, atravessa por baixo/subindo).
`ProjectTilesetMeta`/`ProjectTilemapMeta` + `sanitizeTilesetMeta`/`sanitizeTilemapMeta` (`core/project.ts`)
parseiam `platform` com a régua do `solid` (dedup/sort/cap), **removendo os já-sólidos** (sólido vence)
e OMITINDO a chave quando vazia (payload antigo byte-idêntico). Runtime **game-2d**: `createTileMap`
ganha `platform` (filtra já-sólidos), `createTileMapFromAsset` serializa `meta.platform`, `isPlatformCell`
+ ramo one-way em `collideTileMap` (só caindo, pé anterior = `y+h-vy` ≤ topo). Runtime **gk**: `loadTilemap`/
`createEmptyTilemap` montam `m.platform`, `collideTilemapPlatform` clona o cruzamento de plano do
`oneWayPlatform` (feet × feet+vy·dt, respeita `_dropT`/dropThrough). Bloco "Criar mapa de tiles" ganhou
campo irmão **`PLATFORM`** (`field_solid_tiles_picker variant:'platform'` — texto/selo ⬆️/preset
"Plataformas do Pinta"; cadeia IR completa com emissão condicional = fixtures byte-estáveis). O caminho
de 1-clique (`sz_g2d_create_tilemap_from_asset`/`sz_gk_load_tilemap`) usa o meta direto, ZERO bloco novo.
manifests: game-2d `0.27.0`, gk `0.28.0`. Testes: `assetMeta.test.ts`, `tilemapFromAsset.test.ts`
(4 casos one-way), gk `runtime.test.ts` (2 casos).

**"Jogar meu mapa" — projeto-jogo a partir do mapa do Pinta (lote MapperMate F4, 18/07):**
`projects/tilemapGame.ts` (público no index: **`buildTilemapGameProject(payload)`** +
`assembleTilemapGameProject` testável + tipo `TilemapGamePayload`). A criança desenha o mapa no
Pinta e o Estúdio MONTA um `Project` COMPLETO e jogável (equivalente ao export "jogo pronto" do
MapperMate, mas em BLOCOS editáveis): `sanitizeTilemapMeta` re-valida o payload cru
(`tilemap`/`tilemapFront` são `unknown` na fronteira), monta a IR do **game-2d**
(`createTileMapFromAsset` fundo + jogador `createSprite` + `updateEachFrame` = clear → drawTileMap
fundo → mecânica → `tileMapCollide` → `cameraFollow` → drawSprite → **drawTileMap FRENTE DEPOIS do
jogador**), gera blocos (`buildWorkspaceStateFromIR`) + arquivos (`generateProjectFiles`) + os
`ProjectAsset` (mapa + `<mapa>-frente`, nome batendo o `image` do bloco) + extensão game-2d
instalada; `buildTilemapGameProject` ainda `persistProject`. **Heurística de mecânica (full review
18/07):** PLATAFORMA (gravidade+pulo) só quando uma peça-plataforma one-way está de fato COLOCADA na
grade (`gridUsesAny(bgMeta.grid, bgMeta.platform)`), NÃO só declarada no tileset — senão um mapa
top-down cujo tileset (ex.: de template) apenas DEFINE uma peça plataforma cairia em gravidade sem
motivo; senão → TOP-DOWN (RPG). O host (community-kids `pinta-client`) chama
`setStudioStorageNamespace(viewerId)` ANTES e navega pro `/estudio`. Testes: `tilemapGame.test.ts`
(6 — asset+IR+arquivos, top-down/plataforma-COLOCADA/plataforma-só-declarada-segue-top-down, frente
DEPOIS do drawSprite, `null` p/ mapa inválido).

**gk: camada "frente" do "Desenhar o mapa" (18/07):** `sz_gk_draw_tilemap` ganhou o valor **'frente'**
no dropdown LAYER, desamarrado de `solid` (o 'topos' só desenhava peças SÓLIDAS por cima). Como
"frente" é conceito de CAMADA (não de índice de peça — o mesmo índice pode estar no fundo e na
frente), o veículo é uma **grade por-célula**: `ProjectTilemapMeta`/`PintaTilemapMeta` ganharam
**`frontGrid?: string`** (mesmo formato do `grid`, só as camadas de frente). Pinta `tilemapMetaFrom`
emite `frontGrid` no meta COMPLETO quando `hasFrontLayer` (o `tilemapFront` filtrado não repete);
`sanitizeTilemapMeta` valida (mesma régua do `grid`, OMITE vazio/só-'.'). Runtime gk: `loadTilemap`
monta `m.frontRows = parseTileGrid(meta.frontGrid)`; `drawTilemap(name, 'frente')` desenha de
`frontRows` SEM o filtro de sólido (sem frontRows → não desenha nada). ⚠️ **round-trip:** o guard do
parser `parsers/js.ts` (`layer !== 'chão' && … && layer !== 'frente'`) PRECISA listar 'frente' (senão
a Ponte código→blocos joga p/ rawJS e o `blockAudit` quebra). Bump manifest gk `0.32.0 → 0.33.0` +
`docs`/`ai.ts`. Testes: `assetMeta.test.ts` (frontGrid preservado/omitido), gk `runtime.test.ts`
(drawTilemap 'frente' desenha de frontRows; sem frontRows não desenha), `blockAudit`=329 (à época; **hoje 343**, gk `0.56.0` (0.47.0/0.48.0 = refação Chris Courses R1/R2: Muralha do Reino + Escalada do Guerreiro, depois Duelo de Heróis + Portas do Castelo, todos Profissionais) — full review R31 adicionou imagem/ficha/telas + correções; 0.45.0 = fixes dos exemplos Clear Code B (fonte repõe bolas + gate timeCaido na Batalha Profissional, dica do mato na Aventura); 0.46.0 = exemplo "Chuva de Meteoros Profissional" (raylib_intro nível 2) + fix da recarga: `cooldownReady` virou prazo ABSOLUTO em playTime (a versão por-chamada travava o tiro edge-trigger `keyPressed`+recarga da receita canônica); as revisões atuais incorporaram lifecycle por domínio, descarte dos recursos da factory, acessibilidade do canvas/telas, reset completo e exclusão mútua das batalhas; a batalha RPG vive em `runtime/rpgBattle.ts`).

**Re-derivação do ANIM (10/07):** como o campo não serializa, o nome exibido é RECALCULADO de
FROM/TO/FPS × `asset.sprite.animations` (`deriveAnimationName`/`refreshAnimationNames` +
`attachAnimationNameWatcher`, espelho do thumb-watcher; registrado no inject do `BlocklyPanel` + no
subscribe de `project.assets` — assets chegam DEPOIS do blocksState). Sem match com lista resolvida e
rótulo apontando um nome DA lista → volta ao placeholder; lista irresolvível → NUNCA mexe. `fillFrames`
passa a escrever também em literal REAL `sz_val_number` (não só shadow) — escolha explícita.

## Reabertura + round-trip: garantias (10/07/2026)

- ⭐⭐ **Arrastar para dentro de uma Área não gerava código (16/08).** Relato dela: colou os blocos
  do "Ao iniciar" de outro projeto, arrastou para dentro da Área, e a **tela ficou branca** — o bloco
  visivelmente encaixado, o programa gerado vazio, e um **F5 sem tocar em nada** mostrando o
  `setupStage` com a cor certa. Ou seja: o estado salvo estava correto e quem falhava era a
  construção AO VIVO.
  **A causa:** `lastSerializedRef` (`BlocklyPanel.tsx`) servia a **DOIS invariantes diferentes** —
  "este snapshot já está aplicado/salvo no workspace" (que impede o efeito de restore de recarregar)
  e "a IR deste snapshot já foi recompilada" (o dedupe da regeração). ⚠️⚠️ **Um arrasto que conecta
  chega como DOIS `BLOCK_MOVE`**: primeiro um só de COORDENADAS, depois o de CONEXÃO. O primeiro
  carimbava a ref; quando o segundo chegava, a regeração desistia por "nada mudou" e a IR **nunca**
  era compilada. Hoje são duas refs: `lastAppliedBlocksStateRef` e `lastRegeneratedBlocksStateRef`.
  ⚠️ **Por isso um "cutucão" não consertava** (mover a Área sem acrescentar conteúdo gera outro
  movimento só de layout, envenenando o dedupe de novo) e o F5 consertava (caminho diferente). Duas
  observações que parecem descartar "é só latência" — e descartam mesmo.
  ⚠️ **Lição geral:** ref de dedupe que responde a duas perguntas mente para uma delas. Se o mesmo
  carimbo serve a "já apliquei" e a "já compilei", qualquer evento que satisfaça só o primeiro
  silencia o segundo — e o sintoma é o pior possível: a tela mostra o certo e o produto roda o velho.
  Rede: `e2e/paste-into-area.spec.ts` monta o cenário inteiro em Chromium real (três Áreas vazias →
  colar pelo menu → arrastar com o mouse), afere que o bloco ficou ANINHADO antes de olhar o
  programa, e exige que o programa VIVO seja idêntico ao de depois do reload.
- **Hidratação dos blocos com STATUS** (`blocksHydration` no projectStore: idle/pending/restored/
  empty/failed/discarded, mantido pelo `PersistenceService`). Regra de merge: a partição salva só
  restaura para dentro de canvas VIVO VAZIO (⚠️ o sinal NÃO é `isDirty` — autosave chama `markSaved`
  na janela e a restauração tardia clobraria blocos vivos). **TRANCA anti-perda**: enquanto
  'pending'/'failed', `snapshotForSave` manda autosave/onChange/onSave SEM `blocksState` → o guard do
  `persistProject` pula a partição (reabrir na Ponte não reescreve mais a partição real com o estado
  DERIVADO; timeout 10s destrava a UI e resolução tardia ainda restaura).
- ⭐ **Código da Ponte prevalece nos snapshots enquanto o reverse-parse está pendente (20/08).**
  Cada edição textual carimba `Project.bridgeCodeAhead`; `getProject`, autosave, save e nuvem omitem
  `ir`/`blocksState` antigos, e a persistência local apaga a partição de blocos defasada. A marca
  atravessa servidor/reabertura e impede o Blockly de regenerar o código anterior; só
  `markBridgeBlocksSynced` a remove quando alcança a última época de edição. Além disso,
  `getProject()` e o próprio `PersistenceService` descarregam os buffers síncronos registrados
  pelos editores (o Blockly agrupa eventos por 120 ms), portanto enviar, salvar, desmontar ou
  fechar a página imediatamente nunca captura o frame anterior.
- ⭐ **Abrir não é editar (02/10/2026).** Na carga (`force`) com os mesmos blocos que estão
  salvos, o `BlocklyPanel` completa só o que DERIVA deles (a IR, que a casca do projeto não traz)
  por `hydrateProjectState`, que não carimba `updatedAt` nem acorda o autosave. Antes ia por
  `applyProjectState`, e só abrir um jogo mudava o "Atualizado em" do card e o subia para a nuvem
  como versão nova. Efeito colateral consertado junto: o projeto trocado pelo HOST
  (`handle.replaceProject`, o "Trazer o que eu enviei") só era gravado por causa daquela
  regravação; hoje o `StudioCore` o marca sujo de propósito (`Studio.test.tsx`, "o projeto trocado
  pelo host é gravado; o aberto pela prop, não").
- **Sanitizador da partição** une as extensões do META persistido (`loadProjectMetaById`) às do
  chamador — lista defasada não descarta mais um jogo inteiro (tudo-ou-nada continua).
- ⭐ **Canvas VAZIO não é estado rejeitado** (15/08). `Blockly.serialization.workspaces.save()` num
  workspace sem blocos devolve **`{}`** (MEDIDO — ele OMITE a seção em vez de mandar lista vazia), e
  o `markLifecycleBlocksState` carimba a versão por cima: o que chega ao disco é
  `{szBehaviorAreasVersion: N}`, sem `blocks`. O sanitizer recusa, e **recusar está certo** (não há
  layout a preservar e o modo reconstrói do IR, que também é vazio) — o `null` também é o que
  mantém viva a rede do BlocksMode que deriva blocos do CÓDIGO. **O que estava errado era AVISAR:**
  o `[sz] blocksState rejeitado pelo sanitizer` existe para dizer QUAL checagem da allowlist
  tropeçou, e ali nenhuma tropeçou. Ele disparava ao abrir todo projeto salvo com o canvas limpo —
  ou seja, todo projeto novo — e assustava quem estava certo (a mesma classe que o Jogo 2D já pagou
  cinco vezes com aviso acusando quem está certo). Guarda: `isEmptyWorkspaceState`.
  ⚠️ O "vazio" é ESTRITO de propósito: `variables` presente (ou podre) é conteúdo que o load
  descartaria, e versão DESCONHECIDA é estado vindo de um Studio mais novo — nos dois casos o
  aviso é sinal de verdade, não ruído. Só `{}`, versão CONHECIDA e `variables` vazio calam.
- **BlocksMode tem rede de segurança**: sem IR e sem partição ('empty'/'failed'/'idle'), deriva os
  blocos do CÓDIGO via `parseProjectFiles` SEM sujar (`hydrateProjectState`) — aula só-Blocos nunca
  abre em branco com código existente. Ambos os efeitos de derivação (Blocks/Bridge) esperam o
  'pending'.
- **Paint pós-load**: `schedulePostLoadRepaint` (double-rAF resize+render) + `scrollCenter` quando
  NENHUM top-block intersecta a viewport (layout salvo longe da origem "parecia" canvas vazio) +
  repaint one-shot em `document.fonts.ready` (Blockly media com a fonte de fallback). e2e:
  `e2e/reopen-blocks.spec.ts` (reabrir núcleo/jogo/lista/longe-da-origem SEM alternar de modo).
- **Shadow-ness sobrevive à Ponte**: IR→blocos emite `{shadow}` p/ literais em soquetes com preset
  (fonte: `LEGACY_VALUE_FIELDS`, que também é o mapa de migração — soquete nascido `input_value` pode
  e deve constar; drift `restoreShadowLiterals.test.ts` × `G2D/G3D_SOCKET_SHADOW_TYPES`) e
  `restoreShadowLiterals` CURA estados poluídos no load (via `normalizeBlocksStateToFrames`). Sem
  isso, `fillFrames`/`applySuggestedSize` (só escrevem em shadow) morriam após 1 passada pela Ponte.
- **Parser mais fiel (jogo de classes 100% núcleo)**: composta em alvo membro/this/indexado expande
  p/ `setThisProp`/`memberSet`/`indexSet` + conta (gate de PUREZA — objeto impuro segue raw); `*=`
  `/=` `%=` e `++/--` idem; `-X` não-literal → `0 - X`; param de listener `e => e.key` normaliza p/
  `event` (pilha `eventParamAliases`; inseguro → listener INTEIRO raw); teclado em `window.…`
  normaliza p/ `document` JÁ NO PARSE (o bloco on_key só emite document — fixpoint byte-estável);
  `hoistAnimationLoops` trata o handler de `load` como OPACO (loop fica dentro; consts do load);
  `canvasClear` resolve o elemento pelo CTX (chave divergente emitia `canvas_2.width` quebrado).
- **Blocos novos do núcleo**: `sz_val_new` ("novo objeto da classe %1", args-mutator, IR `newExpr`;
  `const x = new C()` SEGUE sendo `sz_js_new_var`; Date/Image seguem nos fluxos próprios) e
  `sz_val_array_filter` ("filtrar a lista %1 mantendo cada %2 em que %3" — a lista é SOQUETE, aceita
  `this.enemies`; IR `arrayFilter{array: JSExpr}`). Ambos 'avancado' + allowlists (+extraState items
  p/ o sz_val_new).
- **CSS `url(<asset>)` resolve**: no preview via `rewriteCssAssetUrls` (só nome EXATO do manifest;
  CSS persistido intocado) e no export cada asset vira ARQUIVO BINÁRIO `public/<nome>`
  (`convertToPro` PULA binários — árvore pro é só texto; lá seguem via sz-assets.js).
- **Prova viva**: `spaceInvadersFixture.test.ts` — o Space Invaders do tutorial (classes, pool,
  filter, compostas, listeners no construtor, loop no load) parseia com **0 raw**, fixpoint textual E
  de blocos; o exemplo do núcleo **"Invasores do Espaço (na mão)"** (`examples/core.ts`, com
  `CoreExample.assets` — fundo estrelado PNG ~540 bytes gerado, NÃO o de 60KB do tutorial) tem drift
  guardado contra o parser atual. Mudou o parser? O drift manda re-embutir a IR.

## Vocabulário de classes/DOM — lote "Lobstermorph V9" (10/07/2026)

Segundo jogo do Franks Laboratory (com HERANÇA e spritesheets) buildável 100% no núcleo. 6 lacunas
fechadas, **todas em JS** (HTML e CSS já round-tripavam — `<img src id>` vira `sz_html_image`, que
GANHOU campo `ID` visível + `img` em `ID_FIELD_TAGS`; `alt=""` é preservado pela opção explícita
“só enfeite”, enquanto a ausência de `alt` continua ausente; `id` vazio não vira atributo). Prova:
`lobstermorphFixture.test.ts` (0 raw, fixpoint textual + de blocos). ⚠️ NÃO tem exemplo
embutido: os PNGs do jogo somam ~7,6MB (boss8 = 4MB), muito acima da cota de assets.
- **`super(...)`** → bloco `sz_js_super_ctor` ("chamar o construtor da classe-mãe", args-mutator);
  **`super.metodo(...)`** → `sz_js_super_method`. IR `superCall{args}`/`superMethodCall{method,args}`;
  parser casa `callee.type==='Super'` em `mapExpressionStatement` (ANTES de tryMatchMethodCall). Ambos
  'avancado' + allowlist + `isSupportedItemsExtraState`. Entram sozinhos na categoria Classes
  (staticEntries varre OOP_BLOCKS não-ocultos).
- **`document.getElementById('id')` como VALOR** → bloco `sz_val_get_element` ("o elemento com id %1",
  'intermediario', DOM). IR `getElement{id}`; `matchGetElementById` fiado no `toExpr` (CallExpression,
  ANTES dos outros); `isSimpleValue`=true. Usado p/ pegar `<img>` e desenhar com `drawImage` de 9 args
  (que já round-tripa GENÉRICO — `context` é PARÂMETRO, não ctxVar, então cai em `memberCall`).
- **`requestAnimationFrame(nome)` SOLTO** (laço à mão com timestamp+delta que a fusão do anim_loop não
  pega) → bloco `sz_canvas_request_frame` ("pedir o próximo quadro chamando %1", 'intermediario'). IR
  `requestFrame{fn}`; parser casa ANTES do denylist global (o RAF está no `GLOBAL_CALL_DENYLIST`).
- **`cond ? a=1 : b=2;`** (ternário como STATEMENT) → normaliza p/ `if/senão` (só parser, reusa o nó
  `if`; cada ramo é remapeado como statement). Normalização didática aceita.
- **`this.game.gameOver;`** (statement que só lê um valor e descarta — no-op, bug do autor) → nó
  `exprStatement{value}` + bloco **OCULTO** `sz_js_expr_statement` ("avaliar %1", `hidden:true` — some
  da paleta, só existe p/ o round-trip fiel; a criança não precisa dele). Fallback ÚLTIMO no
  `mapExpressionStatement`, só p/ nós de expressão pura (membro/identificador/this).

## Achatar multi-arquivo — lote "Starter Kit P6" (10/07/2026)

Terceiro jogo do Franks Laboratory (o "JS Game Starter Kit P6") buildável 100% no núcleo. É um projeto
MULTI-ARQUIVO com ES modules (6 `.js` em core/entities/managers/systems) — o editor de BLOCOS trabalha
sobre UM `script.js`, então o contrato é sobre o jogo ACHATADO (classes concatenadas, sem import/export;
comportamento idêntico). 5 lacunas de JS fechadas + normalizações de CSS. Prova:
`starterKitFixture.test.ts` (0 raw, fixpoint textual + de blocos). ⚠️ SEM exemplo embutido (como o V9): o
`player.png` carrega via `new Image()` + caminho relativo cru que NÃO resolve no modelo de asset do
preview (o jogo tem fallback de retângulo, seria vitrine fraca) — o fixture é a prova.
- **Template literal como argumento** (`` `Image loaded: ${name}` ``) → o console.log agora aceita
  QUALQUER valor simples (`isSimpleValue`), não só string/número/variável: bloco
  `sz_js_console_log_value` ("Mostrar no console %1", soquete VALUE). 'iniciante'.
- **Optional chaining de LEITURA** (`obj?.prop`) → bloco `sz_val_member_get_optional` ("propriedade %1
  de %2 (se existir)"). IR `memberGet{optional:true}`; parser casa `OptionalMemberExpression`; gerador
  emite `?.`. 'avancado'.
- **`img.onerror`** (espelho do `img.onload`) → bloco `sz_js_image_onerror` ("se a imagem %1 falhar…").
  IR `imageOnError{target,body}`. 'intermediario'.
- **`requestAnimationFrame((t) => {…})`** com arrow (0 ou 1 param) → bloco `sz_canvas_request_frame_do`
  ("pedir o próximo quadro, com o tempo em %1…"). IR `requestFrameDo{param?,body}`. (Complementa o
  `sz_canvas_request_frame` do V9, que é p/ RAF com função NOMEADA solta; este é o corpo INLINE.)
  'intermediario'.
- **Eventos `contextmenu`/`blur` na janela** → blocos `sz_js_on_context_menu`/`sz_js_on_blur` (espelho
  de `on_resize`). Kinds no schema + `KNOWN_EVENT_KINDS`; o contrato de `placement`
  decide se o bloco pertence a Eventos e `EVENTOS_TYPE_ORDER` define apenas a ordem.
  'iniciante'.
- **Fix de round-trip `x = x - n`**: o bloco "Somar N" (`sz_js_var_increment`, DELTA negativo p/
  `x -= n` / `x = x - n`) relia SEMPRE como `x = x + -n`; agora, DELTA<0 relê `x = x - |n|` (buildIR) —
  a forma canônica do gerador → round-trip de BLOCOS byte-estável (o textual já era).
- **CSS forward-only reordena**: `justify-content: center`/`align-items: center` viram blocos dedicados
  (flex) que podem REORDENAR as declarações dentro da regra (dedicadas antes) — lossless (mesma
  renderização). O fixture prova a igualdade SEMÂNTICA do CSS (mapa seletor→declarações via `cssDeclMap`),
  não byte-a-byte; JS e HTML seguem byte-exatos. Declarações CSS repetidas, como
  `image-rendering: pixelated` + `image-rendering: crisp-edges`, permanecem em
  ordem por meio de `CSSDeclaration[]`; regras sem repetição usam o formato
  compacto `Record` por compatibilidade.

## Subsistema assíncrono + UI — lote "Starter Kit P9" (10/07/2026)

Quarto jogo do Franks Laboratory (evolução do P6, mesma base multi-arquivo achatada) — agora com
carregamento ASSÍNCRONO e um menu de UI clicável. A usuária pediu 100% núcleo (via AskUserQuestion,
"tudo em blocos"). Prova: `starterKitP9Fixture.test.ts` (0 raw, fixpoint textual + de blocos; CSS
comparado por `cssDeclMap`). **SEM exemplo embutido** (como V9/P6). Fechou:
- **Async de verdade** (novo paradigma, nível **avancado**, oculto do kids por padrão): função nomeada ou método `async`
  (checkbox `ASYNC` no `sz_js_function` e no `sz_js_class_method` — o mutator de params só mexe no `PARAMS_INPUT`, o checkbox
  do `message0` sobrevive); `await <valor>` → `sz_js_await` (IR `awaitStmt`); `new Promise((resolve) =>
  {…})` → `sz_val_new_promise` (IR `newPromise{param,body}` — um VALOR com CORPO de statements: o
  `expr.ts` é a camada de baixo e NÃO compila statements, então `js.ts` INJETA `compileStatements` via
  `_setExprStatementCompiler` + `ExprMapContext.indent`; `resolve()` dentro reusa o `callFunction`
  existente); `Promise.all([…])` → `sz_val_promise_all` (IR `promiseAll{list}`, lista = valor);
  `setTimeout(fn, ms)` com função por NOME → `sz_js_set_timeout_call` (o `sz_js_set_timeout` clássico só
  casa a forma arrow). ⭐ `ParseCtx` ganhou `source` p/ o `matchNewPromise` chamar `bodyOfFn` de dentro
  do `toExpr` (que não tinha source).
- **UI clicável** (nível intermediario): `el.onclick = () => {…}` → **`sz_js_element_onclick`** ("ao
  clicar no elemento", TARGET = valor) — ⚠️ NÃO confundir com o `sz_js_on_click` PRÉ-EXISTENTE (esse é
  `addEventListener('click')`, target por id-string); `document.querySelector[All]('sel')` como VALOR →
  **`sz_val_query_select`** (dropdown todos/primeiro) — destrava o `.forEach` nele; `classList.add/remove`
  já round-tripava (getElement-valor + memberCall genérico).
- **Comentários** (nível: HTML intermediario, CSS intermediario): `<!-- -->` → nó HTMLNode `comment` +
  `sz_html_comment`; `/* */` → CSSEntry `comment` + `sz_css_comment` (parser casa `/^\/\*([\s\S]*)\*\/$/`,
  guarda só o miolo, gerador reconstrói os delimitadores — byte-exato p/ qualquer sequência de
  comentários). Antes viravam rawHTML/rawCSS "avançado".

## Jogo 2D — lote v0.22.0 → v0.23.0 (10/07/2026)

Naquele lote, a extensão `official-extensions/game-2d` chegou ao manifest `version` 0.23.0.
Foi um full review com 4 blocos de família nova. A documentação atual do aluno fica em
`manifest.docs` e o contexto da IA em `ai.ts`. A allowlist é
`EXTENSION_BLOCKLY_BLOCK_TYPES['game-2d']` (tudo-ou-nada).

- **Auditoria genérica** (`__tests__/blockAudit.test.ts`): varre TODOS os `gameTwoDBlocks` e valida def→IR,
  IR→blocos→IR, IR→JS→runtime (todo `SZGame2D.helper(` emitido existe no export) e JS→IR (Ponte). Bloco g2d
  novo é coberto automaticamente — rode-a ao mexer na extensão.
- **Animação por estado + flip automático** (🎬 Animação): `sz_g2d_set_state_anim` (6 estados
  `G2D_ANIM_STATES`) + `sz_g2d_auto_animate`. Runtime: `autoAnimate(s)` resolve o estado por prioridade
  (dano>ar>andando>vertical>parado) com **guarda de transição** (`s._animState`, senão `setAnimation` reseta
  `start` e congela) + flip por sinal de vx. `platformer`/`jumpOnGround`/`collideTileMap` passaram a
  PERSISTIR `s.onGround`; `changeHealth(<0)` seta `s.hurtFrames`. `FieldAnimationPicker` reusado (Set
  `ANIM_PICKER_TYPES`). Parser valida o estado contra o enum → rawJS se desconhecido (dropdown coage valor).
- **Tipos de inimigo** (😈 Inimigos): 10 blocos (`define_enemy_type`/`spawn_enemy`/`update_enemy_type`/
  `draw_enemy_type`/`on_enemy_defeated`/`on_enemy_shot_hit`/`hurt_by_enemy`/`enemy_damage`/`enemy_type_param`/
  `enemy_state_anim`). ⭐ o TIPO é um **grupo estendido** `{items, bullets:{items}, config, onDefeat}` → TODOS
  os blocos de grupo funcionam nele (helpers só leem `.items`); kind `enemytype` no FieldNamePicker + em
  `GROUP_DECL_BLOCKS`. 6 comportamentos determinísticos; morte varre `hp<=0`. `_camWrap` só no export de
  `drawEnemyType`; tiros NÃO usam updateGroup (gravidade entortaria).
- **Tilemap fim-a-fim**: contrato `ProjectAsset.tilemap` (auto-contido: grid+solid+folha embutida,
  `core/project.ts`); 3 caminhos → (1) `sz_g2d_create_tilemap_from_asset` (1-clique de um desenho de MAPA do
  Pinta/upload; runtime lê `ASSET_META`), (2) `field_tile_grid` (editor visual de grade no bloco clássico —
  valor continua a MESMA string), (3) upload cru fatiado (`components/assets/tileSlicer.ts` + ação no
  AssetsPanel → grava `asset.tileset`/`asset.tilemap`). Meta viaja na ponte de preview via
  `__SZGAME_ASSET_META` (`assetsBridge`, 5 call sites).
- **Sprite desenhado por código (figura)** (🎨 Desenho, v0.23.0): `defineShape('nome', fn(ctx))` guarda um
  desenho; `createShapeSprite`/`setShape` põem `skin={kind:'custom',shape}`; `drawCustomShape` translada o ctx
  pro canto e roda a fn em coords LOCAIS (ganha giro/flip/piscar do wrapper de graça). Dois caminhos: `paint_*`
  (rect/circle/ellipse/triangle/line — **ctxVar FIXO 'ctx' no buildIR**, sem campo visível) E os blocos de
  Canvas do núcleo dentro da figura. `shape_w/h` = tamanho do sprite atual. ⭐ **gotcha central**: o parser de
  `defineShape` registra o parâmetro `ctx` em `ctx.ctxVars` (hoje só `canvasSetup` populava) — SEM isso os
  blocos de Canvas dentro da figura viram rawJS. Kind `shape` no FieldNamePicker. Exemplo `codeDrawnExample`.
- **Colisão sólida sem tilemap**: `sz_g2d_collide_group` (📦 Muitos) → runtime `collideGroup(sprite, group)` =
  espelho do `collideTileMap` contra o retângulo de cada `group.items` (empurra pelo menor eixo, compara
  CENTROS, zera vx/vy, seta onGround no pouso → parede+chão+deslizar). Casa com a figura: pedra=figura→sprite→
  grupo→collideGroup. Ainda NÃO há colisão sólida contra um sprite ÚNICO (só grupo).
- **Nível dos blocos** (`blockLevels.ts`): kits/inimigos/figura = iniciante (facilitadores); getters
  (`enemy_damage`, `shape_w/h`) e `enemy_type_param` = intermediário. Só o `spawn_bullet` fica em Muitos (é
  projétil genérico, não do Kit espaço — decisão da usuária).

## Índice de exemplos server-safe (`./server-examples`, 08/2026)

Subpath **`@sistemazero/studio/server-examples`** — o catálogo dos 149 exemplos oficiais em forma
de DADO PURO, consumível no **servidor** (Node/Bun, sem DOM). Nasceu para o **Zappy do Estúdio**
consultar "como se monta esta mecânica" e descrever o passo a passo à criança; o payload que vai
ao modelo é **ANÔNIMO** (sem `name`/`key`) porque, por decisão de produto, **a criança não sabe
que os exemplos existem** — o Zappy explica como conhecimento próprio, sem citar exemplo/galeria.

- `src/examples/serverExamplesBuilder.ts` — monta o índice a partir dos 5 `exampleCatalog.ts` das
  extensões + `examples/core.ts` + `examples/qaContracts.ts`. Por exemplo: `{key, extension|null,
  name, description, difficulty?, concepts?, genre?, promise, scenario, blockTypes[], requires[]}`.
  Os `blockTypes` saem de `buildWorkspaceStateFromIR(example.ir)` + walk recursivo — ⚠️ **esse
  caminho NÃO importa Blockly** (verificado; é o que mantém o módulo server-safe). Chave sem
  contrato QA = ERRO do gerador (o índice não pode divergir do que a suíte cobre).
- `scripts/gen-server-examples.ts` (script `bun run gen:server-examples`) escreve
  `src/examples/__gen_serverExamplesIndex.ts` (~291KB estáticos, precedente dos demais `__gen_*`).
  `src/examples/serverExamples.ts` exporta os tipos + `SERVER_EXAMPLES_INDEX`.
- **Drift test** `serverExamples.test.ts`: recomputa o índice e compara deep-equal + trava o
  total em 149. Adicionou/mexeu num exemplo → rode o gerador e commite o `__gen_*`, senão a suíte
  fecha a porta.

## 🔊 Som: tocar os arquivos que a criança enviou (08/2026)

Enviar som sempre funcionou por inteiro (botão "Enviar som" no `AssetsPanel`,
`kind: 'audio'`, teto de 5 MB, prévia com `<audio>`), e o `assetsBridge` já semeava
`window.__SZGAME_SOUNDS` (nome → dataURL). **O que faltava eram os blocos**, e só existiam nas
extensões AVANÇADAS (gk, g3k, w3d). Relato da dona do produto: *"envio som e não acho bloco
para receber esse som, igual a gente tem para as imagens"*.

- ⭐ **A infraestrutura já estava pronta e sem gate de extensão.** `preview/bootstrap.ts` decide
  injetar o bridge de assets olhando SÓ "existe algum asset?"; os 5 call sites passam `sounds`
  incondicionalmente; a CSP tem `media-src data:` e `audio` é permissão baseline. Um projeto
  Canvas puro com um mp3 importado **já** enxergava o manifesto.
- **Seis blocos por alvo, mesmos rótulos nos três** (é o mesmo gesto; a criança não reaprende por
  app): `Carregar o som %1 do arquivo %2` (start-only) · `Tocar o som %1` · `Parar o som %1` ·
  `Tocar a música %1 sem parar` (resource-creator) · `Parar a música` · `Pôr o volume em %1`.
- ⚠️ **Volume de 0 a 10, não de 0 a 1** nos alvos BÁSICOS e no núcleo: são a porta de entrada, e
  `0.7` não é número de criança. O runtime divide por 10. O gk (avançado) fica com o seu `0..1`.
- ⚠️ **Uma trilha por vez**: começar outra troca a que estava tocando (duas faixas sobrepostas não
  teriam bloco que desfizesse); repetir a mesma não recomeça a faixa.
- ⚠️ **Nomes internos divergem entre 2D e 3D de propósito.** No `game-2d`, `playSound`/`playMusic`
  já pertenciam ao bip e à melodia sintetizada — e bloco que a criança já usa não muda de forma —,
  então o runtime usa `loadSound`/`playClip`/`stopClip`/`playTrack`/`stopTrack`/`setSoundVolume`.
  No `game-3d`, onde não havia conflito, são `playSound`/`playMusic`. O `stopTrack` do 2D para as
  DUAS músicas (arquivo e sintetizada), para "Parar a música" sempre fazer o esperado.
- ⭐ **Fila de gesto**: o navegador RECUSA `play()` antes de um clique e a recusa é SILENCIOSA
  (promise rejeitada). Sem ela, "Tocar o som" dentro de "Ao iniciar" não acontecia e nada aparecia
  no console. Agora o pedido espera o primeiro clique/tecla e então toca. O `game-3d` não tinha
  destravamento algum (só `resume()` no toque) e ganhou o mesmo do 2D.
- **NÚCLEO**: categoria de topo **🔊 Som** (magenta `#a21caf`), nível `iniciante-2d`, blocos
  `sz_som_*` em `blockly/blocks/som.ts`. O código gerado chama **`window.__szAudio`**
  (`preview/audioBridge.ts`), o SEGUNDO bridge do núcleo ao lado do `__szInput`: string
  auto-contida, injetada em todo projeto pelo bootstrap e escrita como `public/sz-audio.js` no
  export. Ele lê o manifesto de forma **preguiçosa**, então a ordem no `<head>` não importa.
  ⚠️ O preâmbulo do gerador (molde do pré-carregador de imagens) foi REJEITADO: embrulha o
  programa inteiro num `.then()` e exige codec de marcadores para a Ponte desfazer.
- ⚠️ **Categoria nova do núcleo custa SEIS registros**: `theme.ts` (cor) · `core/levels.ts`
  (`CORE_CATEGORY_LEVELS`) · `blocks/index.ts` (`CORE_BLOCKS`) · `toolbox.ts` (`pushGrouped`) ·
  **`paletteMap.ts`** (espelho manual, server-safe) · `blockCatalog.ts` (senão some do picker do
  admin e do Zappy). E os tipos em `CORE_BLOCKLY_BLOCK_TYPES` — faltar ali **zera TODOS** os
  blocos do projeto no load (é tudo-ou-nada). `blockly/__tests__/somAudit.test.ts` prova o fio
  inteiro e checa os seis pontos.

## 🎬 Animação de UMA vez (v0.63.0, 08/2026)

Toda animação de spritesheet do Jogo 2D era **loop infinito por construção**: o quadro é derivado do
relógio numa linha só (`runtime/sprites.ts`, no `_drawSpriteBody`) e o `% quadros` dela era a ÚNICA
coisa que existia — sem contador de voltas, sem flag, sem callback, sem como perguntar. Pedido da
dona do produto: *"tenho uma estrela cadente e quero que ela anime apenas 1 vez"*.

- **`sz_g2d_animate_once`** ("… uma vez só") + o VALOR **`sz_g2d_anim_ended`** ("a animação de …
  acabou?"). Blocos NOVOS ao lado dos antigos — a regra "bloco que a criança já usa não muda de
  forma". Molde: o par `sz_gk_play_anim_once`/`sz_gk_anim_ended` do Jogo 2D Avançado.
- `animationEnded` é PURO (`(agora - start) * fps >= quadros`), sem estado novo; o clamp no desenho é
  `once ? Math.min(quadros - 1, passo) : passo % quadros`.
- ⚠️ **A guarda de idempotência vale só ENQUANTO a one-shot corre.** Com ela comparando apenas os
  argumentos (como faz o gk), o MESMO golpe tocaria uma única vez na partida inteira — e "quando
  apertar espaço, golpe" é o caso principal do bloco. Depois de acabar, chamar de novo REINICIA.
  Posto solto no "a cada quadro" vira um laço; o que não pode é congelar no 1º quadro.
- ⚠️ **`autoAnimate` cede a vez** enquanto uma one-shot corre (senão bastava o sprite andar para ela
  ser trocada no quadro seguinte). ⭐ E, ao ceder, precisa **ZERAR `_animState`** quando ela acaba:
  sem isso o estado velho bate com o calculado, o early-return corta a troca e o sprite fica
  congelado no último quadro PARA SEMPRE. O g2d não tem trava de estado como a `sz_gk_set_entity_state`.
- ⚠️ **`animationEnded` não é 100% puro por causa dessa retomada.** Ao ceder a vez, o `autoAnimate`
  TROCA a animação no mesmo quadro em que a one-shot acabou — e aí o cálculo puro responderia NÃO. A
  resposta passaria a depender da ORDEM em que a criança empilhou os blocos ("mudei de lugar e parou
  de funcionar"). Por isso o `_onceEndedStamp`: carimba `_frameStamp` DEPOIS do `setAnimation`, e o
  `animationEnded` responde SIM até o fim daquele quadro. Uma one-shot nova no mesmo quadro volta ao
  cálculo puro e responde NÃO — o carimbo não vaza.
- ⚠️ É uma PERGUNTA, não um evento: enquanto o sprite fica congelado a resposta é SIM a cada quadro.
  O balão manda mudar o sprite (sumir/trocar a imagem, que zeram o `anim`); um "somar ponto" solto
  ali somaria sem parar.
- ⚠️ **`isSimpleValue` (`parsers/js.ts`) tem lista EXPLÍCITA**: valor de extensão que não entre nela
  vira `rawJS` no round-trip e a criança PERDE o bloco. O `blockAudit` pega.
- Comportamento provado em `__tests__/animateOnce.test.ts` (runtime avaliado de verdade, relógio
  injetado). ⚠️ A ordem importa no teste do `autoAnimate`: o sprite precisa JÁ estar andando quando o
  golpe começa, senão o `_animState` nunca fica sujo e o teste passa mesmo com o defeito.

## A caixa de colisão vem do desenho (08/2026, g2d 0.78.0)

O relato dela: uma nave de 128x32 desenhada num quadro 128x128 leva 96px de vazio para o jogo, e o
vazio **encostava sem encostar**. Quem mede é o Pinta (só ele sabe onde tem pixel); aqui a caixa só
viaja e é aplicada. **Nenhum bloco novo** — a união da IR não pagou nada por isto.

O cano, ponta a ponta: `pinta/export/spriteHitbox.ts` → `sprite.hitbox` do payload →
`sanitizeSpriteMeta` (`core/project.ts`) → `assetMetaManifest` → `safeMetaManifest`
(`preview/assetsBridge.ts`) → `window.__SZGAME_ASSET_META[nome].hitbox` → `_artHitboxOf`/`_hitboxOf`
(`game-2d/runtime/sprites.ts`).

- ⭐ **`__SZGAME_ASSET_META` deixou de ser só do mapa.** Era `{ tilemap }` e o filtro dava `continue`
  em qualquer entrada sem mapa. Agora são DOIS filtros independentes: mapa torto não leva a caixa
  junto, e a caixa entra sozinha em asset que não é mapa nenhum. O orçamento de caracteres continua
  sendo cobrado só da folha de peças (a caixa são 4 números).
- ⭐⭐ **O dial "usar área de colisão de N%" VENCE a caixa automática**, e a marca é `_hitboxManual`,
  **não o número**. ⚠️ Escrevi primeiro `if (scale === 1 && _hitboxArt)` e o teste reprovou na hora:
  `setHitboxScale(s, 100)` grava `scale = 1`, indistinguível de "nunca pus o bloco" — a saída de
  emergência que eu tinha acabado de prometer na doc não existia. Sem a marca, e sem o bloco
  explícito de hitbox (que ficou fora de escopo), a criança que discordasse da medição ficaria
  **sem jeito nenhum** de voltar ao quadro inteiro.
- ⚠️ **`circleCollides` lia `_hitboxScale` na mão** e teria ficado cega para a medição. Passou a ler
  `_hitboxOf`, como todo o resto. Lição da casa outra vez: derivar mata a classe, duplicar deixa
  caminho esquecido.
- ⭐ **A caixa ESPELHA no `facing === -1`**: `drawSprite` faz `scale(-1,1)` no desenho inteiro, então
  uma caixa torta para um lado (a espada só na direita) tem que virar junto.
- **Figura desenhada por código zera a caixa** (`setShape`): não há arte medida ali.
- A medição também vale para `collideTileMap` e `drawHitbox`, que já liam `_hitboxOf` — o raio-X que
  a criança usa para conferir mostra a caixa de verdade.

Redes: `game-2d/__tests__/artHitbox.test.ts` (9, com o anti-vácuo que prova que sem o metadado o
mesmo tiro ACERTA), `core/assetMeta.test.ts` (caixa torta descartada sem derrubar o sprite),
`preview/__tests__/assetsBridge.test.ts` (mapa torto não leva a caixa junto).

### Full review do lote da caixa (14/08) — o espelho tinha DUAS réguas

⭐⭐ **O achado que o lote deixou:** o renderizador vira o desenho por
`direction === 'left' || (!direction && facing === -1)`, e eu escrevi a caixa lendo **só o
`facing`**. Os inimigos que miram o herói (`enemies.ts:487,670,724,803,825`) escrevem `facing`
SOZINHO, e quem já andou para a direita carrega `direction: 'right'` — nesse caso o desenho **não
vira** e a caixa virava. Um inimigo mirando a nave passaria a colidir pelo lado errado do corpo.
Fix: **`_spriteFlipped(s)` é o DONO ÚNICO** da regra, e o desenho e a caixa leem dele. Mesma lição
de sempre: derivar mata a classe, duplicar deixa caminho esquecido.

⚠️ O drift que fecha a porta usa **`facing === -1`** como régua, e **não** a comparação com
`'left'`: esta aparece legitimamente noutros domínios (o lado do gorila, a câmera do Mundo, a
normalização do "Virar o sprite"), e a primeira versão do teste acusou os cinco. Provado que morde
nas duas pontas (o drift e o teste de comportamento reprovam juntos ao reintroduzir a duplicata).

**Medido e descartado como não-achado:** o custo da medição (256×256 × 12 quadros = 16,5 ms, e o
teto de quadro do Pinta é 128 mesmo); a seleção flutuante perdida ao redimensionar (o `pointerdown`
fora do canvas já a carimba, e o botão de tamanho está fora); e os caminhos que poderiam ficar
cegos para a caixa — `spawnEnemy` passa por `createSprite`, `animStates` passa por `setAnimation`,
e os dois caminhos de sincronia Pinta→jogo (store e disco) carregam o `sprite` sanitizado.

⭐ **Jogo pronto não muda sozinho, e isso é de propósito.** A caixa é medida na EXPORTAÇÃO, e o
detector de mudança da sincronia compara BYTES do PNG: um desenho já mandado ao jogo antes desta
feature só ganha caixa quando for reeditado ou trazido de novo. É o mesmo compromisso do "payload
byte-idêntico" — nenhuma colisão de jogo que já funciona muda de comportamento sem ela pedir.

**Fora de escopo, registrado:** o **bloco explícito de hitbox** (offset + w/h, espelhando o gk).
Decisão dela, com minha recomendação: segurar até o uso real mostrar que a caixa automática erra com
frequência que justifique gastar 1 membro da união da IR e 14 pontos da cadeia de blocos. Enquanto
isso, `setHitboxScale` é a válvula.

## Cenários e pista com sprites (g2d 2.0.0 / gk 0.63.0, 02/10/2026)

A API pública manual de camadas/perspectiva foi substituída, por decisão do usuário: staging,
sem projetos de alunos. Não registrar blocos antigos ou criar categorias ocultas para eles.
`scene-2d/catalog.ts` é o vocabulário público. `runtime.ts` contém apenas primitivas internas
de projeção/composição; `spriteRuntime.ts` vincula sprites reais, controla movimento e encontros;
`spriteHosts.ts` adapta os dois motores. A cena reutiliza os relógios dos motores.

Ao iniciar: cenários, pista, sprite jogador, controles, percurso e cópias. Eventos: encontros
por sprite e chegada. `collectTrackItem` só cabe no corpo de um encontro; remove uma instância.
Camadas e desenho são automáticos. No básico, controles, HUD e telas têm atalhos prontos.
No Avançado, câmera, velocidade, entrada, limites e chegada são separados; vida, HUD e telas
usam os blocos nativos. Colocar/repetir funciona durante a partida e cópias de moldes integram o pool. A projeção transforma o contexto Canvas;
não sobrescreve a geometria do sprite. `sceneAnimation` resolve nomes do Pinta pelo manifesto
normalizado de metadados, inclusive na ponte do preview. O seletor ANIM novo é serializável.

Os três exemplos Descida da Neve têm fontes separadas para Canvas manual e extensões.
O básico usa escolhas prontas, padrões e eventos sem objetos/listas/funções próprias; o
intermediário combina controles, vida, encontros, HUD e telas, com seis estrelas na chegada. O percurso e a arte permanecem compartilhados.
Gerar com `gen:snow-descent` e conferir com `check:snow-descent`. Guia: `docs/jogo-2d-cenarios-e-neve.md`.

**Full review do mesmo dia (02/10/2026):**
- ⭐ **Animação nomeada no básico reaproveita a folha** (`spriteHosts.ts`): o `setAnimation`
  compara a folha por IDENTIDADE, e uma folha nova a cada chamada recomeçava a animação no
  "a cada quadro" (o sprite parava no primeiro quadro). Teste no `snowDescentRuntime.test.ts`.
- **Poda de grupo no básico pergunta à projeção** (`worldGroups.ts`): sprite de pista tem
  `y` = distância, e o retângulo da tela apagava os itens à frente e chamava o `onLeave`.
- **O placar só aparece com "Mostrar vidas e placar"** e o rodapé só nomeia os controles que
  a pista tem (`drawHud` ganhou `hud` e `controls`). Telas prontas sozinhas não desenham
  mais "VIDAS 0". Com placar, R recomeça (está na dica e no manual).
- Recriar a pista solta os sprites da criança e destrói só as cópias; pedir a mesma vista a
  cada quadro não reconstrói a pista (era aviso falso citando "Criar pista"); cada cópia do
  Avançado ganha as próprias tabelas `_stateAnims`/`_stateLooks`/`_platFrames`.
- ⭐ **O manual cita blocos pela face real** (`scene-2d/docs.test.ts`: todo negrito do
  `sceneDocumentation` tem que casar com o `message0` de um bloco, `…` = soquete).
- ⚠️ **O runtime do básico não pode ter template literal fora de comentário**: a
  compactação apaga linhas e o teste de equivalência não reanalisa o miolo de um template
  (`bundle.test.ts` agora trava). Folga atual: ~7 KB cru e ~2,3 KB gzip sob o teto.
- ⚠️ Catálogo de bloco novo pede o typecheck de TODOS os pacotes (members lê o catálogo sem
  DOM) e o e2e `reino-zero-performance.spec.ts` tem teto de 790.000 bytes no srcdoc.
- Registrado e não mudado: encontro com o item exatamente na distância do jogador (Δz = 0)
  não dispara; o Avançado só zera a cena no `resetProject`.

## Comandos

- `bun run dev` — playground Vite (porta 5173; rota `/dual` = 2 instâncias lado a lado)
- `bun run gen:server-examples` — regera o `__gen_serverExamplesIndex.ts` (ver seção acima)
- `bun run typecheck` / `bun run test` / `bun run check`
- `bun run e2e` — suíte Playwright completa em Chromium, cenários de segurança/CSP em Firefox e a
  gravação de saída em WebKit
- `bun run e2e:smoke` / `e2e:gallery` / `e2e:security` / `e2e:a11y` / `e2e:flush` — recortes locais
  rápidos (o `e2e:flush` roda o `reload-flush.spec.ts` no Chromium e no WebKit)
- `bun run gen:game-3d-examples` / `check:game-3d-examples` — regenera ou valida a IR dos exemplos
  do Jogo 3D e do Jogo 3D Avançado; `gen:world-3d-examples` / `check:world-3d-examples`, a do Mundo 3D
- `bun run gen:snow-descent` / `check:snow-descent` — regenera ou valida a IR dos três jogos
  "Descida da Neve" a partir de `examples/snowDescentSource.ts`
- O CI roda Chromium em 3 shards e os projetos Firefox e WebKit definidos em `playwright.config.ts`.
- ⚠️ Se o servidor do e2e estourar os 120 s do `webServer`: suba-o à mão
  (`E2E_PORT=5297 bun scripts/serve-e2e.ts`) e rode com `PW_REUSE_SERVER=1`. Em 11/09/2026 o
  `webServer` esperou os 120 s sem resposta duas vezes seguidas, e à mão o build levou 6 s (causa
  não achada). O servidor serve o BUILD: mudou o código, suba de novo.

## Home "Meus Jogos" no padrão Pinta (08/2026)

⭐ **Seções do host (15/10/2026):** `ProjectList.sections` (`ProjectListSection`, exportado):
cada seção tem `key`, `title`, `description?`, `includes(project)` e `action?` (link de verdade
com `onNavigate`). Os projetos aceitos saem da grade principal e ganham uma faixa com
`.sz-tool-section-title`; a busca e o filtro de modo valem para todas, o contador conta tudo,
seção vazia não aparece. O Estúdio não sabe quem cria esses jogos: o kids usa para os jogos dos
planos do Pensa (`pensa-<32 hex>`). Sem seções, nada muda. Testes em `ProjectList.test.tsx`.

⭐⭐⭐ **11/09/2026 — o desenho das telas-modelo (a imagem "Meus Jogos" dela, medida a 1440px).**
A lista virou TRÊS FAIXAS de borda a borda que rolam juntas (o cabeçalho deixou de ficar preso em
cima): **creme** (`<header>`: [menu][seta "Voltar para Criar"] + h1 `sz-tool-title` + subtítulo;
à direita a pílula do selo, o tema só no playground, "Importar" e "+ Novo projeto"; linha 2 com os
chips de ícone de linha `IconBlocks`/`IconCode`, "Ver os jogos prontos" com `IconGamepad`, a busca
e o ordenar com a seta desenhada) → **céu** (`<section aria-labelledby>`: o painel dos jogos
prontos como cartão, a grade `.sz-tool-grid` com o cartão **"Novo projeto"** PRIMEIRO e o rodapé
"Mostrando N de M") → **lilás** (só com projetos: `.sz-tool-cta-card` com o ladrilho amarelo da
câmera, "N projetos guardados na sua conta" / "neste aparelho" e a pílula creme "Importar um
jogo"). Tudo são receitas de `@sistemazero/ui/tool-chrome.css`; as `sz-home-*` do `studio.css`
SAÍRAM (o `tokens.test.ts` trava que nenhuma regra volte). Detalhes que custaram medida:
- O **cartão "Novo projeto"** é um `<button>` com nome próprio ("Novo projeto Comece do zero no
  Estúdio."), então o "+ Novo projeto" do cabeçalho segue ÚNICO para os e2e (que usam o nome
  exato); some quando a lista está filtrada; `min-h-40` (numa fileira a grade o estica até os
  288px dos projetos, sozinho no celular ele não fica com 288px vazios).
- **Um import só**: `ImportButton` ganhou `ref` com `open()` (`ImportButtonHandle`); o cartão
  lilás chama o MESMO input e o MESMO modal de aviso. Teste: um `input[type=file]` na página.
- **A pílula do cabeçalho** mostra o `status` do host (o que acontece agora) e, com ele nulo, a
  conta em repouso (`account`: "Guardado na sua conta", tom ok). A frase do cartão lilás diz
  "na sua conta" só com `account`; sem ela, "neste aparelho" (nunca promete nuvem que não há).
  Com o selo em `warn` ou `danger` ("Sem internet agora", "Não consegui guardar") também
  "neste aparelho": a cópia local sempre existe, e o cartão logo abaixo do selo não pode dizer o
  contrário dele (full review de 11/09/2026).
- **Seta de voltar** (`VoltarDaPlataforma`, da galeria única em `ui/src/kids/galeria`): `<a href>` com o
  nome no `aria-label`; clique simples chama
  `back.onNavigate()` (sem recarregar), com Ctrl/Cmd/Shift/Alt ou botão do meio o navegador cuida.
- **Cartão do projeto**: `.sz-tool-card` (branco, 20px, sem borda aparente), título
  `.sz-tool-card-title` (Baloo 800 de 15px, a receita comum das galerias), "⋯" com `-mt-2.5 -mr-2.5`
  para os pontinhos ficarem na 1ª linha do nome, capa `.sz-tool-cover` (o aviso ganhou o
  `IconImage` de linha no lugar do 📷), "Abrir" em `.sz-tool-pill--primary` de largura inteira com
  `IconFolderOpen` (o nome segue "Abrir"). Chaves i18n novas: `projects.newCard.hint`,
  `projects.saved.{account,accountOne,device,deviceOne,hint}`, `projects.importCta`; saiu
  `kits.scratch` (o cartão "Novo projeto" é o "começar do zero"). Nada de `<main>` próprio: a
  lista mora dentro do `<main>` do host.
- Medido no playground a 1172px (= 1440 com o menu de 268): faixa creme de 218px (a imagem tem
  215), cartões de 246×288 (244×284), busca de 280px (277), "Abrir" de 212×40 (212×41).
- Testes: `ProjectList.test.tsx` (cartão novo, lista vazia sem faixa lilás, um import só) e
  `ProjectList.hostChrome.test.tsx` (seta + clique com Ctrl, seta sem menu, conta em repouso ×
  aparelho, o selo vence a conta).

⭐⭐ **07/09/2026 — cabeçalho de DUAS linhas (imagem-modelo dela; "o cabeçalho ocupa espaço
demais").** (⚠️ HISTÓRICO: as receitas `.sz-tool-btn`, `.sz-tool-btn-3d` e `.sz-tool-panel` citadas
aqui saíram da folha compartilhada em 11/09/2026; a galeria de hoje é a das telas-modelo, na seção
acima.) Linha 1 (`<header class="sz-tool-header px-6 pt-4 pb-7">`): menu do host + h1 "Meus
Jogos" + subtítulo à esquerda; à direita o selo do host (`.sz-tool-status`), o `ThemeToggle`
(`sz-tool-btn sz-tool-btn--icon`, nome "Mudar tema" intacto), "Importar" (`ImportButton` =
`<button class="sz-tool-btn">` com `IconUpload`) e "+ Novo projeto" (`.sz-tool-btn-3d`). Linha 2
(`.sz-tool-toolbar mb-12`, no `<main class="px-6 pb-6">`; o ritmo vertical é o da galeria do
MOLDA, que ela aprovou: 28px do cabeçalho aos filtros e 48px dos filtros à grade, medidos lá em
1280px; o mesmo no Pinta e no Pensa): à esquerda o `fieldset.sz-tool-chips`
(legend "Modo" `sr-only`; segue nomeando o `role="group"` do teste) com os chips Todos/Blocos/
Código e o botão "Ver os jogos prontos" (`aria-expanded` + `aria-controls="sz-kits-panel"`, só
com `showExamples` e projetos); à direita a busca (`label.sz-tool-search-wrap` + `IconSearch` +
`input.sz-tool-search`) e o `select.sz-tool-select`. O painel dos kits (`#sz-kits-panel`,
`.sz-tool-panel`) abre ENTRE a toolbar e a grade, dentro do rolável (o `import('./KitGallery')`
segue dinâmico). O h2 "Meus projetos" virou **`sr-only`** (o teste exige o heading; visível era o
título redundante). Rodapé: "Mostrando N de M projetos" (`projects.searchCount(One)`) como `<p>`
permanente e **`role="status"` SÓ ao filtrar** (a régua de `ProjectList.test.tsx`: um status ao
filtrar, nenhum sem filtro) + "Precisa de ajuda para começar?" (`projects.help`, só com
`showExamples`; abre os kits e rola até eles). Ganho: 276-344px → ~204px até a 1ª fileira. As
receitas `sz-tool-*` vêm de `@sistemazero/ui/tool-chrome.css`; `.sz-home-btn-ghost` foi
APOSENTADA (o `.sz-home-btn3d` fica: é o "Abrir" do card). ⚠️ `project-list-accessibility.spec.ts`
casa `span.rounded-full.uppercase.tracking-wide` (o selo do CARD): nada novo na lista pode ser um
`<span>` com essas três utilitárias. Testes: `describe('ProjectList — cabeçalho de duas linhas')`.

A `ProjectList` virou cabeçalho de SEÇÃO da comunidade, espelhando a galeria "Meus desenhos" do
Pinta: h1 display `t('projects.heroTitle')` ("Meus Jogos") + subtítulo `t('projects.subtitle')`
("Dê vida aos seus jogos...") à esquerda, ações à direita terminando na ÚNICA pílula 3D primária
("+ Novo projeto"); **largura TOTAL** (sem `max-w-5xl`).

- ⭐ **Grade por `auto-fill`, não por `grid-cols-N`** (`PROJECT_GRID_CLASS`,
  `minmax(225px, 1fr)` + `gap-4`). Com o `xl:grid-cols-4` de antes o teto era o número de COLUNAS,
  então o card ENGORDAVA conforme a tela crescia (~456px num monitor de 1920). Agora a largura do
  card fica estável (~230–270px) e é a quantidade de colunas que acompanha a tela — medido:
  1280→5 · 1366→5 · 1440→5 · 1600→6 · 1920→7 · 2560→9. `auto-fill` e NÃO `auto-fit`: com `auto-fit`
  as faixas vazias colapsam e dois projetos numa tela larga viram dois cards de faixa inteira.
  ⚠️ O piso 225px é o MESMO do `.pensa-project-grid` de propósito — os cards do Estúdio e do Pensa
  saem do mesmo tamanho sem número mágico para sincronizar.
- **Card em `h-72`** (era `h-48`): a capa é `flex-1`, então a altura do card é o que sobra para
  ela. Com 192px a foto virava uma tira de ~60px, achatada demais para reconhecer o jogo; com
  288px ela fica em ~124px, ou seja ~1.5:1 — perto do palco 5:3 do `/jogar`. O rodapé é
  **EMPILHADO** (data numa linha só + "Abrir" de largura inteira): medido, "Atualizado em
  06/08/2026, 20:13" ocupa 183px e o botão mais 79px, então lado a lado o card precisaria de 298px
  — e 298px derruba a grade para 4 colunas num monitor de 1366. ⚠️ O skeleton de carregamento tem
  a MESMA altura (senão volta o layout shift).

- **Classes `sz-home-*` em `studio.css`** (sob `[data-sz-theme]`, vars `--sz-home-gradient`/
  `--sz-home-cta` com fallback kids + override no claro): `.sz-home-btn3d` (pílula gradiente com
  sombra dura, espelho do `.pin-btn-3d`), `.sz-home-btn-ghost` (⚠️ SECUNDÁRIO mas ainda BOTÃO:
  borda 2px + sombra `0 2px 0` + fundo de painel. Com `border: 0` + fundo transparente, "Importar"
  e "Ver os jogos prontos" liam como texto solto na página e só o hover revelava que eram
  clicáveis), `.sz-home-panel` (borda 2px, raio
  1rem, sombra `0 3px 0` — espelho do `pin-panel`), `.sz-home-pop` (hover com guarda
  reduced-motion). ⚠️ Nomeadas `sz-home-*` porque o host kids tem GLOBAIS `.sz-display`/
  `.sz-btn-gradient` — não colidir. Estilo load-bearing vive nas classes CSS (o `cn()` do studio é
  join simples, sem tailwind-merge), aplicadas via `className` nos `Button` — **`ui-internal/
  Button.tsx` fica intocado** (vazaria pro editor inteiro).
- `ProjectCard` usa `sz-home-panel sz-home-pop`; kebab/menu/inputs na receita 44px + borda 2 +
  canto xl. ⚠️ As constantes `MENU_WIDTH`/`MENU_HEIGHT` (posicionamento do menu portalado) andam
  em LOCKSTEP com o restyle do menu.
- **Nomes acessíveis dos e2e INTOCÁVEIS** (lista na seção de regras): `+ Novo projeto`, `Importar`,
  `Ordenar projetos`, `Buscar projeto…`, `Abrir`, `Mais ações`, etc. — `ProjectList.test.tsx`
  trava o copy do cabeçalho E esses nomes.


### A lista por faixa (11/12/2026)

`ProjectList` pergunta `useCreatorGalleryBand()` (`@sistemazero/ui/creator-gallery-band`, que lê
`creatorBandVisual` do core; a faixa chega pelo `CreatorPresentationProvider` que o
`studio-full-client` já põe em volta da lista). Sem faixa e do Inventor em diante, nada muda. Nas
três faixas o "+ Novo projeto" do cabeçalho e o cartão novo da grade saem: o botão grande da
abertura chama o MESMO `openCreation` (a Cena Viva na Faísca/Explorador). Faísca: "Criar um jogo"
enorme com o Zappy, a linha 2 no "Procurar" (`<details>`), `ProjectCard layout="block"` (`h-80`,
nome `text-xl`, "⋯" de 56px, "Abrir" grande, sem a data) na `.sz-tool-grid--blocks`. Explorador:
a frase e o "Novo jogo", cartões de sempre. Construtor: "Na sua faixa: Jogo 2D", a cabeça
`.sz-tool-table__head` e `ProjectCard layout="row"` dentro de `.sz-tool-table` (grade no
`studio.css`, fora de camada: capa de 72px, nome com "JavaScript · Blocos", "Mudou hoje", "Abrir";
o rodapé vira `display: contents`), com o "Ordenar" que já existia. O menu "⋯" (renomear,
duplicar, exportar, apagar) é o mesmo nos três. Testes: `ProjectList.hostChrome.cases.tsx`
("ProjectList × faixa").

## Vitrine de kits + micro-celebração (07/2026)

- **`KitGallery`** (`src/projects/KitGallery.tsx`, interno): vitrine "Que jogo você quer criar?"
  na `ProjectList` — cards dos EXEMPLOS das extensões oficiais (+ clássicos) que criam um projeto
  NOVO já com o jogo em blocos (`createEmptyProject` + IR do exemplo + `buildWorkspaceStateFromIR`
  + `generateProjectFiles` + `persistProject` — SEM tocar o projectStore; o StudioCore re-registra
  os blocos da extensão no load) e o abrem via `onOpenProject`. Lista VAZIA = a vitrine É o
  onboarding (com "Quero começar do zero"); lista cheia = botão "Ver os jogos prontos" colapsável.
  Emojis decorativos por nome de exemplo (`KIT_EMOJI`, fallback 🎮); i18n `kits.*`.
- **ActivityPanel**: micro-celebração ao passar TODAS as checagens — banner `<output>` verde com
  pop finito (`.sz-activity-pop` no studio.css; `prefers-reduced-motion` desliga a animação).

## Contrato nativo Molda e recursos de skin (09/2026, lote 117)

- **Pintura animada do Molda (lote 226)**: o contrato versionado chega em
  `material.userData.molda.flipbook` (grade, sequência, fps, loop) e o
  `KHR_texture_transform` do GLB já deixou a textura na primeira célula.
  `collectModelFlipbooks` roda UMA vez no parse e guarda o **material**, não o mapa (uma
  textura que chega depois continua sendo animada); `stepModelFlipbooks` entra em
  `stepSystems`, ao lado das faíscas, então **a pausa congela a pintura** de graça.
  ⭐ UMA linha do tempo por MATERIAL, compartilhada por todas as cópias do molde: a folha
  é a mesma textura para todo mundo, e um relógio por entidade custaria uma cópia da folha
  na GPU por boneco (1024² = 4 MiB cada). A sincronia é contrato, não acaso, e uma pintura
  sem repetição toca uma vez por MODELO, não por boneco. Nada entra na posse do lote 118:
  a textura é do cache e morre em `disposeCachedModels`. ⚠️ `placeFlipbook` devolve se
  colocou, e o passo só é registrado quando colocou — marcar antes travava a pintura para
  sempre quando a textura ainda não existia no primeiro quadro. Contrato diferente de 1,
  grade vazia, fps não positivo ou célula fora da folha ficam PARADOS, sem adivinhação.

- Lote Molda 187: data URLs das duas fixtures atualizados para a reflexão V da
  exportação corrigida. Prova byte a byte e hashes históricos no produtor confirmam
  que somente UV mudou nessas fixtures; poses, clipes e skin continuam idênticos.
  Consumidor usa os mesmos testes/runtime, sem importar implementação Molda.
- Os três motores 3D consomem `official-extensions/__tests__/three3d/molda-skinned.json`,
  `molda-articulated.json` e `molda-flipbook.json` (movidas de `game-3d-advanced/__tests__/fixtures/`
  no lote 2 do review 3D; o `sceneStudioContract.test.ts` do Molda lê o mesmo caminho)
  como dados portáteis. Não importar código Molda no runtime Studio. As fixtures
  são reproduzidas e validadas no pacote produtor; os testes Studio usam loader,
  matemática, SkeletonUtils e mixers reais, com GPU simulada. Isso não homologa
  aparência/WebGL/CSP, nem ativa ponte pública ou suporte do motor básico.
- `cloneModel` usa clone comum apenas sem SkinnedMesh. Skin requer SkeletonUtils;
  erro preserva a peça de reserva e avisa, sem compartilhar ossos. A instalação
  é preparada antes de retirar a reserva; callback de molde substituído ou runtime
  encerrado não pode instalar uma árvore órfã. `modelClips` pertence ao modelo
  instalado no template, não à mera presença de um arquivo no cache.
- Cada template/entidade possui seus Skeletons; geometria/material são do cache.
  Reciclar conserva recursos reutilizáveis. Reiniciar ou encerrar chama
  `disposeModelPools` para incluir também raízes recolhidas fora da cena: parar e
  uncacheRoot do mixer, liberar boneTexture pelo Skeleton e limpar os recursos.
  `disposeMoldTemplate` e `disposeImportedModel` liberam seus próprios Skeletons.
  Reinício não descarta geometria/material do cache; teardown deduplica recursos
  compartilhados. Não confiar somente em scene.traverse para liberar os pools.
- Lote 118: cada recurso de pool guarda a receita dona e a revisão clonada. Somente
  ambas iguais à receita atual permitem reaproveitamento. Instalar um GLB ou alterar
  a receita invalida os recursos recolhidos antigos; instâncias ainda vivas conservam
  seus ossos/clipes até serem recolhidas. `returnModelResource` cobre recolhimento,
  compactação de varreduras e releaseAll; não adicionar atalhos de push em free[].
- Materiais próprios de primitivas/reservas são registrados na criação em
  `ownedMaterials`, inclusive reservas substituídas durante carregamento. A receita
  aposentada só os libera quando `resourceCount` chega a zero; não percorrer o
  template atual para inferir ownership nem usar nomes de molde para essa decisão.
  GLB conserva seu próprio cache compartilhado. Teardown usa a mesma deduplicação
  de geometrias para cena e UNIT_GEOS. A suíte cobre 20 trocas e descarte de 126
  texturas de ossos, mas esses contadores não medem memória/GPU em hardware.

## Backlog

- `<ProjectList>` adapter-based (hoje acoplada ao IndexedDB local).
- `baseUrl` da IA (OpenRouterProvider não suporta).
- CSS pré-compilado como alternativa ao `@source` dos consumers.

## Minijogos aprovados (desafios-16, 29/10/2026)

Cópias aprovadas do Arquipélago: o leitor JavaScript preserva programmingLanguage explícito em documentos v2. Regressão com o projeto real do Bosque em member-shell/tests/arquipelago-minijogo-project.test.ts.

Plano e testes: docs/plans/2026-10-29-arquipelago-minijogos.md.

## Visual do Blockly para outras ferramentas (29/10/2026)

Entrada `@sistemazero/studio/blockly-theme` (`src/blockly/publicTheme.ts`): `szThemeFor`,
`CATEGORY_COLORS` e `ensureWhiteTextContrast`, só aparência. Quem usa hoje é o editor da rotina dos
Lumis do Arquipélago, que mora no member-shell (`components/arquipelago-rotina/`). Ele chegou a
morar aqui como `./lumi-editor` e saiu no mesmo dia: o Estúdio não depende de pacote de jogo
(`@sistemazero/arquipelago-contracts` saiu das dependências). Ferramenta de jogo que precisar de
Blockly fica na plataforma e pede só o visual por esta entrada.

## Ferramentas de curso na Família

A extensão training-game mantém o conjunto essencial de 16 blocos. As opções extras ficam no catálogo, paleta e exemplos. Para atualizar o motor isolado da Família, rode bun --no-env-file run --cwd packages/studio gen:family-training na raiz. Verifique check:family-training e __tests__/familia.test.js. Conserve a leitura das partidas anteriores ao evoluir a definição. Referência antes da troca em 31/12 (Actions 53021348642): 103075 bytes, 42432 gzip, primeira tela entre 28 e 49 ms e toque em 9 ms com CPU 4x mais lenta. A arte e os nomes vêm de training-game, inclusive nos projetos anteriores. Edite a fonte na extensão, rode gen:training-visual e gen:family-training. O gerador sincroniza desenhos, cenas e dicionário para o documento isolado. O elenco da Família, seus assuntos e as regras dos 18 jogos só entram no documento da ferramenta, sob demanda.

### Como manter o visual do Jogo de Treino

A fonte fica em `src/official-extensions/training-game`. Em `visual`, `frame.ts` mantém cenário, personagem e fala entre rodadas. `stage.ts` posiciona o balão com o bico atrás das letras. O tabuleiro e os controles vêm das mecânicas. Aplique o espaço inquebrável só na exibição de quantias. O texto do projeto e a leitura em voz alta mantêm o original. Use `coinLabel` na bandeja e nas peças. Em qualquer cenário, a presença de R$ no enunciado ativa dinheiro em montar. A etiqueta só revela o preço quando ele é dado ou quando se acerta.

Para acrescentar uma cena, implemente a função em `CENARIO` e os dados de `LUGAR` em `visual/illustrations.mjs` e confira a chave no catálogo. Para uma peça, associe o mesmo identificador à arte em `drawings.json` e ao nome em `lexicon.json`. Os desenhos comuns estão em `visual/common.json`. Acrescente sinônimos em `visual/names.ts` e teste palavras inteiras, plural, cor e precedência dos desenhos do projeto. Rode `gen:training-visual` e depois `gen:family-training` no pacote studio.

Em **Cenário**, as 30 miniaturas e a cópia para o Pinta usam as mesmas funções da partida. As artes dos narradores saem de `art.ts` e `visual/illustrations.mjs`. Para mudar as imagens oficiais do Zappy, rode também `bun --no-env-file scripts/gen-training-art.ts`. Não edite os gerados. Uma cena de história aceita as opções `{ cara: "duvida", junto: "ninguem" }`. O código com dois argumentos mantém as duas escolhas automáticas. As setas ficam em `program` depois da batida. O cursor da faixa aponta o passo a corrigir. Só Recomeçar limpa a sequência inteira.

Nas práticas de lembrar, procurar e de dupla, `grid` (`exercises.ts`) escolhe quantos cartões vão por linha: testa de 1 a 4 no celular e de 1 a 6 no computador e fica com a divisão de desenho maior em que cada palavra cabe inteira. A última linha fica no centro. O teste "os cartões de procurar cabem no quadro" confere 320, 390 e 1013 px com até 16 cartões. No trem da sequência e nas respostas, `wholeWords` (`visual/classic.ts`) diminui a letra do grupo inteiro até a palavra mais comprida caber. Palavra nunca parte no meio: a prova `treino-visual` confere isso em 320, 390, 768 e 1013 px.

As capas pertencem à galeria carregada sob demanda. Depois de alterar um exemplo, regenere o índice com `bun --no-env-file scripts/gen-server-examples.ts`. Baixe o artefato treino-visual do commit com os jogos atualizados e rode `bun --no-env-file scripts/gen-training-covers.ts PASTA` na pasta do Estúdio. Confira as onze miniaturas na ordem dos exemplos e o teste de ida e volta. A prova de navegadores usa os seis tamanhos de quadro com e sem lotação, sem internet e com teclado, em Chromium, Firefox e WebKit.

A prova visual do Actions 53072675991 mediu 376555 bytes e 131576 com gzip. Com limitação de CPU de 4×, a primeira tela levou de 32,6 a 46,6 ms e o toque levou 86,2 ms. A prova compara pixels com e sem bico e verifica preços, centavos, prateleiras e as distâncias entre fala e personagem.

Na prova visual 53136640240, com a nova arte e os exemplos, o motor do Estúdio passou de 103075 para 390885 bytes, de 42432 para 127998 com gzip. O acréscimo de 85566 bytes comprimidos ficou abaixo do teto de 90 KB. Com CPU a 4× de lentidão a primeira tela levou entre 81,6 e 205,5 ms e o toque levou 69,1 ms. Para medir de novo, use o arquivo medidas.json do artefato treino-visual. A rotina mede o primeiro quadro dos dez tipos antes de voltar a CPU à velocidade normal.
