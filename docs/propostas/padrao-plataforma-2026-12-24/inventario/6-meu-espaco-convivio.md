# 6. Meu espaço e convívio nas sete faixas

Código lido em `C:/Users/tocha/projects/sistema-zero-explorador`, commit `82f415fbe8` (24/12/2026). Só leitura: nada foi
aberto em navegador. O que é efeito visual deduzido do código está dito como tal. O que não deu para confirmar está
escrito "não confirmado".

**Como ler os caminhos**

| Sigla | Pasta |
| --- | --- |
| `APP/` | `packages/community-kids/src/app/(app)/` |
| `CSS/` | `packages/community-kids/src/app/` |
| `CK/` | `packages/community-kids/src/components/kids/` |
| `EX/` | `packages/community-kids/src/components/kids/explorador/` |
| `MS/` | `packages/member-shell/src/components/` |
| `UI/` | `packages/ui/src/` |

**Como ler as células:** **P** = tela própria da faixa. **H (de X)** = usa a tela feita para outra faixa. **C** = tela comum, igual
para várias. **Não tem** = a faixa não mostra.

**O que explica quase tudo**

1. Quatro faixas têm "visual" próprio (`bandVisual`: Faísca, Explorador, Construtor, Inventor) e usam as peças `fx-*`. Arquiteto,
   Visionário e Realizador usam as peças comuns (`kids-carta`, `sz-btn-gradient`), repintadas por `CSS/arquiteto.css`,
   `CSS/visionario.css` e `CSS/realizador.css`.
2. Nas quatro primeiras existe uma "pele" que repinta as peças comuns (`CSS/faixa-aula.css:245-318`): `kids-carta` ganha raio 28 e
   degrau 5, `sz-btn-gradient` vira 52 px de altura (64 na Faísca) com raio 18, as abas viram trilho cinza com a ativa branca. Por isso uma tela
   comum parece "quase" da faixa, mas a letra, os ícones, os espaços e as janelas continuam do desenho antigo.
3. O Explorador foi redesenhado inteiro em 24/12. Ficou muito à frente das vizinhas, e ele mesmo tem peças repetidas, porque foi feito em
   partes (Início, espaço, convívio, quarto e avatar).

---

## 1. Telas e estados

### 1.1 Meu espaço

| Tela ou estado | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Meu espaço** (`APP/perfil/page.tsx`) | P: `FaiscaCabecalho` + `FaiscaEspacoTopo` (herói laranja, avatar 160 px, adesivos), linhas 149-171 | P: `EX/espaco/meu-espaco.tsx`, 6 portas (linha 77) | H (Explorador antigo): `ConstrutorTopo` + cartão do perfil + números, 197-231 | H (Construtor) + `MeuDiario` + `ComoPrefiroAjuda`, 232-246 | C: `KidsPageHeader` com "Meu espaço" duas vezes (selo e título), 175-180 | C, igual | C, igual |
| Minhas conquistas | Na própria página, 247-263 | P: página `/perfil/conquistas` | Na página | Na página | Dentro de `<details>` "Meu percurso e conquistas", 264-304 | igual | igual |
| Meus dias (sequência) | Não tem página | P: `/perfil/dias` | Número na página | Número na página | Número no `<details>` | igual | igual |
| Do meu jeito (apoios) | `PlatformPreferences` no fim | P: `/perfil/do-meu-jeito` | no fim | no fim | no fim, com 2 perguntas a mais (`CK/platform-preferences.tsx:108-137`) | no fim | no fim |
| Portas para as outras telas | `FaixaCartao` blocos de cor, 3 portas, 305-355 | `Porta`, 6 portas | `FaixaCartao` branco, 5 portas | igual ao Construtor | `CantinhoLink`, 364-382 | igual | igual |
| Janela "Editar perfil" | C: `Dialog` (apelido e telefone), `APP/perfil/profile-client.tsx` | P: `EX/espaco/mudar-nome.tsx` (só o nome, "Guardar") | C | C | C | C | C |
| Protegendo seus dias, cor da plataforma, minhas ferramentas | C (`streak-protection`, `PalettePicker`, `my-tools`), 384-430 | Dias em página própria | C | C | C | C | C |
| Espera | P: `FaiscaEsqueleto` | P: `ExploradorEsqueleto` | C: `ProfileLoadingPadrao` (`APP/perfil/loading.tsx:14-50`), que não imita a página do Construtor | C | C | C | C |

### 1.2 Certificados

| Tela ou estado | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Página (`APP/certificados/page.tsx`) | H: voltar em texto "‹ Meu espaço" + `FaiscaCabecalho`, 24-45 | P: `EX/espaco/certificados.tsx`, com capa do curso e "O próximo" | voltar "‹ Meu espaço" + `ConstrutorTopo` | igual | C: `<header>` solto, título 30 px, **sem voltar**, 46-54 | igual | igual |
| Lista | C: `OwnCertificates`, ícone 28 px, data em `text-xs` | P: cartão com moldura amarela | C | C | C + "Copiar link de validação" | C | C |
| Vazio | Frase numa caixa | P: `ExploradorRecado` "Seu primeiro certificado está perto." | Frase | Frase | Frase | Frase | Frase |
| Erro | "Tentar novamente" | "Tentar de novo" | "Tentar novamente" | igual | igual | igual | igual |

### 1.3 Ranking e liga

| Tela ou estado | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Página (`APP/ranking/page.tsx`) | `FaiscaCabecalho` "Ranking", sem voltar, 105-106 | P: `EX/espaco/liga.tsx` | `ConstrutorTopo` "Ranking e liga", sem voltar, 103-104 | igual | `KidsPageHeader` "Ranking dos Criadores", voltar em pílula, 108-114 | igual | igual |
| Abas | `KidsTabs` (trilho cinza, ativa branca) | P, próprias (68-86) | `KidsTabs` cinza e branca | igual | **`KidsTabs` azul cheia** (é a única faixa sem regra em CSS) | cinza e branca | cinza e branca |
| Divisões e zona de subida | Não tem | Tem, no desenho dela | Tem, com descida | Tem, com descida | Tem, sem descida (129-130) | Não tem | Não tem |
| Vazio | "O placar está só começando!" em `KidsEmptyState` (`ranking-hub.tsx:205`) | P | C | C | C | C | C |
| Erro | "Placar em pausa" + "Tentar de novo" (386-391) | P | C | C | C | C | C |
| Desligado pela família, fora do plano, a conferir | C, recado neutro (60-69) | P (`estado`, `page.tsx:86`) | C | C | C | C | C |
| Espera | `APP/ranking/loading.tsx`: esqueleto antigo, igual nas sete | igual | igual | igual | igual | igual | igual |

### 1.4 Meu avatar e meu quarto (telas presas, com cena 3D)

| Tela ou estado | Faísca | Explorador | Construtor a Realizador |
| --- | --- | --- | --- |
| Avatar | C: `MS/cosmetics/avatar3d/configurator.tsx` | P: `configurator-explorador.tsx` | C, sem nenhuma diferença por faixa |
| Topo do avatar | Voltar redondo de vidro 44 px, título 24 px que **some no celular** (`sr-only` abaixo de `md`, 335-344) | `TopoDoPalco` | igual à Faísca |
| Comprar peça | Faixa na página, letra 14 px (499-536) | Janela B, letra 30 a 36 px | igual à Faísca |
| Pergunta menina ou menino | `FilterQuestion`, com os rostos flat da Debinha e do Dedé (`CK/avatar3d/configurator-client.tsx:12-13`) | própria, com os mesmos rostos | igual |
| Espera do avatar | Zappy parado piscando, sem frase (400-402) | Zappy parado, com frase (`configurator-explorador.tsx:178`) | igual à Faísca |
| Quarto | C: `MS/cosmetics/room/room-builder-view.tsx` + `morada-room-builder.tsx` | P: `room-builder-view-explorador.tsx` | C (título "Meu ambiente 3D" no Visionário e no Realizador, `APP/quarto/quarto-header.tsx`) |
| Comprar móvel | Faixa na página, dois chips (871-894) | Janela B | igual à Faísca |
| Quarto mudou em outro lugar | Faixa com dois chips (901-924) | Janela B | igual |
| Quarto não veio | Frase solta + chip "Tentar de novo" (998-1002) | Zappy parado + botão da faixa (251) | igual |
| Dicas do primeiro uso | Zappy parado 48 px, letra 14 e 12 px, "Pular" 12 px (1302-1323) | Janela ou balão da faixa (858) | igual |
| Espera do quarto | `APP/quarto/loading.tsx`, igual nas sete | igual | igual |

### 1.5 Comunidade, Mural e Clube

