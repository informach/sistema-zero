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

**Rodada final 47920380161** (ref `qa/multiplayer-etapa4-1-g`, SHA `6fe3d01657`, `retries: 0`):

| Navegador | Turtle nas quatro telas (vínculo, posse, `ç`, pausa, recomeço, mudança) | Blocos | Recomeços seguidos |
| --- | --- | --- | --- |
| Chromium | passou (22 s) | passou | 100 de 100 em 5,9 min |
| WebKit | passou (42 s) | passou | 50 de 50 em 3,9 min |
| Firefox | parou: o quadro de análise não carrega | parou | parou |

Prova de cada caso: as quatro cores das tartarugas da criança em cada uma das quatro telas; a
Tela 2 vê a tartaruga 1 andar pelo kernel quando o Jogador 1 aperta a seta; na Tela 3 (câmera
parada) a tartaruga 2 não se mexe; `ç` por evento do DOM e a tela continua andando; pausado, a
seta segurada 1,5 s não move ninguém, e depois de Continuar move; Recomeçar remonta as quatro
execuções; mudar o código na store para a partida com "O projeto mudou…".

**Defeitos que o e2e com o Python real achou e que foram corrigidos pela causa:**

1. A conferência da release lia `release.extensions`; as extensões ficam em
   `release.manifest.extensions`. Virou função pura com teste (`pythonReleaseOpensMultiplayer`).
2. Depois do Recomeçar, o controlador Python antigo avisava "Esta participação na partida foi
   encerrada" e o laboratório tratava como falha da tela nova. Agora só a execução vigente conta
   (teste em `labSessionPython.test.ts`).
3. **Sala local (MP-32):** ao pausar, o movimento ainda a caminho (o "soltar a tecla") chegava com a
   sala pausada, a sala recusava (`WRONG_STATUS`) e a participação encerrava como transporte.
   Pausada, a sala agora só não avança: o movimento fica como o último pedido para o próximo tick.
   Teste negativo em `simulator/controller.test.ts` (reprovou antes, passa depois; 19 de 19).
   Vale lembrar no servidor online (MP-18): pausa não pode derrubar quem tinha um controle a
   caminho.

Rodadas anteriores, todas com a causa registrada: `-a` e `-b` (Node 24 e a release de qualificação
no servidor de provas), `-c` (defeito 1 e o modo `code`, que no Python é o Pro), `-d` e `-e`
(defeito 2 e a prova de posse numa tela cuja câmera anda), `-f` (defeito 3; o Playwright não tem a
tecla `ç`, que passou a ir por evento do DOM).

## Firefox: causa medida (pedido do coordenador)

Linha do tempo do início do analisador em cada navegador (rodadas só de QA `diag-a`, `diag-b` e
`diag-c`: 47917134854, 47918139438, 47918915137):

- **Chromium:** quadro criado em 141 ms depois do clique, `analysis.html` pedido em 143 ms, quadro
  pronto em 183 ms, Worker com Pyodide em 213 ms, regras compiladas e quadro fechado em 1,36 s;
  as quatro telas sobem logo depois.
- **Firefox:** o pedido do `analysis.html` como quadro **falha em rede 8 a 11 ms depois de sair**
  (sem status, "unknown error"); nenhum `python-analysis-ready` chega; o laboratório só percebe no
  prazo de 35 s, que não foi mudado.
- O mesmo `analysis.html`, no mesmo Firefox, responde **200** por `fetch` (151 bytes, sem gzip) e
  **abre direto no topo** (200, com o CSP `frame-ancestors 'self' http://127.0.0.1:5297
  http://127.0.0.1:5307`, que inclui a bancada).
- Com o isolamento de site ligado (`fission.webContentIsolationStrategy: 1`) ou desligado (0), o
  resultado é idêntico.

Descartado: quatro analisadores ao mesmo tempo (o laboratório sobe **um**, antes das telas),
recurso carregado quatro vezes, corrida no início (o pedido nem conclui) e capacidade do runner. É
o documento da distribuição Python que o Firefox se recusa a carregar **como quadro**; o Python do
servidor de provas nunca rodou no Firefox em nenhum job (o job Firefox de Turtle nativo não usa
essa distribuição, e a release declara `jspi` e `trusted-types` como requisitos do navegador). Não
corrigi nada aqui: a correção é da distribuição Python (cabeçalhos ou CSP do quadro), fora do
laboratório.

## O que ficou aberto

- **Firefox** (acima): o Python da distribuição não abre como quadro.
- **Código (Pro):** no Python, o "Código" é o projeto Pro, que o laboratório recusa (MP-44).
- **Toque no tablet:** o Turtle comum também não tem controles de toque.
- **Revisão por agente:** esta cópia não pode abrir agentes; fiz a revisão do diff eu mesma, e o
  e2e real achou os três defeitos acima. Falta a revisão independente (code-review).

- **A release Python do produto não declara o Multiplayer.** O plano de promoção
  (`studio-runtime/scripts/python-promotion-plan.ts`) lista só os cinco motores. Sem uma release
  nova com `multiplayer` e a promoção do studio-runtime, o editor da staging recusa o Turtle com o
  Multiplayer (agora com a frase `python-runtime`). Isso exige deploy do studio-runtime, que é
  autorização dela; não mexi.
- **O laboratório Python roda o projeto aberto** (como a prévia Python), não exige gravação antes.
- Pygame Zero, pygame, Raylib 2D e 3D (4.2 a 4.5).
