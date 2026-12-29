# 1. Fundamentos e peças comuns nas sete faixas

Levantamento de 24/12/2026, só leitura. Código lido: worktree `sistema-zero-explorador`, commit `82f415fbe8`. Nada foi rodado no navegador: medidas e cores vêm do CSS e dos componentes. O que não foi aberto está marcado como "não confirmado".

**Atalhos de caminho** (todos dentro de `packages/`)

| Atalho | Caminho |
|---|---|
| CK | `community-kids/src/components/kids` |
| APP | `community-kids/src/app` |
| PUB | `community-kids/public` |
| MS | `member-shell/src/components` |
| UI | `ui/src` |
| SIM | `member-shell/src/components/activity-library/explorador-simulado` |

**Faixas nas tabelas:** Fa Faísca, Ex Explorador, Co Construtor, In Inventor, Aq Arquiteto, Vi Visionário, Re Realizador.

## Em uma página

1. **A régua certa já existe e quase ninguém usa.** `APP/faixa-tokens.css` define altura de botão, canto, degrau e contorno para as sete faixas. Só o interruptor, a escolha, os Apoios e as ferramentas leem esses valores. O resto escreve medida à mão: 307 cores, 30 tamanhos de canto e cerca de 40 combinações de degrau no `community-kids`.
2. **Há 49 desenhos de "voltar".** Na sequência trilha, etapa, mapa da biblioteca e jogo, a criança vê quatro desenhos seguidos. O mapa de Matemática, do Construtor ao Realizador, não tem voltar nenhum.
3. **Existem duas famílias de peças.** As quatro primeiras faixas usam `fx-*`. As três últimas usam `aq-*`, `sz-btn-gradient` e `kids-carta`. A troca acontece toda de uma vez entre Inventor e Arquiteto: é o maior baque da escadinha.
4. **Os mapas e jogos em iframe têm CSS próprio** (Computação, Matemática, Finanças, Vila). Eles não enxergam os tokens, por isso cada matéria inventou o seu botão.
5. **O check que vira mancha, o balão com bico solto e a voz antiga têm arquivo e linha** na seção 7. O Zappy 3D já foi trocado no código na manhã de 24/12, mas o navegador pode guardar a imagem velha por um dia.

---

## 1. Telas e estados

Cada célula diz qual peça desenha. "Próprio" = só daquela faixa. "Herdado" = usa a peça da faixa anterior. "Comum" = a mesma peça em todas.

### 1.1 Moldura: menu, barras e foco

| Peça ou estado | Fa | Ex | Co | In | Aq | Vi | Re |
|---|---|---|---|---|---|---|---|
| Menu lateral (`CK/app-sidebar.tsx`) | `fx-menu-item` 68, canto 20, letra 20, ladrilho 52 | igual, 60, canto 18, letra 19, ladrilho 44 | igual, 50, canto 16, letra 17, ladrilho 38 | igual, 48, canto 14, letra 16, ladrilho 36 | próprio `aq-menu-item` 44, canto 12, ladrilho 32 | próprio `vi-icone`, só traço, barra de 3 no ativo | próprio, menu **claro** |
| Largura do menu | 268 | 268 | 268 | 268 | 232 | 232 | 240 |
| Itens (`CK/nav.ts:344-367`) | Início, Aprender, Criar, Meu espaço | mais Mural | mais Comunidade, com grupos | mais Oficinas | igual ao In | igual | igual |
| Grupos com filhos | não tem | não tem | todos abertos | só o da página aberta (`app-sidebar.tsx:431-444`) | igual ao In | igual | igual |
| Nome da ajuda | "Me ajuda" | "Me ajuda" | "Como fazer" | "Como fazer" | igual | igual | igual |
| Rodapé: pontos e dias | `StreakWidget` | igual | igual | igual | próprio `ArqStats` | `StreakWidget` | `StreakWidget` |
| Barra de cima do celular (`CK/mobile-nav.tsx:63-87`) | comum, fundo escuro | comum | comum | comum | comum | comum | comum, escura embora o menu dele seja claro |
| Barra de baixo do celular (`mobile-nav.tsx:237-318`) | ladrilho 48, letra 14 | igual | igual | igual | pílula 48 por 32, letra 10,9 | igual ao Aq | igual ao Aq |
| Tablet em pé (`faisca-nav.ts`, `bandTabletBar`) | barra de baixo | barra de baixo | barra de baixo | barra de baixo | barra de baixo | menu lateral desde 768 | menu lateral desde 768 |
| Gaveta da barra (`mobile-nav.tsx:95-159`) | não tem filhos | não tem filhos | comum, sem X | comum, sem X | comum, sem X | comum, sem X | comum, sem X |
| Menu recolhido na aula e nas ferramentas (`MS/creator/focus-mode.tsx`) | comum | comum | comum | comum | comum | comum | comum |
| Menu aberto na galeria das ferramentas (`galleryNav`) | sim | sim | não | não | não | não | não |
| Menu durante o jogo da biblioteca | **some** (`faisca-jogos.tsx:973-979`) | **some** (também na Computação, `computacao/mapa.tsx:88-96`) | fica | fica | fica | fica | fica |
| Menu durante o simulado | não tem simulado próprio | some | some | some | some | some | some |

### 1.2 Peças de página

| Peça | Fa | Ex | Co | In | Aq | Vi | Re |
|---|---|---|---|---|---|---|---|
| Cabeçalho de página | `FaiscaCabecalho` 48/60 | `LinhaDoTopo` 30/36/48, `TopoConvivio` e `KidsPageHeader` | `ConstrutorTopo` 36/48 | `ConstrutorTopo` herdado | `KidsPageHeader`, até 38 | `KidsPageHeader` 34 | `KidsPageHeader` 30, Nunito |
| Voltar da página | pílula creme | quadrado branco 52 ou 54, conforme a tela | pílula creme | pílula creme | link de texto azul no curso, pílula no resto | pílula creme | pílula creme |
| Botão principal | `fx-botao` 68 | `fx-botao--ex` 58 | `fx-botao--co` 52 | `fx-botao--in` 50 | `aq-botao` 52 e `sz-btn-gradient` pílula 44 | `sz-btn-gradient` 44, degrau 2 | `sz-btn-gradient` 40, sem degrau |
| Botão secundário | `fx-botao--branco` | igual | igual | igual | `aq-botao--branco` e `sz-btn-contorno` | `sz-btn-contorno` | `sz-btn-contorno` |
| Ouvir | `fx-ouvir` 52 | igual, letra 19; no celular só o ícone | `fx-ouvir` 52 | `fx-ouvir` 52 | botão cru 44, contorno 1 | igual ao Aq | igual ao Aq |
| Abas | `.trilha-troca` na trilha; `KidsTabs` | `.trilha-troca`, `.xg-seg` na galeria | `ComunidadeAbas`, `.cv-alterna` | herdado do Co | `KidsTabs` pílula | `KidsTabs` 40, canto 10 | `KidsTabs` 40, canto 8 |
| Cartão | `fx-carta` canto 28 | igual | igual | igual | `aq-carta` canto 22 | `kids-carta` canto 14 | `kids-carta` canto 12 |
| Campo e busca | não tem busca | próprio 60, canto 18, letra 20 | comum 56, canto 16 | comum | comum | comum | comum |
| Vazio | `FaiscaVazio` | `ExploradorRecado` | `KidsEmptyState` | `KidsEmptyState` | `KidsEmptyState` | `KidsEmptyState` | `KidsEmptyState` |
| Erro ao abrir | `FaiscaNaoAbriu`, `FaiscaPedacoNaoVeio` | `CK/faixa/esperas.tsx` com Zappy | igual ao Ex | igual | esperas sóbrias, sem relevo (`esperas.tsx:290-298`) | igual ao Aq | igual ao Aq |
| Espera | `faisca-esqueleto.tsx` | `esperas.tsx` | igual | igual | esperas sóbrias | igual | igual |
| Bloqueio | `ChameUmAdulto` | `TelaDoAdulto` rosa, tela cheia; entrada e esperas usam o da Faísca | `KidsAccessUnavailable` e `KidsRecado` | igual ao Co | igual | igual | igual |
| Janela | `<dialog>` canto 32 | `JanelaDoExplorador`, `JanelaConvivio` e mais três | `Dialog` comum | `Dialog` comum | `Dialog` comum | `Dialog` comum | `Dialog` comum |
| Aviso rápido | `Toaster` comum | comum, e um próprio nas galerias | comum | comum | comum | comum | comum |
| Interruptor, escolha, Apoios (`UI/components/ui/band-controls.tsx`) | comum, por token | comum | comum | comum | comum | comum | comum |
| Zappy nas páginas | parado, grande | parado | parado | parado | parado | parado, pouco | escondido (`mascot.tsx`, `data-zappy`) |
| Zappy na aula | animado | animado | animado | animado | animado | animado | animado nas falas; a regra que o esconde vale só para páginas (`APP/realizador.css:152`) |

