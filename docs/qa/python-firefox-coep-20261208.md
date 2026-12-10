# Python do Estúdio no Firefox: `/estudio/pro` e `/arquipelago` (08/12/2026)

Branch `fix/python-firefox-coep-20261208`, criada a partir de `e579f908db` (staging local).

| Commit | O quê |
| --- | --- |
| `6723068c94` | testes dos quadros da distribuição (reprovam sozinhos) |
| `fef77eea89` | conserto dos quadros da distribuição |
| `2d3aba7323`, `4e110d5a0b` | primeira versão deste recibo e o CI dela (só docs) |
| `7c3dd90807` | testes do lançador da proposta Python do Pro (reprovam sozinhos) |
| `51b490b677` | conserto do lançador da proposta Python |

## Causa

A causa foi medida antes, na seção "Firefox: causa e risco no Pro e no Arquipélago" de
`docs/qa/multiplayer/ETAPA-4-1-turtle-20261207.md` (MOZ_LOG da rodada 47925681251, controle da
rodada 47929534521).

- `/estudio/pro` e `/arquipelago` mandam `Cross-Origin-Embedder-Policy: credentialless`
  (`packages/community-kids/next.config.ts` e `packages/familia/next.config.ts`, que é o
  community adulto). O `/estudio` clássico não manda COEP.
- O Python roda em documentos de quadro servidos pelo studio-runtime, em outra origem:
  - `frame.html`, para executar;
  - `analysis.html`, para o editor;
  - na proposta Python do Pro (`PythonProPreview`, no `PythonCodeMode`), o lançador
    `/v1/python-previews/<id>/index.html`, que abre um `frame.html` dentro dele.
- O Chromium aceita esses quadros porque o Estúdio monta cada iframe com o atributo
  `credentialless`. O Firefox não conhece esse atributo e só embute um documento de outra origem
  sob COEP se o próprio documento mandar COEP. Nenhum dos três mandava, e o Firefox trocava o
  quadro por `about:neterror?e=blockedByCOEP`. O analisador e a execução paravam com "demorou
  demais para iniciar", e a proposta não abria.
- Medido com `curl -sI` em 08/12, manifesto `bc5710a1…3e80`: no staging e na produção, `frame.html`
  e `analysis.html` respondem 200 com `Cross-Origin-Resource-Policy: cross-origin` e **sem COEP**.

## Os outros documentos que o studio-runtime serve

Procurei todo `text/html` e todo cabeçalho de quadro em `packages/studio-runtime/src`:

| Documento | Rota | COEP antes deste lote |
| --- | --- | --- |
| Artefatos do Pro e jogos publicados | `/v1/artifacts/…`, `/v1/published/…` (`serveCompiledFile` em `artifacts.ts`) | `require-corp`, já existia |
| Casca da prévia do Clássico | `/v1/classic-shell/1.html` (`classicShellHeaders` em `core/src/studio/classic-shell.ts`) | `credentialless`, já existia |
| Quadros da distribuição Python | `/v1/runtimes/<hash>/frame.html` e `analysis.html` | **nenhum**, consertado aqui |
| Lançador da proposta Python | `/v1/python-previews/<id>/index.html` | **nenhum**, consertado aqui |

Inspeção, playtest e missão Python rodam dentro do contêiner, e o navegador não embute nada
deles. Os demais arquivos da proposta (css, payload, validação, arquivos do projeto) não são
documentos embutidos: o lançador os lê da própria origem. Não sobrou nenhum documento sem COEP.

## Testes (escritos antes de cada conserto)

1. **Unitários do studio-runtime**:
   - `tests/python-distributions.test.ts`, teste "frame documents carry their own embedder
     policy; versioned dependencies keep theirs":
     - `frame.html` e `analysis.html` mandam `require-corp` no GET, no HEAD e no 304;
     - `frame.mjs` (também em gzip), `worker.mjs`, `pyodide.asm.wasm` e `python_stdlib.zip` continuam
       com o mesmo tipo, a mesma codificação, cache imutável, CORS `*`, CORP e sem COEP.
     - Antes do conserto: 1 reprovado (`Received: null`). Depois: 11 de 11. A asserção antiga, que
       exigia `frame.html` sem COEP, saiu.
   - `tests/python-previews.test.ts`, teste "the preview launcher declares its own embedder
     policy; inert files keep theirs":
     - o lançador manda `require-corp` no GET e no HEAD;
     - `player.css`, `payload.json`, `validation.json` e `project/main.py` continuam com o tipo, o
       CORP e o CORS da origem do app de antes, sem COEP.
     - Antes do conserto: 1 reprovado (`Received: null`). Depois: 12 de 12.
