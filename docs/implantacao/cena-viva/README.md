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
| C2 | Extensão `cena-viva`: manifesto, catálogo, blocos, gavetas, codec, IR, exemplos, IA, registros | feito e revisado |
| C3 | Palco 2D (`SZCenaViva` compondo o Jogo 2D) | feito e revisado |
| C4 | Editor para quem ainda não lê (modo Faísca) e palavras do Explorador | feito e revisado |
| C5 | Falas gravadas, a parte do Estúdio | feito e revisado |
| C6 | Palco 3D | feito e revisado |
| C7 | Exemplos das 8 aulas e manifestos dos 7 cursos (rascunho no admin) | feito: os 7 cursos (itens 2 a 8) em `docs/aulas-interativas/faisca/criacao-de-jogos/`; o item 1 é o curso do Pinta que já existe |
| C7b-a | Ligação com a plataforma: Faísca e Explorador começam na Cena Viva, editor da faixa, nova criação com o palco, extensão liberada | feito (07/12/2026, frente "trilhas por faixa"); ver "C7b-a" abaixo |
| C7b-b | Os 7 cursos na trilha Criação de Jogos · Faísca, a Ponte sem o `auto`, `check-models-ready` da mesa 3D | feito (07/12/2026, frente "trilhas por faixa"); ver "C7b-b" abaixo. Fica por ambiente: rodar a marcação e a trilha no staging e, depois da promoção, em produção |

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
- ~~Em construção: `catalogVisibility: 'unlisted'` e o id em `STUDIO_UNRELEASED_EXTENSION_IDS`.~~
  Liberada no C7b-a (07/12/2026), com a trava da voz gravada no lugar: o projeto vai ao Mural e ao
  mural da escola, é remixado e vira modelo de aula. O teste com crianças da proposta (passo 6)
  fica com a equipe antes da promoção à produção.
- As falas gravadas são sons do projeto com a marca `capture: 'microphone'`, posta pelo gravador
  do C5. Desde a revisão de 07/12/2026 (cfcf123a86), só a marca conta como voz da criança; o nome
  (`fala-<n>`) é só o nome do som e não identifica nada.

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

### O editor da faixa Faísca e as palavras (C4)

- `features.faisca` e `features.blockWords` (`studio/config.ts`) são fixados na injeção do editor:
  o host remonta o Estúdio ao trocar a faixa. A raiz ganha `data-sz-faisca`.
- Modo Faísca: só as 6 gavetas da Cena Viva, com ícone (`faiscaToolbox`); sem Pesquisar, Áreas
  do projeto, Mais blocos, barra de baixo, Ponte, Zappy e menu ⋯; Desfazer sempre à vista; aviso
  do tablet em pé (`FaiscaTabletNotice`).
- `attachFaiscaEditor` (`components/blocks/faiscaEditor.ts`): raio de encaixe 48 (global no
  Blockly, contado por editor aberto), segurar para ouvir (`blockly/holdToHear.ts`: 600 ms, a voz
  do aparelho; cancela o gesto e o menu de texto do toque longo) e tocar para pôr
  (`blockly/tapToAdd.ts`, a "alternativa ao arrastar" do guia).
- Palavras do Explorador (`blocklyWords.ts`): a palavra ao lado da figura, trocando com a escolha.

### Falas gravadas, a parte do Estúdio (C5)

- Prop `recordedSpeechAllowed` (a escolha dos pais, guardada pela plataforma; vem desligada). Sem
  ela, nem gravador nem o bloco "falar" nas paletas.
- Com ela, o menu do "falar" oferece "gravar uma fala": uma opção-ação do campo de ator, que só
  dispara pela escolha no menu e nunca fica no bloco. O gravador (`SpeechRecorderDialog`,
  MediaRecorder, até 15 s) guarda o som pelo `addAsset` com a marca `capture: 'microphone'`
  (`NewAssetInput.capture`), e é a marca que identifica a voz da criança nas travas. O nome
  `fala-<n>` é só o nome que o gravador dá; um som com esse nome enviado do computador é um som
  qualquer. A voz não é transcrita; fica no projeto e vai com ele (nuvem, export, quem acompanha).
  No codec e na IR, o bloco "falar" aceita só nomes `fala-<n>` (a opção "gravar uma fala" não
  entra por código).
