# MP-53 · Distribuição e compatibilidade do SDK do navegador e do pacote local (24/12/2026)

Segue a MP-53 do subplano
[`07-produto-desktop-e-conteudo.md`](../../superpowers/plans/2026-11-29-multiplayer-completo/07-produto-desktop-e-conteudo.md)
(com a revisão de 07/12/2026: sem programa instalado, binário assinado ou certificado) e a linha MP-53
da [matriz](../../superpowers/plans/2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md).

- **Onde:** worktree `D:/sz-mp-mp53-20261224`, branch `feat/multiplayer-mp53-artefatos-20261224`, base
  origin/staging `2bcb0cf308`, com a origin/staging `b35eb07785` juntada por merge (sem conflito).
- **Commits:** `17dcb9236f` (a entrega), `c44faadcd5` (merge da staging) e o commit deste recibo.
- **CI completo:** run `51615863858` em `c44faadcd5` (ver "CI": três falhas alheias, iguais na
  staging).
- **Migration:** nenhuma. **Variável nova:** nenhuma. Nada foi implantado, publicado ou lançado;
  nenhuma PR foi aberta e a staging não recebeu push.

## O que ficou pronto

### O manifesto versionado (`SdkReleaseManifest`)

`packages/multiplayer-sim/releases/1.0.0.json`, no formato do Core
(`packages/core/src/multiplayer/sdk-release.ts`, subpath `@sistemazero/core/multiplayer/sdk-release`):

| Campo | Valor em 1.0.0 |
| --- | --- |
| `version` | `1.0.0` (primeiro lançamento versionado; `previous: null`) |
| `protocolVersion` / `localProtocolVersion` | 1 / 1 (aceitos: `[1]` e `[1]`) |
| `kernelHashes` | `current` `8d3671312581…a32480`; `retained` vazio (não havia lançamento anterior) |
| `lock` | SHA-256 do `compatibility.lock.json`, do `Cargo.lock` e do `requisitos-multiplayer.txt`; SDK 0.18.10, transporte 0.18.5, wasmtime 51.0.0 |
| `requirements.python` | mínimo **3.14.2**, qualificados `[3.14.2]` |
| `requirements.systems` | Ubuntu 24.04.5 x64, Windows Server 2025 x64, macOS 26.7.3 arm64 (Raylib sem janela), com a imagem de cada runner |
| `requirements.evidence` | run `51532714873`, commit `704eb0b739df2c38bca7d95155ba333875e4dcbc` (o CI da MP-49) |
| `artifacts` | `navegador` e `pacote-local`, caminho relativo ao lançamento, SHA-256 e tamanho |

O esquema recusa: kernel atual diferente do `wasmHash` do lock, kernel atual também retido, retido
repetido, protocolo atual fora dos aceitos, Python mínimo que não está entre os qualificados,
artefato com endereço (`https://…`) ou fora da pasta (`..`), dois artefatos do mesmo alvo e
"anterior" mais novo.

### Os dois artefatos do mesmo lock

`scripts/multiplayer/release-artifacts.ts` (conferência; `--gravar` atualiza o manifesto):

1. lê o lock (`sdk-release-lock.ts`, `sdk-release-deps.ts`) e confere: o kernel atual é o do
   `compatibility.lock.json`, o `@colyseus/sdk` instalado é a versão do lock, o
   `requisitos-multiplayer.txt` é o da qualificação de paridade, as licenças acompanham o
   `Cargo.lock` e a cadeia de `releases/` passa na política N/N-1;
2. confere cada kernel pelo SHA-256 e pelo contrato da ABI (`verifyKernelArtifact`) e recusa arquivo
   em `kernel/retidos/` que o lançamento não retém;
3. exige o pacote local em dia (`gerar.ts --check`);
4. **navegador:** empacota `scripts/multiplayer/sdk-navegador.ts` (anfitrião, transporte, ponte,
   previsão, efeitos, protocolo da sala e autoria do `@sistemazero/multiplayer-client`; o lançador da
   cópia exportada fica fora) com o Bun 1.3.11 e junta os kernels, `versao.json`, `LEIA-ME.txt`,
   `DEPENDENCIAS.json`, `LICENCAS.txt` e `SHA256SUMS`;
