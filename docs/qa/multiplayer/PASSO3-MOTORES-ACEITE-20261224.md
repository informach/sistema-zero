# Passo 3 do Multiplayer: motores (MP-30 a MP-43), aceite de 24/12/2026

Levantamento item a item de
[`04-editor-publicacao-e-mural.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/04-editor-publicacao-e-mural.md)
(MP-30 a 33), [`05-adaptadores-javascript.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/05-adaptadores-javascript.md)
(MP-34 a 38) e [`06-adaptadores-python.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/06-adaptadores-python.md)
(MP-39 a 43), com a [adequação](../../superpowers/plans/2026-11-29-multiplayer-completo/11-adequacao-familia-kids-escola.md)
e o [plano do SDK Python](../../superpowers/plans/2026-12-05-multiplayer-sdk-python.md). Cada prova
foi conferida na árvore da origin/staging `0465a29083`.

Onde roda: `ci-estudio` (suíte do Estúdio com o kernel certificado: adaptadores, harness, Python no
Bun), `studio-python-extensions` (CPython com pygame-ce e Raylib reais), `ci-pacotes`
(`check:python-text-sources`, `check:pgzero-games`, `check:raylib-games`, `check:pygame-games`,
exemplos 3D/Mundo), `ci-demais` (`check:pro-engine-copies`, `check:scene3d-runtime`),
`studio-e2e-*` (Chromium, Firefox, Firefox WebGL, WebKit), `multiplayer-online-browser` (salas
online pela borda real) e `ci-multiplayer` (servidor). Última staging com o CI inteiro verde:
run `51572358215` (`f72743dc37`); de lá até `0465a29083` nada mudou em adaptadores, harness,
`runtime/python` nem e2e. Run `51603057324` (`2bcb0cf308`): `ci-estudio`, `ci-multiplayer`,
`studio-python-extensions`, `multiplayer-online-browser` e `studio-e2e-*` verdes.

Classes: **a** provado; **b** feito, faltava a prova; **c** faltava implementar; **d** depende da
dona; **sd** superado por decisão. Itens comuns aos dez motores (quinto jogador recusado, fim de
direito no servidor, segredo da vaga, só o autor abre) são provados uma vez no servidor:
`multiplayer/tests/integration/authoritative-room.test.ts::quatro jogadores, quinto recusado…`,
`multiplayer/tests/unit/rights-watch.test.ts`, `multiplayer-client/tests/bridge-protocol.test.ts::o
estado real do kernel contém somente o privado da própria vaga`, `members-hosting-policy.test.ts`.

## MP-30 · Catálogo e codecs Python

| Item | Prova | Situação |
| --- | --- | --- |
| O codec genérico não absorve `sz.request_action`; dono, ordem dos codecs | `studio/src/python/extensions/multiplayer/negatives.test.ts`; `catalog.test.ts::ids próprios do Python, dono Multiplayer…` | a |
| Mesmas primitivas do JS; mapas de fonte | `catalog.test.ts::as 31 operações do contrato têm bloco Python…`; `sourceMap.test.ts` | a |
| Instalar exige motor e release (recusa) | `extension.test.ts::instalar exige um motor, a versão exata e a liberação da release (MP-22)`; `editorHost/labPython.test.ts` | a |
| Instalar com a release certa passa nos cinco motores (caso positivo) | sem teste | b |
| Ida e volta nos cinco motores, bytes iguais ao JS | `roundtrip.test.ts` (5 regras × 5 motores) | a |
| Ids aprovados na release; marcas e catálogo | `studio-runtime/tests/python-promotion.test.ts::a release that asks for Multiplayer declares it and approves exactly its blocks`; `objectives-python-releases.json` (`2026-12-24-multiplayer-raylib-1`) | a |
| Publicar a release e o deploy do Worker | último `deploy-qualified-runtime` (`51492687258`) é anterior à release do Raylib | d |
| A criança põe o Multiplayer num projeto Python | `PythonExtensionsPanel.tsx` não oferecia; o JS oferece | c |
| Autoria Python no editor real (Frame e Worker) | `e2e-runtime/python-multiplayer-authoring.spec.ts`, fora de qualquer workflow | b |
| Aula ou biblioteca não abre criação livre com o Multiplayer | sem teste em `course-unlocks` | b |

## MP-31 · Formato do projeto e publicação imutável

| Item | Prova | Situação |
| --- | --- | --- |
| Exportar e importar sem credenciais | `studio/src/state/multiplayerProjectFlows.test.ts` ("credenciais de sala nunca são guardadas") | a |
| Formato futuro preserva os bytes; adulteração recusada | `src/core/multiplayer-project.test.ts`; `core/tests/studio-project-multiplayer.test.ts` | a |
| Conversão para o formato 3 | código sem chamador: a sala compila o formato 2 no servidor ([FORMATO-2-SALA](FORMATO-2-SALA-20261224.md)) | sd (decisão 3) |
| Servidor recompila e confere antes do recibo da sala | `multiplayer/tests/unit/publication-origin.test.ts`; `saved-project-origin.test.ts::bytes trocados no armazenamento não passam pelo recibo` | a |
| Publicar r2 não altera as salas de r1 | `studio-runtime/tests/retained-room-revision.test.ts`; `member-shell/tests/multiplayer-publication-room.test.ts`; `multiplayer/tests/db/publication-artifact-lease.test.ts` | a (código) / d (deploy do Worker) |
| Publicação de um jogo Multiplayer de verdade | `STUDIO_UNRELEASED_EXTENSION_IDS=['multiplayer']` recusa a publicação; tirar da lista é o lançamento | d |
| A publicação guarda os hashes de regras, kernel e motor | a sala guarda `rulesHash`/`kernelHash` ao nascer; a publicação não | c (vem junto com o lançamento) |
| Troca de motor com migração explícita de ids | 26/12: `studio/src/core/multiplayer-engine-switch.test.ts`; `state/multiplayerEngineSwitchFlows.test.ts`; `core/tests/studio-project-multiplayer.test.ts` ([recibo](MP-31-TROCA-DE-MOTOR-20261226.md)) | a |
| Parâmetros pedagógicos permitidos | sem contrato | sd (decisão 4) |
| Fixtures Clássico/Python/Pro; duplicar não herda autoria; só o autor abre | `multiplayerProjectFlows.test.ts`; `publication-origin.test.ts::autor diferente de quem pede recusa…` | a |

## MP-32 · Simulador local de quatro jogadores

| Item | Prova | Situação |
| --- | --- | --- |
| Sala local e servidor dão o mesmo resultado | `multiplayer/tests/integration/local-room-parity.test.ts`; `simulator/parity.test.ts` | a |
| Quatro telas, teclado, toque, acessibilidade, RTT e perda; cartas privadas | `studio/e2e/multiplayer-simulator.spec.ts`; `multiplayer-editor-four.spec.ts` (3 navegadores) | a |
| Quatro telas nos motores JS | `e2e/multiplayer-editor-lab.spec.ts` (cinco motores, 3 navegadores) | a |
| Quatro telas nos motores Python no navegador | só o Raylib no CI (`python-raylib-lab.spec.ts`); Turtle e Pygame Zero têm spec fora do CI; pygame-ce não tem | b |
| Pausa, recomeço, encerramento | `editorHost/labSession.test.ts`; `multiplayer-editor-lab.spec.ts::a equipe abre as quatro telas, pausa, recomeça e encerra` | a |
| Sem rede, sem slot, texto de teste local | texto conferido; nenhum teste de rede | b |
| Memória em cem recomeços | `multiplayer-simulator.spec.ts::100 ciclos…`; `adapter-cycles.test.ts`; `python*Cycles.test.ts` | a |
| Memória na troca de motor | sem teste | b |

## MP-33 · Harness comum dos adaptadores

| Item | Prova | Situação |
| --- | --- | --- |
| O harness pega o adaptador defeituoso; runner com código de saída | `studio/tests/multiplayer/adapter-harness.test.ts` | a |
| Cenários comuns nos cinco motores JS, três modos e híbrido | `adapter-harness.test.ts::game-2d confirma a moeda uma vez nos três modos`; `mp35/mp36/mp38-integration-review.test.ts` | a |
| Valores `choice` e `entity-ref` nos cenários | só `player-ref` nas fixtures | b |
| Cenários comuns nos cinco motores Python | `OFFICIAL_ADAPTERS` só tem JS; a prova está nas suítes por motor (`adapters/python*Kernel.test.ts`) | c |
| `adapter-support.json` gerado por SHA; catálogo só com o homologado | não existe | c |
| Alvos `pro` e `web-export` | `adapter-harness-pro.test.ts` ([MP-44](MP-44-PRO-20261224.md)); `adapter-harness-web-export.test.ts` ([MP-50](MP-50-EXPORT-WEB-20261224.md)) | a |
| Alvo `native-python` | coberto pelo runner da [MP-49](MP-49-PACOTE-LOCAL-20261224.md) (15/15 em Linux e Windows), não pelo harness | sd (decisão 1) |

## MP-34 · Jogo 2D

| Item | Prova | Situação |
| --- | --- | --- |
| Moeda concorrente nos três modos, no Bun e nos três navegadores | `adapter-harness.test.ts::game-2d confirma a moeda uma vez nos três modos`; `e2e/multiplayer-adapter-game2d.spec.ts` | a |
| Entidade, geração, dono, transformação, colisão, replay; câmera local | checagens do harness; `game-2d/__tests__/multiplayerHost.test.ts` | a |
| Nascer/sumir, pausa, recomeço, fase das regras, física individual intacta, aviso do bloco local | cenários do harness; `multiplayerHost.test.ts::the confirmed pose is the sprite pose…` | a |
| Respawn no Jogo 2D | `adapters/game2dAuthoringSession.test.ts::respawn…` ([lote A JS](PASSO3-JS-LOTE-A-20261225.md)) | a |
| Cem ciclos, turnos no documento salvo, toque emulado no WebKit | `adapter-cycles.test.ts`; `multiplayer-editor-four.spec.ts` | a |
| Online: cooperação nos três navegadores, queda da borda, Kids e escola | `e2e/multiplayer-editor-online.spec.ts`, `-kids.spec.ts`, `-school.spec.ts` | a |
| Online em turnos e em ação | `e2e/multiplayer-editor-online-modes.spec.ts` (ação, queda da borda, fim do direito com a tela aberta e turnos, três navegadores; [lote B](PASSO3-ONLINE-LOTE-B-20261225.md)) | a |
| Fim de direito com a tela aberta | `e2e/multiplayer-editor-online-modes.spec.ts` (ação, queda da borda, fim do direito com a tela aberta e turnos, três navegadores; [lote B](PASSO3-ONLINE-LOTE-B-20261225.md)); `multiplayer-client/tests/host.test.ts::fim do direito com a tela aberta…` | a |
| Toque em aparelho físico; conferência logada | MP-57, conta de teste | d |

## MP-35 · Jogo 2D Avançado

| Item | Prova | Situação |
| --- | --- | --- |
| Plataforma móvel, salto, coleta; três modos e híbrido | `mp35-integration-review.test.ts`; `adapters/game2dAdvanced.test.ts` | a |
| Parâmetros da campanha; hash muda com a física; respawn e perigos | `game2dAdvancedPhysics.test.ts`; `game2dAdvanced.test.ts::espinhos e respawn…` | a |
| Compilação dos blocos de campanha para o kernel (chão, herói, moeda, espinhos, queda, ponto de retorno, plataforma, saída, tempo), com recusa do que não cabe | `adapters/game2dAdvancedCampaign.test.ts`; `compiler/campaign.test.ts`; `editorHost/labCompile.test.ts::a aventura que não cabe…` ([lote C](PASSO3-FISICA-LOTE-C-20261225.md)) | a |
| `controller-parity` (trajetória contra a campanha) | `tests/multiplayer/controller-parity.test.ts`; `mp35-integration-review.test.ts::o adapter avançado conserva o resultado do replay canônico`: os sete trechos (controle e contato) a 1 px nos três modos ([lote C](PASSO3-FISICA-LOTE-C-20261225.md), [lote C2](PASSO3-KERNEL-CONTATO-TURNOS-C2-20261226.md)) | a |
| Contato a 1 px (pouso andando, borda, quina) | o herói da aventura é corpo de peças (`tile-platformer`, kernel `ede89f6d…`): o kernel reproduz o resolvedor de peças da campanha; diferença máxima 6·10⁻¹⁴ px ([lote C2](PASSO3-KERNEL-CONTATO-TURNOS-C2-20261226.md)); `multiplayer-sim/tests/tile-contact.test.ts` | a |
| Estágios da campanha durante a partida (a saída troca a fase em todas as telas) | `game2dAdvancedCampaign.test.ts`; `game2dAdvancedCampaignPresentation.test.ts`; `multiplayerHost.test.ts::a aventura na partida…` ([lote C](PASSO3-FISICA-LOTE-C-20261225.md)) | a |
| Água, escada, plataforma de passar por baixo, bloco de prêmio, poder, tijolo e gatilhos na partida; buffer, corte e correr | zonas das peças e controle guardado no corpo de peças (kernel `a6b955bc…`); `controller-parity` em quinze trechos a 1 px (máx. 1,4·10⁻¹³ px) nos três modos; `multiplayer-sim/tests/tile-pieces.test.ts`; `adapters/game2dAdvancedCampaign.test.ts`; ensaio online da aventura em `multiplayer-editor-online-modes.spec.ts`, Chromium e Firefox ([peças](MP-35-PECAS-20261227.md)) | a |
| Inimigos (terrestre, voador, com espinhos, casco), guardião e saída que pede o guardião | recusados com a fase, o personagem e o que fazer; pedem kernel novo (andar de chão e pisada no passo, caminho periódico) — plano no [recibo das peças](MP-35-PECAS-20261227.md) | c |
| Online cooperação nos três navegadores | `multiplayer-editor-online.spec.ts` (`ENGINES`) | a |
| Online em turnos/ação, reconexão online, fim de direito | `e2e/multiplayer-editor-online-modes.spec.ts` (ação, queda da borda, fim do direito com a tela aberta e turnos, três navegadores; [lote B](PASSO3-ONLINE-LOTE-B-20261225.md)) | a |
| Toque no navegador | só unidade | b |

## MP-36 · Jogo 3D

| Item | Prova | Situação |
| --- | --- | --- |
| Carregamento atrasado não muda a autoridade | `adapters/game3dKernel.test.ts::asset-delay-same-state…`; `e2e/multiplayer-adapter-game3d.spec.ts` | a |
| Contrato completo nos três modos; câmera local; descarte | `mp36-integration-review.test.ts`; `game3dCycles.test.ts` | a |
| Reconexão com entidade removida (local); laboratório; online cooperação | cenário `reconexao`; `multiplayer-editor-lab.spec.ts`; `multiplayer-editor-online.spec.ts` | a |
| Online em turnos/ação, reconexão online, fim de direito | `e2e/multiplayer-editor-online-modes.spec.ts` (ação, queda da borda, fim do direito com a tela aberta e turnos, três navegadores; [lote B](PASSO3-ONLINE-LOTE-B-20261225.md)) | a |
| Toque na partida (o individual já tinha pelo editor, Mural, atividades e kits) | `preview/engineTouchControls.test.ts`; `game3dRuntimeBridge.test.ts::toque (MP-36)…`; `e2e/multiplayer-editor-lab.spec.ts` › toque nos motores 3D ([lote A JS](PASSO3-JS-LOTE-A-20261225.md)) | a (aparelho real: d) |
| Cenário do Molda e página com código | recusados com frase própria; o Molda na compilação, com o bloco, o lugar e o que trocar (`compiler/world3d.test.ts::lote D: o cenário do Molda…`; [lote D](PASSO3-MOLDA-AGUA-LOTE-D-20261225.md)); no kernel, pede colisor de malha e limites v2 | c (recusa) / d (kernel com malha) |

## MP-37 · Jogo 3D Avançado

| Item | Prova | Situação |
| --- | --- | --- |
| Referência de geração encerrada recusada; posse; projétil; rewind; efeito único | `adapters/game3dAdvancedKernel.test.ts` | a |
| Três modos, replay com atraso e perda, cem ciclos, pausa de quem hospeda | `game3dAdvancedKernel.test.ts`; `game3dAdvancedCycles.test.ts`; `e2e/multiplayer-adapter-game3d-advanced.spec.ts` | a |
| `nextLevel`/`loadScene` durante a partida | `game3dAdvancedAuthoringSession.test.ts::a fase nova liga o herói novo…`; `preview/gameKit3DPrelude.test.ts` (o cenário do Molda é recusado antes das telas; no kernel, lote D) ([lote A JS](PASSO3-JS-LOTE-A-20261225.md)) | a |
| Sem prêmio da plataforma pelo resultado | por construção, sem teste | b |
| Laboratório e online cooperação nos três navegadores | `multiplayer-editor-lab.spec.ts`; `multiplayer-editor-online.spec.ts` | a |
| Online em turnos/ação, reconexão online, fim de direito | `e2e/multiplayer-editor-online-modes.spec.ts` (ação, queda da borda, fim do direito com a tela aberta e turnos, três navegadores; [lote B](PASSO3-ONLINE-LOTE-B-20261225.md)) | a |
| Toque na partida | `game3dAdvancedRuntimeBridge.test.ts::toque (MP-37)…`; `e2e/multiplayer-editor-lab.spec.ts` › toque nos motores 3D ([lote A JS](PASSO3-JS-LOTE-A-20261225.md)) | a (aparelho real: d) |

## MP-38 · Mundo 3D

| Item | Prova | Situação |
| --- | --- | --- |
| Mundo imutável, mapa fora do estado, chunk atrasado, troca de revisão, reconexão local | `adapters/world3dKernel.test.ts`; `mp38-integration-review.test.ts` | a |
| Ferramentas, coleta, chegada, estado pessoal; cem ciclos | `world3dKernel.test.ts`; `world3dCycles.test.ts`; `e2e/multiplayer-adapter-world3d.spec.ts` | a |
| Recusa acima do orçamento com lugar **e sugestão** | `compiler/world3d.test.ts`; `server/savedProjectRules.test.ts::MP-38…` (laboratório e servidor); `saved-project-origin.test.ts::MP-38…`; `labOnline.test.ts` (frase própria, dica `world-budget`) ([lote A JS](PASSO3-JS-LOTE-A-20261225.md)) | a |
| Online: foto do mundo no studio-runtime, cooperação | `multiplayer-editor-online.spec.ts`; `studio-runtime/tests/world3d-map.test.ts` | a (ensaio) / d (deploy do Worker) |
| Precisão do chão no kernel (tolerância de 1 cm decidida antes) | `adapters/world3dTerrainParity.test.ts`: até 0,71 mm na grade do motor (antes 10 cm); o que não cabe é recusado com o lugar ([lote D](PASSO3-MOLDA-AGUA-LOTE-D-20261225.md)) | a |
| Água no kernel (regra do jogo individual a pé) | `adapters/world3dWaterKernel.test.ts`; `world-3d/__tests__/multiplayerLoteD.test.ts`; ponte sobre a água recusada com o lugar ([lote D](PASSO3-MOLDA-AGUA-LOTE-D-20261225.md)) | a |
| Cenário do Molda no kernel | recusado com o bloco, o lugar e o que trocar; no kernel pede colisor de malha e limites v2 ([lote D](PASSO3-MOLDA-AGUA-LOTE-D-20261225.md)) | c (recusa) / d (kernel com malha) |
| Toque na partida (o joystick do individual some enquanto a partida manda) | `world3dRuntimeBridge.test.ts::toque (MP-38)` e `no tablet, o joystick…`; `e2e/multiplayer-editor-lab.spec.ts` › toque nos motores 3D ([lote A JS](PASSO3-JS-LOTE-A-20261225.md)) | a (aparelho real: d) |
| Online em turnos/ação, reconexão online, fim de direito | `e2e/multiplayer-editor-online-modes.spec.ts` (ação, queda da borda, fim do direito com a tela aberta e turnos, três navegadores; [lote B](PASSO3-ONLINE-LOTE-B-20261225.md)) | a |

## MP-39 · Turtle

| Item | Prova | Situação |
| --- | --- | --- |
| Reconectar sem desenhar duas vezes; pose, dono, câmera; três modos e híbrido | `adapters/pythonTurtleKernel.test.ts`; `pythonTurtleNativeControls.test.ts`; `pythonTurtlePose.test.ts` | a |
| `forward`/`goto` locais, `clear`/`reset`, `bye`, erro do interpretador | `pythonTurtleInterpreter.test.ts` (CPython real) | a |
| Velocidade da animação não muda o resultado | indireto | b |
| Paridade, limpeza e sala nova, cem ciclos | `pythonTurtleKernel.test.ts::replay determinístico…`; `server/savedProjectRules.test.ts`; `pythonTurtleCycles.test.ts` | a |
| Lint Python | nenhum passo | c |
| Runner comum do harness | ver MP-33 | c |
| Online nos três navegadores e pelo tablet da escola | `e2e-runtime/python-turtle-online.spec.ts`; `python-online-kids.spec.ts` | a |
| Quatro telas, três modos e cem recomeços no navegador | `python-multiplayer-lab.spec.ts`, fora do CI | b |
| Reconexão online | `e2e-runtime/python-turtle-online.spec.ts` (queda da borda de 15 s, três navegadores); causa no servidor: a queda solta o movimento de quem caiu (`room-authority.test.ts`, `authoritative-room.test.ts`; [lote E](PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md)) | a |
| Toque | o Turtle não tem controles de toque (registrado na 4.1) | sd |

## MP-40 · Pygame Zero

| Item | Prova | Situação |
| --- | --- | --- |
| FPS não dá velocidade; intenção a 30/s; Actor travado; colisão, recurso atrasado, respawn | `adapters/pythonPgzeroKernel.test.ts`; `pythonPgzeroRuntimeBridge.test.ts`; `runtime/python/multiplayer/pgzeroNative.test.ts` | a |
| Fila limitada, sessão antiga, três modos e híbrido, replay, hooks preservados | `pythonPgzeroKernel.test.ts`; `backend.test.ts`; `pythonPgzeroInterpreter.test.ts` | a |
| Online nos três navegadores e Kids | `python-pgzero-online.spec.ts`; `python-online-kids.spec.ts` | a |
| Quatro telas, toque e cem ciclos no navegador | `python-pgzero-multiplayer.spec.ts`, fora do CI | b |
| Reconexão online | `python-pgzero-online.spec.ts` (queda da borda de 15 s; [lote E](PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md)) | a |
| Runner comum | ver MP-33 | c |

## MP-41 · pygame-ce

| Item | Prova | Situação |
| --- | --- | --- |
| `quit` e reinício sem envio antigo; cem ciclos | `pythonPygameCycles.test.ts`; `pygame_installer_test.py` | a |
| Placar e competição com colliders; surface/fonte/som nunca na rede; paridade | `pythonPygameKernel.test.ts`; `pythonPygameRuntimeBridge.test.ts`; `savedProjectRules.test.ts` | a |
| FPS do `tick`, turnos e híbrido jogados, replay, reconexão | só a compilação das variantes | b |
| Online nos três navegadores, com a queda da borda de 15 s (reconexão online) | `python-pygame-online.spec.ts` ([lote E](PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md)) | a |
| Quatro telas e toque no navegador | sem spec | b |
| Runner comum | ver MP-33 | c |

## MP-42 · Raylib 2D

| Item | Prova | Situação |
| --- | --- | --- |
| Toque normalizado, câmera, texture/sound fora da rede, `end_drawing`, pausa, competição, 2D sem 3D | `pythonRaylibRuntimeBridge.test.ts`; `raylib/nativeAdoption.test.ts`; `raylib_installer_test.py`; `raylibNativeProtocol.test.ts` | a |
| Resolução não muda a colisão | o teste varia FPS e câmera, não a resolução | b |
| Turnos e híbrido jogados, reconexão, replay, resize | sem teste | b |
| Sala online (com a queda da borda de 15 s, 2D e 3D) e quatro telas | `python-raylib-online.spec.ts`, `python-raylib-lab.spec.ts` ([lote E](PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md)) | a |
| WebKit | os configs do Raylib não têm WebKit | b |
| Runner comum | ver MP-33 | c |
| Release `2026-12-24-multiplayer-raylib-1` no ar | preparada (run `51542058451`); deploy do Worker e catálogo do Members pendentes | d |

## MP-43 · Raylib 3D

| Item | Prova | Situação |
| --- | --- | --- |
| Mesma chegada confirmada pelo kernel; eixos, unidades, controlador; respawn; privado | `pythonRaylibKernel.test.ts`; `pythonRaylibRuntimeBridge.test.ts`; `nativeAdoption.test.ts` | a |
| Rampa e orientação; reconexão; replay; vez | sem teste | b |
| Perda do contexto WebGL | `python-raylib-lab.spec.ts::a perda do WebGL…` com a frase do Raylib no detalhe; `session.test.ts` e `labSessionPython.test.ts` (ordem dos sinais; [lote E](PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md)) | a |
| Navegador | igual à MP-42 (WebKit sem config) | a / b |
| Gráfico fora da thread de rede nativa | da MP-49 | sd (decisão 1) |
| Runner comum e release | iguais à MP-42 | c / d |

## Decisões tomadas pela recomendação

1. **Nativo é o pacote local (MP-33, 39 a 43).** Sem app de desktop nem certificado: o alvo `native-python` e o "gráfico fora da thread de rede" são provados pelo runner da MP-49; a "homologação assinada" é por hash, nunca por certificado.
2. **Toque do Turtle.** O Turtle não tem controles de toque no motor individual; o critério vale para os motores que têm.
3. **Formato 3 (MP-31).** A sala compila o formato 2 no servidor; a conversão para o formato 3 fica como código pronto, sem ser ligada.
4. **Parâmetros pedagógicos (MP-31).** Saem do escopo: nenhum contrato os pede e os limites globais não mudam.
5. **Simulador local é da equipe (MP-32).** A criança joga online ("Jogar junto"); as quatro telas locais ficam no laboratório da equipe, como na proposta das MP-45 a 48.
6. **Só o autor abre a sala.** As provas online das MP-34 a 43 são com a autora abrindo o próprio projeto.

## O que esta rodada fechou

Nada de motor mudou nesta rodada. Os itens do passo 3 que dependem do servidor foram tratados no
passo 1 (fim do direito em T, retomada). O lint Python (MP-39 a 43, item "lint") entrou no CI pelo
passo 1 (MP-22).

## A parte Python (25/12/2026)

As linhas Python da tabela abaixo (MP-30, 32, 33 e 39 a 43) foram tratadas em
[PASSO3-PYTHON-20261224](PASSO3-PYTHON-20261224.md): a criança põe o Multiplayer no Python, os
ensaios Python no CI (job `multiplayer-python-browser`), o pygame-ce nas quatro telas sem rede e sem
vaga, a troca de motor sem vazar memória, o harness comum nos cinco motores Python, o
`adapter-support.json` por SHA com o catálogo só do homologado, os valores `choice` e `entity-ref`, a
resolução, o WebKit do Raylib e a perda do WebGL. Ficou a reconexão ONLINE nos motores Python: o ensaio
novo achou um defeito no Turtle (detalhes e motivo no recibo).

## Lote A da parte JavaScript (25/12/2026)

O [lote A JS](PASSO3-JS-LOTE-A-20261225.md) fechou o respawn do Jogo 2D (MP-34), `nextLevel`/`loadScene` na partida (MP-37), o toque
nos três motores 3D na partida (MP-36 a 38) e a sugestão na recusa do mundo grande demais (MP-38).
O motor individual já tinha toque (editor, Mural, atividades, kits e o joystick do Mundo 3D); o que
faltava era o toque da partida. Essas linhas saíram da tabela abaixo.

## Lote E (26/12/2026)

O [lote E](PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md) fechou as três pendências do Python online: a queda sem consentimento solta o movimento de
quem caiu no serviço de salas (a soltura da seta ia no socket morto e o personagem corria a queda
inteira), o ensaio da queda voltou aos cinco motores Python, o descarte pelo dono não manda mais
falha ao leitor do canal de arquivos (sem release nova) e a perda do WebGL para a partida com a frase
do Raylib (a ordem do fechamento da ponte e do `failed` pela causa, sem espera por tempo).

## Lote C (25/12/2026)

O [lote C](PASSO3-FISICA-LOTE-C-20261225.md) compilou a aventura do Jogo 2D Avançado para o kernel
(com recusa clara do que não cabe), ligou a `controller-parity` ao harness comum (controle a 1 px;
o contato fica relatado com as causas) e fez as fases da aventura trocarem durante a partida em
todas as telas. Essas linhas saíram da tabela abaixo; ficaram o contato a 1 px (decisão) e as
peças e personagens recusados.

## Lote D (25–26/12/2026)

O [lote D](PASSO3-MOLDA-AGUA-LOTE-D-20261225.md) pôs no kernel o chão do Mundo 3D na grade em que o
motor anda (heightfield empacotado, kernel `45d867e8…`; até 0,71 mm do motor, antes 10 cm) e a água com
a regra do jogo individual a pé; o mundo detalhado demais e a ponte sobre a água são recusados com o
lugar. O cenário do Molda continua recusado, agora com o bloco, o lugar e o que trocar: no kernel ele
pede colisor de malha e limites v2.

## Lote C2 (26/12/2026)

O [lote C2](PASSO3-KERNEL-CONTATO-TURNOS-C2-20261226.md) (kernel `ede89f6d…`) fechou o contato a 1 px
da MP-35 sem mexer na campanha: o herói da aventura é um corpo de peças (`tile-platformer`) que o
kernel resolve com o mesmo resolvedor de peças da campanha, e a `controller-parity` passa nos sete
trechos com diferença de 6·10⁻¹⁴ px. Nos turnos (todos os motores), quem perde a vez solta o controle:
o kernel aplica a entrada neutra nas entidades da vaga ao passar a vez, e o ensaio online prova a vez
passando com a seta apertada. Essas linhas saíram da tabela abaixo.

## Peças da campanha (27/12/2026)

As [peças da MP-35](MP-35-PECAS-20261227.md) (kernel `a6b955bc…`) puseram na aventura da partida a água,
a escada, a plataforma de passar por baixo, o bloco de prêmio, o poder (com o tijolo que o herói forte
quebra) e os gatilhos, e o buffer, o corte e o correr do pulo: o corpo de peças guarda o controle e o
kernel faz o passo do herói da campanha inteiro; a `controller-parity` passa nos quinze trechos com
diferença máxima de 1,4·10⁻¹³ px e o ensaio online prova a cabeçada, a escada e a água nas duas telas
(Chromium e Firefox; o ensaio achou e corrigiu as teclas da aventura, que não chegavam ao herói sem o
vínculo da criança).
Ficam recusados, com o lugar, os inimigos, o guardião e a saída que pede o guardião (kernel novo).

## O cenário do Molda e a ponte no kernel (28/12/2026)

O [recibo MP-36/38](MP-36-38-MOLDA-KERNEL-20261228.md) (kernel `61bb61b4…`) pôs no kernel a malha de
triângulos parada (`packed-trimesh`, com os tetos de vértices e triângulos e o custo medido no
checkpoint, dentro do orçamento de geometria da v1), abriu a partida do Jogo 3D com o cenário do Molda
(a colisão lida pelo mesmo caminho do jogo individual, a 0,42 mm dele; a cena desenhada nas telas) e
pôs a ponte do Mundo 3D no mapa como malha, sobre a água ou não (0,84 mm do motor). O cenário segue
recusado com o lugar no Jogo 3D Avançado, no Mundo 3D e no Pro.

## O que falta (passo 3)

| MP | Item | Classe | Estimativa |
| --- | --- | --- | --- |
| MP-30 | A criança põe o Multiplayer num projeto Python (painel de extensões e "Jogar junto") | c | 6–8 h |
| MP-30 | Instalação positiva nos cinco motores; aula ou biblioteca não abre criação livre | b | 4 h |
| MP-30, 32, 39, 40 | Ensaios Python fora do CI (`python-multiplayer-authoring`, `-lab`, `python-turtle-multiplayer`, `python-pgzero-multiplayer`) num job | b | 4 h + CI |
| MP-30, 42, 43 | Publicar a release `2026-12-24-multiplayer-raylib-1` e o deploy do Worker | d | release/deploy |
| MP-31 | Publicação de um jogo Multiplayer (tirar da lista de "em construção", compilar e guardar os hashes na publicação) | d (lançamento), depois c | 8–12 h |
| MP-31 | Troca de motor com migração de ids | c | 8 h |
| MP-31 | Publicar r2 sem mexer na r1 no ar | d | deploy do Worker (MP-27) |
| MP-32 | Pygame-ce nas quatro telas; sem rede e sem slot; troca de motor sem vazar memória | b | 7 h |
| MP-33 | Cenários comuns do harness nos cinco motores Python | c | 16–24 h |
| MP-33 | `adapter-support.json` por SHA e catálogo só com o homologado | c | 12–16 h |
| MP-33 | Valores `choice` e `entity-ref` nos cenários | b | 4 h |
| MP-34 a 38 | ~~Online em turnos e em ação, reconexão online e fim de direito com a tela aberta~~ feito no [lote B](PASSO3-ONLINE-LOTE-B-20261225.md); ~~o defeito do kernel nos turnos~~ corrigido no [lote C2](PASSO3-KERNEL-CONTATO-TURNOS-C2-20261226.md) | — | feito |
| MP-35 | ~~Contato a 1 px na `controller-parity`~~ feito no [lote C2](PASSO3-KERNEL-CONTATO-TURNOS-C2-20261226.md) | — | feito |
| MP-35 | ~~A plataforma móvel da campanha individual derruba o herói ~1 s depois do pouso~~ corrigido na campanha em 27/12 ([recibo](../jogo2d-avancado-plataforma-movel-20261227.md)); a `controller-parity` ganhou o trecho da carona | — | feito |
| MP-35 | ~~Água, escada, plataforma de passar por baixo, bloco de prêmio, poder e gatilhos; buffer e corte do pulo~~ feitos nas [peças da campanha](MP-35-PECAS-20261227.md) (kernel `a6b955bc…`) | — | feito |
| MP-35 | Inimigos (terrestre, voador, com espinhos, casco), guardião e saída que pede o guardião na aventura da partida | c | 16–24 h (kernel novo) |
| MP-35 | Dica própria da aventura recusada na sala online (como `world-budget`) | c | 3 h, depois do lote B |
| MP-36 a 38 | ~~Colisor de malha e limites no kernel; o cenário do Molda no Jogo 3D (prévia e sala)~~ feitos no [recibo MP-36/38](MP-36-38-MOLDA-KERNEL-20261228.md) | a | feito |
| MP-37, 38 | Cenário do Molda no Jogo 3D Avançado (variante com cenário no runtime da partida) e no Mundo 3D (os arquivos do cenário na foto do mundo e o mapa com o cenário no lugar do terreno) | c, e d (deploy do Worker) no Mundo 3D | 16 a 24 h |
| MP-38 | ~~Ponte do Mundo 3D no kernel~~ feita como malha no [recibo MP-36/38](MP-36-38-MOLDA-KERNEL-20261228.md) | a | feito |
| MP-38 | Deploy do Worker com a foto do mundo | d | deploy |
| MP-39 a 43 | ~~Reconexão online, perda do WebGL com a frase do Raylib e erro solto do canal de arquivos~~ feitos no [lote E](PASSO3-PYTHON-ONLINE-LOTE-E-20261226.md); resta a mesma soltura na queda no pacote local (`multiplayer-python`, MP-49) | c | 3 h + MP-53 |
| todos | Toque em aparelho real, conferência logada | d | aparelhos e conta de teste |
