# Pygame Zero: a execução protegida do Actor na partida (23/12/2026)

Branch `feat/multiplayer-pgzero-execucao-20261223`, a partir da origin/staging `c404dbdbac`
(depois atualizada com a origin/staging `a75b256173`). Continua o registro
`PGZERO-LABORATORIO-E-SALA-ONLINE-20261223.md`: o lado do editor e do servidor já estava pronto; aqui
entra a corrente de execução que faltava, na ordem da "Composição nativa Turtle" do plano
`docs/superpowers/plans/2026-12-05-multiplayer-sdk-python.md` (itens 10, C3/D), com o Actor no
lugar da tartaruga. **Nada foi publicado**: sem deploy, sem release Python nova, sem push para a
staging ou a main.

## O que ficou pronto (commits)

| Commit | O quê |
| --- | --- |
| `ab12caa9a2` | Core: `PYTHON_MULTIPLAYER_PGZERO_FEATURE = 'python-multiplayer-pgzero-v1'` na lista dos recursos (aprovado pela dona); perfil de validação do studio-runtime regenerado no Bun 1.3.11. |
| `bd8135f092` | Ponte do MP-40: `authoringControls` (teclas, toque e botões só com a concessão do dono), `acquirePlayerControls`, `followPlayer` e `systemHud: false`, como na ponte do Turtle. |
| `96c8fc0da7` | Modelo do Actor (`pgzero/nativeAppearance.ts`: só `actorId` e `imageId`) e adoção na camada da partida (`hostPresentation.adopt`): camada atual, ator presente, um Actor por ator; soltar, preservar e aposentar. |
| `d5165a7734` | Python: `pgzero_native.py` (referências pelo armazenamento do motor, pose confirmada escrita direto no rect) e `pgzero_controller.py` (captura, vínculo só depois do ACK, pose antes dos callbacks, status forjado e geração antiga recusados); no motor, a trava do movimento local e a saída do Actor vinculado do desenho da criança. |
| `2ae1631df8` | Protocolo nativo quadro/Worker por motor (`TURTLE_NATIVE` e `PGZERO_NATIVE`): mensagens, leitor do modelo e teto próprios. |
| `a861dce38f` | Dono do Worker com o motor como parâmetro (`preparePythonNativeWorkerOwner`); pose do Pygame Zero em pixels do jogo a partir do centro, y para baixo (`pythonPgzeroPose.ts`). |
| `113e918896` | Dono e sessão do quadro com o motor como parâmetro (`createPgzeroFrameOwner`, `preparePgzeroFrameSession`), leitura da partida pelo motor do snapshot (`readPythonNativeFrameData`), `frame.ts`, `worker.ts` e a sessão do anfitrião (recurso exigido por motor). |
| `5be1093a60` | Interpretador: `install_pgzero` com o controlador real antes do programa, recusa de `pgzero.py`/pasta `pgzero` do projeto na partida, travas do motor e checkpoints do laço do `pgzrun`. |
| `3a42de3b84` | A distribuição declara o recurso; `PYTHON_MULTIPLAYER_ENGINE_FEATURES['python-pgzero']` passa a exigi-lo; conferência por motor na promoção e depois do deploy (`multiplayerPgzero`). |
| `1d685a77cd` | Ensaio online no navegador (`e2e-runtime/python-pgzero-online.spec.ts`, Chromium e Firefox) no job `multiplayer-online-browser`; release de QA com o Pygame Zero. |

## Como funciona (o que difere do Turtle)

- **Modo imediato.** O Pygame Zero não guarda itens no renderizador: o `draw()` da criança pinta a
  cada quadro. Por isso a "adoção" tem duas metades: no Python, o `Actor.draw()` de um Actor
  vinculado não desenha nada (`_sz._native_draw_guard`) e, no quadro, o ator da camada da partida
  mostra a imagem daquele Actor (o id do registro de imagens). Imagem que ainda não chegou ao
  navegador (anexos limitados por quadro) cai na aparência da definição até chegar.
- **Pose.** O Worker manda `x`/`y` em pixels do jogo a partir do centro, com o y para baixo (32 por
  unidade do kernel), e o quaternion; o Python soma o centro da tela aberta (ou `WIDTH`/`HEIGHT`
  antes do laço) e escreve `_rect`, `_anchor`, `_angle` e `_surf` direto, sem setter do autor. O
  ângulo é o mesmo número que a camada desenha.
- **Trava.** `Actor.__setattr__` chama a trava do dono para `pos`, `x`, `y`, `angle`, `anchor` e todo
  atributo do rect; trocar a imagem (`actor.image = ...`) continua valendo e mantém a pose
  confirmada (o modelo é atualizado no próximo checkpoint). É uma trava didática, como a do Turtle:
  a pose confirmada é escrita de novo antes dos callbacks de qualquer jeito.
