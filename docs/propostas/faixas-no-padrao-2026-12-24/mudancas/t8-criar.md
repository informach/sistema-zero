# 8. Criar e as galerias: o que mudou de função

Data: 24/12/2026. Faixas: Explorador ao Realizador. Pranchas em `gen/t8-criar.mjs` e `gen/t8b-galerias.mjs`.
É o lado de fora do Estúdio, do Pinta, do Molda e do Pensa. O lado de dentro está em `t9-editores.md`.
Os caminhos começam em `packages/`. `kids/` e `app/` querem dizer `community-kids/src/components/kids/` e `community-kids/src/app/(app)/`; `ui/` quer dizer `ui/src/components/ui/`.

## 1. O que mudou

São duas coisas. O Explorador já tem as duas hoje, por isso não aparece na tabela.

### A. "Continuar" na página Criar

Hoje, do Construtor em diante, a página Criar abre nas ferramentas e a última criação fica no meio da lista (`app/criar/page.tsx:97-209`, `274-422` e `423-506`). Só o Explorador tem o "Continuar" (`kids/explorador/criar.tsx:157-191`).

| Página | Faixa | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|
| Criar | Construtor | A última criação abre a página, com a figura e "Continuar" | "Observe se retoma uma criação anterior usando suas anotações ou uma imagem" | A figura ajuda a reconhecer o trabalho, sem precisar lembrar o nome | Volta ao jogo num toque |
| Criar | Inventor | Igual, num bloco mais baixo | "retoma o trabalho depois de uma pausa" | O próximo passo vem antes da lista | Quem parou por uns dias sabe onde estava |
| Criar | Arquiteto | A última criação num cartão compacto, com a data e a ferramenta | "Observe sua organização para retomar um projeto" | Uma ação principal na página. "Nova criação" fica branco ao lado | Escolhe entre continuar e começar sem procurar |
| Criar | Visionário | Igual ao Arquiteto | "Organizar informações e decisões para retomar ou revisar a composição" | O resumo do que está em andamento vem primeiro | Abre o projeto sem passar pela galeria |
| Criar | Realizador | Igual ao Arquiteto | "Se há interrupções frequentes: deixe um registro de retomada" | Quem tem pouco tempo vê logo o que estava fazendo | Usa o tempo criando, e não procurando |

### B. Tirar uma criação passa a ter volta

Hoje, do Construtor em diante, tirar apaga de vez. A tela pergunta e avisa que não dá para desfazer: Estúdio (`studio/src/components/projects/ProjectCard.tsx:641`), Pinta (`pinta/src/components/gallery/GalleryScreen.tsx:1116-1149`), Molda (`molda/src/components/gallery/GalleryScreen.tsx:942-950`) e Pensa, dentro do quadro (`pensa/src/board/PensaBoardApp.tsx:1163` e `1375`).
Passa a ser como no Explorador: a criação sai sem pergunta, aparece "Trazer de volta" na hora, e ela espera 30 dias na caixa "Tirei daqui".
O sistema já guarda por 30 dias (`studio/src/projects/gameMarks.ts:34`, `pinta/src/state/drawingMarks.ts:33`, `molda/src/state/modelMarks.ts:31`, `pensa/src/board/faisca/ideaMarks.ts:25`). Falta a tela nestas faixas.

| Página | Faixa | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|
| As quatro galerias | Construtor | "Trazer de volta" na hora e a caixa de 30 dias | "Localiza sua produção e recupera uma etapa sem perder a intenção do projeto" | Desfazer é melhor do que perguntar: a pergunta é respondida sem ler | Um toque errado não apaga o jogo |
| As quatro galerias | Inventor | Igual ao Construtor | Não exigir "administrar sozinho todos os arquivos e dependências" | O programa cuida do que é fácil de esquecer | Arruma a galeria sem medo |
| As quatro galerias | Arquiteto | Igual ao Construtor | "organizar versões" e "organizar outro caminho se o primeiro não ajudou" | A decisão pode ser revista | Volta a uma ideia que tinha deixado de lado |
| As quatro galerias | Visionário | Igual ao Construtor | "Ter uma forma de salvar e recuperar versões" | O portfólio pode ser limpo sem risco | Escolhe o que mostrar e não perde o resto |
| As quatro galerias | Realizador | Igual, também nas ferramentas originais | "ofereça tentativa reversível" | Quem tem pouca prática com computador precisa de volta à vista | Aprende a organizar sem perder trabalho |