**Lição da tabela:** a última linha das peças por token (interruptor, escolha, Apoios) é a única igual em todas as faixas. É o modelo a copiar.

### 1.3 Tokens por faixa

Medidas em pixels. Fonte: `APP/faixa-tokens.css:23-104`.

| Token | Para que serve | Fa | Ex | Co | In | Aq | Vi | Re |
|---|---|---|---|---|---|---|---|---|
| `--fx-toque` | altura do botão e lado do quadrado | 68 | 58 | 52 | 50 | 44 | 44 | 40 |
| `--fx-toque-g` | botão grande | 84 | 70 | 62 | 58 | 52 | 48 | 44 |
| `--fx-ladrilho` | ladrilho de ícone do menu | 52 | 44 | 38 | 36 | 32 | 28 | 24 |
| `--fx-raio` | canto do botão | 22 | 18 | 16 | 15 | 14 | 12 | 10 |
| `--fx-relevo` | altura do degrau | 5 | 5 | 4 | 4 | 4 | 2 | 0 |
| `--fx-contorno` | espessura da borda | 2 | 2 | 2 | 2 | 1,5 | 1 | 1 |
| `--fx-int-w` / `-h` / `-p` | interruptor: largura, altura, folga | 96/56/5 | 80/46/5 | 64/36/4 | 64/36/4 | 52/30/3 | 44/26/3 | 40/24/3 |
| Mesmo, com "Botões maiores": toque | apoio de leitura | 84 | 68 | 58 | 52 | 50 | **44** | 44 |
| Mesmo, com "Botões maiores": grande | | 96 | 84 | 70 | 62 | 58 | 52 | 48 |
| `--raio-carta` | canto do cartão | 28 | 28 | 28 | 28 | 22 | 14 | 12 |
| `--kids-menu-width` | largura do menu | 268 | 268 | 268 | 268 | 232 | 232 | 240 |
| Título da página (sem token) | h1 | 60 | 48 | 48 | 48 | 38 | 34 | 30 |
| Botão: tamanho da letra (sem token) | texto do botão principal | 22 | 20 | 18 | 17 | 17 | 15 | 15 |

Faltam tokens para título de página, título de seção, letra do botão, letra do texto e tamanho do ícone. Hoje cada peça escreve o seu.

**Cores de superfície** (paleta azul, `UI/styles/palettes/community.css`; exceções em `APP/visionario.css` e `APP/realizador.css`)

| Token | Para que serve | Fa a Aq | Vi | Re |
|---|---|---|---|---|
| `--sz-ground` | fundo da página | `#e9eef6` | `#f4f6fb` | `#ffffff` |
| `--sz-ground-alt` | trilhos, fundo suave | `#dde5f0` | `#eef1f8` | `#f3f5f9` |
| `--sz-line` | borda de cartão e botão | `#d6deea` | `#dce2ee` | `#e3e7ef` |
| `--sz-card-step` | degrau do cartão | `#b9c6d9` | `#c3ccdd` | `#e3e7ef` |
| `--sz-ink` | texto | `#0f1a33` | `#141b2d` | `#111827` |
| `--sz-muted` | texto de apoio | `#46536e` | `#4a5470` | `#4b5563` |
| `--sz-action` | ação, link, item ativo | `#1b5cf3` | igual | igual |
| `--sz-action-step` | degrau da ação | `#1343b8` | igual | igual, usado como cor de texto |
| Menu (fundo, ativo, texto, ícone) | menu lateral | `#121a30` `#1b2540` `#cbd4e8` `#8e9bba` | escuro | claro: `#fff` `#f3f5f9` `#374151` |

**Cores fixas da marca** (iguais nas sete): amarelo `#ffc02e`, vermelho `#cf3f36`, rosa `#c8246f`, roxo `#6d3bf5`, verde `#0b7a54`, laranja `#b55a00`, âmbar `#e8a317`; certo suave `#dcf0e4`, erro `#b42f27`, erro suave `#fbe4e2`.

**Cor de cada parte da plataforma** (`CK/faisca/faisca-parts.tsx:16-39`; base e degrau)

| Parte | Base | Degrau |
|---|---|---|
| Início | `--sz-action` | `--sz-action-step` |
| Aprender | `#0b7a54` | `#005639` |
| Criar e Pinta | `#6d3bf5` | `#4a1fc4` |
| Meu espaço e Pensa | `#b55a00` | `#7a3b00` |
| Me ajuda | `#ffc02e` | `#b98100` |
| Molda | `#0e7c86` | `#095a61` |
| Estúdio | `#1b5cf3` | `#1343b8` |
| Rosa (Mural, adulto) | `#c8246f` | `#8e1650` |

A tabela do Arquiteto (`CK/arquiteto/arquiteto-parts.tsx:15-23`) repete essas cores, mas pinta Oficinas de `#0e7c86`. No Inventor, Oficinas não está na lista e sai azul. A mesma seção muda de cor ao trocar de faixa.

### 1.4 Valores quase iguais que devem virar um só

| Assunto | Hoje | Ficar com |
|---|---|---|
| Verde principal | `#0b7a54` `#0b7a3e` `#0c7a55` `#0a6d4c` `#0d874b` `#087b55` `#0f9a55` | `#0b7a54` |
| Verde "Próxima" da aula | `#58a700` (contraste 3,0 com branco) | `#0b7a54` (contraste 5,3), se a aula puder mudar; ver dúvidas |
| Verde claro de certo | `#dcf0e4` `#ddf0e5` `#e3f6ea` `#dff3ea` | `#dcf0e4` |
| Azul de ação | `#1b5cf3` `#2f6fe0` `#285aca` | `--sz-action` |
| Amarelo | `#ffc02e` `#ffc21a` `#ffd34d` | `#ffc02e`, degrau `#b98100` |
| Degrau do amarelo | `#b98100` `#c98f00` | `#b98100` |
| Rosa, degrau | `#8e1650` `#8f1a50` | `#8e1650` |
| Roxo | `#6d3bf5` `#6b3fd1` `#6a3fd2` `#8b5cf6` | `#6d3bf5` |
| Roxo, degrau | `#4a1fc4` `#4a2a9c` `#4b2a9a` `#44218f` | `#4a1fc4` |
| Texto de apoio | `#46536e` `#45526c` `#5b6785` `#5f6d89` | `#46536e` |
| Cinza de ícone desligado | `#6b7890` (4,4) `#729387` (3,4) `#74829f` (3,9) | um só, com contraste 4,5 quando houver texto |
| Moeda | `#8a6000` `#8a6100` | `#8a6000` |
| Fundos suaves | `#eff3f9` `#dde5f0` `#dbe3ef` `#d9e1ed` `#e3e9f3` `#c9d3e3` | `--sz-surface-2` e `--sz-ground-alt` |
| Tinta escura | `#0f1a33` `#101d3b` `#101d37` `#141e3b` `#142047` `#182951` | `--sz-ink` |
| Véu das janelas | `#0f1a33` a 0,62, a 0,66, a 0,53; preto a 0,40 | tinta a 0,66 |
| Degrau dos botões nos mapas | `#8fb6cf` `#b9c7dc` `#b9c6d9` `#a6bfec` `#bdcadf` `#9fd8b8` `#9bb7d0` `#b39ade` | `--sz-card-step`; a ilha dá cor ao mapa, não ao botão |
| Canto do voltar | 12, 14, 16, 17, 17,6, 18, 19, 21,6, 22, 22,4, redondo | `--fx-raio` |
| Degrau de botão | de 2 a 9 | `--fx-relevo` |
| Cores das ferramentas | `FAISCA_COR` e `--sz-tool-sig-*` (`UI/styles/tool-chrome.css:63-66`: Pinta vermelho, Molda roxo) | a cor da parte: Pinta roxo, Molda petróleo |