5. **pacote local:** `packages/multiplayer-python/scripts/build.py` (Python) zipa a pasta `pacote/` como o
   Estúdio põe no download, o kernel atual e `SHA256SUMS`; o script confere o `SHA256SUMS` de volta;
6. varre os dois zips (chave privada, token de portador, JWT, chaves de nuvem/GitHub/pagamento,
   cabeçalhos internos, nomes de variáveis de segredo, bilhete da sala; no pacote local, nenhum `://`
   fora do `LICENCAS.txt` e nenhum endereço da plataforma);
7. compara o SHA-256 e o tamanho de cada artefato e os campos do lock com o manifesto; diferente
   reprova.

Os zips são sem compressão, com data (1980-01-01), permissões e ordem fixas
(`scripts/multiplayer/zip-guardado.ts` e o `zipfile` do Python com as mesmas regras): os mesmos bytes
nos três sistemas, conferido no job `multiplayer-pacote-local` (Ubuntu, Windows e macOS), que também
guarda os artefatos (`multiplayer-sdk-release-<sha>`, do Ubuntu).

| Artefato | SHA-256 | Bytes | Conteúdo |
| --- | --- | --- | --- |
| `navegador/sistemazero-multiplayer-navegador-1.0.0.zip` | `62261cac7a6fa2c9c30ea495cc1374c6c26537f79fec67badcaab0188ed7e99e` | 5.663.835 | SDK (640.882 bytes), kernel, versão, dependências, licenças, SHA256SUMS |
| `pacote-local/sistemazero-multiplayer-pacote-local-1.0.0.zip` | `b3cd0c6602861638833208502caa95c63ef6c30a0e32244b4f1a09b9b0c94b68` | 5.249.565 | biblioteca do "Baixar fonte" com `versao.json`, dependências e licenças, kernel, SHA256SUMS |

**Dependências e licenças.** As 88 crates do `Cargo.lock` do kernel (lista completa, inclusive as só
de compilação), com o `checksum` do lock e a licença declarada; os textos vêm de
`packages/multiplayer-sim/native/licencas-das-dependencias.json`, gerado por
`scripts/multiplayer/licencas-do-kernel.ts`, que baixa cada crate do registro oficial e **confere o
SHA-256 contra o `Cargo.lock`** antes de ler o `Cargo.toml` e os arquivos de licença (71 textos
distintos). As 7 crates que não trazem o arquivo (rapier2d/3d, parry2d/3d, rstar, profiling e
profiling-procmacros, todas Apache-2.0 ou MIT/Apache-2.0) apontam para o texto da Apache-2.0. No SDK
do navegador, os pacotes JavaScript que entraram no bundle (pelo metafile do Bun):
`@colyseus/schema` 5.0.52, `@colyseus/sdk` 0.18.10, `@colyseus/shared-types` 0.18.3, `msgpackr`
2.1.4, `ws` 8.21.0 e `zod` 4.3.6, todos MIT, com os textos dos próprios pacotes. No pacote local, o
wasmtime 51.0.0 do pip (Apache-2.0 WITH LLVM-exception, conferido no índice oficial junto com os 12
hashes das wheels), instalado pelo `requisitos-multiplayer.txt` e não incluído no zip.

O `versao.json`, o `DEPENDENCIAS.json` e o `LICENCAS.txt` também vão no **download do aluno** (são
arquivos de `pacote/sistemazero_multiplayer/`, gerados pelo `gerar.ts`): quem baixa o jogo recebe as
licenças do kernel que leva junto.

### Kernel adulterado: recusa com frase clara

