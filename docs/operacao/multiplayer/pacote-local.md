# Multiplayer: lançamentos do SDK do navegador e do pacote local (MP-53)

Este guia explica como o Multiplayer é distribuído fora do servidor das salas: o **SDK do
navegador** (o código que os apps usam para a sala online, a ponte com o jogo e a previsão) e o
**pacote local** do "Baixar fonte" do Python (a sala da rede de casa, MP-49). Os dois saem do mesmo
lock e são conferidos pelo SHA-256. Não há programa instalado, binário assinado nem certificado
(revisão de 07/12/2026).

## O que é um lançamento

Cada lançamento é um manifesto versionado em `packages/multiplayer-sim/releases/<versão>.json`, no
formato `SdkReleaseManifest` (`@sistemazero/core/multiplayer/sdk-release`):

| Campo | O que diz |
| --- | --- |
| `version` | A versão (`1.0.0`). O lançamento atual é o de versão mais alta. |
| `protocolVersion`, `localProtocolVersion` | Protocolo da sala online e da rede de casa. |
| `acceptedProtocolVersions` | Os protocolos que este lançamento ainda entende (o dele e o de N-1). |
| `previous` | O lançamento anterior (versão, protocolos, kernel e o SHA-256 do manifesto dele). |
| `kernelHashes.current` | O kernel que este lançamento roda (= `wasmHash` do `compatibility.lock.json`). |
| `kernelHashes.retained` | Kernels de lançamentos anteriores que o app continua servindo. |
| `lock` | O SHA-256 do `compatibility.lock.json`, do `Cargo.lock` e do `requisitos-multiplayer.txt`, o SDK da sala, o transporte e o wasmtime. |
| `requirements` | Python mínimo e os sistemas, só os que o CI da MP-49 testou, com a execução que prova. |
| `artifacts` | `navegador` e `pacote-local`: caminho dentro do lançamento, SHA-256 e tamanho. |

O caminho do artefato é relativo ao lançamento (`navegador/…zip`, `pacote-local/…zip`). Nada é
publicado num servidor por esta etapa: os artefatos saem do CI (artefato
`multiplayer-sdk-release-<sha>` do job `multiplayer-pacote-local-ubuntu-24.04`).

## Os dois artefatos

Os dois são zips sem compressão, com data e permissões fixas e nomes em ordem: os mesmos bytes no
Windows, no macOS e no Linux (o CI confere nos três).

- **navegador** (`scripts/multiplayer/release-artifacts.ts`): `sdk/sistemazero-multiplayer.js`
  (`scripts/multiplayer/sdk-navegador.ts` empacotado pelo Bun 1.3.11), `kernel/` com o kernel atual
  e os retidos, `versao.json`, `DEPENDENCIAS.json`, `LICENCAS.txt`, `LEIA-ME.txt` e `SHA256SUMS`.
- **pacote-local** (`packages/multiplayer-python/scripts/build.py`): a pasta
  `packages/multiplayer-python/pacote` como o Estúdio põe no zip (com `sistemazero_multiplayer/versao.json`,
  `DEPENDENCIAS.json` e `LICENCAS.txt`), o kernel atual e `SHA256SUMS`.

`DEPENDENCIAS.json` lista todas as crates do `Cargo.lock` do kernel (com o checksum do lock), os
pacotes JavaScript que entraram no SDK (pelo metafile do Bun) e, no pacote local, o wasmtime do pip
com os hashes das wheels. `LICENCAS.txt` traz a licença de cada um e cada texto uma vez. As licenças
das crates vêm de `packages/multiplayer-sim/native/licencas-das-dependencias.json`, gerado por
`bun scripts/multiplayer/licencas-do-kernel.ts` (baixa cada crate do registro oficial e confere o
SHA-256 contra o `Cargo.lock`).

Os dois artefatos passam por uma varredura antes de gravar: chave privada, token de portador, JWT,
chaves de nuvem e de pagamento, cabeçalhos internos (`x-internal-token`, `x-auth-*`,
`x-mp-upgrade`), nomes de variáveis de segredo e bilhetes da sala. No pacote local, nenhum endereço
(`://`) fora do `LICENCAS.txt`, e nenhum endereço da plataforma em lugar nenhum.

## Política de compatibilidade (N/N-1)

`releaseSuccessionProblems` (Core) decide se um lançamento novo pode suceder o atual. O
`release-artifacts.ts` confere a cadeia inteira de `releases/` a cada execução.

1. A versão cresce e `previous` aponta exatamente para o anterior, inclusive o SHA-256 do manifesto
   dele: um manifesto já sucedido não pode ser reescrito.