---

## 2. O que está diferente sem motivo

### 2.1 Voltar: 49 desenhos

**A. Páginas (21)**

| Nº | Desenho | Medidas | Onde |
|---|---|---|---|
| 1 | Pílula branca com círculo creme e nome | altura 52, círculo 32, seta 16, letra 15 | `MS/lesson-ui/back-button.tsx:43-113`. Trilha em todas as faixas (`APP/(app)/trilhas/[id]/page.tsx:49`), atividades, desafio, curso, clube, perfil, ranking, recados, ajuda |
| 2 | Só o círculo creme | 44, seta 20 | mesma peça sem nome: topo da aula (`APP/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client.tsx:599`) |
| 3 | Círculo translúcido | 44, seta 20 | quarto (`APP/(app)/quarto/quarto-header.tsx:28`), avatar (`MS/cosmetics/avatar3d/configurator.tsx:292,337`), `MS/cosmetics/presentation.tsx:31-40` |
| 4 | Quadrado branco `VoltarPara` | 52, canto 16, seta 24 | `CK/explorador/pagina.tsx:155-180`, curso do Explorador |
| 5 | Quadrado branco `VoltarQuadrado` | 54, canto 17, seta 28 | `CK/explorador/espaco/pecas.tsx:16-27` |
| 6 | Quadrado do convívio | 52, canto 16, seta 24, outro foco | `CK/explorador/convivio-pecas.tsx:62-74` |
| 7 | Quadrado das galerias `.xg-voltar` | 52, canto 17 | `APP/explorador-criar.css:66` |
| 8 | Quadrado do avatar e do quarto | 52, canto 17, seta 28 | `MS/cosmetics/explorador/pecas.tsx:303-310` |
| 9 | Quadrado sem relevo no fundo escuro | 52, canto 17, seta 28 | oficina ao vivo (`MS/live/live-explorador.tsx:88-95`) |
| 10 | Link de texto azul com seta | altura 44, seta 20 ou 16 | etapa da trilha (`CK/band-tracks/library-step.tsx:47-54`), curso do Arquiteto (`arquiteto-curso.tsx:121-128,229-236`), Nossa turma (`APP/(app)/comunidade/turma/page.tsx:43-50`), oficinas (`live-classroom.tsx:396-404,440-443`, `live-learner-room.tsx:320-327`) |
| 11 | Texto com o sinal "‹" | altura 48, letra 18 | recado (`recado-thread-client.tsx:176`), certificados (`certificados/page.tsx:34`) |
| 12 | Link "Voltar" dentro da janela | letra 14 | `UI/components/ui/dialog.tsx:70-77` |
| 13 | Texto sem caixa | 48, letra 20 | `CK/faisca/chame-um-adulto.tsx:100-108` |
| 14 | Botão branco com relevo e seta | 58 a 68, degrau 6 | `CK/faixa/esperas.tsx:107-116` |
| 15 | Botão do Arquiteto com seta | 52, canto 14 | `arquiteto-curso.tsx:252` |
| 16 | Botão de contorno, sem relevo | 44, seta 16 | `esperas.tsx:290-298`, `MS/estados/cartao-de-espera.tsx:275-283` |
| 17 | Pílula cheia, cor da ação | 44, seta 16, letra 14 | `APP/(app)/como-fazer/[slug]/page.tsx:160-169`, `MS/creator/pensa-mission-blocked.tsx:31-37` |
| 18 | Quadrado da espera da Faísca | 68, seta 28 | `CK/faisca/faisca-esqueleto.tsx:149-157` |
| 19 | Texto branco no pé da entrada | 48, seta 20 | `CK/entrada/porta.tsx:107-117` |
| 20 | Botão azul cheio | seta 28 | `CK/entrada/ajuda.tsx:65-72` |
| 21 | Botão branco "Voltar aos perfis" | seta 24 | `CK/student-entry.tsx:453-468` |

**B. Mapas, jogos e simulados em React (7)**

| Nº | Desenho | Medidas | Onde |
|---|---|---|---|
| 22 | Mapa da biblioteca da Faísca | 56 no celular, 68; canto 17,6 e 22,4; degrau 6 `#8fb6cf` | `CK/faisca/faisca-mapa.tsx:635-646`, `faisca-mapa-expedicao.tsx:417-426` |
| 23 | Barra do jogo | 56 e 68; degrau 5 na cor da ilha | `MS/activity-library/games/faisca-game-chrome.tsx:104-112`, fim em `faisca-jogos.tsx:840-848` |
| 24 | Mapa dos planos | altura 66, canto 21,6, seta 30, degrau 5 `#9fd8b8` | `member-shell/src/styles/faisca-planos.css:869-887` |
| 25 | X branco no lugar da seta | 64 | topo da aula da Faísca (`faisca-aula.tsx:67-74`) |
| 26 | Simulado do Explorador | 68 e 56, seta sem haste desenhada à mão | `SIM/pecas.tsx:91,204-226` |
| 27 | Simulado do Construtor ao Visionário | 46/44, canto 14, transparente, ícone de porta | `SIM/pecas-construtor.tsx:250-268`, `SIM/pecas-inventor.tsx:217-236` |
| 28 | Simulado do Realizador | 44, canto 14, transparente, seta | `SIM/resumo-do-realizador.tsx:479-492` |

**C. Mapas e jogos em iframe (10)**

| Nº | Desenho | Medidas (tela de 1440 por 900) | Onde |
|---|---|---|---|
| 29 | Computação da Faísca | 62, degrau 6 `#8fb6cf` | `PUB/computacao-faisca/style.css:135-155` |
| 30 | Computação do Explorador | cerca de 71, canto 22, degrau `#b9c7dc` | `PUB/computacao-explorador/style.css:164-184` |
| 31 | Computação do Construtor | cerca de 66, canto 18, degrau `#a6bfec` | `PUB/computacao-construtor/style.css:173-184` |
| 32 | Computação do Inventor e do Arquiteto | cerca de 58, borda e degrau lilás | `PUB/computacao-inventor/basico/style.css:38,432`, `PUB/computacao-arquiteto/basico/style.css:38,426` |
| 33 | Computação do Visionário | 49, canto 12, borda 1, degrau 2 | `PUB/computacao-visionario/basico/style.css:56,399` |
| 34 | Computação do Realizador: texto "← Trilha" | 46, canto 14, sem degrau | `PUB/computacao-realizador/jogos.js:48-57`, `style.css:44` |
| 35 | Jogo de Matemática, do Construtor ao Realizador | 56 e 68, degrau 5 | `PUB/mat-construtor/tela.css:1957-1990` |
| 36 | Mapa de Finanças: botão com texto | 44, seta 23 | `MS/activity-library/games/construtor-financeira/styles.ts:1905`, `board.js:508` |
| 37 | Jogo de Finanças | 56 e 68; 44 em tela estreita | `construtor-financeira/styles.ts:1133-1165,1808` |
| 38 | Vila das Moedas | cerca de 70, canto 19, degrau `#bdcadf` | `MS/activity-library/games/vila/styles.ts:13,22,31` |

**D. Ferramentas (11)**

| Nº | Desenho | Medidas | Onde |
|---|---|---|---|
| 39 | Quadrado comum `.sz-tool-back` | por token, canto 12, borda 1, sem degrau | `UI/styles/tool-chrome.css:407-439` |
| 40 | Galerias da Faísca | 56, canto 18, seta 28; a mesma regra copiada quatro vezes | `pinta.css:5120`, `molda.css:7614`, `pensa.css:8001`, `studio.css:4862` |
| 41 | Editor do Estúdio, Faísca e Explorador | 54, canto 16, seta 26, degrau 3 `#dfe5f0` | `studio.css:851-893` |
| 42 | Editor do Estúdio, demais: círculo creme com a marca | 40 a 44, seta 20 | `studio.css:484-514` |
| 43 | Editores do Pinta e do Molda na Faísca | 68, canto 22 | `pinta.css:1217`, `molda.css:4116-4450` |
| 44 | Quadro do Pensa na Faísca | 60, canto 18, degrau 4 | `pensa.css:3935-3950` |
| 45 | História do Pensa: pílula com nome | 56, degrau 3 | `pensa.css:5226-5243` |
| 46 | Cabeçalho do Pensa | 44, canto 12, degrau 3 | `pensa.css:334-350` |
| 47 | Quadro adulto do Pensa: transparente sobre o marinho | 44, canto 12, borda 1,5 | `pensa.css:6333-6348` |
| 48 | Jogar no Explorador: **X** que se chama "Voltar para Meus jogos" | 52, canto 17 | `studio/src/projects/explorador/ExploradorPlay.tsx:162-169` |
| 49 | Jogar em casa e sala do jogo: botão ou link com texto | 56 com borda 2; link 44 | `MS/creator/public-player.tsx:530,761`, `MS/multiplayer/sala-do-jogo-publicado.tsx:71-78` |