2. **E2E nos três navegadores** (`packages/studio/e2e-runtime/python-pro-host-embedder.spec.ts`,
   config `playwright.python-pro-host-embedder.config.ts`):
   - O servidor de provas (`experiments/studio-python-runtime/server.ts`) monta a distribuição
     Python real e a serve pelo `createPythonDistributionRegistry` do studio-runtime.
   - As páginas `/analysis`, `/provider` e `/candidate` aceitam `?pagina=estudio` (COOP
     same-origin, sem COEP) ou `?pagina=pro` (COOP same-origin e COEP credentialless). A spec confere
     esses cabeçalhos na resposta e, em cada página, prova três coisas:
     - o analisador do editor sobe pelo `preparePythonAnalysisSession` do produto e lê um programa
       sem executá-lo;
     - o Turtle `turtleDrawing` roda pelo `createPythonRuntimeProvider` do produto até o
       `drawing-ready` e para;
     - **a proposta Python do Pro abre pelo componente do produto.** O servidor guarda uma prévia de
       verdade com `storePythonPreview`, com relatório de validação sintético como no teste de
       serviço, e a serve com `servePythonPreview` na origem do runtime, como faz o
       `STUDIO_PYTHON_PREVIEW_ORIGIN`. A página `/candidate`
       (`e2e-runtime/fixtures/candidateHost.tsx`) monta o `PythonProPreview` com o projeto Pro no
       store e o `authorizePythonPreview` do tutor, e abre a proposta. A spec espera o
       `drawing-ready` no console do lançador e o fim do aviso "Abrindo proposta Python…".
   - Também exige os iframes com `credentialless` e nenhum pedido falho para a origem do runtime.
   - O e2e roda no job `studio-python-extensions` do `ci.yml`, que já instala Chromium, Firefox e
     WebKit. O passo tem `timeout-minutes: 8` e as falhas sobem como artefato. O orçamento do job
     (15 min) não mudou. O job não é uma parte `ci-*`, então `scripts/ci/ci-paralelo-passos.json`
     não muda.

## Conserto

- `packages/studio-runtime/src/python-distributions.ts`: os documentos `.html` da distribuição
  mandam `Cross-Origin-Embedder-Policy: require-corp`. As dependências versionadas não mudam.
- `packages/studio-runtime/src/python-previews.ts`: o lançador (`role: 'launcher'`) manda
  `require-corp`. Os demais arquivos da proposta não mudam.
- O precedente é `artifacts.ts`, que já manda `require-corp` nos artefatos do Pro.

Por que funciona sem quebrar nada:
- Os quadros da distribuição são opacos (CSP `sandbox` sem `allow-same-origin`). Tudo o que
  carregam vem da mesma rota do Worker com CORS `*` e CORP `cross-origin`: os módulos chegam por
  import, com CORS, e o worker é um blob (`protectedWorker.ts`) que herda a política e importa da
  mesma rota. Imagens, mídia e fontes vêm de `data:` ou `blob:`.
- O lançador fica na origem do runtime. Ele lê a própria pasta (css, payload, arquivos do projeto)
  e a rota do runtime (`standalone.mjs`), e abre um `frame.html`, que agora também manda COEP.
- Numa página sem COEP (o `/estudio`), o COEP do quadro só restringe os subrecursos dele, que já
  cumprem a regra.

**`require-corp` ou `credentialless`, medido nos três navegadores** (rodadas abaixo): os dois
valores passam em todos os casos. Fiquei com `require-corp` porque:
- o WebKit/Safari conhece `require-corp`, mas não `credentialless`;
- é o mesmo valor dos artefatos do Pro;
- `credentialless` só tiraria credenciais de pedidos sem CORS, que esses documentos não fazem.

`bun run gen:validation-profile` (Bun 1.3.11 local): só `runtime/validation-profile.json` mudou.
O fingerprint foi de `e1d6e677…5698` (antes do lote) para `9a876b30…55d6` (quadros) e depois para
`228e2cba5a5a4f2861ce4852fe1bf675fd5655e6fd2ae2e4cb2bc0c647654016` (lançador). Os contratos
gerados ficaram idênticos.

## Rodadas no GitHub

