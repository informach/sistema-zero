# Faísca: inventário de botões e ferramentas (só leitura, branch staging, commit 100446c740)

Li só código: não abri nenhuma tela. As medidas vêm do CSS. Onde uma regra pode ganhar da outra, está marcado "não confirmado". Não alterei nenhum arquivo.

Prefixo de todos os caminhos: `packages\`

| Abreviação | Caminho |
|---|---|
| CK | `community-kids\src\components\kids\` |
| APP | `community-kids\src\app\` |
| MS | `member-shell\src\components\` |
| MST | `member-shell\src\styles\` |
| GAMES | `member-shell\src\components\activity-library\games\` |

Medidas em px. "Degrau" é a sombra sólida de baixo.

## Resumo
1. **O kit certo já existe** (`ui\src\styles\faixa-faisca.css`, classes `fx-*`), mas convive com cerca de 10 outros: `sz-btn-gradient`, `Button`/`Dialog` comuns, jogos (`fg-*`), planos (`fp-*`), decisões (`dec-*`), Pensa (`pz-fx-*`), Pinta (`pin-faisca-*`), Molda (`mld-fx-*`), Estúdio (`sz-bar-*`), gaveta Trazer.
2. **O mesmo gesto muda de cara:** Ouvir tem 11 aparências, Voltar 12, Fechar 9, ação principal 14 e Tentar de novo 8.
3. **As 4 galerias já são iguais entre si.** Só que o CSS foi copiado 4 vezes. A divergência começa nos editores.
4. **Lugares ainda no visual comum:**
   - cartões de bibliotecas e lista Para fazer; ficha de atividade que não é jogo;
   - formulário de ajuda em Recados;
   - rodapé e botões internos das atividades; "Faça você" da aula; Verificar projeto;
   - Compartilhar no Estúdio; saída do Molda; janela "Me ajuda" do Pinta e do Molda;
   - erros de missão do Pensa; "Abrir o quadro livre" do Pensa; Cenários do Molda.

---
# PARTE 1: BOTÕES

## 1.1 Kit da Faísca: `ui\src\styles\faixa-faisca.css`
| Classe | Linha | Altura | Raio | Fundo / texto | Degrau | Fonte |
|---|---|---|---|---|---|---|
| `fx-botao` | 228 | 68 | 22 | `--fx-cor` (padrão verde) / branco | 6, #005639 | 900, 22,4 |
| `--g` | 257 | 84 | 26 | igual | 6 | 28 |
| `--amarelo` | 275 | 68 (88 com `--g`) | igual | `--sz-yellow` / tinta | 6, #b98100 | 22,4 / 32 |
| `--branco` | 287 | 68 | 22 | branco / `--sz-action` | contorno 2 + 6 | 22,4 |
| `fx-ouvir` | 296 | 52 | pílula | branco / `--sz-action` | contorno 2 + 4 | 800 |
| `fx-bloco` | 160 | livre | 30 | cor da parte / branco | 8 | livre |
| `fx-peca` | 187 | livre | 24 | branco | 6 translúcido | livre |
| `fx-carta` | 308 | livre | 28 | branco | contorno 2 + 5 | livre |
| `fx-projeto__mais` "⋯" | 79 | 56 | 18 | branco | contorno 2 + 4 | ícone |
| `fx-projeto-menu__item` | 112 | 60 | 16 | tirar: ícone #fde8ef/#a3134f (143) | sem | 800, 20 |
| `fx-projeto__selo` | 36 | - | pílula | `--fx-cor` | sem | 15 |

**Tokens** em `APP\faixa-tokens.css`: toque 68, toque grande 84, raio 22, relevo 5, contorno 2.

**Cores por parte** em `CK\faisca\faisca-parts.tsx:16-27` (fundo/degrau):

| Parte | Cor |
|---|---|
| aprender | #0b7a54/#005639 |
| criar, pinta | #6d3bf5/#4a1fc4 |
| espaço, pensa | #b55a00/#7a3b00 |
| ajuda | #ffc02e/#b98100 |
| molda | #0e7c86/#095a61 |
| estúdio | #1b5cf3/#1343b8 |

## 1.2 Outras famílias que a Faísca vê
| Família | Onde | Altura | Raio | Cor / degrau | Telas |
|---|---|---|---|---|---|
| `sz-btn-gradient` na aula | `APP\faixa-aula.css:158,165` | 64 | 20 | `--sz-action`, 4 | Concluir aula, Tentar de novo, Enviar |
| `sz-btn-gradient` em página | `faixa-aula.css:253,286` | 68 | 20 | igual | bloqueios (`CK\kids-access-unavailable.tsx:63`), baú (`chest-reward.tsx:110`) |
| Rodapé da aula: Anterior, Preciso de ajuda, Próxima | `faixa-aula.css:122-155` | 64 | 20 | Próxima **#58a700**/#3f7a00, 4; Anterior branco | toda aula. É outro verde |
| Alternativa de quiz | `faixa-aula.css:172,178` | 72 | 18 | cartão, 4 | quiz |
| Cartão clicável `kids-carta` | `ui\src\styles\creator-theme.css:965`; `faixa-aula.css:245` | ≥44 | 28 | branco, 4 | bibliotecas, Para fazer |
| Abas `kids-tabs` | `CK\kids-tabs.tsx:43`; `faixa-aula.css:276` | 48 | 16 | ativa branca, 3 | só no Ranking |
| `Button` comum | `ui\src\components\ui\button.tsx` | 28-36 | pequeno | `bg-primary`, plano | atividades, Verificar projeto, erros |
| Voltar comum | `MS\lesson-ui\back-button.tsx:45-75` | 44 | círculo creme ou pílula | 3D | `/atividades`, erro de tentativa |
| Topo `sz-topo-ajuda` / `recados` | `faixa-aula.css:293-301` | - | 14 | ajuda #ffc02e, 3 por dentro | barra de cima |
| Menu lateral | `APP\faisca.css:76,96` | 68 | 20 | ladrilho 52, r16 | menu |
| Menu do celular | `CK\mobile-nav.tsx:251-300` | 56 | ladrilho 48, r14 | parte | celular |
| Apoios | `ui\src\styles\band-controls.css:499,528` | 68 | 22 | branco, 5 | páginas e ferramentas |

## 1.3 Páginas
| Peça | Arquivo:linha | Aparência |
|---|---|---|
| "O que vamos fazer?"/Continuar no Início | `CK\home\faisca-home.tsx:196-201` | amarelo `--g` |
| "Ver todas" no Início | `:387-390` | `--branco` reduzido a 56, 20px |
| Pseudobotão da novidade | `:480` | 56, r20, azul 12%, degrau 5 claro. **Único** |
| "Para fazer": ver tudo | `CK\para-fazer\para-fazer.tsx:680` | 56, r18, branco, 5. No celular (693) vira link de texto |
| "Para fazer": abrir pedido | `:619` | quadrado 56, r18, mão na cor |
| Continuar em Aprender | `CK\faisca\faisca-aprender.tsx:312` | amarelo |
| "Mapa" em Aprender | `:317-322` | 56-64, r18, translúcido, contorno por dentro. **Único** |
| Desafio | `:468-471` | 60-72, preto `--sz-ink`, 5 #000. **Único** |
| Botão da lista da trilha | `CK\faisca\faisca-trilha.tsx:843` | `fx-botao` reduzido a 56, 18px |
| Continuar em Criar | `CK\faisca\faisca-criar.tsx:156` | **verde** `--g` |
| Vazio de Criar | `:204` | sem botão e sem Ouvir |
| "Chame um adulto" | `CK\faisca\chame-um-adulto.tsx:59-108` | #0f1a33 ou branco; na janela, "Um adulto está aqui" amarelo e "Voltar para o que eu fazia" é texto sem caixa |
| "Ver mais" | `CK\faisca\faisca-estados.tsx` (~243) | `fx-botao` **verde** com seta. Nas galerias é branco |
| Editar perfil | `APP\(app)\perfil\page.tsx:168` | `--branco` |
| Preciso de ajuda | `APP\(app)\recados\help-center.tsx:66,313` | amarelo, com ícone de só 18px |
| Enviar o pedido | `:69,414` | `fx-botao` reduzido a 48, verde |
| Fechar o formulário | `:346` | X 20px, sem caixa. **Comum** |
| Motivos do relato | `:366` | pílula fina, texto 14, com marcador de rádio. **Comum** |
| Voltar de um recado | `APP\(app)\recados\[threadId]\recado-thread-client.tsx:174` | "‹ Recados", 48, 18px, sem ícone |
| Menu da conta | `CK\user-menu.tsx:434` | linhas 64, r20, planas; Fechar 52, r16 (451) |
| "Esquecer este aparelho?" | `CK\user-menu.tsx:373` | `Dialog` **comum**, botões 44 |
| Baú (janela) | `CK\band-tracks\track-chest.tsx:209-240` | `fx-botao--ex` (tamanho do Explorador) |
| Baú (fechar e outros) | `:460,524` | amarelo plano 56; turquesa plano 44. Se a Faísca vê o da linha 524: não confirmado |

**Bibliotecas e atividades.** Os estados (erro, vazio, ver mais) são da Faísca. Os cartões são comuns:
- `APP\(app)\bibliotecas\libraries-home.tsx:196,253,304`
- `bibliotecas\[libraryId]\library-activities.tsx:210`
- `bibliotecas\to-do-list.tsx:133`
- Ficha de atividade que não é jogo: `atividade\[activityId]\activity-sheet.tsx:412-485`. É toda comum: lista com marcadores, pílulas finas, `Button` de 32.
- `/atividades` ("Para fazer"): cabeçalho e voltar comuns (`APP\(app)\atividades\page.tsx:25,53-58`).

## 1.4 Aula
| Peça | Arquivo:linha | Aparência |
|---|---|---|
| Sair da aula | `CK\faisca\faisca-aula.tsx:67-74` | X branco 64 |
| Tentar de novo (resposta) | `:147` | **amarelo** `--g` |
| Continuar (festa) | `:233` | verde; "Ver meu jogo" amarelo (`CK\ver-meu-jogo.tsx:62`) |
| "Faça você": próximo | `MS\faisca-game-lesson.tsx:340` | pílula 64 `bg-primary`, plana. **Comum** |
| "Fazer de novo" | `:349` | pílula 56 com borda, plana |
| Verificar projeto | `MS\studio\section-project-check.tsx:371` | `Button` comum; Ouvir compacto ao lado (360). Altura final da classe `sz-lesson-objectives-action`: não confirmado |

## 1.5 Jogos: três kits diferentes
| Peça | Jogos `fg-*` | Planos e decisões `fp-*`/`dec-*` |
|---|---|---|
| Conferir | texto "Conferir", 80-96, r26-32, cor da ilha, 8, 28-40px (`GAMES\faisca-game-stage.tsx:652`) | texto **"Pronto!"**, 73, r22, azul, 6, 25px (`GAMES\decisao-stage.tsx:517`; `MST\faisca-planos.css:499`) |
| Dica | só lâmpada, âmbar/#b45309, 72×80 a 84 (`:614`) | "Pista", branco com texto (`:483`) |
| Recomeçar | só ícone, **rosa #f43f5e**/#be123c (`:636`) | "Reiniciar", branco (`:497`) |
| Ver de novo | "Voltar ao cartão" / "Testar no brinquedo" (509, 526) | "Ver como", "Voltar ao jogo" (467, 511) |

Outros, em todos os jogos:

| Peça | Arquivo:linha | Aparência |
|---|---|---|
| Vamos! | `CK\faisca\faisca-jogos.tsx:570` | 80-96, r29, amarelo, **degrau 9**, 36-48px |
| Próxima rodada / Ver as estrelas | `GAMES\faisca-game-chrome.tsx:340-363` | amarelo `--g`, degrau 9 |
| Fim da rodada nas decisões | `:298-306`; `MST\faisca-decisoes.css:1239-1251` | 60, r23, branco ou **azul** |
| Reserva da próxima rodada / estrelas | `MS\activity-library\activity-player.tsx:759,983` | pílula 64 `Button` comum, plana |
| Retomar o jogo | `activity-player.tsx:586` | pílula 56 comum |
| Sair do jogo | `faisca-game-chrome.tsx:102` | seta 56-68, r18-22, 5 na cor da ilha |
| Janela de sair | `:370-406` | "Continuar jogando" verde, "Parar e guardar" branco |
| Voltar ao mapa / Jogar de novo | `faisca-jogos.tsx:922-943` | 64-72, r22, branco, 26px |
| Sim/não (fichas) | `GAMES\faisca-av-kit.tsx:92-110` | 64, r20, 18px: branco e cor da ilha |
| Cartões A-E | `GAMES\faisca-card.tsx:59` | ≥112, r24, borda 4, degrau lilás #c7d2fe |
| Cartões numéricos | `faisca-game-kit.tsx:195` | ≥96, r16, degrau azul #bae6fd |
| Botão dos jogos da aula | `MST\faisca-aula-computacao.css:13`; `faisca-aula-financas.css:168` | 54, r20, borda 3; 56, r20 |
| Demonstração "de novo" | `CK\faisca\demonstracao-do-jogo.tsx:141` | 44, 14px. O menor da faixa |
| Avançar no mapa da expedição | `CK\faisca\faisca-mapa-expedicao.tsx:218` | 64, r22, #0c7a55, 6 |
| Abas de nível no mapa | `CK\faisca\faisca-mapa.tsx:704-730` | 48-56, r17, ativa #0f1a33. Diferente de `kids-tabs` |

Atividades com projeto (`activity-player.tsx:546-1050`) usam `Button` de 28-36 e texto adulto: "Pausar", "Conferir", "Joguei esta versão", "Terminei de contar", "Concluir atividade", "Recomeçar do zero".

## 1.6 AGRUPADO POR FUNÇÃO

**Ouvir: 11 aparências**
| # | Aparência | Onde |
|---|---|---|
| 1 | pílula branca 52 | Para fazer, baú |
| 2 | pílula branca 56 | cabeçalhos, 4 galerias |
| 3 | redondo 48 branco | compacto: Estúdio (nome do jogo), aula |
| 4 | redondo 44 | herói de Aprender (`faisca-aprender.tsx:275`) |
| 5 | redondo azul 12% | Início (`faisca-home.tsx:366`) |
| 6 | quadrado amarelo 56-68, 6 | mapas e rodadas (`faisca-game-chrome.tsx:62`) |
| 7 | quadrado branco | abertura do jogo |
| 8 | redondo **azul-claro sem degrau** 44-72 | Pensa (`pensa.css:4156`) |
| 9 | redondo 56 #ffc21a | gaveta Trazer (`studio.css:4029`) |
| 10 | pílula 56 #1b5cf3 (redondo 46) | editor Pinta (`pinta.css:1592`) e Molda (`molda.css:4292`) |
| 11 | redondo 56 no nome | galerias Pinta, Molda, Pensa (Estúdio usa o 48) |

**Voltar: 12**
| Aparência | Onde |
|---|---|
| 56, r18 | galerias |
| 56-68, r22, degrau da ilha | jogos, mapas |
| 60, r18, 4 | quadro do Pensa (`pensa.css:3935`) |
| 68, r22, 5 | editor Pinta e Molda |
| 54 | editor Estúdio (`studio.css:851-893`) |
| X 64 | aula |
| `--branco` "Voltar" sem ícone | janela inicial do Estúdio; `--g` no Desenhar do Pinta |
| pílula 56 | figuras e história do Pensa (`pensa.css:5226`) |
| "‹ Recados" 48 | recado |
| círculo/pílula creme 44 | `/atividades`, erro de tentativa |
| texto sem caixa | Chame um adulto |
| link de texto 44 | erro do Estúdio "Voltar à galeria"; etapa da trilha (`band-tracks\library-step.tsx:50`) |

**Fechar: 9**
- X 56 r18, com a mesma classe do Voltar (janelas de modelos)
- redondo 56 (Pensa, `pensa.css:5211`)
- redondo 56 #3a4a7c (Trazer, `studio.css:4034`)
- 56 #1b2540 (aviso das galerias)
- 52 r16 (conta)
- 48 plano #e9eef6 (gaveta do adulto, `faisca-game-chrome.tsx:450`)
- 68 (painel Apoios)
- 44 com X de 16px (`Dialog` comum)
- X sem caixa (Recados)

**Ação principal: 14**
- verde `--g` (Criar, galerias, festa)
- amarelo `--g` 6 (Início, Aprender)
- amarelo 9 (Vamos!, Próxima rodada)
- azul 64 (`sz-btn-gradient`)
- azul 68 (`sz-btn-gradient` em página)
- verde-limão #58a700 (Próxima da aula)
- verde 76 (Pensa, "Ver minha história")
- azul #2f6fe0 (Pensa, "Fazer no Estúdio")
- azul 60 (decisões)
- roxo (vazio)
- preto (desafio, adulto)
- pílula plana `bg-primary` (Faça você, Me ajuda, estados comuns)
- `Button` pequeno (atividades)
- `Pronto` 46 #1b5cf3 (editor do Pensa)

**Continuar, o caso mais visível:** amarelo no Início e em Aprender; verde em Criar, nas galerias e na festa da aula; pílula azul plana no Faça você.

**Demais funções**
| Função | Nº | Exemplos |
|---|---|---|
| Secundária | 7 | `fx-botao--branco` 68; os cortados a 56 e 48; translúcido (Aprender); branco 64-72 r22 (fim do jogo); pílula com borda (Faça você); outline comum |
| Avançar | 5 | Próxima #58a700; #0c7a55 (expedição); amarelo 9 (rodada); pílula plana (Faça você); "Próximo" (história do Pensa) |
| Conferir | 5 | "Conferir" cor da ilha; "Pronto!" azul (decisões, planos); "Conferir" 32 (atividade); "Verificar" (aula); `avc-acao` com medida própria (`GAMES\av-c-comum.tsx:440`) |
| Terminar "Pronto" | 2 | Pinta/Molda 68 verde #0b7a54, 24px; Pensa 46 azul |
| Rodar / Parar | 2 | palco: círculo 72 #1fa35b e #d93636, sem texto (`studio\src\official-extensions\cena-viva\runtimeStage.ts:222-296`); no erro, "Parar" comum |
| Apagar / Tirar | 4 | menu das galerias: rosa #a3134f; Pinta/Molda #cf3f36; Pensa pílula 52 #cf3f36 no escuro; Recomeçar dos jogos também usa vermelho-rosa |
| Desfazer no aviso | 2 | galerias #ffc02e r18; Pensa #ffd34d pílula (`pensa.css:5081`) |
| Ajuda | 5 | Pinta/Molda "Me ajuda" amarelo 68; topo 14 de raio; aula branco 64; Recados amarelo com ícone 18; Dica nos jogos âmbar #b45309 |
| "Para o adulto" | 4 | #0f1a33; branco plano 48-56 (jogos); branco 5 (expedição); link sublinhado (Me ajuda) |
| Criar novo | 3 | bloco 248 com "+" amarelo (galerias); tracejado amarelo (Trazer); tracejado (Pensa, Contar 46) |
| "Ver mais" | 2 | verde (páginas); branco (galerias) |
| Abrir cartão | 6 | `fx-bloco` 4:3; `fx-projeto`; `kids-carta` (bibliotecas); cartão com mão (Para fazer); cartão de jogo A-E; #31406f (Trazer) |
| Menu "⋯" | 2 | 56, itens 60 (galerias); 60, itens 50 (Pensa) |
| Sim / não | 5 | verde + branco (sair do jogo); amarelo + texto (adulto); "Agora não/Guardar" do Pensa (56, r22); `Dialog` comum (Molda, conta); fichas dos jogos |
| Tentar de novo | 8 | azul com ícone (páginas); verde sem ícone (galerias); amarelo (aula); azul 64 (Pensa); pílula 48 "Tentar" (Trazer); azul 56 r16 (importar no Estúdio); pílula 44 `bg-primary` (missão); `Button` pequeno (salvar no Estúdio) |
| Selo "Guardado" | 4 | 48 #dff3ea/#005639 (galerias); 44 #dff5e6/#1c7a42 (Estúdio); 52 #dcf0e4/#0a5c40 (Pensa); 48 com borda (aula, `CK\faisca\faisca-selo.tsx:58`) |
| Abas | 3 | `kids-tabs`; níveis do mapa; pontos redondos da rodada |

**Valores quase iguais que vale unir**
- Verdes: #0b7a54, #0c7a55, #58a700, #10b981.
- Azuis: `--sz-action`, #1b5cf3, #2f6fe0, #285aca.
- Amarelos: #ffc02e, #ffc21a, #ffd34d.
- Degraus: 3, 4, 5, 6, 7, 8 e 9.

---
# PARTE 2: FERRAMENTAS
Legenda: **F** desenho próprio da Faísca; **E** regra dividida com o Explorador; **C** comum.

## 2.1 Galerias (as quatro são F e iguais)
| | Estúdio | Pinta | Molda | Pensa |
|---|---|---|---|---|
| Arquivo | `studio\src\projects\faisca\FaiscaGamesGallery.tsx` | `pinta\src\components\gallery\faisca\FaiscaDrawingsGallery.tsx` | `molda\src\components\gallery\faisca\FaiscaModelsGallery.tsx` | `pensa\src\board\faisca\FaiscaGallery.tsx` |
| CSS | `studio.css:4817-5345` | `pinta.css:5120+` | `molda.css:7614+` | `pensa.css:8001+` |
| Título | Meus jogos | Meus desenhos | Meus modelos | Minhas ideias |
| Criar | Criar um jogo | Desenhar | Montar | Nova ideia |
| Modelos | Começar de um modelo | Começar de um modelo | (janela própria) | Começar de uma história |
| Ver mais | Ver mais jogos | Ver mais desenhos | (igual) | Ver mais ideias |
| Esperando | Abrindo os seus jogos | Abrindo os seus desenhos | Buscando seus modelos | Buscando suas ideias |
| Linhas-chave | textos 43-65; topo 644; erro 668; continuar 694; criar 726; aviso 821 | janela Desenhar 439-490; chegada 741; erro 786; aviso 906 | Cenários 785 | textos 44-79; chegada 726; erro 764; aviso 884 |

Comum às quatro:
- **"⋯":** "Fazer uma cópia" e "Tirar daqui". Segurar um item faz ouvir (Estúdio:317).
- **Apagar:** não há confirmação; há aviso com "Desfazer" por 6 s (Estúdio:40).
- **Erro:** "Tentar de novo" verde sem ícone.

Diferenças:
- **Renomear:** no Estúdio só dentro do editor; no Pensa, pelo "⋯" do quadro. Em Pinta e Molda da Faísca: não confirmado.
- **Cartão de recuperação antigo do Estúdio:** usa o cartão C (`:791-793`).
- **"Cenários" no Molda:** aparece como `fx-botao--branco` solto (`:785-791`) quando a escola abre o recurso (`APP\(app)\molda\page.tsx:96`). Leva à oficina `/molda/cenarios`, praticamente C: só há ajustes de cabeçalho e abas (`molda-cenarios\src\oficina\oficina-regras.css:837-857`).
- **Diálogos comuns do Molda** (Novo, Renomear, Confirmar, `GalleryScreen.tsx:932-942`): a Faísca **não** os alcança, porque a tela retorna antes, na linha 566.
- **Código antigo da Faísca que sobrou:** `GalleryScreen.tsx:707-735`; `ui\src\components\ui\creator-gallery-band.tsx`; `ui\src\styles\tool-chrome.css:1892`.

## 2.2 Estúdio (Cena Viva)
| Tela / janela | Desenho | Arquivo:linha | Textos e botões |
|---|---|---|---|
| Janela inicial | F | `studio\src\components\projects\CenaVivaStartDialog.tsx:151` | 2D, 3D, Outro jogo; "Criando…" (243); "Voltar" (254) |
| "Outro jogo" | **C** | mesmo arquivo (:26) | novo projeto comum |
| Modelos | F | `FaiscaModelsDialog.tsx:160-239` | "Escolha um jogo" (cinza) vira "Começar" |
| Barra | **E** | `Topbar.tsx:780-798`; `studio.css:851-958,2947-3015` | voltar, nome, selo, som, Apoios, Compartilhar amarelo (degrau #c98f00). Altura final 54 ou 68: não confirmado |
| "⋯", Versões, Zappy, modos | não aparecem | `Topbar.tsx:641,783`; `ExploradorVersoes.tsx:38` | - |
| Compartilhar | **C** | `ShareDialog.tsx` (nenhuma menção à Faísca) | janela comum, com capa, mural e copiar link |
| Exportar / aviso de baixar | **C** | `Topbar.tsx:802-845` | sem o "⋯", se a Faísca chega lá: não confirmado |
| Escolher figura / cenário (Trazer) | F, escuro | `CenaTrazer.tsx:109`; `studio.css:4018-4067` | "Quem vai entrar?", "Qual cenário?", "Vamos desenhar no Pinta?", "Tentar"; carregando só "…" (493) |
| Falha ao importar | F dentro de janela **C** | `FaiscaImportFailure.tsx` | "Tentar de novo", "Voltar ao jogo", "Para um adulto" |
| Deite o tablet | F, sem Ouvir | `FaiscaTabletNotice.tsx` | "Deite o tablet" |
| Não salvou | **C** pequeno | `PreviewIframe.tsx:1924-1940` | "Não deu para guardar o jogo" |
| Jogo travado | **C**, texto adulto | `:1964-1990` | "O preview parece travado", "Parar", "Continuar esperando" |
| Abrindo | F | `MS\creator\studio-full-editor.tsx:271` | "Abrindo o seu jogo" |
| Não abriu | F | `studio-full-client.tsx:926` | NaoAbriu da faixa |
| Erro ao abrir um jogo | **C** | `:945-975` | "Não conseguimos abrir este jogo", "Tentar novamente", "Voltar à galeria" |
| Jogo da missão ausente | **C** | `:902-925` | "Este projeto não está neste aparelho", "Buscar jogo na conta", "Voltar ao meu plano" |
| Escolher som | não confirmado | - | - |

## 2.3 Pinta
| Tela / janela | Desenho | Arquivo:linha | Textos e botões |
|---|---|---|---|
| Desenhar | F | `FaiscaDrawingsGallery.tsx:439-490` | "O que você vai desenhar?", Personagem, Cenário, Voltar |
| Modelos | F | `FaiscaModelosDialog.tsx` | - |
| Barra do editor | F | `FaiscaVectorEditor.tsx:234-359`; `pinta.css:1245-1378` | Voltar, Desfazer, Apoios, Me ajuda, Pronto! |
| "Usar no meu plano" | F | `pinta.css:1378` | #285aca, terceiro azul |
| Ferramentas | F | `pinta.css:1403` | Lápis, Balde, Formas, Peças, Mexer, Apagar |
| Ações da figura | F | `:397-403` | Levar, Maior, Menor, Copiar, Na frente, Atrás, Tirar |
| Festa | F dentro de janela **C** | `ProntoDaFaixa.tsx` | "Seu desenho ficou pronto", Continuar, Meus desenhos |
| Me ajuda | **C** | `MS\creator\faisca-editor-help.tsx:30-77` | "Vamos desenhar?", "Voltar ao desenho" em pílula plana |
| Não salvou | **C** (aviso) | - | "Não consegui guardar seu desenho. Tente de novo." |
| Erro vindo do Pensa | **C** | `pinta-client.tsx:590-603` | "Tentar de novo" 44 |
| Abrindo | F | `estados-da-faixa.tsx` | "Abrindo o Pinta" |
| Não abriu | F | `pinta-client.tsx:613` | "Seu desenho não veio" |

## 2.4 Molda
| Tela / janela | Desenho | Arquivo:linha | Textos e botões |
|---|---|---|---|
| Barra e mesa | F | `FaiscaSceneBar.tsx`, `FaiscaSceneWorkshop.tsx`; `molda.css:4116-4450` | Voltar, Desfazer, Me ajuda, Pronto!, Guardado/Guardando/Não guardou |
| Ações da peça | F | `molda.css:4408` | Maior, Menor, Girar, Subir, Descer, Virar, Copiar, Tirar |
| Festa | F, janela própria | `FaiscaFesta.tsx` | Continuar, Meus modelos (o Pinta usa janela comum) |
| **Sair** | **C** | `SceneExitControl.tsx`; `molda\src\core\copy.ts:1242-1251` | "Voltar aos projetos?", "Ficar na oficina", "Guardar e voltar", "Sair sem guardar". Texto longo, sem Ouvir; aparece ao sair |
| Me ajuda | **C** | `faisca-editor-help.tsx` | "Vamos montar?", "Voltar à mesa" |
| Erro vindo do Pensa | **C** | `molda-client.tsx:531-548` | "Tentar novamente" |
| Não abriu / Abrindo | F | `:508`; `estados-da-faixa.tsx` | "Abrindo o Molda" |
| Cenários | **C** | ver 2.1 | - |

## 2.5 Pensa (kit próprio `pz-fx-*`, medidas fixas, não segue "Botões maiores")
| Tela / janela | Desenho | Arquivo:linha | Textos e botões |
|---|---|---|---|
| Quadro | F | `pensa\src\board\faisca\FaiscaBoard.tsx`; `pensa.css:3935-4861` | Voltar, Desfazer, Refazer, "⋯", Ver minha história, Fazer no Estúdio |
| "⋯" para um adulto | F | `FaiscaBoard.tsx:336-377` | Mudar o nome, Versões guardadas, Baixar uma cópia, Abrir o quadro livre, Apagar este quadro |
| Nome | F | `FaiscaUi.tsx:473` | "Agora não", "Guardar" |
| Versões | F | `FaiscaBoard.tsx:1019` | - |
| Escolher | F | `FaiscaSheets.tsx:110,238` | Desenhar uma ideia, Escolher figura, Do Pinta |
| Desenho rápido | F | `:508` | Pronto, Desfazer, Limpar |
| Ponte | F | `:695` | "Vamos dar vida à sua ideia no Estúdio?" |
| História | F | `StoryView.tsx:54` | Voltar, Próximo, Contar de novo |
| Estúdio não abriu | F | `FaiscaPassagem.tsx` | "Tentar de novo", "Ficar no Pensa" |
| **Quadro livre** | **C** | `PensaBoardApp.tsx` (~1063-1230) | quadro adulto inteiro |
| Não abriu | F | `MS\creator\pensa-client.tsx:341` | - |

---
# Sugestão de ordem para a proposta
1. Definir uma peça por função, a partir de `fx-*`: Voltar, Fechar, Ouvir, Principal, Secundário, Tentar de novo. As 4 galerias podem servir de referência, porque já concordam entre si.
2. Fixar a cor do Continuar. Hoje é amarela ou verde conforme a tela.
3. Trocar janelas e botões comuns que a criança encontra no caminho normal: saída do Molda, Me ajuda, Compartilhar, Faça você, formulário de ajuda, cartões de bibliotecas.
4. Unir os três kits dos jogos em Conferir, Dica e Recomeçar, inclusive as palavras ("Conferir" e "Pronto!", "Dica" e "Pista", "Recomeçar" e "Reiniciar").
5. Ligar Pensa e a barra do Estúdio aos tokens, para "Botões maiores" valer neles.

**Não verificado:** aparência renderizada; tamanho final da barra do Estúdio; janela de escolher som; renomear em Pinta/Molda; se a Faísca chega ao Exportar. As linhas com "~" são aproximadas. Se alguém editar `studio.css`, as linhas dele mudam: já mudaram uma vez durante esta leitura.