**O caminho que a Helena citou**

| Passo | Fa e Ex | Co a Vi | Re |
|---|---|---|---|
| Trilha | pílula creme (1) | pílula creme (1) | pílula creme (1) |
| Etapa da biblioteca | link azul (10) | link azul (10) | link azul (10) |
| Mapa de Matemática | quadrado 68 (22) | **não tem voltar** | **não tem voltar**, só o caminho "Matemática, Realizador, Básico" em texto |
| Mapa de Computação | quadrado 62 ou 71 (29, 30) | quadrado 66, 58 ou 49 (31 a 33) | texto "← Trilha" (34) |
| Mapa de Finanças | planos (24) ou Vila (38) | botão com texto (36) | botão com texto (36) |
| Jogo | quadrado 68 (23) | quadrado 68 (35, 37) | quadrado 68 (35, 37) |

**Sem voltar no mapa:** `mapTop` em `PUB/mat-construtor/mapa.js:1541` monta o topo sem botão, e as cópias do Inventor, Arquiteto e Visionário também. O Realizador tem outro topo, também sem voltar (`PUB/mat-construtor/realizador-basico/jogos.js:1931-1932`). `CK/construtor/matematica/mapa.tsx` não acrescenta um. Só o menu lateral tira a criança dali; no celular, só a barra de baixo.

**Setas trocadas:** o ícone de desfazer aparece no lugar da seta de voltar em `convivio-clube.tsx:345`, `convivio-incomodo.tsx:95` e `convivio-pecas.tsx:242`. No teclado da entrada, o mesmo ícone apaga (`entrada/casas.tsx:159`).

**Palavras trocadas para o mesmo destino**

| Destino | Formas encontradas |
|---|---|
| Aprender | "Voltar para Aprender", "Voltar ao Aprender" |
| Bibliotecas | "Voltar às bibliotecas", "Bibliotecas" |
| Trilha | "Voltar à trilha", "Voltar para a trilha", "Voltar ao mapa", "Voltar ao mapa da trilha", "← Trilha" |
| Meu espaço | "Voltar ao Meu espaço", "Voltar para Meu espaço", "‹ Meu espaço" |
| Recados | "Voltar aos recados", "Voltar para os Recados", "‹ Recados" |
| Ajuda | "Voltar ao Como fazer", "Voltar para Me ajuda" |
| Curso | "Voltar ao curso", "Voltar para o curso" |

No mapa de Finanças o rótulo é sempre "Voltar às bibliotecas", mesmo quando a criança veio da trilha.

**Voltar ainda não aberto (não confirmado):** `CK/arquiteto/arquiteto-aula.tsx` fora do final, telas do multiplayer (`convite-da-sala.tsx:153`, `sala-de-jogo.tsx:550`) e telas da escola (`school-exit.tsx:158`, `school-lesson-player.tsx:327`).

### 2.2 Fechar: 18 desenhos ou mais

| Desenho | Medidas | Onde |
|---|---|---|
| **Quadrado por token** (melhor base) | `--fx-toque`, canto, degrau e contorno da faixa | `.sz-apoios__fechar`, `UI/styles/band-controls.css:609-631` |
| Janela comum | 44, ícone de só 16 | `UI/components/ui/dialog.tsx:95-102` |
| Janela do Explorador e menu da conta | 52, canto 16, fundo cinza, ícone 28 | `CK/explorador/janela.tsx:73-80`, `CK/user-menu.tsx:451-458` |
| Janela de peças do avatar | 52, canto 16, outro cinza | `MS/cosmetics/explorador/pecas.tsx:170-177` |
| Janela do convívio | 48, canto 16, ícone 24 | `convivio-pecas.tsx:156` |
| Festa do Explorador | 52, preto a 20% | `CK/explorador/momentos.tsx:105-112` |
| Galerias do Explorador | 52, canto 17, com degrau 4 | `.xg-fechar`, `APP/explorador-criar.css` |
| Cartão da etapa da trilha | redondo 44 | `CK/band-tracks/trail-step.tsx:188-197` |
| Recados e ajuda | X solto, área de 36 | `APP/(app)/recados/help-center.tsx:348-355` |
| Folha do adulto no jogo | 48, canto 16, ícone 20 | `faisca-game-chrome.tsx:450-457` |
| Janelas da Faísca | 56 canto 18; 56 redondo; 56 azul `#3a4a7c`; 56 marinho; 68 | ver `faisca-uniformizacao-2026-12-24/inventario-ferramentas-e-botoes.md` |
| Matemática em iframe | o sinal "×" como texto | `PUB/mat-construtor/mapa.js:1582` |
| Finanças em iframe | `cross` | `construtor-financeira/visionario.js:845` |
| Computação do Realizador | botão escrito "Fechar" | `PUB/computacao-realizador/jogos.js:295` |
| Gaveta do celular | não tem X, só tocar fora | `CK/mobile-nav.tsx:113-118` |

### 2.3 Botões de ação

| Função | Quantos desenhos | O que diverge |
|---|---|---|
| Principal | 7 famílias: `fx-botao` com quatro tamanhos fixos, `aq-botao`, `sz-btn-gradient`, `.sz-tool-pill`, `Button` comum de 32, pílula `kids-3d`, botões dos iframes | `fx-botao` tem degrau 6 em todas as quatro faixas; o token diz 5 ou 4. `sz-btn-gradient` na mesma página tem degrau 4 |
| Secundário | `fx-botao--branco`, `aq-botao--branco`, `sz-btn-contorno`, `sz-btn-suave`, contorno comum | branco com relevo nas quatro primeiras; pílula sem relevo depois |
| Arquiteto | dois botões na mesma tela | `aq-botao` 52 canto 14 e `sz-btn-gradient` pílula 44. O token pede 44 |
| Conferir | verde `fx-botao` nos jogos em React, `.big` nos iframes, verde próprio na aula | ícone manchado na Computação (seção 7) |
| Avançar | "Próxima" `#58a700` na aula, "Próxima rodada" e "Continuar" nos jogos | três verdes |
| Etapa da biblioteca | três aparências do mesmo botão conforme a faixa | `CK/band-tracks/library-step.tsx:43-48` |
| "Ver mais atividades" | 32 de altura, o menor da plataforma | `APP/(app)/bibliotecas/[libraryId]/library-activities.tsx` |
| Confirmar e cancelar | 32 de altura na janela de confirmação | `ConfirmDialog` do `UI` |
| Tentar de novo | "Tentar de novo" 96 vezes e "Tentar novamente" 36 vezes no Kids e no member-shell; "Recomeçar" nos jogos | uma palavra só |
| Apagar | não há peça vermelha com nome próprio nas faixas | cada tela pinta a sua |
| Desligado | opacidade 0,55, 0,60, 0,65, 0,70 ou cinza | um só |

### 2.4 Ouvir

| Desenho | Medidas | Onde |
|---|---|---|
| `fx-ouvir` | pílula branca 52, contorno 2, degrau 4 | quatro primeiras faixas, 40 arquivos |
| Botão cru | pílula 44, contorno 1, ícone 16 | três últimas faixas (`MS/zappy-ouvir-button.tsx`) |
| Só o ícone | 48 (`compacto`), 52 no celular do Explorador | mesma peça |
| Galerias da Faísca | 56, cópia em cada ferramenta | `pinta.css`, `molda.css`, `pensa.css`, `studio.css:4879` |
| Matemática e Finanças | `#audio` 58 canto 18 e `#readagain` redondo 44 amarelo | iframes |
| Computação | botão amarelo | `.listen` |

A cor também muda: branco na plataforma, amarelo nos jogos.

### 2.5 Abas e filtros: 8 desenhos

