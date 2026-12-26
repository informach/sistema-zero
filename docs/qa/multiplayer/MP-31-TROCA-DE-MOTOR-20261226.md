# MP-31: a troca de motor do Multiplayer (26/12/2026)

Branch `feat/multiplayer-mp31-troca-de-motor-20261226` (worktree `D:/sz-mp-mp31-20261226`), base
`origin/staging` `31cbbf1ac4`, com a `origin/staging` `74f8a75ca1` juntada por merge (`54fe008c0f`).
Bun 1.3.11, Windows x64. Commits: `9d9a51aa32` (Core), `dd42e8b53b` (Estúdio), `908308e536` (só a
versão do motor muda), `4c105e10cc` (carregadores da cena 3D regenerados); a `origin/staging`
`65f5d042a1` juntada depois (`dbc0ff1a7d`). Este recibo vem no commit seguinte.

## Levantamento: o que a MP-31 já tinha e o que faltava

Fonte: a linha da MP-31 na [matriz](../../superpowers/plans/2026-11-29-multiplayer-completo/09-matriz-de-cobertura.md),
o subplano ([04](../../superpowers/plans/2026-11-29-multiplayer-completo/04-editor-publicacao-e-mural.md), MP-31), o
[recibo da parte local](MP-31.md) e o [aceite do Passo 3](PASSO3-MOTORES-ACEITE-20261224.md).

| Item do plano | Situação antes (26/12) | Agora |
| --- | --- | --- |
| Exportar e importar sem credenciais | provado (`multiplayerProjectFlows.test.ts`) | igual |
| Esquema versionado; formato futuro preserva os bytes; adulteração recusada | versão 1 só; versão 2 tratada como "futura" | versões 1 e 2; 3 ou mais é formato futuro, também dentro do anterior guardado |
| Migração das versões antigas com backup antes de migrar | conversão para o formato 3 com cópia do original (sem tela; a sala compila o formato 2, decisão de 24/12) | o registro 1 vira 2 só na troca de motor, levando a cópia exata dele (`engineSwitch.previous`); o registro sem troca fica byte a byte igual |
| Servidor recompila e confere antes do recibo; r2 não altera r1 | provado no código; deploy do Worker é da dona | igual |
| **Troca de motor com migração explícita de ids** | só o diagnóstico (`engine-changed`, "o projeto continua abrindo") | **feita** (abaixo) |
| Ids de entidade estáveis e detectáveis | nada | mapa explícito no registro, conferido na leitura |
| O que não tem par é recusado com o lugar e o que trocar | nada | recusa com a frase e "Nada mudou." |
| Desfazer a troca sem perda | nada | o motor anterior de volta devolve o registro de antes, byte a byte |
| A publicação guarda os hashes de regras, kernel e motor | a sala guarda ao nascer; a publicação não ("vem com o lançamento") | igual: depende do lançamento (dona) |
| Publicação de um jogo Multiplayer de verdade | `STUDIO_UNRELEASED_EXTENSION_IDS` recusa | igual: é o lançamento (dona) |
| Parâmetros pedagógicos | sem contrato (decisão 4 do Passo 3) | igual |

## O que foi feito

### O problema

Com o Multiplayer no projeto, a loja troca o motor (tira um, põe outro). O registro guardado no
formato 3 (`project.multiplayer`, a cópia da última compilação) ficava com o motor antigo e com
partes que só existem nele (a aventura do Jogo 2D Avançado, o mapa e a água do Mundo 3D), e
`multiplayerConfiguration` trocava o motor em silêncio, mantendo essa cópia. Nada dizia que ids
vieram de onde, e não havia volta.

### A troca (`packages/studio/src/core/multiplayerEngineSwitch.ts`)

`planMultiplayerEngineSwitch(project)` leva o registro ao motor instalado. É pura, carregada sob
demanda (como `multiplayerProject.ts`) e não toca no código da criança. A ação do store
`switchMultiplayerEngine()` grava o resultado (ou devolve a frase da recusa, sem mudar nada).

- **Pares:** mesma linguagem e mesma dimensão. Jogo 2D ↔ Jogo 2D Avançado; Jogo 3D, Jogo 3D
  Avançado e Mundo 3D; Turtle, Pygame Zero, pygame-ce e Raylib 2D. O Raylib 3D não tem par.
  Só a versão do mesmo motor mudar também é uma troca: nada sai e os nomes do próprio motor ficam.