| Rodada | Ref / SHA | O quê | Resultado |
| --- | --- | --- | --- |
| 48021155160 | `qa/python-firefox-coep-medida-a` / `2c331f6a28` (testes dos quadros sem conserto) | e2e, 12 casos | Só Firefox + `pro` **vermelho** (2): "O analisador demorou demais para iniciar." e "O ambiente Python demorou demais para iniciar.". Os outros 10 verdes. |
| 48021370990 | `qa/python-firefox-coep-medida-b` / `f16cd6abf7` (conserto dos quadros) | `require-corp` e `credentialless` | 12/12 e 12/12 verdes |
| 48022208293 | `qa/python-firefox-coep-final` / `2d3aba7323` | CI completo (antes da proposta) | success |
| 48031696400 | `qa/python-firefox-coep-medida-c` / `7fc59962b3` (testes da proposta sem conserto do lançador) | e2e, 18 casos | Só Firefox + `pro` + proposta **vermelho** (1): o lançador não carregou (`#output` não encontrado em 60 s). Os outros 17 verdes. |
| 48031889051 | `qa/python-firefox-coep-medida-d` / `87f238192a` (os dois consertos) | `require-corp` e `credentialless` | 18/18 e 18/18 verdes |
| CI completo final | ver abaixo | | |

O workflow de medida (`.github/workflows/qa-python-coep.yml`) só existe nos commits de QA das refs
`-medida-*`, feitos com `git commit-tree` sobre a branch. Ele não está na branch. O CI focado
dessas refs foi cancelado ou reprovou no plano, porque a mudança desde a `origin/staging` alcança
mais de 10 pacotes.

## CI completo final

Ref `qa/python-firefox-coep-final2`, SHA `4ac7e9f68c6d3a6d22d8d238d5a6724818e544d7` (o commit do
recibo com os dois consertos), `gh workflow run ci.yml`, rodada **48033091272: success**.
- Todos os jobs estão verdes: `ci`, as partes `ci-*`, os quatro `typecheck-*`, as três partes do
  `studio-e2e-chromium`, `studio-e2e-firefox`, `-firefox-webgl` e `-webkit`, `community-kids-e2e`,
  `arquipelago`, `molda-cenarios-e2e`, `desktop-windows`, `studio-storage-macos`,
  `virada-browser`, `members-image`, `multiplayer-kernel` e `studio-python-extensions`.
- O `deploy-staging` foi pulado, como deve ser fora da staging.
- No `studio-python-extensions`, o e2e novo deu **18 de 18** (1,0 min): Chromium, Firefox e WebKit;
  `estudio` e `pro`; analisador, Turtle e proposta Python.

## Imagem qualificada desta ref

`gh workflow run studio-runtime-image.yml --ref qa/python-firefox-coep-final2`, rodada
**48033098104: success**. O artefato é `studio-runtime-image-4ac7e9f68c6d3a6d22d8d238d5a6724818e544d7`
(511 MB) e vence em 11/12/2026 09:56 UTC. A imagem leva o perfil `228e2cba…4016`.

Ela serve para o deploy enquanto a staging integrada tiver o mesmo fingerprint. Se a integração
não mexer em `packages/studio-runtime`, `packages/core/src/studio` nem nos arquivos de
`core/src/learning` e `core/src/creations/utf8.ts` que entram no perfil, o fingerprint é o mesmo.
Ainda assim, o `EXPECTED_SHA` do script precisa ser o SHA da árvore de onde ele roda, e o artefato
traz `source-sha.txt` desta ref. Por isso, o passo da seção de deploy confere `source-sha.txt` e
manda usar a rodada da própria staging. Para reaproveitar esta imagem, pule só essa conferência:
o script ainda compara os três perfis antes de enviar.

Esta anotação entrou depois, num commit só de docs.

## Deploy do studio-runtime no staging (não feito; passo para a dona)

O studio-runtime é um Worker da Cloudflare com Cloudflare Containers. Ele não passa pelo Railway e
o merge não o publica.

**A mudança mexe no Worker e na imagem.** Os consertos são do Worker, mas o
`runtime/validation-profile.json` mudou e a imagem o copia (`Dockerfile`). O Worker recusa
relatórios de tipos de imagem com outro fingerprint (`src/index.ts`). Por isso a imagem precisa
mudar junto. Enquanto as duas aplicações de contêiner não terminam a troca, a validação TypeScript
dos projetos Pro (`validate: true`) pode recusar com "Relatório de tipos inválido".

**Também vai junto o que já está na staging e ainda não foi publicado no runtime:** desde
`4b1295f1c8`, a fonte da versão ativa, vão `runtime/check-models-ready.mjs`,
`runtime/python-playtest.generated.mjs` e módulos de `packages/core/src/studio` (Cena Viva,
trilhas).