| Desenho | Medidas | Onde |
|---|---|---|
| `KidsTabs` | trilho branco em pílula 56, aba 44, ativa azul cheia; nas quatro primeiras a ativa é branca | `CK/kids-tabs.tsx` |
| `ComunidadeAbas` | trilho cinza canto 16, 44, ativa branca | `CK/construtor/comunidade-abas.tsx` |
| `.trilha-troca` | trilho canto 30, 56, letra 23, ativa azul com degrau 5 | `APP/trilha.css` |
| `.cv-alterna` | trilho `#dbe3ef` canto 20, 46 | convívio do Explorador e do Construtor |
| `.xg-seg` | trilho `#d9e1ed`, mesmas medidas da anterior | galerias do Explorador |
| `ui/tabs.tsx` | canto 8, letra 14 | biblioteca comum |
| `Escolha` | por token | `band-controls` |
| `.tabs` | próprio | Finanças em iframe |

A ativa ora é azul cheia, ora é branca. Filtro (`KidsChip`, pílula 44) às vezes faz o papel de aba.

### 2.6 Cabeçalho, cartão, campo, janela, aviso e "mais opções"

| Função | Quantos | Divergência |
|---|---|---|
| Cabeçalho | 6: `KidsPageHeader`, `FaiscaCabecalho`, `ConstrutorTopo`, `LinhaDoTopo`, `TopoConvivio`, topo do avatar (`pecas.tsx:299`) | posição do voltar, do Ouvir e do Zappy muda em cada um |
| Cartão | 6: `fx-carta`, `fx-carta-plana`, `kids-carta`, `kids-card`, `aq-carta`, `KidsFeatureCard` | canto 28 cai para 22 e para 14 |
| Vazio e recado | 6: `KidsEmptyState`, `KidsRecado`, `FaiscaVazio`, `FaiscaNaoAbriu`, `FaiscaPedacoNaoVeio`, `ExploradorRecado` | canto 32 mesmo no Realizador, onde o cartão tem 12 |
| Campo | 15 | alturas 36, 44, 46, 54, 56 e 60; borda por fora, por dentro ou sem borda; letra de 14 a 20. `learner-profile-form.tsx:224`, `help-search.tsx:61`, `espaco/ajuda.tsx:60-79`, `explorador-criar.css:642-669`, `construtor-aula.tsx:140`, `inventor-aula.tsx:408`, `help-center.tsx:392` |
| Janela | 5 só no Explorador, mais as da Faísca, `trilha-modal`, menu da conta, folha do adulto, comum | canto 12 a 32; véu de quatro forças; X de 36 a 68 |
| Aviso rápido | 2 | o comum nunca segue a faixa e fica no alto à direita (`community-kids/src/components/providers.tsx`) |
| "Mais opções" | 3 só no Explorador | 48 sem fundo, 52 cinza e 46 (`convivio-clube.tsx:591`, `criar.tsx:345`, `creator-gallery-band-explorador-galeria.tsx:717`) |
| Selo e etiqueta | 5: `KidsEyebrow`, `KidsChip`, `.aq-etq`, `badge.tsx`, `.sz-tool-chip` | letra de 10 a 14 |
| Foco do teclado | 5 | 2 com folga 2; 3 com 3; 4 com 3; 4 com 4; azul ou marinho |

### 2.7 Zappy e personagens

| Peça | Animado? | Onde é usada |
|---|---|---|
| `ZappyAnimated` (`KidsMascotAnimated`, `MS/lesson-ui/mascot-animated.tsx`) | sim, segue a voz | 16 arquivos: aula, quiz, festas, baú, oficina, nota do curso |
| `ZappyStill` (`KidsMascot`, `MS/lesson-ui/mascot.tsx:28`) | não | 92 arquivos: inícios, galerias, recados, bloqueios, jogos, simulados |
| Imagem solta `/zappy/...webp` | não | galerias das ferramentas, erro geral, iframes |

Mesmo onde o Zappy fala com voz (jogos e mapas), ele está parado. A imagem solta não tem a marca `data-zappy`, então a regra do Realizador, que esconde o mascote, não a alcança.

Família em flat 2D já no app: `/ilustra/dede-flat*.webp`, `/ilustra/debinha-flat*.webp`, `/ilustra/explorador/helena*.webp`, `/pais/helena-julio-perfil.webp`.

---

## 3. O que muda de propósito e onde a escadinha quebra

**De propósito, e deve continuar**

- Botão, canto, degrau e contorno diminuem da Faísca ao Realizador (tabela 1.3).
- Itens do menu crescem: Mural no Explorador, Comunidade no Construtor, Oficinas no Inventor.
- Nome da ajuda muda no Construtor.
- Títulos passam de Baloo para Nunito só no Realizador.
- Zappy some das páginas no Realizador.

**Onde quebra**

| Passagem | O que muda de repente | Suavizar assim |
|---|---|---|
| Fa para Ex | Voltar da página passa de pílula creme a quadrado branco; no Construtor volta a ser pílula | quadrado em todas |
| Ex para Co | Menu some na galeria das ferramentas; simulado perde o relevo e a seta vira porta; menu volta a aparecer no jogo | menu visível em todas; mesmo voltar |
| Co para In | quase nada; só o canto e a altura | está bom |
| **In para Aq** | trocam ao mesmo tempo botão, cartão, menu, Ouvir, cabeçalho, erro, espera e barra do celular; cartão cai de 28 para 22 | mesma peça por token; cartão 28, 26, 24, 22, 20, 16, 12 |
| Aq para Vi | cartão cai de 22 para 14, degrau de 4 para 2, ladrilho vira traço, tablet troca a barra de baixo pelo menu lateral | canto e degrau em passos menores |
| Vi para Re | menu escuro vira claro, relevo zera, mascote some, Computação troca o quadrado por texto | manter o quadrado de voltar, sem degrau |

Dois pontos contra a régua: "Botões maiores" não muda a altura no Visionário (44 continua 44), e o degrau do `fx-botao` não desce no Construtor nem no Inventor.

---

## 4. Padrão sugerido

Todos partem de desenho que já existe. "Por token" quer dizer: `--fx-toque`, `--fx-raio`, `--fx-relevo` e `--fx-contorno` da faixa.

| Função | Padrão nas sete faixas | Base existente | O que varia |
|---|---|---|---|
| Voltar | Quadrado branco com seta de haste, no alto à esquerda, antes do título. O nome do destino fica para o leitor de tela | desenho de `VoltarPara`, receita de `.sz-apoios__fechar` | só o tamanho: 68, 58, 52, 50, 44, 44, 40 |
| Fechar | O mesmo quadrado, com X, no alto à direita | `.sz-apoios__fechar` | tamanho |
| Diferença entre os dois | Seta sai da página ou do jogo. X fecha o que está por cima. Nunca trocar | regra nova sobre peças atuais | nada |
| Principal | Cheio na cor da parte, com degrau | `fx-botao`, medido por token | tamanho, canto, degrau |
| Secundário | Branco, contorno e degrau cinza | `fx-botao--branco` por token | tamanho; sem degrau no Realizador |
| Conferir | Verde `#0b7a54`, ícone de check em traço, texto "Conferir" | `fx-botao` verde | tamanho |
| Avançar | O mesmo verde, com seta em traço à direita | idem | tamanho |
| Apagar | Vermelho `#cf3f36`; sempre com janela de confirmação | `fx-botao` com a cor da marca | tamanho |
| Ajuda e dica | Amarelo com tinta escura | `fx-botao--amarelo` | tamanho |
| Área do adulto | Rosa `#c8246f` | `TelaDoAdulto` do Explorador | tamanho |
| Desligado | Fundo `--sz-ground-alt`, texto `--sz-muted`, sem degrau | falta peça; hoje é opacidade | nada |
| Ouvir | Pílula branca com alto-falante em traço, também nos jogos e mapas | `fx-ouvir` por token | tamanho; só ícone no celular |
| Abas | Trilho cinza, ativa branca com degrau 2 | `KidsTabs` das quatro primeiras faixas | tamanho e canto |
| Filtro | Pílula; ativa na cor da ação | `KidsChip` | tamanho |
| Cabeçalho | Voltar, ícone da parte, título, frase; Ouvir à direita | `KidsPageHeader`, com os extras de `FaiscaCabecalho` | título 60, 48, 44, 42, 38, 34, 30 |
| Cartão | Branco, contorno e degrau | `kids-carta` por token | canto 28, 26, 24, 22, 20, 16, 12 |
| Campo e busca | Branco, contorno por dentro, lupa à esquerda, foco na cor da ação | `help-search.tsx:61` por token | altura, letra 20 a 15 |
| Janela | Título à esquerda, Ouvir e X à direita, botões no pé | `JanelaDoExplorador` por token | canto e tamanho; véu único 0,66 |
| Aviso rápido | O `Toaster` atual vestido com cartão da faixa, embaixo e ao centro no celular | `Toaster` | letra e canto |
| Vazio, erro e bloqueio | Zappy, uma frase, um botão | `KidsRecado` por token | Realizador sem Zappy |
| Espera | Mesma moldura da tela que vai abrir, com o voltar já no lugar | `esperas.tsx` | tamanho |
| Balão de fala | Bico com a mesma borda e o mesmo degrau do balão | `.fx-balao`, com o degrau acrescentado no bico | tamanho |
| Zappy | Animado quando fala; parado quando é pequeno ou decorativo; nunca imagem solta | `ZappyAnimated` e `ZappyStill` | some nas páginas do Realizador |
| Menu | Mesma estrutura; visível em mapa, jogo e galeria | `app-sidebar.tsx` | tamanho, itens, ladrilho ou traço |
| "Mais opções" | Quadrado do voltar, sem degrau, com três pontos | `criar.tsx:345` | tamanho |
| Foco do teclado | Traço 3 na tinta, folga 3 | `band-controls.css` | nada |

