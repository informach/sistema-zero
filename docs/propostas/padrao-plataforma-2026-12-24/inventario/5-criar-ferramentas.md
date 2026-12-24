# 5. Criar e as ferramentas nas sete faixas

Levantamento de 24/12/2026, só leitura, no código `82f415fbe8` (igual à `origin/staging`). Nada foi aberto no
navegador: tudo aqui vem do código. O que não deu para confirmar está escrito "não confirmado".

**Como ler os caminhos.** Tudo parte de `packages/`.

| Sigla | Pasta |
| --- | --- |
| CK | `community-kids/src/components/kids` |
| APP | `community-kids/src/app/(app)` |
| MSC | `member-shell/src/components/creator` |
| UI | `ui/src/components/ui` |
| cromo | `ui/src/styles/tool-chrome.css` |
| fx | `ui/src/styles/faixa-faisca.css` |

**Faixas:** FA Faísca, EX Explorador, CO Construtor, IN Inventor, AR Arquiteto, VI Visionário, RE Realizador.

**Resumo em cinco frases.**
1. A página Criar tem cinco desenhos. As galerias têm quatro: Faísca, Explorador, a comum do Construtor ao Visionário e a
   original do Realizador (em Pinta, Molda e Estúdio).
2. Faísca e Explorador já têm as quatro ferramentas parecidas entre si. O Explorador usa um componente só; a Faísca
   usa quatro cópias.
3. Do Construtor em diante as ferramentas deixam de ser iguais: o Estúdio tem "⋯", Pinta e Molda têm três botões à
   vista, o Pensa só abre.
4. A régua de tamanho por faixa já existe (`community-kids/src/app/faixa-tokens.css:22-96`), mas quatro conjuntos de
   estilo não a leem.
5. Cenários não tem versão de faixa nenhuma na galeria.

### O que é da ferramenta e o que é da plataforma

| É da ferramenta (não muda por padronização) | É moldura da plataforma (deve ser igual nas cinco) |
| --- | --- |
| Palco, tela de desenho, mesa 3D, quadro de ideias | Voltar, menu, título, Ouvir, Apoios, Me ajuda |
| Trilho e caixas de instrumentos | Selo de guardado e nuvem |
| Modos do Estúdio (Blocos, Ponte, Código), Rodar e Parar | Nome da criação e trocar o nome |
| Camadas, quadros, vistas, movimentos | Galeria inteira: herói, cartão, "⋯", busca, filtros, vazio, erro, espera |
| Tipos de criação do "criar novo" (o conteúdo das opções) | A forma do "criar novo" (página ou janela, passos, botão) |
| Painéis da faixa: Plano, Versões, Registro, Decisões, Proposta, Entrega (o conteúdo) | Onde os painéis ficam na barra e como a janela deles abre |
| Extensões e exportações próprias | Janelas, confirmações, avisos, desfazer |
| | Ferramenta bloqueada, indisponível, erro ao abrir |
| | Tela de jogar: barra, espera, falha |

---

## 1. Telas e estados

Legenda: **P** próprio da faixa, **H** herdado de outra faixa, **C** comum, **não tem**.

### 1.1 Página Criar (`APP/criar/page.tsx`)

| Tela ou estado | FA | EX | CO | IN | AR | VI | RE |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Página inteira | P `FaiscaCriar` (l.219-262) | P `CriarDoExplorador` (l.263-296) | P (l.297-441) | H do CO, com mais um cartão | P (l.95-218) | C (l.442-541) | C, igual ao VI |
| Topo | `FaiscaCabecalho` com Ouvir e Apoios | `ExploradorTopo` com Ouvir e Apoios | `ConstrutorTopo` e "Novo projeto" | H do CO | título 38px e "Nova criação" em `aq-botao` | `KidsPageHeader` e "Nova criação" em `sz-btn-gradient` 48px | igual ao VI |
| Continuar de onde parou | P, botão verde (`CK/faisca/faisca-criar.tsx:141`) | P, herói com botão amarelo (`CK/explorador/criar.tsx:157`), some no celular (:165) | não tem | não tem | não tem | não tem | não tem |
| Escolha da ferramenta | 4 blocos coloridos 2x2, nome da ação ("Desenhar") | 4 blocos coloridos com ilustração | cartões brancos na horizontal, 2 colunas, selo de nível | H do CO | cartões `aq-carta`, 4 colunas | cartões `kids-carta` | igual ao VI |
| Ordem das ferramentas | Pinta, Molda, Estúdio, Pensa | Estúdio, Pinta, Molda, Pensa | lista de `page.tsx:42-46` | igual ao CO | `CK/arquiteto/ferramentas.ts:9-12` | `page.tsx:42-46` | igual ao VI |
| Ferramenta fechada na página | cadeado e "Chame um adulto" (:113) | cartão branco com o motivo e botão (:228) | cartão com `opacity-60` | H do CO | cartão próprio | `opacity-60` | `opacity-60` |
| Ferramenta que não abre agora | bloco cinza (:84-98) | cartão com "Tentar de novo" | mesma do fechado | H | mesma do fechado | mesma | mesma |
| Minhas criações | grade com "Ver mais" (:185) | grade e página própria `/criar/acervo` | "Meu acervo" em linhas (`CK/construtor/construtor-acervo.tsx`) e "Ver por ferramenta" | H do CO, com hora e tamanho do arquivo | `ArquitetoCriacoes` e "Organizar e arquivar criações" | `CreatorWorks` | igual ao VI |
| Opções da criação | não tem na página | "⋯" 52px e janela "Abrir / Ver no Estúdio" (:348) | não tem na linha; dentro de `CreatorWorks` | H | dentro do recolhido | `CreatorWorks` | igual ao VI |
| Vazio | "Ainda não tem criação aqui...", sem botão | "Suas criações vão ficar aqui" | texto do acervo | H | texto próprio | `CreatorWorks` | igual |
| Falha ao carregar | "Suas criações não vieram agora. Elas continuam guardadas." | `CriacoesNaoVieram` | aviso próprio | H | aviso próprio | aviso do `CreatorWorks` | igual |
| Oficinas ao vivo | não tem aqui | em Meu espaço | tem | tem | tem | tem | tem |
| Ouvir a página | tem | tem | não tem | não tem | não tem | não tem | não tem |
| Celular | uma coluna | uma coluna, sem o Continuar | uma coluna | H | uma coluna | uma coluna | igual |

### 1.2 Galeria de cada ferramenta

| Ferramenta | FA | EX | CO | IN | AR | VI | RE |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Estúdio | P `studio/src/projects/faisca/FaiscaGamesGallery.tsx` | `ExploradorGaleria` comum às quatro | C `studio/src/projects/ProjectList.tsx:1067-1400`, em tabela | igual ao CO | C, em cartões | C, cartões de portfólio | original, sem faixa: cartões e o cartão "Novo" |
| Pinta | P `pinta/src/components/gallery/faisca/FaiscaDrawingsGallery.tsx` | igual | C `pinta/src/components/gallery/GalleryScreen.tsx:1275+`, em tabela | igual ao CO | C, em cartões | C, portfólio | original, igual ao Estúdio |
| Molda | P `molda/src/components/gallery/faisca/FaiscaModelsGallery.tsx` | igual | C `molda/src/components/gallery/GalleryScreen.tsx:619-953`, em tabela | igual ao CO | C, em cartões | C, portfólio | original, igual ao Estúdio |
| Pensa | P `pensa/src/board/faisca/FaiscaGallery.tsx` | igual (`ExploradorIdeasGallery`) | C `pensa/src/board/PensaBoardApp.tsx:671-1005`, em tabela | igual ao CO | C, em cartões | C, portfólio | **com faixa**: tabela com o tipo |
| Cenários | comum sem faixa `molda-cenarios/src/oficina/telas/Inicio.tsx:137-387` | igual | igual | igual | igual | igual | igual |

