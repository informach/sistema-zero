# Cena Viva: implantação (C1 a C7)

Proposta aprovada pela Helena em 06/12/2026: "Cena Viva: blocos com imagem para a faixa Faísca"
(canvas `https://claude.ai/artifact/NAe8P2buBVDCuRRmHsgyMs`). A proposta manda; cada tela segue a
prancha. Base pedagógica: Guia de Perfis Pedagógicos (06/12/2026), perfis Faísca e Explorador.
O protótipo que deu origem às fotos do canvas foi feito no Blockly real do Estúdio; as definições
dos 23 blocos e as figuras saem dele (`proto2.mjs` e `icones.mjs`, da sessão do canvas).

Worktree `D:/sz-cena-viva-20261207`, branch temporária `feat/cena-viva-20261207`, base staging
local `d997e2f89f`. Entrega por `merge --ff-only` na staging local, sem push, PR ou produção.

## Andamento

| Lote | O quê | Estado |
|---|---|---|
| C1 | Base do Estúdio: chapéus de extensão que se repetem, menu com imagem no catálogo, campo de ator | feito e revisado (correções da revisão aplicadas) |
| C2 | Extensão `cena-viva`: manifesto, catálogo, blocos, gavetas, codec, IR, exemplos, IA, registros | feito, em revisão |
| C3 | Palco 2D (`SZCenaViva` compondo o Jogo 2D) | em andamento |
| C4 | Editor para quem ainda não lê (modo Faísca) | a fazer |
| C5 | Falas gravadas, a parte do Estúdio | a fazer |
| C6 | Palco 3D | a fazer |
| C7 | Exemplos das 8 aulas e manifestos dos 7 cursos (rascunho no admin) | a fazer |
| C7b | Ligação com a plataforma | espera a frente "trilhas por faixa" |

## Desenho

### Raízes: os "Quando" são chapéus de extensão (C1)

- `blockly/extensionAreaSet.ts` tem dois jeitos de uma extensão ter raízes:
  - `areas`: o Jogo de Treino, uma de cada, em Áreas do projeto;
  - `hats`: a Cena Viva, quantos a criança quiser, com os comandos encaixados embaixo
    (`nextStatement`) e campos no chapéu ("quem faz", a cena).
- `collectExtensionRoots` (bloco → IR) junta todos os chapéus, na ordem de leitura do canvas, num
  statement da seção `start`. `extensionAreaChildren` + `extensionHatBlocks.ts` fazem o inverso.
  As pilhas voltam em fileiras de duas, sem trocar a ordem de leitura do `getTopBlocks(true)`.
- Os chapéus se chamam `sz_frame_cv_<evento>`. Assim a conferência de estrutura do core
  (`project-structure.ts`) conta os blocos de baixo nos objetivos das aulas, sem mudar o core.
- Só as áreas são únicas, ficam em Áreas do projeto e não se copiam
  (`EXTENSION_SINGLE_AREA_FRAME_TYPES`). Os chapéus nunca são rascunho, moram na paleta da extensão
  e se copiam como qualquer pilha. A paleta com chapéus dispensa o piso Ao iniciar.
- Os dados do palco (quem está em cena, onde cada um começa, as cenas e o palco 2D ou 3D) ficam
  fora dos blocos, num serializador oficial do Blockly (`HatExtensionAreaSet.data`), e viajam na IR
  junto com os chapéus.

### A extensão (C2)

- `official-extensions/cena-viva/`: `catalog.ts` é a fonte única dos 23 blocos (figuras, escolhas,
  palavras do Explorador, dica e voz), `icons.ts` traz as figuras do protótipo fotografado e
  `art.ts` traz as artes prontas do palco da prancha P1 (gato, peixe, estrela e lâmpada; praia,
  floresta e noite).
- IR em dois nós: `cv:scene` (o palco e os programas) e `cv:command` (com corpo só no Repetir).
  Código: `SZCenaViva.cena({ palco, inicio, elenco, roteiros: [{ quando, quem, com, fazer:
  function (eu) { eu.andar("direita", 2); … } }] })`. Fora de um programa, `eu.andar()` é um
  método qualquer (a Ponte não liga a extensão por engano).
- Palco: 6 casas por 4, nos dois palcos. Quem os blocos citam entra em cena numa casa livre
  (`stage.ts`, determinístico). A luz é da cena (acesa ou apagada); "Quando acender" dispara na
  passagem de apagada para acesa.
- Motor da linguagem (`runtimeEngine.ts`): grava o programa de cada chapéu e roda um passo de cada
  vez; o desenho é de um palco que se apresenta por `SZCenaViva.usarPalco` (2D no C3, 3D no C6).
  Começa sozinho (a conferência por execução roda sem mudar o Worker).
- Em construção: `catalogVisibility: 'unlisted'` e o id em `STUDIO_UNRELEASED_EXTENSION_IDS` (o
  projeto não vai ao Mural nem vira modelo de aula até o lançamento, depois do teste com crianças
  que a proposta pede).
- As falas gravadas são sons do projeto chamados `fala-<n>` (o gravador do C5).

### O palco 2D (C3)