| Tela ou estado | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Onde fica no menu (`core/src/kids-platform/index.ts:80-86`) | Não aparece | "Mural" | Comunidade | Comunidade | Comunidade | Comunidade | Comunidade |
| Porta da Comunidade (`APP/comunidade/page.tsx`) | "Criar junto", 2 blocos, 96-118 | Vai direto ao Mural, linha 95 | Abas + "Nossa turma", 145-191 | igual | P: `CK/arquiteto/arquiteto-comunidade.tsx`, 4 portas | C: `KidsPageHeader` + `CommunityHeroBlock`, 193-266 | igual |
| Nossa turma (`APP/comunidade/turma/page.tsx`) | sem link | sem link | sem link | sem link | P: peças `aq-*` | sem link | sem link |
| Mural, lista | H: `FaiscaCabecalho` + `ShowcaseCard` | P: `EX/convivio-mural.tsx` | `ConstrutorTopo` + abas + `ShowcaseCard` com primeiro comentário | igual | C: `KidsPageHeader` + `KidsChip` | C | C |
| Mural, projeto aberto | C: `ThreadDetail` (`CK/kids-space-detail.tsx:574-775`) | P | C + "Comece com:" | igual | C | C | C |
| Reagir | 8 figurinhas de 36 px (`kids-space-detail.tsx:498-517`) | Só o coração, 48 px | 8 figurinhas | igual | igual | igual | igual |
| Contar que algo incomodou | "Avisar a equipe" + janela "Relato protegido" (`kids-space-content.tsx:334-367`) | P: "O que incomodou você?" (`EX/convivio-incomodo.tsx`) | C | C | C | C | C |
| Cartão do jogo com código para ler | `GameCardDialog` (`MS/creator/game-card-dialog.tsx:70-81`, `max-w-sm`) | P: `CartaoDoJogo` em janela C | C | C | C | C | C |
| Mostrar uma criação e pedir ao adulto | `CK/mural-mostrar-faixas.tsx` | P: `EX/mural-mostrar.tsx` | igual à Faísca | igual | **Não aparece**: só `EspacoTopoDaFaixa` recebe (`kids-space-content.tsx:224`) | não aparece | não aparece |
| Está no ar | `MS/lesson-ui/mural-celebration.tsx`, 28 rem, título 24 px, Zappy animado 96 px; abre ao publicar pela aula (`MS/lesson-ui/blocks.tsx:335`) | P: `JanelaNoAr` (`mural-mostrar.tsx:765-790`), Zappy **parado** | igual à Faísca | igual | igual | igual | igual |
| Mural vazio | Zappy animado 80 px (`kids-space-content.tsx:634`) | `EstadoDaLista`, Zappy parado | animado | animado | animado | animado | animado |
| Mural ou Clube não veio (`CK/kids-space-view-client.tsx:499-507`) | `FaiscaNaoAbriu` com "Esta tela não abriu", sem dizer qual (`CK/kids-access-unavailable.tsx:39-50`) | `EspacoNaoVeio`, com o nome do lugar | `KidsRecado` com o nome do lugar e "Não consegui verificar agora se está liberado pra você" | igual | igual | igual | igual |
| Publicações não vieram | "Não conseguimos trazer as publicações agora." + "Tentar novamente" (369-381) | "Os jogos não vieram agora." + "Tentar de novo" | igual à Faísca | igual | igual | igual | igual |
| Mural fechado | C: `KidsLockedMural` | P: `MuralFechado` | C | C | C | C | C |
| Clube, lista de conversas | C: `ChannelsPanel` + `ForumChannel` | P: `EX/convivio-clube.tsx` | C com abas | C com abas | C com herói azul (`ClubeHeader`, 105-152) | C | C |
| Clube sem conversas | **Ícone de robô genérico** em círculo (`kids-space-content.tsx:459-467`) | Zappy parado | robô | robô | robô | robô | robô |
| Nova conversa | C: `ThreadComposer`, abre na página (529-616) | P: janela | C | C | C | C | C |
| Combinados | C: `CK/clube-combinados.tsx`, "Vamos lá! 🚀" | P: "Nossos combinados" | C | C | C | C | C |
| Clube fechado e Clube desligado pela família | C: `KidsLockedClube`, `KidsClubeOffByParent` | P: `ClubeFechado`, `ClubeDesligado` | C | C | C | C | C |
| Avisos da equipe | Janela `ModerationNotices` (`CK/kids-space-sections.tsx:379`) | P: página `EX/convivio-avisos.tsx` | Janela | Janela | Janela (94 e 146) | Janela | Janela |
| Espera do Mural | `FaiscaEsqueleto` | `ExploradorEsqueleto` | `KidsSpaceSkeleton` | igual | igual | igual | igual |
| Espera do Clube | `KidsSpaceSkeleton`, igual nas sete (`APP/clube-dos-criadores/loading.tsx:5-7`) | igual | igual | igual | igual | igual | igual |

### 1.6 Recados e pedir ajuda

| Tela ou estado | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Lista (`APP/recados/page.tsx`) | `FaiscaCabecalho`, **sem voltar** | P: `EX/convivio-recados.tsx` | `ConstrutorTopo`, sem voltar | igual | `KidsPageHeader` "Recados da equipe", com voltar e Ouvir, 131-153 | igual | igual |
| Recado não lido | Anel azul 3 px, "Novo" vermelho | Anel amarelo 4 px, "Novo" amarelo | igual à Faísca | igual | "NOVO" azul, `text-xs` | igual | igual |
| Vazio | Zappy parado 96 px + "Continuar criando" (`recados-client.tsx:66-86`) | `EstadoDaLista`, sem botão | igual à Faísca | igual | `KidsEmptyState` | igual | igual |
| Erro | `FaiscaPedacoNaoVeio` | `EstadoDaLista` | Frase + "Tentar de novo" | igual | **Frase solta, sem cartão e sem botão** (160-163) | igual | igual |
| Recado aberto (`APP/recados/[threadId]/recado-thread-client.tsx`) | Voltar "‹ Recados" em texto, 169-201 | P, com foto da Helena e balões | igual à Faísca | igual | `KidsPageHeader` "Voltar aos recados" | igual | igual |
| Recado não encontrado | `KidsRecado` sem figura, 147-167 | P | C | C | C | C | C |
| Pedir ajuda e contar algo | Formulário na página (`help-center.tsx:303-510`) | P: páginas `/recados/pedir-ajuda` e `/recados/me-incomodou` | Formulário na página | Formulário em três partes | Formulário na página | igual | igual |
| Pedido enviado, guardado ou que falhou | P: `FaiscaRetornoDoPedido` (`CK/faisca/faisca-recados.tsx:49-132`) | P: `JanelaDoEnvio` | Frase 14 px | Frase 14 px | Frase 14 px | igual | igual |
| Pedidos guardados | Botões `fx` | P | Chips 14 px (`help-center.tsx:474-495`) | igual | igual | igual | igual |

### 1.7 Ajuda (Como fazer), Oficinas, perfil público, missões, baú, Arquipélago

| Tela ou estado | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ajuda, início (`APP/como-fazer/page.tsx`) | P, 70-123 | P: `EX/espaco/ajuda.tsx` | `ConstrutorTopo`, 134-177 | igual | `KidsPageHeader` "Biblioteca de ajuda", 179-258 | igual | igual |
| Coleção (`colecao/[slug]/page.tsx:57-108`) | **C, letra miúda e sem Ouvir** | P | C | C | C | C | C |
| Passo a passo (`[slug]/page.tsx`) | C, com **dois** voltar quando vem da aula (159-170) | P: `PassosDaAjuda` | C | C | C | C | C |
| Busca sem resultado | Não tem busca | P | Frase 14 px (`CK/help/help-search.tsx:74-82`) | igual | igual | igual | igual |
| Ajuda não abriu | `FaiscaNaoAbriu` | `ParteNaoVeio` | `KidsRecado` (`help-unavailable.tsx`) | igual | igual | igual | igual |
| Oficinas (`APP/oficinas/page.tsx`) | Não está no menu; pelo endereço cai no desenho das faixas grandes, 56-78 | Não está no menu; P: `EX/espaco/oficinas.tsx` | Não está no menu; igual à Faísca | P: `ConstrutorTopo` + `ComoParticipar`, 41-55 | C: `KidsPageHeader` | C | C |
| Oficinas, vazio | `KidsEmptyState` | Helena flat 2D | C | C | C | C | C |
| Preparar câmera e som, fim da oficina | C: `live-learner-room.tsx` | P: `MS/live/live-explorador.tsx` | C | C | C | C | C |
| Perfil de outra criança | **C: `CK/public-profile-view.tsx`** | P: `EX/espaco/perfil-publico.tsx` | C | C | C | C | C |
| Missões (ficam no Início, não no Meu espaço) | Não tem | P: `EX/explorador-inicio.tsx` | `CK/home/seu-dia.tsx`, dentro de "Seu dia" | igual, com a meta do dia | igual, versão densa `aq-*` | Não tem | Não tem |
| Baú aberto (`CK/chest-reward.tsx`) | **Janela pequena, 24 rem, título 24 px, sem Ouvir** | Janela grande, 36 rem, título 48 px, Ouvir | pequena | pequena | pequena | pequena | pequena |
| Arquipélago | Item do menu só para a equipe (`APP/layout.tsx:101-114`) | igual | igual | igual | igual | igual | igual |
| Página do Arquipélago | Fora do `(app)`: **sem menu lateral**, `voltarPara="/"` (`src/app/arquipelago/page.tsx:12-39`) | igual | igual | igual | igual | igual | igual |