**Frase única por ação:** "Voltar para [lugar]", "Conferir", "Tentar de novo", "Jogar de novo", "Fechar", "Ouvir", "Parar". A função `backToSection` (`CK/nav.ts:254`) já monta o nome do lugar e deve ser a única fonte.

**Nos iframes:** a página de fora entrega os valores da faixa para dentro do iframe quando o mapa abre. Assim Computação, Matemática, Finanças e Vila usam a mesma medida e a mesma cor. A Vila já recebe o rótulo de saída (`host.exitLabel`); é o mesmo caminho.

---

## 5. Lista de pranchas do Canvas

**Comuns, uma vez só**

1. Cores: superfícies, marca e cor de cada parte.
2. Letras: títulos, texto, botão e legenda, com a escada das sete faixas.
3. Medidas: altura, canto, degrau, contorno e ícone nas sete faixas.
4. Voltar e fechar: as sete medidas, claro e sobre ilha, normal, foco e apertado; tabela de quando usar cada um.
5. Botões por função: oito funções por cinco estados.
6. Ouvir: parado, carregando, falando, tentar ouvir, só ícone.
7. Abas, filtros, selos e etiquetas.
8. Campos: vazio, com texto, foco, erro, desligado; busca; campo com ajuda.
9. Cartões: comum, clicável, com capa, bloqueado, concluído.
10. Janelas: aviso, confirmação de apagar, escolha, folha no celular, menu de mais opções.
11. Avisos rápidos: certo, erro, informação.
12. Vazio, erro, sem internet, espera, bloqueio e chame um adulto.
13. Balão de fala: bico à esquerda, embaixo e em cima; certo e erro.
14. Zappy e família: quando animar, tamanhos, quem aparece.
15. Ícones: traço, tamanho, quais podem ser cheios.
16. Interruptor, escolha e Apoios (já prontos, só documentar).
17. Caminho completo do voltar: trilha, etapa, mapa, jogo e fim, lado a lado.

**Por faixa, sete vezes cada**

18. Moldura no computador: menu, cabeçalho e conteúdo.
19. Moldura no tablet em pé.
20. Moldura no celular, com a barra e a gaveta aberta.
21. Uma página com todas as peças juntas, para conferir a escadinha.
22. Topo do mapa e topo do jogo com o menu visível.

---

## 6. Para o design system

Campos comuns a todas as fichas, para não repetir:

- **Estados:** normal; foco (traço 3 na tinta, folga 3); apertado (desce o degrau); desligado (cinza, sem degrau); carregando (giro no lugar do ícone, largura mantida).
- **Tamanhos:** pelos tokens da tabela 1.3, exceto quando a ficha diz outra coisa.

### Voltar
- **Função:** sair da página, do mapa ou do jogo para o lugar de onde a criança veio.
- **Usar:** uma vez por tela, no alto à esquerda. **Não usar:** para fechar janela, desfazer ou recuar uma pergunta.
- **Partes:** quadrado branco, contorno, degrau, seta com 45% do lado.
- **Texto padrão:** "Voltar para [lugar]", lido pelo leitor de tela.
- **Acessibilidade:** link de verdade; alvo mínimo 44; ver a nota do Realizador abaixo.
- **Base:** `CK/explorador/pagina.tsx:155-180` com a receita de `band-controls.css:609-631`.
- **Substitui:** os desenhos 1 a 24, 26 a 41 e 43 a 49 da seção 2.1. O 42 leva a marca do editor. O 25 (aula da Faísca) depende da dúvida 1.
- **Por faixa:** 68, 58, 52, 50, 44, 44, 40. No Realizador, 40 na tela com área de toque de 44.

### Fechar
- **Função:** fechar o que está por cima. **Não usar:** para sair de página ou jogo.
- **Partes:** o mesmo quadrado, com X. **Texto:** "Fechar". **Acessibilidade:** Esc também fecha, e o foco volta a quem abriu.
- **Base:** `.sz-apoios__fechar`. **Substitui:** todos da seção 2.2.
- **Por faixa:** igual ao Voltar.

### Botão
- **Função:** uma ação. Variantes: principal, secundário, conferir, avançar, apagar, ajuda, adulto.
- **Usar:** um principal por tela. **Não usar:** para navegar para trás.
- **Partes:** ícone opcional em traço, texto, degrau. **Tamanhos:** comum e grande.
- **Texto padrão:** verbo primeiro, até três palavras.
- **Acessibilidade:** texto com contraste 4,5; carregando avisa com `aria-busy`.
- **Base:** `.fx-botao`, `UI/styles/faixa-faisca.css:224-300`.
- **Substitui:** `--ex`, `--co`, `--in`, `aq-botao`, `sz-btn-gradient` e variantes, `.sz-tool-pill` nas telas da criança, o botão de 32 e os botões dos iframes.
- **Por faixa:** altura e canto por token; letra 22, 20, 18, 17, 17, 16, 15.

### Ouvir
- **Função:** ler a tela com a voz do Zappy. **Não usar:** onde não há voz pronta; a peça some.
- **Partes:** alto-falante em traço e texto. **Estados extras:** "Carregando…", "Parar", "Tentar ouvir".
- **Base:** `MS/zappy-ouvir-button.tsx` com `.fx-ouvir`. **Substitui:** o botão cru das três últimas faixas, as quatro cópias das galerias, `#audio`, `#readagain`, `.listen`.
- **Por faixa:** por token; Faísca e Explorador têm em toda tela.

### Abas
- **Função:** trocar de lista na mesma página. **Não usar:** para filtrar (usar Filtro) nem para mudar de seção.
- **Partes:** trilho, aba, aba ativa branca com degrau 2. **Acessibilidade:** a ativa é anunciada; setas do teclado andam.
- **Base:** `CK/kids-tabs.tsx`. **Substitui:** `ComunidadeAbas`, `.trilha-troca`, `.cv-alterna`, `.xg-seg`, `ui/tabs.tsx`, `.tabs` das Finanças.
- **Por faixa:** por token.

### Filtro, selo e etiqueta
- **Função:** filtro escolhe; selo informa; etiqueta classifica. Só o filtro é clicável.
- **Tamanhos:** letra mínima 12. **Base:** `KidsChip` e `KidsEyebrow`. **Substitui:** `.aq-etq`, `badge.tsx` nas telas da criança, `.sz-tool-chip`.
- **Por faixa:** filtro por token; selo igual.

### Cabeçalho de página
- **Função:** dizer onde a criança está. **Partes:** Voltar, ícone da parte, título, frase, Ouvir, ação opcional.
- **Usar:** em toda página fora da aula, do mapa e do jogo. **Base:** `KidsPageHeader`.
- **Substitui:** `FaiscaCabecalho`, `ConstrutorTopo`, `LinhaDoTopo`, `TopoConvivio`, topo do avatar.
- **Acessibilidade:** um h1 por página.
- **Por faixa:** título 60, 48, 44, 42, 38, 34, 30; ícone da parte some no Visionário e no Realizador.

