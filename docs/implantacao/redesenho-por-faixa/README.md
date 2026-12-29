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
| Início | R (falta avisos de baixo; "Outros cursos" virou "Últimos lançamentos" em 14/12/2026) | R (idem) | R (idem) |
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

## Marco B: atividades só pela trilha, "Para fazer" e o baú na trilha (12/12/2026)

Proposta "Atividades, perfil, apoios e ferramentas nas 7 faixas" (aprovada), seções Atividades,
Aprender e missões e o baú. Branch `qa/faixas-7-atividades-20261212`. Pranchas: XX-2 Para fazer,
XX-3 Trilha com biblioteca, XX-7 Baú aberto, ADM-1 e ADM-2.

### B1: a biblioteca inteira como etapa da trilha

- **Core** (`band-tracks`): `library` em `BAND_TRACK_ITEM_KINDS` (o `id` do item é o da biblioteca);
  `LearnerTrackItemView.library` (as atividades em ordem, cada uma com `done`, e `done`/`total`;
  opcional no contrato para conviver com o members de antes); `bandTrackLibraryProgress` ("12
  atividades · 3 feitas"); `BandTrackItemView.libraryActivities`; a matriz ganhou
  `activitiesWithoutTrack` (`BandTrackLooseActivity`, até 200).
- **Members**: `editorial_track_items.library_id` (FK em cascata, único por trilha, índice e o
  CHECK dos três tipos; hoje na migration `0328_opposite_richard_fisk`, refeita no B5). Autoria: a biblioteca entra só no
  Kids; numa trilha com faixa, precisa de atividade no ar daquela faixa. Leitura de quem aprende:
  a etapa mostra as atividades no ar da biblioteca na ordem dela (criação, id) e, na trilha com
  faixa, só as da faixa da trilha; sem nenhuma, a etapa some. A etapa está feita quando todas estão.
  Os prêmios de trilha (`track-rewards.reader`) contam a etapa como as atividades dela. A cobertura
  da BNCC conta as atividades da biblioteca. "Fora de trilha" = nem solta, nem pela biblioteca.
- **Admin**: "Adicionar etapa" (Curso, Atividade, Biblioteca inteira) no editor; aba nova
  "Atividades fora de trilha" (`/admin/faixas/fora-de-trilha`) com busca, filtros de biblioteca e
  faixa, a aba "Bibliotecas inteiras" e o diálogo "Pôr numa trilha" (trilhas do Kids da faixa;
  "Escolher" abre o editor com a etapa no fim, `?acrescentar=library:<id>`).
- **Kids**: a etapa aparece nas trilhas das 7 faixas (FaiscaTrilha com o selo roxo do andamento,
  ArquitetoTrilha e TrackExplorer pela linha "Biblioteca · …") e abre
  `/trilhas/:id/biblioteca/:libraryId` (atividades em ordem: Feita, Começar, Ainda não). Cada
  atividade abre com `?de=trilha-<id>`; a volta é para a trilha.
- **Decisão para a dona:** a lista da etapa abre numa página própria (com "Fechar e voltar à
  trilha"), não expandida no meio do caminho como na prancha: o caminho é desenhado com posições
  fixas e expandir dentro dele quebraria o desenho nas 7 faixas.

### B2: a atividade só pela trilha

- O Aprender (`trilhas/page.tsx` das faixas sem visual próprio, `aprender-faixa.tsx` da Faísca ao
  Inventor e `arquiteto-aprender.tsx`) perdeu a lista das bibliotecas e o "Explorar atividades";
  no lugar ficou só o atalho "Para fazer" (`/atividades`), até o lote do layout do Aprender trazer
  o destaque. O `explorador-aprender.tsx` não tinha o atalho. Nada mais do layout mudou.
- `/bibliotecas` (o índice) redireciona para `/trilhas`. A biblioteca, a ficha da atividade e a
  tentativa continuam abrindo pelos links da trilha e do "Para fazer".
- Teste: `community-kids/tests/atividades-so-pela-trilha.test.ts`.

### B3: o "Para fazer" com a escola em casa

- **Core** (`institutions/school-activities.ts`): `SchoolLearnerHomeActivityView` (a atividade da
  escola como a criança vê em casa: turma, conteúdo, prazo `dueOn`, `teacherName`,
  `mayContinueAtHome` e `unreadMessages`) e `parseSchoolLearnerHomeActivities` (até 30; fora da
  forma = `null`).
- **Institutions**: `GET /institutions/learner/school-activities` (`activities.routes.ts`,
  `homeLearner` em `auth.ts`): só a sessão do perfil no Kids (`student`) ou o suporte em modo
  leitura; o perfil é o `x-auth-user-id` e a conta, o `x-auth-account-id` do token; o serviço
  confere no Auth que o perfil é da conta (`assertFamilyChild`, só a dona). Lê as abertas de todas
  as matrículas ativas do perfil, também as só de sala, com o prazo mais perto primeiro; ler não
  marca recado. Sem migration.
- **Gateway**: rota `institutions-learner-school-activities` (JWT de conta ativa, sem papel) e a
  exceção exata na `kids-access-policy` (só `GET`; o crachá da escola segue nas rotas do tablet).
- **Member-shell**: `lib/para-fazer.ts` (o que é pendente, as palavras dos estados, o prazo "até
  terça, 16 de março", o destaque de até 3) e `server/para-fazer.ts` (o BFF: as três leituras em
  paralelo; a que falha vira `null`).
- **Kids**: `/atividades` virou a página "Para fazer" (`components/kids/para-fazer/para-fazer.tsx`):
  Da escola (no Realizador, "Da turma"; "Fazer na escola"/"Fazer em sala" travado quando não pode
  em casa; prazo, professora e o ponto do recado), Da família (nunca no Realizador), Continuar; só
  o pendente (Ainda não começou, Em construção, Em pausa, Aguardando validação); vazio leva às
  trilhas. `ParaFazerDestaque` (até 3 cartões e "Ver tudo") fica pronto para o lote do layout do
  Aprender. Os cartões usam a família de carta e botão da faixa (a régua do `estilosDaFaixa`).
- **Decisões para a dona:** a atividade da escola que pode ser feita em casa abre pela ficha da
  biblioteca (atividade) ou pela aula do curso quando a criança tem o curso; sem o curso na conta,
  o cartão diz para abrir pela escola. As sugestões vêm da primeira página (até 20).

### B4: o baú na trilha

- **Core** (`band-tracks`): `BAND_TRACK_CHEST_DEFAULTS` (Faísca 40 XP/25 moedas … Realizador
  100/55; trilha livre 50/30), `BandTrackChestSchema` (até 500 XP e 300 moedas),
  `bandTrackChestPrize`, `chest` na criação/mudança e na visão da trilha (o da equipe; `null` =
  padrão da faixa); `LearnerTrackChestView` (`fechado`/`pronto`/`aberto`, XP e moedas) no item de
  curso (o baú da etapa) e na trilha (o baú do fim); `TrackChestClaimSchema`.
- **Members**: migration gerada `0329_bored_tana_nile` (`editorial_tracks.chest_xp`/`chest_coins`
  com CHECK e o valor `track_chest` nos enums de XP e de moedas). O baú da etapa
  (`POST /members/courses/:slug/chest/claim`) abre de uma vez os baús das unidades terminadas do
  curso, com as mesmas conferências do baú da unidade (a mesma transação, `unitChestEvents` por
  unidade: idempotente pelo ledger) e devolve a soma. O baú do fim
  (`POST /members/band-tracks/:id/chest/claim`) só para a criança: a trilha precisa aparecer para
  ela e estar inteira feita; paga `track_chest` (sourceId = trilha, um por trilha e perfil pelo
  índice único do ledger; moedas no teto do dia). A missão "Abra 1 baú" (`unit_complete`) conta
  também o `track_chest`. A leitura de quem aprende traz o estado dos baús (só no Kids).
- **Gateway**: `members-course-chest-claim` e `members-band-track-chest-claim` (JWT ativo; a
  política do Kids já libera `/members/*` à criança e recusa a escrita do suporte).
- **Member-shell/Kids**: BFF `courseChestClaim`/`trackChestClaim` e as rotas
  `/api/members/courses/[slug]/chest/claim` e `/api/members/band-tracks/[id]/chest/claim`.
  `TrackChest` (fechado, pronto com "Abrir", aberto; o diálogo de baú aberto; no Realizador, sóbrio:
  "Etapa concluída"/"Trilha concluída" com XP e moedas, sem mascote nem festa) nas trilhas das 7
  faixas: no caminho e na lista da Faísca ao Inventor (uma parada depois de cada curso e a grande no
  fim) e numa lista "Baús da trilha" no Arquiteto e no Visionário/Realizador (`TrackChestList`).
  A página do curso ficou sem baú em todas as faixas (`course-trail.tsx` e `course-list.tsx`); os
  baús das unidades ainda não abertos continuam pagáveis pela trilha (o baú da etapa).
- **Admin**: no editor da trilha, "Baú do fim da trilha" com "Usar o padrão da faixa" e o prêmio
  próprio (XP e moedas).
- **Dados de criança:** nenhuma tabela nova; os baús entram no `xp_events`/`coin_events`, que já
  estão na remoção, na junção e no inventário do sujeito.
- **Decisões para a dona:** (1) o baú da etapa existe só depois de CURSO (é a soma dos baús das
  unidades); a etapa biblioteca não tem baú, porque as atividades já pagam ao concluir e não há
  prêmio guardado para abrir; (2) as moedas dos baús da trilha entram no teto do dia, como as da
  trilha completa; (3) os valores padrão por faixa acima são uma proposta e mudam no core.

> **B4 substituído pelo B5.** O "baú da etapa" depois de cada curso e o "baú do fim da trilha" do
> B4 deram lugar ao baú no fim de cada UNIDADE (abaixo). As rotas do B4 saíram e as migrations
> 0328/0329 (que não estavam na staging) foram refeitas numa só.

### B5: unidades na trilha

- **Modelo (o mais seguro, sem backfill):** tabela nova `editorial_track_units` (id estável vindo
  do editor, título, posição, prêmio próprio opcional) e `editorial_track_items.unit_id` (nulo =
  a primeira unidade). A trilha sem unidades continua igual: tem uma "Unidade 1" implícita, com o
  id da própria trilha como chave do baú. Nenhum dado existente muda; nada quebra se a migration
  rodar antes do código (as colunas são novas e opcionais).
- **Migration:** `0328_opposite_richard_fisk` (gerada por `db:generate` depois de apagar as 0328 e
  0329 deste ramo e conferir o journal com a origin/staging, que termina na 0327): `library_id`,
  `editorial_track_units`, `unit_id` e `track_chest` nos enums de XP e de moedas. Sem
  `chest_xp/chest_coins` em `editorial_tracks`.
- **Core:** `BandTrackUnitInputSchema`/`BandTrackUnitsSchema` (até 20, sem repetir),
  `bandTrackUnitIssue` (item só em unidade da trilha), `unit` no item, `units` na criação, no patch
  e nas visões; `LearnerTrackUnitView` (título, `start`/`count` nos itens agrupados, feitos e o
  baú); `bandTrackUnitLine` ("Unidade 2 de 4").
- **Prêmio do baú da unidade:** a soma dos baús de módulo dos cursos da unidade (os ainda fechados;
  aberto, todos) mais o prêmio a mais: o que a equipe pôs ou, na unidade sem curso, o padrão da
  faixa (`BAND_TRACK_CHEST_DEFAULTS`). Abrir (`POST /members/band-tracks/:id/units/:unitId/chest/claim`,
  só a criança, unidade feita) abre os baús de módulo de cada curso pelo mesmo caminho do baú do
  módulo (com a conferência de acesso de cada curso, idempotente) e por último grava o
  `track_chest` da unidade (sourceId = unidade; um por unidade e perfil; pode ser zero e só
  marcar o baú aberto). A missão "Abra 1 baú" conta.
- **Admin:** no editor da trilha, "Nova unidade" (a primeira vez transforma a implícita em "Unidade
  1" e acrescenta a "Unidade 2"), renomear, subir/descer, apagar (os itens vão para a anterior),
  mover item entre unidades, subir/descer item dentro da unidade, etapa nova entra na última
  unidade, e o baú de cada unidade com "Usar o padrão" ou prêmio próprio.
- **Kids (7 faixas):** o caminho e a lista da Faísca ao Inventor mostram o título de cada unidade
  ("Unidade 2 de 4 · 1 de 3") e o baú no fim dela (todos "Baú da unidade", do mesmo tamanho; decisão da dona, 12/12); o
  Arquiteto e o Visionário/Realizador mostram o título da unidade antes dos itens e a lista
  "Unidades e baús". Estados fechado/pronto/aberto, o diálogo de baú aberto, o Realizador sóbrio
  ("Unidade concluída"/"Trilha concluída"). A página do curso continua sem baú.
- **Dados de criança:** nenhuma tabela nova de criança (o baú é `xp_events`/`coin_events`, já na
  remoção, junção e inventário).
- **Decisões para a dona:** (1) o prêmio próprio da equipe troca o padrão da faixa e SOMA aos baús
  dos módulos dos cursos da unidade (os módulos são o prêmio do curso e não teriam outro lugar para
  abrir); (2) se o prêmio próprio tiver 0 XP, as moedas não entram (a carteira só ganha com XP no
  motor de hoje); (3) o curso que a criança não acessa mais não segura o baú da unidade (os
  módulos dele ficam fora); (4) a trilha desafio (itens da faixa seguinte) não tem baú.

### B6: a unidade da trilha igual ao módulo do curso

- **Core:** a unidade ganhou `summary` (até 200 letras, opcional) e `animation` (o mesmo
  `ModuleAnimationSchema` do módulo do curso: o `.edi-animation.json` do ediSVG, com o pôster), na
  entrada do editor, na visão do Admin e na leitura da criança (`LearnerTrackUnitView`).
- **Members:** migration gerada `0329_careful_smasher` (`editorial_track_units.summary` com CHECK
  de 200 e `animation` jsonb). O resumo vazio vira nulo; a animação é a referência já conferida
  pelo contrato (a mesma regra da do módulo). Leitura da criança e do Admin com os dois campos; a
  "Unidade 1" implícita não tem nenhum. ⚠️ Na integração com a staging, as migrations 0328 e 0329
  deste ramo saem e são geradas de novo de uma vez (a staging já tem uma 0328 própria).
- **Envio da animação:** o mesmo da do módulo (`ModuleAnimationUploader` → `/api/media/module-animation`
  no BFF do Admin, R2 público em `admin/module-animation/`). Nenhuma rota nova no gateway.
- **Admin:** em cada unidade, título, resumo e o mesmo uploader dos módulos; gravar espera o envio
  terminar.
- **Kids:** da Faísca ao Inventor, o caminho virou um trecho por unidade, como o módulo da página do
  curso: o cabeçalho (título, "Unidade 2 de 4 · 1 de 3", resumo) e o `TrailUnitBody` com a animação
  ao lado do caminho, no lado alternado; o baú no fim. As figuras fixas (o Zappy e o gatinho) saíram
  do caminho; a unidade sem animação fica só com o texto. A Lista, o Arquiteto e o Visionário/Realizador
  mostram o título, o resumo e a animação pequena (`UnitAnimationThumb`) no cabeçalho da unidade. A
  trilha sem unidades continua com o caminho de sempre, agora sem as figuras fixas.
- **Movimento:** o `EdiAnimation` já mostra só o pôster com "reduzir movimento" do aparelho (e com
  economia de dados). Ficou um `TODO(Marco A, integração)` em `faisca-trilha.tsx` e
  `unit-animation.tsx` para seguir também o "Menos movimento" dos Apoios (`useMenosMovimento`).
- **Decisão para a dona:** a trilha antiga sem unidades também perdeu o Zappy e o gatinho do caminho
  (a regra pedia tirar as figuras fixas do mapa); para ganhar animação, basta criar as unidades.

## Marco C final: Aprender, Início, criações, trilha, perfil e ferramentas (12/12/2026)

Branch `qa/faixas-7-marco-c-20261212` (saída da integração com os Marcos A e B, B5/B6 e C3/C4).
Pranchas: `XX-1-Aprender`, `EX/CO/IN/AQ-8-Inicio`, `XX-3`, `XX-7`, `VI-*`, `RE-*`.

### C1. Aprender numa coluna só (7 faixas)

- `app/(app)/trilhas/page.tsx` ficou só com o topo da faixa e o `AprenderLista`
  (`components/kids/faixa/aprender-faixa.tsx`, que também guarda o `FaixaCartao`/`FaixaSecao` das
  outras telas). Ordem: o título (do Arquiteto em diante com o `ComoAprender`, a faixa curta
  recolhível num `<details open>` com "Recolher/Mostrar"), o `ParaFazerDestaque` (até 3, com os
  MESMOS cartões da página `/atividades`, e "Ver tudo"), as trilhas da faixa em lista e "Para
  relembrar" no fim em linhas compactas (nome, "Faixa X", barra e "N de M"). Curso só aparece
  dentro de trilha (decisão da dona, 12/12): o Aprender não tem "Para todas as idades" nem "Seus
  outros cursos"; os cursos antigos da Jornada estão numa trilha livre "para todas as idades", que
  aparece como trilha na lista (`view.free`). A página ainda lê `/members/courses`, só para a aula
  da escola abrir em casa no "Para fazer".
- A lista (`aprenderTrilhas` em `lib/band-tracks.ts`): a trilha em andamento primeiro e maior (o
  bloco verde da Faísca ao Inventor; com a arte do lado do Arquiteto em diante, só a estrela no
  Visionário e no Realizador); sem nenhuma em andamento, a principal da faixa. Cada cartão: área,
  nome, barra "3 de 6 etapas", "Próxima etapa: X" ("· biblioteca inteira" na etapa biblioteca) e
  Continuar (vai direto à próxima etapa) ou Começar/Rever (abre a trilha). O desafio da faixa
  seguinte por último (`aprenderDesafios`: um cartão por trilha de origem, selo dourado "Desafio ·
  faixa X", "XP em dobro", andamento), nunca no Realizador.
- Saíram do Aprender: a liga, as missões, o mapa (`FaiscaTrilha`), o "Caminho/Lista" e a coluna do
  dia. `explorador-aprender.tsx` e `arquiteto-aprender.tsx` foram apagados. O "Para o adulto" já só
  existia no `FaiscaTrilha` (a página da trilha).
- Os dados do "Para fazer" vêm do `readKidsParaFazer` (o mesmo BFF da página); os cursos por id
  saem da leitura de cursos que o Aprender já fazia (sem uma leitura a mais).
- Testes: `community-kids/tests/aprender-lista.test.tsx`, `para-fazer-pagina.test.tsx`,
  `atividades-so-pela-trilha.test.ts`. E2e ajustado, não rodado: `kids-platform-browser.mjs`
  (`/aprender-mais` nas 7 faixas, com a fixture no `AprenderLista`).

### C2. "Seu dia" no Início (Explorador, Construtor, Inventor e Arquiteto)

- `components/kids/home/seu-dia.tsx` (`SeuDia`): um `<aside>` só, com três partes separadas por
  divisórias: a sequência (dias seguidos e a semana; no Arquiteto, "Sua semana" com o XP da semana),
  as missões do dia (até 3; no Arquiteto a lista compacta "a de b") e a liga (divisão, "Você está em
  Nº. Termina no domingo.", a escadinha `escadinhaDaLiga` em `lib/league-info.ts` com quem está logo
  acima e logo abaixo e você destacado, a linha "Sobem até o Nº", quantos sobem e descem e "Ver
  liga"). Parte sem dado ou escondida pelos pais some sem buraco; sem nenhuma, o cartão some.
- O Arquiteto passou a ler as missões (`getMissionsReadonly` no `ArquitetoInicio`). A meta do dia
  em anel do Inventor entra no "Seu dia", junto da sequência (decisão da dona, 12/12). Saíram os cartões avulsos
  (`MissoesCartao`, `LigaCartao`, `DiasCartao`, `MetaDoDiaCartao`, `MinhaSemana`).
- Faísca, Visionário e Realizador: Início sem missões (não mudou).
- Testes: `seu-dia.test.tsx`, `explorador-home.test.tsx`, `inventor-inicio.test.tsx`.

### C2b. A mãozinha de entrar

- `Pointer` (lucide) no lugar da seta: o `FaiscaBloco` (Início, Criar e Meu espaço da Faísca), os
  cartões das galerias do Criar (`creator-gallery-card.tsx`, com e sem faixa) e o "Meu acervo"/"Ver
  todas" do Início do Explorador ao Inventor. O Criar do Arquiteto e o das faixas comuns não tinham
  seta nos cartões. Listas em linhas (Para relembrar, "Para retomar" do Arquiteto) mantêm a setinha.
- Teste: `mao-de-entrar.test.tsx`.

### C2c. O anel da etapa atual

- `faisca-trilha.tsx`: o anel azul-claro (roxo no Inventor) virou um círculo próprio
  (`AnelDoAtual`/`anelDoAtual`) atrás do botão, centrado no conjunto círculo + degrau (folga igual em
  cima e embaixo do conjunto, folga + meio degrau dos lados). O nome embaixo (Faísca) desceu para
  `mt-10` e o nome ao lado (compacta, cartão do Inventor) foi a `100% + 2rem`, sem encostar no anel.
- A página do curso usa outro nó (`kids-node` com o anel animado `kids-ring`): não mudou.
- Teste: `anel-da-etapa-atual.test.tsx`.

### C3b. Miniaturas nas criações e a miniatura do Pensa

- Criar > Minhas criações: o `ArchiveItems` mostra a miniatura do índice da nuvem
  (`MiniaturaDoTrabalho`; régua em `lib/creation-thumb.ts`, a mesma `creationThumb`); na Faísca a
  miniatura é o principal (grande, 8:5) e o nome pequeno embaixo. Sem miniatura, a imagem da
  ferramenta (C7). O Início da Faísca também mostra a miniatura. O Meu acervo, as criações do
  Arquiteto e o Início do Explorador ao Inventor já mostravam a `coverImageUrl`.
- Pensa: `pensaBoardThumb` (`core/src/pensa/board-thumb.ts`): SVG em data URL com um bloco na cor do
  papel na posição de cada registro (grupo em contorno, desenho e imagem em cinza) e as ligações;
  sem texto, imagem ou traço; teto de 20 mil caracteres (sem as ligações se passar; `null` se ainda
  passar). O Members gera e guarda ao salvar (`pensa_boards.thumb`, migration
  `0330_flaky_joshua_kane`, gerada por `db:generate`; apagar zera) e devolve na lista
  (`PensaBoardListSchema.thumb`, opcional). A miniatura chega ao Criar, ao Início, ao Meu acervo, às
  criações do Arquiteto (`boardRead`) e à galeria do Pensa (`MiniaturaDoQuadro`, todas as faixas).
  Quadro salvo antes da migration: o ícone, até o próximo salvamento.
- ⚠️ A lista dos quadros é validada com `strictObject` no Kids e no Pensa: o Members com o campo
  novo antes do Kids com o core novo faria a lista falhar. Publicar o Members e o Kids juntos (o
  core é o mesmo commit).
- Dados de criança: coluna nova na tabela do quadro, que já está na remoção (apaga a linha), na
  junção (`pensa_boards`) e no inventário; a miniatura é derivada do documento, sem conteúdo.
- Testes: `core/src/pensa/board-thumb.test.ts`, `community-kids/tests/miniaturas-das-criacoes.test.tsx`,
  `pensa/src/board/PensaBoardApp.gallery.test.tsx`, `members/tests/db/pensa-board.repository.test.ts`
  (opt-in, pulado aqui sem banco).

### C5. Visionário e Realizador

- O Aprender e o "Para fazer" dessas faixas saíram no C1 (peças comuns que o `visionario.css` e o
  `realizador.css` vestem). A trilha (`trilhas/[id]/page.tsx`, ramo comum) ganhou o topo das pranchas
  VI-3/RE-3 (voltar ao Aprender, nome e objetivo, sem o selo da faixa), "N de M etapas concluídas" e
  ficou sem o "Como aprender" (que mora no Aprender). Baú e apoios já vinham do B5/A3; perfil do A4;
  a ficha e a tentativa da atividade são telas comuns, vestidas pelo tema.
- Realizador sem mascote nas páginas: a figura parada do Zappy (`ZappyStill`) ganhou `data-zappy` e o
  `realizador.css` a esconde em `main[data-sz-pagina]` (o que estiver dentro de
  `[data-zappy-assistente]` fica); o Início comum não põe o ladrilho do mascote no Realizador.
- Teste: `visionario-realizador-c5.test.tsx`.

### C6. Perfil da Faísca

- `faisca-espaco.tsx`: o avatar é um círculo de 160 px (fundo claro, borda branca de 6 px e o
  relevo da faixa), centrado na vertical com o nome, as estrelas e os botões, com folga das bordas.
  O selo da faixa e o aviso do ranking ficam embaixo do nome (`selos`), e o "Editar perfil"
  (`EditarPerfilBotao`, o mesmo modal) junto do "Meu personagem" e do "Meu quarto", no mesmo botão
  branco (`editar`). Na Faísca o cartão de baixo (`ProfileClient`) não aparece mais. As outras faixas
  não têm o cabeçalho com avatar: seguem com o cartão.
- Teste: `perfil-cabecalho-faisca.test.tsx`.

### C7. A imagem de cada ferramenta

- `components/kids/tool-art.tsx` (`ToolArt`): os quatro SVGs aprovados, inline (viewBox 100×100,
  cores próprias, decorativos). Usados no Criar da Faísca (os blocos, no ladrilho branco) e do
  Explorador (cartões), no Criar do Construtor/Inventor (ladrilho claro no lugar do colorido), do
  Arquiteto (a figura grande do cartão) e das faixas comuns (no lugar do bloco de cor com o nome), no
  Início da Faísca (o bloco Criar e as criações sem miniatura), no Início do Explorador ao Inventor
  (as escolhas da primeira vez e as criações sem miniatura), nas criações do Arquiteto sem miniatura
  e na lista do Criar sem miniatura. Os ladrilhos coloridos do menu e os selos de canto seguem com os
  ícones de linha.
- Teste: `imagem-das-ferramentas.test.tsx`.

### Ainda falta do Marco C

- Conferência no app logado, nas 7 faixas (nada foi aberto nesta máquina) e as provas e2e
  (`kids-platform-browser.mjs`) no CI.
- Suítes inteiras e typecheck dos pacotes no CI (aqui: um arquivo de teste por vez e o typecheck do
  members e do community-kids).
