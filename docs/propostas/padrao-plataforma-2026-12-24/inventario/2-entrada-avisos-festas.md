# Entrada, esperas, vazios, erros, bloqueios, festas e apoios nas sete faixas

Leitura do código em `C:/Users/tocha/projects/sistema-zero-explorador`, commit `82f415fbe8`. Nenhuma tela foi aberta
no navegador e nada foi rodado: medidas e cores vêm das classes e do CSS. O que não deu para confirmar está marcado.

**Como ler os caminhos**

| Sigla | Pasta |
| --- | --- |
| `K/` | `packages/community-kids/src/` |
| `CK/` | `packages/community-kids/src/components/kids/` |
| `APP/` | `packages/community-kids/src/app/(app)/` |
| `MS/` | `packages/member-shell/src/components/` |
| `UI/` | `packages/ui/src/` |

Número de linha com `~` é aproximado. Nas tabelas: **P** = próprio da faixa, **H** = herdado de outra faixa,
**C** = o comum antigo, `não tem` = a faixa não tem aquele estado.

**Em uma frase:** as esperas já servem às sete faixas e são o modelo a copiar. No resto, o Explorador tem versão
própria de quase tudo, a Faísca de uma parte, e Construtor, Inventor, Arquiteto, Visionário e Realizador caem no
comum antigo, que é pequeno, sem voz e com cara de sistema.

**Só entrou nas tabelas o que uma rota do Kids alcança hoje.** Segui os imports a partir das páginas e achei telas
aposentadas que ainda estão no código (índice das bibliotecas, painel de missões, baú do curso e outras). Elas estão na
seção 8, para ninguém desenhar prancha de tela que não abre.

---

## 1. Telas e estados

### 1.1 Entrada

A entrada não conhece a faixa: a criança ainda não foi identificada. É uma tela só para todas, mas há **três desenhos**
convivendo no mesmo caminho.