### 1.8 Celular e tablet

| Ponto | O que o código faz | Faixas |
| --- | --- | --- |
| Ouvir do topo | No Explorador, abaixo de 640 px, vira só o desenho em 52 px (`CSS/explorador.css:20-34`) | Só Explorador. Faísca mantém a pílula |
| Apoios no topo | Só o desenho no celular (`CK/faisca/faisca-apoios.tsx:21-23`) | Só Explorador (`LinhaDoTopo`) |
| Título | O Explorador mede a maior palavra e encolhe (`EX/pagina.tsx:112-126`). As outras só têm `break-words` ou nada | Explorador × demais |
| Avatar | O título some no celular (`configurator.tsx:338`) e o "Surpreenda-me" vira só o ícone (357) | Todas menos Explorador |
| Zappy e balão | `flex-wrap`: quando não cabe, o balão desce para baixo do Zappy e o bico continua apontando para a esquerda, para o nada (`CK/faisca/faisca-parts.tsx:116-118`) | Faísca e onde `ZappyFala` entra |
| Conversa do recado | Caixa com rolagem própria de 60% da altura (`recado-thread-client.tsx:221`): rolagem dentro de rolagem | Todas menos Explorador |
| Tablet | Nenhuma tela desta área tem regra só para tablet: tudo muda por `sm`, `md`, `lg`, `xl` | Todas |

---

## 2. O que está diferente sem motivo

### 2.1 Voltar: 11 desenhos, mais as telas sem voltar

| # | Desenho | Medidas | Onde |
| --- | --- | --- | --- |
| 1 | Pílula branca com círculo creme e texto | 52 px, círculo 32, seta 16, texto 15 | `MS/lesson-ui/back-button.tsx:53-64, 93`. Usada em ranking, recados, ajuda, projeto aberto, perfil público |
| 2 | Círculo creme | 44, seta 20 | mesmo arquivo, 66-76 |
| 3 | Círculo de vidro | 44, `bg-card/90`, sombra solta | mesmo arquivo, 69-70. Quarto e avatar |
| 4 | Quadrado branco com nome ao lado | 52, raio 16, seta 24 | `EX/pagina.tsx:158-180` (`VoltarPara`) |
| 5 | Quadrado branco, cópia escrita à mão | 52, raio 16, seta 24 | `EX/convivio-pecas.tsx:64-72` |
| 6 | Quadrado branco, outro tamanho | **54, raio 17, seta 28** | `EX/espaco/pecas.tsx:16-27` (`VoltarQuadrado`) |
| 7 | Quadrado do palco | 52, raio 17, seta 28 | `TopoDoPalco` em `MS/cosmetics/explorador/pecas.tsx` |
| 8 | Quadrado sem degrau, sobre fundo escuro | 52, raio 17, seta 28 | `MS/live/live-explorador.tsx:89-95` |
| 9 | Botão com o caractere `‹` no lugar da seta | 48, letra 18 | `recado-thread-client.tsx:171-177` ("‹ Recados") e `APP/certificados/page.tsx:29-35` ("‹ Meu espaço") |
| 10 | Texto azul com seta | 44, seta 20 | `APP/comunidade/turma/page.tsx:43-50` e `MS/live/live-learner-room.tsx:319-329` (os dois também diferem entre si) |
| 11 | Pílula azul cheia no fim da página | 44, letra 14 | `APP/como-fazer/[slug]/page.tsx:159-170` |

**Sem voltar nenhum:** Ranking, Recados, Mural, Clube e Comunidade na Faísca, no Construtor e no Inventor
(`FaiscaCabecalho` e `ConstrutorTopo` não têm lugar para ele: `CK/faisca/faisca-parts.tsx:47-101`, `EX/explorador-parts.tsx:74-92`); Certificados no
Arquiteto, Visionário e Realizador (`APP/certificados/page.tsx:46-54`); Comunidade do Arquiteto.

**O nome do destino também varia:** "Voltar para Meu espaço", "Voltar ao início", "Voltar à Comunidade", "Voltar aos recados",
"Voltar às oficinas", "Voltar para as oficinas", "‹ Recados", "Comunidade" (`CK/nav.ts` e telas citadas).

O `CLAUDE.md:3851` do pacote já manda "Voltar: UM componente só". Os desenhos 4 a 11 nasceram depois dessa regra ou fora dela.

### 2.2 Cabeçalho: 8 desenhos

| Desenho | Voltar | Ouvir | Apoios | Título | Onde |
| --- | --- | --- | --- | --- | --- |
| `FaiscaCabecalho` | não | pílula 56 | sim | 48 a 60 px | Faísca |
| `LinhaDoTopo` (e as cascas `ExploradorTopo`, `EspacoTopo`, `TopoConvivio`) | quadrado | pílula 52 | sim | 30 a 48 px | Explorador |
| `ConstrutorTopo` | não | não | não | 36 a 48 px + frase | Construtor e Inventor |
| `KidsPageHeader` | pílula **acima** do título | só em Recados, Oficinas e Ajuda | não | 32 a 45 px (34 no Visionário, 30 no Realizador) + selo amarelo | Arquiteto, Visionário, Realizador; e Oficinas, coleção e passo a passo nas outras |
| `ClubeHeader` | pílula | não | não | título **dentro** de um herói azul | Clube do Arquiteto em diante |
| Topo do Arquiteto | não | não | não | 38 px fixos + rótulo | Comunidade do Arquiteto |
| `<header>` solto | não | não | não | 30 px | Certificados do Arquiteto em diante |
| `QuartoHeader` e barra do avatar | redondo 44 | não | não | 24 px | Quarto e avatar, menos Explorador |

### 2.3 Janela: 8 desenhos

| Janela | Largura | Raio | Sombra | Fundo de trás | X | Fecha tocando fora | Título |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `Dialog` comum (`UI/components/ui/dialog.tsx:46-107`) | 32 rem | 12 | solta | preto 40% com desfoque | 44, ícone **16** | sim | **18 px** |
| A: `EX/janela.tsx:15-91` | 46 rem | 28 | 6 px `#16213d` | `rgb(15 26 51/.66)` | 52, ícone 28 | **não** | 30 |
| B: `MS/cosmetics/explorador/pecas.tsx:103-187` | 46 rem | 32 | 6 px `#26324c` | `#26324c` 72% | 52, ícone 28 | sim | 30 a 36 |
| C: `EX/convivio-pecas.tsx:92-167` | 50 rem | 32 | 8 px `#0f1a33` | `.62` | **48**, ícone 24 | sim | 28 a 36 |
| D: pedido e "No ar" (`EX/mural-mostrar.tsx:334-346, 765-777`) | 45 e 47,5 rem | 32 | 8 px | `.62` | **não tem** | sim | até 44 |
| Baú (`CK/chest-reward.tsx:38-54`) | 24 ou 36 rem | 24 | solta | preto 60% | não tem | não | 24 ou 48 |
| No Mural (`MS/lesson-ui/mural-celebration.tsx:46-60`) e cartão do jogo | 28 e 24 rem | 24 | solta | preto 60% | "Fechar" em texto | sim | 24 |
| Tela do adulto (`EX/convivio-pecas.tsx:199-249`) | tela toda | sem | sem | rosa `#c8246f` | "Não precisa mais" | não | grande |

- A e B têm o **mesmo nome** (`JanelaDoExplorador`) e são componentes diferentes.
- O `Dialog` só ganhou roupa de faixa no Explorador (`CSS/explorador-aula.css:64-96`). Na Faísca, a janela "Editar perfil" abre com
  título de 18 px e X de 16 px. É a faixa menor com a janela mais miúda.
- No quarto e no avatar, menos no Explorador, comprar não abre janela: aparece uma faixa verde-limão no meio da página.

### 2.4 Abas e filtros: 8 desenhos