## 2. O que ficou como está

| Página | Faixas | Conferido em | O que muda só no desenho ou na palavra |
|---|---|---|---|
| Criar: escolhas, "⋯" em cada criação e "Ver todas" | Explorador | `kids/explorador/criar.tsx:55-86`, `446-465` | Nada além do visual. O aviso da próxima faixa não existe no Explorador |
| Criar: aviso da próxima faixa | Construtor e Inventor | `app/criar/page.tsx:246-273` | Nada além do visual |
| Criar: ferramentas com o nível, lista com filtro, etiquetas, "Ver por ferramenta" | Construtor e Inventor | `app/criar/page.tsx:285-422`, `kids/construtor/construtor-acervo.tsx:81-222` | "Meu acervo" vira "Minhas criações". A dica da Ponte continua só no Inventor |
| Criar: orientação, etiquetas das ferramentas, filtro, dúvidas abertas, "Organizar e arquivar" | Arquiteto | `app/criar/page.tsx:97-209`, `kids/arquiteto/arquiteto-criacoes.tsx:33-128` | O Zappy acompanha a orientação |
| Criar: orientação, criações por ferramenta e planos | Visionário e Realizador | `app/criar/page.tsx:423-506`, `kids/creator-works.tsx:30-212` | Visual do Arquiteto, com o Zappy |
| Criações das oficinas ao vivo | Construtor ao Realizador | `member-shell/src/components/live/live-creation-list.tsx:36-85` | Nada além do visual |
| Galerias do Explorador: continuar, começos, ordem, busca a partir de 13, opções, caixa | Explorador | `ui/creator-gallery-band-explorador-galeria.tsx:55-592` e a pasta `explorador/` de cada ferramenta | Nada além do visual |
| Galerias em tabela, com o nível e "Novo projeto" | Construtor e Inventor | `ui/creator-gallery-band.tsx:96-167` | No tablet e no celular a tabela vira cartões |
| Galerias em cartões; três por linha e versões no portfólio | Arquiteto; Visionário | `ui/creator-gallery-band.tsx:96-116`, `552-573` | Nada além do visual |
| Galerias originais, com o cartão de começar | Realizador | `core/src/creator-tools/band-visual.ts:17-50`, `pensa/src/board/PensaBoardApp.tsx:901-1010` | O Pensa ainda abre em tabela nesta faixa. Passa aos cartões da original, como decidido, e fica com a ordem e as versões |
| Busca, filtros e ordem | Construtor ao Realizador | `studio/src/projects/ProjectList.tsx:860-972`, `pinta/src/components/gallery/GalleryScreen.tsx:828-889`, `molda/src/components/gallery/GalleryScreen.tsx:462-525` | O Pensa continua sem busca |
| Opções do jogo no Estúdio | Todas | `studio/src/components/projects/ProjectCard.tsx:464-508`, `studio/src/projects/explorador/ExploradorGamesGallery.tsx:513-546` | Palavras do padrão: Mudar o nome, Fazer uma cópia, Baixar, Tirar daqui |
| Nome, Cópia e Tirar no Pinta e no Molda | Construtor ao Realizador | `pinta/src/components/gallery/AssetCard.tsx:514-542`, `molda/src/components/gallery/AssetCard.tsx:55-86` | Hoje são três desenhos sem palavra. Ganham a palavra e ficam maiores. O menu "⋯" não volta |
| Selecionar e baixar vários desenhos | Construtor ao Realizador, só no Pinta | `pinta/src/components/gallery/GalleryScreen.tsx:1524-1575` | A barra fica no pé da tela |
| Trazer foto, arquivo e mapa | Inventor ao Realizador (Pinta e Molda) | `pinta/src/components/gallery/GalleryScreen.tsx:207-218`, `1336-1341`, `1465-1519` | A pergunta "De onde veio esta foto?" continua só no Inventor (`:1026-1065`) |
| Trazer e baixar um jogo | Todas | `studio/src/projects/ProjectList.tsx:1372-1399`, `studio/src/projects/explorador/ExploradorGamesGallery.tsx:118-143` | O aviso de arquivo errado vira janela, com "Escolher outro" |
| Baixar tudo no Molda, com andamento | Construtor ao Realizador | `molda/src/components/gallery/GalleryScreen.tsx:182-247`, `919` | "Cancelar" vira "Parar", e aparece uma barra |
| Mudar o nome | Todas | `pinta/src/components/gallery/GalleryScreen.tsx:1066-1105`, `studio/src/components/projects/ProjectCard.tsx:355-382` | Entra a miniatura. No Estúdio, um botão "Guardar" ao lado do campo |
| Espaço cheio | Todas | `pinta/src/core/copy.ts:393` | O aviso de texto vira janela, com o caminho para a galeria |
| Criar novo no Estúdio | Todas | `studio/src/components/projects/NewProjectModal.tsx:199-692`, `studio/src/projects/explorador/ExploradorGamesGallery.tsx:298-376` | Os emojis viram figuras ou quadrados coloridos. Os passos no alto continuam só no Arquiteto. Ao abrir, do Construtor ao Visionário aparece só o Jogo 2D e "Mais criações"; no Realizador, Em branco, Jogo 2D e Jogo 3D |
| Criar novo no Pinta e no Molda | Todas | `pinta/src/components/gallery/NewAssetDialog.tsx:406-765`, `molda/src/components/gallery/NewAssetDialog.tsx:268-480` | As bolinhas ganham "Passo 1 de 4" no Pinta. No Molda, "de 3" aparece só na textura e no céu: o modelo abre na hora, sem passos |
| Meus planos de jogos | Todas | `pensa/src/board/PensaBoardApp.tsx:690-1010` | Nada além do visual |
| Ferramenta fora do acesso | Todas | `kids/explorador/ferramenta-fechada.tsx`, `kids/kids-locked-product.tsx:30-114` | No Realizador, "Ver com o meu responsável" vira "Conhecer a Comunidade", porque a pessoa já é adulta |
| Pôr no Mural | Construtor ao Realizador | `studio/src/components/layout/ShareDialog.tsx:128-140`, `937-1036` | Duas colunas. "Antes de mostrar" e "De onde veio" são do Construtor e do Inventor (`core/src/creator-tools/pedagogical-presentation.ts:137`); "O que você fez e testou", só do Inventor; "Sobre o seu projeto", do Arquiteto. O Visionário e o Realizador têm a janela simples |

## 3. O que pensei e não entrou

- **Nome do desenho com espaço e acento.** Do Construtor em diante, o nome no Pinta e no Molda só aceita letras minúsculas e traços ("dragao-verde", `pinta/src/components/gallery/NewAssetDialog.tsx:356`). O Guia ajuda no Construtor ("salvar versões identificáveis"), no Inventor ("Nomear versões") e no Realizador ("Definir nomes úteis"). Não achei um trecho bom para o Arquiteto. Ficou como está.
- **"Continuar" dentro de cada galeria, do Construtor em diante.** A última criação já é a primeira da lista. Não melhora o bastante.
- **Festa de "ficou pronto" fora da aula, do Construtor em diante.** Hoje só o Explorador tem no Pinta e no Molda. Ficou assim.
