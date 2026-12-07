# Etapa 4.1: o Turtle nas quatro telas do laboratório, com o Python real

Branch `feat/multiplayer-etapa4-python-20261207`, base `488ea87c3f` (staging local). Sem push na
staging e sem integrar.

## O que funciona

- **O laboratório abre o Turtle.** Um projeto Python clássico com o Turtle e o Multiplayer abre a
  aba "Quatro jogadores". Cada tela é uma execução Python protegida (quadro isolado da
  distribuição, Worker com Pyodide), o mesmo caminho da prévia Python, com a capacidade da
  partida fora do documento (`PythonMultiplayerAdmission`).
- **O objeto da criança vira o jogador.** O programa da criança cria as tartarugas e chama
  `sz.bind_player`; o vínculo nativo já construído (controlador, dono do quadro, Worker) faz o
  resto. A apresentação das réplicas sai só das regras compiladas (`labPython.ts`) e passa pela
  mesma conferência do quadro protegido (`readTurtleFramePresentation`).
- **As regras compilam no navegador pelo analisador da distribuição do projeto.** O parser do
  laboratório (`python/language/analysisParser.ts`) usa o quadro de análise da distribuição
  Python aprovada, que roda o mesmo `analyzer.py` do parser de servidor e confere o CPython
  3.14.2 antes de responder. As recusas são as do servidor (erro de sintaxe localizado). O quadro
  fecha assim que as regras compilam. A publicação (MP-26/27) continua compilando no servidor.
- **A sala abre antes das telas,** e cada admissão confere que a revisão capturada pela execução é
  a compilada; outra revisão não entra (`changed`).
- **Os outros motores Python** (Pygame Zero, pygame, Raylib 2D e 3D) e o Python Pro continuam
  recusados, com a frase "Por enquanto, os jogos em Python abrem as quatro telas só com o
  Turtle. Seu projeto foi preservado."
- **Uma tela Python que falha** (antes ou depois de entrar) para a partida com frase própria
  (`lab.problem.python-screen`) e o motivo em "Detalhes".
- **A release Python sem o Multiplayer** é recusada antes de abrir sala ou quadro
  (`lab.problem.python-runtime`).
- **A trava do `session.ts`:** a sessão Python já aceitava só o Turtle com a admissão (`51777f1abf`)
  e recusa os outros motores com frase clara; não houve o que remover.
- **Tecla `ç`:** a correção pela causa já estava na branch desde 04/12
  (`MP-39-teclas-portugues-20261204.md`, teste `renderer.presentation.test.ts`, 10 de 10 aqui). O
  e2e novo aperta `ç` numa tela do laboratório e exige que a tela continue jogando e andando.

## Provas locais (um arquivo por processo)

| Arquivo | Resultado |
| --- | --- |
| `editorHost/labInputs.test.ts` | 7 de 7; o teste novo do Turtle reprovou contra o `labInputs.ts` da base |
| `editorHost/labPython.test.ts` | 2 de 2 |
| `editorHost/labSessionPython.test.ts` | 7 de 7 |
| `editorHost/labCompilePython.test.ts` | 3 de 3 (CPython 3.14.2 real) |
| `editorHost/labSession.test.ts` e `labCompile.test.ts` | 22 e 6, sem regressão |
| `python/language/analysisParser.test.ts` | 3 de 3 |
| `e2e-runtime/fixtures/multiplayer-python-lab/source.test.ts` | 1 de 1 (o `main.py` da bancada é o gerado) |

## e2e

`e2e-runtime/python-multiplayer-lab.spec.ts` (config `playwright.python-multiplayer-lab.config.ts`):
o painel real numa bancada Vite, o servidor de provas com a distribuição Python e uma release de
qualificação com o Multiplayer (`multiplayer-python-authoring/release.ts`, só QA). Prova de pixels
das cores que só existem nas tartarugas da criança.

(seção do CI preenchida ao fim da rodada)

## O que ficou aberto

- **A release Python do produto não declara o Multiplayer.** O plano de promoção
  (`studio-runtime/scripts/python-promotion-plan.ts`) lista só os cinco motores. Sem uma release
  nova com `multiplayer` e a promoção do studio-runtime, o editor da staging recusa o Turtle com o
  Multiplayer (agora com a frase `python-runtime`). Isso exige deploy do studio-runtime, que é
  autorização dela; não mexi.
- **O laboratório Python roda o projeto aberto** (como a prévia Python), não exige gravação antes.
- Pygame Zero, pygame, Raylib 2D e 3D (4.2 a 4.5).