Tabela, cartão ou portfólio sai de `creatorGalleryLayout` (`UI/creator-gallery-band.tsx:96-113`). No Realizador, Pinta,
Molda e Estúdio não recebem a faixa (`core/src/creator-tools/band-visual.ts:45-49`) e caem na galeria sem faixa; só o
Pensa vira tabela. Na mesma faixa, duas galerias diferentes.

O Explorador desenha as quatro com `UI/creator-gallery-band-explorador-galeria.tsx:159`. É a prova de que uma
galeria só atende as quatro ferramentas.

### 1.3 O que cada galeria oferece

| Função | FA (4 iguais) | EX (4 iguais) | CO a RE: Estúdio | CO a RE: Pinta e Molda | CO a RE: Pensa | Cenários |
| --- | --- | --- | --- | --- | --- | --- |
| Título | nome da criação | nome da criação | "Meus jogos" | "Meus desenhos" e "Meus modelos" | "Pensa", com a marca | próprio |
| Continuar | tem | tem | **não tem** | **não tem** | **não tem** | não tem |
| Abrir | toque no cartão | toque no cartão | cartão e botão "Abrir" | só o cartão | "Abrir quadro" | cartão |
| Mudar o nome | **não tem** | janela | no próprio cartão, dentro do "⋯" | botão à vista, janela `RenameDialog` | **não tem na galeria** | ícone de lápis |
| Fazer cópia | "Fazer uma cópia" | tem | "Duplicar" no "⋯" | botão à vista | **não tem na galeria** | **não tem** |
| Tirar | "Tirar daqui", Desfazer 6 s | "Tirar daqui", "Trazer de volta" 6 s e caixa de 30 dias | "Apagar", confirmação, definitivo | "Apagar", confirmação, definitivo | só dentro do quadro (`PensaBoardApp.tsx:1373-1386`) | ícone de lixeira, `DialogoDeApagar` |
| Baixar ou exportar | não tem | "Baixar" (Estúdio) | "Exportar" no "⋯" | "Baixar tudo" e no editor | "Baixar quadro" dentro do quadro | "Exportar" no editor |
| Trazer arquivo | não tem | "Tem uma ideia num arquivo?" (Pensa) | "Importar" | "Trazer de volta", "Trazer foto", "Importar projeto" | "Abrir cópia de um quadro" (:811, :899, :985) | importar próprio |
| Compartilhar | no editor | "Mostrar no Mural" | no editor | "Usar no Estúdio" no editor | não tem | não tem |
| Busca | não tem | a partir de 13 itens (:55) | tem | tem | não tem | tem |
| Ordenar e filtrar | não tem | não tem | tem | tem, filtros próprios | não tem | abas Mundos e Bibliotecas |
| Mostrar mais | depois de 6 | depois de 24 (:56) | não confirmado | não confirmado | não confirmado | não confirmado |
| Data | não mostra | "hoje, ontem" | `creatorGalleryWhen` (:434) e "Atualizado em 06/08/2026, 20:13" no cartão comum | `creatorGalleryWhen` | dd/mm/aaaa (:865, :946) | não confirmado |
| Ouvir | sempre | sempre | só "Ouvir orientação", quando ligado nos Apoios | igual ao Estúdio | igual ao Estúdio | não tem |
| Menu lateral visível | sim | sim | recolhido | recolhido | recolhido | recolhido |

O menu lateral vem de `galleryNav` em `MSC/focus-mode.tsx:146`: só Faísca e Explorador ficam com ele aberto na
galeria.

### 1.4 Criar novo

| Ferramenta | FA | EX | CO | IN | AR | VI | RE |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Estúdio | blocos direto; `CenaVivaStartDialog` com palco 2D ou mesa 3D | páginas de escolha, passo a passo | janela `NewProjectModal` | janela | janela com lista de passos (`NewProjectModal.tsx:199, 317-322`) | janela | janela |
| Pinta | começos prontos | páginas de escolha | janela `NewAssetDialog.tsx:422` | janela | janela | janela | janela original |
| Molda | começos prontos; "Mais opções com um adulto" (`NewAssetDialog.tsx:336`) | páginas de escolha | janela larga (:269) | janela | janela | janela | janela original |
| Pensa | histórias prontas | páginas de escolha | cartões na galeria | cartões | cartões | cartões | cartões |
| Cenários | `DialogoDeNome` | igual | igual | igual | igual | igual | igual |

### 1.5 Editores: a barra de cima

| Editor | FA | EX | CO | IN | AR | VI | RE |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Estúdio (`studio/src/components/layout/Topbar.tsx:698-860`) | C com tamanhos da faixa, sem Ponte, Zappy e "⋯"; tela cheia | C, 80px, duas linhas no celular (`studio.css:3015, 3092`) | C | C | C | C | original |
| Pinta, personagem e cenário de traço | P 96px | H 84px | H 76px | H 68px (`InventorEditor.tsx:631-711`) | P (`ArquitetoEditor.tsx:903-983`) | P (`VisionarioEditor.tsx:1059-1141`) | original |
| Pinta, desenho de pixel | P `FaiscaPixelEditor.tsx:914-1009` | H | H | H | H | H | original |
| Pinta, peças, mapa e conjunto de pixel | P ou H | P ou H | **comum** `EditorScreen.tsx:686-727` | **comum** | **comum** | **comum** | original |
| Molda, personagem e objeto | P `FaiscaSceneBar` 96px (`FaiscaSceneWorkshop.tsx:716-760`) | H 84px | H 76px | H 68px | H, toque 50 (`molda.css:6661`) | H, régua da faixa (:7291) | original `SceneWorkshopBar.tsx:240-297` |
| Molda, céu e textura | `EditorTopBar.tsx:130-152` | igual | igual | igual | igual | igual | igual |
| Pensa | P `FaiscaBoard` | **comum** `PensaBoardApp.tsx:1005-1390` | comum | comum | comum | comum | comum |
| Cenários | comum `Oficina.tsx:1540-1740`, com ajuste para a Faísca (`oficina-regras.css:833-860`) | comum | comum | comum | comum | comum | comum |

**Tela cheia (sem menu, sem barra de cima do app):** Pinta e Molda da Faísca ao Visionário
(`MSC/faisca-tool-host.ts:54-58`). Estúdio só na Faísca (`MSC/studio-full-client.tsx:831-838`). Pensa nunca. Realizador nunca.

**Painéis por faixa na barra (de propósito):**

| | FA | EX | CO | IN | AR | VI | RE |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Pinta | Apoios | Apoios | Plano, Versões, Apoios, Conferir | Plano, Versões, Registro, Arquivo, Apoios | Decisões, Versões, Arquivo, Apoios | Proposta, Decisões, Versões, Entrega, Apoios | os do original |
| Molda | Apoios | Apoios | Plano, Versões, Apoios, Conferir | Plano, Versões, Registro, Arquivo, Apoios | os do IN e Decisões | Proposta, Decisões, Versões, Entrega, Apoios | os do original |
| Estúdio | nenhum | Versões (`ExploradorVersoes`) | os do comum | os do comum | os do comum | os do comum | os do original |
| Pensa | nenhum | "Mais" | "Mais" | "Mais" | "Mais" | "Mais" | "Mais" |