### Topo de mapa e de jogo
- **Função:** a mesma barra em Matemática, Computação, Finanças e simulado. **Partes:** Voltar, nome, progresso, Ouvir, Ajuda.
- **Base:** `MS/activity-library/games/faisca-game-chrome.tsx`. **Substitui:** os topos 22 a 24 e 26 a 38 e o `mapTop` da Matemática.
- **Por faixa:** por token; a cor da ilha fica no fundo, não no botão.

### Cartão
- **Função:** agrupar um assunto. Variantes: comum, clicável, com capa, bloqueado, concluído.
- **Não usar:** cartão dentro de cartão. **Base:** `.kids-carta`. **Substitui:** `fx-carta`, `fx-carta-plana`, `kids-card`, `aq-carta`.
- **Acessibilidade:** o clicável é um link só, com nome completo.
- **Por faixa:** canto 28, 26, 24, 22, 20, 16, 12.

### Campo e busca
- **Função:** escrever. **Partes:** rótulo sempre visível, caixa, ajuda, erro. A busca leva lupa e X para limpar.
- **Base:** `CK/help/help-search.tsx:61`. **Substitui:** os 15 da seção 2.6.
- **Acessibilidade:** letra mínima 16 (menor que isso, o iPhone dá zoom sozinho); erro ligado ao campo.
- **Por faixa:** altura por token; letra 20, 20, 18, 17, 17, 16, 16. A Faísca prefere falar a escrever.

### Janela
- **Função:** pedir uma decisão sem sair da tela. **Não usar:** para conteúdo longo; aí é página.
- **Partes:** véu, título, Ouvir, X, corpo, até dois botões. No celular vira folha que sobe de baixo.
- **Base:** `CK/explorador/janela.tsx`. **Substitui:** `JanelaConvivio`, janela do avatar, janela das galerias, `trilha-modal`, folha do adulto, folha da conta, a comum e a `ConfirmDialog`.
- **Acessibilidade:** foco preso dentro, Esc fecha, título ligado.
- **Por faixa:** canto do cartão mais 4; largura até 46rem.

### Aviso rápido
- **Função:** contar que algo aconteceu. **Não usar:** para erro que pede decisão.
- **Base:** `Toaster`. **Partes:** ícone, frase, X. **Texto:** até oito palavras.
- **Substitui:** o aviso próprio em `creator-gallery-band-explorador.tsx:968`.
- **Por faixa:** cartão e letra por token.

### Vazio, erro, bloqueio e espera
- **Função:** explicar e dar um próximo passo. **Partes:** Zappy, título, frase, um botão.
- **Base:** `KidsRecado` e `CK/faixa/esperas.tsx`. **Substitui:** `KidsEmptyState`, `FaiscaVazio`, `FaiscaNaoAbriu`, `FaiscaPedacoNaoVeio`, `ExploradorRecado`, `KidsAccessUnavailable`.
- **Texto do erro:** "Tentar de novo". **Por faixa:** canto do cartão; Ouvir até o Inventor; sem Zappy no Realizador.

### Balão de fala
- **Função:** mostrar o que o Zappy ou alguém da família diz. **Não usar:** sem personagem ao lado.
- **Partes:** caixa, bico contínuo, texto. **Estados:** normal, certo, erro; a cor da borda muda na caixa **e** no bico.
- **Base:** `.fx-balao`, `UI/styles/faixa-faisca.css:199-225`. **Substitui:** os 17 da seção 7.
- **Por faixa:** contorno, degrau e canto por token.

### Zappy
- **Função:** guiar e comemorar. **Animado:** quando fala e em festa. **Parado:** abaixo de 64 ou em lista.
- **Base:** `ZappyAnimated` e `ZappyStill`. **Substitui:** as imagens soltas da seção 7.
- **Acessibilidade:** respeita Menos movimento; é decorativo para o leitor de tela.
- **Por faixa:** tamanho; some das páginas no Realizador.

### Menu e barras
- **Função:** levar a qualquer parte. **Partes:** marca, itens, grupos, ajuda, recados, pontos, conta.
- **Base:** `CK/app-sidebar.tsx`, `CK/mobile-nav.tsx`. **Substitui:** `aq-menu-item` e `vi-icone` como peças separadas; viram variações por token.
- **Estados:** item normal, ativo, grupo aberto, com aviso, recolhido.
- **Por faixa:** itens da tabela 1.1; ladrilho até o Arquiteto, traço depois.

### Interruptor, escolha e Apoios
- Já servem às sete faixas. **Base:** `UI/components/ui/band-controls.tsx`. Só documentar.

### Ícone
- **Função:** apoiar o texto. **Regra:** traço, sem preenchimento. Só podem ser cheios tocar, pausar, parar, estrela, coração, fogo e raio.
- **Base:** Lucide. **Tamanhos:** 28, 26, 24, 24, 20, 20, 18. **Substitui:** setas desenhadas à mão (`SIM/pecas.tsx:91`) e sinais de texto ("×", "‹", "←").

---

## 7. Defeitos de acabamento

### 7.1 Ícone de traço com preenchimento

| Onde | Faixa | O que acontece | Correção |
|---|---|---|---|
| `PUB/computacao-faisca/style.css:544-546` (`.big .ic:first-child:last-child { fill: white }`) | Faísca, três níveis | **Causa da mancha do Conferir.** O check de `jogos.js:707` e `intermediario/jogos.js:985` fica cheio | tirar a regra e preencher só o ícone de tocar |
| Mesma regra | Faísca | a ponta da seta de "Próxima rodada" e "Ver as estrelas" vira triângulo cheio (`jogos.js:707`, `intermediario/jogos.js:985`, `avancado/jogos.js:1126`) | a mesma |
| `PUB/computacao-explorador/style.css:190` e cópias | Explorador | lâmpada da Dica preenchida de amarelo | só traço |
| `PUB/computacao-explorador/style.css:578-582` | Explorador | peças de escolher com ícone preenchido na cor do texto | conferir no navegador e tirar |
| `PUB/computacao-construtor/style.css:936` | Construtor | ícone pequeno preenchido de `#d2ffdb` | só traço |
| `PUB/computacao-visionario/basico/style.css:619` e níveis | Visionário | check com preenchimento e traço branco | círculo cheio separado, com check em traço por cima |
| `member-shell/src/styles/faisca-aula-exp-computacao.css:342-349,460-474,616-623` | Explorador, na aula | desenhos de traço preenchidos | conferir um a um no navegador |

As telas em React não têm check, seta, X, alto-falante nem cadeado preenchido: a busca não achou nenhum. Fogo e raio são cheios no Explorador e só traço no Arquiteto (`arquiteto-parts.tsx`): escolher cheio.

### 7.2 Balão de fala: 17 desenhos

**Bico solto, sem borda nem sombra (é a foto da Helena)**

| Onde | Faixa | Detalhe |
|---|---|---|
| `PUB/computacao-faisca/style.css:368-386` | Faísca, três níveis | caixa com degrau 5 `#9bb7d0`; o bico é um losango branco de 20 sem degrau, então aparece descolado. No celular ele tem 14 (`:1432`) |

**Bico com borda diferente da caixa**

| Onde | Faixa | Detalhe |
|---|---|---|
| `PUB/mat-construtor/tela.css:695-716,1242-1266` | Construtor e Inventor | caixa 3, bico 2. No acerto e no erro a caixa muda de cor e o bico continua azul |
| `MS/activity-library/games/construtor-financeira/styles.ts:367-391,779-796` | Construtor ao Realizador | caixa 3, bico 2 |

**Bico com fio, mas sem o degrau da caixa**

| Onde | Faixa |
|---|---|
| `.fx-balao`, `UI/styles/faixa-faisca.css:199-225` | quatro primeiras |
| `CK/guide-ui.tsx:57-86` | todas (sombra só na caixa) |

**Bico certo, com desenho próprio:** Pinta (`pinta.css:1562-1583`, `1639`, `2169`), Molda (`molda.css:4261-4283`, `4831-4844`), Computação do Construtor (`style.css:586-611`), Computação do Inventor e do Arquiteto (`:441-466`), Computação do Visionário (`:474-497`), `dialogue-block.tsx:178-187`, `.kids-balloon` (`UI/styles/creator-theme.css:1379-1407`), `faisca-card-figure.tsx:77-85`. A cena da aula usa um triângulo cheio na cor da borda (`scene-discovery-moldura.css:1830-1859`).

