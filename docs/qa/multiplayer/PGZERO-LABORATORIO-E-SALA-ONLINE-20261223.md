# Pygame Zero no laboratório e na sala online: o lado do editor e do servidor (23/12/2026)

Branch `feat/multiplayer-pgzero-online-20261223`, a partir da origin/staging `beec10c2cf`.
Objetivo: o Pygame Zero pelo mesmo caminho do Turtle (MP-22). **Ainda não abre para ninguém**: a
release só abre o motor quando a distribuição traz a execução protegida dele, e nenhuma traz.

## O que ficou pronto

- **Motores Python do laboratório** (`editorHost/labInputs.ts`): `LabPythonEngineId` é o Turtle e
  o Pygame Zero; `labSupport` aceita o Pygame Zero clássico com o Multiplayer. Pro, pygame-ce e
  Raylib continuam recusados como antes.
- **Descritor** (`labPythonDescriptor(engineId, versão, hash da distribuição)`): o mesmo no
  laboratório (`labCompile.ts`) e no servidor (`server/savedProjectRules.ts`). O servidor compila
  o Pygame Zero salvo com o analisador confiável (`MP_PYTHON_EXECUTABLE`), com o mesmo `rulesHash`
  do laboratório; sem o analisador, recusa com `python`.
- **Release por motor** (`pythonReleaseOpensMultiplayer(catalog, runtime, engineId)`): a release
  precisa declarar o Multiplayer desta versão, o motor e o recurso da distribuição que traz a
  execução protegida daquele motor (`PYTHON_MULTIPLAYER_ENGINE_FEATURES`). O Turtle exige
  `python-multiplayer-turtle-v1` (antes bastava a extensão declarada). O Pygame Zero está com
  `null`: o laboratório e a sala online recusam com `python-runtime`, antes de abrir sala ou quadro.
- **Apresentação transitória** (`labPgzeroPresentation`, conferida no quadro por
  `runtime/python/multiplayer/pgzeroFramePresentation.ts`): pessoa ou item por definição, cor do
  mundo, tamanho sempre pelo collider (definição sem collider é recusada antes de abrir), movimento
  de dois eixos e até dois botões em Espaço e E (setas, WASD e C são da ponte). A ponte do MP-40
  aceita essa apresentação sem recusar lote. A sessão do laboratório e a sala online escolhem a
  apresentação pelo motor (`labPythonPresentation`).

## O que falta para o Pygame Zero jogar (a parte da execução)

O Turtle só joga porque a MP-30 construiu a corrente inteira da execução protegida. Para o Pygame
Zero, nada dela existe ainda (o `frameBootstrap.ts` e o `workerBootstrap.ts` só aceitam o Turtle, e
o `interpreter.ts` recusa motor de canvas com o Multiplayer fora do Turtle):

1. Referências nativas do `Actor` em Python (equivalente ao `turtle_native.py` e ao
   `turtle_controller.py`): capturar o Actor real da criança, vincular ao personagem confirmado,
   escrever a pose confirmada antes dos callbacks e travar a mudança local da posição.
2. Adoção no renderizador do Pygame Zero (equivalente ao `turtle/nativeAdoption.ts`): o Actor
   vinculado sai do desenho da criança e aparece na camada da partida com a imagem dele.
3. Protocolo nativo e dono no quadro e no Worker para o Pygame Zero (hoje `nativeProtocol.ts`,
   `turtleFrameOwner.ts`, `turtleFrameSession.ts` e `turtleWorkerOwner.ts` são do Turtle), com a
   ponte do MP-40 ganhando `acquirePlayerControls`/`followPlayer`.
4. A instalação no interpretador e no `frame.ts`/`worker.ts` para o Pygame Zero, com checkpoints no
   laço do `pgzrun`.
5. O recurso `python-multiplayer-pgzero-v1` no Core (precisa da aprovação da dona), na distribuição
   (`build-python-runtime.ts`), no plano de promoção e em `PYTHON_MULTIPLAYER_ENGINE_FEATURES`.
6. Uma release Python nova publicada com esse recurso (roteiro de
   `docs/plans/evidencias/2026-12-22-python-multiplayer/README.md`).
7. O teste online no navegador (Chromium e Firefox) no job `multiplayer-online-browser`, como o
   `python-turtle-online.spec.ts`.

Sem os itens 1 a 4, ligar o recurso faria a sala abrir e a tela falhar; por isso o recurso fica
`null` e o motor fica recusado com frase clara.

**Atualização (23/12/2026):** os itens 1 a 5 e 7 foram feitos na branch
`feat/multiplayer-pgzero-execucao-20261223`; ver `PGZERO-EXECUCAO-PROTEGIDA-20261223.md`. O item 6
(a release Python nova) continua com a dona.