No Explorador, Versões está na barra do Estúdio e não na do Pinta e do Molda.

### 1.6 Entorno, bloqueio, espera, missão

| Tela ou estado | FA | EX | CO | IN | AR | VI | RE |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fora do acesso | C `KidsLockedProduct` | P `CK/explorador/ferramenta-fechada.tsx` | C | C | C | C | C |
| Ferramenta de outra faixa | C `KidsBandLockedTool` | P, mesmo arquivo | C | C | C | C | C |
| Estúdio sem blocos liberados | C `KidsStudioWithoutTools` | P `EstudioSemBlocos` | C | C | C | C | C |
| Acesso não conferido agora | `KidsAccessUnavailable` com variante da Faísca | P `FerramentaNaoAbriu` | C | C | C | C | C |
| Cenários sem permissão | 404, sem cartaz (`APP/molda/cenarios/page.tsx`) | 404 | 404 | 404 | 404 | 404 | 404 |
| Espera de abrir a ferramenta | `EsperaDaFaixa`, cena com Zappy | cena com Zappy | cena com Zappy | cena com Zappy | `CartaoDeEspera` | cartão | cartão |
| Espera dentro da galeria | própria | `EsperaDaGaleria` (:867) | texto ou esqueleto | idem | idem | idem | idem |
| Falha ao abrir | mistura do sistema de estados e avisos soltos | idem | idem | idem | idem | idem | idem |
| Missão bloqueada (Pensa) | `PensaMissionBlocked`, igual | igual | igual | igual | igual | igual | igual |
| Guia da missão | `UI/pensa-mission-panel.tsx`, igual | igual | igual | igual | igual | igual | igual |
| Sair com mudança por guardar | Molda: `SceneExitControl` em todas; Pinta: o voltar guarda antes ("Guardando seu desenho…", `copy.ts:703`); Pensa: voltar desligado enquanto guarda (`PensaBoardApp.tsx:715`) | igual | igual | igual | igual | igual | igual |
| Festa de terminar | Molda `FaiscaFesta.tsx` (por cima da tela); Pinta `ProntoDaFaixa.tsx` (janela) | igual à FA | fora da aula há Conferir no lugar do "Pronto!"; na aula tem festa | só na aula (no pixel do Pinta, sempre) | igual ao IN | igual ao IN | não tem |
| Ferramentas conquistadas | `CK/tools-celebration.tsx`, igual | igual | igual | igual | igual | igual | igual |
| Minhas ferramentas no perfil | `CK/my-tools.tsx`, igual | igual | igual | igual | igual | igual | igual |

### 1.7 Tela de jogar

| Tela | FA | EX | CO a RE |
| --- | --- | --- | --- |
| Ver meu jogo (da aula ou do perfil) | `LocalGamePlayer` em `MSC/public-player.tsx:177`, barra na :529-540 | igual | igual |
| Jogo publicado, link aberto | `PublicPlayer` (:541-618) | igual | igual |
| Só jogar pela galeria | não tem | P `ExploradorPlay.tsx`, tela azul, fecha com X | não tem |
| Ver o exemplo pronto | não tem | P `VerPronto`, janela com Rodar e Parar | não tem |
| Jogar dentro do editor | tela cheia da Faísca | editor | editor |
| Espera, jogo guardado, erro | `EsperaDaFaixa`; `DORMANT_TITLE` (:50-52); erro sem botão | igual | igual |

### 1.8 Celular e tablet

| Situação | O que o código faz |
| --- | --- |
| Estúdio no celular, Explorador | aviso "Para mudar os blocos, abra no computador ou no tablet." (`ExploradorGamesGallery.tsx:448-463`). Outras faixas: não há o mesmo aviso na galeria |
| Molda sem 3D no aparelho | "Este computador não abre o 3D." (`ExploradorModelsGallery`, :384). Outras faixas: aviso próprio do editor |
| Barra do Estúdio, Explorador | duas linhas no celular; 48px no tablet deitado (`studio.css:3069-3080`) |
| Pinta e Molda | barra compacta própria por faixa (`pinta.css:1684, 2209, 5654, 5781`) |
| Página embarcada | altura travada e espaço de 96px embaixo para as abas (`CK/main-container.tsx`) |
| Continuar da página Criar | some no celular só no Explorador (`CK/explorador/criar.tsx:165`) |

---

## 2. O que está diferente sem motivo

### 2.1 Voltar: 9 desenhos

| Onde | Desenho | Fonte |
| --- | --- | --- |
| Galerias e Cenários | quadrado no toque da faixa, canto 12px, seta 20px | `.sz-tool-back` cromo:407 |
| Explorador, criar e galeria | quadrado 52px, canto 17px, branco, linha 2px e degrau 4px | `.xg-voltar` `explorador-criar.css:58` |
| Explorador, demais páginas | quadrado 52px, canto 16px | `VoltarPara` `CK/explorador/pagina.tsx:158-180` |
| Pinta por faixa | quadrado no toque da faixa, canto da faixa | `.pin-faisca-ib` `pinta.css:1245` |
| Molda por faixa | igual ao do Pinta, copiado | `.mld-fx-ib` `molda.css:4116` |
| Estúdio | **círculo** creme 40 ou 44px, branco quando há faixa | `.sz-bar-back__circle` `studio.css:497, 2957` |
| Molda comum | botão sem fundo com o texto "Voltar" | `EditorTopBar.tsx:130-152` |
| Pensa | pílula 44px com degrau 4px | `pz-btn--square`, `ScreenHeader.tsx:39` |
| Ver meu jogo | pílula 56px com texto, linha 2px | `LOCAL_BUTTON` em `public-player.tsx` |

Além destes, `KidsBackButton` (pílula branca de 52px com círculo creme) nas páginas da plataforma, e o X no lugar
do voltar em "Só jogar". O texto também muda: "Voltar para Meus desenhos" (Faísca, `pinta/src/core/copy.ts:1459`),
"Voltar para Minhas criações" (Construtor e Inventor, :1627, :1962), "Voltar" (editor comum), "Voltar para Criar"
(galeria), "Voltar aos quadros" (Pensa, `PensaBoardApp.tsx:713`), "Voltar ao Molda" (Cenários).

### 2.2 Botão principal: 11 desenhos

| Desenho | Altura, canto, degrau, cor | Fonte |
| --- | --- | --- |
| `.fx-botao` | 68px, 22px, 6px, cor da área | fx:228 |
| `.fx-botao--g` | 84px, letra 28px | fx:257 |
| `.xg-botao` amarelo | 70px | `explorador-criar.css:180` |
| `.sz-tool-band-start` | `--fx-toque-g`, pílula, degrau da faixa | cromo:1859 e 2150+ |
| `.sz-tool-pill--primary` | toque da faixa, pílula | cromo:488 |
| `.aq-botao` | 52px, 14px, 4px | `arquiteto.css:203` |
| `.pz-btn` | 44px, pílula, 4px | `pensa.css:217` |
| `.sz-bar-pill--primary` | 44px | `studio.css:769` |
| `.pin-bar-btn` | pílula chapada, sem degrau | `pinta.css:217` |
| `bg-primary` do Tailwind | 44px, pílula, sem degrau | `pensa-mission-blocked.tsx`, clientes |
| `sz-btn-gradient` | 48px, degradê | Criar de VI e RE, `my-tools.tsx`, `tools-celebration.tsx` |