**Sem bico nenhum**

| Onde | Faixa |
|---|---|
| Jogos em React, `faisca-game-stage.tsx:422-434` | Faísca e Explorador |
| Vila das Moedas, `vila/styles.ts:59` | Explorador |
| Simulados, `SIM/pecas.tsx:305-341`, `SIM/pecas-construtor.tsx:571-590` | Explorador em diante |
| "Começar" da trilha, `APP/trilha.css:78-93` | todas |
| Matemática, bico escondido por CSS (`arquiteto-*:1326`, `visionario-*:1326`, `realizador-basico:1329`) | Arquiteto, Visionário, Realizador |
| Computação do Explorador: nenhuma regra de balão no CSS | Explorador |

**Correção para todos:** um balão só, em que o bico tem a mesma borda, a mesma cor de estado e o mesmo degrau.

### 7.3 Zappy 3D

- As cinco poses paradas foram trocadas por flat 2D no commit `90fd55bc7e`, de 24/12 às 09:14. Conferi abrindo as imagens: a antiga era 3D, a nova é flat.
- Os jogos de Computação e Matemática leem esses mesmos arquivos (`computacao/tela.ts:66-70`, `construtor/matematica/tela.ts:53`). O código atual já mostra o flat.
- **Por que ainda pode aparecer o 3D:** a imagem mudou sem mudar de nome, e `community-kids/next.config.ts:313-314` manda o navegador guardar `/zappy/` por 24 horas. Quem abriu antes vê a velha por até um dia. Não confirmado se foi esse o caso da foto.
- **Correção:** pôr versão no endereço da imagem, para a troca valer na hora.
- **Único 3D que restou:** `packages/arquipelago/src/assets/abertura/zappy.webp`, usado em `abertura-cenas.tsx:9` e `primeiros-passos.tsx:3`. O Arquipélago é um jogo 3D; ver dúvidas.
- **Zappy fala, mas fica parado:** todos os jogos e mapas em React (`faisca-game-stage.tsx:413`) e em iframe, e os simulados. Correção: `ZappyAnimated` onde a fala aparece grande.
- **Imagem solta, sem a peça:** `APP/global-error.tsx:47`; `UI/components/ui/creator-gallery-band-explorador.tsx:406,732,851`; `creator-gallery-band-explorador-galeria.tsx:646`; `creator-gallery-band.tsx:184,642`; Estúdio `FaiscaGamesGallery.tsx:671,682` e `FaiscaModelsDialog.tsx:183`; Pinta `FaiscaZappy.tsx:20` e `FaiscaDrawingsGallery.tsx:774,788`; Molda `FaiscaZappy.tsx:12`, `SceneCanvas.tsx:1082` e `FaiscaModelsGallery.tsx:678,692`; Pensa `ExploradorIdeasGallery.tsx:355` e `FaiscaSheets.tsx:73`.

### 7.4 Voz antiga

- A fala "Agora separe o que é de brincar e o que vai à mesa" está em `PUB/computacao-faisca/roteiro.json:99`.
- Ela sai por `CK/computacao/mapa.tsx`, com `useNarracaoZappy` (linha 70). Quando `useFallbackNavegador` permite (linhas 72 e 228), a voz do aparelho pode entrar no lugar.
- **Causa não confirmada.** Duas hipóteses: áudio antigo guardado para essa frase, ou falta do áudio e queda para a voz do aparelho. É preciso ouvir no app e conferir a resposta da rota.

### 7.5 Criança genérica

| Onde | Faixa | Correção |
|---|---|---|
| Bia em `PUB/computacao-faisca/avancado/roteiro.json:66,76-92,120,132,260` | Faísca, Avançado | Dedé ou Debinha, na imagem, no texto e na voz |
| `lia`, `leo`, `people` e `liaRain` em `MS/activity-library/games/vila/art.json` | Explorador | Debinha e Dedé flat |
| Uso dos mesmos em `construtor-financeira/intermediario.js:478`, `inventor.js:932` e `aula-exp-financas.tsx:6` | Construtor e Inventor | idem |
| Outras crianças nas figuras dos simulados (`visionario-canguru-j.tsx:1182`, `construtor-canguru-e.tsx:883`) | Construtor e Visionário | trocar o desenho; nome de questão de prova pode ficar |

### 7.6 Outros problemas de layout

| Problema | Onde | Faixa | Correção |
|---|---|---|---|
| Mapa sem voltar | `PUB/mat-construtor/mapa.js:1541` e níveis; `realizador-basico/jogos.js:1931` | Construtor ao Realizador | pôr o Voltar padrão |
| Menu some durante o jogo | `faisca-jogos.tsx:973-979`, `computacao/mapa.tsx:88-96`, `APP/faisca.css:308-314` | Faísca e Explorador; simulados em seis faixas | manter o menu, recolhido se faltar espaço |
| Alvo pequeno: voltar com 35 por 39 | `PUB/computacao-inventor/basico/style.css:1707`, `computacao-arquiteto/basico/style.css:1279` | Inventor e Arquiteto, celular | mínimo 44 |
| Alvo pequeno: 38, 34 e 31 | `PUB/computacao-visionario/basico/style.css:1375,1672,1793` | Visionário | mínimo 44 |
| Alvo pequeno: X de 36 | `APP/(app)/recados/help-center.tsx:348-355` | todas | Fechar padrão |
| Alvo pequeno: sugestões com cerca de 28, letra 12 | `CK/kids-space-content.tsx:560` | Construtor em diante | filtro padrão |
| Botões de 32 | "Ver mais atividades" e janela de confirmação | todas | botão padrão |
| X com ícone de 16 dentro de 44 | `UI/components/ui/dialog.tsx:95-102` | todas | ícone com 45% |
| Letra de 10 a 11 | `PUB/computacao-construtor/style.css:1787,1919`; `construtor-financeira/styles.ts:1908`; `mobile-nav.tsx:280`; `kids-space-detail.tsx:51` | Construtor em diante | mínimo 12 |
| Contraste 3,0 no "Próxima" | branco sobre `#58a700`, rodapé da aula | todas | `#0b7a54` |
| Contraste 2,4 | branco sobre `#2fbf71` | onde houver texto; não confirmado uso com texto | verde principal |
| Contraste 3,4 em ícones | `#729387`, `CK/faisca/mapa-dos-planos.tsx:389-449` | Faísca | escurecer se o ícone informa |
| "Botões maiores" não aumenta | `APP/faixa-tokens.css:161-169` | Visionário | subir para 50, igual ao Arquiteto ampliado |
| O voltar muda de desenho quando a página carrega | `faisca-esqueleto.tsx:149-157` | Faísca | mesmo Voltar na espera |
| Dois degraus na mesma página, 6 e 4 | `faixa-faisca.css:247` e `APP/faixa-aula.css:250-300` | quatro primeiras | usar o token |
| Pílula 44 ao lado de botão 52 | `APP/arquiteto.css` não ajusta `sz-btn-gradient` | Arquiteto | um botão só |
| Bloqueio da Faísca aparece no Explorador | `student-entry.tsx`, `esperas.tsx` | Explorador | bloqueio único |
| Oficinas muda de cor | `faisca-parts.tsx:31-39` e `arquiteto-parts.tsx:15-23` | Inventor e Arquiteto | incluir Oficinas na lista única |
| Logo escuro no topo do celular | `CK/mobile-nav.tsx:75` | Realizador | versão clara, se o menu claro ficar |
| Gaveta sem X | `CK/mobile-nav.tsx:113-118` | Construtor em diante | Fechar padrão |

---

## Dúvidas reais

1. **Voltar da aula.** A regra diz que a aula fica como está. Hoje a Faísca tem um X de 64 e as outras faixas têm círculo creme de 44. O Voltar padrão entra na aula ou ela fica de fora? O mesmo vale para o verde do "Próxima".
2. **Menu nos jogos.** O menu some por decisão de 15/12 ("A tela é o jogo"). O pedido de agora é menu visível. Vale também para simulado e editores, ou só para jogos e atividades das bibliotecas?
3. **Realizador.** O menu claro é a identidade dessa faixa ou deve ser escuro como nas outras?
4. **Arquipélago.** O Zappy da abertura fica em 3D, por ser jogo 3D, ou também vira flat?
5. **Voz de "Onde guardar?".** Precisa ser ouvida no app para achar a causa.
