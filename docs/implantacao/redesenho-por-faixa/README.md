# Redesenho por faixa: tudo o que ficou igual para todo mundo

Pedido da Helena em 11/12/2026: as propostas da Faísca, do Explorador e do Construtor redesenharam as
telas principais, mas muitas páginas, blocos e componentes ficaram como eram. Ela pediu para varrer
cada cantinho da plataforma e das ferramentas e adequar tudo à faixa, e para o "Ouvir" usar a voz do
Zappy (ElevenLabs) em vez da voz do navegador.

Branch: `qa/construtor-visual-20261211` (já com o Explorador). A sessão do Inventor empilha em cima e
cobre as mesmas telas para o Inventor.

## Régua

- Cada tela usa a linguagem que a faixa já tem nas telas prontas: as peças `fx-*` (`app/faisca.css`)
  no tamanho da faixa (Faísca sem modificador, `--ex` no Explorador, `--co` no Construtor), os
  topos `FaiscaCabecalho` (Faísca e Explorador, com o Ouvir) e `ConstrutorTopo` (Construtor, sem o
  Ouvir), os cartões `fx-carta`/`fx-carta-plana`, os ladrilhos coloridos por parte da plataforma.
- Faísca: blocos grandes de cor, poucas palavras, o Zappy fala. Explorador: cartões com frase curta,
  números grandes. Construtor: listas e quadros organizados, regras à vista, sem o Ouvir.
- As faixas sem proposta (Inventor em diante, e perfis sem faixa) continuam com as telas comuns.
- Nada de dado novo inventado: cada tela mostra o que o sistema já sabe.

## Varredura (11/12/2026)

R = redesenhada, P = parcial, I = igual. Detalhe completo da varredura no histórico da sessão; o
resumo:

| Tela | Faísca | Explorador | Construtor |
| --- | --- | --- | --- |
| Início | R (falta "Outros cursos" e avisos de baixo) | R (idem) | R (idem) |
| Aprender | P (só topo e trilha principal) | P | P |
| Trilha | R (perde "Nesta trilha você vai") | R (idem) | R (idem) |
| Desafio da faixa seguinte | I | I | I |
| Curso | P (lista de aulas igual) | R | R |
| Aula | P (navegação, Concluir, lista de aulas, quiz, previsão, verificação, vídeo iguais) | P | P |
| Criar | P (acervo igual) | P (acervo igual) | P (lista por ferramenta e oficinas iguais) |
| Galeria do Estúdio, Pinta, Molda e Pensa | I | I | I |
| Meu espaço | P (só o topo; quarto e avatar duplicados) | P (topo e números) | P (topo e números) |
| Certificados, quarto, avatar | I | I | I |
| Comunidade, Mural, Clube | I | I | P (abas, reações, começos) |
| Recados e conversa | I | I | I |
| Ranking | I | P (só a liga) | P (só a liga) |
| Como fazer (subpáginas) | I | I | I |
| Atividades, bibliotecas, oficinas | I | I | I |
| Barra de cima do celular e tablet | I | I | I |
| Bloqueios, erros, carregando, festas, perfil público | I | I | I |
| Botões "Ouvir" fora das telas da faixa | I | I | I |

## Lotes

| Lote | O quê |
| --- | --- |
| R1 | Aprender inteiro nas três faixas: outras trilhas, desafios, para todas as idades, relembrar, outros cursos, explorar atividades, sem trilha principal e erros; "Nesta trilha você vai" de volta na trilha; a página do desafio |
| R2 | Galerias das quatro ferramentas por faixa (Estúdio, Pinta, Molda, Pensa) |
| R3 | "Ouvir": o botão no jeito da faixa em todo lugar e a voz do Zappy (ver abaixo) |
| R4 | Recados e a conversa |
| R5 | Meu espaço inteiro, certificados e os topos do quarto e do avatar |
| R6 | Criar: o acervo por ferramenta e as oficinas |
| R7 | Curso da Faísca (as aulas abaixo do herói), avisos de publicação e período de acesso |
| R8 | Aula: navegação entre partes, Concluir, lista de aulas, quiz, previsão, verificação do projeto e vídeo |
| R9 | Comunidade, Mural e Clube nas três faixas |
| R10 | Ranking nas três faixas |
| R11 | Barra de cima do celular e do tablet |
| R12 | Como fazer (subpáginas), atividades, bibliotecas e oficinas |
| R13 | Bloqueios das ferramentas, erros, carregando, festas, perfil público e jogar |

