# Python do Estúdio no Firefox: `/estudio/pro` e `/arquipelago` (08/12/2026)

Branch `fix/python-firefox-coep-20261208`, criada a partir de `e579f908db` (staging local).
Commits: `6723068c94` (testes, reprovam sozinhos) e `fef77eea89` (conserto).

## Causa

A causa foi medida antes, na seção "Firefox: causa e risco no Pro e no Arquipélago" de
`docs/qa/multiplayer/ETAPA-4-1-turtle-20261207.md` (MOZ_LOG da rodada 47925681251, controle da
rodada 47929534521).

- `/estudio/pro` e `/arquipelago` mandam `Cross-Origin-Embedder-Policy: credentialless`
  (`packages/community-kids/next.config.ts` e `packages/familia/next.config.ts`, que é o
  community adulto). O `/estudio` clássico não manda COEP.
- O Python roda num quadro da distribuição (`frame.html` para executar, `analysis.html` para o
  editor), servido pelo studio-runtime, em outra origem.
- O Chromium aceita esse quadro porque a sessão monta o iframe com o atributo `credentialless`.
  O Firefox não conhece esse atributo e só embute um documento de outra origem sob COEP se o próprio
  documento mandar COEP. Os dois documentos não mandavam, e o Firefox trocava o quadro por
  `about:neterror?e=blockedByCOEP`. O analisador e a execução paravam com "demorou demais para
  iniciar".
- Medido com `curl -sI` em 08/12, manifesto `bc5710a1…3e80`: no staging e na produção, os dois
  documentos respondem 200 com `Cross-Origin-Resource-Policy: cross-origin` e **sem COEP**.

## Testes (escritos antes do conserto)