| Tela | Desenho | Onde | Só texto? |
| --- | --- | --- | --- |
| Quem vai criar hoje? | novo (fundo #121a30, cartões coloridos) | `CK/student-entry.tsx:478-565`, em `/login/aluno` e `/perfis` | não |
| Código de entrada | novo, `CartaoDaPorta` | `CK/student-entry.tsx:368-476`, casas em `CK/entrada/casas.tsx:21` | não |
| Número secreto | novo, com teclado grande | `CK/student-entry.tsx:264-339`, `casas.tsx:91` e `:117` | não |
| Número errado, muitas tentativas | novo, Zappy pensando, Ouvir, Tentar de novo, Chamar um adulto | `CK/student-entry.tsx:225-262` | não |
| Preciso de ajuda para entrar | novo | `CK/entrada/ajuda.tsx:39`, rota `/ajuda/entrar` | não |
| Quem vai entrar? (criador ou responsável) | **antigo**, tela dividida, cartão de 432px, texto 14px, sem Ouvir | `K/app/(auth)/login/page.tsx:28-67`, `CK/auth-split-shell.tsx:15` | não, mas é pequena |
| Esqueci a senha, redefinir | antigo (`AUTH_CARD`) | `CK/auth-card.ts` | sim |
| Perfis não vieram | aviso dentro da tela nova, botão "Tentar novamente" | `CK/student-entry.tsx:341-366` | sim |
| Perfis não vieram (equipe) | antigo | `CK/profiles-unavailable.tsx:69` | sim |
| Escolha de perfil da equipe | próprio da equipe | `CK/support-profile-selector.tsx` | não se aplica à criança |
| "Entrando…" | só a palavra trocada no botão | `CK/student-entry.tsx:332`, `:448`, `:521` | **sim** |
| Tablet da escola: crachá, É você?, saída, "Você ainda está aí?" | **terceiro desenho**, botões 56px raio 16, sem Zappy e sem Ouvir | `K/components/escola/school-entry.tsx`, `school-exit.tsx`, `school-tablet-watch.tsx:97` | em parte |

O "Voltar" da entrada nova leva para `/login` (`CK/entrada/porta.tsx:104`), que é o desenho antigo. Vários
redirecionamentos de sessão também caem lá, enquanto o layout manda para `/login/aluno` (`APP/layout.tsx:258`).
`ProfilesNotIncluded` (`CK/profiles-unavailable.tsx:107`) não apareceu em nenhum uso na busca.

### 1.2 Esperas

| Estado | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Editor, jogo, atividade abrindo (`EsperaDaPlataforma`, `CK/faixa/esperas.tsx:216`) | P, cena com Zappy e Ouvir | P | P | P | P, cartão sóbrio com linha de partes | H do Arquiteto | H do Arquiteto |
| Está demorando (8 s) | "Está demorando um pouco.", Tentar de novo e Chamar um adulto | igual à Faísca | Tentar de novo e Voltar | H do Construtor | "Está demorando mais que o normal" | H | H |
| Não abriu (`NaoAbriuNaPlataforma` `:304`) | cena apagada, Zappy dormindo | igual | igual | igual | sóbrio | H | H |
| Retomar a aula (`RetomarNaPlataforma` `:372`) | P | P | P | P | sóbrio | H | H |
| Linha pequena (`Linha` `:187`) | frase, pontinhos, Zappy no "conferindo" | igual | igual | igual | igual | sem Zappy | sem Zappy |
| Esqueleto de página | P `CK/faisca/faisca-esqueleto.tsx:183` | P `CK/explorador/esqueleto.tsx:135` | C, retângulo cinza | C | C | C | C |
| Esqueleto que avisa da demora | tem | tem | **não tem** | **não tem** | **não tem** | **não tem** | **não tem** |
| Esqueleto do ranking (`APP/ranking/loading.tsx`) | C | C | C | C | C | C | C |
| Esqueleto do Clube (`CK/kids-space-skeleton.tsx:20`) | C | C | C | C | C | C | C |
| Selo de guardar (`SeloDeSalvarDaFaixa`, `MS/estados/estados-da-faixa.tsx:132`) | P `CK/faisca/faisca-selo.tsx:113` | C, pílula | C | C | C | C | C |

É a parte mais arrumada da área: um componente, três lugares (`tela`, `parte`, `linha`) e a escadinha de títulos já
escrita (`esperas.tsx:37-42`): Faísca 30/44/48px, Explorador 28/36/44, Construtor 24/30/36, Inventor 20/24/32,
sóbrio 24/28. Sem faixa conhecida, usa a cena do Construtor (`:76-78`).

Observação: os rótulos "Carregando o Pinta…" que aparecem nos `loading.tsx` **não chegam à tela do Kids**. O
`EmbeddedAppLoading` (`MS/creator/embedded-app-loading.tsx:75`) troca tudo pela espera da faixa. O texto só aparece nos
outros apps.

### 1.3 Esperas que ainda são só texto

**Páginas da criança (primeira prioridade)**

| Texto | Onde | Faixas |
| --- | --- | --- |
| Conferindo essa forma de fazer... | `APP/bibliotecas/atividade/[activityId]/activity-sheet.tsx:455` | todas |
| Atualizando seu placar… | `CK/ranking-hub.tsx:97` | todas que usam o ranking comum |
| Buscando os avisos | `CK/explorador/convivio-avisos.tsx:146` | Explorador |
| Saindo… | `CK/user-menu.tsx:251`, `:274`, `CK/profiles-unavailable.tsx:56` | todas |
| Entrando na sala…, Voltando para a partida… | `sala-de-jogo.tsx:389`, `:499` (multiplayer) | sem faixa |
| Buscando o próximo encontro… | `MS/live/live-learner-room.tsx:1011` | só leitor de tela: a criança vê espaço vazio |
| Abrindo a câmera… | `live-learner-room.tsx:2049` | todas |
| Conferindo se está tudo salvo | `school-exit.tsx:122-125` | escola |
| Preparando, Entrando | `school-entry.tsx:157`, `:219` | escola |
| Abrindo a câmera | `badge-camera.tsx:173` | escola |
| Carregando os recados | `school-messages-view.tsx:204` | escola |

**Dentro da aula e do Arquipélago**

| Texto | Onde |
| --- | --- |
| Preparando o ambiente Python… | `MS/arquipelago-challenge-dialog.tsx:464` |
| Abrindo o Estúdio… / Não foi possível abrir o Estúdio. | `MS/arquipelago-challenge-dialog.tsx:507` |
| Preparando o jogo. | `MS/arquipelago-minijogo-player.tsx:171` |
| Texto de criação do Arquipélago | `MS/arquipelago-creation-dialog.tsx:224` |
| Projeto não encontrado. Voltando à lista… | `MS/creator/studio-full-editor.tsx:286` |
| Não consegui carregar seu quarto. | `MS/cosmetics/room/morada-room-builder.tsx:~999` |
| Preparando… (material) | `MS/materials-block.tsx:166` |
| Abrindo o microfone… | `MS/voice-input-button.tsx:178` |
| Carregando… (Ouvir) | `MS/zappy-ouvir-button.tsx:103`, `:128` |
| Abrindo… (cena) | `scene-activity.tsx:1088` |

**Dentro das ferramentas** (só a espera; a janela inteira é de outra área)

| Ferramenta | Textos sem desenho | Onde |
| --- | --- | --- |
| Estúdio | Preparando os blocos Python…, Recuperando os blocos salvos… | `PythonBlocklyEditor.tsx:306`, `:347` |
| Estúdio | aba em branco "Preparando o desenho no Pinta…" | `AssetsPanel.tsx:156-157` |
| Estúdio | Carregando terminal…, Carregando WebContainers... (jargão) | `components/layout/bottomTabs.tsx:50`, `components/terminal/Terminal.tsx:449` |
| Estúdio | Carregando o jogo…, Carregando pré-visualização…, Preparando o jogo | `StudioProjectPlayer.tsx:57`, `LazyPreviewIframe.tsx:11`, `PreviewIframe.tsx:1858-1895` |
| Pinta | Abrindo as peças… e as de `core/copy.ts:224`, `:283`, `:364`, `:418`, `:489`, `:1431` | `ProjectedMapWorkspace.tsx:564` |
| Molda | as de `core/copy.ts:15`, `:720`, `:773`, `:1172`, `:1252`, `:1281`, `:1396`, `:1474`, `:1626` | `SceneWorkspacePanel.tsx:23`, `:46`, `MoldaPreview.tsx:37` |
| Pensa | Abrindo seus quadros…, Abrindo as versões… | `PensaBoardApp.tsx:791`, `FaiscaBoard.tsx:1030` |
| Cenários | "Carregando" com roda girando (`Chegando`) | `oficina/pecas.tsx:50` e quem o usa |

As galerias da Faísca já têm espera desenhada em Pinta, Molda, Pensa e Estúdio (`T.esperando`, por exemplo
`FaiscaDrawingsGallery.tsx:725`). Em todos os textos há "..." e "…" misturados.

**Botão que carrega mais itens:** a palavra durante a espera muda conforme a tela.

| Palavra | Onde |
| --- | --- |
| Carregando… | `recados-client.tsx:217`, `archive-items.tsx:176`, `kids-space-content.tsx:394`, `kids-space-detail.tsx:717`, `recado-thread-client.tsx:239`, `public-portfolio.tsx:102` |
| Buscando | `convivio-clube.tsx:380`, `:696`, `convivio-mural.tsx:344`, `:618`, `convivio-recados.tsx:232`, `:552` |
| continua "Ver mais" | `FaiscaVerMais` |

### 1.4 Não abriu e erro

| Estado | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A página quebrou (`APP/error.tsx`) | P `:43` | P `:54`, com o nome da página | C `:64` "Ops! Algo deu errado" | C | C | C | C |
| Versão antiga aberta | não tem | P `CK/explorador/estados.tsx:126` | não tem | não tem | não tem | não tem | não tem |
| Página não existe (`APP/not-found.tsx`) | C, com Ouvir | P `estados.tsx:84` | C | C | C | C | C |
| Curso não disponível (`APP/cursos/[slug]/not-found.tsx`) | C `:42` | P `:27` | C | C | C | C | C |
| Parte da área fechada (`KidsAccessUnavailable`, `CK/kids-access-unavailable.tsx:20`) | P `:43` | C `:52` | C | C | C | C | C |
| Ferramenta não abriu | C (`kids-studio-unavailable.tsx:16` e irmãs) | P `CK/explorador/ferramenta-fechada.tsx:185` | C | C | C | C | C |
| Pensa não abriu | C, texto próprio `kids-pensa-unavailable.tsx:24` | P | C | C | C | C | C |
| Ajuda não abriu (`CK/help/help-unavailable.tsx:25`) | P | P `ParteNaoVeio` | C | C | C | C | C |
| Um pedaço da página não veio | P `CK/faisca/faisca-estados.tsx:123` | P `EstadoDaLista`, `CK/explorador/convivio-pecas.tsx:467` | C, link sublinhado `CK/home/home-retry.tsx:5` | C | C, link sublinhado `arquiteto-home.tsx:129` | C | C |
| Mural ou Clube não veio | C `CK/kids-space-read-error.tsx:8` | P `CK/explorador/convivio-fechado.tsx:118` | C | C | C | C | C |
| Mais itens não vieram (`FeedStatus`, `kids-space-content.tsx:369`) | C, só texto | P | C | C | C | C | C |
| Placar em pausa (`ranking-hub.tsx:381`) | C | P `CK/explorador/espaco/liga.tsx:411` | C | C | C | C | C |
| "Ainda não liberado.", "Espaço não encontrado." (`kids-space-view-client.tsx:529`, `:535`) | C, **texto cru** | C | C | C | C | C | C |

Fora das faixas (uma tela só): erro geral `global-error.tsx` (estilo próprio dentro do arquivo), página inexistente da
raiz, jogo público que não abriu (`jogar/[id]/error.tsx:32`), certificado (`validar/[id]/page.tsx:153`), resumo da
criança (`resumo/[token]/page.tsx:44`) e o player público (`MS/creator/public-player.tsx:689-~897`, em que a versão
adulta é só texto).

### 1.5 Vazios

| Vazio | Faísca | Explorador | Construtor e Inventor | Arquiteto a Realizador |
| --- | --- | --- | --- | --- |
| Atividades de uma biblioteca (`APP/bibliotecas/[libraryId]/library-activities.tsx`) | P `FaiscaVazio` `:227` | C `KidsEmptyState` `:229` | C | C |
| Para fazer (`CK/para-fazer/para-fazer.tsx:330-350`) | **C, só texto e botão, sem Zappy e sem Ouvir** | P `explorador-pedidos.tsx:357` | C, só texto | C, só texto |
| Uma parte do Para fazer não veio (`:351`) | **C, só uma frase, sem botão** | P, com Zappy e botão | C, só frase | C, só frase |
| Recados (`APP/recados/recados-client.tsx`) | P da faixa: cartão com Zappy 96px, título 30px, sem Ouvir `:66` | P `convivio-recados.tsx:207` | igual à Faísca, outra frase | C `KidsEmptyState` `:88` |
| Ajuda e coleção de ajuda | C `como-fazer/page.tsx:225`, `colecao/[slug]/page.tsx:70` | P `espaco/ajuda.tsx` | C | C |
| Oficinas | C `oficinas/page.tsx:32`, `:68` | P `espaco/oficinas.tsx:47`, `:62` | C | C |
| Ranking | C `ranking-hub.tsx:202`, `:425` | P `espaco/liga.tsx:304`, `:447` | C | C |
| Mural | C, Zappy animado 80px e frase, sem botão `kids-space-content.tsx:632` | P `convivio-mural.tsx:252` | C | C |
| Trilha | P `faisca-trilha.tsx:308` | P `trilhas/[id]/page.tsx:179` | C | C |
| Acervo, certificados, conquistas, dias seguidos | não confirmado | P `espaco/acervo.tsx:137`, `certificados.tsx:75`, `conquistas.tsx:74`, `dias-seguidos.tsx:88` | não confirmado | não confirmado |

São seis desenhos: círculo amarelo com ícone (`CK/kids-empty-state.tsx:25`, sem Ouvir), Zappy sem cartão da Faísca
(`faisca-estados.tsx:158`), cartão de duas colunas do Explorador (`CK/explorador/pagina.tsx:367`), cartão baixo dos
Recados, cartão só de texto do Para fazer e o vazio do Mural.

### 1.6 Bloqueios

| Bloqueio | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ferramenta fora do acesso | C `CK/kids-locked-product.tsx:68` | P `ferramenta-fechada.tsx:116` | C | C | C | C | C |
| Bloco fechado em Criar | P, abre "Chame um adulto" | P `explorador/criar.tsx` | C | C | C | C | C |
| Ferramenta de outra faixa | C `kids-band-locked-tool.tsx:43` | P `:144` | C | C | C | C | C |
| Estúdio sem blocos | C `kids-studio-without-tools` | P `:213` | C | C | C | C | C |
| Mural fechado | C `kids-locked-mural.tsx:15` | P `convivio-fechado.tsx:58` | C | C | C | C | C |
| Clube fechado | C `kids-locked-clube.tsx:15` | P `:75` | C | C | C | C | C |
| Clube desligado pela família | C `kids-clube-off.tsx:13` | P `:96` | C | C | C | C | C |
| Aula trancada | C `kids-locked-lesson.tsx:55` | P `:12` | C | C | P `arquiteto-curso.tsx:218` | **C infantil** | **C infantil** |
| Aviso dentro da ferramenta (`help-tool-notice.tsx:19`) | C, 14px | C | C | C | C | C | C |

A tela comum do bloqueio lê uma lista com emoji, texto de 15px e um link para fora, "Ver com o meu responsável"
(`kids-locked-product.tsx:113`). Na Faísca isso contradiz o próprio Criar, que chama um adulto.

### 1.7 Tempo de uso, internet, sessão

| Estado | Explorador | As outras seis |
| --- | --- | --- |
| Faltam X minutos | P, cartão com Zappy, Ouvir e "Certo" (`CK/explorador/tempo.tsx:20`) | C, aviso de canto de 15 s que some sozinho, sem voz (`CK/usage-guard.tsx:103-108`), **inclusive na Faísca, que não lê** |
| O tempo de hoje acabou | P, tela #121a30, Zappy 320px, de onde continua, "Tchau, até amanhã!" (`tempo.tsx:55`) | C, cartão pequeno, Zappy 112px, texto 15px, sem voz e sem botão (`usage-guard.tsx:284-300`) |
| Sem internet | P, faixa amarela (`estados.tsx:161`, montada em `platform-frame.tsx:47`) | **não tem** |
| O perfil mudou em outra aba | P, janela (`estados.tsx:191`) | C, `Dialog` só texto (`CK/session-boundary.tsx:11`) |
| Sessão encerrada | não tem tela própria | não tem tela própria |
| Fora do horário | **não existe no Kids** | não existe |
| Manutenção | **não existe no Kids** | não existe |
| Perfil sem faixa | cai no visual comum, sem recado | idem |

Sessão encerrada: um 401 dispara o mesmo aviso de troca de perfil (`packages/member-shell/src/lib/session-fetch.ts:77-84`),
então a criança lê "O perfil mudou em outra aba" quando a sessão só acabou.

### 1.8 Festas

| Festa | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Aula concluída | P `faisca-aula.tsx:165` | P `explorador-aula.tsx:456` | H do Explorador, sem Ouvir | H, sem Ouvir | P `arquiteto-aula.tsx:89` | **C infantil** `MS/lesson-ui/celebration.tsx:40` | **C infantil** |
| Curso concluído | não tem festa própria | P `momentos.tsx:428` | não tem | não tem | não tem | não tem | não tem |
| Faixa nova e aniversário | não se aplica (é a primeira) | P `momentos.tsx:193` | C `track-celebrations.tsx:178` | C | C | C | C |
| Trilha completa | C `:261` | P `:278` | C | C | C | C | C |
| Foi além | C `:351`, âmbar | P `:324`, roxo | C | C | C | C | C |
| Ferramenta nova | C `tools-celebration.tsx:37` | P `:367` | C | C | C | C | C |
| Conquista | não tem janela | P `:541` | não tem | não tem | não tem | não tem | não tem |
| Baú da unidade aberto | C `chest-reward.tsx:19` | P, no mesmo arquivo | C | C | C | C | P sóbrio `track-chest.tsx:469` |
| Baú fechado que diz o que falta | não tem | P `track-chest.tsx:199-248` | não tem | não tem | não tem | não tem | não tem |
| Baú que não abriu | recado ao lado | P, janela | recado ao lado | recado ao lado | aviso de canto | aviso de canto | aviso de canto |
| Jogo no Mural (`MS/lesson-ui/mural-celebration.tsx:16`) | C | C | C | C | C | C | C |
| Avaliar o curso | C, 5 passos `course-rating-flow.tsx:292` | P `avaliar-curso-explorador.tsx:44` | C | C | C | C | C |
| Oficina concluída (`live-room-client.tsx:195`) | aviso | aviso | aviso | aviso | aviso | aviso | aviso |

A missão do dia aparece em "Seu dia" (`CK/home/seu-dia.tsx`) sem botão de resgatar, então não há festa nem janela de
missão no ar. O baú do curso também saiu da tela; o que existe hoje é o baú da unidade, na trilha.

Nas festas comuns, o selo, a medalha e o troféu ganhos aparecem como **letras dentro de um círculo de 48px**
(`Gain`, `track-celebrations.tsx:151-175`), sem o desenho deles.

### 1.9 Apoios, preferências, adulto e avisos

| Tela | Faísca | Explorador | Construtor a Realizador |
| --- | --- | --- | --- |
| Apoios da página (`CK/apoios-da-pagina.tsx:19`) | C, painel suspenso | P, janela "Para ficar mais fácil" com Ouvir (`:46-128`) | C, painel |
| Do seu jeito | C `platform-preferences.tsx:18`, com parágrafo de adulto sobre ranking `:140-143` | P "Do meu jeito" `espaco/do-meu-jeito.tsx:18` | C; Arquiteto em diante ganha a liga |
| Chamar um adulto | P `faisca/chame-um-adulto.tsx:17` | P `convivio-pecas.tsx:173`, tela rosa; e `ferramenta-fechada.tsx:58`, outra | não tem |
| Aviso de que a família vê (`family-watch-notice.tsx:18`) | P, faixa menta com Ouvir | C, cartão | C |
| Menu do avatar (`CK/user-menu.tsx:60`) | **C, lista de 14px** | P `:412`, linhas de 64px | C |
| Esquecer este aparelho? | C, `Dialog` `:373` | P, janela com Ouvir `:227` | C |
| Não conseguiu sair | C, aviso de canto `:124` | P, janela `:258` | C |
| Novidades da plataforma (`platform-renovation-notice.tsx:23`) | C, só texto `:60-89` | P `:121` | C |
| Etapa da trilha (`band-tracks/trail-step.tsx:~145-252`) | igual | igual (muda o texto) | igual |
| Combinados do Clube (`clube-combinados.tsx:45`, `:91`) | C | P no convívio | C |
| Algo incomodou | C `kids-space-content.tsx:336` | P `convivio-incomodo.tsx` | C |
| Mostrar no Mural | C `mural-mostrar-faixas.tsx:174` | P `mural-mostrar.tsx` | C |
| Editar perfil | C `APP/perfil/profile-client.tsx:126` | P `espaco/mudar-nome.tsx:195` | C |
| Confirmações dentro da aula (enviar, trazer de volta, recomeçar) | C `studio-block.tsx:1808-2003`, `molda-block.tsx:890-942`, `pinta-block.tsx:760-785`, `pensa-block.tsx:420` | C, com "Agora não" em parte | C |
| Avisos de canto (`K/components/providers.tsx:26`) | C | C, menos usados | C |
| Convite 25+ (`age-continuation-notice.tsx:6`) | não tem | não tem | só o Realizador |

O aviso de canto é um só para as sete: alto à direita, cor cheia, some sozinho, sem voz. São 37 chamadas em
17 arquivos.

---

## 2. O que está diferente sem motivo

| Função | Quantos | Quais, com medida e cor |
| --- | --- | --- |
| **Tentar de novo** | 6 cores ou formas, 2 textos, 2 ícones | azul 58 a 84px (`esqueleto.tsx:29`, Faísca); **amarelo** (`parte-nao-veio.tsx:37`, `acervo.tsx:132`, `liga.tsx:419`, `certificados.tsx:62`); **rosa** (`convivio-fechado.tsx:144`, `convivio-mural.tsx:328`, `convivio-recados.tsx:200`, `:519`, `convivio-clube.tsx:308`, `convivio-avisos.tsx:157`); branco (`explorador/criar.tsx:261`, `student-entry.tsx:359`); gradiente 44px (comum); link sublinhado (`home-retry.tsx:5`). Só dentro do Explorador há quatro. Texto "Tentar de novo" ou "Tentar novamente" (cerca de 20 arquivos). Ícone `RefreshCw` ou `RotateCw`, e às vezes nenhum |
| **Recado de página (erro, bloqueio, 404)** | 5 | `FaiscaNaoAbriu` sem cartão, título 36/48; `NaoAbriuNaPlataforma` com cena; `ExploradorRecado` cartão de duas colunas, Zappy 160/288, título 30/42; `KidsRecado` cartão de 576px, raio 32, Zappy 96, título 28 a 36, texto 17, sem Ouvir; `global-error` com estilo no arquivo |
| **Pedaço que não veio** | 7 | `FaiscaPedacoNaoVeio`; `EstadoDaLista`; `ErroDaPeca` (faixa rosa #fde7f0); `KidsSpaceReadError` (texto e pílula 44px); `FeedStatus` (só texto); `HomeRetry` (link); `Unavailable` do ranking |
| **Vazio** | 6 | ver 1.5 |
| **Janela** | 11 | `Dialog` comum (512px, raio 12, título 18px, X de 16px, fundo preto 40% com desfoque); o mesmo `Dialog` retocado só no Explorador (`K/app/explorador-aula.css:64-97`); `JanelaDoExplorador` (736px, raio 28, degrau 6px #16213d, Fechar 52px); `JanelaConvivio` (800px, raio 32, degrau 8px #0f1a33, Fechar 48px); `JanelaNoMeio` (608px); `ChameUmAdulto` (736px, raio 32); `trilha-modal`; `CelebrationCard` (672px); cartões de festa de 384 a 448px; `JanelaDaSala` do multiplayer (540px, raio 24); cartão da escola |
| **Fechar** | 4 na área | X 16px (comum); quadrado 52px raio 16 (`janela.tsx:77`); quadrado 48px #eff3f9 (convívio); redondo 44px (`trail-step`); e a palavra "Fechar" em 14px sem área de toque (`mural-celebration.tsx:112`) |
| **Festa** | 5 | tela inteira colorida, título 40/62, um botão amarelo (Explorador); tela branca (Faísca); cartão no meio com fundo preto 60% (comum); cartão pequeno de 384 a 448px (baú, ferramenta nova, mural, aula); cartão sóbrio (Realizador, Arquiteto) |
| **Cor do botão final da festa** | 4 | amarelo (Explorador), cor da página (Faísca), verde `aq-botao--verde` (Arquiteto), gradiente (comum), #0e7c86 (Realizador) |
| **Chamar um adulto** | 3 telas, 5 textos | janela com Zappy (`chame-um-adulto.tsx:17`, ícone `Users`); tela rosa #c8246f (`convivio-pecas.tsx:199`, ícone `HandHeart`); terceira em `ferramenta-fechada.tsx:58`. Textos: Chame um adulto, Chamar um adulto, Mostrar para um adulto, Chamar um adulto agora, Ver com o meu responsável |
| **Nome dos apoios** | 4 | Apoios, Para ficar mais fácil, Do seu jeito, Do meu jeito |
| **Nome da área do adulto** | 2 | "Área dos pais" (`user-menu.tsx:332`) e "Área da família" (`:476`) |
| **Página da criança** | 2 | "Meu perfil" (`user-menu.tsx:318`) e "Meu espaço" (`:462`) |
| **Dizer não** | 4 | Cancelar, Agora não, Voltar, Não precisa mais |
| **Apagar** | 4 janelas, 4 verbos | uma por ferramenta: `studio/src/ui-internal/ConfirmDialog.tsx`, `pinta/src/components/ui/Dialog.tsx:160-185`, `molda/src/components/gallery/ConfirmDialog.tsx`, `pensa/src/components/ConfirmDialog.tsx:53-81`. Verbos: Apagar, Excluir (`AssetsPanel.tsx:1309`), Remover (`PythonExtensionsPanel.tsx:236`), Tirar daqui |
| **Voltar na área** | 4 | `CreatorBackButton` pílula ou círculo 44px; `VoltarPara` quadrado branco 52px (`pagina.tsx:158`); texto claro 48px no pé da entrada (`porta.tsx:113`); botão contornado das esperas sóbrias |
| **Botão ocupado** | 3 | a palavra muda com reticências, a palavra muda sem reticências, ou só fica desligado |
| **Zappy** | 2 desenhos | parado (de frente) e animado (cabeça inclinada, outra proporção). Os dois são flat; ver a seção 7 |

---

## 3. O que muda de propósito e onde a escadinha quebra

### De propósito, e deve continuar
- Tamanho de toque, raio, relevo e contorno por faixa. A tabela já existe em `K/app/faixa-tokens.css:22-97`:

| | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Toque | 68px | 58 | 52 | 50 | 44 | 44 | 40 |
| Toque grande | 84 | 70 | 62 | 58 | 52 | 48 | 44 |
| Ladrilho | 52 | 44 | 38 | 36 | 32 | 28 | 24 |
| Raio | 22 | 18 | 16 | 15 | 14 | 12 | 10 |
| Relevo | 5 | 5 | 4 | 4 | 4 | 2 | 0 |
| Contorno | 2 | 2 | 2 | 2 | 1,5 | 1 | 1 |

- Ouvir sempre à mão em Faísca, Explorador, Construtor e Inventor. Do Arquiteto em diante a espera não mostra.
- Chamar um adulto em Faísca e Explorador. Do Construtor em diante a segunda saída vira "Voltar".
- Cena com Zappy até o Inventor, cartão sóbrio com linha de partes do Arquiteto em diante.
- Sem mascote nas páginas do Realizador (`K/app/realizador.css:149-154`).

### Onde quebra (baque)
1. **Explorador para Construtor, o maior.** Perde de uma vez: recado grande, janela própria, festa de tela inteira,
   aviso de tempo, sem internet, menu do avatar, novidades e esqueleto com cor. A tela volta ao desenho de
   sistema, e na aula trancada o Construtor tem menos desenho que o Arquiteto.
2. **Faísca para Explorador, ao contrário.** O Explorador é mais desenhado que a Faísca em baú, trilha completa,
   ferramenta nova, tempo de uso, ferramenta fechada, aula trancada, menu do avatar e vazios. Quem não lê recebe a
   versão com mais texto pequeno.
3. **Arquiteto para Visionário.** O Arquiteto tem festa de aula e aula trancada próprias; Visionário e Realizador caem
   nas versões infantis: cartão pequeno com confete e Zappy animado no fim da aula, Zappy dormindo na aula trancada.
4. **Realizador por dentro.** O baú é sóbrio, mas trilha completa, faixa nova, ferramenta nova e fim de aula são as
   festas infantis. O Zappy animado não leva `data-zappy` e as festas ficam fora do `main`, então a regra que esconde o
   mascote não os alcança.
5. **"Costuma funcionar na segunda. 😊"** (`APP/error.tsx:64`) vale do Construtor até 18 anos ou mais.

---

## 4. Padrão sugerido

Tudo parte de peça que já existe. A regra geral: **um componente por função, com o tamanho vindo de
`faixa-tokens.css`, e dois tons**: o tom com cena (Faísca, Explorador, Construtor, Inventor) e o tom sóbrio (Arquiteto,
Visionário, Realizador). É exatamente como a espera já funciona.

| Função | Desenho que vale em todas | O que varia por faixa |
| --- | --- | --- |
| Espera | `EsperaDaPlataforma` e `CartaoDeEspera`, como estão | nada a mudar; só levar aos textos da seção 1.3 |
| Espera pequena | `Linha` (`esperas.tsx:187`) | Zappy só até o Arquiteto |
| Esqueleto de página | `ExploradorEsqueleto` como base, com o aviso de demora | cor do osso e raio pelos tokens |
| Não abriu, 404, bloqueio, vazio de página | `ExploradorRecado` (`pagina.tsx:367`) | título e Zappy na escala das esperas; sóbrio usa o cartão do Arquiteto |
| Pedaço que não veio ou está vazio | `EstadoDaLista` (`convivio-pecas.tsx:467`) | tamanho; sem Ouvir no tom sóbrio |
| Tentar de novo | botão **azul** com `RefreshCw`, texto "Tentar de novo" | só a altura |
| Janela e confirmação | `JanelaDoExplorador` (`janela.tsx:15`) | raio, degrau, título; sem degrau no Realizador |
| Fechar | quadrado do tamanho do toque, X de traço 3, canto direito | altura e raio pelos tokens |
| Festa grande | `FestaDoExplorador` (`momentos.tsx:63`) | título; no tom sóbrio, o cartão de `ArquitetoAulaConcluida` |
| Fim da aula | `ExploradorAulaConcluida` até o Inventor; `ArquitetoAulaConcluida` do Arquiteto ao Realizador | a Faísca mantém a dela (três estrelas) |
| Baú | janela do Explorador (`chest-reward.tsx`) até o Inventor; `SoberReward` do Arquiteto em diante | tamanho |
| Baú fechado que diz o que falta | o do Explorador, em todas | texto |
| Aviso de tempo e tempo acabou | `TempoAvisoDoExplorador` e `TempoAcabouDoExplorador` | "Tchau, até amanhã!" vira "Sair" no tom sóbrio |
| Sem internet | `SemInternetDoExplorador` | Ouvir só até o Inventor |
| Sessão mudou, sessão encerrada | `PerfilMudouDoExplorador` e o mesmo desenho com texto certo: "Entre de novo para continuar." | texto |
| Chamar um adulto | uma tela só, a de `TelaDoAdulto` (tela cheia, dá para ver de longe) | Faísca e Explorador têm sempre; Construtor em diante só no bloqueio, com "Mostrar para um adulto" |
| Apoios | janela do Explorador na Faísca e no Explorador; painel nas outras. Mesmo ícone e mesmas quatro opções | recipiente e altura |
| Menu do avatar | `MenuDoExplorador` (`user-menu.tsx:412`) | altura da linha: 68, 64, 56, 52, 44, 44, 40 (sugestão) |
| Entrada | `PortaDoKids` em todo o caminho, com `/login` dentro dela | uma só |
| Aviso de canto | só para sucesso curto. Falha e pedido de ação ficam dentro da tela | na Faísca não usar |
| Apagar | janela única com o desenho da coisa, verbo "Apagar", botão de não "Agora não" | Faísca e Explorador: vai para a caixa de 30 dias |

Escala do título de recado e de janela (celular / tablet / computador), tirada da espera: Faísca 30/44/48, Explorador
28/36/44, Construtor 24/30/36, Inventor 20/24/32, Arquiteto em diante 24/28.

Nomes únicos sugeridos: "Tentar de novo"; "Ver mais", que vira "Buscando" com pontinhos enquanto espera; "Agora não";
"Chamar um adulto"; "Apoios" para o botão e a janela; "Área da família"; "Apagar".

---

## 5. Lista de pranchas

### Comuns, uma vez só (sem faixa)
1. Quem vai entrar? (redesenho no fundo escuro)
2. Quem vai criar hoje? (com e sem prazo acabando, com perfil que pede código)
3. Código; código errado
4. Número secreto; número errado; muitas tentativas
5. Preciso de ajuda para entrar
6. Entrando (botão ocupado e cartão ocupado)
7. Perfis não vieram
8. Erro geral, página que não existe fora do login, jogo público que não abriu
9. Tablet da escola: crachá, É você?, saída, "Você ainda está aí?" (se a escola entrar no padrão)

### Folha de componentes, com as sete faixas lado a lado
1. Espera: tela, parte, linha, demorando, não abriu
2. Esqueleto de página
3. Recado de página
4. Recado de pedaço
5. Janela e confirmação
6. Botões de estado: tentar de novo, ver mais, ocupado, desligado
7. Selo de guardar
8. Avisos: canto, faixa de internet, tempo acabando
9. Balão do Zappy com bico inteiro

### Telas por faixa

| Prancha | Faísca | Explorador | Construtor | Inventor | Arquiteto | Visionário | Realizador |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Página quebrou; versão nova; 404 | nova | existe, ajustar cor | nova | nova | nova | nova | nova |
| Ferramenta fora do acesso; de outra faixa | nova | existe | nova | nova | nova | nova | nova |
| Mural e Clube fechados e desligados | nova | existe | nova | nova | nova | nova | nova |
| Aula trancada | nova | existe | nova | nova | existe | nova | nova |
| Vazios (atividades da biblioteca, para fazer, ajuda, oficinas, ranking, recados, mural, acervo) | faltam para fazer, ajuda, oficinas, ranking, mural | falta atividades da biblioteca | falta tudo menos recados | falta tudo menos recados | nova | nova | nova |
| Tempo acabando e tempo acabou | nova | existe | nova | nova | nova | nova | nova |
| Sem internet; perfil mudou; sessão encerrada | nova | existe, falta encerrada | nova | nova | nova | nova | nova |
| Fim da aula | existe | existe | ajustar Ouvir | ajustar Ouvir | existe | nova | nova |
| Faixa nova e aniversário | não tem | existe | nova | nova | nova | nova | nova |
| Trilha completa; foi além; ferramenta nova; curso feito | nova | existe | nova | nova | nova | nova | nova |
| Baú: fechado, abrindo, aberto, não abriu | nova | existe | nova | nova | nova | nova | aberto existe |
| Jogo no Mural; avaliar o curso | nova | falta o Mural | nova | nova | nova | nova | nova |
| Apoios; do seu jeito | nova | existe | existe, conferir | existe, conferir | existe, conferir | existe, conferir | existe, conferir |
| Chamar um adulto | existe | unificar três | não tem | não tem | não tem | não tem | não tem |
| Menu do avatar; esquecer aparelho; não saiu | nova | existe | nova | nova | nova | nova | nova |
| Novidades | nova | existe | nova | nova | nova | nova | nova |
| Enviar, trazer de volta, recomeçar, apagar | nova | nova | nova | nova | nova | nova | nova |

Cada prancha precisa do celular e do tablet: a cena da espera, o recado de duas colunas e a festa mudam de coluna
abaixo de 768px.

---

## 6. Fichas para o design system

Valem para todas as fichas, salvo quando a ficha diz outra coisa:
- **Foco:** contorno de 4px na cor da tinta, afastado 4px (é o dos botões em `UI/styles/faixa-faisca.css:228-296`).
- **Apertado:** desce o tamanho do relevo e perde o degrau. No Realizador, sem relevo, só escurece.
- **Desligado:** opacidade 50%, sem apertar.
- **Carregando:** a largura do botão não muda; o texto troca pela palavra da ação e entram os pontinhos.
- **"Botões maiores"** sobe um degrau da tabela (`faixa-tokens.css:102`).
- **"Menos movimento"** desliga confete, cena animada e pontinhos.

### 6.1 Espera
- **Função:** dizer que algo está abrindo e o que é.
- **Usar:** editor, jogo, atividade, parte da página. **Não usar:** para página inteira com forma conhecida (esqueleto)
  nem dentro de botão.
- **Partes:** cena ou figura, frase, pontinhos, Ouvir, detalhe, saídas quando demora.
- **Tamanhos:** `tela`, `parte`, `linha`. Cartão de 940px com cena, 760px no sóbrio.
- **Estados:** some se abrir em 400 ms; esperando; demorando aos 8 s; não abriu.
- **Texto:** `FRASE_DA_ESPERA` (`MS/estados/estados-da-faixa.tsx:28-41`).
- **Acessibilidade:** `role="status"` e `aria-busy`; falha com `role="alert"`.
- **Base:** `CK/faixa/esperas.tsx`, `CK/faixa/cenas-de-espera.tsx`, `MS/estados/cartao-de-espera.tsx`.
- **Substitui:** todos os textos da seção 1.3; `KidsSpaceSkeleton` e o `loading.tsx` do ranking passam ao esqueleto.
- **Faixas:** Faísca, Explorador: Chamar um adulto na demora. Construtor, Inventor: Voltar. Arquiteto a Realizador:
  cartão sóbrio.

### 6.2 Esqueleto de página
- **Função:** guardar o lugar da página que está chegando.
- **Usar:** nos `loading.tsx`. **Não usar:** em editor ou jogo.
- **Partes:** título real quando já se sabe, blocos, aviso de demora.
- **Estados:** esperando; demorando, com Tentar de novo.
- **Acessibilidade:** um texto só para o leitor de tela, "Abrindo a página"; blocos escondidos dele.
- **Base:** `CK/explorador/esqueleto.tsx:135`, escolhido por `CK/faisca/faisca-esqueleto.tsx:220`.
- **Substitui:** o `Skeleton` cinza nas páginas do Kids e `CK/kids-space-skeleton.tsx`.
- **Faixas:** Faísca osso #e3e9f3; Explorador #d5deeb; as demais iguais ao Explorador, com o raio da faixa.

### 6.3 Recado de página
- **Função:** ocupar a página quando não há o que mostrar: não abriu, não existe, está fechado, está vazio.
- **Usar:** no máximo um por página, no lugar do conteúdo. **Não usar:** se o resto da página funciona (usar 6.4).
- **Partes:** arte (Zappy, capa ou desenho próprio), selo pequeno opcional, título, Ouvir, uma frase, até dois botões.
- **Tamanhos:** duas colunas acima de 768px, uma abaixo; Zappy 160 a 288px no Explorador.
- **Texto:** diz o que houve, diz que o que a criança fez está guardado, e dá a saída. Sem "erro", "falha" nem culpa.
- **Pose do Zappy:** pensando = não abriu; dormindo = fechado; falando = vazio ou convite.
- **Acessibilidade:** `h1` quando é a página toda; `role="alert"` só quando a falha acontece com a pessoa na tela.
- **Base:** `ExploradorRecado`, `CK/explorador/pagina.tsx:367`.
- **Substitui:** `kids-recado.tsx`, `kids-empty-state.tsx`, `kids-locked-*.tsx`, `kids-*-unavailable.tsx`,
  `kids-access-unavailable.tsx`, `kids-clube-off.tsx`, `kids-band-locked-tool.tsx`, `help-unavailable.tsx`,
  `FaiscaNaoAbriu`, `FaiscaVazio`, `ArquitetoAulaTrancada`.
- **Faixas:** Faísca: uma coluna, frase curta, botão grande. Explorador: como está. Construtor, Inventor: igual, na
  escala da faixa. Arquiteto, Visionário: cartão de 760px, figura de 84px, sem Ouvir. Realizador: sem Zappy, só o
  ladrilho com ícone, e sem deixar a caixa da arte vazia.

### 6.4 Recado de pedaço
- **Função:** avisar dentro da lista ou do cartão que aquela parte não veio ou está vazia.
- **Partes:** Zappy de 80 a 128px, título, frase, um botão.
- **Base:** `EstadoDaLista`, `CK/explorador/convivio-pecas.tsx:467`.
- **Substitui:** `FaiscaPedacoNaoVeio`, `kids-space-read-error.tsx`, `FeedStatus`, `home-retry.tsx`, `ErroDaPeca`,
  `Unavailable` do ranking, os textos crus de `kids-space-view-client.tsx:529` e `:535`.
- **Acessibilidade:** `role="status"`.
- **Faixas:** tamanho pelos tokens; sem Ouvir do Arquiteto em diante; sem Zappy no Realizador.

### 6.5 Janela (e confirmação)
- **Função:** pedir uma decisão ou mostrar algo sem sair da página.
- **Usar:** confirmar, escolher, ler um recado curto. **Não usar:** para sucesso simples nem para festa.
- **Partes:** arte opcional, título, frase, Ouvir, Fechar, conteúdo, até dois botões.
- **Tamanhos:** 736px; confirmação simples 608px (`JanelaNoMeio`). No celular os botões ocupam a largura.
- **Ordem dos botões:** primeiro o que a pessoa veio fazer, depois "Agora não". Apagar nunca é o amarelo.
- **Acessibilidade:** `<dialog>` de verdade, foco preso, Esc fecha, foco volta a quem abriu; falha com `role="alert"`.
- **Base:** `CK/explorador/janela.tsx:15`. Para servir às ferramentas precisa morar no `packages/ui`.
- **Substitui:** `Dialog` comum no Kids, `JanelaConvivio`, `JanelaDaSala`, `trilha-modal`, as quatro janelas de apagar.
- **Faixas:** raio, degrau, título e Fechar pelos tokens. Ouvir até o Inventor.

### 6.6 Festa
- **Função:** comemorar algo raro: faixa nova, trilha completa, foi além, ferramenta nova, curso feito.
- **Não usar:** para missão ou presença do dia (aviso curto).
- **Partes:** arte grande, título, frase, o que entrou (com o desenho do selo, nunca letras), um botão amarelo, no máximo
  um branco, Ouvir, Fechar.
- **Cores já em uso:** aniversário #c8246f, faixa e foi além #6d3bf5, trilha #0b7a54, ferramenta #0c7285, curso #1b5cf3.
  Todas passam de 5 para 1 com letra branca.
- **Arte:** `public/ilustra/vitoria.webp` (Dedé, Debinha e Zappy em flat 2D), já usada em `momentos.tsx:211` e `:300`.
- **Acessibilidade:** `role="dialog"`, som e confete respeitam "Menos movimento", não fecha sozinha.
- **Base:** `CK/explorador/momentos.tsx:63`.
- **Substitui:** `track-celebrations.tsx`, `tools-celebration.tsx`, `mural-celebration.tsx`, `celebration.tsx`.
- **Faixas:** Faísca: frase mais curta e botão de 84px. Explorador a Inventor: escala da faixa. Arquiteto e Visionário:
  cartão de 760px sem tela colorida. Realizador: igual, sem Zappy e sem confete (ver dúvida 2).

### 6.7 Fim da aula
- **Partes:** título, o que você fez, ganhos (XP, dias, liga conforme a faixa), Ver meu jogo, Próxima aula.
- **Bases:** `faisca-aula.tsx:165`, `explorador-aula.tsx:456`, `arquiteto-aula.tsx:89`.
- **Substitui:** `MS/lesson-ui/celebration.tsx` dentro do Kids.
- **Faixas:** Faísca própria; Explorador, Construtor, Inventor iguais, com Ouvir nas três; Arquiteto, Visionário e
  Realizador usam a do Arquiteto, com o raio e o relevo da faixa.

### 6.8 Baú
- **Estados:** fechado (diz o que falta), pronto para abrir, abrindo, aberto, não abriu.
- **Partes:** baú, prêmio, frase, um botão.
- **Base:** `CK/band-tracks/track-chest.tsx`, `CK/chest-reward.tsx`.
- **Substitui:** o aviso de canto quando não abre (`track-chest.tsx:155`).
- **Faixas:** até o Inventor, a janela do Explorador; do Arquiteto em diante, `SoberReward` (`:469`).

### 6.9 Avisos
- **Aviso curto de canto:** só sucesso, até 6 palavras, sem emoji, sem ação. Precisa de estilo por faixa em
  `K/components/providers.tsx:26`. Não usar na Faísca.
- **Aviso que fica:** cartão com Zappy, frase, Ouvir e "Certo". Base `CK/explorador/tempo.tsx:20`.
- **Faixa de estado:** sem internet. Base `CK/explorador/estados.tsx:161`; some sozinha quando a internet volta.
- **Tela que fecha o dia:** base `CK/explorador/tempo.tsx:55`, `role="alertdialog"`, Esc não fecha.

### 6.10 Chamar um adulto
- **Função:** a criança vira a tela para o adulto. **Usar:** bloqueio, código, compra, algo incomodou.
- **Partes:** título grande legível de longe, Zappy, "Um adulto está aqui", "Não precisa mais".
- **Base:** `TelaDoAdulto`, `CK/explorador/convivio-pecas.tsx:199`.
- **Substitui:** `faisca/chame-um-adulto.tsx`, `MostrarParaUmAdulto` e o link externo de `kids-locked-product.tsx:113`.
- **Faixas:** Faísca e Explorador iguais; Construtor e Inventor só no bloqueio; Arquiteto em diante não tem.

### 6.11 Porta (entrada)
- **Partes:** logo, cartão branco de 760px (raio 34, degrau 8px #0a1020), topo com Zappy e Ouvir, conteúdo, pé.
- **Base:** `CK/entrada/porta.tsx`, `casas.tsx`, `ajuda.tsx`.
- **Substitui:** `auth-split-shell.tsx` e `auth-card.ts` na tela `/login`; candidatos: telas da escola.
- **Faixas:** uma só, com os tamanhos do Explorador, porque todas passam por ela.

### 6.12 Apoios
- **Opções:** Botões maiores, Menos movimento, Palavras junto aos ícones, Botão para ouvir (`APOIOS_DO_MENU`,
  `UI/components/ui/apoios-menu.tsx:28`).
- **Base:** `UI/components/ui/apoios-menu.tsx:65` e a janela em `CK/apoios-da-pagina.tsx:46-128`.
- **Ajustar:** um ícone só (hoje `Accessibility` e `SlidersHorizontal`), um nome só.
- **Faixas:** Faísca e Explorador em janela, com Ouvir; as demais em painel.

### 6.13 Selo de guardar
- **Estados:** Guardando, Guardado, Guardado aqui, Não guardou agora, Esta tela precisa atualizar.
- **Base:** `CK/faisca/faisca-selo.tsx:113` e a pílula comum de `MS/estados/estados-da-faixa.tsx:132`.
- **Faixas:** Faísca com desenho e palavra; as demais a pílula, na altura da faixa.

---

## 7. Defeitos de acabamento

### 7.1 Os cinco tipos que a Helena apontou

| Tipo | Na minha área | Correção |
| --- | --- | --- |
| Ícone de traço com preenchimento | **Nenhum `Check`, `X`, seta, cadeado ou presente preenchido encontrado** (busca em `K/` e `MS/lesson-ui`). Ficam cheios de propósito `Play`, estrela, chama e raio. Há uma mistura: a chama só enche quando a sequência aumenta (`MS/lesson-ui/celebration.tsx:170`) | regra escrita: só enchem Play, Pause, estrela, coração, chama e raio; o resto é sempre traço |
| Zappy 3D | **Nenhum arquivo 3D na minha área em `82f415fbe8`.** Ver 7.2 | ver 7.2 |
| Bico solto | A peça comum `.fx-balao::before` (`UI/styles/faixa-faisca.css:214-225`) é um quadrado girado com a borda, mas **sem o degrau de 5px** que o balão tem. Outra ponta, com borda e sem degrau, em `MS/dialogue-block.tsx:~184`, num balão também sem degrau: ali está coerente. Entrada, esperas e festas não usam balão | desenhar balão e bico numa forma só, em `faixa-faisca.css`, e fazer os outros usarem essa peça |
| Voz antiga | Não encontrada na área. `public/zappy/assista-ao-video-v1.mp3` é de 08/10: **voz não conferida** | ouvir o arquivo |
| Criança genérica | Nenhuma. Também não há "Vivi" nem "Bia" em `K/` e `UI/` | nada |

### 7.2 Correção ao registro do Zappy 3D
`DEFEITOS-APONTADOS.md` diz que os jogos carregam `/zappy/*.webp`, "o desenho antigo". Abri os arquivos: isso valia até
hoje de manhã. O commit `90fd55bc7e`, de 24/12 às 09:14, trocou esses mesmos arquivos pelo flat 2D e já está na
`origin/staging` (referência local). Como o nome do arquivo não mudou e a pasta `/zappy` fica guardada no navegador por
um dia (`packages/community-kids/next.config.ts:313-314`), quem abriu antes pode continuar vendo o 3D. **É a explicação
provável, não confirmada.** O caminho no código (`computacao/tela.ts:66`) está certo. Correção: pôr versão no nome dos
arquivos, como a pasta `/edisvg` já faz, e conferir com o cache limpo.

Fica um segundo problema: **o Zappy parado e o animado são dois desenhos**. O parado olha de frente; o animado tem a
cabeça inclinada e outra proporção. O próprio código admite (`MS/lesson-ui/mascot.tsx`, comentário de `ZAPPY_SRC`). O
animado aparece em `chest-reward.tsx:54`, `momentos.tsx:387`, `tools-celebration.tsx:70`, `kids-space-content.tsx:634`,
`celebration.tsx:78`, `mural-celebration.tsx:62`, `course-rating-flow.tsx:349`, `avaliar-curso-explorador.tsx:78`,
`lesson-player-client.tsx:441` e `live-room-client.tsx:239`; o parado, no resto.

### 7.3 Outros defeitos vistos no código

| Defeito | Onde | Faixa | Correção |
| --- | --- | --- | --- |
| Alvo de toque sem altura, texto 14px | `MS/lesson-ui/mural-celebration.tsx:102` e `:112` ("Ver no Mural", "Fechar") | todas | botão branco na altura da faixa |
| Alvo de 40px | `track-chest.tsx:293` ("Abrir") | todas | altura da faixa |
| Alvo de 40px | `course-rating-flow.tsx:262` e botões pequenos `:331` | todas menos Explorador | altura da faixa |
| Linhas de cerca de 40px com letra 14px | `CK/user-menu.tsx:130` | seis faixas, pior na Faísca | `MenuDoExplorador` |
| Botão com letra 12px | `clube-combinados.tsx:81` | todas | altura da faixa, letra 16px ou mais |
| X de 16px na janela comum | `UI/components/ui/dialog.tsx` | seis faixas | Fechar do padrão |
| Letra de 12px | `track-chest.tsx:582` | Arquiteto em diante | 14px |
| Letra de 14px em festa | `celebration.tsx:84`, `chest-reward.tsx:61`, `tools-celebration.tsx:83-107`, `mural-celebration.tsx:68` | todas, inclusive Faísca | padrão 6.6 |
| Letra de 13px em maiúsculas | `K/app/arquiteto.css:284-290` (nome do número) | Arquiteto | 14px |
| Letra de 14px em aviso | `help-tool-notice.tsx:36`, `platform-preferences.tsx:140` | todas | 16px; tirar o parágrafo de adulto da Faísca e do Explorador |
| Texto cortado com reticências | nome da criança no menu, `user-menu.tsx:181`, `:300`, `:448` | todas | duas linhas no menu aberto |
| Caixa vazia no alto do cartão | `CK/kids-recado.tsx:49`: a arte some e a margem de 20px fica | Realizador | não montar a caixa sem mascote |
| Cartão quase vazio | `CK/ranking-hub.tsx:94-105` (atualizando o placar) | faixas do ranking comum | espera `parte` |
| Cartão só com uma frase | `school-exit.tsx:123`, `home-entry.tsx:59`, `kids-space-content.tsx:372`, `para-fazer.tsx:330` e `:351` | escola e todas menos o Explorador | 6.4 |
| Espera invisível | `MS/live/live-learner-room.tsx:1009-1012`: a frase é só para leitor de tela | todas | espera `linha` |
| Letras no lugar do selo ganho | `track-celebrations.tsx:151-175` | seis faixas | desenho do selo |
| Contraste baixo na borda (2,8 para 1) | `track-celebrations.tsx:122`, #c98c00 sobre #fffaf0 | seis faixas | escurecer a borda |
| Contraste no limite (3,4 e 3,6 para 1) | #b98100 em `faisca-aula.tsx:197` e `arquiteto-aula.tsx:174`; #e8590c em `arquiteto-aula.tsx:166` | Faísca, Arquiteto | passa só por ser letra grande; não usar em texto menor |
| Contraste no limite (3,0 para 1) | `Check` #58a700 sobre branco, `faisca-aula.tsx:217` | Faísca | usar o verde #0b7a3e do Arquiteto |
| Aviso some antes de ser lido | `usage-guard.tsx:103-108` | seis faixas | aviso que fica (6.9) |
| Janela com faixa retocada só no Explorador | `K/app/explorador-aula.css:64-97` | seis sem retoque | padrão 6.5 |
| "z" do sono em cima da antena | pôster `public/edisvg/sleeping…webp` | onde o Zappy animado dorme | afastar o "z" no ediSVG |
| Palavra técnica | "Carregando WebContainers...", `Terminal.tsx:449` | faixas com terminal | "Preparando o terminal" |
| Dois sinais de reticências | seção 1.3 | todas | só "…", ou só os pontinhos animados |

---

## 8. Código que nenhuma página abre

Achado seguindo os imports a partir das rotas do Kids; confirmei por busca que só testes ou outro arquivo da lista usam
estes. Não desenhar prancha. Apagar é decisão da coordenação.

| Arquivo | O que era | O que está no ar |
| --- | --- | --- |
| `APP/bibliotecas/libraries-home.tsx`, `to-do-list.tsx` | índice das bibliotecas e "Para fazer" antigo | `/bibliotecas` manda para `/trilhas` (`APP/bibliotecas/page.tsx`); o Para fazer é `/atividades` |
| `CK/missions-panel.tsx` | painel de missões com "Resgatar" | "Seu dia" no Início |
| `CK/trail-chest.tsx`, `chest-animation.tsx` | baú do curso | baú da unidade |
| `CK/course-card.tsx`, `course-access-expiry.tsx` | cartão antigo do curso, com o prazo | não confirmado se o prazo aparece em outro lugar |
| `CK/child-guide.tsx`, `guide-ui.tsx` | guia com balão do Zappy | não confirmado |
| `CK/student-area-button.tsx` | "Abrindo a área da criança…" | não se aplica |
| `CK/kids-pensa-ai-off.tsx` | aviso do Pensa sem IA | não confirmado |
| `ProfilesNotIncluded`, `FaiscaCarregandoPedaco` | componentes soltos dentro de arquivos em uso | não se aplica |

**Consequência para a Faísca:** o vazio com Zappy e Ouvir do "Para fazer" foi feito em `to-do-list.tsx:111`, que ninguém
abre. A tela no ar (`/atividades`) mostra só texto para quem ainda não lê.

## 9. Dúvidas reais

1. **Qual é o Zappy oficial:** o parado de frente ou o animado de cabeça inclinada? Os dois juntos na mesma tela parecem
   dois personagens. Há registro de que o animado continua igual; então o parado teria de seguir o desenho dele.
2. **Realizador nas festas:** sem Zappy e sem confete, como nas páginas dele, ou a festa é a exceção?
3. **Fora do horário e manutenção:** não existem no Kids. Desenhar agora ou deixar fora do padrão?
4. **Escola no tablet e multiplayer:** entram no mesmo padrão ou seguem com desenho próprio?
5. **"Área dos pais" ou "Área da família":** sugeri a segunda; a mudança passa pelas sete faixas.

## 10. O que não foi conferido
- Nenhuma tela foi vista rodando; sobreposição e corte em tamanho real precisam de foto do app.
- Vazios de acervo, certificados e conquistas fora do Explorador.
- A lista da seção 8 vem dos imports escritos no código; uma página pode alcançar um arquivo e mesmo assim nunca mostrar
  um dos componentes dele.
- As telas do portão do Arquipélago (`MS/arquipelago-porta.tsx`, `arquipelago-porta-adulta.tsx`) não foram lidas.
- O interior das janelas das ferramentas (só as confirmações de apagar e os textos de espera foram levantados).