- Permissão `microphone` no manifesto: abrir projeto a aceita (`projectValidation.ts`, permissão
  do editor com consentimento próprio); a prévia nunca recebe o microfone.

### O palco 3D (C6)

- O palco é uma casca comum (`runtimeStage.ts`: barra, placar, fileiras, arrastar, som, o palco
  para o motor) com uma vista injetada: `runtimeView2D.ts` (canvas do Jogo 2D) ou
  `runtimeView3D.ts` (three).
- A mesa (prancha P2): as mesmas casas 6 × 4, câmera ortográfica fixa (isométrica, sem girar nem
  aproximar), figuras em pé de frente para a câmera, peças do Molda pelo carregador compartilhado
  (`createSzModels`, com um cubo no lugar enquanto a peça chega ou se ela falhar), a moldura
  amarela do escolhido parado e o + "Trazer do Molda". Como na prancha, a mesa não tem a fileira de
  cenas (a cena muda pelos blocos). Sem WebGL, um aviso para o adulto no lugar do palco.
- Variante `'3d'` do motor (`variant.ts`, lida do `palco: "3d"` do código): script de módulo com o
  `import` do three. O registro das extensões ganhou `esmImportsByVariant`: só essa variante pede o
  importmap, em todos os caminhos (prévia, capa, player, export); o palco 2D segue script clássico.
- Quem escolhe o palco é o projeto (os dados do palco); a nova criação com a escolha "Na mesa 3D"
  é da plataforma (feita no C7b-a, ver abaixo).

### Objetivos das aulas (pendência do C7, feita)

- A conferência de autoria (`projectCheckAuthoring.ts`) aceita um bloco alcançável embaixo de um
  chapéu de extensão (o catálogo do servidor informa o encaixe de baixo, `connections.next`), para
  objetivo sem área, como o core já conta.

### Os cursos da trilha (C7)

- `docs/aulas-interativas/faisca/criacao-de-jogos/<curso>/` (a pasta `faisca/` é do posto antigo da Jornada),
  gerados por `docs/aulas-interativas-tecnico/qa/gerar-faixa-faisca-cena-viva.ts` a partir de
  `faixa-faisca-cena-viva.ts`. Cada curso tem uma aula: Conheça o jogo (vídeo planejado, recado do
  Zappy, jogo pronto) e Monte o seu (vídeo planejado, recado, Estúdio com projeto inicial,
  gabarito, objetivos de estrutura e envio).
- O teste `faixa-faisca-cena-viva.test.ts` confere o manifesto, o tamanho da importação, a autoria
  de cada objetivo, o inicial que não cumpre, o gabarito que cumpre e os arquivos iguais ao gerado.
- Os cursos ficam fora de `CURSOS_POR_PREFIXO` (os validadores de roteiro e de voz são para cursos
  com roteiro gravado); entram lá quando a equipe escrever os roteiros.
- A trilha e as marcações de cada curso (C7b-b): `docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json`,
  do mesmo gerador (ver "C7b-b" abaixo).
- Fica com a equipe: gravar e narrar os vídeos, as capas, o Passo a passo em PDF, a decisão sobre
  experiência e quiz sem leitura na faixa Faísca, e o ensaio com crianças.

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
  conferência (`check-models-ready.mjs`) olhava só `window.SZGame3D` (ajustado no C7b-b; muda o
  `validation-profile`, gerar com Bun 1.3.11).
- `requiredRuntimeExtensions` liga o `game-2d` por qualquer `g2d:` ou `SZGame2D.*`: a Cena Viva usa
  só `cv:` e `SZCenaViva.*`.

## Pendências registradas

- ~~**Antes de lançar:** a voz da criança não pode ir a público sem trava.~~ **Feito (07/12/2026,
  decisão da Helena: o servidor recusa tornar público).** Ver "A trava da voz gravada" abaixo. A
  extensão continua em `STUDIO_UNRELEASED_EXTENSION_IDS` até o teste com crianças (C7b); a
  importação dos cursos como rascunho funciona, e publicar a aula e abrir o ponto de partida no
  player esperam essa liberação. **Liberada no C7b-a (07/12/2026).**
- ~~**Faixa Faísca só no modo Blocos:** o host passa `allowedModes: ['blocks']` e a nova criação
  nasce em Blocos.~~ **Feito no C7b-a** (Estúdio livre e aula).
