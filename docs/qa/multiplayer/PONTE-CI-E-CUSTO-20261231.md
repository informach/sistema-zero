# O e2e da Ponte no CI e o custo do autorizador das publicações (31/12/2026)

Continuação de [PONTE-E-PUBLICACOES-20261230](PONTE-E-PUBLICACOES-20261230.md), cujas duas correções
já estão na staging e no Worker de staging (versão `45c7eff7`, desde 31/12 10:07 UTC). Branch
`feat/ponte-e2e-ci-e-custo-20261231`, a partir da `origin/staging`. Nenhum deploy, nenhum push na
`staging`, nenhum PR.

| Tarefa | Resultado |
| --- | --- |
| A. O e2e da Ponte no CI | `extension-removal.spec.ts` inteiro (Clássico e Pro, Chrome e Edge) roda na parte 2 do `studio-e2e-chromium`. O caso novo reprova com o controlador antigo e passa com o novo. Ao rodar, apareceram dois defeitos: os nomes dos botões no spec (desde 25/10) e um defeito do produto na remoção de extensão, consertado pela causa. |
| B. O custo do autorizador | Medido no Worker de staging com jogos publicados de verdade: a correção custa no máximo uma pergunta a mais por host em cada abertura e nenhum tempo mensurável. Não mudei o Worker. |

## A. O e2e da Ponte passa a rodar no CI

### Onde rodar e por quê

Os specs de `packages/studio/e2e-python-editor` só rodam pelo `playwright.python-bridge.config.ts`
(servidor de provas `experiments/studio-python-runtime/server.ts` na 5297, editor na 5298, projetos
`chrome` e `msedge`, isto é, o Chrome e o Edge instalados no runner). Onde eles estavam:

- `ci.yml`: nenhum.
- `studio-mission.yml`: só `program-areas` e `workspace-layout`, e esse workflow só dispara em push de
  `estudio-missao-*` ou à mão. A última execução foi em 23/11/2026 (`gh run list --workflow
  studio-mission.yml`). Pôr o spec lá não faria ele rodar.