| Desenho | Onde |
| --- | --- |
| `KidsTabs`: trilho branco, ativa azul cheia, raio total | Só no **Arquiteto** (as outras faixas repintam em CSS, ele ficou sem regra) |
| `KidsTabs` repintada: trilho cinza raio 20, ativa branca 48 px, degrau 3 | Faísca, Construtor, Inventor (`CSS/faixa-aula.css:271-285`); 40 px sem degrau no Visionário e no Realizador |
| Abas da liga: trilho cinza raio 20, ativa branca raio 15, 48 px, sem degrau | `EX/espaco/liga.tsx:66-86` |
| `ComunidadeAbas`: trilho cinza raio 16, ativa branca raio 12, 44 px, degrau 2 | `CK/construtor/comunidade-abas.tsx:15-39` |
| `cv-alterna`: trilho `#dbe3ef`, botão 46 px | `CSS/explorador-convivio.css`, Mural do Explorador |
| Modos do quarto: trilho `#d9e1ed` no Explorador; pílula `bg-muted` nas outras | `room-builder-view-explorador.tsx`, `room-builder-view.tsx` |
| Abas do avatar: dois botões azuis com emoji "🎨" e "📸" | `configurator.tsx` |
| Filtros do Mural: `fx-botao` 48 px, ativo **rosa**, nas `fx`; `KidsChip` 44 px do Arquiteto em diante | `CK/kids-space-sections.tsx:316-384` e 50-98 |

Seis destas são a mesma ideia (trilho cinza com a ativa branca) com medidas diferentes.

### 2.5 Escolhido (o que mostra que algo está marcado)

Só no Explorador há cinco sinais: anel azul 4 px (`EX/janela.tsx:94-139`), cor cheia e tinta escura (avatar), amarelo (peça do quarto) e
anel rosa 3 px (`EX/convivio-pecas.tsx:259-300`). No Inventor, turquesa `#ddf1f2` (`CK/inventor/como-participar.tsx`). No Arquiteto, anel azul 3 px
com degrau (`CSS/arquiteto.css:264-270`). A figurinha marcada no Mural usa borda azul 2 px (`kids-space-detail.tsx:509`).

### 2.6 Botões

- **Principal:** `fx-botao` (68, 58, 52 e 50 px da Faísca ao Inventor), `sz-btn-gradient` repintado, `aq-botao` (52 px, raio 14, só Arquiteto) e botões escritos
  na hora, `rounded-full bg-primary` 44 px: `CK/help/help-tool-notice.tsx`, `configurator.tsx:522-530`,
  `como-fazer/[slug]/page.tsx:159-170`.
- **Cor do principal sem regra:** "Tentar de novo" é azul na Faísca (`faisca-estados.tsx:67`) e no Explorador (`esqueleto.tsx:34`), **amarelo** nos certificados
  (`certificados.tsx:62-68`) e **rosa** no Mural e nos Recados do Explorador (`convivio-recados.tsx:515-519`).
- **Tamanho trocado:** a Faísca usa botões `fx-botao--ex` (medida do Explorador) em "Mostrar uma criação" (`CK/mural-mostrar-faixas.tsx`).
- **"Fazer a minha versão", "Jogar", "Copiar link"** têm um desenho no cartão do Mural (`kids-space-detail.tsx:141-259`), outro no cartão do Explorador, outro na
  janela "Seu jogo está no Mural!" (`mural-celebration.tsx:73-111`).

### 2.7 Cartão

`fx-carta` (raio 28, contorno 2, degrau 5), `fx-carta-plana` (sem degrau), `kids-carta` (repintada por faixa), `kids-card` (Ajuda), `aq-carta` (raio 22, contorno 1,5,
degrau 4), carta de conquistas `rounded-[1.75rem] bg-card` sem contorno (`CK/badge-showcase.tsx:45`) e linhas `bg-[#eff3f9]` do Clube do Explorador
(`convivio-clube.tsx:438`). O mesmo projeto tem quatro cartões diferentes: `ShowcaseCard`, cartão do Mural do Explorador, `PublicPortfolio`
(`CK/public-portfolio.tsx:55-84`) e o jogo do perfil público do Explorador.

### 2.8 Vazio: 7 desenhos

| Desenho | Onde |
| --- | --- |
| Círculo amarelo 96 px com ícone, sem Zappy e sem Ouvir (`CK/kids-empty-state.tsx:25-70`) | Recados, Oficinas, Ajuda, Ranking |
| `ExploradorRecado`, Zappy parado até 288 px (`EX/pagina.tsx:367-420`) | Certificados, Acervo do Explorador |
| `EstadoDaLista`, Zappy parado 96 a 240 px (`EX/convivio-pecas.tsx:467-518`) | Convívio do Explorador |
| `FiguraDoRecado`, ladrilho com ícone (`EX/espaco/pecas.tsx`) | Certificados do Explorador |
| Cartão plano com Zappy parado (`recados-client.tsx:66-86`) | Recados da Faísca, Construtor e Inventor |
| Robô genérico em círculo (`kids-space-content.tsx:459-467`) | Clube, seis faixas |
| Frase solta | Perfil público (`public-profile-view.tsx:122-124`, `public-portfolio.tsx:43-47`), conquistas (`badge-showcase.tsx:84-86`), Nossa turma |

Existe um vazio pronto da Faísca (`FaiscaVazio`, `faisca-estados.tsx:158-203`), usado nas bibliotecas, que **nenhuma tela desta área usa**.

### 2.9 Erro: 8 desenhos e 7 frases

`FaiscaPedacoNaoVeio`, `ParteNaoVeio`, `EstadoDaLista`, `ErroDaPeca` rosa (`convivio-pecas.tsx:452-461`), erro **amarelo** do `mudar-nome.tsx`, `KidsRecado`, `KidsEmptyState`
"em pausa", frase solta sem botão (`APP/recados/page.tsx:160-163`).

Frases: "não veio agora", "não vieram agora", "não abriu agora", "Não conseguimos trazer", "Não consegui abrir", "Não consegui carregar", "Abra esta página novamente
para tentar de novo". Botões: "Tentar de novo", "Tentar novamente", "Tentar enviar de novo".

**Peças sem uso:** `CK/kids-space-read-error.tsx` (só entraria se a página não dissesse o título, e as duas dizem) e `CK/missions-panel.tsx` (nenhuma tela a
monta, só o teste). Podem sair, para ninguém copiar delas.

### 2.10 Espera: 5 desenhos

`FaiscaEsqueleto`, `ExploradorEsqueleto`, esqueletos antigos de cada rota (perfil, ranking, quarto, Clube), `EsqueletoDeLinhas` (recado aberto) e
`EsperaDaFaixa` (certificados do Explorador, `certificados.tsx:71`). Ranking, quarto e Clube têm `loading.tsx` sem faixa: no Explorador a página nova aparece depois
de um esqueleto do desenho velho. Os Avisos da equipe do Explorador ficam **vazios** enquanto leem, só com texto para leitor de tela
(`EX/convivio-avisos.tsx:144-147`).

### 2.11 Moeda, selo "Novo", denúncia, minha mensagem

- **Moeda, 3 desenhos:** `ZappyCoin` (perfil, avatar, baú), `Coins` da biblioteca de ícones (quarto e avatar do Explorador, `cosmetics/explorador/pecas.tsx:193, 276, 366`),
  emoji 🪙 (quarto das outras, `morada-room-builder.tsx:786, 833, 874`).
- **"Novo", 3 desenhos:** vermelho maiúsculo 12 px, azul maiúsculo 12 px (`recados-client.tsx:134, 184`), amarelo grande no Explorador.
- **Denunciar, 3 ícones e 4 nomes:** bandeira "Avisar a equipe" (`kids-space-detail.tsx:533`), megafone "Algo me incomodou" (Mural do Explorador), escudo "Avisar a equipe"
  (Clube do Explorador, `convivio-clube.tsx:609`), "Quero contar algo que me incomodou" (Recados) e a janela "Relato protegido".
- **Minha mensagem:** no Explorador é azul forte `#1d5bf0` no recado e azul claro `#dde7fb` no Clube. Nas outras, `kids-marca`.

### 2.12 Nomes diferentes para a mesma coisa