- **Navegador** (`labInputs.ts`): o kernel servido em `/multiplayer/` com SHA-256 diferente do atual
  do lançamento é recusado antes de compilar, com o código novo `kernel-tampered` e a frase "O motor
  do Multiplayer que chegou não é o desta versão do Estúdio (o arquivo foi alterado) e não foi usado.
  Recarregue a página para buscar o motor certo. Seu projeto foi preservado." (antes: a frase
  genérica de "não deu para carregar"). No "Baixar" do Python: "o kernel da partida que chegou não é o
  desta versão do Estúdio (o arquivo foi alterado). Recarregue a página e baixe de novo.".
- **Pacote local** (`jogo.py`, `kernel.py`): byte trocado no kernel → "O arquivo do kernel (o motor
  da partida) foi alterado: ele não é o que veio com este jogo. Baixe o projeto de novo pelo
  Estúdio."; kernel trocado por inteiro (arquivo, nome e `partida.json` coerentes) mas diferente do
  `versao.json` → "O kernel deste jogo não é o da versão 1.0.0 do pacote de rede do Sistema Zero.
  Baixe o projeto de novo pelo Estúdio.".

### Política N/N-1

`releaseSuccessionProblems` (Core): versão maior, `previous` exato (versão, protocolos, kernel e o
SHA-256 do manifesto anterior, que assim não pode ser reescrito depois de sucedido), protocolos de
N-1 aceitos e kernel de N-1 atual ou retido. O `release-artifacts.ts` e o `gerar.ts` conferem a cadeia
inteira de `releases/`.

- **Navegador:** o `sync-kernel.mjs` (build dos apps) passou a copiar o kernel atual **e os retidos**
  do lançamento de versão mais alta, conferindo cada um pelo SHA-256 do nome, e apaga os outros: a
  página aberta antes da atualização continua carregando o kernel dela; duas versões depois, ele
  sai.
- **Pacote local:** o protocolo da rede de casa tem `VERSOES_ACEITAS` (= `acceptedProtocolVersions.local`)
  e a recusa nova `outra-versao` na entrada, dos dois lados (a sala e o jogador), com a frase "Este
  computador tem outra versão do pacote de rede do Sistema Zero. Baixe o mesmo projeto pelo Estúdio
  em todos os computadores." (antes: "A mensagem não é do jogo."). Kernel de outra versão continua
  com "Este computador tem outra versão do jogo. Baixe o mesmo projeto pelo Estúdio.".
- **Python mínimo:** `versao.py` recusa Python mais antigo que o mínimo testado (3.14.2), em
  `jogar_em_rede.py` e em `servidor_da_sala.py`, antes de importar o resto: "Este jogo precisa do
  Python 3.14.2 ou mais novo (a versão que o Sistema Zero testou). Instale essa versão, como diz o
  LEIA-ME, e rode de novo." (antes: 3.12, versão que o CI nunca rodou).

Guia de operação: [`docs/operacao/multiplayer/pacote-local.md`](../../operacao/multiplayer/pacote-local.md).

## Provas (um arquivo por processo, sandbox desligado, Windows, Bun 1.3.11, CPython 3.14.2)