## Feito (11/12/2026)

| Lote | Commit | O quê |
| --- | --- | --- |
| R1 | fddc878e93 | Aprender abaixo da trilha (`components/kids/faixa/aprender-faixa.tsx`), "Nesta trilha você vai", página do desafio |
| R3a | 856933066e | O Ouvir comum no jeito da faixa em qualquer tela (`FaixaNaRaiz` + `sz-zappy-ouvir`) |
| R4 | fa26a3d4f3 | Recados e a conversa |
| R5 | 2d085c1905 | Meu espaço inteiro e certificados |
| R6 | 097fa151a1 | Acervo do Criar por ferramenta |
| R7 | a84a010df0 | Aulas do curso da Faísca em blocos, avisos do curso |
| R8 | 0942c4f1f5 | Peças comuns da aula (`app/faixa-aula.css`, `data-sz-faixa`) |
| R9 | 5f7c126e92 | Comunidade, Mural e Clube |
| R10 | 3170c96e8a | Ranking e a pele da faixa nas telas comuns (`kids-carta`, `sz-btn-gradient`, `kids-tabs` em `main[data-sz-pagina]`) |
| R11 | 154d797b24 | Barra de cima do celular e do tablet, Recados da Faísca no menu |
| R12/R13 | edd2d82929 | O topo comum (`kids-page-header`) nas subpáginas, atividades, bibliotecas, oficinas, bloqueios e erros |

A pele da faixa depende de `data-sz-faixa-plataforma` no `<html>`, posto pelo menu depois de carregar:
na primeira pintura as peças comuns aparecem no desenho de sempre por um instante.

## A voz do Zappy no "Ouvir"

Hoje o "Ouvir" toca o MP3 do ElevenLabs só quando a frase foi gerada na autoria da aula; fora disso
cai na voz do navegador. Para a plataforma inteira:

- Os textos fixos das telas (títulos, frases e botões que o Ouvir lê) e os títulos que o admin
  escreve (trilhas, cursos, aulas, assuntos do Como fazer) ganham MP3 gerado uma vez e guardado no R2,
  pelo mesmo caminho da voz das aulas (chave = texto falado, voz do André, `AndrePro`).
- A geração fica no servidor, com a chave só no servidor e uma lista do que pode ser gerado (texto da
  plataforma ou título publicado). A criança nunca manda texto livre para o ElevenLabs.
- O nome da criança NÃO vai para o ElevenLabs (dado pessoal de criança num serviço de fora): a voz
  diz "Oi!" e o nome fica escrito na tela.
- Sem o MP3 (gerando ou fora do ar), o botão espera a geração; se falhar, cai na voz do navegador
  como hoje, para não deixar a criança sem a leitura.

## Feito depois (11/12/2026, tarde)

- R2 galerias das quatro ferramentas por faixa (`ui/creator-gallery-band.tsx`, Estúdio, Pinta, Molda,
  Pensa); na Faísca as ações ficam à vista (o menu no cartão foi recusado por ela).
- R3b a voz do Zappy no "Ouvir" da plataforma (`POST /api/voz-zappy/falas`, sem o nome da criança,
  cache no R2 com a key do admin, cota em memória); ver `docs/voz-do-zappy.md`.
- Registros da criança na conta (members 0320 `lesson_learner_notes`): a previsão e o "o que aprendi"
  do Construtor, o "Conte o que você mudou" do Explorador, e o cartão "O que contou nas aulas" no
  Família.