| Coisa | Nomes que aparecem |
| --- | --- |
| Personagem | "Meu personagem" (Faísca, menu do topo; Arquiteto em diante), "Meu avatar" (Construtor, Inventor, tela) |
| Quarto | "Meu quarto", "Meu ambiente 3D" |
| Criações | "Minhas criações", "Meu acervo" |
| Certificados | "Certificados", "Meus certificados" |
| Ranking | "Ranking", "Ranking e liga", "Ranking dos Criadores", "Minha liga" |
| Ajuda | "Me ajuda", "Como fazer", "Biblioteca de ajuda" |
| Recados | "Recados", "Recados da equipe" |
| Oficinas | "Oficinas", "Oficinas ao vivo" |
| Publicar | "Pôr no Mural" (Explorador), "Colocar no Mural" (`mural-mostrar-faixas.tsx:310-389`) |
| Pedidos | "Meus pedidos", "Seus pedidos" |
| Guardar | "Guardar", "Salvar" |
| Mais itens | "Ver mais", "Ver mais recados", "Carregar mais", "Carregar mais conversas", "Ver mais projetos", "Ver mais encontros" |

---

## 3. O que muda de propósito e onde a escadinha quebra

### 3.1 O que muda de propósito e deve ficar

| Regra | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Botão (`CSS/faixa-tokens.css:22-98`) | 68 | 58 | 52 | 50 | 44 | 44 | 40 |
| Botão grande | 84 | 70 | 62 | 58 | 52 | 48 | 44 |
| Ladrilho | 52 | 44 | 38 | 36 | 32 | 28 | 24 |
| Raio | 22 | 18 | 16 | 15 | 14 | 12 | 10 |
| Degrau | 5 | 5 | 4 | 4 | 4 | 2 | 0 |
| Convívio | Fora do menu | Mural com frases prontas; escreve com ajuda | Mural, Clube, turma, começos de frase | igual + diário | Comunidade com 4 portas | Comunidade | Comunidade |
| Ouvir | Em tudo | Em tudo | Sem Ouvir ("a criança já lê sozinha", `explorador-parts.tsx:72`) | sem | nas telas comuns | nas telas comuns | nas telas comuns |
| Mascote | Sim | Sim | Pouco | Pouco | Pouco | Pouco | Nenhum (`CSS/realizador.css:152-154`) |

Os tokens existem e formam uma boa escada. O problema é que muitas telas desta área não os usam.

### 3.2 Onde quebra

1. **Faísca menor que o Explorador.** Baú, janela de editar perfil, perfil de outra criança, coleção da Ajuda, Clube, quarto, avatar e
   Oficinas usam na Faísca a tela comum, com letra de 12 a 15 px. O Explorador tem todas próprias e grandes. A faixa de 5 a 6 anos fica
   mais difícil de ler que a de 7 a 8.
2. **Explorador para Construtor é o maior baque.** O Meu espaço passa de 6 portas arrumadas, com páginas de dentro, para uma página só, comprida, com tudo
   empilhado. Somem o voltar, o Ouvir, os Apoios no topo, o herói e o Zappy de uma vez. As janelas próprias do Mural, do Clube e dos Recados voltam às comuns.
3. **Construtor e Inventor para Arquiteto trocam de família de peças.** `fx-carta` vira `kids-carta` e `aq-carta`; o topo vira `KidsPageHeader` com selo
   amarelo; a aba branca vira azul cheia; o voltar aparece pela primeira vez, em pílula.
4. **O Ouvir some e volta.** Existe na Faísca e no Explorador, some no Construtor e no Inventor, volta no Arquiteto, no Visionário e no Realizador em Recados, Oficinas e
   Ajuda (`KidsPageHeader` com `ZappyOuvirButton`).
5. **As divisões da liga** aparecem do Explorador ao Arquiteto e somem no Visionário e no Realizador (`APP/ranking/page.tsx:129-130`).
   Pode ser de propósito; não achei a regra escrita.
6. **"Mostrar uma criação" some do Arquiteto em diante** no Mural (`kids-space-content.tsx:224`). Quem tem 13 anos ou mais publica direto, mas quem está sem data de nascimento também
   precisa do pedido (`APP/mural-dos-criadores/page.tsx:58-68`) e não vê o botão. Efeito real não confirmado.
7. **"Nossa turma"** (`APP/comunidade/turma/page.tsx`) só tem link no Arquiteto. O Construtor e o Inventor mostram a turma em outra tela, com outro desenho.
8. **Troca de roupa depois de abrir.** A pele das quatro primeiras faixas só entra quando `FaixaNaRaiz` roda no navegador (`CK/faixa/faixa-na-raiz.tsx:12-20`).
   Botões, cartões e abas comuns podem aparecer no desenho antigo por um instante e mudar. Não confirmado em tela.

---

## 4. Padrão sugerido

Regra geral: **uma peça por função, a mesma nas sete faixas, medida pelos tokens de `CSS/faixa-tokens.css`.** O Explorador é a base, porque é o único que já cobre
todas as telas desta área. As outras faixas herdam o arranjo e mudam só tamanho, relevo, cor de destaque e quantidade de texto.

| Função | Desenho que já existe e vale para todas | O que varia por faixa |
| --- | --- | --- |
| **Voltar** | Quadrado branco com seta, à esquerda do título (`VoltarPara` com `soSeta`, `EX/pagina.tsx:158-180`). Com o nome ao lado só quando a tela não tem título | Tamanho 64, 52, 48, 48, 44, 44, 44; raio e degrau dos tokens. Realizador sem degrau, contorno 1 px |
| **Voltar sobre cena escura ou 3D** | O mesmo quadrado, sem versão de vidro | Igual |
| **Cabeçalho** | `LinhaDoTopo` (`EX/pagina.tsx:88-152`): voltar, título, Ouvir, à direita ações e Apoios. Frase curta embaixo como opção, do Construtor em diante | Título pelos tamanhos de hoje. Ouvir em pílula na Faísca e no Explorador, só o desenho do Construtor em diante. Selo amarelo sai |
| **Ação principal** | `fx-botao` com `corDa` da parte | Altura e raio dos tokens. Uma ação principal por bloco |
| **Ação secundária** | `fx-botao--branco` | igual |
| **Tentar de novo** | Azul, com seta de recomeçar | Só o tamanho |
| **Abas** | Trilho cinza com a ativa branca (regra de `faixa-aula.css:271-285` no `KidsTabs`) | Altura e raio dos tokens. O Arquiteto passa a seguir |
| **Filtros** | `KidsChip` com o mesmo sinal de escolhido das abas | tamanho |
| **Escolhido** | Anel na cor de ação com o fundo claro dela, mais o "check" quando for resposta | espessura 4, 4, 3, 3, 3, 2, 2 |
| **Cartão** | `fx-carta` para o que é parte da página; `fx-carta-plana` dentro de outro cartão | raio, contorno e degrau dos tokens |
| **Cartão de projeto** | O do Mural do Explorador: capa, título, quem fez, uma ação "Jogar", o coração | Contadores e primeiro comentário a partir do Construtor |
| **Janela** | Uma só, com as medidas da C (50 rem é o máximo, 32 de raio), o X de 52 da A e da B, fechar tocando fora e Esc | Largura 46 rem na Faísca e no Explorador, 40 do Construtor ao Arquiteto, 32 no Visionário e no Realizador. Zappy só até o Inventor |
| **Comprar** | Janela, como no Explorador. A faixa na página sai | igual |
| **Vazio** | Zappy animado, frase, detalhe, uma ação (`FaiscaVazio` e `ExploradorRecado` viram um) | Tamanho do Zappy 128, 112, 96, 80, 64; Visionário e Realizador com ícone |
| **Erro de um pedaço** | `FaiscaPedacoNaoVeio`: cartão no lugar, "X não veio agora.", "Tentar de novo" | igual |
| **Erro da página** | Peça das falhas em `CK/faixa/esperas.tsx` (já tem as sete) | igual ao que já existe |
| **Espera** | Título de verdade e as formas da página (`EX/esqueleto.tsx`), aviso aos 8 segundos | Altura e quantidade de formas |
| **Mais itens** | "Ver mais", botão branco, centralizado | tamanho |
| **Novo** | Etiqueta amarela com tinta escura | tamanho |
| **Moeda** | `ZappyCoin` | tamanho |
| **Contar que algo incomodou** | Megafone, "Algo me incomodou", janela de `EX/convivio-incomodo.tsx` | Do Construtor em diante com espaço para escrever; do Arquiteto em diante o texto pode ser "Avisar a equipe" |
| **Conversa** | `EX/convivio-recados.tsx`: foto da equipe, balões, resposta embaixo, sem rolagem própria | Respostas prontas só na Faísca e no Explorador |

**Nomes únicos sugeridos:** Meu espaço, Meu personagem, Meu quarto, Minhas criações, Meus certificados, Ranking e liga, Recados, Oficinas, Me ajuda (até o Explorador) e Como fazer
(do Construtor em diante, como já está em `core/src/kids-platform/index.ts:86`), Pôr no Mural, Meus pedidos, Guardar, Ver mais, Tentar de novo. Erro sempre "X não veio agora." ou
"X não abriu agora.". O voltar sempre "Voltar para X".