- ~~**Ida e volta pela Ponte:** o código não guarda quem entrou sozinho no palco (`auto`); depois de
  editar na Ponte, todo o elenco vira escolha da criança.~~ **Feito no C7b-b:** o código guarda
  `auto: true` e a Ponte relê.

- Conferir em tablet de verdade (passo 6 da proposta): a primeira fala do "segurar para ouvir"
  (o Chrome do Android e o iOS podem recusar a voz antes do primeiro gesto completo), o tamanho
  dos alvos e o aviso do tablet em pé.
- ~~A conferência por execução (`studio-runtime/runtime/check-models-ready.mjs`) só espera os
  modelos quando há `window.SZGame3D`: um objetivo que rode a mesa 3D com peça do Molda pode
  conferir antes de a peça chegar.~~ **Feito no C7b-b:** espera também a mesa 3D da Cena Viva.
- ~~Com o modo Faísca e sem a Cena Viva instalada, sai a paleta comum sem o menu ⋯.~~ A
  plataforma liga o modo Faísca só num projeto da Cena Viva (C7b-a).

## C7b-a: a ligação com a plataforma (07/12/2026)

Feito na frente "trilhas por faixa" (worktree `D:/sz-trilhas-faixas-20261207`), sem migration.

- **Quem começa na Cena Viva:** a faixa efetiva Faísca ou Explorador (`tools.band` do
  `/gamification/me`), com a Cena Viva liberada. A regra de liberar não mudou: **a lista de blocos
  decide a extensão** (regra da Helena), então a Cena Viva vem com os blocos `sz_cv_*` ganhos nos
  cursos (os 7 cursos da trilha, C7b-b). A política padrão da faixa já tem o `studio` na Faísca
  (`AGE_BAND_DEFAULT_CAPABILITIES`): o Estúdio livre abre assim que a criança tem um bloco ganho.
- **Onde se liga:** `studioTierFromTools` (member-shell, a fonte única do tier do Estúdio livre):
  `initialExtensions: ['cena-viva']` e `cenaViva: 'faisca' | 'explorador'`. A regra da faixa e do
  editor está em `member-shell/lib/cena-viva-band.ts`.
- **Editor da Faísca:** `features.faisca` + `allowedModes: ['blocks']` só num projeto que declara a
  Cena Viva (um jogo antigo da criança abre no editor de sempre, com os modos que ela já tem). O
  Estúdio desliga o passeio de primeiros passos no modo Faísca (é todo em texto). **Explorador:**
  `features.blockWords` (a palavra ao lado da figura).
- **Na aula também:** o Kids passa `cenaViva` ao player da aula pela mesma faixa
  (`LessonPlayerContextValue.cenaViva`), e o bloco Estúdio aplica a mesma regra ao projeto aberto.
- **Nova criação:** no Estúdio livre, "Novo projeto" (cabeçalho e cartão) abre a escolha do palco
  (`CenaVivaStartDialog`): "No palco" ou "Na mesa 3D", pela figura (as artes prontas: o gato na
  praia; a mesa 6 × 4 com o gato em pé) e com "Ouvir" (a voz do aparelho); na Faísca a pergunta é
  dita ao abrir e não há texto de dica. O jogo nasce em Blocos, com a Cena Viva, o palco nos dados
  (`szCenaViva.palco`) e o gato em cena e escolhido (`cena-viva/starter.ts`). O Explorador tem
  também "Outro jogo" (a janela de sempre). O "Nova criação" do Criar do Kids leva ao Estúdio, onde
  a escolha acontece.
- **Liberada:** fora de `STUDIO_UNRELEASED_EXTENSION_IDS` e sem `unlisted` (a paridade entre os
  dois exige os dois juntos). Efeitos: o projeto da Cena Viva sem voz gravada vai ao Mural e ao mural
  da escola, é remixado (`studioRemixCovered`), vira modelo e exemplo de aula, e os cursos da Faísca
  abrem no player; a Cena Viva aparece na loja para quem ganhou os blocos (qualquer faixa, nunca
  como inicial do Construtor em diante; sem decisão no README sobre a loja, ficou a regra dos
  blocos). Os testes de recusa por extensão em construção usam o Multiplayer; só o teste do core
  citava a Cena Viva e foi ajustado.
