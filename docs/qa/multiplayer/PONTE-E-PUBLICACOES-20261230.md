# A Ponte parada em "Atualizando os blocos…" e o autorizador das publicações (30/12/2026)

Os dois pontos que o recibo [FALHAS-STAGING-20261230](FALHAS-STAGING-20261230.md) deixou em aberto:
o item 1b (a Ponte do editor Python parada em "Atualizando os blocos a partir do código…", sem erro
no console, nos runs `-f`, `-h`, `-i` e `-j` do aceite) e o autorizador das publicações do Worker
(seção "Outros pontos vistos"). Branch `fix/ponte-e-publicacoes-20261230`, a partir da
`origin/staging`. Nenhum deploy, nenhum push na `staging`.

| Ponto | Causa | Conserto | Teste que reprovava antes |
| --- | --- | --- | --- |
| Ponte parada | o ambiente descarta com `AbortError` a autorização de análise mais velha quando outra mais nova chega antes; o controlador da análise repassava esse erro e o editor o trata como "pedido substituído": ninguém mais pedia a análise | o controlador refaz o pedido cancelado por fora (mesmo dono, até 3 vezes) e recusa com o motivo quando o ambiente acaba | `studio/src/python/language/controller.cancellation.test.ts`: 5 de 7 casos |
| Publicações | o autorizador guardava a promessa do `fetch` em andamento num `Map` do isolado e a dava a outros pedidos | cada pedido pergunta ao host com o seu sinal; nada compartilhado nem guardado entre pedidos | `studio-runtime/tests/publication-authorizer.test.ts`: 4 de 4 casos |

## 1. A Ponte parada em "Atualizando os blocos a partir do código…"

### O caminho do estado "loading"

`PythonBlocklyEditor.tsx`, `refresh` (~linha 776): põe "Atualizando os blocos a partir do código…"
e chama `parser.run(...)` (o `createPythonAnalysisController` de `python/language/controller.ts`).
Sai de "loading" por resultado, por erro ou por uma atualização nova. No `catch`, um `AbortError`
do pedido atual (`token === generation`) é ignorado de propósito: no contrato do controlador, ele
quer dizer "o seu pedido foi substituído por um mais novo", e quem o substituiu atualiza a tela.
Enquanto isso a caixa de blocos fica `inert` (o aceite espera o `button.sz-more-blocks` fora de
`[inert]`).

### De onde vinha um `AbortError` que ninguém pediu

Li todos os caminhos que rejeitam o pedido do editor com `AbortError`:

1. **Pedido mais novo do próprio editor ou `current()` falso** (o código mudou, o editor saiu).
   Quem substituiu atualiza a tela. Correto.
2. **Troca do dono** (projeto, manifesto, ambiente, vez de escrever: `owns()` do controlador). O
   editor é REMONTADO com o dono novo e pede de novo: o efeito do `PythonBlocklyEditor` depende de
   `environment`, `execution.writerEpoch` e `projectId`; o `PythonClassicMode` desmonta o editor
   (o `blockly` fica `undefined`) quando `runtime` ou `installedExtensions` mudam e só o monta de
   novo depois de carregar os blocos do dono novo. Não deixa a Ponte parada.
3. **O ambiente encerrado** (`environment.signal` abortado sem motivo próprio). O controlador
   rejeitava com `AbortError`; o objeto do ambiente é o mesmo, então nada remonta. **Ponte parada.**
