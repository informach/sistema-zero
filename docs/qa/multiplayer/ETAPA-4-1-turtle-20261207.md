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
| Firefox | parou nessa rodada pela COEP da bancada (ver a seção do Firefox); verde em 47927481732 | idem | idem |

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

## Firefox: causa e risco no Pro e no Arquipélago

**Causa (MOZ_LOG, run 47925681251):** logo depois do `GET .../analysis.html`, o Firefox troca o
documento por `about:neterror?e=blockedByCOEP&u=http://127.0.0.1:33249/v1/runtimes/641f…/analysis.html#…`
(o mesmo com `frame.html`). A bancada herdava do playground `Cross-Origin-Embedder-Policy:
credentialless` (`playground/vite.config.ts:36`). O Chromium aceita o quadro de outra origem porque
a sessão monta o iframe com `credentialless`; o Firefox não tem esse atributo e exige que o
documento do quadro mande COEP próprio, que a distribuição não manda.

**Descartado com medição:** quatro analisadores (o laboratório sobe um só), recurso repetido,
corrida no início, capacidade do runner, isolamento de site (fission 0 e 1 iguais: 47918915137) e
os cabeçalhos da distribuição (A/B sem `frame-ancestors`, sem a diretiva `sandbox`, sem trusted
types, sem CORP e sem CSP nenhum: os cinco falham igual, 47925681251).

**Cabeçalhos medidos (`curl -sI`, 07/12/2026):**

| Onde | Staging | Produção |
| --- | --- | --- |
| `/estudio` (editor clássico, onde mora o laboratório) | COOP same-origin, sem COEP | COOP same-origin, sem COEP |
| `/estudio/pro` | COOP same-origin, **COEP credentialless** | COOP same-origin, **COEP credentialless** |
| `analysis.html` da distribuição (manifesto `bc5710a1…`) | CSP com `sandbox` e `frame-ancestors` dos apps, CORP cross-origin; sem COOP, COEP ou X-Frame-Options | igual |

**Correção do ensaio (só a bancada deste laboratório e a do controle):** a bancada passa a
espelhar `/estudio`, com `Cross-Origin-Embedder-Policy: unsafe-none` no preview do spec
(`python-multiplayer-lab.spec.ts`, com o motivo no código). O `vite.config.ts` do playground não
mudou.

**Provas com o host igual ao `/estudio`:**
- Laboratório, run 47927481732, `retries: 0`: Chromium (100 recomeços em 4,3 min), Firefox com
  fission=1 (100 em 6,5 min) e WebKit (50 em 2,8 min), os três casos verdes nos três.
- Controle do Python comum de um jogador, sem Multiplayer, Firefox com fission=1, run 47929534521
  (`control-estudio`): analisador oculto pronto em 848 ms, visível em 588 ms, programa Turtle até o
  fim em 1,0 s, 3 cores desenhadas, nenhum pedido falhou, 0 `blockedByCOEP`.

**Risco no Pro e no Arquipélago (reprodução guardada, só QA):** com o host igual ao
`/estudio/pro` (COEP credentialless), o mesmo controle no Firefox falha: analisador "demorou demais
para iniciar" aos 35 s, `analysis.html` falha em rede e o log interno tem 6 linhas `blockedByCOEP`
(run 47929534521, `control-pro`; spec `qa-python-control.spec.ts` só na ref
`qa/multiplayer-etapa4-1-j`). A marca de falha conhecida do Playwright não inverteu o resultado,
então o job aparece vermelho; o vermelho é a própria evidência. O `/arquipelago` tem o mesmo COEP
(`community-kids/next.config.ts:262`). Pela mesma causa, o Python que abre o quadro da
distribuição deve falhar hoje no Firefox no Pro e no Arquipélago. Isso não foi conferido com conta
real.

**Correção possível, decisão dela (não feita):** os documentos de quadro da distribuição mandarem
`Cross-Origin-Embedder-Policy: credentialless`, no `new Headers({...})` de
`packages/studio-runtime/src/python-distributions.ts` (linhas ~281–293, ao lado do CORP). Exige
promover o studio-runtime e uma prova de regressão no Chromium e no WebKit.

## Revisão independente

Seis achados, todos corrigidos pela causa, cada um com um teste que reprova no código de antes
(conferido voltando os arquivos de código à versão anterior e restaurando pelo git).