**Arranjo do Meu espaço, em escadinha**

| Faixa | O que tem |
| --- | --- |
| Faísca | Herói com avatar, 3 portas grandes, adesivos |
| Explorador | Como está: herói e 6 portas, páginas de dentro |
| Construtor | As mesmas 6 portas + "Meu acervo" com números |
| Inventor | Construtor + Meu diário + Como prefiro receber ajuda |
| Arquiteto | Inventor em linhas mais densas + números da semana + o que mostrar na liga |
| Visionário | Arquiteto sem ladrilho colorido, com portfólio na frente |
| Realizador | Lista simples, sem mascote |

---

## 5. Lista de pranchas

### 5.1 Comuns (desenhar uma vez, com as sete medidas lado a lado)

1. Voltar: normal, foco, apertado, com nome, sobre cena.
2. Cabeçalho: com e sem voltar, com ações, com frase, no celular.
3. Janela: pergunta, formulário, confirmar, com Zappy, com figura, no celular.
4. Abas e filtros.
5. Escolhido em cartão, chip, resposta e peça.
6. Vazio, erro de pedaço, erro de página, espera, demora.
7. Cartão de projeto e cartão de pessoa.
8. Conversa: mensagem da equipe, minha mensagem, resposta, enviando, falhou.
9. Algo me incomodou: motivo, enviado, falhou.
10. Moeda, "Novo", número de avisos no sino, estrela, chama e raio (com e sem conquista).
11. Baú aberto e "Está no Mural".
12. Página não disponível: fechado pelo plano, desligado pela família, próxima faixa.

### 5.2 Por faixa (sete vezes, salvo onde diz)

| Prancha | Faixas |
| --- | --- |
| Meu espaço, computador e celular | 7 |
| Conquistas, dias, do meu jeito | 7 (na Faísca e do Arquiteto em diante, dentro da página) |
| Editar nome | 7, uma janela só com tamanhos |
| Meus certificados: lista e vazio | 7 |
| Ranking e liga: liga, mês, vazio, em pausa, desligado | 7 |
| Meu personagem: escolher, comprar, foto, sem moedas, salvando, erro | Faísca e Construtor a Realizador (Explorador já tem) |
| Meu quarto: arrumar, comprar, mudou em outro lugar, sem moedas, erro, dicas | Faísca e Construtor a Realizador |
| Comunidade, a porta | Faísca, Construtor e Inventor (uma), Arquiteto, Visionário e Realizador (uma) |
| Nossa turma | Construtor a Realizador |
| Mural: lista, vazio, projeto aberto, comentar | Faísca, Construtor, Inventor, Arquiteto, Visionário, Realizador |
| Mostrar uma criação e pedir ao adulto | Faísca, Construtor, Inventor |
| Clube: conversas, vazio, conversa aberta, nova conversa, combinados | Construtor a Realizador; Faísca só se o Clube ficar para ela (dúvida 1) |
| Avisos da equipe | 7 |
| Recados: lista, vazio, recado aberto, pedir ajuda, contar algo | 7 |
| Ajuda: início, coleção, passo a passo, busca | 7 (busca só do Explorador em diante) |
| Oficinas: lista, vazio, preparar, fim | Inventor a Realizador; Explorador já tem |
| Perfil de outra criança: aberto e fechado | 7 |
| Porta do Arquipélago no menu e a página abrindo, com o menu lateral | 1 comum |

---

## 6. Para o design system

Medidas na ordem Faísca, Explorador, Construtor, Inventor, Arquiteto, Visionário, Realizador (F, E, C, I, A, V, R).

### Voltar

- **Função:** ir para a tela de cima. **Usar** em toda tela que não é item do menu. **Não usar** em item do menu, em janela (lá é o X) nem no fim da página.
- **Partes:** quadrado, seta para a esquerda, nome ao lado (opcional).
- **Tamanhos:** 64, 52, 48, 48, 44, 44, 44. Seta: 28, 24, 22, 22, 20, 20, 20, traço 3.
- **Estados:** normal com contorno e degrau; foco com anel de 4 px na tinta, afastado 4; apertado desce o degrau; sem estado desligado; carregando não tem.
- **Texto padrão:** "Voltar para X". **Acessibilidade:** o nome completo no `aria-label` quando só aparece a seta; sem `title` igual ao nome (`back-button.tsx:79-82`).
- **Base:** `EX/pagina.tsx:158-180`. **Substitui:** `MS/lesson-ui/back-button.tsx`, `EX/espaco/pecas.tsx:16-27`, `EX/convivio-pecas.tsx:64-72`, o voltar de
  `TopoDoPalco`, `live-explorador.tsx:89-95`, `live-learner-room.tsx:319-329`, `certificados/page.tsx:29-35`, `recado-thread-client.tsx:171-177`, `turma/page.tsx:43-50`, `como-fazer/[slug]/page.tsx:159-170`.
- **Por faixa:** F maior. E igual ao de hoje. C, I menores. A menor, degrau 4. V degrau 2, contorno 1. R sem degrau.

### Cabeçalho da página

- **Função:** dizer onde a pessoa está. **Usar** uma vez por página, sempre no mesmo lugar. **Não usar** dentro de cartão nem de janela.
- **Partes:** Voltar, título, Ouvir, ações à direita, Apoios, frase.
- **Tamanhos do título:** 60, 48, 48, 44, 38, 34, 30. No celular: 36, 30, 28, 28, 26, 26, 24, com o encolhimento pela maior palavra (`pagina.tsx:112-126`).
- **Estados:** normal e chegando (título de verdade, sem voltar falso). **Acessibilidade:** um `h1`; ao trocar de tela sem trocar de página, o foco vai ao título (`convivio-pecas.tsx:51-55`).
- **Base:** `EX/pagina.tsx:88-152`. **Substitui:** `FaiscaCabecalho`, `ConstrutorTopo`, `KidsPageHeader`, `ClubeHeader`, `EspacoTopo`, `TopoConvivio`, `QuartoHeader`, o topo de `arquiteto-comunidade.tsx`.
- **Por faixa:** F Ouvir em pílula e Apoios. E igual. C, I Ouvir só no desenho e uma frase. A, V, R igual ao C, sem Apoios no topo (ficam no Meu espaço).

### Janela

- **Função:** decidir ou completar algo sem sair da tela. **Usar** para comprar, confirmar, escrever pouco, escolher. **Não usar** para ler muito nem para formulário longo (vira página).
- **Partes:** figura ou ladrilho, título, frase, Ouvir, X, conteúdo, ações.
- **Tamanhos:** largura 46, 46, 40, 40, 40, 32, 32 rem; raio 32, 32, 28, 28, 22, 14, 12; título 36, 36, 28, 26, 24, 22, 20; X 60, 52, 48, 48, 44, 44, 44, com ícone de 24 no mínimo até o Inventor.
- **Estados:** aberta, ocupada (ação com "Enviando", X continua), erro dentro da janela. **Acessibilidade:** `useModalA11y` (foco preso, Esc, devolve o foco), `aria-labelledby`, fecha tocando fora, menos quando perderia texto escrito.
- **Texto padrão:** ação "Guardar", "Comprar", "Pôr no Mural"; saída "Agora não".
- **Base:** `EX/convivio-pecas.tsx:92-167`. **Substitui:** `UI/components/ui/dialog.tsx` nas telas do Kids, `EX/janela.tsx`, a `JanelaDoExplorador` de `MS/cosmetics/explorador/pecas.tsx`, as duas de `mural-mostrar.tsx`, `chest-reward.tsx`, `mural-celebration.tsx`, `game-card-dialog.tsx` e as faixas de compra do quarto e do avatar.
- **Por faixa:** só tamanho; Zappy até o Inventor; R sem degrau.

### Abas

- **Função:** trocar de lista na mesma tela. **Usar** com 2 a 4 opções. **Não usar** para trocar de página (aí é link com `aria-current`, mesmo desenho).
- **Tamanhos:** 60, 52, 48, 46, 44, 40, 40. **Estados:** ativa branca com sombra curta, foco, desligada.
- **Acessibilidade:** botões com `aria-pressed` e grupo com nome (`CK/kids-tabs.tsx:32-37`).
- **Base:** `CK/kids-tabs.tsx` + `CSS/faixa-aula.css:271-285`. **Substitui:** `liga.tsx:66-86`, `comunidade-abas.tsx`, `cv-alterna`, os modos do quarto e do avatar.
- **Por faixa:** só medidas. A passa a ter a mesma ativa branca.

### Cartão de opção (escolha de motivo, assunto, ajuda)