1. **Unitário** (`packages/studio-runtime/tests/python-distributions.test.ts`, teste "frame
   documents carry their own embedder policy; versioned dependencies keep theirs"):
   - `frame.html` e `analysis.html` precisam mandar `Cross-Origin-Embedder-Policy: require-corp`
     no GET, no HEAD e no 304;
   - `frame.mjs` (também na versão gzip), `worker.mjs`, `pyodide.asm.wasm` e `python_stdlib.zip`
     continuam com o mesmo `Content-Type`, `Content-Encoding`, cache imutável de um ano, CORS `*`,
     CORP `cross-origin` e sem COEP.

   Antes do conserto: `Expected: "require-corp"`, `Received: null` (1 reprovado, 10 aprovados).
   Depois: 11 de 11. A asserção antiga, que exigia `frame.html` sem COEP, saiu.
2. **E2E nos três navegadores** (`packages/studio/e2e-runtime/python-pro-host-embedder.spec.ts`,
   config `playwright.python-pro-host-embedder.config.ts`): o servidor de provas
   (`experiments/studio-python-runtime/server.ts`) monta a distribuição Python real e a serve pelo
   `createPythonDistributionServer` do studio-runtime. As páginas `/analysis` e `/provider` agora
   aceitam `?pagina=estudio` (COOP same-origin, sem COEP) ou `?pagina=pro` (COOP same-origin e COEP
   credentialless). A spec confere esses cabeçalhos na resposta e então, em cada página:
   - abre o analisador do editor pelo `preparePythonAnalysisSession` do produto e lê um programa sem
     executá-lo;
   - prepara e roda o Turtle `turtleDrawing` pelo `createPythonRuntimeProvider` do produto até o
     `drawing-ready` e para;
   - exige o iframe com `credentialless` e sem `allow-same-origin`, e nenhum pedido falho para a
     origem do runtime.

   Ela entra de vez no job `studio-python-extensions` do `ci.yml`, que já instala Chromium,
   Firefox e WebKit para a apresentação nativa do Turtle. O passo tem `timeout-minutes: 8`, e as
   falhas sobem como artefato. O orçamento do job (15 min) não mudou. Esse job não é uma parte
   `ci-*`, então `scripts/ci/ci-paralelo-passos.json` não muda.

## Conserto

`packages/studio-runtime/src/python-distributions.ts`: os documentos `.html` da distribuição
passam a mandar `Cross-Origin-Embedder-Policy: require-corp`, ao lado do CORP. As dependências
versionadas não mudam. O precedente é `packages/studio-runtime/src/artifacts.ts`, que já manda
`require-corp` nos artefatos do Pro.

Por que funciona sem quebrar nada: os documentos são opacos (CSP `sandbox` sem
`allow-same-origin`), e tudo o que carregam vem da mesma rota do Worker com CORS `*` e CORP
`cross-origin`. Os módulos (`frame.mjs`, `analysis-frame.mjs`, Pyodide) chegam por import, com CORS.
O worker é um blob (`protectedWorker.ts`) que herda a política do quadro e importa da mesma rota.
Imagens, mídia e fontes vêm de `data:`/`blob:`. Os documentos não abrem quadros próprios. Numa
página sem COEP (o `/estudio`), o COEP do quadro só restringe os subrecursos dele, que já cumprem
a regra.

**`require-corp` ou `credentialless`, medido nos três navegadores** (rodadas abaixo): os dois
valores passam nos 12 casos. Fiquei com `require-corp` porque:
- o WebKit/Safari conhece `require-corp`, mas não `credentialless`;
- é o mesmo valor dos artefatos do Pro;
- `credentialless` só tiraria credenciais de pedidos que este quadro opaco nunca carrega.

`bun run gen:validation-profile` (Bun 1.3.11 local): só `runtime/validation-profile.json` mudou,
de `e1d6e677…5698` para `9a876b30c13f49883fee632e24aa2b653000b4f218aede2b557cc355bfb655d6`. Os
contratos gerados ficaram idênticos.

## Rodadas no GitHub

| Rodada | Ref / SHA | O quê | Resultado |
| --- | --- | --- | --- |
| 48021155160 | `qa/python-firefox-coep-medida-a` / `2c331f6a28` (testes sem conserto e workflow só de QA) | e2e nos três navegadores | Chromium 4/4 e WebKit 4/4 verdes; Firefox `estudio` 2/2 verdes, Firefox `pro` 2/2 **vermelhos**: "O analisador demorou demais para iniciar." e "O ambiente Python demorou demais para iniciar." (36 a 38 s). É a falha relatada, reproduzida. |
| 48021370990, `medida-atual` | `qa/python-firefox-coep-medida-b` / `f16cd6abf7` (conserto e workflow só de QA) | e2e com `require-corp` | 12/12 verdes nos três navegadores, as duas páginas. |
| 48021370990, `medida-credentialless` | idem, com o valor trocado por `sed` só na rodada | e2e com `credentialless` | 12/12 verdes. |
| CI completo | ver "CI completo" abaixo | `gh workflow run ci.yml` | ver abaixo |

O workflow de medida (`.github/workflows/qa-python-coep.yml`) só existe nos commits de QA das refs
`-medida-*`, feitos com `git commit-tree` sobre a branch. Ele não está na branch.

## CI completo

Ref `qa/python-firefox-coep-final`, SHA `2d3aba7323594390de5c8c18be4ba488502b07ff` (o commit do
recibo), `gh workflow run ci.yml`, rodada **48022208293: success**. Todos os jobs estão verdes:
`ci`, as partes `ci-*`, os quatro `typecheck-*`, as três partes do `studio-e2e-chromium`,
`studio-e2e-firefox`, `-firefox-webgl` e `-webkit`, `community-kids-e2e`, `arquipelago`,
`molda-cenarios-e2e`, `desktop-windows`, `studio-storage-macos`, `virada-browser`, `members-image`,
`multiplayer-kernel` e `studio-python-extensions`. O `deploy-staging` foi pulado, como deve ser
fora da staging. No `studio-python-extensions`, o e2e novo deu 12 de 12 (40,9 s): Chromium, Firefox
e WebKit, `estudio` e `pro`, analisador e Turtle. O CI focado da ref foi cancelado: a mudança desde
a `origin/staging` alcança mais de 10 pacotes (o plano reprovou na `-medida-b`, rodada
48021370884). Esta anotação entrou depois, num commit só de docs.

## Deploy do studio-runtime no staging (não feito; passo para a dona)

O studio-runtime é um Worker da Cloudflare com Cloudflare Containers. Ele não passa pelo Railway e
o merge não o publica. O `deploy-qualified-runtime.yml` só roda na `main`. No staging, o caminho é
`bun run deploy:staging`, que roda `check:validation-profile` e depois `wrangler deploy --env
staging`.

**A mudança mexe no Worker e na imagem.** O código do conserto é do Worker, mas o
`runtime/validation-profile.json` mudou e a imagem o copia (`Dockerfile`). O Worker recusa
relatórios de tipos de uma imagem com fingerprint diferente (`src/index.ts`). O `wrangler deploy`
reconstrói a imagem com o Docker local, envia e troca as duas aplicações de contêiner
(`…-probuildsandbox-staging` e `…-threedchecksandbox-staging`). Enquanto a troca não termina, a
validação TypeScript dos projetos Pro (`validate: true`) pode recusar com "Relatório de tipos
inválido".

**Também vai junto o que já está na staging e ainda não foi publicado no runtime:** desde
`4b1295f1c8` (a fonte da versão ativa), `runtime/check-models-ready.mjs`,
`runtime/python-playtest.generated.mjs` e módulos de `packages/core/src/studio` (Cena Viva,
trilhas). A imagem passa a ser uma construída na máquina, não a qualificada no CI. Ela volta a ser
a do CI quando a fonte chegar à `main` e o `deploy-qualified-runtime.yml` rodar.

- **De onde:** da árvore da staging local **depois** da integração desta branch (precisa conter
  `fef77eea89`), na pasta `packages/studio-runtime`. Rodar de uma árvore mais antiga que a staging
  publicaria um runtime sem as mudanças mais recentes.
- **O que precisa estar instalado:** Bun 1.3.11, `bun install` feito na raiz, Docker Desktop
  rodando (a imagem é linux/amd64 e precisa de uns 8 GB de disco) e o Wrangler logado na conta da
  Cloudflare (`node node_modules/wrangler/bin/wrangler.js whoami`).
- **Versão ativa antes** (lida em 08/12/2026):
  `node node_modules/wrangler/bin/wrangler.js deployments list --env staging --json` mostra
  `5cdd981a-2eff-499f-955d-9232efc09cd6` em 100%, de 07/12/2026 02:09 UTC.
- **Comando:**
  ```bash
  cd packages/studio-runtime
  node node_modules/wrangler/bin/wrangler.js deployments list --env staging --json   # conferir 5cdd981a… ativa
  bun run deploy:staging
  ```
- **Conferir depois:**
  1. `deployments list --env staging --json` mostra uma versão nova, sozinha, em 100%;
  2. `node node_modules/wrangler/bin/wrangler.js containers list --json` e `containers info <id>
     --json` nas duas aplicações de staging, até a imagem nova chegar a todas as instâncias;
  3. fumaça: `curl -s -o /dev/null -w '%{http_code}'
     https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev/healthz` dá 200, `/v1/build`
     sem token dá 401 e uma rota inexistente dá 404;
  4. o conserto: `curl -sI
     https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev/v1/runtimes/bc5710a137facb82e4f1a24df6e370406217f5fc4707c64861adf381d10d3e80/analysis.html`
     (e o mesmo com `frame.html`) mostra `Cross-Origin-Embedder-Policy: require-corp`. Um
     `pyodide.asm.wasm` continua sem COEP e com `Cache-Control: public, max-age=31536000,
     immutable`;
  5. no navegador, no staging: abrir um projeto Python no `/estudio/pro` e no `/arquipelago` no
     **Firefox**, rodar e ver o analisador do editor de blocos. Repetir no Chromium e no Safari, e no
     `/estudio` clássico. Ainda não foi conferido com conta real.
- **Volta atrás:** `node node_modules/wrangler/bin/wrangler.js rollback 5cdd981a-2eff-499f-955d-9232efc09cd6 --env staging`
  volta o Worker. Depois, conferir com `containers info` se as duas aplicações voltaram à imagem
  anterior; o README do pacote (seção Rollback) manda preservar o mesmo token.

## O que fica de fora

- **A prévia "Proposta Python" do Pro** (`PythonCandidatePreview`, usada no `PythonCodeMode`)
  abre um lançador servido por `packages/studio-runtime/src/python-previews.ts`, também de outra
  origem e montado com `credentialless`. Ele também não manda COEP, então deve falhar do mesmo jeito
  no Firefox dentro do `/estudio/pro`. Não está neste lote nem tem prova de navegador. Dá para
  corrigir do mesmo jeito (COEP no documento `launcher`), num lote próprio com uma prova parecida.
- O Pro aberto dentro do Arquipélago (`?embed=arquipelago`) põe o quadro Python um nível mais
  fundo. Cada documento da cadeia já manda COEP (as páginas pelo `next.config.ts`, o quadro agora
  pelo Worker). A prova usa uma página só.