A cor da ação "Continuar" também muda: verde na Faísca, amarelo no Explorador, cor da ferramenta no Construtor em
diante. "Pronto!" é verde `#0b7a54` com degrau `#005639` no Pinta e no Molda.

### 2.3 Começar uma criação: 5 nomes

- Página Criar: "Novo projeto" (CO, IN), "Nova criação" (AR, VI, RE), nenhum botão (FA, EX, onde os blocos já criam).
- Galerias do CO e do IN: "Novo projeto" nas quatro (`UI/creator-gallery-band.tsx:143-167`).
- Galerias do AR em diante: "Novo projeto" no Estúdio, "Criar novo" no Pinta e no Molda, "Nova ideia" no Pensa (:121-126).
- Cenários: "Criar mundo" (`molda-cenarios/src/oficina/copy.ts:19`).

### 2.4 O item da galeria: 3 jeitos dentro da mesma faixa

Do Construtor ao Realizador:

- **Estúdio** (`studio/src/components/projects/ProjectCard.tsx:415`): "⋯" de 44px (56px no bloco), nome em até duas
  linhas (:404), etiquetas de linguagem, botão "Abrir" na largura toda.
- **Pinta e Molda** (`AssetCard.tsx` de cada um): três botões à vista, nome em uma linha com reticências (Pinta :633,
  Molda :146), sem "Abrir".
- **Pensa**: só "Abrir quadro", data em dd/mm/aaaa.

⚠️ **Contradição a resolver com a Helena.** Os dois `AssetCard.tsx` registram que o menu "⋮" foi testado e rejeitado
por ela (Pinta :11-13, Molda :109-110). Hoje Faísca, Explorador e o Estúdio inteiro usam "⋯".

### 2.5 Tirar uma criação: 3 comportamentos

1. Faísca: "Tirar daqui", some na hora, Desfazer por 6 s (`FaiscaGamesGallery.tsx:40`). Sem caixa.
2. Explorador: "Tirar daqui", "Trazer de volta" por 6 s e caixa de 30 dias.
3. Construtor em diante: "Apagar", pergunta antes, sem volta.

A faixa mais velha tem menos proteção que a mais nova.

### 2.6 Selo de guardado: 9 desenhos e 4 textos

| Onde | Texto | Medida |
| --- | --- | --- |
| Pinta por faixa `.pin-faisca-selo` (`pinta.css:1306`) | Guardado | 15px, `#dcf0e4` e `#0b7a54`, erro `#a3261d` |
| Molda por faixa `.mld-fx-saved` (`molda.css:4085`) | Guardado | mesma cor, erro `#b42318` |
| Pinta comum `.pin-bar-seal` (:289) | Salvo (`copy.ts:658`) | 28px, letra 13px |
| Molda comum `SaveBadge` | Salvo (`molda/src/core/copy.ts:1634`) | 32px, letra 12px |
| Molda original `.mld-save-status` (:548) | Salvo | 30px, abre um recolhido |
| Estúdio `SavePill` | Salvo (`pt-BR.ts:242`), "Salvando…" (:52) | 40px |
| Galerias `.sz-tool-status` (cromo:701) | Guardado na conta | toque da faixa |
| Explorador, galeria | Tudo guardado | próprio |
| Pensa | "Guardando…", "Edição nesta janela" (:728) | texto cinza solto |

### 2.7 Janela: 6 famílias

`Dialog` do Pinta e do Molda (o mesmo arquivo copiado: canto 16px, linha 2px, X de 44px), `Modal` do Estúdio
(`studio/src/ui-internal/Modal.tsx`: 640px, título pequeno), `Janela` do Explorador (`.xg-janela`, com figura, Ouvir
e ações grandes), `sz-modal` do Kids, os recolhidos do Pensa e os diálogos próprios do Cenários.
Contagem de arquivos com `role="dialog"` na área: Estúdio 10, Pinta 5, Molda 5, Pensa 8, `ui` 4, Kids 13, member-shell 1.

### 2.8 Ajuda: 5 formas

"Me ajuda" da plataforma (texto por faixa, `kidsPlatformPresentation(band).helpLabel`), botão amarelo de ajuda no
Pinta e no Molda (vira branco com texto `#1343b8` no Inventor, `pinta.css:3157`), painel do Zappy no Estúdio
(`ZappyPanel.tsx`), "Pedir uma ideia ao Zappy" recolhido no Pensa e "Pedir orientação à equipe" só no Visionário.
Cenários não tem ajuda própria de faixa.

### 2.9 Terminar: 5 nomes e regra que muda

"Pronto!", "Conferir", "Compartilhar", "Testar" (Cenários) e nada (Pensa).

No Molda, "Pronto!" existe na Faísca e no Explorador, vira "Conferir" no Construtor e some do Inventor em diante fora da
aula (`FaiscaSceneWorkshop.tsx:24-33`). No Pinta do Inventor em diante, o editor de traço mostra "Pronto!" **só na aula**, e o editor de pixel mostra
**sempre** (`FaiscaPixelEditor.tsx:914-1009`). A ordem dos botões também muda entre os dois: no pixel as carinhas vêm
antes e desfazer e refazer depois do espaço. Mesma ferramenta, mesma criança, duas barras.

### 2.10 Tentar de novo: 3 textos

"Tentar de novo" aparece em toda a área. "Tentar novamente" ainda existe em `studio-full-client.tsx:958, 1020`,
`molda-client.tsx:542`, `studio-pro-client.tsx`, `creator-presentation-controls.tsx` e no Pinta (`copy.ts:1540`).
"Recarregar" aparece no Estúdio, Molda, Cenários e Kids. No mesmo `molda-client.tsx` há "Tentar de novo" (:521) e
"Tentar novamente" (:542).

### 2.11 Trazer arquivo: 5 nomes

"Importar", "Importar projeto", "Trazer foto", "Trazer de volta", "Abrir cópia de um quadro".

### 2.12 Fundo e cabeçalho da galeria

- Faísca: página lisa com herói. Explorador: página lisa com herói de duas metades. Construtor em diante: três
  faixas coloridas (creme, céu, lilás). Cenários: as três faixas, sem Zappy.
- Pensa usa `ScreenHeader` com a marca da ferramenta (`ScreenHeader.tsx:49`); as outras três usam `sz-tool-header`.

### 2.13 Cor da ferramenta: duas tabelas

| | `APP/criar/page.tsx:42-46` | `CK/arquiteto/ferramentas.ts:9-12` e Explorador |
| --- | --- | --- |
| Estúdio | `#1b5cf3` | `#1b5cf3` |
| Pinta | `#6b3fd1` | `#6d3bf5` |
| Molda | `#0e7c86` | `#0e7c86` |
| Pensa | `#d97a00` | `#b55a00` |

A tabela da direita também é a de `FAISCA_COR` (`CK/faisca/faisca-parts.tsx:16-28`), a melhor base. A da esquerda só pinta o
fundo claro da figura em VI e RE. O cromo do Família repete os valores da esquerda (:2537-2558).