- **Partes:** ladrilho com figura, título, frase opcional. **Tamanhos:** 80, 64, 60, 56, 52, 48, 44 de altura mínima.
- **Estados:** normal, foco, marcado (anel e fundo claro da cor de ação), desligado com o motivo escrito.
- **Acessibilidade:** `radiogroup` ou `aria-pressed`; nunca só a cor.
- **Base:** `OpcoesComFigura` em `EX/convivio-pecas.tsx:259-300`. **Substitui:** `EscolhasComFigura` (`EX/janela.tsx:94-139`), rádios de `help-center.tsx:363-377`, `ComoParticipar`, chips de `ThreadComposer`.
- **Por faixa:** F e E sempre com figura. C em diante a figura é opcional.

### Vazio, erro e espera

- **Função:** dizer o que está acontecendo e o próximo passo. **Partes:** Zappy, frase, detalhe, Ouvir (F e E), uma ação.
- **Quando:** pedaço da página que falhou fica no lugar dele; a página inteira só quando o principal falhou.
- **Texto:** vazio diz o que vai aparecer ali; erro "X não veio agora." + "Tentar de novo"; espera sem frase até 8 segundos.
- **Acessibilidade:** `role="status"` no vazio e na espera; `role="alert"` no erro.
- **Base:** `CK/faisca/faisca-estados.tsx`, `CK/faixa/esperas.tsx`, `EX/esqueleto.tsx`. **Substitui:** `KidsEmptyState`, `EstadoDaLista`, `ParteNaoVeio`, `FeedStatus`, o uso de `KidsAccessUnavailable` nesta área, `help-unavailable.tsx`, os `loading.tsx` de perfil, ranking, quarto e Clube.
- **Por faixa:** Zappy animado até o Inventor; A Zappy parado pequeno; V e R ícone de traço, sem mascote.

### Fala do Zappy (balão)

- **Partes:** Zappy animado, balão com bico, Ouvir dentro. **Usar** para uma frase curta. **Não usar** para aviso de erro nem em lista.
- **Tamanhos do Zappy:** 112, 96, 80, 64. A em diante não usa.
- **Bico:** continuação do balão, mesmo contorno e mesma sombra; quando o balão desce para baixo do Zappy, o bico vai para cima.
- **Base:** `ZappyFala` (`CK/faisca/faisca-parts.tsx:104-126`) + `fx-balao` (`UI/styles/faixa-faisca.css:200-225`), trocando `KidsMascot` por `KidsMascotAnimated`.
- **Substitui:** as montagens soltas em `convivio-clube.tsx:177-182` e `pagina.tsx:326-329`.

### Cartão de projeto

- **Partes:** capa 3:2, título em até duas linhas, quem fez, Jogar, coração, mais opções.
- **Estados:** publicado, esperando a equipe, só para jogar, sem capa (desenho da ferramenta, nunca emoji).
- **Base:** `EX/convivio-mural.tsx` (cartão). **Substitui:** `ShowcaseCard` (`kids-space-detail.tsx:311-466`), cartão de `public-portfolio.tsx:55-84`, jogo do perfil público do Explorador.
- **Por faixa:** F e E sem contador; C em diante contador e primeiro comentário; R lista mais densa.

### Conversa

- **Partes:** foto, nome, mensagem, hora, Ouvir (`OuvirTexto`, voz do aparelho, para texto de pessoa), resposta, enviar.
- **Estados:** chegando, vazia, enviando, falhou com o texto guardado, encerrada.
- **Base:** `EX/convivio-recados.tsx:407-591`. **Substitui:** `recado-thread-client.tsx:203-300`, `ThreadDetail` nas conversas.
- **Por faixa:** F e E respostas prontas e "Falar"; C em diante começa pelo campo de escrever.

### Porta (atalho do Meu espaço e da Comunidade)

- **Partes:** ladrilho da cor da parte, nome, número que interessa, seta. **Tamanhos do ladrilho:** 64, 60, 44, 40, 40, 32, 28.
- **Base:** `Porta` em `EX/espaco/pecas.tsx:56-90`. **Substitui:** `FaixaCartao` com `baixo`, `CantinhoLink`, `aq-carta` da Comunidade, `KidsFeatureCard` nesta área.
- **Por faixa:** F bloco de cor cheia; E a I cartão branco com ladrilho; A cartão denso; V sem ladrilho, só ícone; R linha de lista.

### Moeda, "Novo", número de avisos

- Moeda: `ZappyCoin`, 28, 24, 20, 20, 18, 16, 16, sempre com o número e a palavra para leitor de tela.
- "Novo": etiqueta amarela, nunca maiúscula, letra a partir de 14.
- Número no sino: círculo de no mínimo 20 com letra 12. Hoje é 16 com letra 10 (`CK/recados-bell.tsx:156`, `CK/clube-activity-bell.tsx:130`).

---

## 7. Defeitos de acabamento

### 7.1 Os cinco tipos que a Helena apontou

| Tipo | Nesta área | Correção |
| --- | --- | --- |
| **1. Ícone de traço preenchido** | Coração "Gostei" preenchido quando marcado: `EX/convivio-mural.tsx:413`, `EX/convivio-clube.tsx:471` (Explorador) | Coração de traço sempre; marcado ganha fundo rosa claro e contorno rosa, ou um coração desenhado cheio de propósito, igual nos dois lugares |
| | Estrela dos adesivos: `CK/faisca/faisca-espaco.tsx:122` (Faísca) | Desenho próprio de estrela, como as estrelas acesas (`CSS/faisca.css:59-65`) |
| | Chama e raio dos números do Construtor e do Inventor: `EX/explorador-parts.tsx:37, 62` (`fill="currentColor"`, traço 1,5). No Meu espaço do Explorador os mesmos ícones são só traço (`meu-espaco.tsx:106, 118`) | Uma chama e um raio só, na plataforma toda |
| | "Play" cheio: `EX/espaco/ajuda.tsx` e cartões usam os dois jeitos (cheio e traço) | Decidir um. Sugestão: "Play" sempre no triângulo cheio, desenhado, sem ser ícone de traço pintado (dúvida 3) |
| **2. Zappy 3D antigo** | **Nenhum achado nesta área.** Abri `public/zappy/happy, speaking, thinking, celebrating, sleeping.webp` e o pôster da animação em `public/edisvg`: todos são flat 2D neste commit, trocados em `90fd55bc7e` (24/12, 09h14) | Se a Helena ainda vê o 3D, pode ser a versão publicada ou guardada no navegador. Os jogos de Computação leem os mesmos arquivos `/zappy/*.webp` (`computacao/tela.ts`), então devem ter mudado junto. Conferir na staging |
| **3. Bico do balão** | `UI/styles/faixa-faisca.css:214-225`: o bico tem contorno só do lado de fora, mas **não tem o degrau** de 5 px que o balão tem. Vale para `ZappyFala`, Clube (`convivio-clube.tsx:179`), recado aberto (`convivio-recados.tsx:569`) e herói (`pagina.tsx:327`) | Balão e bico num desenho só, com o mesmo contorno e degrau |
| | O bico avança 18 px para fora e o espaço até o Zappy é de 8 px (`faisca-parts.tsx:116`) ou 12 px (`convivio-clube.tsx:177`): encosta por cima da figura (conta minha, não medido) | Espaço de no mínimo 20 px |
| | Balão que desce de linha no celular continua com o bico para a esquerda (`faisca-parts.tsx:116-118`) | Bico para cima quando empilha |
| | Balões do Clube do Explorador não têm bico nenhum, e os do recado têm | Mesmo balão nos dois |
| **4. Voz antiga** | Nenhum caso encontrado. `OuvirTexto` usa a voz do aparelho para texto escrito por pessoas, de propósito | Manter e dizer isso na regra: voz do Zappy só para frase da plataforma |
| **5. Criança genérica** | Avatar de quem não tem foto é um rosto genérico antigo em SVG (`CK/kids-avatar.tsx`, `DefaultAvatar`, rosto `#ecad80`, corpo `#3498db`) | Rosto do Dedé e da Debinha não serve (é a criança, não o personagem). Sugestão: silhueta flat 2D na cor escolhida |
| | Colega da turma aparece só com a inicial numa bola colorida (`APP/comunidade/turma/page.tsx:94-100`) e o exemplo da Comunidade do Arquiteto tem uma bola "L" | Usar o avatar de verdade quando existir |
| | Certo e deve ficar: pergunta do avatar com Debinha e Dedé flat (`configurator-client.tsx:12-13`) e Helena flat nas Oficinas e nos Recados do Explorador | |

### 7.2 Zappy parado onde caberia o animado

`KidsMascot` e `ZappyStill` são figuras paradas. O animado existe (`KidsMascotAnimated`) e nesta área só aparece no Mural vazio, no baú e em "Seu jogo está no Mural!".