**Estado antes** (lido em 08/12/2026, só leitura):
- Worker de staging: `5cdd981a-2eff-499f-955d-9232efc09cd6`, sozinho em 100%, de 07/12 02:09 UTC.
- As duas aplicações (`…-probuildsandbox-staging` e `…-threedchecksandbox-staging`) estão na
  imagem `sha256:fd4ddaa5ed3e5af1bcc03a90fd93de65582b354767f6a1416447ac7d06bd13c3`.
- As variáveis da versão ativa são iguais às de `env.staging.vars` do `wrangler.jsonc`.

### Caminho recomendado: imagem construída no GitHub (sem build na máquina)

O `.github/workflows/studio-runtime-image.yml` constrói a imagem no GitHub, sem credenciais de
implantação. Ele roda os mesmos smokes da imagem (`image-smoke`, `validation-smoke`,
`templates-smoke`, cenas regionais e Python/Three reais sem rede) e guarda como artefato
`studio-runtime-image-<sha>`, por 3 dias:
- `runtime-image.tar.gz` e `SHA256SUMS`;
- `image-id.txt`, `validation-profile.json` e `source-sha.txt`;
- a distribuição Python.

Ele roda sozinho num push da `staging` que mude o `validation-profile.json`, e também por
`gh workflow run studio-runtime-image.yml --ref <ref>`. A rodada desta ref está na seção "Imagem
qualificada desta ref", abaixo.

O `deploy-qualified-runtime.yml` não serve para o staging a partir de uma fonte que não é a `main`:
ele confere `main`, PR e uma qualificação do `runtime-desempenho`. O script que ele chama
(`packages/studio-runtime/scripts/deploy-qualified-runtime.mjs`) aceita `RUNTIME_TARGET=staging`
e só precisa da imagem carregada e da pasta com `image-id.txt` e `validation-profile.json`, que é o
formato do artefato acima. Antes de enviar, o script confere:
- o perfil da árvore, o do artefato e o de dentro da imagem são iguais;
- o Worker ativo é o esperado;
- as variáveis ativas batem com o `wrangler.jsonc`.

Depois ele envia a imagem pronta (`wrangler containers push`) e publica o Worker com a imagem pelo
digest e `--keep-vars`, sem reconstruir. Por fim, espera as duas aplicações chegarem à imagem nova
e confere variáveis, bindings e `/healthz`. Ainda precisa do Docker Desktop ligado para carregar e
enviar a imagem, mas não constrói nada: pula o `npm ci` e o download do Chromium, que são a parte
pesada.

Passo a passo, na árvore da staging local **depois** da integração (precisa conter `fef77eea89` e
`51b490b677`). Bun 1.3.11, `bun install` feito, Docker Desktop ligado e Wrangler logado
(`node packages/studio-runtime/node_modules/wrangler/bin/wrangler.js whoami`):

```bash
sha=$(git rev-parse HEAD)                       # a fonte exata que vai para o staging
# 1. a imagem desta fonte: ou a do push da staging, ou disparada à mão
gh run list --workflow studio-runtime-image.yml --commit "$sha"   # já existe e está verde?
gh workflow run studio-runtime-image.yml --ref staging            # se não existir (dá a rodada nova)
# 2. baixar e carregar (troque <rodada>)
dir="$PWD/.cache/runtime-image-staging"; rm -rf "$dir"; mkdir -p "$dir"
gh run download <rodada> -n "studio-runtime-image-$sha" -D "$dir"
(cd "$dir" && sha256sum --check SHA256SUMS && test "$(cat source-sha.txt)" = "$sha")
gzip -dc "$dir/runtime-image.tar.gz" | docker image load
test "$(docker image inspect sistemazero-studio-runtime:verify --format '{{.Id}}')" = "$(cat "$dir/image-id.txt")"
# 3. publicar sem reconstruir (o script recusa sozinho se algo não bater)
RUNTIME_TARGET=staging EXPECTED_SHA="$sha" \
EXPECTED_WORKER_VERSION=5cdd981a-2eff-499f-955d-9232efc09cd6 \
RUNTIME_IMAGE_DIRECTORY="$dir" CLOUDFLARE_ACCOUNT_ID=bcc0f2d44140e05b69152cba326132f8 \
bun packages/studio-runtime/scripts/deploy-qualified-runtime.mjs
```

O recibo fica em `$dir/release-staging.json`, com a versão nova do Worker e o digest da imagem.

Se a staging integrada tiver mudado o fingerprint depois desta branch, a imagem da ref de QA não
serve. O script recusa no começo por perfil diferente e nada é enviado. Nesse caso, use a rodada
do `studio-runtime-image.yml` da própria staging.