### 2.14 Nome do lugar das criações

"Minhas criações" (FA, EX, AR, VI, RE), "Meu acervo" (CO, IN), "Por ferramenta" (subtítulo).

### 2.15 Data

Quatro formatos: "hoje, ontem, há 3 dias" e depois dd/mm/aaaa (galerias); "hoje, ontem, segunda" (acervo do CO); "ontem
às 19h40" (acervo do IN); sempre dd/mm/aaaa (Pensa).

### 2.16 Espera e falha fora do sistema comum

O sistema de estados existe (`member-shell/src/components/estados/estados-da-faixa.tsx` e `CK/faixa/esperas.tsx`).
Ficam de fora: `pinta-client.tsx:590-630`, `molda-client.tsx:521-548`, `studio-full-client.tsx:853-975, 1005-1064`,
`pensa-client.tsx:421`, `pensa-mission-blocked.tsx`, `studio-pro-client.tsx:301, 315`, `PensaBoardApp.tsx:791` e as
galerias do Construtor em diante (`GalleryScreen.tsx:1380-1395` do Pinta).

### 2.17 Código repetido que gera a bagunça

- Galeria da Faísca em quatro cópias, cada uma com o seu CSS: 75 seletores `sz-fx`, 81 `pin-fx`, 85 `mld-fxg`,
  107 `pz-fxg`.
- `HostBackLink`, `HostMenuButton` e `HostCloudStatus` copiados em cada pacote de ferramenta.
- `ui/Dialog.tsx` copiado entre Pinta e Molda, já com pequenas diferenças.
- Estilos que **não** leem os tamanhos da faixa: `fx-*`, `xg-*`, `aq-*`, `pz-*`, `KidsBackButton`, `sz-btn-gradient`.

---

## 3. O que muda de propósito por faixa e onde a escadinha quebra

### 3.1 A régua que já existe

`community-kids/src/app/faixa-tokens.css:22-96`, letra em `cromo:2156-2170`.

| | Toque | Botão grande | Ladrilho | Canto | Degrau | Linha | Letra |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FA | 68 | 84 | 52 | 22 | 5 | 2 | 20 |
| EX | 58 | 70 | 44 | 18 | 5 | 2 | 18 |
| CO | 52 | 62 | 38 | 16 | 4 | 2 | 17 |
| IN | 50 | 58 | 36 | 15 | 4 | 2 | 16 |
| AR | 44 | 52 | 32 | 14 | 4 | 1,5 | 15 |
| VI | 44 | 48 | 28 | 12 | 2 | 1 | 15 |
| RE | 40 | 44 | 24 | 10 | 0 | 1 | 15 |

"Botões maiores" (Apoios) sobe um degrau; na Faísca vai a 84 e 96. Esta tabela já é a escadinha pedida. Falta todos
os componentes lerem dela.

### 3.2 O que muda de propósito e deve continuar

- Faísca: ouvir em tudo, poucas opções, nada de arquivo, sem renomear.
- Explorador: refazer, mudar o nome, caixa de 30 dias, páginas de escolha, Versões no Estúdio.
- Construtor: Plano, Versões e Conferir; filtros, ordem e tabela na galeria.
- Inventor: Registro e Arquivo.
- Arquiteto: Decisões.
- Visionário: Proposta e Entrega; portfólio.
- Realizador: Pinta, Molda e Estúdio **originais**, por decisão registrada de 18/12/2026
  (`creatorToolIsOriginalForBand` em `core/src/creator-tools/band-visual.ts`, aplicado em
  `use-creator-presentation-state.tsx:51-52`). O Pensa ficou fora dessa decisão.

### 3.3 Onde a escadinha quebra

| Passagem | O que acontece | Tamanho do baque |
| --- | --- | --- |
| FA para EX | Continuar passa de verde para amarelo; Pensa sai da tela própria e cai no quadro comum | médio |
| **EX para CO** | herói vira três faixas coloridas e os cartões viram tabela; some o Continuar da galeria e da página Criar; "⋯" some no Pinta e no Molda; caixa de 30 dias some; criar novo sai de página e vira janela; menu lateral recolhe; Ouvir some; peças e mapas do Pinta caem no editor comum | **o maior** |
| CO para IN | quase nada; bom exemplo de escadinha | pequeno |
| IN para AR | página Criar troca de kit (`fx-*` para `aq-*`), "Meu acervo" volta a "Minhas criações", some o Zappy da espera; a galeria sai de tabela e volta a cartões | médio |
| AR para VI | página Criar volta ao desenho comum antigo, com `sz-btn-gradient` | médio |
| **VI para RE** | Pinta e Molda perdem a tela própria e a tela cheia; voltam ao editor e à galeria originais, e só o Pensa fica com a faixa | grande, mas é decisão dela |

A galeria faz ziguezague: cartões (EX), tabela (CO, IN), cartões (AR, VI), tabela (só o Pensa no RE).

A oficina do Molda é o melhor exemplo de escadinha certa: um componente (`FaiscaSceneBar`) e classes que se somam de
faixa em faixa (`molda.css:6661, 7291`).

---

## 4. Padrão sugerido

Sempre um desenho que já existe. "Varia" diz o que muda por faixa.

| Função | Vale em todas | Base existente | Varia por faixa |
| --- | --- | --- | --- |
| Tamanhos | a régua de `faixa-tokens.css` | cromo já lê | os números da tabela 3.1 |
| Voltar | quadrado branco, linha e degrau, só a seta | `.pin-faisca-ib` e `.xg-voltar` | tamanho, canto e degrau |
| Texto do voltar (para leitor de tela e dica) | "Voltar para" e o nome do lugar | copy atual da galeria | igual |
| Fechar janela | X quadrado, à direita | `.xg-fechar` | tamanho |
| Botão principal | um por tela, com degrau | `.fx-botao` lendo a régua | tamanho; degrau zero no RE |
| Botão secundário | branco com linha | `.fx-botao--branco` | tamanho |
| Ouvir | `ZappyOuvirButton` | já é um só no Kids | à vista FA e EX; ligado pelos Apoios nas outras |
| Topo da galeria | voltar, título, Ouvir, selo, Apoios, Me ajuda | `Topo` do kit do Explorador | título menor; Ouvir conforme Apoios |
| Continuar | herói de duas metades com um botão | `ExploradorGaleria` | altura; do AR em diante vira linha compacta |
| Começar | os tipos de criação à vista | `Comecos` do Explorador | FA e EX blocos; CO em diante botão "Criar novo" e os tipos na página de escolha |
| Cartão | imagem, nome em até duas linhas, quando, "⋯" | `ExploradorGaleria` com o nome do Estúdio (`line-clamp-2`) | colunas; cartões em todas, e a tabela como segunda forma de ver do CO em diante |
| Ações do item | mesma lista e mesma ordem nas cinco: Abrir, Mudar o nome, Fazer uma cópia, Baixar, Tirar daqui | janela de opções do Explorador | FA sem nome e sem baixar; CO em diante completa |
| Tirar | some, "Trazer de volta" por 6 s, caixa de 30 dias | Explorador (`-caixa`) | FA sem ver a caixa |
| Busca, ordem, filtro | aparecem a partir de 13 itens | regra do Explorador (:55) | filtros do CO em diante |
| Vazio | Zappy, frase, botão de começar | `CreatorGalleryEmpty` com botão | sem Zappy no RE |
| Espera | cena da faixa | `CK/faixa/esperas.tsx` | cena até IN, cartão do AR em diante |
| Falha | `estados-da-faixa` com "Tentar de novo" e voltar | member-shell | cena ou cartão |
| Bloqueio | voltar, motivo escrito e um botão | `CK/explorador/ferramenta-fechada.tsx` | tamanho e Ouvir |
| Janela | figura, título, frase, Ouvir, X, ações | `Janela` do Explorador com `use-modal-a11y` | tamanho; sem figura do AR em diante |
| Selo de guardado | "Guardado", "Guardando…", "Não guardou" | cor de `.pin-faisca-selo`, verde um pouco mais escuro | tamanho |
| Barra do editor | três zonas fixas (ver ficha 6.6) | `FaiscaSceneBar` | altura e quais painéis aparecem |
| Terminar | "Pronto!" na aula e na missão; fora delas não aparece | regra do IN no traço | igual, nas cinco |
| Aviso rápido | faixa escura `#0f1a33` com uma ação | `Aviso` do Explorador | tamanho |
| Tela de jogar | uma barra: Voltar, nome, Jogar de novo, Tela cheia, Controles | `LocalGamePlayer` | tamanho; texto nos botões até IN |
| Cor da ferramenta | Estúdio `#1b5cf3`, Pinta `#6d3bf5`, Molda `#0e7c86`, Pensa `#b55a00` | `ferramentas.ts` | igual |
| Data | "hoje", "ontem", "há 3 dias"; depois de uma semana, "6 de agosto" | `creatorGalleryWhen` (:434) | hora do IN em diante |
| Balão | um só, bico contínuo | `.fx-balao` corrigido | tamanho; some no RE |