| Lugar | Onde |
| --- | --- |
| Falas com balão | `faisca-parts.tsx:117`, `convivio-clube.tsx:178`, `pagina.tsx:326` |
| Recados e vazios | `pagina.tsx:404`, `convivio-pecas.tsx:490`, `recados-client.tsx:68`, `faisca-estados.tsx:101, 141, 180` |
| Janelas | `cosmetics/explorador/pecas.tsx:151`, `convivio-clube.tsx:1027`, `convivio-incomodo.tsx:86`, `convivio-recados.tsx:916`, `clube-combinados.tsx:99` |
| **Festa de publicar no Mural do Explorador** | `mural-mostrar.tsx:784`. Na mesma festa das outras faixas ele é animado |
| Bloqueios | `kids-locked-product.tsx:94`, `kids-locked-space.tsx:14`, `kids-clube-off.tsx:16`, `kids-access-unavailable.tsx:57` |
| Ajuda, quarto e avatar | `como-fazer/page.tsx:81`, `room-builder-view-explorador.tsx:251, 275, 858`, `configurator-explorador.tsx:178`, `configurator.tsx:401`, `morada-room-builder.tsx:1308` |
| **Falta o Zappy** | Clube vazio usa o ícone de robô `Bot` (`kids-space-content.tsx:461`) |

### 7.3 Alvo pequeno (a menor faixa que usa manda)

| Onde | Tamanho | Faixas | Correção |
| --- | --- | --- | --- |
| Fechar do formulário de ajuda (`help-center.tsx:348-355`) | cerca de 36 | Todas menos Explorador, **inclusive Faísca** | X da janela |
| "Sobre quem é" (`help-center.tsx:366`) | cerca de 32 | igual | Cartão de opção |
| "Tentar de novo" sublinhado e "Cancelar pedido" (`help-center.tsx:447, 494`) | cerca de 20 e 36 | Todas menos Faísca e Explorador | Botão branco |
| Figurinhas do Mural (`kids-space-detail.tsx:508`) | 36 | Todas menos Explorador | 48 na Faísca, 44 nas outras |
| Sugestões da nova conversa (`kids-space-content.tsx:563`) | cerca de 28 | igual | Cartão de opção |
| "tirar ✕" e escolha de jogo (`kids-space-detail.tsx:84, 118`) | cerca de 16 e 26 | igual | X de 44 e cartão de opção |
| Chips da proteção dos dias (`streak-protection.tsx:16`) | 32 com mouse, 44 no toque | Todas menos Explorador | 44 sempre |
| Atalho de ajuda em pílula (`CK/help-shortcut.tsx`) | 38 | Visionário e Realizador | 44 |
| Link do cartão da galeria (`creator-gallery-card.tsx:100`) | 32 com mouse | Arquiteto em diante | 44 |
| Chips do avatar e do quarto (`configurator.tsx:319, 605, 646, 675`, `morada-room-builder.tsx:1651`) | 36 e 40 | Todas menos Explorador, **inclusive Faísca** | Toque da faixa: 68, 52, 50, 44, 44, 40 |
| "Pular" das dicas do quarto (`morada-room-builder.tsx:1320`) | 44, letra 12 | Todas menos Explorador | Letra da faixa |
| "Fechar" e "Ver no Mural" em texto (`mural-celebration.tsx:102-118`) | cerca de 20 | quem usa essa festa | X e botão branco |

Nas quatro primeiras faixas a pele aumenta `sz-btn-gradient` para 52 ou 64 px, mas não alcança chips, rádios nem botões escritos na hora: são os da tabela.

### 7.4 Texto miúdo ou cortado

| Onde | O que acontece | Correção |
| --- | --- | --- |
| Selo "Fixado" e "Aguardando ✅" (`kids-space-detail.tsx:51`) | Letra 10, maiúscula | 13 no mínimo |
| Número do sino (`recados-bell.tsx:156`, `clube-activity-bell.tsx:130`) | Letra 10 em bola de 16 | 12 em bola de 20 |
| Título de recado e prévia cortados numa linha (`recados-client.tsx:141, 148, 189, 193`) | `truncate` | Duas linhas, como no Explorador |
| Nome do canal, descrição do canal e título da conversa (`kids-space-sections.tsx:201-206`, `kids-space-content.tsx:481`) | `truncate`, letra 12 na descrição | Duas linhas |
| "Escreva uma mensagem para a turma…" (`kids-space-content.tsx:510`) | Cortado no celular | Frase curta: "Escreva aqui" |
| Medalhas (`badge-showcase.tsx:57, 80, 110`) | Letra 12 e 14, também na Faísca | Escala da faixa |
| Coleção e passo a passo da Ajuda na Faísca | Letra 14 a 16, sem Ouvir | Peças da Faísca |
| Fim de "Do seu jeito" (`platform-preferences.tsx:140-143`) | Parágrafo de adulto, letra 14, mostrado também na Faísca | Tirar da Faísca e do Explorador; a regra é da família |
| "O ranking mensal...": texto do ranking (`ranking-hub.tsx:454`) | Letra 12 | 14 no mínimo |

### 7.5 Outros problemas de layout

| Onde | Problema | Correção |
| --- | --- | --- |
| `APP/perfil/page.tsx:247-263` e `badge-showcase.tsx:45-49` | "Minhas conquistas" escrito **duas vezes**, com o mesmo `id`, na Faísca, no Construtor e no Inventor | Um título só |
| `APP/perfil/page.tsx:175-180` | "Meu espaço" no selo e no título (Arquiteto em diante) | Tirar o selo |
| `EX/espaco/perfil-publico.tsx:48-71` | Nome da criança no topo e de novo no herói | Nome só no herói |
| `EX/convivio-avisos.tsx:144-147` | Tela vazia enquanto lê | Formas da lista |
| `recado-thread-client.tsx:221` | Rolagem dentro da página, e a resposta pode ficar fora da tela | Página inteira rola |
| `APP/recados/page.tsx:160-163` | Erro em texto solto sobre a faixa azul, manda abrir a página de novo | Erro de pedaço com "Tentar de novo" |
| `CK/kids-access-unavailable.tsx:39-73` no Mural e no Clube | A Faísca lê "Esta tela não abriu", sem saber qual; as outras leem sobre liberação quando o problema é a conexão | "O Mural não abriu agora." e "O Clube não abriu agora." |
| `CK/clube-combinados.tsx` usado em `kids-space-sections.tsx:376` | Botão feito para o fundo azul (`sz-btn-inverso`) sobre o fundo claro | Botão branco da faixa |
| `kids-space-detail.tsx:365` | Projeto sem capa mostra o emoji 🎮 | Desenho da ferramenta |
| Emojis em título e botão: "Vamos lá! 🚀", a frase do "Relato protegido" com 💙, "🎨 Personalizar", "📸 Cabine de fotos", "Link copiado! 🔗", "Seu jogo está no Mural! 🎉", "Aqui só a equipe escreve 💬", "Aguardando ✅" | Cada aparelho desenha de um jeito e não é a identidade | Ícone de traço ou nada |
| `badge-showcase.tsx:98` | Medalha a ganhar com 55% de opacidade: o nome fica com contraste perto de 3,9 (conta minha, não medido) | Medalha cinza com nome em tinta normal |
| `como-fazer/[slug]/page.tsx:159-170` | Dois voltar na mesma tela | Só o do topo |
| `src/app/arquipelago/page.tsx:12-39` | Sem menu lateral. A regra é o menu continuar visível | Dentro do `(app)` ou com o menu recolhido (dúvida 4) |
| `CK/public-profile-view.tsx` | Quatro faixas de cor de fundo diferentes na mesma página (creme, menta, céu, lilás) para pouco conteúdo | Uma página creme com cartões |
| Avatar em seis faixas | A tela de espera não tem frase nem aviso de demora (`configurator.tsx:400-402`) | Espera da faixa |

---

## Dúvidas que precisam da Helena

1. A Faísca não tem Mural nem Clube no menu, mas a Comunidade ("Criar junto"), o Mural, o Clube e as Oficinas abrem pelo endereço e por outras portas. O convívio existe para 5 e 6
   anos ou não? Se não, são telas a menos para desenhar.
2. A pele do Visionário e do Realizador é sóbria de propósito. Do Arquiteto em diante o voltar, o topo e a janela passam a ser as mesmas peças das outras faixas, só mais
   discretas? Este relatório sugere que sim.
3. "Ícone de traço nunca recebe preenchimento" vale também para o triângulo de "Jogar" e para a chama dos dias, que hoje são cheios em dezenas de telas?
4. O Arquipélago fica dentro da plataforma, com o menu à esquerda, ou continua em tela cheia por ser um mundo 3D?