4. **O ambiente descarta a autorização da análise.** `runtime/contextEnvironmentCore.ts`,
   `authorize()` (linha 177): `if (turn <= denialSequence || turn < installedSequence) throw
   cancelled()`, com `cancelled = () => new DOMException('O contexto do projeto mudou.',
   'AbortError')`. Toda autorização do mesmo ambiente (a análise do editor, a execução da prévia,
   a exportação, a análise do laboratório do Multiplayer) ganha um número; quando a resposta de
   uma mais nova é instalada primeiro, a mais velha é descartada (o teste
   `runtime/lessonEnvironment.test.ts` "an older successful receipt cannot restore a newer reduced
   authority" mostra que isso é desenho, pela segurança). O pedido do editor continua valendo, o
   dono é o mesmo, mas o controlador repassava o `AbortError` ao editor, que o ignorava. Ninguém
   mais pedia a análise. **Ponte parada, sem erro no console.**

O caminho 4 casa com o que o aceite viu. `studioRuntimeSubject` (o que a autorização assina) inclui
`mode` e `installedExtensions`: ir para a Ponte e instalar um motor mudam o assunto, então a
autorização de análise guardada deixa de valer e o editor pede uma nova
(`resolvePythonAnalysis` → `authorize('analyze')`). Ao mesmo tempo a prévia do Clássico pede a
execução do projeto mudado (`runtime/python/controller.ts`, `authorize('execute')`). Quando a
resposta da execução, mais nova, chega antes, a da análise é descartada. Depende da ordem das
respostas do BFF, por isso aparece em alguns runs e não em outros.

**Provado:** o mecanismo (o ambiente de aula de verdade descarta a análise mais velha e a Ponte fica
em "loading", no teste abaixo). **Não provado:** qual pedido concorrente ganhou a corrida em cada
run da staging (o aceite não registra as autorizações). O passo do aceite onde a Ponte parou
(`blocosProntos` no começo de `instalar <motor>`) vem logo depois de criar o projeto e ir para a
Ponte, ou logo depois de instalar o motor anterior: nos dois casos o assunto muda e a prévia e o
editor pedem juntos.

### O teste que reprovava

`packages/studio/src/python/language/controller.cancellation.test.ts`. O happy-dom não monta o
Blockly: renderizar o `PythonBlocklyEditor` quebra no `Blockly.inject` (`TypeError: undefined is not
an object (evaluating 'this[PropertySymbol.listeners]')` no `FocusManager` do Blockly 12.5.1). Por
isso o teste usa o controlador de verdade e reproduz o `refresh` do editor numa função `ponte()`
(mesmas regras: "loading" até o resultado ou um erro; `AbortError` ignorado).

No código antigo (o `controller.ts` da `origin/staging`), 5 casos reprovaram, todos com a Ponte em
`{ phase: 'loading', message: 'Atualizando os blocos a partir do código…' }`:

- a autorização da análise descartada pelo host (`DOMException('O contexto do projeto mudou.',
  'AbortError')`);
- **o ambiente de verdade** (`createLessonRuntimeEnvironment`): o modo vira Ponte, o editor pede a
  análise (segurada), a prévia pede a execução e a resposta dela chega antes; a da análise é
  descartada;
- o ambiente encerrado no meio da análise (sem motivo e com o motivo "Seu acesso mudou…");
- cancelamentos por fora sem fim.

Dois casos passam antes e depois (guardas): o pedido substituído por um mais novo do mesmo editor
continua `AbortError` calado; a troca do dono continua cancelando (o editor é remontado).

### A correção

`python/language/controller.ts`:

- `run` só rejeita com `AbortError` quando o pedido deixou de valer para quem pediu (pedido mais
  novo, `current()` falso, troca do dono, `dispose`).
- O pedido que segue valendo e é cancelado POR FORA com o mesmo dono (o `AbortError` chega com
  `owns(job.owner)` verdadeiro, sem pedido mais novo e com `current()` verdadeiro) começa de novo
  com o mesmo dono e uma autorização nova, até 3 vezes. Na terceira, recusa com "A análise do
  código foi interrompida mais de uma vez. Tente de novo." (a Ponte mostra o aviso e o "Tentar de
  novo"). Não é prazo: é a conta de recomeços.
- O ambiente encerrado recusa com o motivo dele (por exemplo "Seu acesso mudou. Reabra o ambiente
  para continuar.") ou com "O ambiente Python deste editor foi encerrado. Reabra o Estúdio para
  continuar.", tanto no pedido em andamento quanto nos seguintes. Nunca mais um `AbortError`.
- O teste antigo "revoking the host context…" (`controller.test.ts`) passou a esperar essa frase em
  vez de `AbortError`.

`PythonBlocklyEditor.tsx` só ganhou o comentário do contrato no `catch` do `refresh`. O
`packages/studio/CLAUDE.md` ganhou a seção "A análise Python e o 'Atualizando os blocos…' da Ponte".

Os outros usos do controlador ganham o mesmo: a gravação dos blocos (`commitPythonWorkspaceGesture`,
que ficava em "Aplicando os blocos ao código…" pelo mesmo caminho), a releitura dos módulos, a
conferência das extensões (`PythonExtensionsPanel`, `removalReferences`) e as operações de arquivo
do Pro (`fileOperations.ts`; o teste dele, que exige cancelar na troca da vez de escrever, segue
verde).

Testes rodados aqui (um arquivo por vez): `controller.cancellation.test.ts` 7/7,
`controller.test.ts` 10/10, `fileOperations.test.ts` 2/2, `blocks/commitWorkspace.test.ts` 7/7,
`components/extensions/PythonExtensionsPanel.test.tsx` 15/15, `extensions/operations.test.ts`
32/32, `extensions/removalReferences.test.ts` 8/8.

### O e2e

`packages/studio/e2e-python-editor/extension-removal.spec.ts` (Clássico) instala o Turtle pela
janela "Extensões Python" na Ponte. Acrescentei: logo depois de instalar, a caixa de blocos
(`section[aria-label="Editor de blocos Python"]`) fica sem `inert` e sem "Atualizando os blocos a
partir do código…". **Atenção:** esse arquivo roda pelo `playwright.python-bridge.config.ts`, que
nenhum workflow automático roda inteiro (o `studio-mission.yml` roda só `program-areas` e
`workspace-layout` desse config; o `ci.yml` não roda nenhum spec de `e2e-python-editor`). A
conferência está escrita, mas não rodou no GitHub. Para rodar:
`bunx playwright test --config playwright.python-bridge.config.ts e2e-python-editor/extension-removal.spec.ts`
num job do GitHub (por exemplo acrescentando o arquivo ao passo "Python editor areas and workspace
layout" do `studio-mission.yml`). O aceite da staging (`e2e-staging/aceite-mp22.spec.ts`,
`blocosProntos`) é quem mede a Ponte depois de instalar o motor no Kids de verdade.

## 2. O autorizador das publicações do Worker

### Causa

`studio-runtime/src/publications.ts`, `createPublicationAuthorizer` (criado uma vez por isolado em
`src/index.ts`, rota `/v1/published/`): o `Map pending` guardava a promessa da consulta ao host
(`PUBLICATION_AUTHORIZATION_URL` e a adulta) e a devolvia a todo pedido da mesma revisão que
chegasse enquanto ela estava em voo. Num Worker essa consulta pertence ao contexto de I/O do pedido
que a começou: se o navegador cancela esse pedido, os outros herdam a recusa; se as continuações
dele são descartadas (`handle_cross_request_promise_resolution`), os outros esperam para sempre e o
`finally` que limpava o `Map` não roda. É o mesmo defeito do catálogo Python (item 1a). Não houve
falha medida em `/v1/published/`.

### O teste que reprovava

`packages/studio-runtime/tests/publication-authorizer.test.ts`, no código antigo: **4 de 4
reprovaram**.

- O cancelamento do pedido A não derruba o pedido B da mesma revisão: B recebia a recusa de A.
- Um pedido pendurado não trava os outros: B ficou preso (`O pedido ficou preso esperando o de
  outro.`, 1 s).
- O sinal do pedido chega ao `fetch`: B ficou preso no pedido de A.
- Pedidos simultâneos perguntam cada um por si: `Expected: 2, Received: 1`.

### A correção

- Cada pedido pergunta ao host por conta própria, com `AbortSignal.any([AbortSignal.timeout(5000),
  o controlador da consulta, request.signal])`. O `servePublishedArtifact` passa o `request.signal`
  ao autorizador e o `index.ts` o repassa ao `check`.
- **Decisão tomada pela recomendação:** sem guardar a decisão pronta entre pedidos (o conserto do
  Python guarda o catálogo pronto). O contrato do `servePublishedArtifact` (MP-27) diz "Nada é
  guardado entre pedidos: mudou o direito ou a visibilidade, o pedido seguinte já recebe a resposta
  nova", e o teste antigo de `publications.test.ts` confere isso. Guardar a decisão aprovada por
  até 30 s atrasaria a retirada de uma publicação. Custo: os arquivos de um jogo publicado que
  chegam juntos ao mesmo isolado perguntam ao host um a um (antes, só os simultâneos no mesmo
  isolado se juntavam numa pergunta). Não medi esse custo.
- `tests/publications.test.ts`: o trecho que exigia uma pergunta só para dois pedidos simultâneos
  passou a conferir que a retirada da visibilidade vale no pedido seguinte.
- `runtime/validation-profile.json` regenerado (`bcbab97b…`; o perfil inclui `src/`). Nenhum outro
  arquivo do repositório cita o perfil antigo.
- README do pacote: a frase "Consultas simultâneas de visibilidade compartilham apenas a chamada em
  voo" foi trocada pela regra nova.

Testes rodados aqui: `publication-authorizer.test.ts` 4/4, `publications.test.ts` 15/15,
`runtime-auth.test.ts` 9/9. `check:validation-profile` verde depois do `gen:validation-profile`.

## O que a mudança alcança

| Serviço | Precisa de quê |
| --- | --- |
| studio-runtime (Worker, staging e produção) | **deploy do Worker** e da imagem (o perfil de validação mudou): o autorizador das publicações só vale com o Worker novo. Na promoção, o mesmo para produção. |
| Kids (`community-kids`), Família (`familia`, serviço `community`), Admin | deploy do app (o Estúdio vai como fonte TS no build): a Ponte do Python, a gravação dos blocos, as extensões e as operações de arquivo do Pro |
| Escola | não: só usa o player do mural (`school-wall-player`), sem o controlador da análise |
| `palco-gravacao`, `marketing-desktop` | dependem do Estúdio; só mudam se montarem o editor Python (não conferido) |
| Serviços (members, multiplayer, gateway) | não |

## Commits e CI

- `aa72fc4914` studio-runtime: o autorizador das publicações não compartilha consulta entre pedidos
- `7e2bb556c0` Estúdio: a Ponte não fica parada quando o ambiente descarta a autorização da análise
- `d0b524e760` Estúdio (e2e): a Ponte sai de "Atualizando os blocos…" depois de instalar o motor
- `34597c0e84` Junta a origin/staging (`08d4e2e02e`)
- `8e36891cc3` este recibo
- `4b916f8918` tipos dos dois testes novos (o typecheck do primeiro run recusou)
- `6724a2d029` Junta a origin/staging (`9fafcf61a7`)

## Run do CI

- Ref `qa/ponte-publicacoes-20261230-a` (`8e36891cc3`), run
  [52865272097](https://github.com/informach/sistema-zero/actions/runs/52865272097): o
  `typecheck-0` reprovou nos dois testes novos (`controller.cancellation.test.ts`: o projeto do
  fixture sem o tipo do Clássico; `publication-authorizer.test.ts`: `allowed` alargado para
  `boolean`). Corrigido em `4b916f8918`; run cancelado e ref apagada.
- Ref `qa/ponte-publicacoes-20261230-b` (`6724a2d029`, com a `origin/staging` juntada), run
  [52868620984](https://github.com/informach/sistema-zero/actions/runs/52868620984): **verde**, 60
  jobs, o agregador `ci` com sucesso (`typecheck-0` a `-3`, `ci-estudio`, `ci-pacotes`,
  `ci-banco`, `ci-multiplayer`, `ci-sandbox`, `ci-demais`, os e2e do Estúdio e do Multiplayer).
  Só o `deploy-staging` foi pulado, como em toda ref `qa/`. Nenhuma falha de outra frente.