### Caminho alternativo: build local

`cd packages/studio-runtime && bun run deploy:staging` roda o `check:validation-profile` e depois
o `wrangler deploy --env staging`, que constrói a imagem com o Docker local (linux/amd64, uns 8 GB
de disco), envia e publica. É o caminho pesado para uma máquina com pouca memória, e a imagem deixa
de ser a qualificada no CI.

### Conferir depois (os dois caminhos)

1. `node packages/studio-runtime/node_modules/wrangler/bin/wrangler.js deployments list --env staging --json`
   mostra uma versão nova, sozinha, em 100%.
2. `containers list --json` mostra as duas aplicações de staging fora do digest `fd4ddaa5…` (o
   script já espera por isso).
3. Fumaça: `/healthz` dá 200, `/v1/build` sem token dá 401 e uma rota inexistente dá 404, em
   `https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev`.
4. O conserto: `curl -sI https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev/v1/runtimes/bc5710a137facb82e4f1a24df6e370406217f5fc4707c64861adf381d10d3e80/analysis.html`
   (e `frame.html`) mostra `Cross-Origin-Embedder-Policy: require-corp`. Um `pyodide.asm.wasm`
   continua sem COEP e com cache imutável.
5. No navegador, no staging, com conta real (ainda não conferido):
   - no **Firefox**, rodar um projeto Python e ver o analisador do editor de blocos no
     `/estudio/pro` e no `/arquipelago`;
   - abrir uma proposta Python do Zappy no Pro;
   - repetir no Chromium e no Safari, e no `/estudio` clássico.

**Volta atrás:** `node packages/studio-runtime/node_modules/wrangler/bin/wrangler.js rollback 5cdd981a-2eff-499f-955d-9232efc09cd6 --env staging`
volta o Worker. Depois, conferir com `containers info` se as duas aplicações voltaram à imagem
`fd4ddaa5…`.

## O que fica de fora

- O Pro aberto dentro do Arquipélago (`?embed=arquipelago`) põe os quadros um nível mais fundo.
  Cada documento da cadeia já manda COEP: as páginas pelo `next.config.ts` e os quadros, agora,
  pelo Worker. A prova usa uma página só.

## Deploy na staging (08/12/2026)

- Feito por ela pedir ("pode publicar"), com a imagem qualificada do GitHub (rodada 48033098104, fonte `4ac7e9f68c6d3a6d22d8d238d5a6724818e544d7`), sem build local, pelo `packages/studio-runtime/scripts/deploy-qualified-runtime.mjs` com `RUNTIME_TARGET=staging`. Worker publicado da árvore da staging local `f1d0b6e9fc` (contém o conserto; nada mudou em `packages/studio-runtime` nem em `core/src/studio` desde `92587dde3d`; perfil `228e2cba…` igual ao da imagem).
- Docker Desktop com o armazenamento containerd: o `.Id` local é o digest do manifesto (`sha256:e35cbe2e…`), não o do config (`sha256:9437367071a5…`, o `image-id.txt` do artefato). Conferido no tar qualificado (hash do `SHA256SUMS` ok) que o manifesto `e35cbe2e…` aponta para o config `9437367071a5…`; o diretório do deploy usou o digest do manifesto.
- Primeira tentativa interrompida pelo Claude Code por falta de memória na máquina, na etapa `BEFORE_IMAGE_PUSH`: nada publicado, Worker conferido em `5cdd981a`.
- Resultado: `ROLLOUT_VERIFIED`. Worker `5cdd981a-2eff-499f-955d-9232efc09cd6` → `db77fac1-6d35-4dd1-8f43-c3e71c29ded3`; as duas aplicações de contêiner na imagem `sistemazero-runtime-qualified@sha256:e35cbe2e…`, saudáveis, sem falhas; variáveis e bindings iguais aos de antes.
- Conferências depois: `/healthz` 200; `POST /v1/build` sem token 401 (igual à produção); rota inexistente 404; `analysis.html` e `frame.html` da distribuição `bc5710a1…` com `Cross-Origin-Embedder-Policy: require-corp`.
- Volta atrás, se precisar: `wrangler rollback 5cdd981a-2eff-499f-955d-9232efc09cd6 --env staging` e conferir a imagem com `containers info`.
- Falta: conferência com conta real no Firefox (`/estudio/pro`, `/arquipelago`, proposta do Zappy) e regressão no Chromium, no Safari e no `/estudio` clássico.