- **Mapa explícito (registro versão 2, `engineSwitch`):** `from`, `to`, `ids` (cada id da cópia
  anterior para o MESMO id: peças, objetos, ações, valores compartilhados, objetivos, fases, equipes,
  formas de colisão e as quatro vagas) e `removed` (o que era do motor antigo: `aventura-`/`map-` no
  Jogo 2D Avançado; `terreno-`/`map-`/`agua-` no Mundo 3D). Havendo algo removido (ou campo de água
  nas peças), a cópia das regras sai, porque era daquele motor; a próxima conferência faz a do motor
  novo. Sem nada removido, a cópia fica com o mesmo hash. O manifesto sempre sai (descrevia o motor
  antigo).
- **Recusas** (todas terminam em "Nada mudou."):
  - dimensão diferente: "As regras da partida deste jogo são 2D, na configuração da partida em 🧩 Meus
    moldes, e o Jogo 3D é 3D. Escolha o Jogo 2D ou Jogo 2D Avançado, ou mude a configuração da
    partida para 3D e confira as regras de novo.";
  - um nome da criança que o motor novo guarda para si: "A peça "aventura-bau", nas regras da partida
    em 🧩 Meus moldes, usa um nome que o Jogo 2D Avançado guarda para a aventura. Troque esse nome nas
    regras e confira as regras de novo.";
  - outra linguagem, sem o Multiplayer, dois motores ou nenhum motor (o Pro sem motor declarado
    segue como está: o motor dele é a cópia na pasta).
- **Desfazer:** `engineSwitch.previous` é a cópia exata do registro anterior. Pôr o motor anterior de
  volta devolve essa cópia (com o manifesto). Um passo só: o anterior guardado nunca guarda o dele.
- **Conferência na leitura** (`assertMultiplayerRecord`): o mapa cobre exatamente os ids da cópia
  anterior (pares + removidos) e os da cópia atual, sem renomear (o mapa da versão 1 é identidade);
  a cópia atual tem a dimensão do motor novo; o anterior passa pelas mesmas conferências (hash,
  manifesto, dimensão). Dado adulterado é recusado e o original fica igual.