**Textos únicos:** "Tentar de novo", "Trazer um arquivo", "Baixar", "Mudar o nome", "Fazer uma cópia", "Tirar daqui",
"Trazer de volta", "Minhas criações", "Criar novo", "Guardado".

**Menu lateral.** Sugestão: na galeria das ferramentas ele fica visível em todas as faixas, como já é na Faísca e no
Explorador. Com uma criação aberta, continua recolhido.

---

## 5. Lista de pranchas

### 5.1 Comuns (uma vez, com a tabela de tamanhos por faixa ao lado)

1. Voltar, fechar, principal, secundário, só ícone: todos os estados.
2. Selo de guardado: quatro estados.
3. Cartão da criação: com foto, sem foto, nome longo, publicada, em cópia.
4. Janela de opções do item.
5. Janela: mudar o nome, tirar, sair sem guardar, trazer arquivo, baixar, chamar um adulto.
6. Aviso com "Trazer de volta".
7. Vazio, espera curta, espera longa, falha, sem internet.
8. Ferramenta bloqueada: fora do acesso, de outra faixa, não abriu agora, aparelho sem 3D, Estúdio no celular.
9. Barra do editor: as três zonas, com as cinco ferramentas lado a lado.
10. Tela de jogar: jogando, espera, jogo guardado, erro, tela cheia, controles.
11. Guia da missão: aberto, recolhido, pronta, falha; missão bloqueada.
12. Balão do Zappy.
13. Festa: criação pronta e ferramenta nova.
14. Caixa de 30 dias.

### 5.2 Por faixa (cada item nas sete)

1. Página Criar: com criações, vazia, com ferramenta fechada, no celular.
2. Galeria do Estúdio, do Pinta, do Molda e do Pensa, lado a lado na mesma prancha.
3. Galeria vazia (uma ferramenta basta) e galeria cheia com busca (CO em diante).
4. Criar novo de cada ferramenta: todos os passos.
5. Editor do Estúdio: blocos, código, rodando.
6. Editor do Pinta: traço, pixel, mapa, conjunto de peças.
7. Editor do Molda: objeto, personagem, céu, textura.
8. Quadro do Pensa.
9. Painéis da faixa: Plano, Versões, Registro, Decisões, Proposta, Entrega, só onde existem.
10. Tablet deitado de cada editor e celular da galeria.

### 5.3 Só se a Helena confirmar

- Cenários nas sete faixas (hoje só a equipe entra).
- Realizador com moldura de faixa em Pinta, Molda e Estúdio (hoje original por decisão dela).

---

## 6. Para o design system

Todas as medidas "da faixa" são as da tabela 3.1. Em toda ficha: foco com contorno de 2px visível, alvo mínimo de
44px (40 no Realizador), nome acessível em todo botão de ícone, e nada depende só de cor.

### 6.1 Voltar

- **Função:** sair da tela e ir ao lugar de onde a pessoa veio. **Usar:** um por tela, primeiro da esquerda.
  **Não usar:** para fechar janela (é o X) nem para desfazer.
- **Partes:** quadrado branco, linha, degrau, seta de traço 3.
- **Estados:** normal; foco; apertado (desce o degrau); desligado enquanto guarda, com o motivo dito; sem estado de carregando.
- **Texto:** só para leitor de tela e dica: "Voltar para Meus desenhos".
- **Base:** `.pin-faisca-ib` (`pinta.css:1245`). **Substitui:** `.sz-tool-back`, `.xg-voltar`, `VoltarPara`,
  `.mld-fx-ib`, `.sz-bar-back__circle`, botão do `EditorTopBar.tsx`, `pz-btn--square`, `LOCAL_BUTTON`, `HostBackLink` de cada pacote.
- FA 68. EX 58. CO 52. IN 50. AR 44. VI 44, degrau 2. RE 40, sem degrau.

### 6.2 Botão principal e secundário

- **Função:** a ação da tela. **Usar:** um principal por tela. **Não usar:** dois coloridos lado a lado.
- **Partes:** fundo, degrau, ícone opcional à esquerda, texto.
- **Estados:** normal, foco, apertado, desligado (cor cheia mais clara com texto legível, não transparência),
  carregando (texto no gerúndio e giro no lugar do ícone).
- **Base:** `.fx-botao` (fx:228). **Substitui:** os 11 da seção 2.2.
- FA grande 84, letra 28. EX 70. CO 62. IN 58. AR 52. VI 48. RE 44, chapado.

### 6.3 Galeria de criações

- **Função:** achar, continuar e cuidar das criações de uma ferramenta. **Usar:** nas cinco ferramentas.
  **Não usar:** para mostrar criações de outras pessoas (é o Mural).
- **Partes, nesta ordem:** topo, continuar, começar, busca e filtros, grade ou tabela, caixa, rodapé.
- **Estados:** com itens, vazia, carregando, falhou, falhou em parte, sem internet, só leitura, criando.
- **Base:** `ExploradorGaleria` (`UI/creator-gallery-band-explorador-galeria.tsx:159`).
- **Substitui:** as quatro galerias da Faísca, `ProjectList.tsx`, `GalleryScreen.tsx` do Pinta e do Molda, a galeria
  do `PensaBoardApp.tsx`, `Inicio.tsx` do Cenários.
- **Cada ferramenta entrega:** itens, tipos de começo, ações extras e textos próprios. Nada de desenho.
- FA sem busca, 6 por vez, com Ouvir. EX igual ao de hoje. CO com filtros, ordem e a escolha entre cartões e tabela. IN
  igual ao CO. AR com o Continuar compacto. VI cartões largos. RE abre em tabela densa.

### 6.4 Cartão e opções da criação