Duração dos jobs no último CI verde da staging (run
[52886409408](https://github.com/informach/sistema-zero/actions/runs/52886409408)) e o que cada
candidato já tem:

| Job | Duração / limite | Segura | Pyodide da revisão | Escolha |
| --- | --- | --- | --- | --- |
| `ci-multiplayer` | 35 / 55 min | `ci` | não | não: perto do limite e fora do tema |
| `ci-sandbox` | 11 / 40 min | `ci` | produz | não: atrasaria todos os jobs que esperam por ele (`studio-e2e-*`, `multiplayer-*`) |
| `studio-python-extensions` | 5 / 15 min | só `deploy-staging` | não (teria de baixar) | não: fora das provas que a produção exige (`productionCiJobs`) |
| **`studio-e2e-chromium` parte 2** | **19 / 50 min** | `deploy-staging` **e** produção | **já espera o `ci-sandbox`** | **sim** |

A parte 2 é a mais curta das quatro partes do Chromium, já depende do `ci-sandbox` (o artefato
`studio-python-vendor-<sha>`, o mesmo que a parte 1 usa no `playwright.lg04.config.ts`) e está nas
duas listas que seguram a entrega (`deploy-staging` e `productionCiJobs` em
`scripts/ci/production-release.mjs`). O arquivo inteiro levou 15,3 s a 25,4 s por caso nas provas
(4 casos), mais o build do editor e do servidor: alguns minutos a mais na parte 2.

Mudança em `.github/workflows/ci.yml` (job `studio-e2e-chromium`):

- o passo "Reutilizar o Pyodide verificado nesta execução" passa a valer para as partes 1 e 2;
- passo novo "Ponte e extensões do editor Python (Chrome e Edge)", só na parte 2, com limite de 12
  min: `bunx playwright test --config playwright.python-bridge.config.ts
  e2e-python-editor/extension-removal.spec.ts`;
- o diagnóstico da parte guarda `.cache/studio-python-bridge-results` quando falha.

O passo não está numa parte `ci-*`, então o `scripts/ci/ci-paralelo-passos.json` não muda; o
`ci-paralelo.test.ts` continua conferindo que o `studio-e2e-chromium` baixa o Pyodide antes do
`lg04` (a primeira descarga do artefato segue antes dele).

### O caso novo agora reprova sem o conserto, sem depender da sorte

A versão de 30/12 só conferia a caixa de blocos depois de instalar o Turtle. A corrida que deixava
a Ponte parada (o ambiente descarta a autorização de análise mais velha quando a execução mais nova
chega antes) dependia da ordem das respostas: a conferência podia passar com o controlador antigo.
Agora o caso do Clássico força a corrida com o servidor de verdade:

1. um `page.route` em `/api/studio/free-runtime` segura a resposta real (`route.fetch()`) da análise
   cujo assunto já tem o Turtle;
2. o teste aperta "Rodar"; o quadro da prévia monta só depois que a autorização da execução foi
   aceita pelo ambiente;
3. a resposta da análise é entregue: o ambiente a descarta (`AbortError`, a autorização mais velha);
4. a caixa de blocos tem de ficar sem `inert` e sem "Atualizando os blocos a partir do código…", e
   tem de existir um pedido de análise novo depois do descartado (prova de que a corrida aconteceu e
   a Ponte pediu de novo).

### Prova no GitHub: antes e depois do conserto

Refs de prova com um workflow temporário (só nas refs, nunca na branch) que roda apenas o spec:
`-nova` com o código da branch, `-antiga` com o `controller.ts` de antes de `7e2bb556c0`.

| Run | Ref / commit | Clássico (Chrome, Edge) | Pro (Chrome, Edge) |
| --- | --- | --- | --- |
| [52959179707](https://github.com/informach/sistema-zero/actions/runs/52959179707) | nova `fe1d79bb41` | reprova: sem o botão "Instalar" | idem |
| [52959179896](https://github.com/informach/sistema-zero/actions/runs/52959179896) | antiga `f4ace670a3` | idem | idem |
| [52961228300](https://github.com/informach/sistema-zero/actions/runs/52961228300) | nova `e20b9bb8a2` | **passa** (10,9 s; 14,1 s) | reprova: remoção sem aviso |
| [52961229046](https://github.com/informach/sistema-zero/actions/runs/52961229046) | antiga `1d89e72314` | **reprova na linha 121**: a caixa fica `inert` | reprova: remoção sem aviso |
| [52962429493](https://github.com/informach/sistema-zero/actions/runs/52962429493) | nova `00136ed3cb` | **passa** (15,3 s; 18,0 s) | reprova: remoção sem aviso |
| [52962429460](https://github.com/informach/sistema-zero/actions/runs/52962429460) | antiga `c6d0de7c78` | **reprova na linha 121** (`inert`) | reprova: remoção sem aviso |
| [52964038473](https://github.com/informach/sistema-zero/actions/runs/52964038473) | diagnóstico `433c7515ae` | passa (Chrome); reprova uma vez no Edge | reprova; o console mostra o motivo |
| [52965363253](https://github.com/informach/sistema-zero/actions/runs/52965363253) | diagnóstico `6494f4e229` | passa | reprova; o console mostra o retrato da autoridade |

O CI completo do SHA final está na seção "CI".

### Dois defeitos que apareceram quando o spec passou a rodar

**1. Os nomes dos botões (o spec).** Desde `c1026e6687` (25/10) o botão de cada extensão tem o
nome dela (`aria-label` "Instalar Turtle", "Remover Turtle"), porque a janela lista os cinco motores.
O spec procurava "Instalar" e "Remover" e parava no primeiro clique (runs 52959179707 e
52959179896). Corrigido para os nomes de verdade; o botão "Remover" da confirmação continua "Remover".

**2. A remoção de extensão não fazia nada (o produto).** No Pro, "Remover Turtle" > "Remover"
deixava a confirmação aberta, sem aviso, com o Turtle instalado. O diagnóstico (mensagens de console
temporárias no painel, runs 52964038473 e 52965363253) mostrou a causa:

- o retrato `environment.authority` segue o ÚLTIMO recibo instalado
  (`runtime/contextEnvironmentCore.ts`), e as capacidades dependem da operação: o recibo de uma
  execução traz `execute`, `pause`, `publish` e `python-repl`; o de uma análise só `edit`,
  `export-source` e `assist` (`members/src/domain/studio/runtime-policy.ts`, linhas 97 a 106);
- no Pro, o programa "Pronto para rodar" deixa o recibo de execução por último. A análise da própria
  remoção instalava um recibo de análise e o retrato mudava:
  `["assist","edit","execute","export-source","publish","python-repl"]` para
  `["assist","edit","export-source"]`;
- o painel "Extensões Python" tem o retrato como dependência do efeito: o efeito rodou de novo,
  marcou a operação como cancelada e o `catch` não mostra erro de operação cancelada. O
  `changePythonExtension` também comparava o retrato e teria recusado com "A autorização mudou";
- no Clássico isso acontece quando a prévia rodou por último (o Edge da rodada 52964038473 reprovou
  pelo mesmo caminho).

O retrato trocar a cada recibo é desenho (`runtime/lessonEnvironment.test.ts`, "authority subscribers
see installed execution state"). O conserto fica em quem confere:

- `studioRuntimeEditingAuthorityKey` (`runtime/authority.ts`): a chave do retrato sem as capacidades
  de execução. Disponível, blocos, extensões concedidas, liberação, curadoria e `edit`,
  `export-source`, `assist` continuam contando;
- `PythonExtensionsPanel.tsx` (dependência do efeito, conferência do controlador e `assertCurrent`)
  e `python/extensions/operations.ts` (`changePythonExtension`) comparam essa chave;
- teste novo em `python/extensions/operations.test.ts`, "the removal analysis receipt without
  execution capabilities does not fence its own removal" (Clássico e Pro): com o `operations.ts` de
  antes, **2 de 2 reprovaram** ("A autorização mudou. Tente novamente; seu código foi preservado.");
  com o conserto, o arquivo passa inteiro (34 de 34). O mesmo teste confere que perder `edit` no meio
  da análise continua recusando. O teste antigo (curadoria mudou no meio da análise: recusa) segue
  verde;
- `PythonExtensionsPanel.test.tsx` 15/15, `runtime/authority.test.ts` 2/2 (aqui, um arquivo por
  vez). Na primeira rodada do painel aqui, um caso estourou os 5 s com o arquivo frio; as duas
  rodadas seguintes passaram 15/15;
- `packages/studio/CLAUDE.md`, seção "A remoção de extensão e o retrato da autoridade".

O spec também espera o código salvo (`savedState`) antes de abrir a remoção, porque a conferência
vale para o código salvo. Isso sozinho não resolvia (run 52962429493).

## B. O custo do autorizador das publicações

### Como foi medido

Não havia jogo Pro JavaScript publicado na staging: o bucket `sistemazero-studio-artifacts-staging`
tem seis publicações, nenhuma Pro JavaScript (três clássicas JavaScript, duas clássicas Python, uma
Pro Python), e `/v1/published/` só serve Pro JavaScript. A medida publica os jogos:

- `packages/studio/e2e-staging/custo-publicacoes.spec.ts` e o workflow
  `.github/workflows/medida-publicacoes-staging.yml` (push numa ref `qa/medida-publicacoes-**`). A
  conta da equipe do segredo `SZ_STAGE_TEST_ACCOUNTS` entra no Família de staging
  (`/api/auth/login`), publica um projeto Pro de modelo pelo `/api/studio/publish-standalone` (o mesmo
  caminho do "Compartilhar") e abre `/jogar/<id>` 10 vezes com cache frio (contexto novo) e 10 com
  cache morno (recarregar a aba). Do runner, mede a mesma rota com a revisão errada (lê o estado no
  R2 e recusa SEM perguntar ao host), o `index.html` com a pergunta e todos os arquivos de uma vez. No
  fim desativa a publicação (`activate` com `disabled: true`; as seis desativações responderam 200);
- as perguntas que o host recebeu: registros HTTP do Railway (staging) em
  `/api/internal/studio-play`, nas janelas que o teste grava;
- runs [52959694804](https://github.com/informach/sistema-zero/actions/runs/52959694804) (só
  `canvas-survival`) e [52961228816](https://github.com/informach/sistema-zero/actions/runs/52961228816)
  (`canvas-survival`, `phaser-platformer`, `three-exploration`). Artefato `medida-publicacoes-staging`
  (`medida-publicacoes.json`, sem cookie, token nem senha).

### Números (run 52961228816; o 52959694804 deu os mesmos padrões)

| Modelo | Arquivos por abertura | Perguntas ao host por abertura (Railway) | Quadro do jogo carregado p50 / p95 | Último arquivo p50 / p95 | TTFB por arquivo p50 / p95 |
| --- | --- | --- | --- | --- | --- |
| `canvas-survival`, frio | 7 | 14 (7 no Kids + 7 no Família) | 2789 / 8310 ms | 4662 / 10964 ms | 487 / 1015 ms |
| `canvas-survival`, morno | 7 | 14 | 2034 / 2363 ms | 3858 / 4120 ms | 441 / 538 ms |
| `phaser-platformer`, frio | 3 | 6 | 2767 / 3686 ms | 2497 / 3386 ms | 473 / 705 ms |
| `phaser-platformer`, morno | 3 | 6 | 2012 / 2145 ms | 1935 / 2063 ms | 424 / 464 ms |
| `three-exploration`, frio | 3 | 6 | 2435 / 3380 ms | 2413 / 3358 ms | 492 / 719 ms |
| `three-exploration`, morno | 3 | 6 | 2041 / 2329 ms | 1992 / 2228 ms | 437 / 642 ms |

- Contagem exata no Railway: 70 e 70 perguntas (Kids e Família) nas 10 aberturas frias do
  `canvas-survival`, 30 e 30 nas 10 mornas dos outros dois. Cada arquivo pergunta aos DOIS hosts
  (`PUBLICATION_AUTHORIZATION_URL` e `_ADULT_URL`, em paralelo; vale o primeiro que aprova), e o
  host responde 200 nos dois casos. No run 52959694804: 70/70 frias, 77/77 mornas (11 aberturas), 55/55
  do runner. Tempo do host (Railway, `total_duration`): p50 75 ms (Kids) e 95 ms (Família), p95 111 e 116 ms.
- O cache morno não evita nada: o Worker responde `private, no-cache, must-revalidate` e os 70
  pedidos voltaram 200 (nenhum 304); cada recarga pergunta de novo, como manda o contrato.
- Do runner (20 pedidos um por vez): `/healthz` p50 14 a 17 ms; revisão errada, sem pergunta, p50 91
  a 98 ms; `index.html` com pergunta p50 423 a 437 ms. **A pergunta custa cerca de 330 ms em cada
  arquivo** (ida e volta Cloudflare-Railway mais hub e Members). Todos os arquivos de uma vez (3 ou
  7): p50 465 a 513 ms, 40 a 90 ms acima de um pedido só.
- O p95 frio de 8,3 s do `canvas-survival` é uma abertura lenta isolada (TTFB p95 1015 ms); no run
  52959694804 o mesmo modelo deu p95 3,6 s.

### Comparação com o antes

O autorizador de antes juntava só os pedidos da MESMA revisão que chegassem ao MESMO isolado
enquanto a pergunta de outro estava em voo; ele não guardava a resposta pronta. Nenhum registro do
antes serve de base (só uma pergunta em 7 dias na staging, em 27/12, e o Worker não tem Workers
Logs). A medida estima, em cada abertura, as perguntas que ele faria no melhor caso dele (todos os
arquivos no mesmo isolado), pelos horários de envio e de resposta de cada arquivo:

| Modelo | Perguntas por host, antes (melhor caso) | Agora | Diferença |
| --- | --- | --- | --- |
| `canvas-survival` | 6 | 7 | +1 por host (+2 por abertura) |
| `phaser-platformer` | 2 | 3 | +1 por host (+2 por abertura) |
| `three-exploration` | 2 | 3 | +1 por host (+2 por abertura) |

O navegador pede os arquivos quase sempre um depois do outro (o `index.html`, depois o que ele
carrega), então quase nada se sobrepunha. O tempo também não muda: os pedidos que antes esperavam a
pergunta de outro esperavam o mesmo tanto (a pergunta já estava em voo), e a pergunta paralela custa
de 40 a 90 ms a mais numa rajada de 3 a 7 arquivos.

**Conclusão:** a correção custa no máximo 2 perguntas a mais por abertura e nenhum segundo. Não é
relevante; não mudei o Worker. O custo que pesa já existia antes da correção:

- cada arquivo espera cerca de 330 ms pela pergunta, e cada arquivo pergunta aos dois hosts (o dobro
  de carga no BFF, no hub e no Members);
- num jogo de 7 arquivos são 14 perguntas por abertura, inclusive em cada recarga.

### O que dá para fazer depois (não implementado; decisão de produto e de segurança)

1. **Perguntar só ao host da publicação.** O estado da publicação já tem `parentOrigin`
   (`community-kids-staging…` ou `community-staging-66f2…`). Quando exatamente um endpoint tem essa
   origem, perguntar só a ele corta as perguntas pela metade. Sem endpoint com a origem, pergunta a
   todos, como hoje. Só deixa recusar mais, nunca aprovar mais. Risco: uma publicação cuja origem não
   é o host que a aprova deixaria de abrir. Não conferi as publicações da produção.
2. **Uma pergunta por abertura** (a resposta do `index.html` valendo para os arquivos da mesma
   abertura por poucos segundos) muda o contrato da MP-27 ("Nada é guardado entre pedidos": a
   retirada vale no pedido seguinte). Fica de fora sem decisão.
3. "Deduplicar dentro do mesmo pedido" não se aplica: um pedido é um arquivo e já faz uma pergunta
   por host.

## O que mudou

| Arquivo | Mudança |
| --- | --- |
| `.github/workflows/ci.yml` | passo do `extension-removal.spec.ts` na parte 2 do `studio-e2e-chromium`, Pyodide da revisão nas partes 1 e 2, diagnóstico |
| `packages/studio/e2e-python-editor/extension-removal.spec.ts` | a corrida forçada, os nomes dos botões, o código salvo antes da remoção |
| `packages/studio/src/runtime/authority.ts` | `studioRuntimeEditingAuthorityKey` |
| `packages/studio/src/components/extensions/PythonExtensionsPanel.tsx` | compara a chave, não o retrato |
| `packages/studio/src/python/extensions/operations.ts` | idem no `changePythonExtension` |
| `packages/studio/src/python/extensions/operations.test.ts` | o teste novo (Clássico e Pro) |
| `packages/studio/CLAUDE.md` | seção da remoção de extensão e do retrato da autoridade |
| `packages/studio/e2e-staging/custo-publicacoes.spec.ts`, `.github/workflows/medida-publicacoes-staging.yml` | a medida (só roda numa ref `qa/medida-publicacoes-**`) |

Nenhuma mudança no Core, no Worker, em serviço ou em migration.

## O que a produção vai precisar

| Onde | Precisa de quê |
| --- | --- |
| Kids (`community-kids`), Família (serviço `community`), Admin | deploy do app (o Estúdio vai como fonte TS no build): a remoção de extensão Python volta a funcionar no Pro e no Clássico depois de rodar |
| studio-runtime (Worker) | nada desta branch. A correção do autorizador de 30/12 já está no Worker de staging; a produção recebe o deploy do Worker na promoção, como diz o recibo de 30/12 |
| CI | o passo novo deixa a parte 2 do `studio-e2e-chromium` alguns minutos mais longa; a parte 2 segura o `deploy-staging` e a produção |

## Commits

- `d6285fb63a` Estúdio (e2e): a corrida da Ponte sem depender da rede e o arquivo passa a rodar no CI
- `cc0581e30b` Medida do custo do autorizador das publicações no Worker de staging
- `3b25a4090d` Estúdio (e2e): os botões da janela de extensões têm o nome da extensão
- `d3534525bb` Medida das publicações: três modelos e a estimativa das perguntas de antes
- `5ed639c966` Estúdio (e2e): a remoção do Turtle confere o código depois de salvo
- `4ae9a5c902` Estúdio: a análise da própria remoção não cancela a remoção da extensão
- `123a10c9f8` Junta a `origin/staging` (`e027f3cf80`)
- `48de5e1cb7` Junta a `origin/staging` (`b0e12e91a7`, o conserto do teste do Mural do Kids)
- este recibo

## CI

- Ref `qa/ponte-ci-20261231-a` (`123a10c9f8`), run
  [52968329420](https://github.com/informach/sistema-zero/actions/runs/52968329420): cancelado. O
  `ci-pacotes` reprovou em `community-kids/tests/mural.test.tsx` ("quem só ganhou o presente vê e
  joga… (construtor)"), teste que a staging consertou logo depois em `b0e12e91a7`. A branch juntou a
  staging de novo.
- Ref `qa/ponte-ci-20261231-b` (`ea66745a3e`, com a `origin/staging` `b0e12e91a7`), run
  [52970867312](https://github.com/informach/sistema-zero/actions/runs/52970867312): **o agregador
  `ci` passou** (typecheck 0 a 3, kernel, `ci-estudio`, `ci-pacotes`, `ci-banco`, `ci-multiplayer`,
  `ci-sandbox`, `ci-demais`), e todos os outros jobs passaram, menos um:
  - `studio-e2e-chromium-2`: passou em 17,5 min (antes 19 min no run 52886409408). O passo novo levou
    1,5 min, com 4 de 4 casos (Clássico 13,8 s e 17,3 s; Pro 10,6 s e 11,3 s);
  - `community-kids-e2e` reprovou em "Mesa da família, as telas comparadas às pranchas (Família)":
    `mesa-familia-browser.mjs:445` não acha o título "Como Lia acessa o Kids". **Falha igual na
    staging** `e027f3cf80`, run
    [52966196742](https://github.com/informach/sistema-zero/actions/runs/52966196742), no mesmo job,
    passo e linha. Não é desta branch, que não mexe no Família;
  - `deploy-staging` pulado, como em toda ref `qa/`.
- O último commit (este recibo com a seção do CI) só muda este arquivo.

## O que não foi provado

- Os outros specs de `e2e-python-editor` (`bridge-workspace`, `program-areas`, `workspace-layout`,
  `source-editor`, `python-language`, `authoring-runtime`, `live-runtime`, `free-runtime`,
  `public-runtime`, `web-export`, `visual-reference-games`) continuam fora de qualquer workflow
  automático. `free-runtime.spec.ts` procura o mesmo botão "Instalar" de antes de 25/10, então
  reprovaria do mesmo jeito.
- O tempo da medida B é da rede do runner do GitHub (Estados Unidos) até o Worker e o Railway, não
  de uma criança no Brasil. A diferença entre antes e agora não depende disso; o valor absoluto de
  cerca de 330 ms por arquivo depende.
- O "antes" do autorizador é uma estimativa pelos horários (melhor caso para ele), não uma medida do
  Worker antigo: não houve deploy do Worker antigo para comparar.