- **Ordem do deploy (obrigatória):** o Worker do studio-runtime (perfil de validação novo,
  `validation-profile.json`, `bun run deploy:staging` no pacote), o members, o hub e os apps com o
  member-shell (Kids, Família, Escola, Admin) sobem ANTES de alguém criar um projeto da Cena Viva
  pela nova criação: o servidor antigo recusa a marca `capture` do som (campo desconhecido) e ainda
  trata a Cena Viva como em construção (o hub antigo recusaria o metadado com `cena-viva` no Mural;
  o members antigo, o modelo da aula e o mural da escola).
- **Fica para o C7b-b:** os 7 cursos na trilha (é deles que vêm os blocos), a Ponte sem o `auto`,
  o `check-models-ready` da mesa 3D. Fica com a equipe: o teste com crianças (passo 6 da proposta) e
  o tablet de verdade.

## C7b-b: os cursos na trilha, a Ponte com o `auto` e a espera da mesa 3D (07/12/2026)

> **Antes de qualquer promoção à produção:** a liberação da Cena Viva está no código (C7b-a), mas
> o teste com crianças da faixa Faísca e a conferência num tablet de verdade (passo 6 da proposta)
> ficam com a equipe e vêm antes. A promoção à produção é decisão da Helena.

Feito na frente "trilhas por faixa" (worktree `D:/sz-trilhas-faixas-20261207`), sem migration.

### Os 7 cursos na trilha Criação de Jogos · Faísca

- **O manifesto não leva marcações:** ele é de uma aula (`isLearningManifest`, versão 5), e o
  importador do Admin não tem campo de curso nem de trilha. Nenhum campo foi inventado. As
  marcações do curso (faixa, área, BNCC, competências) e a trilha são dados de cada ambiente
  (`course_curriculum_refs`, `course_socio_skills`, `editorial_tracks`/`editorial_track_items`), e
  a cópia para o adulto e a promoção não os levam (lote T5).
- **A fonte no repositório:** cada curso de `faixa-faisca-cena-viva.ts` ganhou `bncc` e
  `competencias`. O gerador escreve `docs/aulas-interativas/faisca/criacao-de-jogos/trilha.json`: público
  Kids, faixa `faisca`, área `criacao-de-jogos`, nome, frase, metas e os 7 cursos na ordem dos
  itens 2 a 8. A tabela de cada `README.md` e as notas de cada `modulos.md` repetem as marcações para
  quem marca à mão.
- **A BNCC de cada curso** sai das "Referências relacionadas" do perfil Faísca no Guia de Perfis
  Pedagógicos (Computação e Matemática) e todo código existe no catálogo (`@sistemazero/core/bncc`;
  o teste reprova código fora dele e confere que os códigos da referência da proposta estão nas
  marcações). Os EF01 são a "aproximação com o 1º ano" que o guia cita: ficam no curso, mas não
  contam na cobertura da faixa (só o EI03 conta). Onde a proposta só dizia o componente:
  "Matemática: contagem" (curso 7) virou EI03ET07; "relação espacial: perto, longe, em cima"
  (curso 8) virou EF01MA12.

  | Curso | BNCC | Competências |
  |---|---|---|
  | Oi, Gato! | EI03CO02, EF01CO02 | Rever uma decisão |
  | Toca que eu pulo | EI03CO08, EI03CO09 | Reconhecer o que sente |
  | O caminho da estrela | EI03CO04, EI03CO05, EF01CO03 | Persistir diante do erro, Rever uma decisão |
  | De novo, de novo! | EI03CO01 | Persistir diante do erro |
  | Acende e apaga | EI03CO06, EI03CO07 | Rever uma decisão |
  | Pega três estrelas! | EI03CO04, EI03ET07 | Esperar a vez e combinar regras, Persistir diante do erro |
  | Meu jogo na mesa 3D | EI03CO04, EF01MA12 | Rever uma decisão |

- **As competências** são uma proposta tirada do que o guia descreve no perfil Faísca (o comentário
  de cada curso cita o trecho). A equipe pedagógica confere no painel do curso.