| Teste | O que prova | Local |
| --- | --- | --- |
| `packages/core/src/multiplayer/sdk-release.test.ts` (novo) | esquema, kernel atual/retido/desconhecido, sucessão N/N-1 (sem reter o kernel, protocolo novo sem aceitar o antigo, manifesto anterior reescrito, versão que não cresce, elo errado) | 5 aprovados |
| `packages/multiplayer-sim/tests/sdk-release.test.ts` (novo) | o lançamento atual = kernel versionado = lock; o build copia só os kernels do lançamento; **N/N-1:** com N+1 lançado pela política, a página de N carrega o kernel dela (SHA-256 e ABI reais) e a de N+1 o seu; N+1 sem reter é recusado; em N+2 o kernel de N sai; retido alterado ou ausente para o build | 4 aprovados |
| `packages/multiplayer-sim/tests/committed-kernel.test.ts` | o kernel versionado e o único em `kernel/` | 2 aprovados |
| `packages/multiplayer-python/tests/pacote.test.ts` | LF, nenhum endereço (o `LICENCAS.txt` conferido inteiro contra o gerado do lock), `versao.json`/`DEPENDENCIAS.json`/`LICENCAS.txt` iguais aos do lançamento, protocolo e versões aceitas | 5 aprovados |
| `packages/multiplayer-python/testes/test_versoes.py` (novo, kernel pelo wasmtime) | kernel com byte trocado e kernel trocado por inteiro recusados com a frase; Python mínimo; outra versão do protocolo na entrada; sala de outra versão para o jogador; kernel de outra versão; **download antigo depois da atualização** (roda de outra pasta, dois computadores, placar conta, quem tem a versão nova é recusado com a frase); biblioteca nova copiada por cima do projeto antigo recusada | 9 aprovados |
| `testes/test_servidor.py` e `testes/test_partida.py` (MP-49, regressão) | servidor, quatro clientes, recusas, `sz` | 13 e 4 aprovados |
| `packages/studio/src/official-extensions/multiplayer/editorHost/labInputs.test.ts` | kernel alterado (começo, meio e fim) → `kernel-tampered` com o hash; a frase pede para recarregar; o kernel conferido é o atual do manifesto | 8 aprovados |
| `packages/studio/src/export/__tests__/pythonMultiplayerLocal.test.ts` | o zip do aluno leva versão, dependências e licenças do mesmo lock; nenhum segredo (o `LICENCAS.txt` igual ao gerado) | 8 aprovados |
| `scripts/ci/ci-paralelo.test.ts`, `scripts/ci/staging-deploy-workflow.test.ts` | os passos do CI | 7 e 28 aprovados |
| `bun scripts/multiplayer/release-artifacts.ts --python <3.14.2>` | os dois artefatos, duas montagens seguidas com os mesmos bytes, iguais ao manifesto | conferido |
| `node …/sync-kernel.mjs public/multiplayer` (como no build) | "Multiplayer 1.0.0: kernel 8d3671312581 copiado(s)" | ok |

Também: Biome nos arquivos mexidos, `typecheck` de `@sistemazero/multiplayer-python` e
`@sistemazero/multiplayer-sim`, e Python 3.12 rodando `jogar_em_rede.py`/`servidor_da_sala.py` (saída
2 com a frase do Python mínimo).

### Comandos

```bash
bun scripts/multiplayer/licencas-do-kernel.ts                       # quando o Cargo.lock ou o wasmtime mudarem
bun packages/multiplayer-python/scripts/gerar.ts [--check]
bun scripts/multiplayer/release-artifacts.ts --python <CPython 3.14.2> [--gravar] [--saida <pasta>]
python -I -B packages/multiplayer-python/scripts/build.py --pacote <pasta> --kernel <wasm> --saida <zip>
bun scripts/multiplayer/pacote-local.ts python-turtle cooperative <pasta>
SZ_MP_ENSAIO=<pasta> python -I -B -X utf8 packages/multiplayer-python/testes/test_versoes.py
```

## CI