- **Partes:** foto (ou figura do tipo), nome em até duas linhas, quando, "⋯", selo "No Mural" quando houver.
- **Usar:** o cartão inteiro abre. **Não usar:** botão "Abrir" repetido dentro dele.
- **Estados:** normal, foco, apertado, sem foto, nome longo, abrindo, falhou.
- **Opções:** Abrir, Mudar o nome, Fazer uma cópia, Baixar, Tirar daqui (separado, no fim).
- **Acessibilidade:** "Opções de" e o nome da criação (já é assim em `-galeria.tsx:720`; o Estúdio usa só "Mais ações", `ProjectCard.tsx:415`).
- **Base:** cartão do Explorador. **Substitui:** `ProjectCard.tsx`, os dois `AssetCard.tsx`, linha do Pensa, `creator-gallery-card.tsx`.
- FA duas opções. EX, CO, IN, AR, VI e RE lista completa, só o tamanho muda.

### 6.5 Janela

- **Partes:** figura opcional, título, frase, Ouvir, X, corpo, ações (principal à direita; embaixo no celular).
- **Estados:** abrindo, normal, guardando (X e ações desligados), erro dentro dela.
- **Acessibilidade:** foco preso, Esc fecha, foco volta a quem abriu, título ligado à janela.
- **Base:** `Janela` (`UI/creator-gallery-band-explorador.tsx:685`) com `UI/use-modal-a11y.tsx`.
- **Substitui:** `Dialog.tsx` do Pinta e do Molda, `Modal.tsx` do Estúdio, `sz-modal`, janelas do Pensa, `DialogoDeNome` e `DialogoDeApagar`.
- FA e EX com figura e Ouvir. CO e IN com figura. AR, VI e RE sem figura. Largura: 440 confirmação, 640 formulário, 960 escolha.
  Estas larguras são sugestão, próximas das de hoje.

### 6.6 Barra do editor

- **Zona 1, esquerda:** voltar, miniatura, nome (toca para mudar), selo de guardado.
- **Zona 2, meio:** comandos da ferramenta (modos do Estúdio, carinhas do Pinta, Rodar).
- **Zona 3, direita:** desfazer, refazer, painéis da faixa, Apoios, Me ajuda, e por último a ação de terminar.
- **Regra:** a ordem não muda entre peças da mesma ferramenta nem entre ferramentas. O que não cabe vai para "Mais", com nome escrito.
- **Estados:** normal, só leitura, guardando, falhou ao guardar, na aula, na missão.
- **Base:** `FaiscaSceneBar` (`FaiscaSceneWorkshop.tsx:716-760`). **Substitui:** `EditorTopbar` do Pinta, a barra do
  `FaiscaPixelEditor`, `EditorTopBar` do Molda, a barra do quadro do Pensa, a do Cenários. O `Topbar.tsx` do Estúdio adota zonas e peças.
- Alturas: FA 96. EX 84. CO 76. IN 68. AR, VI e RE: o valor de hoje não foi confirmado; sugestão 64, 60 e 60.

### 6.7 Selo de guardado

- **Estados e textos:** "Guardado", "Guardando…", "Não guardou. Tentar de novo" (vira botão), "Só neste aparelho".
- **Acessibilidade:** `role="status"`, sem repetir a cada segundo.
- **Base:** `.pin-faisca-selo`. **Substitui:** os 9 da seção 2.6. **Todas as faixas:** igual, só a letra muda.

### 6.8 Espera, falha e bloqueio

- **Base:** `CK/faixa/esperas.tsx`, `estados-da-faixa.tsx`, `CK/explorador/ferramenta-fechada.tsx`.
- **Regra:** sempre há voltar; a falha diz que a criação continua guardada quando isso é verdade; bloqueio diz o motivo.
- **Substitui:** a lista 2.16, `KidsLockedProduct` e os quatro `kids-locked-*`, `KidsBandLockedTool`,
  `KidsStudioWithoutTools`, `KidsPensaUnavailable`, `pensa-mission-blocked.tsx`, `Falhou` e `Chegando` do Cenários.
- FA a IN cena com Zappy. AR a RE cartão. RE sem Zappy.

### 6.9 Barra de jogar

- **Partes:** Voltar, nome do jogo, Jogar de novo, Tela cheia, Controles. No jogo público, "feito por" embaixo do nome.
- **Estados:** preparando, jogando, acabou, jogo guardado, não abriu (com "Tentar de novo"), tela cheia.
- **Base:** `LocalGamePlayer` (`public-player.tsx:177`). **Substitui:** cabeçalho público (:541-618), `SoJogar`.
- FA a IN com texto nos botões. AR a RE só ícone com dica. Tamanho da faixa.

### 6.10 Balão do Zappy

- **Partes:** Zappy, balão, bico contínuo, texto, Ouvir dentro.
- **Base:** `.fx-balao` (fx:200-226), com o bico refeito. **Substitui:** `.pin-faisca-balao`, `.mld-fx-balao`,
  `.pz-fx-zappy__bubble`, `.sz-tool-band-intro__bubble`, `.sz-tool-empty--zappy`.
- FA e EX sempre. CO e IN na entrada e no vazio. AR e VI só no vazio. RE não tem.

### 6.11 Guia da missão

- **Base:** `UI/pensa-mission-panel.tsx`, já único nas ferramentas. **Falta:** ler a régua da faixa em tudo (o botão
  principal é 48px fixo, cromo:1320), ter Ouvir na Faísca e no Explorador e trocar a lista suspensa por cartões nas
  duas primeiras faixas. Demais faixas: igual.

---

## 7. Defeitos de acabamento

### 7.1 Os cinco tipos que a Helena apontou

| Tipo | Resultado na área | Correção |
| --- | --- | --- |
| 1. Ícone de traço preenchido | Nenhum "check" preenchido encontrado. Há **meio preenchimento** em três ícones de traço do Pinta: Trazer para a frente, Mandar para trás e Espelhar (`pinta/src/components/editor/faisca/icones.tsx:189, 195, 209`), da FA ao VI. `molda.css:1522` preenche o ícone do botão de tocar o movimento | tirar o preenchimento dos três. Regra: só tocar, pausar, os pontos do "⋯" e a estrela são cheios |
| 2. Zappy 3D | **Nenhum na área.** As imagens `/zappy/*.webp` já são flat 2D desde o commit `90fd55bc7e` (24/12, 09:14), que está na `origin/staging`. O animado também é flat | ver 7.2 |
| 3. Bico do balão | Em três balões o bico tem a linha, mas **não tem o degrau** de baixo: `.fx-balao` (fx:213-226), `pinta.css:1562-1583`, `molda.css:4261-4284`. Em três **não há bico nem linha**: `pensa.css:4216` (FA), cromo:1808 (CO, IN), cromo:2403 (vazio) | um balão só, com o bico desenhado junto da borda e do degrau |
| 4. Voz antiga | A troca de voz existe no código: ver 7.3 | ver 7.3 |
| 5. Criança genérica | Nenhuma na interface da área | nada a fazer |

### 7.2 Correção ao quadro de defeitos do coordenador