1. **Ação com a sala pausada derrubava o jogador** (`simulator/controller.ts`, `sendAction`). Espaço
   ou E no último tick antes da pausa saía depois de `pause()`; a sala lançava `WRONG_STATUS`, a
   execução fechava como transporte e a partida caía com `python-screen`. Agora, pausada, a ação
   entra na mesma fila de sempre e espera o próximo tick. **Fila, e não só a última:** cada ação é
   um comando confirmável que conta (marcar, passar), e descartar uma perderia o aperto da criança;
   o limite é o da sala (`maxPendingCommandsPerRoom`, com `COMMAND_QUEUE_FULL` acima dele). O
   movimento, ao contrário, é contínuo e vale o último por tick (correção anterior). Teste em
   `controller.test.ts` com `view.sendAction`: duas ações na pausa, sem lançar; depois de continuar,
   as duas têm resposta do kernel (a segunda, mandada com a mesma revisão esperada, é recusada como
   velha, a mesma regra de duas ações no mesmo tick). **Vale para o servidor online (MP-18):** a
   pausa não pode derrubar quem tinha um movimento ou uma ação a caminho; movimento guarda o
   último, ação espera em fila limitada.
2. **Erro de sintaxe Python virava "as regras têm um problema"** e perdia o lugar. Agora vira
   `python-syntax`: "O arquivo {arquivo} tem um erro de escrita do Python na linha {linha}…", com
   a linha calculada pelo `start` do analisador. A falha de infraestrutura do analisador (tempo,
   versão divergente, `compilable !== true`) vira `python-analyzer`, e o compilador deixa de
   engoli-la como `RULES_INVALID`: ele lança `MultiplayerPythonParserFailure` (o laboratório é o
   único chamador em produção). Testes em `labCompilePython.test.ts` (CPython 3.14.2 real).
3. **Frases contraditórias:** o Python Pro tem `python-pro` ("No Python, as quatro telas abrem só
   no modo Blocos ou Ponte") e o editor sem ambiente Python tem `python-editor`. Testes em
   `labInputs.test.ts` e `labSessionPython.test.ts`.
4. **Pré-condição escondida:** a frase clara da execução sobre o projeto (blocos ainda não
   aplicados ao código, dependências desatualizadas) agora é a própria causa (`python-project`),
   sem o prefixo `Error:`. Teste em `labSessionPython.test.ts`.
5. **Teste fraco do recomeço:** o `reset` da sala falsa agora chama os avisos das telas antigas
   dentro do próprio reset, antes de o recomeço seguir. Sem a guarda `!mine.signal.aborted`, o teste
   reprova (conferido).
6. **Confirmado e corrigido:** a execução exige o mesmo objeto do projeto durante a carga
   (`runtime/python/controller.ts:134`); a store pode trocar o objeto sem mudar a fonte. A
   reprodução está em `runtime/python/controller.test.ts` (uma cópia igual no meio da autorização
   cancela a carga). Agora o laboratório guarda o objeto que compilou e mediu e entrega esse mesmo
   objeto às quatro telas, então "a versão que roda é a compilada" vale por construção. Teste em
   `labSessionPython.test.ts`: a store troca por um objeto igual durante a preparação, e as quatro
   telas recebem o objeto compilado.

**Rodada do laboratório depois da revisão:** run 47938662505 (ref `qa/multiplayer-etapa4-1-k`, SHA
`5b3dc23de5`, `retries: 0`, bancada igual ao `/estudio`): os três casos verdes no Chromium (100
recomeços em 4,3 min), no Firefox com fission=1 (100 em 5,5 min) e no WebKit (50 em 2,7 min).

## O que ficou aberto

- **Firefox no Pro e no Arquipélago** (acima): risco medido, correção é decisão dela.
- **Código (Pro):** no Python, o "Código" é o projeto Pro, que o laboratório recusa (MP-44).
- **Toque no tablet:** o Turtle comum também não tem controles de toque.

- **A release Python do produto não declara o Multiplayer.** O plano de promoção
  (`studio-runtime/scripts/python-promotion-plan.ts`) lista só os cinco motores. Sem uma release
  nova com `multiplayer` e a promoção do studio-runtime, o editor da staging recusa o Turtle com o
  Multiplayer (agora com a frase `python-runtime`). Isso exige deploy do studio-runtime, que é
  autorização dela; não mexi.
- **O laboratório Python roda o projeto aberto** (como a prévia Python), não exige gravação antes.
- Pygame Zero, pygame, Raylib 2D e 3D (4.2 a 4.5).