- `multiplayerConfiguration` recusa trocar o motor ("Para trocar o motor, troque a extensão do motor
  e leve o Multiplayer junto. Nada mudou."). Uma configuração nova ou uma compilação nova gravam a
  versão 1 e encerram a troca.

### Core (`packages/core/src/studio/project-multiplayer*.ts`)

- `StudioProjectMultiplayerSchema`: união discriminada pela versão. A versão 1 é a de antes, sem
  mudança de campo nem de mensagem. A versão 2 acrescenta `engineSwitch`.
- `studioProjectMultiplayerIssue`: aceita as versões 1 e 2 do registro, confere a versão do mapa e,
  dentro de `engineSwitch.previous`, as mesmas partes (manifesto, regras, compilador).
- O registro sem troca não muda: os testes de impressão do conteúdo seguem com o mesmo valor.

### O jogo individual e os projetos antigos

Nenhum leitor de projeto sem Multiplayer mudou de caminho; os testes de projetos antigos e do
registro existente passam sem mudança de expectativa, exceto o "registro mais novo" dos testes
antigos, que era `version: 2` e passou a ser `version: 3` (a 2 agora existe).

## Decisões tomadas pela recomendação

1. **O registro acompanha a loja; a loja continua dona do motor.** A troca não remove nem converte
   blocos do motor antigo: os blocos de motores diferentes não têm par (o Jogo 2D e o Jogo 2D
   Avançado têm conjuntos de blocos distintos), e a loja já avisa "X blocos em uso" antes de tirar um
   motor. O MP-31 cuida da camada do Multiplayer, que é a mesma nos motores pareados.
2. **Mapa de identidade na versão 1.** Nenhum par de motores precisa renomear ids (as regras vêm do
   mesmo código). Um mapa que renomeie exigiria uma versão nova do mapa e a migração do código; a
   leitura recusa um par renomeado.
3. **Registro versão 2 só para a troca.** Um campo opcional na versão 1 faria um leitor antigo ler o
   registro como dado inválido; com a versão 2, ele lê como formato futuro ("atualize a página") e
   preserva os bytes.
4. **Sem tela nova.** Nenhuma tela grava o registro hoje (MP-31 parte local); a ação do store fica
   pronta para a tela de configuração do Multiplayer (MP-44), como a conversão para o formato 3.
5. **Hashes na publicação:** ficam com o lançamento da publicação (dona), como o Passo 3 registrou.

## Provas

Testes que falharam antes e passam depois, um arquivo por vez (sandbox desligado):

| Arquivo | Antes | Depois |
| --- | --- | --- |
| `packages/core/tests/studio-project-multiplayer.test.ts` | 7 passam, 2 falham (v2 recusada; versão 2 lida como futura) | 9 passam |
| `packages/studio/src/core/multiplayer-engine-switch.test.ts` | falha (módulo da troca ausente); o caso "só a versão muda" falhou sem a correção de `908308e536` (10 passam, 1 falha) | 11 passam |
| `packages/studio/src/state/multiplayerEngineSwitchFlows.test.ts` | não executado antes: escrito junto com a ação do store, que não existia (`switchMultiplayerEngine`) | 3 passam |

Na suíte inteira do Estúdio (um processo para todos os arquivos), a primeira execução completa do CI
(ref `-b`) reprovou o `ci-estudio`: o teste novo dos fluxos deixava os projetos da fixture abertos nos
stores, e o arquivo seguinte (`multiplayerProjectFlows.test.ts`) tinha o restauro da nuvem recusado
("Snapshot recusado: o projeto está aberto no editor."). Reproduzido aqui rodando os dois arquivos
juntos; corrigido fechando cada store depois do teste (`unloadProject`); os dois juntos: 23 passam.

Regressões, um arquivo por vez, antes e depois do merge da staging:

- registro e fluxos do Multiplayer: `src/core/multiplayer-project.test.ts` (19),
  `src/state/multiplayerProjectFlows.test.ts` (20; uma execução logo depois do merge terminou com
  "1 error" entre testes, sem falha de asserção, e as três seguintes passaram inteiras: fica com o CI),
  `src/project-migrations/multiplayer.test.ts` (10);
- projetos antigos (cursos gravados): `src/project-migrations/realCorpusMigration.test.ts` (3),
  `src/project-migrations/migration.test.ts` (15), `src/state/projectValidation.test.ts` (12);
- Core: `tests/studio-project-document.test.ts` (16), `tests/studio-content-fingerprint-v2.test.ts`
  (5, a impressão do conteúdo sem registro igual), `src/studio/classic-shell.test.ts` (18).

Gerados: `bun run --cwd packages/studio-runtime gen:validation-profile` (o esquema do documento entra nos
contratos Python do runtime: `python-playtest`, `python-sdk-curation`, `python-source-analysis` e a
impressão do perfil); `check:validation-profile` verde depois do merge. O leitor das versões do registro
também entra nos carregadores da cena 3D: `generate-scene3d-runtime.ts` regenerado (`4c105e10cc`; a primeira
execução do CI, na ref `-a`, reprovou o `typecheck-0` por isso) e, por ele, o contrato dos cenários do
Pro no perfil do studio-runtime (`scene3d-pro.generated.mjs`, `gen:validation-profile` de novo, no commit
deste recibo). Conferidos sem mudança:
`check:multiplayer-bootstrap`, `check:pro-engine-copies`, `check:pinta-region-runtime`,
`check:multiplayer-examples` e o `check:region-phaser` do Pinta. O SDK do Multiplayer
(`multiplayer-client`) não usa o registro do documento, então o manifesto MP-53 não muda; motores,
adaptadores e bootstraps também não mudaram.

Tipos: os arquivos novos e mexidos (troca, registro, store e os quatro testes do Estúdio; o esquema e
o teste do Core) conferidos isoladamente com o `tsc` de cada pacote, sem erro; o `typecheck` completo
roda no CI. Biome limpo nos arquivos mexidos.

Comandos (sandbox desligado, um por vez):

```bash
cd packages/core && bun test tests/studio-project-multiplayer.test.ts
cd packages/studio && bun test src/core/multiplayer-engine-switch.test.ts
cd packages/studio && bun test src/state/multiplayerEngineSwitchFlows.test.ts
bun run --cwd packages/studio-runtime check:validation-profile
```

CI completo (`ci.yml`) na ponta da branch, numa ref `qa/multiplayer-mp31-20261226-*`; o número da
execução fica no relatório da entrega.