`DEFEITOS-APONTADOS.md` diz que `/zappy/*.webp` é o desenho antigo. No código atual não é mais: os arquivos foram
trocados hoje às 09:14 e abri `happy`, `thinking` e `speaking`, todos flat 2D. O que ela viu pode ser uma versão
anterior no ar ou guardada no navegador (não confirmado). O que falta na área é **movimento**: o Zappy é imagem
parada em todas as galerias e editores (por exemplo `FaiscaGamesGallery.tsx:671, 682`,
`FaiscaDrawingsGallery.tsx:774, 788`, `FaiscaModelsGallery.tsx:678, 692`, `creator-gallery-band.tsx:184, 642`). O
animado só aparece na festa de ferramenta nova (`CK/tools-celebration.tsx`).

### 7.3 De onde vem a mudança de voz

- `APP/layout.tsx:326-329` liga a voz do navegador como reserva **só na staging**
  (`fallbackNavegador={RAILWAY_ENVIRONMENT_NAME === 'staging'}`).
- `member-shell/src/components/use-narracao-zappy.tsx:112`: quando a frase não tem áudio pronto e a reserva está
  ligada, a leitura sai na voz do aparelho. É compatível com o que ela ouviu; aquele jogo específico não foi conferido aqui.
- `MSC/studio-zappy-voice.tsx:47-50` leva a mesma reserva para o Estúdio.
- Nome escrito pela criança sai de propósito na voz do aparelho, para não ir a um serviço de fora
  (`studio/src/core/deviceSpeech.ts`, `FaiscaDrawingsGallery.tsx:118-125`). Então ouvir o cartão de um desenho também
  troca de voz, em todas as faixas com Ouvir. É proteção da criança e deve ficar; a saída é não ler o nome junto de uma fala do Zappy.
- **Correção:** deixar prontas as falas fixas da área e, sem áudio, ficar só com o texto.

### 7.4 Contraste

| Onde | Medida | Faixa | Correção |
| --- | --- | --- | --- |
| Selo de nível das ferramentas, letra 12px na cor da ferramenta sobre 14% da mesma cor (`criar/page.tsx`, ~l.354) | Pensa 3,96; Molda 4,10; Estúdio 4,48; Pinta 4,79 (pede 4,5) | CO, IN | letra na cor da tinta ou no tom do degrau |
| Branco sobre `#d97a00` daria 3,12 | hoje não achei texto branco nesse laranja no Kids | nenhuma | não levar esse laranja para botão: usar `#b55a00` (4,74) |
| Selo Guardado `#0b7a54` sobre `#dcf0e4` | 4,49 para 1 | FA a VI | escurecer um pouco o verde |
| Cartão fechado com `opacity-60` | baixa tudo, inclusive o motivo | CO, IN, VI, RE | cartão branco com motivo, como no EX |

### 7.5 Alvo pequeno

| Onde | Medida | Faixa |
| --- | --- | --- |
| "Abrir" em `CK/creator-gallery-card.tsx:100` | 32px | CO a RE |
| Filtros `construtor-acervo.tsx:113` e `arquiteto-criacoes.tsx:64` | 40px; o toque da faixa é 52, 50 e 44 | CO, IN, AR |
| Link "Ver" do Mural no acervo (`construtor-acervo.tsx`) | só o texto sublinhado | CO, IN |
| "Tentar novamente" do Estúdio Pro (`studio-pro-client.tsx:301, 315`) | só o texto sublinhado | todas com o Pro |
| "Apagar" e "Cancelar" do painel do Zappy (`ZappyPanel.tsx:743, 753`) | letra 12px, sem altura mínima | EX a RE |
| Fechar o painel do Zappy (mesmo arquivo, `h-9 w-9`) | 36px | EX a RE |
| Selo do Molda original (`molda.css:548`) | 30px, com área ampliada | RE |
| Tela cheia e controles do jogo publicado (`public-player.tsx:597, 609`) | 44px, ícone 18px, sem texto | todas; pequeno para FA e EX |
| Barra do Cenários (`Oficina.tsx:1540-1740`) | cerca de oito botões só com ícone | todas |

### 7.6 Texto cortado

| Onde | O que corta | Correção |
| --- | --- | --- |
| `AssetCard.tsx` Pinta :633 e Molda :146 | nome em uma linha | duas linhas, como `ProjectCard.tsx:404` |
| `Inicio.tsx:268, 399` (Cenários) | nome em uma linha | duas linhas |
| cromo:1960-1970 e 2102-2110 | nome no bloco e na linha | duas linhas no bloco |
| `construtor-acervo.tsx:155`, `arquiteto-criacoes.tsx:110` | nome da criação | duas linhas |
| `public-player.tsx:552, 837` | nome do jogo | duas linhas ou letra menor |

### 7.7 Espaço, sobreposição e consistência

- **Continuar some no celular** no Explorador (`CK/explorador/criar.tsx:165`). A ação mais importante deixa de existir
  na tela menor. Correção: versão de uma linha.
- **Painel do Zappy começa em 68px** (`ZappyPanel.tsx:711-712`), mas a barra do Explorador tem 80px
  (`studio.css:3017`) e duas linhas no celular. Pode cobrir 12px ou mais da barra na tela estreita (não confirmado em tela).
  Correção: usar a altura real da barra.
- **Vazio sem botão** na página Criar da Faísca; vazio só em texto cinza no Cenários.
- **Título trocado no Pensa:** o título da galeria do Pensa muda de "Pensa" para "Minhas ideias" ao abrir um quadro
  (`PensaBoardApp.tsx:708`), o contrário do esperado: "Minhas ideias" é nome de galeria.
- **"Este quadro mudou em outra janela"** mostra o conteúdo em texto cru (`PensaBoardApp.tsx:591-607`), do EX ao RE. Correção:
  dois cartões lado a lado com "Ficar com este".
- **Jogo que não abre** não oferece "Tentar de novo" no Kids (`public-player.tsx`, trecho ~690-735).
- **Bloqueio sem voltar** em seis faixas, com botão que abre outra aba (`kids-locked-product.tsx`).

### 7.8 Emoji no lugar de ícone

`kids-locked-studio.tsx:7-9`, `kids-locked-pinta.tsx:7-9`, `kids-locked-molda.tsx:7-9`, `tools-celebration.tsx:80`,
`game-card-dialog.tsx:97`, `GalleryScreen.tsx:1441` e `NewAssetDialog.tsx:447` do Pinta. O emoji muda de desenho em
cada aparelho. Correção: `CK/tool-art.tsx` e os ícones da faixa.

---

## Dúvidas reais para a Helena

1. **"⋯" ou botões à vista?** Ela rejeitou o menu no Pinta e no Molda; hoje ele está em Faísca, Explorador e Estúdio.
2. **Realizador** continua com Pinta, Molda e Estúdio originais, ou ganha a moldura comum em volta deles?
3. **Continuar** verde (Faísca) ou amarelo (Explorador) em todas?
4. **Caixa de 30 dias** também do Construtor em diante, no lugar de apagar sem volta?
5. **Menu lateral** visível nas galerias em todas as faixas?
6. **"Minhas criações" ou "Meu acervo"?**
7. **Cenários**, hoje só da equipe, entra nas pranchas por faixa agora?

## Limites deste levantamento

- Nada foi visto em tela; medidas vêm do CSS. Sobreposições precisam de conferência no navegador.
- Não confirmados: altura da barra do Pinta e do Molda no Arquiteto e no Visionário, quantidade por página nas
  galerias do Construtor em diante, janelas de exportar e compartilhar do Estúdio em detalhe, a galeria do Realizador vista
  em tela.
- As contagens de janelas são de arquivos com `role="dialog"`, não de janelas diferentes.