- `runtime.ts` compõe o Jogo 2D inteiro (imagens, laço de quadros, notas e efeitos), a linguagem e
  o palco 2D (`runtimeStage2D.ts`), que se apresenta por `SZCenaViva.usarPalco`. Catraca de
  tamanho no teste do motor (a camada da Cena Viva tem cerca de 35 mil caracteres).
- A tela segue a prancha P1: Rodar e Parar grandes, o placar de três estrelas, as casas tracejadas
  (6 × 4 sobre 1180 × 600), a fileira de personagens com o escolhido em amarelo e o + do Pinta, e a
  fileira de cenas. Parado, a criança arrasta um personagem para a casa onde ele começa.
- Pedidos ao Estúdio pelo aviso `__szCenaVivaReport` (prévia → `PreviewIframe` → `uiStore` →
  `BlocklyPanel`): a casa, o escolhido, a cena do começo e "trazer do Pinta" (a janela dos materiais
  abre já com o diálogo do Pinta). A mensagem é validada nas três pontas e cercada pelo projeto.
- Arrumar o palco não roda o programa: o documento que nasce de uma arrumação traz a dica
  `CENA_VIVA_HOLD_HINT` e abre parado; o Rodar (do Estúdio ou do palco) roda.
- O "Quando juntar" e o placar contam até 3 estrelas, como a prancha.

### Campos

- `field_actor_picker` (`FieldActorPicker`): quem faz, só pela miniatura. As opções vêm de uma
  fonte registrada pela extensão (`actorPickerSources.ts`). Um valor fora do elenco é preservado e
  aparece com a figura de "quem?".
- Menu com imagem: o `field_dropdown` do Blockly com `{ src, alt }`. O catálogo do servidor
  (admin e Zappy) lê o texto alternativo como rótulo. Um bloco só de figura usa a dica como rótulo.

## Achados do mapeamento (para os próximos lotes)

- O motor 2D se compõe pelo molde do `map-2d/bootstrap.ts`: injetar no `gameTwoDRuntimeSource`
  (não compactado) por marcadores, com `.replace(…, () => texto)`, e compactar no fim.
- Não existe canal do palco para o Estúdio. Mover um personagem, escolher quem faz e o "+ Trazer do
  Pinta" pedem uma mensagem nova, validada nas três pontas (`inputBridge`, `preview/types.ts`,
  `PreviewIframe`). O código do aluno pode forjar a mensagem: tratar como entrada não confiável.
- "Parar" troca o documento por uma página em branco; asset novo só aparece com documento novo.
- O "Trazer do Pinta" é estado local do `AssetsPanel`: precisa de uma intenção na `uiStore`.
- `snapRadius` é global no Blockly: aplicar e restaurar no modo Faísca.
- A paleta se refaz a cada tipo novo de bloco (`currentBlockTypesKey`): no modo Faísca, a
  paleta não pode depender disso.
- O gravador do member-shell transcreve e não guarda áudio; o Estúdio terá um gravador próprio
  que salva um asset `audio` (`addAsset`), só com `recordedSpeechAllowed`.
- Não há sons de palma, sino ou bicho no Jogo 2D: a Cena Viva traz os seus, sintetizados.
- O Jogo 3D não exporta a grade nem a câmera; o palco 3D é próprio, com o carregador de modelos
  compartilhado (`withThreeModelsRuntime`) e o three por importmap. A espera dos modelos na
  conferência (`check-models-ready.mjs`) olha `window.SZGame3D`: ajustar muda o
  `validation-profile` (gerar com Bun 1.3.11).
- `requiredRuntimeExtensions` liga o `game-2d` por qualquer `g2d:` ou `SZGame2D.*`: a Cena Viva usa
  só `cv:` e `SZCenaViva.*`.

## Pendências registradas

- C7: a conferência de autoria dos objetivos (`projectCheckAuthoring.ts`) só percorre as áreas do
  núcleo por encaixes; precisa chegar embaixo dos chapéus (catálogo do servidor com a conexão
  `next` do chapéu) para os objetivos das aulas da Cena Viva publicarem.

## O que a prancha pede e não dá para fazer igual

Registrado aqui e avisado à Helena no fim de cada lote.

- **Cara (feliz, triste, bravo, surpreso):** o desenho do Pinta não muda de expressão sozinho. A
  cara aparece num balão roxo com a figura da expressão, ao lado do personagem.
- **Sons palma, sino e bicho:** o Jogo 2D não tem esses sons; saem dos efeitos sintetizados dele
  (palma = batida, sino = brilho, bicho = dois tons), sem arquivo.
- **Desenho 2:** nas artes prontas há um segundo desenho quase igual (o gato pisca, o peixe vira a
  cauda, a estrela gira, a lâmpada brilha); num desenho do Pinta vale o segundo quadro da folha.
- **Luz:** é da cena (apagada escurece o palco); "Quando acender" dispara na passagem de apagada
  para acesa.
- **Em construção:** a extensão fica `unlisted` até o lançamento (passo 6 da proposta, o teste com
  crianças); não é escolha da prancha, é a trava que já existe para extensões novas.

## Provas

- Local: só Biome nos arquivos mexidos e um arquivo de teste por vez.
- CI do GitHub: branch temporária `qa/cena-viva-20261207`,
  `gh workflow run ci.yml --ref <branch> -f services=auto`, apagada no fim.