- **Script idempotente** `scripts/cursos/trilha-por-faixa.ts` (`inspecionar`, `marcar`, `trilha`),
  pelo `railway ssh` no `members`, como os outros scripts de `scripts/cursos/`. Ele marca os cursos
  já importados e cria a trilha em rascunho, ou põe os cursos nela, na ordem. O planejamento é puro e
  testado (`scripts/cursos/lib/trilha-por-faixa.ts`); a trilha não é publicada pelo script. Uma
  trilha já publicada não muda: o PATCH só de itens a mantém no ar e as crianças veriam na hora. Só
  com `--trilha-publicada`, que mostra os itens de antes e de depois (o remoto confere de novo).
- **Passo a passo** (importar, marcar, publicar, pôr na trilha na ordem; também à mão no Admin):
  `docs/operations/cursos-passo-a-passo.md`, "Faixa, marcações e trilha por faixa".
- O item 1 da proposta, "Meu primeiro desenho no Pinta" (`jornada-faisca-extra-2`), é outro curso:
  entra na trilha à mão, antes dos 7, depois de receber a faixa Faísca. O script deixa no lugar os
  itens que não são do arquivo.
- Testes: `docs/aulas-interativas-tecnico/qa/faixa-faisca-cena-viva.test.ts` (a trilha e o
  arquivo igual ao gerado) e `scripts/cursos/lib/trilha-por-faixa.test.ts`.

### A Ponte guarda quem entrou sozinho (`auto`)

- A marca `auto` passou a viajar na IR (`cv:scene.stage.elenco`, com o esquema de `ir.ts`) e no
  código: `{ quem: "pronta:peixe", coluna: 1, linha: 2, auto: true }`. O parser relê só
  `auto: true` (outra forma deixa a cena como código avançado). Depois de editar na Ponte, quem
  entrou sozinho continua saindo da cena quando sai dos blocos, e quem a criança pôs no palco fica.
- O motor ignora a chave. Código antigo sem a marca entra como antes (a casa vira escolha). Os
  arquivos dos 7 cursos não mudaram: o elenco deles é todo posto (sem `auto`).
- Teste de ida e volta (blocos → código → IR → blocos, e o peixe que sai da cena):
  `cena-viva/__tests__/codec.test.ts`.

### A conferência espera as peças da mesa 3D

- `check-models-ready.mjs` espera os modelos quando há `window.SZGame3D` **ou** a mesa 3D da Cena
  Viva (`SZCenaViva.__palco === '3d'`, posto pela casca do palco quando a vista 3D se apresenta).
  A régua é a mesma (até 15 s, pendências em zero, janela de 2 s com quadros abaixo de 400 ms); o
  palco 2D e as outras extensões não mudam. A vista 3D já contava as peças em
  `__szModelosPendentes`.
- Muda o perfil de validação do studio-runtime: regenerar com Bun 1.3.11 e subir o Worker antes
  dos serviços (`bun run deploy:staging` no pacote).
- Teste: `packages/studio-runtime/tests/check-models-ready.test.mjs`.

## A trava da voz gravada (proteção do menor, 07/12/2026)

Decisão da Helena: o servidor recusa tornar público um projeto com fala gravada pela criança, com
uma frase clara. Envio à professora da turma, galeria da aula e oficina ao vivo seguem (não são
públicos).

- **Marca de origem:** o gravador põe `capture: 'microphone'` no som (`NewAssetInput.capture`); o
  saneador preserva só em som e renomear leva a marca junto.
- **Regra única no core:** `studioProjectHasRecordedVoice` (`core/studio/recorded-voice.ts`): som
  com a marca. Só a marca conta (revisão de 07/12): o nome `fala-<n>` dava falso positivo num som
  enviado do computador, e o gravador nunca apareceu numa tela sem a marca. Código
  `STUDIO_RECORDED_VOICE`; para quem publica, "Este projeto tem a sua voz gravada. Para mostrar
  para todo mundo, tire as falas gravadas antes."; para quem só vê o jogo (visitante, remix,
  colega, professora), "Este jogo não pode ser aberto aqui."; para a equipe, a frase de modelo,
  exemplo ou desafio.
- **Onde o servidor recusa (member-shell):** publicar pela aula e pelo Estúdio livre (também o envio
  da oficina ao Mural), a projeção pública (revisões clássica e Python, comparação do status),
  reativar uma versão (lê a fonte e confere; a que não dá para ler não é reativada), jogar e remixar
  (`studioPlay`, sobre a versão que vai mesmo para a página) e o mural da escola (mandar, jogar,
  ambiente Python e Pro, no Kids e no Escola: `SCHOOL_WALL_RECORDED_VOICE`).