- **Código verificado:** `c44faadcd5c6918d34961bc9ec671fe3f5314330` (ref `qa/multiplayer-mp53-20261224-a`),
  run [`51615863858`](https://github.com/informach/sistema-zero/actions/runs/51615863858) (`ci.yml` por
  `workflow_dispatch`; o "CI focado" que disparou sozinho, `51615790833`, foi cancelado). 38 jobs: 33
  verdes, o `deploy-staging` pulado (ref de QA) e três reprovados por frentes alheias, com as MESMAS
  falhas na origin/staging `b35eb07785` (a staging juntada aqui), run
  [`51614175595`](https://github.com/informach/sistema-zero/actions/runs/51614175595):

| Job | Falha (igual nos dois runs) | Staging |
| --- | --- | --- |
| `ci-demais` | Molda: `SceneWorkshop.toolAccess.test.tsx` ("a quantidade de controles que a criança encara", 68 > 67, e "o inventário respeita as ações explícitas") | `159539476955` |
| `ci-estudio` | runtime do Jogo 2D: "payload do runtime do Jogo 2D não cresce", "o runtime injetado não contém referências… inválidas", "a dívida de parâmetros JS sem tipo", "as funções públicas mantêm a ordem de parâmetros" | `159545288583` |
| `community-kids-e2e` | Família: `parent-consent-browser.mjs` (espera "Autorização atual", 15 s) | `159539476606` |

  O agregador `ci` reprova por causa delas. Nenhum arquivo dessas frentes mudou nesta branch; as três
  falhas são asserções determinísticas (não tempo), por isso não pedi nova tentativa.
- **Os passos da MP-53 no run:** `multiplayer-pacote-local` nos três sistemas (Ubuntu `159539284996`,
  Windows `159539284729`, macOS `159539284881`): `test_versoes.py` (9 casos) dentro do
  `testar-nativo.ts` e "Artefatos do lançamento do Multiplayer iguais ao manifesto" com
  `"conferido": true` — **os dois zips saíram com os mesmos bytes nos três sistemas e iguais ao
  SHA-256 do manifesto**; artefato `multiplayer-sdk-release-c44faadcd5…` (ID 17782706307). `ci-pacotes`
  (Core: os 5 casos de `sdk-release.test.ts`; `@sistemazero/multiplayer-python`: 5 casos),
  `ci-multiplayer` (`multiplayer-sim/tests/sdk-release.test.ts`, 4 casos), `ci-estudio` (os dois casos
  MP-53 do Estúdio passaram; as falhas são só as da tabela), `ci-demais` (`gerar.ts --check` e o
  `biome ci` passaram; a falha é só a do Molda), `typecheck-0..3` e as e2e do Estúdio nos três
  navegadores.
- Depois desse run, só mudaram este recibo, a linha da matriz e o estado no plano (documentação).

## Mudanças no Core (pré-aprovadas)

- Arquivo novo `packages/core/src/multiplayer/sdk-release.ts` e o export
  `"./multiplayer/sdk-release"` no `packages/core/package.json`: `SdkReleaseManifestSchema`,
  `SdkReleaseManifest`, `parseSdkReleaseManifest`, `SdkReleaseError`, `kernelStanding`,
  `servedKernelHashes`, `releaseSuccessionProblems`, `compareSemver` e as constantes
  `SDK_RELEASE_FORMAT_VERSION`, `SDK_RELEASE_TARGETS`, `SDK_RELEASE_MAX_RETAINED_KERNELS`.
- O índice `@sistemazero/core/multiplayer` não mudou; o editor não importa o índice (só o teste do
  editor importa o subpath novo).

## Decisões tomadas pela recomendação

1. **Interface do plano, com campos a mais.** `SdkReleaseManifest={version,protocolVersion,kernelHashes,artifacts}`
   ganhou `localProtocolVersion`, `acceptedProtocolVersions`, `previous`, `lock` e `requirements`;
   `kernelHashes` é `{current, retained}` (o plano não dizia a forma).
2. **Onde mora:** o contrato no Core (pré-aprovado), os manifestos em `packages/multiplayer-sim/releases/`
   (junto do kernel versionado) e os kernels retidos em `packages/multiplayer-sim/kernel/retidos/`. O
   lançamento atual é o de versão mais alta.
3. **Primeiro lançamento = 1.0.0, sem kernel retido.** O kernel anterior (`c10a1c51…`, de 06/12 a 23/12)
   não foi retido: não houve lançamento versionado com ele, e nenhuma página aberta antes de 23/12
   segue aberta. A retenção é provada com o lançamento candidato N+1 nos testes; o primeiro corte de
   verdade (1.1.0) vai reter o kernel de 1.0.0, e a política reprova se não reter.
4. **"url" relativa ao lançamento** (`navegador/…zip`, `pacote-local/…zip`): nada foi publicado num
   servidor (publicar ou lançar não estava liberado). Os artefatos saem como artefato do CI.
5. **Os artefatos não vão para o repositório** (5,7 MB e 5,2 MB): o manifesto guarda SHA-256 e
   tamanho, e o CI monta e confere nos três sistemas a cada execução. Qualquer mudança no SDK do
   navegador (multiplayer-client e o Core que ele usa), no pacote local, no kernel ou no lock exige
   `release-artifacts.ts --gravar` (como as outras conferências de arquivos gerados; listado no
   `CLAUDE.md` da raiz). Enquanto o lançamento não foi publicado nem sucedido, `--gravar` atualiza o
   próprio 1.0.0; depois de sucedido, a cadeia impede (o SHA-256 do manifesto anterior fica no
   sucessor).
6. **Zip sem compressão** nos dois artefatos: o zlib de cada sistema (e o do Python) pode comprimir
   diferente; sem compressão, os bytes são os mesmos em toda parte.
7. **SDK do navegador = o `multiplayer-client` empacotado** (anfitrião, transporte, ponte, previsão,
   efeitos, protocolo da sala e autoria), sem o lançador da cópia exportada (MP-50), que é da cópia.
   Os apps continuam embutindo o código pelo próprio build; o artefato é a distribuição verificável
   do mesmo código.
8. **Licenças completas do kernel:** todas as crates do `Cargo.lock` (superconjunto do que entra no
   `.wasm`, sem `cargo tree` nesta máquina), com os textos baixados e conferidos pelo checksum do
   lock. As que não trazem arquivo apontam para o texto da Apache-2.0 (todas permitem Apache-2.0).
9. **Licenças também no download do aluno:** o kernel vai no zip do "Baixar fonte", então o
   `LICENCAS.txt` e o `DEPENDENCIAS.json` também. O teste de "nenhum endereço" do zip passou a tratar
   o `LICENCAS.txt` pelo conteúdo EXATO gerado do lock (os textos de licença citam os endereços das
   licenças) e mantém todas as outras regras nele (nenhum endereço da plataforma, segredo, cabeçalho
   ou chave).
10. **Python mínimo 3.14.2**, a única versão que o CI da MP-49 rodou (a decisão 16 da MP-49 dizia 3.12,
    que nunca foi testada). Para baixar o mínimo, a versão precisa entrar antes na matriz do job.
11. **Sistemas** com a imagem exata de cada runner daquela execução (log dos jobs `159294544371`,
    `159294558940` e `159294489111`); o macOS leva o limite do Raylib sem janela.
12. **Frase própria para outra versão do protocolo** só na entrada (`oi`): quem já entrou e manda
    outra versão no meio da conexão continua fora do protocolo (`protocolo`), como antes.
13. **Sem assinatura de código** (revisão de 07/12/2026): a integridade é o SHA-256. Quem controla a
    pasta inteira do download pode trocar kernel, `partida.json` e `versao.json` juntos; isso só roda
    no computador dela.
14. **JSON gerados fora do Biome** (`versao.json`, `DEPENDENCIAS.json`, `releases/*.json`,
    `licencas-das-dependencias.json`), como os outros gerados do `biome.json`: são escritos pelo
    `JSON.stringify` e conferidos byte a byte pelos geradores.
15. **CI:** os passos novos ("Artefatos do lançamento do Multiplayer iguais ao manifesto" e a guarda
    dos artefatos) ficam no job `multiplayer-pacote-local`, que já tem Python 3.14.2 nos três
    sistemas; não é uma parte `ci-*`, então o `ci-paralelo-passos.json` não muda.

## O que fica pendente

- **Publicar os artefatos** num endereço definitivo (e trocar a `url` relativa pela publicação) é
  um passo de lançamento, fora do que esta etapa podia fazer.
- **O bootstrap do SDK/kernel pinados dentro da cópia exportada** (item aberto da MP-50) continua da
  MP-50: a cópia não roda partida, e o artefato do navegador ainda não é carregado por ela.