2. Os protocolos de N-1 continuam aceitos em N.
3. O kernel atual de N-1 é o atual ou um retido de N. O build dos apps (`sync-kernel.mjs`) copia
   para `public/multiplayer/` o kernel atual e os retidos, e apaga os outros: uma página aberta
   antes da atualização continua carregando o kernel dela; duas versões depois, ele sai.
4. O Python mínimo é uma versão que o CI testou (`requirements.python.qualified`).

O pacote local já baixado não depende de nada disso: ele leva o kernel, as regras e o
`versao.json` dele e nunca fala com a plataforma. Depois de uma atualização:

- o download antigo continua abrindo e jogando sozinho (kernel e regras dele);
- um computador com o download novo (outro kernel) que tenta entrar na sala do antigo recebe
  "Este computador tem outra versão do jogo. Baixe o mesmo projeto pelo Estúdio.";
- um computador com outro protocolo recebe "Este computador tem outra versão do pacote de rede do
  Sistema Zero. Baixe o mesmo projeto pelo Estúdio em todos os computadores.";
- a pasta `sistemazero_multiplayer` de uma versão copiada por cima de um projeto de outra é
  recusada: "O kernel deste jogo não é o da versão X do pacote de rede do Sistema Zero. Baixe o
  projeto de novo pelo Estúdio.".

## Kernel alterado

- **Navegador:** o laboratório e o "Baixar" conferem o SHA-256 do kernel servido contra o atual do
  lançamento antes de compilar. Diferente: `kernel-tampered`, com a frase "O motor do Multiplayer que
  chegou não é o desta versão do Estúdio (o arquivo foi alterado) e não foi usado. Recarregue a
  página para buscar o motor certo. Seu projeto foi preservado." (no "Baixar", a frase do aviso).
- **Pacote local:** o kernel precisa ter o SHA-256 do nome, do `partida.json` e do `versao.json`.
  Byte trocado: "O arquivo do kernel (o motor da partida) foi alterado: ele não é o que veio com
  este jogo. Baixe o projeto de novo pelo Estúdio."; kernel coerente mas de outra versão: a frase do
  `versao.json` acima.

Sem assinatura de código, quem controla a pasta inteira do download pode trocar tudo junto (kernel,
`partida.json` e `versao.json`); isso roda só no computador dela, nunca na plataforma.

## Versões mínimas

Do CI da MP-49 (run `51532714873`, commit `704eb0b739`), com o CPython 3.14.2 e as wheels reais:

| Sistema | Runner | Imagem testada | Limite |
| --- | --- | --- | --- |
| Linux x64 | `ubuntu-24.04` | Ubuntu 24.04.5 LTS (`ubuntu-24.04` 20261129.29.1) | nenhum |
| Windows x64 | `windows-latest` | Windows Server 2025 10.0.26100 (`windows-2025-vs2026` 20261213.340.1) | nenhum |
| macOS arm64 | `macos-latest` | macOS 26.7.3 (`macos-26-arm64` 20261215.0569.1) | Raylib 2D e 3D sem janela (sem placa de vídeo no runner) |

O Python mínimo é **3.14.2**: `jogar_em_rede.py` e `servidor_da_sala.py` recusam um Python mais
antigo com a frase "Este jogo precisa do Python 3.14.2 ou mais novo (a versão que o Sistema Zero
testou). Instale essa versão, como diz o LEIA-ME, e rode de novo.". Para baixar o mínimo, uma
versão mais antiga precisa entrar primeiro na matriz do job `multiplayer-pacote-local` e passar.

## Como cortar um lançamento

1. Mude o que precisa (kernel qualificado no lock, SDK, pacote local).
2. Se o `Cargo.lock` ou o wasmtime mudaram: `bun scripts/multiplayer/licencas-do-kernel.ts`.
3. Kernel novo: copie o `.wasm` do lançamento anterior para `packages/multiplayer-sim/kernel/retidos/`
   e crie `releases/<versão nova>.json` com `previous` apontando para o anterior (o SHA-256 do arquivo
   dele), `kernelHashes.retained` com o kernel anterior e os protocolos aceitos.
4. `bun packages/multiplayer-python/scripts/gerar.ts` (o `versao.json`, as dependências e as licenças
   do pacote) e `bun scripts/multiplayer/release-artifacts.ts --python <CPython 3.14.2> --gravar`.
5. Remova de `kernel/retidos/` o kernel que o lançamento novo não retém mais.

Enquanto um lançamento não foi publicado nem sucedido, `--gravar` atualiza o SHA-256 dos artefatos no
próprio manifesto (como qualquer arquivo gerado). O CI (`multiplayer-pacote-local`) reprova quando o
manifesto não bate com os artefatos montados da árvore.