- Pinta/Molda: letras e números no mapa e no chão, "Onde está" do Explorador, giro de 45°, Partes do
  Pinta só quando abertas. Estúdio: a dica fixa do Zappy no Explorador.

## Ainda falta

- Explorador: Mural em grade com "Mostrar uma criação" e o pedido ao adulto (aprovação no Família);
  motor da Cena Viva (bloco aceso, "vez N de M", número das estrelas, Começo, "Uma mudança, um
  teste", versões); a cena da Cena Viva no bloco de previsão.
- Construtor: origem estruturada no post e primeiro comentário no cartão do Mural; valores reais
  ("aconteceu") na verificação. (Publicado e imagem no acervo, versões no projeto e a marca do Zappy
  entraram em 11/12/2026; falta a migration de `creation_exports`.)

## Pendências de antes (lista original)

- Explorador: reflexão da aula na conta (L4), Mural com o pedido aos pais (L6), motor da Cena Viva
  (bloco aceso, "vez N de M", estrelas, Começo, "Uma mudança, um teste"), dica fixa do Zappy no
  Estúdio, cena da previsão e o visual do Explorador no quiz de previsão.
- Construtor: previsão e "o que aprendi" na conta, publicado e imagem no acervo, versões dentro do
  projeto, marca "veio do Zappy" no bloco, origem estruturada no post e primeiro comentário no
  cartão, valores reais na verificação.

## Marco A: as 7 faixas, os controles e os apoios (12/12/2026)

Branch `qa/faixas-7-visual-20261212`. Especificação: `atividades-perfil-ferramentas.md` (nesta
pasta). Atividades e trilhas ficam com a outra frente (backend de atividades, trilhas e baú).

### A1. Tokens e sistema de faixa

- `bandTheme()` (`community-kids/src/lib/band-visual.ts`) responde também `visionario` e
  `realizador`. As telas próprias do Arquiteto continuam comparando `=== 'arquiteto'`; a barra de
  baixo do tablet em pé (`bandTabletBar`) segue só até o Arquiteto.
- `app/faixa-tokens.css`: a escala das 7 faixas em `[data-band]` (`--fx-toque`, `--fx-toque-g`,
  `--fx-ladrilho`, `--fx-raio`, `--fx-relevo`, `--fx-contorno` e o trilho do Interruptor
  `--fx-int-w/-h/-p`), e "Botões maiores" um degrau acima (cada faixa usa os valores da anterior; a
  Faísca vai a 84/96). ⚠️ A altura do degrau é `--fx-relevo`: `--fx-degrau` já é a COR do degrau das
  peças `fx-*` (posta por `corDa`).
- `app/visionario.css` e `app/realizador.css` no padrão do `arquiteto.css`: menu (Visionário escuro
  de 232px com ícone de traço e marcador de cor; Realizador claro de 240px, item ativo com fundo
  suave e a assinatura sem o selo "kids", pelo `BrandLogo` claro), superfície e tinta (sobrepõem os
  `--sz-ground/-line/-ink…` da paleta no `<html>`, fora de camada), títulos (Baloo 2 800 de 34px;
  Nunito 800 de 30px) e o tema das páginas comuns (`kids-carta`, `sz-btn-gradient`, `kids-tabs`,
  `kids-page-header`).
- `ui/src/styles/tool-chrome.css` lê os tokens: `--sz-tool-hit` = `--fx-toque` (com o dedo, nunca
  menos de 44px), o raio do cartão das galerias = `--fx-raio`, a altura do degrau = `--fx-relevo`.
  Sem host com faixa, nada muda.
- Testes: `community-kids/tests/band-theme.test.ts`, `ui/tests/tool-chrome.test.ts`.

### A2. Controles da faixa

- `ui/src/components/ui/band-controls.tsx` (`@sistemazero/ui/band-controls`):
  - `Interruptor`: `<input type="checkbox" role="switch">` escondido para os olhos e o trilho
    desenhado; tamanho pelos tokens `--fx-int-w/-h/-p` (96×56 na Faísca … 40×24 no Realizador);
    "Ligado/Desligado" escrito só na Faísca e no Explorador.
  - `LinhaInterruptor`: a linha inteira é o rótulo (ícone, nome, frase e o interruptor), no desenho
    da `Linha` dos apoios da Faísca. Ícone: ladrilho colorido até o Inventor, traço com marcador no
    Arquiteto e no Visionário, traço no Realizador.
  - `Escolha`: até 4 opções em botões lado a lado com `aria-pressed` e o marcado em relevo (cartões
    com ícone na Faísca e no Explorador); mais de 4 vira `ListaDaEscolha` (botão com
    `aria-haspopup="listbox"`, setas, Home, End, Enter, Esc; o foco volta ao botão).
  - `Dias`: a fila dos próximos N dias em pastilhas (`tocarDia`: começo, fim, troca se o fim vem
    antes, o terceiro toque recomeça), cada uma com o dia por extenso como nome.
- `ui/src/styles/band-controls.css`, importada pelo `tool-chrome.css` (chega ao Kids, ao Família, à
  Escola e aos playgrounds sem mexer nos `globals.css` deles), numa camada `components`.
- Testes: `ui/tests/band-controls.test.tsx` (marcação e funções) e
  `community-kids/tests/band-controls.test.tsx` (clique, teclado e a lista com o DOM).

### A3. Apoios unificados

- Uma preferência só: o namespace `platform` (`core/src/kids-platform/preferences.ts`) ganhou
  `words` (Palavras junto aos ícones) e `listen` (Botão para ouvir), opcionais (o que já estava
  gravado continua lido igual). `core/src/kids-platform/apoios.ts`: `apoiosDeUso(platform, faixa,
  legado)` resolve o perfil → a escolha antiga da ferramenta (só lida) → o padrão da faixa (o Ouvir
  já vem ligado na Faísca e no Explorador); `apoiosParaFerramenta` manda "Botões maiores"
  desligado como ausente, para a ferramenta manter o tamanho de base da faixa.
- `ui/src/components/ui/apoios-menu.tsx` (`ApoiosMenu`): o botão "Apoios" (ou o quadrado das
  ferramentas) e a janela com as 4 opções, cada uma com o `LinhaInterruptor` e a frase da faixa.
  Vale na hora: o interruptor mostra a escolha, grava, e volta atrás com aviso se falhar. Esc fecha
  e devolve o foco; clicar fora fecha.
- Plataforma: `components/kids/apoios-da-pagina.tsx`; o `FaiscaApoios` virou um atalho para ele
  (as telas que já o usam, inclusive as da trilha, não foram mexidas). O `PlatformSupports` resolve
  os 4 apoios, põe `data-sz-palavras`/`data-sz-ouvir` no `<html>` (só quando a pessoa escolheu) e
  avisa as ferramentas abertas (`member-shell/src/lib/apoios-evento.ts`, evento `sz-apoios`).
- Ferramentas: o `CreatorPresentationControls` (Pinta, Molda, Estúdio, Pensa: os mesmos pontos de
  montagem) é o `ApoiosMenu` no quadrado da barra, sem "Guardar apoios" nem "Usar padrão". O
  `useCreatorToolPreference` lê os apoios do perfil na MESMA leitura das preferências, grava com
  `savePlatform` (PUT `{ platform }`, confirmado pela resposta) e ouve a página; o
  `useCreatorPresentationState` projeta a apresentação a partir deles. Host sem os apoios do perfil
  cai no `save` da ferramenta, também na hora.
- CSS: "Botões maiores" em camada (`globals.css`): cada peça com medida própria (`fx-botao` e os
  tamanhos de cada faixa, `aq-botao`, `fx-ouvir`, os ladrilhos do menu) vai ao toque da faixa sem
  nunca ficar menor (`max()`), e a letra sobe 2px; o botão sem peça ganha o toque com
  especificidade zero (até 68px); o `sz-btn-gradient` das páginas lê `--fx-toque`
  (`faixa-aula.css`); as ferramentas sobem pelo `--sz-tool-hit`. Ouvir desligado de propósito
  esconde o `.sz-zappy-ouvir`/`.fx-ouvir`.
- "Menos movimento": `member-shell/src/lib/use-menos-movimento.ts` (`useMenosMovimento` e
  `menosMovimentoAgora`) lê `data-sz-reduced-motion` + `prefers-reduced-motion` e muda na hora.
  Usado no Zappy animado (fica no pôster), nas cenas (`scene-activity`, `scene-jeito-*`,
  `scene-walk-camera-lenta`), no confete e no pré-carregamento do mascote. A galeria do Estúdio
  segue o atributo do `<html>` (a regra de transições do `globals.css` vale no documento inteiro).
- Testes: `core/src/kids-platform/preferences.test.ts`, `community-kids/tests/apoios.test.tsx`,
  `member-shell/tests/fixtures/creator-tool-preferences.fixture.tsx` (pelo
  `creator-tool-preferences-client.test.ts`).

### A4. Perfil (Meu espaço)

- `components/kids/platform-preferences.tsx` ("Do seu jeito"): `LinhaInterruptor` para Botões
  maiores e Menos movimento (os mesmos apoios do menu), `Escolha` para "Ao abrir o Início" (cartões
  com ícone na Faísca e no Explorador: "Uma proposta" / "Minhas criações") e para as duas respostas
  do Arquiteto (posição na liga; o que já criou). Cartão `fx-carta` nas faixas da proposta visual e
  `kids-carta` nas demais. Sem caixa de marcar nem lista de escolha.
- `components/kids/streak-protection.tsx`: a fila de `Dias` (os próximos 14, tocando no começo e no
  fim, com o resumo "Modo férias: de 13 a 16 de março") no lugar das duas datas nativas; o chip
  amarelo do protetor no título; os botões da faixa (`fx-botao` no tamanho da faixa ou
  `sz-btn-gradient`). O PUT de férias é o mesmo (`from`/`to`).
- `member-shell/src/components/palette-picker.tsx`: `aparencia="cartoes"` (amostras grandes em
  cartões com o nome da paleta e a marca da escolhida, `.sz-amostra` em `band-controls.css`), usada
  no Meu espaço do Kids em todas as faixas; sem a prop, as caixinhas de sempre (o Família não muda).
  O cartão das cores se chama "As cores da plataforma" também no Arquiteto, no Visionário e no
  Realizador (o quarto e o avatar ficam no menu "Meu espaço").
- Testes: `community-kids/tests/perfil-faixa.test.tsx` (as 7 faixas), `platform-supports.test.tsx`
  e o e2e `kids-platform-browser.mjs` passaram ao interruptor.
- Conferência visual (fora do app, só os controles com os tokens): `ApoiosMenu`, `Escolha` e `Dias`
  na Faísca, no Construtor, no Visionário e no Realizador, renderizados em HTML estático e
  fotografados no Chromium. O app logado não foi aberto (sem sessão de QA nesta máquina).

### Ainda falta do Marco A

- "Palavras junto aos ícones" na plataforma: o atributo `data-sz-palavras` já vai para o `<html>`,
  mas nenhuma tela da plataforma esconde/mostra rótulos por ele ainda (nas ferramentas o apoio já
  funciona, pela apresentação).
- "Botão para ouvir" LIGADO nas faixas que não têm Ouvir (Construtor em diante): ligar mostra o
  Ouvir das ferramentas; na plataforma, ainda não aparece um Ouvir novo nos títulos (desligar já
  esconde o que existe).
- Conferência no app logado, nas 7 faixas, das pranchas XX-5-Perfil e XX-6-Apoios, e dos editores
  da Faísca e do Explorador com o `--sz-tool-hit` no toque da faixa (68px e 58px).

## Marco C3: as galerias das 4 ferramentas nas 7 faixas (12/12/2026)

Branch `qa/faixas-7-visual-20261212`. Desenho: as fotos `ES-*`, `PE-*`, `PI-*`, `MO-*` da proposta
(galeria, vazio) e o CSS de protótipo (`estudio-pensa.css` seção 7, `pinta-molda.css` seção 9),
levados para as receitas e os componentes.

- **Faixa nas 7:** `creatorGalleryLook` (`core/creator-tools/band-visual.ts`) responde o
  `creatorBandVisual` até o Inventor e `arquiteto`/`visionario`/`realizador` depois (`null` sem
  faixa). `creatorBandVisual` não mudou (o `prediction-quiz` e as aberturas dependem dele). Na ui:
  `useCreatorGalleryLook`, `creatorGalleryLayout` (bloco, linha, cartão), `creatorGalleryListClass`
  (blocos, tabela, `sz-tool-grid--portfolio`, `sz-tool-table--tipo`) e `creatorGalleryHasNewCard`.
- **Um só botão de começar:** o cartão "Novo" da grade fica só SEM faixa (playgrounds, Família).
  Até o Inventor o começo é o botão grande da abertura; do Arquiteto em diante, o do cabeçalho. No
  Pinta saíram o "Desenhar" e o "Criar novo" duplicados do cabeçalho; no Pensa, do Arquiteto em
  diante, o cartão "Nova ideia" virou o "+ Nova ideia" (a ação), com o "Abrir cópia" ao lado.
- **Pinta na Faísca, "Começar de um modelo"** (decisão da dona, 12/12/2026): ao lado do "Desenhar", um
  segundo bloco no mesmo desenho (`sz-tool-band-start--faisca`, pela prop `extra` do
  `CreatorGalleryBandIntro`) abre a janela de criar SÓ nos modelos prontos (`NewAssetDialog`
  `onlyTemplates`: sem o passo de pixel/vetor; voltar dali fecha). Prova:
  `galleryHeaderUi.test.tsx`; o e2e `pinta-terrain-scenes.flow.ts` ("Começar: criar o bosque
  pronto") voltou à Faísca por esse bloco. O `pinta-projected.flow.ts` roda num host sem faixa
  (`scripts/homologacao/projectedWorkshop.tsx`), onde o "Criar novo" do cabeçalho continua.
- **Estado vazio** (`CreatorGalleryEmpty`, frases em `CREATOR_GALLERY_EMPTY`): o Zappy falando até
  o Inventor (o da abertura da Faísca sai, `zappy={false}` no `CreatorGalleryBandIntro`) e só texto
  do Arquiteto em diante, citando o único começo da faixa.
- **"Ordenar"** = `CreatorGalleryOrderChoice` (`@sistemazero/ui/creator-gallery-order`: a `Escolha`,
  três botões; o `CreatorGalleryOrderSelect` saiu). Vale nas tabelas (Construtor, Inventor e
  Realizador). No Estúdio, com faixa, a ordem de sempre (2 opções) vira dois botões no desenho dos
  filtros (`aria-pressed`); sem faixa segue a lista de sempre.
- **Ações dos cartões** no Pinta e no Molda: `sz-tool-act` (ícone com o nome embaixo, o secundário da
  faixa); do Visionário em diante e nas linhas da tabela, só o ícone (o nome segue no nome
  acessível). No Estúdio o "⋯" virou o secundário redondo e o "Abrir" deixou de ser azul nas faixas
  (a única cor da galeria é o começar).
- **Visionário:** portfólio (`sz-tool-grid--portfolio`, miniatura larga). **Realizador:** tabela com a
  coluna Tipo (`CreatorGalleryTable tipo` / `CreatorGalleryTableHead tipo`, colunas fixas) e os
  filtros, a busca e a ordem numa linha. Versões e "Publicado" (`CreatorGalleryMeta`) SÓ com dado: o
  Estúdio mostra `blockVersionCount` (novo no `ProjectSummary`, lido do `blockVersions` do meta) e o
  Pensa a revisão guardada do quadro (`revision` da lista). Pinta e Molda não guardam versão nem
  publicação: nada aparece. Nenhuma ferramenta tem a publicação na lista, então "Publicado" não
  aparece em lugar nenhum por enquanto.
- **CSS** (`ui/src/styles/tool-chrome.css`, na camada `components`, escopado por `[data-band]`):
  `--fx-letra` por faixa; cartões, blocos e linhas com `--fx-contorno`/`--fx-relevo`/`--fx-raio`; o
  secundário das galerias pelo contorno `--sz-3d-contorno` na mesma regra do 3D; filtro marcado em
  tinta clara; rótulos sem caixa-alta (versalete no VI/RE); títulos de 34/30px no VI/RE. Estúdio
  (`studio.css`): portfólio, tabela com Tipo e o "⋯". Pensa (`pensa.css`): a casca `sz-tool-bands`
  na galeria, cartões e botões da faixa, portfólio.
- Testes: `core/.../pedagogical-presentation.test.ts`, `ui/tests/creator-gallery-band.test.tsx`,
  `ui/tests/tool-chrome.test.ts`, `studio/.../ProjectList.hostChrome.cases.tsx` (pelo
  `ProjectList.hostChrome.test.tsx`), `studio/src/state/projectSummary.test.ts`,
  `pinta/.../galleryHeaderUi.test.tsx` e `AssetCard.test.tsx`, `molda/.../MoldaApp.test.tsx`,
  `pensa/src/board/PensaBoardApp.gallery.test.tsx`.
- Orçamento da lista inicial do Estúdio (`initialBundleBudget.test.ts`, teto 380.000 crus): o Marco
  A o estourou (411.869 no `a1ad6d25b7`). O peso era o `tailwind-merge` (~27,5 kB), que o `cn` do
  `band-controls`/`apoios-menu` puxava: eles usam `clsx` agora. E, para a lista ficar abaixo do
  teto com o C3: o menu Apoios da galeria do Estúdio carrega sob demanda (`lazy` no `ProjectList`;
  a barra do editor segue importando direto), o `creator-gallery-band` não importa mais o
  `lucide-react` (o barril levava para a lista os ícones do menu) nem o `band-controls` (o
  "Ordenar" foi para `@sistemazero/ui/creator-gallery-order`), e a ordem do Estúdio nas faixas usa
  os botões dos filtros (`sz-tool-chip` com `aria-pressed`). Medido aqui: 378.862 crus. ⚠️ O gzip
  medido NESTA máquina (Windows) é 124.087 (teto 120.000), mas o mesmo estado de antes do Marco A
  dá 124.945 aqui e passou no CI da staging (Linux): o gzip local não é o do CI. Conferir no CI.
## Marco C4: os editores das 4 ferramentas nas 7 faixas (12/12/2026)

Desenho: as fotos `ES-*-3-editor`, `PE-*-2-quadro`, `PI-*-3-editor`, `MO-*-2-editor` e as seções 7
(`estudio-pensa.css`) e 9 (`pinta-molda.css`) da proposta, levadas aos componentes e às folhas dos
pacotes, sempre escopadas pelo `data-band` do <html> (fora do kids nada muda de desenho).

- **Um padrão de botão** nas barras: o secundário é a superfície com o contorno da faixa
  (`--fx-contorno`), no toque da faixa (`--fx-toque`), com o mesmo raio; UMA ação colorida com relevo
  por tela: Estúdio = o Rodar (Jogo 2D) ou o Compartilhar (Cena Viva); Pinta = Baixar (o "Nova
  animação" da faixa de baixo vira secundário); Molda = "Salvar e exportar"; Pensa = "+ Ideia". Nos
  editores o secundário é plano (o degrau é das galerias). Ferramenta, aba e modo escolhidos em tom
  suave. Folhas: `studio/src/styles/studio.css` (camada `components`), `pinta/src/styles/pinta.css`,
  `molda/src/styles/molda.css` (camada `components`), `pensa/src/styles/pensa.css`.
- **Cena Viva:** saiu o título "Cena Viva · palco 2D/3D" da barra do palco (`runtimeStage.ts`; o
  `VIEW.title` saiu de `runtimeView2D.ts`/`runtimeView3D.ts`) e o canvas se chama "Palco" nos dois.
  Nos projetos com a extensão `cena-viva` instalada, a `Topbar` não mostra o "Rodar"/"Rodar de novo"
  nem o "Parar" (o meio da barra some) e marca o `header` com `data-sz-cena-viva` (o Compartilhar
  ganha o relevo). Nenhum artefato gerado embute o texto do palco (o runtime da Cena Viva é montado
  na importação, em `cena-viva/runtime.ts`): não houve o que regenerar.
- **Nome do projeto** inteiro a partir de 1280px no Estúdio e no Pinta (a barra quebra a linha ou
  aperta os vãos; Desfazer/Refazer já são só ícone).
- **Um aviso de salvamento por vez** no Pinta: na faixa, a nuvem do host em repouso sai da barra do
  editor (fica o "Salvo"); avisos de sem internet e de erro continuam.
- **Nenhum controle nativo à vista:** Pinta "Visualizar fundo" = `Escolha` (`VectorPaperPicker`, com
  o desenho compacto em `.pin-fundo` no `pinta.css`, que vale também fora do kids); Molda "Mover para
  grupo" = `ListaDaEscolha` (ganhou a prop `vazio`, o convite "Mover para grupo…"; desenho em
  `.mld-hierarchy-destino`), "Esticar em uma direção" e "Manter a base no lugar" = `Interruptor`;
  campos de número sem setinhas (Pinta e Molda, na faixa). "Botões maiores" no Pinta usa o toque da
  faixa (`var(--fx-toque, 56px)`) em vez dos 56px gravados no estilo.
- **Títulos de painel** (`.pin-section-title`, `.mld-kicker`): sem caixa-alta até o Arquiteto,
  versalete discreto no Visionário e no Realizador. Ferramentas em duas colunas na Faísca e no
  Explorador (Pinta e Molda). Painéis flutuantes do Molda só com o fio.
- Testes: `studio/.../Topbar.test.tsx` (Cena Viva sem Rodar/Parar),
  `studio/.../cena-viva/__tests__/stage2d.test.ts` (sem o título, canvas "Palco"),
  `pinta/.../vectorPaper.test.tsx` e `pedagogicalPresentationUi.test.tsx`,
  `molda/.../SceneHierarchyOrganization.test.tsx`, `ui/tests/band-controls.test.tsx`; e2e ajustado
  (não rodado aqui): `molda/e2e/hierarchy-groups.spec.ts`.

### Ainda falta do C3/C4

- Conferência no navegador, no app logado, nas 7 faixas (nada foi aberto nesta máquina): medidas a
  1440px (o nome inteiro, a barra do Molda do Explorador ao Inventor, que a proposta mediu em 1607px
  e pedia as abas numa segunda linha; não foi implementado sem medir), as duas colunas de
  ferramentas e o relevo das galerias.
- A palavra junto ao ícone em Voltar/Desfazer/Refazer/Atalhos (a proposta a desenhava por CSS
  `::after`): fica com o apoio "Palavras junto aos ícones", que já existe nas ferramentas.
- O "Ouvir" e o "Voltar" dos diálogos de começar no secundário da faixa (fotos `*-2-criar-novo` e
  `*-2-novo`): não mexido.