- **Conteúdo da equipe (members):** modelo e exemplos da aula (`assertStudioBlockProject`, que
  também é o portão da galeria de exemplos na publicação) e projetos dos desafios do Arquipélago
  (`arquipelago-objectives.service.ts`, problema `STUDIO_RECORDED_VOICE`): uma fala gravada não
  chega a todas as crianças por um modelo.
- **Hub:** sem segunda barreira. Ele só recebe o metadado que o mesmo BFF monta depois de conferir
  o projeto inteiro; um campo "tem voz" seria declarado por quem já recusou e não protegeria nada
  além. A barreira de bytes é o BFF (publicar e servir o `/jogar`).
- **Telas:** o Compartilhar do Estúdio (`Topbar`) e o "Mandar para o mural da escola" do bloco da
  aula mostram a frase antes de a criança tentar; o Kids e o Escola traduzem o código do mural.
- **A chave dos pais:** `recordedVoices` (aba Limites do Família) liga `recordedSpeechAllowed` no
  Kids: Estúdio livre, Pro e Arquipélago (`prepareStudioServices`) e a aula
  (`LessonPlayerContextValue.recordedSpeech`). Só perfil de aluno, nunca na sessão de suporte. O
  tablet da escola, a oficina ao vivo, o adulto e o Admin não passam (gravador desligado).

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
- ~~**Em construção:**~~ (liberada no C7b-a) a extensão ficava `unlisted` até o lançamento (passo 6 da proposta, o teste com
  crianças); não é escolha da prancha, é a trava que já existe para extensões novas.
- **Mesa 3D com 6 × 4 casas:** a prancha P2 desenha uma mesa 7 × 7. As casas são as do palco 2D
  para o mesmo programa valer nos dois palcos (o curso 8 é "o mesmo jogo, no palco 3D").
- **Tocar para pôr:** não está na prancha; é a "alternativa ao arrastar" que o guia pede para a
  Faísca. Tocar num bloco da gaveta encaixa no fim do programa em que a criança mexeu por último.
- **Arte nova no palco:** quem os blocos citam entra numa casa livre sozinho; a criança arrasta
  depois (a prancha não diz onde ele nasce).
- **Arrumar o palco não roda o programa:** a prévia abre parada depois de uma arrumação; o Rodar
  do palco ou do Estúdio roda.
- **Peças do Molda na fileira da mesa:** na prancha P2 os cubos estão na mesa e a fileira tem só o
  gato e a estrela. Aqui cada peça trazida do Molda é um personagem (aparece na fileira com um
  cubo, entra no menu "quem faz" e se arrasta), porque o curso 8 faz "o mesmo jogo com uma peça do
  Molda" e a proposta não tem peça só de enfeite.
- **Gravador próprio do Estúdio:** a proposta cita o gravador do member-shell, que transcreve e
  não guarda áudio; a fala gravada precisa do som no projeto.

## Provas

- Local: só Biome nos arquivos mexidos e um arquivo de teste por vez.
- CI do GitHub: branch temporária `qa/cena-viva-20261207`,
  `gh workflow run ci.yml --ref <branch> -f services=auto`, apagada no fim.

### Revisão do C7b-a (07/12)

- "Outro jogo" volta para a Faísca que tem outros jogos liberados (`StudioTier.cenaVivaOtherGames`
  no tier: qualquer bloco que não seja da Cena Viva, Python ou equipe), com figura e "Ouvir".
- A pergunta do "Novo projeto" é falada no próprio toque (`cenaVivaStartSpeech.ts`), o que libera a
  voz no iOS; todo texto falado também tem "Ouvir".
- Recusa e falha separadas (`core/src/studio/creation-refusal.ts`): "Este jogo ainda não está
  liberado para você. Chame um adulto para ajudar." e "Não deu para criar o jogo agora. Confira a
  internet e tente de novo.", escritas e faladas.
- O ponto de partida publicado de uma atividade da biblioteca com fala gravada é recusado na
  entrega à criança (`activity-player.ts`, frase de quem só vê); a confirmação do material no Admin
  só mede hash e tamanho, então a barreira fica na entrega.
- A janela da escolha do palco só importa `art.ts` e `stageGrid.ts` (sem o codec nem a IR).