- **Fim.** Depois da revogação (erro, `exit()`, sala encerrada), o Actor que estava vinculado não volta
  ao desenho local e mexer nele dá "Este Actor não está mais disponível nesta partida."; a camada
  preserva a imagem confirmada até a entidade sair.
- **Checkpoints.** Os do laço já existentes (`_sz._send` depois de cada quadro e o `_hold` da pausa).
  O checkpoint da partida não observa atores como a missão (`mission=False`).
- **Origem do motor.** Na partida, `pgzero` precisa ser o pacote da distribuição; um `pgzero.py` ou
  pasta `pgzero/` do projeto é recusado sem rodar. Sozinho (sem partida) nada mudou.

## Provas

Locais (máquina com pouca memória, um arquivo por vez):

- `python -I -B -X utf8 .../multiplayer/__tests__/pgzero_native_test.py` (CPython 3.14.2): 16 OK.
- `.../multiplayer/__tests__/pgzero_installer_test.py` (CPython 3.14.2): 8 OK; os do Turtle
  (`turtle_installer_test.py` 10 OK, `interpreter_owner_test.py` 19 OK) e o módulo do Pygame Zero
  (`pgzero/__tests__/module_test.py` 46 OK) continuam verdes.
- `bun test` um arquivo por vez: `pythonPgzeroNativeControls.test.ts` (7), `pgzero/nativeAdoption.test.ts`
  (6), `pgzeroNativeProtocol.test.ts` (2), `nativeProtocol.test.ts` (5, Turtle),
  `editorHost/labPython.test.ts` (6); `node --test runtime-python-release-config.test.mjs` (5).
- `tsc --noEmit` do pacote do Estúdio: sem erros. `bun run check:validation-profile` do
  studio-runtime: conferido.

Só no CI (precisam do kernel certificado, do Pyodide ou de navegador): `pgzeroWorkerOwner.test.ts`,
`pgzeroFrameBootstrap.test.ts`, `pgzeroFrameSession.test.ts`, `tests/python-promotion.test.ts` e o
ensaio online `python-pgzero-online.spec.ts` (Chromium e Firefox, com a distribuição Python real).

CI completo: ver a seção "Resultado do CI" abaixo.

## Resultado do CI

- `qa/multiplayer-pgzero-execucao-20261223`, CI [51309669133](https://github.com/informach/sistema-zero/actions/runs/51309669133)
  (fonte `92b8b2abb3`): **`multiplayer-online-browser` verde**, com a sala online do Pygame Zero
  passando em Chromium (7,7 s) e Firefox (7,2 s) na primeira tentativa, ao lado da do Turtle;
  `ci-estudio` verde com as provas novas (dono do Worker, sessão do quadro, leitura do quadro e as
  provas CPython do Actor e do interpretador); `ci-multiplayer` e `ci-sandbox` verdes. Reprovaram
  só arquivos gerados que empacotam a lista de recursos do Core (carregadores de cenário 3D e
  player de regiões do Pinta) e o tipo da entrada de release no script de preparação: corrigidos em
  `4309b9f3c5`, `844b0bcd1a` e `7eadf96959` (regenerados no Bun 1.3.11).
- `qa/multiplayer-pgzero-execucao-20261223-b`, CI [51317123550](https://github.com/informach/sistema-zero/actions/runs/51317123550)
  (fonte `5e0048014f`, com a staging `7777bb5214` junta e o contrato dos cenários do Pro
  regenerado): tudo verde (inclusive `ci-demais`, `ci-estudio`, `ci-pacotes`, `ci-multiplayer`,
  `ci-sandbox`, `multiplayer-online-browser` e os e2e do Estúdio nos três navegadores), menos
  `typecheck-0`: o tipo das capacidades na prova nova da promoção (`tests/python-promotion.test.ts`),
  corrigido em `c262030534` (typecheck do studio-runtime e a prova rodados aqui).
- A versão final (`-c`, com a staging `9dfbd6aaa2` junta) está no relatório da entrega.

## O que a release Python nova precisa para o Pygame Zero abrir na staging

1. Construir a distribuição a partir desta branch (ela declara `python-multiplayer-pgzero-v1`).
2. Uma entrada nova em `scripts/release/objectives-python-releases.json` para a staging, com
   `releaseId` novo, `"multiplayer": true` e `"multiplayerPgzero": true` (e o
   `beforePolicySha256` do estado atual). Sem `multiplayerPgzero`, a promoção recusa os bytes novos;
   com ele sobre bytes antigos, também.
3. Seguir o roteiro de `docs/plans/evidencias/2026-12-22-python-multiplayer/README.md` (promoção,
   catálogo do Members e deploy do studio-runtime, que precisam da autorização da dona).

## O que não foi feito

- Release Python e deploy (proibidos nesta tarefa).
- O laboratório local "Quatro jogadores" do Pygame Zero não tem ensaio próprio no navegador (o do
  Turtle é a Etapa 4.1); a sala online é o ensaio desta entrega.
- WebKit, toque e cem ciclos ficam para a qualificação F, como no Turtle.
