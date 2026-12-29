# Inventário 3: Início, Aprender, trilhas, cursos, aula, atividades, desafio, simulados e certificados

Levantamento só de leitura, em 24/12/2026, na cópia `sistema-zero-explorador` (commit `82f415fbe8`). Nada foi
aberto em navegador: medidas e cores vêm do código. O que depende de ver a tela está marcado "não confirmado".

**Caminhos abreviados** (todos dentro de `packages/`):

| Sigla | Pasta |
| --- | --- |
| `APP` | `community-kids/src/app/(app)` |
| `CSS` | `community-kids/src/app` |
| `K` | `community-kids/src/components/kids` |
| `MS` | `member-shell/src/components` |
| `UI` | `ui/src/styles` |

**Faixas nas tabelas:** Faí = Faísca, Exp = Explorador, Con = Construtor, Inv = Inventor, Arq = Arquiteto,
Vis = Visionário, Rea = Realizador.

## O que a leitura mostrou, em seis frases

1. **O caminho da trilha não é igual nas sete faixas.** É o mesmo só nas quatro primeiras. O Arquiteto tem um
   segundo desenho (zigue-zague pontilhado) e o Visionário e o Realizador têm um terceiro (pilha de cartões).
   São comuns às sete: o selo da etapa, a troca Caminho/Lista e a janela da etapa.
2. **A aula é a mesma nas sete por dentro** (partes, blocos, vídeo, quiz, materiais, rodapé). Mudam o topo, a
   resposta, a conclusão, a ajuda, o plano do projeto e a pele. A pele da faixa só existe nas quatro primeiras.
3. **Nenhum curso tem layout próprio.** Todos usam a mesma página. O que muda é a faixa: são cinco desenhos de
   página de curso para sete faixas.
4. **Voltar tem sete formas** nesta área, e duas delas aparecem juntas na mesma tela (biblioteca da trilha).
5. **A escadinha quebra em três pontos:** Explorador para Construtor, Inventor para Arquiteto e Arquiteto para
   Visionário. O maior baque é Inventor para Arquiteto.
6. **Maestrias não existe mais como tela** (só redireciona para `/trilhas`), e o simulado cobre a tela inteira,
   sem o menu da esquerda.

De onde sai a diferença entre faixas: `community-kids/src/lib/band-visual.ts`. `bandVisual` dá as peças `fx-*` à
Faísca, ao Explorador, ao Construtor e ao Inventor. `bandTheme` dá telas próprias (`aq-*`) ao Arquiteto e, ao
Visionário e ao Realizador, só a roupa das telas comuns antigas.

---

## 1. Telas e estados

Em cada célula: **P** = próprio da faixa, **H** = herdado de outra faixa, **C** = comum. "Não tem" = a faixa não
tem aquilo.

### 1.1 Início (`APP/page.tsx`)

| Parte | Faí | Exp | Con | Inv | Arq | Vis | Rea |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tela | P `K/home/faisca-home.tsx` | P `K/explorador/explorador-inicio.tsx` | P `K/explorador/explorador-home.tsx` | H do Construtor | P `K/arquiteto/arquiteto-home.tsx` | C `K/home/home-entry.tsx` | C, igual ao Visionário |
| Topo | `FaiscaCabecalho` com Apoios | `ExploradorTopo` com números | h1 4xl/5xl com números | igual Con | h1 2.375rem, faixa e números | h1 3xl/4xl, quadrado amarelo com Zappy (`page.tsx:287-292`), selo da faixa | igual, sem o Zappy |
| Continuar | herói azul, botão amarelo | `ExploradorHeroi`, botão amarelo | carta branca com arte, botão verde | igual Con, partes em grade | `aq-carta`, botão verde | cartão único, botão azul em degradê | igual Vis |
| Partes da aula | estrelas para ganhar | `PartesNumeradas` | `PlanoDasPartes` | `PartesEmGrade` | barra e "N de M partes" | não tem | não tem |
| Seu dia, missões, liga | não tem | 3 cartões próprios | coluna `SeuDia` | igual Con | `SeuDia` como "Sua semana" | não tem | não tem |
| Criações | prateleira "Minhas criações" | 3 cartões "Minhas criações" | "Meus projetos" | "Meus projetos" | "Minhas criações" | não tem em cartões | não tem em cartões |
| Lançamentos | dentro, `FaiscaNovidade` | dentro, `Novidade` | `UltimosLancamentos` (`page.tsx:311`) | igual | igual | igual | igual |
| Desafio da comunidade | não tem | não tem | tem, se o Estúdio estiver aberto (`page.tsx:327-338`) | igual | igual | igual | igual |
| Aviso de que a família acompanha | dentro da tela | dentro da tela | faixa no pé (`page.tsx:340-344`) | igual | igual | igual | não tem |
| Trilha atual e desafio | 3 portas grandes | não tem no Início | não tem | não tem | "Sua trilha agora" e "Quer ir além?" | `CurrentTrackCard`, `ChallengeInviteCard`, sanfona (`page.tsx:315-324`) | igual Vis |
| Primeira vez | `BoasVindas` e `Combinados` | estado do próprio Início | estado do próprio Início | igual | estado próprio | "Conhecer a proposta" | igual Vis |
| Tudo feito | não tem | `TudoFeito` | não tem | não tem | não tem | não tem | não tem |
| Uma parte não veio | `FaiscaPedacoNaoVeio` | recado com Zappy e botão | texto e "Tentar de novo" sublinhado, sem Zappy (`explorador-home.tsx:124-129`) | igual Con | `HomeRetry` | caixa cinza com texto próprio | igual Vis |
| A coleção inteira falhou | C `HomeEntry band={null}` nas sete (`page.tsx:154-156`): a faixa perde a cara dela | | | | | | |
| Espera | P `faisca-esqueleto.tsx` | P `explorador/esqueleto.tsx` | C `APP/loading.tsx` | C | C | C | C |

### 1.2 Aprender (`APP/trilhas/page.tsx:80-143`)

| Parte | Faí | Exp | Con | Inv | Arq | Vis | Rea |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Topo | `FaiscaCabecalho` com Apoios (89-95) | `ExploradorTopo` (84-87) | `ConstrutorTopo` com números (97) | H Con | h1 2.375rem, faixa, números (99-111) | h1 2.375rem e frase | igual Vis |
| Trilha principal | P `faisca-aprender.tsx` | P `explorador-aprender.tsx` | C `aprender-faixa.tsx:444-597`, banner verde | igual Con | C, cartão com cena | igual Arq, roupa kids | igual Vis |
| Outras trilhas | blocos de cor com mão | cartões com capa h-44 | `TrilhaCartao` | igual | igual | igual | igual |
| Desafio | cartão amarelo, botão **preto** | cartão bege, botão branco | `DesafioCartao` | igual | igual | igual | não tem (`aprender-faixa.tsx:814`) |
| Para relembrar | não tem (é a primeira faixa) | sanfona | `ParaRelembrar` (915-944) | igual | igual | igual | igual |
| Pedidos (escola e família) | `PedidosFaisca` (`para-fazer.tsx:649-699`) | `explorador-pedidos.tsx` | `ParaFazerDestaque` | igual | igual, roupa `aq` | igual, roupa kids | igual Vis |
| Como aprender | não tem | não tem | não tem | não tem | `ComoAprender` (`trilhas/page.tsx:125`) | igual | igual |
| Sem trilha | P `SemTrilhas` | recado próprio | C (905-907) | C | C | C | C |

### 1.3 Trilha aberta (`APP/trilhas/[id]/page.tsx`)

| Parte | Faí | Exp | Con | Inv | Arq | Vis | Rea |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Voltar | pílula `KidsBackButton` (49) | igual | igual | igual | igual | igual | igual |
| Apoios ao lado do voltar | tem (200) | tem | não tem | não tem | não tem | não tem | não tem |
| Cabeçalho | banner verde h1 4xl/5xl, 3 estrelas | banner verde h1 3xl/4xl, barra amarela | igual Exp, com passos | banner **roxo**, com passos | h1 2.375rem solto, faixa (76-78) | h1 2.375rem e objetivo (268) | igual Vis |
| Ouvir no cabeçalho | tem, com texto | tem | tem | tem | não tem | não tem | não tem |
| Andamento | estrelas | "N de M feitos" | igual | igual | cartão com barra e "+XP ao completar" | "N de M etapas concluídas" e barra verde fina | igual Vis |
| **Caminho** | P `faisca-trilha.tsx`, S com curva | H, compacto | H, compacto | H, compacto | **P, zigue-zague pontilhado** (`arquiteto-trilha.tsx:198-277`) | **C, pilha de cartões** (`track-explorer.tsx:68-128`) | igual Vis |
| Lista | cartões com selo mini (814-905) | igual | igual | igual | linhas `aq` (127-196) | cartões `TrackExplorer` | igual Vis |
| Começa em | Caminho | Caminho | Caminho | Caminho | **Lista** (45) | preferência guardada | igual |
| Troca Caminho/Lista | C `TrailSwitch` nas sete (`trail-step.tsx:17-50`) | | | | | | |
| Selo da etapa | C `TrailSeal` normal | compacto | compacto | compacto | mapa (4rem) | mini | mini |
| Janela da etapa | C `StepDialog` nas sete (145-252) | textos próprios (122-143) | C | C | C | C | C |
| Baú | nó no caminho | nó | nó | nó | lista separada `TrackChestList` | lista separada | lista, versão sóbria |
| Baú abrindo | festa grande | festa média | festa pequena | igual | igual | igual | `SoberReward` (`track-chest.tsx:469-531`) |
| Baú: falta terminar | recado ao lado | janela própria (199-226) | recado ao lado | igual | toast | toast | toast |
| Metas | carta "Nesta trilha você vai" (227) | igual | igual | igual | lateral (119) | lateral (352) | lateral |
| Desafio | bloco amarelo (251) | igual | igual | igual | lateral (148) | cartão âmbar (334) | não tem |
| Trilha vazia | `FaiscaVazio` | **P** `ExploradorTopo`, `VoltarPara` e recado (173-192) | cartão "Ainda não há etapas nesta trilha" | igual | texto próprio (69) | texto do `TrackExplorer` | igual Vis |
| Trilha concluída | faixa verde e selos amarelos | igual | igual | igual | "Concluído" | "Percurso concluído" (141-145) | igual Vis |

### 1.4 Biblioteca dentro da trilha (`APP/trilhas/[id]/biblioteca/[libraryId]/page.tsx`)

| Caso | Faí | Exp | Con | Inv | Arq | Vis | Rea |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Computação | mapa `LibraryActivities` nas sete (39-47) | | | | | | |
| Matemática e Educação financeira | **lista** `LibraryStep` | mapa (55-56) | **lista** | **lista** | **lista** | **lista** | **lista** |
| Uma atividade só | lista | abre a ficha direto (52-53) | lista | lista | lista | lista | lista |
| Voltar | link azul em texto e, no pé, "Fechar e voltar à trilha" | o do mapa | dois voltares | dois | dois | dois | dois |

### 1.5 Desafio (`APP/trilhas/desafio/page.tsx`)

| Faí | Exp | Con | Inv | Arq | Vis | Rea |
| --- | --- | --- | --- | --- | --- | --- |
| voltar comum, `FaiscaCabecalho`, seções da faixa (104-199) | P `explorador-desafios.tsx`, voltar quadrado | igual Faí com `ConstrutorTopo` | igual Con | P `arquiteto-desafio.tsx` | tela comum antiga, h1 2.5rem (203-307) | não tem; sem grupo a página redireciona (53) |

### 1.6 Curso (`APP/cursos/[slug]/page.tsx`)

| Parte | Faí | Exp | Con | Inv | Arq | Vis | Rea |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tela | P `FaiscaCursoHeroi` e `FaiscaAulasDoCurso` (123-131, 216) | P `CursoDoExplorador` (110) | P `ExploradorCurso` (118-121) | H Con | P `ArquitetoCurso` (98) | C (135-146, 220) | igual Vis |
| Voltar | pílula | quadrado branco com nome | pílula | pílula | link azul em texto (`arquiteto-curso.tsx:121-128`) | pílula, na mesma linha do título | igual Vis |
| Posição na trilha | não tem | "Criação de Jogos · curso 4 de 8" | "Curso 2 de 6 · N de M aulas" | igual Con | não tem | não tem | não tem |
| Cabeçalho | herói azul 22rem, título em caixa branca | herói com partes | carta com capa ao lado | herói roxo invertido | `aq-carta`, capa à direita | h1 de 1.125 a 1.75rem | igual Vis |
| Botão Continuar | **não tem** | amarelo | verde | verde | verde | **não tem** | **não tem** |
| Aulas | blocos de cor, 2 ou 3 colunas | cartões com capa | grade de 4 | grade de 4 | lista ou caminho | "Mapa" ou "Lista" | igual Vis |
| Caminho das aulas | não tem | não tem | não tem | não tem | `CourseTrail` | `CourseTrail` | `CourseTrail` |
| Aula trancada, por quê | só leitor de tela (`curso-faixa.tsx:61`) | "Termine a aula N primeiro." | só leitor de tela | só leitor de tela | `Abre quando você concluir "X"` | cadeado no nó | igual Vis |
| O que ganha | não tem | "No fim você ganha" | "Neste curso você ganha" | igual, com "Antes de começar" | "Você vai entregar" | não tem | não tem |
| Orientação "para experimentar" | não tem | não tem | não tem | não tem | compacta | `LearningOrientation` (146) | igual |
| Jogo esperando o Mural | `PublicationStatus` (164) | P `JogoNoMural` (168) | `PublicationStatus` | igual | igual | igual | igual |
| Curso não abre | `KidsRecado` | P (`not-found.tsx:26-35`) | `KidsRecado` | igual | igual | igual | igual |
| Prévia da equipe | `CourseContentPreview` nas sete (52) | | | | | | |

### 1.7 Aula

Player único: `APP/cursos/[slug]/aulas/[lessonId]/lesson-player-client.tsx`.

| Parte | Faí | Exp | Con | Inv | Arq | Vis | Rea |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Topo | P `FaiscaAulaTopo`: X 64px, barra 24px, 3 estrelas | P `ExploradorAulaTopo`: X 48px, barra por partes 20px, moedas, "Me ajuda" amarelo | H Exp com nome da aula, barra contínua, "Preciso de ajuda" branco | igual Con | P `ArquitetoAulaTopo`: X 44px, "Parte N de M", barra 14px, "+XP", "Como fazer" | C: seta em círculo 44px e `KidsLessonProgress` (597-607) | igual Vis |
| Pele `data-sz-faixa` (546) | tem | tem | tem | tem | **não tem** | **não tem** | **não tem** |
| Rodapé | 64px, "Próxima" verde | 60px, verde | 52px, verde | 52px, verde | 44px, azul | 44px, azul | 44px, azul |
| "Concluir aula" (487-502) | 64px, azul | 60px, azul | 52px, azul | igual | 48px, azul | igual | igual |
| Alternativas do quiz | 72px | 60px, previsão em grade 80px | 60px | 60px | comum | comum | comum |
| Resposta certa ou errada | `FaiscaRespostaFaixa` (668) | igual Faí | P `ConstrutorRespostaFaixa` (660) | H Con | **não tem faixa** | **não tem** | **não tem** |
| Ajuda | formulário com Ouvir e microfone | P janela `ajuda-da-aula.tsx`, só no topo | formulário, em cima e embaixo | igual Con | formulário embaixo, "Como fazer" em cima | formulário | formulário |
| Plano do projeto (Estúdio) | não tem | P `ExploradorPlano` | P `ConstrutorPlano`, "Antes de rodar", conferência | P `InventorInvestigacao` | não tem | não tem | não tem |
| Material | 44px, comum | linha 72px (`explorador-aula.css:45-57`) | comum | comum | comum | comum | comum |
| "Para seguir" | uma linha, "+N" | lista aberta com Ouvir | uma linha | igual | igual | igual | igual |
| Conclusão | P `FaiscaAulaConcluida` (819) | P `ExploradorAulaConcluida` (740) | H Exp | H Exp | P `ArquitetoAulaConcluida` (721) | C `LessonCelebration` (833) | igual, com o Zappy |
| Pergunta no fim | não tem | "Conte o que você mudou" | "O que você aprendeu a fazer?" | "Conte o que você aprendeu" | não tem | não tem | não tem |
| Avaliar o curso | comum, 5 passos | P `avaliar-curso-explorador.tsx` | comum | comum | comum | comum | comum |
| Aula trancada (`page.tsx` da aula) | `KidsLockedLesson` (98) | P (58) | comum | comum | P (83) | comum | comum |
| Espera e retomar | P por faixa, `K/faixa/esperas.tsx` | P | P | P | sóbria, com Zappy | sóbria | sóbria |

### 1.8 Para fazer, certificados e simulados

| Tela | Faí | Exp | Con | Inv | Arq | Vis | Rea |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Para fazer (`APP/atividades/page.tsx`) | **C** (56-64), h1 2.375rem | P (42-50), título "Pedidos para você" | C | C | C, roupa `aq` | C | C |
| Já feitos na mesma tela | não tem | tem | não tem | não tem | não tem | não tem | não tem |
| Nada para fazer | C (`para-fazer.tsx:330-350`) | P recado | C | C | C | C | C |
| Parte não veio | aviso sem botão (351-355) | P com Ouvir | igual Faí | igual | igual | igual | igual |
| Certificados (`APP/certificados/page.tsx`) | cabeçalho próprio, lista comum | P `espaco/certificados.tsx` | `ConstrutorTopo`, lista comum | igual Con | h1 3xl, lista comum, "copiar link" | h1 3xl, lista comum | igual Vis |
| Voltar dos certificados | "‹ Meu espaço" (32) | quadrado (71) | "‹ Meu espaço" | igual | **não tem** | **não tem** | **não tem** |
| Certificado dentro da aula | C `MS/certificate-block.tsx` nas sete | | | | | | |
| Simulado | não tem | P, casca própria | P | P | P | H Arq | H Arq com calculadora |
| Sondagem | não tem | não tem | não tem | não tem | não tem | não tem | P `K/realizador/sondagem.tsx` |
| Menu durante o simulado | não se aplica | some | some | some | some | some | some |
| Maestrias | rota só redireciona para `/trilhas` nas sete (`APP/maestrias`) | | | | | | |

### 1.9 Estados gerais

| Estado | Faí | Exp | Con a Rea |
| --- | --- | --- | --- |
| A tela não abriu (`APP/error.tsx`) | P `FaiscaNaoAbriu` | P `PaginaNaoAbriu` | `KidsRecado` "Ops! Algo deu errado", com emoji no texto |
| Página não existe (`APP/not-found.tsx`) | comum | P `PaginaNaoExisteDoExplorador` | comum |
| Esperando | esqueleto próprio | esqueleto próprio | esqueleto comum com faixas coloridas |

---

## 2. O que está diferente sem motivo

### 2.1 Voltar: sete formas

| # | Desenho | Medidas | Onde |
| --- | --- | --- | --- |
| 1 | Pílula branca com círculo creme e o nome (`KidsBackButton`, `MS/lesson-ui/back-button.tsx:43-113`) | altura 52px, círculo 32px, texto 15px | trilha nas sete, curso em Faí, Con, Inv, Vis e Rea, Para fazer, desafio |
| 2 | Quadrado branco com seta grossa e nome ao lado (`VoltarPara`, `K/explorador/pagina.tsx:158-180`) | 52px, raio 1rem, seta 24px traço 3, texto 18px | curso, desafio, pedidos, certificados e trilha vazia do Explorador |
| 3 | Link azul em texto com seta | altura 44px, seta 20px | biblioteca da trilha (`library-step.tsx:47-54`), curso do Arquiteto (`arquiteto-curso.tsx:121-128`), aula trancada do Arquiteto (229-236) |
| 4 | Botão branco "‹ Meu espaço" (`fx-botao--branco`) | mínimo 48px | certificados de Faí, Con e Inv (`certificados/page.tsx:32`) |
| 5 | Texto maiúsculo "Fechar e voltar à trilha" | sem altura mínima | pé da biblioteca da trilha (`library-step.tsx:133-139`) |
| 6 | Só a seta em círculo, sem nome visível | 44px | aula do Visionário e do Realizador (`lesson-player-client.tsx:599`) |
| 7 | "Voltar" dentro de janelas e do quiz | 44px, pílula | `MS/lesson-ui/quiz.tsx:478-487`, janela da etapa ("Voltar à trilha") |

- O **Explorador** troca de voltar ao ir da trilha (1) para o curso (2).
- O **Arquiteto** troca da trilha (1) para o curso (3).
- A **biblioteca da trilha** mostra dois voltares para o mesmo lugar (3 e 5).
- **Certificados** de Arq, Vis e Rea não têm voltar.

Comparação pedida, tela a tela:

| | Trilha | Curso | Para fazer | Aula |
| --- | --- | --- | --- | --- |
| Faísca | pílula, título em banner | pílula, título em herói | pílula, título solto 2.375rem | X 64px branco |
| Explorador | pílula, título em banner | quadrado, título em herói | quadrado, topo da faixa | X 48px sem fundo |
| Construtor e Inventor | pílula, banner | pílula, título na carta | pílula, título solto | X 48px sem fundo |
| Arquiteto | pílula, título solto | link em texto, título na carta | pílula, título solto | X 44px sem fundo |
| Visionário e Realizador | pílula, título solto | pílula na linha do título pequeno | pílula, título solto | seta em círculo |

### 2.2 Fechar e sair

| Desenho | Onde |
| --- | --- |
| X branco 64px com degrau | aula da Faísca (`K/faisca/faisca-aula.tsx:67-74`) |
| X cinza sem fundo, 48px | aula de Exp, Con, Inv (`K/explorador/explorador-aula.tsx:72-79`) |
| X cinza sem fundo, 44px | aula do Arquiteto (`K/arquiteto/arquiteto-aula.tsx:40-47`) |
| Seta em círculo, 44px | aula de Vis e Rea |
| X redondo com contorno, 44px | janela da etapa (`trail-step.tsx:188-197`) |
| Seta de sair em quadrado branco 68px (56px no celular) | simulado do Explorador (`MS/activity-library/explorador-simulado/pecas.tsx:205-223`) |
| Ícone próprio | simulado de Con a Rea (`pecas-construtor.tsx:122, 250-266`) |

A mesma ação (sair e continuar depois) usa X em umas faixas e seta em outras.

### 2.3 Botão principal

| Desenho | Cor | Altura | Onde |
| --- | --- | --- | --- |
| `fx-botao` amarelo | #ffc02e, degrau #b98100 | 68px Faí (84 grande), 58px Exp (70 grande) | heróis da Faísca e do Explorador |
| `fx-botao` verde | verde da área Aprender | 52px Con, 50px Inv | Início, curso |
| `fx-botao` azul | ação | por faixa | janela da etapa, "Abrir" |
| `fx-botao` branco | texto na cor da ação ou preto | por faixa | desafio, secundários |
| Botão **preto** | `--sz-ink`, degrau #000 | 60 a 72px | desafio da Faísca (`faisca-aprender.tsx:468-474`) |
| `aq-botao--verde` | verde | **52px** (`CSS/arquiteto.css:203-242`) | Arquiteto |
| `sz-btn-gradient` | azul em degradê | 44 a 56px | aula inteira, Vis e Rea, lista comum de certificados |
| "Próxima" da aula | #58a700, degrau #3f7a00 | 52, 60 ou 64px | rodapé das quatro primeiras (`CSS/faixa-aula.css:123-155`) |
| `BotaoC` e `Botao3` | azul #1b5cf3 | 52, 54, 56, 60, 72 e 96px | simulados |

Sobras:
- O verde da "Próxima" (#58a700) não é o verde da plataforma (#0b7a54). São dois verdes de "seguir".
- "Próxima" é verde e "Concluir aula", que é o último passo do mesmo caminho, é azul.
- O botão do Arquiteto (52px) é maior que o do Inventor (50px) e contraria a medida combinada para ele, 44px
  (`UI/faixa-tokens.css:22-98`).
- Continuar é amarelo em duas faixas, verde em três e azul em duas.

### 2.4 Abas Caminho e Lista: três desenhos e dois nomes

| Peça | Nomes | Medida | Onde |
| --- | --- | --- | --- |
| `TrailSwitch` | Caminho / Lista | 56px, texto 23px, azul com degrau | trilha, nas sete |
| `LearningView` (`K/learning-view.tsx:38-51`) | **Mapa** / Lista | 44px, pílulas à direita | curso de Vis e Rea |
| `ArquitetoVistaAulas` (`arquiteto-vista-aulas.tsx:42-63`) | Caminho / Lista | **40px**, segmentado | curso do Arquiteto |

Quando a escolha não é guardada, cada peça escreve uma frase diferente.

### 2.5 Título e topo da página: sete tamanhos

| Topo | Tamanho do h1 | Onde |
| --- | --- | --- |
| `FaiscaCabecalho` (`faisca-parts.tsx:47-101`) | 48 a 60px | Faísca |
| `ExploradorTopo` (`pagina.tsx:54-152`) | 30, 36 e 48px | Explorador |
| `ConstrutorTopo` (`explorador-parts.tsx:74-92`) | 36 a 48px, **sem Ouvir** | Con e Inv |
| h1 solto 2.375rem | 38px | Aprender, trilha e Para fazer de Arq, Vis e Rea; Para fazer de todas menos Exp |
| h1 solto 2.5rem | 40px | desafio do Visionário, trilha sem faixa |
| h1 `text-3xl` | 30px | certificados de Arq, Vis e Rea |
| CSS da faixa | Arq 30 a 38px, Vis 34px, Rea 30px | só nas telas com `.kids-page-header` |

As telas desta área usam h1 solto. Por isso o tamanho do Visionário (2.125rem, `visionario.css:108`) e o do
Realizador (1.875rem, `realizador.css:108`) **não chegam** a Aprender, trilha, curso nem Para fazer.

### 2.6 Ouvir

| Desenho | Onde |
| --- | --- |
| Pílula 56px, texto 20px | topo da Faísca |
| Pílula 52px | topo do Explorador |
| Redondo `fx-ouvir` | balões, listas, herói |
| Botão padrão da lib | curso não encontrado, Início comum |
| Pílula com texto no banner da trilha | `faisca-trilha.tsx:229-293` |
| Não tem | topo de Con e Inv em Aprender, trilha de Arq, Vis e Rea, curso de Vis e Rea |

### 2.7 Cartões

- Peças: `fx-carta` (raio 28px, contorno 2px, degrau 5px), `aq-carta` (22px, 1.5px, 4px), `kids-carta`, cartão de
  bloco da aula (20px, 1px, sem degrau; `UI/creator-theme.css:1573-1581`) e cartão da pele da aula (24px, 2px, 5px;
  `CSS/faixa-aula.css:207-217`).
- Na mesma aula convivem os dois últimos: bloco de texto com um desenho, quiz e objetivos com outro.
- O título das criações muda: "Minhas criações" (Faí, Exp, Arq) e "Meus projetos" (Con, Inv).

### 2.8 Partes da aula: quatro desenhos

`PartesNumeradas` (Exp), `PlanoDasPartes` (Con), `PartesEmGrade` (Inv), barra com texto (Arq). Vis e Rea não mostram.
Os três primeiros são a mesma informação e poderiam ser uma peça só, mais densa a cada faixa.

### 2.9 Vazio e erro

- Vazio: `FaiscaVazio`, `ExploradorRecado`, `KidsRecado`, cartão com texto seco (trilha de Con e Inv,
  `faisca-trilha.tsx:303`; Arquiteto, `arquiteto-trilha.tsx:69`), "As aulas estão sendo preparadas" com Zappy
  dormindo (`course-trail.tsx:57-66`), "Nenhum certificado emitido foi encontrado." (`MS/own-certificates.tsx:214`).
- "Tentar de novo" aparece como botão azul, botão branco, botão amarelo (baú) e link sublinhado (`home-retry.tsx`).
- Duas redações: "Tentar de novo" no app e "Tentar novamente" em `own-certificates.tsx:210` e na ajuda da aula
  (`lesson-sections.tsx:1409`). O certificado da aula também diz "Tente novamente" (`certificate-block.tsx:69, 106`).

### 2.10 Cor de cada área

| Área | Faísca (`faisca-aprender.tsx:45-53`) | Explorador (`explorador-aprender.tsx:200-207`) | Demais (`track-parts.tsx:23-31`) |
| --- | --- | --- | --- |
| Matemática | #0e7c86 | azul da ação | #0b7a3e |
| Computação | #4338ca | #6d3bf5 | #0e7c86 |

A cor da Matemática na Faísca é a da Computação nas outras. A cor deixa de ajudar a reconhecer a área.

### 2.11 Números (dias, moedas, XP)

- Moeda: ícone `Coins` (`explorador-parts.tsx:50`), imagem `/zappy/coin.webp` (`explorador-inicio.tsx:182`) ou
  `aq-moeda`.
- XP: raio cheio (`explorador-parts.tsx:62`, `explorador-curso.tsx:245`, `seu-dia.tsx:359`) ou de contorno
  (`explorador-inicio.tsx:194`, `arquiteto-parts.tsx:73`, `curso-do-explorador.tsx:235`).
- Pílula branca 52px no Explorador, sem pílula no Construtor e no Inventor.

### 2.12 Publicar o jogo: três textos

"Mostrar no Mural", "Publicar no Mural" e "Conferir publicação do projeto" para a mesma etapa, conforme a faixa e a
tela de conclusão. O cartão do Explorador diz "Mostrar meu jogo" (`curso-do-explorador.tsx`, `JogoNoMural`).

### 2.13 Código sem uso

Nenhum uso encontrado fora do próprio arquivo: `K/continue-hero.tsx` e `continue-hero-link.tsx`, `K/course-card.tsx`,
`K/trail-chest.tsx`, `K/kids-quiz.tsx`, `K/kids-quiz-review.tsx`, `TrackCard`, `LooseItemRow` e `ReviewTrackRow`
(`track-parts.tsx:124, 196, 217`), `MyWeekCard` (`home/track-home-cards.tsx:20`). Conferir antes de apagar.

---

## 3. O que muda de propósito e onde a escadinha quebra

**Mudanças que fazem sentido e devem ficar**
- Tamanho do toque e das letras, que diminui aos poucos (`--fx-toque` 4.25, 3.625, 3.25, 3.125, 2.75, 2.75, 2.5rem).
- Raio e degrau, que ficam mais sóbrios (`--fx-raio` 1.375 a .625rem, `--fx-relevo` 5 a 0px).
- Estrelas na Faísca, partes no Explorador, plano no Construtor, investigação no Inventor.
- Ouvir em tudo na Faísca e no Explorador, com "Chamar um adulto" nos estados de erro.
- Menos festa e sem mascote no Realizador.

**Baque 1: Explorador para Construtor (médio)**
- O Início passa de uma coluna com "Seu dia" em cartões para o desenho antigo em duas colunas.
- Somem a janela de ajuda, a barra por partes, as festas depois da aula e o Ouvir do topo das páginas (o Início mantém).
- O curso perde o motivo escrito da aula trancada.
- Vazios, erros e "não abriu" voltam ao recado comum.
- Causa: o Explorador foi redesenhado em 24/12 e o Construtor ainda usa as peças da versão anterior.

**Baque 2: Inventor para Arquiteto (o maior)**
- O caminho em S vira zigue-zague pontilhado e a tela abre na lista.
- As peças trocam de família (`fx` para `aq`): banner vira título solto.
- A aula perde a pele, a faixa de resposta e o plano do projeto. A "Próxima" troca de verde para azul e cai de 52
  para 44px, enquanto o botão das outras telas sobe de 50 para 52px.
- O voltar do curso vira link em texto.

**Baque 3: Arquiteto para Visionário (grande, e para trás)**
- O Visionário e o Realizador não têm telas próprias. Recebem as comuns antigas com outra roupa.
- O Início perde as partes da aula, a semana e as criações em cartões.
- O "Caminho" da trilha é uma pilha de cartões. O curso volta ao caminho em estilo antigo, com nomes de 12px.
- Somem o topo com "Parte N de M" e a conclusão com o que foi feito.

**Outros tropeços menores**
- A Faísca cai no desenho comum em Para fazer, lista de certificados, aula trancada, avaliação do curso e página que
  não existe.
- Matemática e Educação financeira abrem mapa no Explorador e lista nas outras seis.
- O caminho das aulas dentro do curso só existe do Arquiteto em diante. As menores veem cartões.

---

## 4. Padrão sugerido

Regra geral: a **estrutura** é uma só. A faixa muda **tamanho, densidade, tom do texto e a quantidade de festa**, por
medida, e não por outra tela.

| Função | Desenho que já existe e deve valer | O que muda por faixa |
| --- | --- | --- |
| Voltar | `VoltarPara` (quadrado branco com seta e o nome do lugar) | só o tamanho, pelo `--fx-toque` |
| Sair da aula e do simulado | X em quadrado branco com degrau, da Faísca | tamanho |
| Topo de página | `ExploradorTopo`: voltar, título, Ouvir, espaço à direita para números ou Apoios | tamanho do título; Ouvir com texto em Faí e Exp, só ícone nas outras |
| Botão de continuar | uma cor só em todas. Sugestão: amarelo sobre herói colorido, azul sobre fundo claro | tamanho, raio e degrau |
| Botão secundário | `fx-botao--branco` | tamanho |
| "Próxima" e "Concluir aula" | a mesma cor nas duas e nas sete | tamanho |
| Caminho da trilha | `FaiscaTrilha` com `TrailSeal`, `TrailSwitch` e `StepDialog` nas sete | compacto a partir do Explorador; mais compacto a partir do Arquiteto; estrelas ou barra |
| Abas | `TrailSwitch`, com "Caminho" e "Lista" | altura |
| Página do curso | estrutura do Explorador: voltar, posição na trilha, herói com um botão, aulas com o motivo da trava, o que ganha | densidade; laterais "Você vai entregar" e "Materiais" do Arquiteto em diante |
| Partes da aula | uma peça só, com as partes numeradas | Con mostra o plano, Inv a hipótese, Arq em diante em linha com texto |
| Topo da aula | sair, nome da aula, barra por partes, ajuda | estrelas na Faísca; "Parte N de M" escrito a partir do Construtor |
| Pele da aula | `data-sz-faixa` nas sete | medidas da faixa |
| Resposta | uma faixa embaixo da tela com a mesma estrutura | texto e cor mais sóbrios; detalhes do teste a partir do Construtor |
| Ajuda | `AjudaDaAula`, aberta por um botão só | Ouvir e microfone em Faí e Exp |
| Conclusão | uma tela: o que ganhou, o que fez, ver meu jogo, próximo passo | festa grande, média, pequena ou nenhuma |
| Balão do Zappy | um balão com bico emendado (ver ficha 6.4) | tamanho da letra; sem Zappy no Realizador |
| Vazio e erro | `ExploradorRecado`: figura, título, uma frase, uma ação | figura muda; "Chamar um adulto" só em Faí e Exp |
| Esperas | `K/faixa/esperas.tsx`, que já funciona como escada | nada a mudar |
| Certificados | os do Explorador, com moldura e o próximo certificado | tamanho; "copiar link" a partir do Arquiteto |
| Cor das áreas | uma tabela só | igual em todas |
| Simulado | o motor já é um. Uma barra de cima só, com o menu da esquerda à vista | calculadora e folha de fórmulas conforme a prova |

Textos únicos: "Tentar de novo" para falha, "Testar de novo" para projeto, "Minhas criações", "Mostrar no Mural",
"Caminho" e "Lista".

---

## 5. Pranchas do Canvas

**Comuns (uma vez só, com a régua das sete faixas ao lado)**
1. Voltar, sair, topo de página e Ouvir.
2. Botões: papéis, tamanhos e estados.
3. Balão do Zappy: bico à esquerda, em cima e sem Zappy.
4. Selo da etapa, selo de estado, baú e seus estados.
5. Troca Caminho e Lista; janela da etapa (curso, biblioteca, atividade, desafio, já feito).
6. Rodapé da aula: pronta, falta algo, guardando, última parte.
7. Faixa de resposta: certo, quase, não deu para conferir.
8. Ajuda da aula: vazia, gravando, enviando, enviada, não foi.
9. Recados: vazio, não abriu, sem internet, trancado, não existe.
10. Cor das áreas.

**Por faixa (sete vezes cada)**
1. Início: primeira vez, continuar, tudo feito, uma parte não veio, celular.
2. Aprender: com pedidos, sem pedidos, sem trilha.
3. Trilha: caminho, lista, concluída, vazia, baú abrindo.
4. Curso: começar, continuar, concluído, esperando o Mural, aula trancada, não disponível.
5. Aula: topo com texto e vídeo, quiz, projeto do Estúdio, material, ajuda aberta.
6. Conclusão da aula e conclusão do curso com certificado.
7. Para fazer: com itens, nada para fazer, uma parte não veio.
8. Certificados: nenhum, um, vários.
9. Avaliar o curso.
10. Esperas e retomar.

**Só em algumas faixas**
- Desafio: seis faixas (não há no Realizador).
- Simulado: abertura, questão, plano, resultado, correção, com o menu da esquerda (seis faixas, sem a Faísca).
- Sondagem: Realizador.
- Biblioteca dentro da trilha: o mapa, igual ao da página Bibliotecas.

---

## 6. Para o design system

Estados que valem para tudo que se toca: **foco** com contorno visível de 3 a 4px na cor da ação; **apertado** desce
o tanto do degrau e perde a sombra; **desligado** com 55% de opacidade e sem mudar de tamanho; **carregando** com a
roda no lugar do ícone, mantendo a largura.

### 6.1 Voltar para

- **Função:** sair da página para a de cima. O nome diz o lugar: "Voltar à trilha", "Voltar para Aprender".
- **Usar:** no alto de toda página que não está no menu. **Não usar:** dentro da aula, do jogo ou de janela, nem duas
  vezes na mesma tela.
- **Partes:** quadrado branco, seta, nome.
- **Tamanho:** alvo igual ao `--fx-toque`, nunca abaixo de 44px.
- **Estados:** normal, foco, apertado. Não tem desligado nem carregando.
- **Texto:** vem de `community-kids/src/lib/course-return.ts` e `K/nav.ts:64-122, 254-263`.
- **Acessibilidade:** é um link de verdade e o nome fica visível, sem depender do ícone.
- **Base:** `VoltarPara` em `K/explorador/pagina.tsx:158-180`.
- **Substitui:** `MS/lesson-ui/back-button.tsx` no Kids, os links de `library-step.tsx:47-54 e 133-139`,
  `arquiteto-curso.tsx:121-128 e 229-236` e o botão de `certificados/page.tsx:32`.
- **Por faixa:** Faí 68px; Exp 58px; Con 52px; Inv 50px; Arq 44px; Vis 44px; Rea 44px (o token dele é 40px, abaixo do
  mínimo de toque).

### 6.2 Sair da atividade

- **Função:** sair da aula, do jogo ou do simulado, com tudo guardado.
- **Usar:** no canto esquerdo do topo da atividade. **Não usar:** para trocar de página comum.
- **Partes:** quadrado branco com degrau e X.
- **Texto:** só o ícone na tela; nome acessível "Sair e continuar depois".
- **Base:** `K/faisca/faisca-aula.tsx:67-74`.
- **Substitui:** `explorador-aula.tsx:72-79`, `arquiteto-aula.tsx:40-47`, `lesson-player-client.tsx:599`,
  `pecas.tsx:205-223`, `pecas-construtor.tsx:250-266`.
- **Por faixa:** só o tamanho. Do Arquiteto em diante, degrau menor.

### 6.3 Topo de página

- **Função:** dizer onde a criança está.
- **Partes:** voltar (se houver), título, Ouvir, frase curta, lado direito.
- **Usar:** uma vez por página. **Não usar:** junto com um herói que repete o título.
- **Acessibilidade:** um h1 só.
- **Base:** `K/explorador/pagina.tsx:54-152`.
- **Substitui:** `FaiscaCabecalho`, `ConstrutorTopo` e os h1 soltos (`trilhas/page.tsx:101`,
  `trilhas/[id]/page.tsx:76, 268, 279`, `atividades/page.tsx:57`, `certificados/page.tsx:49`,
  `trilhas/desafio/page.tsx:209`).
- **Por faixa:** Faí 48 a 60px com Apoios; Exp 30 a 48px com números; Con e Inv um passo menores, com Ouvir;
  Arq 38px; Vis 34px; Rea 30px.

### 6.4 Balão do Zappy

- **Função:** uma fala curta ligada ao Zappy.
- **Usar:** instrução, resposta e recado do Zappy. **Não usar:** para texto comum da página.
- **Partes:** Zappy, balão, bico, texto, Ouvir opcional.
- **Bico:** triângulo com o mesmo contorno de 2px e o mesmo degrau do balão. A borda do balão abre no lugar do bico.
  Quando o balão cai para baixo do Zappy, o bico passa para cima, apontando para ele.
- **Acessibilidade:** o bico é decorativo; o texto fica no fluxo normal.
- **Base:** estrutura de `ZappyFala` (`K/faisca/faisca-parts.tsx:104-126`) com o bico de
  `MS/dialogue-block.tsx:183-187`, que já desenha a borda dos dois lados.
- **Substitui:** `.fx-balao`, as pílulas do herói da Faísca, `ZappyDoSimulado`, `ZappyComFala` e o balão "Começar".
- **Por faixa:** Faí letra 20 a 24px; Exp 18 a 20px; Con a Vis 16 a 17px; Rea sem Zappy, vira aviso simples.

### 6.5 Botão

- **Função:** uma ação. Três papéis: principal, secundário e de texto.
- **Usar:** um principal por tela ou janela.
- **Tamanhos:** `--fx-toque` da faixa e um "grande" só para o herói.
- **Texto padrão:** Começar, Continuar, Rever, Abrir, Tentar de novo.
- **Base:** `fx-botao` (`UI/faixa-faisca.css:228-293` e `CSS/faisca.css:120-198`).
- **Substitui:** `aq-botao`, `sz-btn-gradient` no Kids, `BotaoC`, `Botao3`, "Próxima" da aula.
- **Por faixa:** 68, 58, 52, 50, 44, 44 e 40px; degrau 5, 5, 4, 4, 4, 2 e 0px. No toque, o Realizador usa 44px.

### 6.6 Caminho da trilha

- **Função:** mostrar a ordem, o que já foi feito e onde continuar.
- **Usar:** trilha nas sete faixas e, se a Helena quiser, aulas do curso. **Não usar:** para listas sem ordem.
- **Partes:** título da unidade, curva, selo, nome, balão "Começar", biblioteca, baú.
- **Estados do selo:** a fazer, atual, feito. Estados do baú: fechado, falta pouco, pronto, aberto, abrindo, não abriu.
- **Acessibilidade:** lista ordenada; o estado é dito em texto; respeitar "menos movimento".
- **Base:** `K/faisca/faisca-trilha.tsx` e `K/band-tracks/trail-step.tsx`.
- **Substitui:** `arquiteto-trilha.tsx:198-277`, `track-explorer.tsx:68-128`, `course-trail.tsx`.
- **Por faixa:** Faí normal com estrelas; Exp, Con e Inv compacto com barra; Arq, Vis e Rea mais compacto, selo menor,
  sem balanço da etapa atual no Realizador.

### 6.7 Troca Caminho e Lista

- **Função:** escolher como ver a mesma coisa. **Não usar:** para trocar de assunto.
- **Estados:** ligado, desligado, foco. Falha ao guardar: "A tela mudou, mas não deu para guardar a escolha agora."
- **Acessibilidade:** `aria-pressed` ou grupo de opções, com o nome do grupo.
- **Base:** `TrailSwitch` (`trail-step.tsx:17-50`, `trilha.css:218-292`).
- **Substitui:** `learning-view.tsx:38-51`, `arquiteto-vista-aulas.tsx:42-63`.
- **Por faixa:** só a altura (56px na Faísca até 44px no Realizador).

### 6.8 Janela da etapa

- **Função:** mostrar o que é a etapa antes de entrar.
- **Partes:** arte, tipo, nome, frase, ação, Ouvir, fechar.
- **Usar:** ao tocar num selo do caminho. **Não usar:** na lista, onde o botão já está à vista.
- **Texto:** "Entrar no curso", "Abrir biblioteca", "Abrir atividade", "Tentar o desafio", "Fazer de novo".
- **Acessibilidade:** `<dialog>` com foco dentro, Esc fecha, volta ao selo.
- **Base:** `trail-step.tsx:145-252`. Tem X e "Voltar à trilha" para a mesma coisa: ficar só com o X.
- **Por faixa:** igual, com tamanho de letra e botão da faixa.

### 6.9 Página do curso

- **Partes:** voltar, posição na trilha, herói com um botão, aulas, o que ganha, jogo esperando o Mural.
- **Cartão de aula:** número, nome, estado, motivo da trava, sempre escrito na tela.
- **Estados:** começar, continuar, concluído, esperando o Mural, não disponível.
- **Base:** `K/explorador/curso-do-explorador.tsx`.
- **Substitui:** `faisca-curso-heroi.tsx`, `curso-faixa.tsx`, `explorador-curso.tsx`, `arquiteto-curso.tsx`,
  `course-list.tsx`, `course-trail.tsx`.
- **Por faixa:** Faí herói com botão e aulas em blocos grandes; Exp como está; Con e Inv grade de 4 com o plano;
  Arq em diante com as laterais; Rea sem ilustração grande.

### 6.10 Topo da aula

- **Partes:** sair, nome da aula, barra por partes, ajuda.
- **Base:** `ExploradorAulaTopo` com a barra por partes e o texto "Parte N de M" do `ArquitetoAulaTopo`.
- **Substitui:** `FaiscaAulaTopo`, `ArquitetoAulaTopo`, `KidsLessonProgress`.
- **Acessibilidade:** a barra tem nome, valor e texto ("Parte 2 de 5").
- **Por faixa:** Faí estrelas no fim da barra; Exp barra por partes; Con em diante com o texto; Arq com "+XP"; Vis e Rea
  igual ao Arquiteto, sem o XP no Realizador.

### 6.11 Rodapé da aula

- **Partes:** aviso "Para seguir", Anterior, Próxima (ou Concluir aula). A ajuda fica só no topo.
- **Estados da Próxima:** pronta, falta algo (desligada, com o motivo no aviso), guardando.
- **Base:** `MS/lesson-sections.tsx`, `MS/lesson-section-status.tsx`, `CSS/faixa-aula.css:123-155`.
- **Por faixa:** 64, 60, 52, 52, 48, 44 e 44px. "Para seguir" aberto e com Ouvir em Faí e Exp, em uma linha nas outras.

### 6.12 Faixa de resposta

- **Função:** dizer se deu certo e o próximo passo.
- **Partes:** ícone, frase, explicação, ação.
- **Cores:** certo #d7ffb8, ainda não #fff3c4. Nunca vermelho para erro de aprendizagem.
- **Texto:** "Isso!", "Quase!", "Continuar", "Tentar de novo" ou "Testar de novo".
- **Acessibilidade:** anunciada pelo leitor de tela; não depende só da cor.
- **Base:** `faisca-aula.tsx:98-158` e `explorador-aula.tsx:289-378`.
- **Por faixa:** Faí e Exp frase e Ouvir; Con e Inv mostram os testes; Arq em diante a mesma faixa com texto direto.

### 6.13 Ajuda da aula

- **Partes:** o que está difícil, recado escrito ou falado, enviar, rever o vídeo, chamar um adulto.
- **Estados:** vazio, escrevendo, enviando, enviado, não foi.
- **Base:** `K/explorador/ajuda-da-aula.tsx`.
- **Substitui:** o formulário de `lesson-sections.tsx:1291-1440`.
- **Por faixa:** Faí e Exp com microfone e "Chamar um adulto"; Con em diante com o caminho "Como fazer".

### 6.14 Conclusão da aula

- **Partes:** título, o que ganhou, o que fez, ver meu jogo, pergunta, próximo passo.
- **Regra:** um botão principal, o próximo passo. "Mostrar no Mural" é secundário.
- **Acessibilidade:** `useModalA11y` em todas. Hoje a do Explorador não usa (`explorador-aula.tsx:456-616`).
- **Base:** `ExploradorAulaConcluida`.
- **Substitui:** `FaiscaAulaConcluida`, `ArquitetoAulaConcluida`, `LessonCelebration`.
- **Por faixa:** Faí estrelas e festa grande; Exp festas em sequência; Con e Inv festa curta e pergunta; Arq resumo do que
  fez; Vis igual ao Arquiteto; Rea sem mascote nem confete.

### 6.15 Recado de vazio, erro e bloqueio

- **Partes:** figura, título curto, uma frase, uma ação, Ouvir.
- **Usar:** nada para mostrar, não abriu, ainda trancado. **Não usar:** para falha pequena que não tira a criança da tela
  (essa é um aviso na própria linha).
- **Texto:** diz o que aconteceu e que está tudo guardado. Sem "Ops!" e sem emoji.
- **Base:** `ExploradorRecado` (`pagina.tsx:367-420`).
- **Substitui:** `FaiscaVazio`, `KidsRecado`, `KidsLockedLesson`, textos soltos de vazio, `HomeRetry` sublinhado.
- **Por faixa:** igual, com "Chamar um adulto" em Faí e Exp e sem Zappy no Realizador.

### 6.16 Certificado

- **Partes:** moldura, curso, data, "Baixar", próximo certificado.
- **Estados:** nenhum ainda, pronto, baixando, não veio, revogado.
- **Base:** `K/explorador/espaco/certificados.tsx`.
- **Substitui:** a roupa de `MS/own-certificates.tsx` no Kids e o cartão de `MS/certificate-block.tsx`.
- **Por faixa:** igual; copiar link a partir do Arquiteto.

### 6.17 Selo de estado

- **Função:** Feita, Agora, Depois, Trancada, Para relembrar.
- **Cores:** feita #005639 sobre #dcf0e4 (contraste 7,4). A versão #0b7a54 dá 4,49 e fica no limite.
- **Base:** `curso-do-explorador.tsx`. **Substitui:** o SELO de `explorador-curso.tsx` e os de `curso-faixa.tsx:37-46`.
- **Por faixa:** igual.

---

## 7. Defeitos de acabamento

### 7.1 Os cinco apontados pela Helena

**Ícone de traço preenchido.** Nenhuma mancha igual à do "check" encontrada nesta área. Os ícones preenchidos aqui
são silhuetas: Play, Star, Flame, Zap, Heart e Pause. Dois cuidados:
- Eles levam o preenchimento e também o traço da biblioteca de ícones, o que engrossa a figura e arredonda os cantos
  (por exemplo `faixa/aprender-faixa.tsx:387`, `trail-step.tsx:228`, `course-trail.tsx:119`). Correção: definir um
  Play, uma estrela, um raio e uma chama da plataforma, sempre iguais.
- O raio aparece cheio em umas telas e de contorno em outras (ver 2.11). Correção: um só.

**Zappy 3D.** Nesta cópia, `/zappy/*.webp` **já é flat 2D**: abri `happy.webp`, e a troca entrou em 24/12 às 9h14
(`90fd55bc7e`), que já está na `origin/staging`. O Zappy animado (`public/edisvg/happy...webp`) também é flat, com o
mesmo desenho em outra proporção. Os jogos leem esse mesmo endereço (`K/computacao/tela.ts:68`).
- O nome do arquivo não mudou. Pode ser que a tela vista ainda usasse a imagem antiga guardada pelo navegador ou uma
  publicação anterior. **Não confirmado.** Correção sugerida: pôr versão no nome do arquivo.
- Zappy no Realizador, onde não deveria haver: conclusão da aula (`celebration.tsx:78`) e sondagem
  (`K/realizador/sondagem.tsx:231`, 170px).
  O mesmo `ZappyGrande` aparece nas telas do simulado do Arquiteto (`telas-arquiteto.tsx:311, 706, 734`), que o
  Realizador herda: se ele some para o Realizador, **não confirmado**.

**Bico do balão solto.** Confirmado.
| Onde | Faixa | O que acontece | Correção |
| --- | --- | --- | --- |
| `UI/faixa-faisca.css:200-225` (`.fx-balao::before`) | Faí e Exp, em toda fala com `ZappyFala` ou `ExploradorHeroi` | quadrado girado com uma sombra só de um lado; o contorno e o degrau do balão não continuam no bico | balão da ficha 6.4 |
| `faisca-parts.tsx:116-118` | Faí e Exp, celular | o balão pode cair para baixo do Zappy e o bico segue apontando para a esquerda, para o vazio | bico para cima nesse caso |
| `faisca-home.tsx:168, 181` | Faísca | fala do Zappy em pílula branca, sem bico | usar o balão |
| `faisca-aprender.tsx:268-285` | Faísca | igual | igual |
| `CSS/trilha.css:78-93` | Faí a Inv | "Começar" sem bico para o selo | bico para baixo |
| `pecas.tsx:305-336`, `pecas-construtor.tsx:571-590` | simulados | balão sem bico | usar o balão |

**Voz antiga.** Três caminhos no código fazem a fala trocar para a voz do aparelho:
| Onde | Quando | Efeito | Correção |
| --- | --- | --- | --- |
| `MS/zappy-ouvir-button.tsx:58` com `member-shell/src/lib/zappy-greeting.ts:55-63` | o nome da criança não está no catálogo de saudações | **a fala inteira do topo do Início** sai na voz do aparelho, não só o nome. Vale para Faí, Exp, Con, Inv, Arq e Início comum | falar a saudação sem o nome na voz do Zappy |
| `APP/layout.tsx:327` com `use-narracao-zappy.tsx:111-114` | no staging, quando o áudio não vem do servidor | qualquer fala pode trocar de voz no meio da tela. Fora do staging, o Ouvir fica indisponível, menos na saudação, que também cai na voz do aparelho | tirar a troca também no staging. É a causa provável do "Onde guardar?"; não confirmei no ar |
| `faisca-home.tsx:361-367`, `criar.tsx:311-316` | nome de criação escrito pela criança | voz do aparelho ao lado da voz do Zappy | é uma regra de privacidade: decidir se o Ouvir do nome continua |

**Criança genérica.** Nenhuma imagem de criança genérica encontrada no Início, Aprender, trilha, curso e aula. As
figuras de `/ilustra` nesta área são Dedé e Debinha em flat 2D (`dede-flat*`, `debinha-flat*`) e Helena. Não abri as
capas dos cursos nem as cenas das aulas, que vêm do conteúdo: **não confirmado**.

### 7.2 Outros problemas de layout visíveis no código

| Problema | Onde | Faixa | Correção |
| --- | --- | --- | --- |
| Nome da aula com 12px, em 96px de largura e cortado em duas linhas | `course-trail.tsx:122-131` | Arq, Vis, Rea | caminho da ficha 6.6 |
| Balão do nó do curso com 11px | `UI/creator-theme.css`, `.kids-balloon` | Arq, Vis, Rea | mínimo de 14px |
| Nome da etapa e "Começar" caem para 12px em celular até 390px; em 360px outra regra pede 17px | `trilha.css:194-198, 304-308, 318-320, 382-403` | Faí a Inv | uma regra só, mínimo de 15px |
| Nome da criação cortado com reticências | `faisca-home.tsx:357`, `arquiteto-home.tsx:385, 462` | Faí, Arq | duas linhas |
| Contador e etiqueta da lista de aulas com 11px | `outline.tsx:68, 82` | todas | mínimo de 13px |
| Etiquetas dos blocos da aula com 12px, também na Faísca | `blocks.tsx:97` | todas | tamanho da faixa |
| Textos de 12px no quiz e nos certificados | `quiz.tsx:308-316, 391`, `own-certificates.tsx:224` | todas | tamanho da faixa |
| Avaliação do curso com textos de 14px e janela comum | `course-rating-flow.tsx:300-344` | todas menos Exp | a do Explorador |
| Botão "Avalie este curso" com letra de 12px em maiúsculas, sem o tamanho da faixa | `course-rating-flow.tsx:262` | todas | botão da faixa |
| Abas com 40px | `arquiteto-vista-aulas.tsx:54` | Arq | 44px |
| "Abrir" do baú com 40px | `track-chest.tsx:293` | Faí a Inv | tamanho da faixa |
| "Fechar e voltar à trilha" sem altura mínima | `library-step.tsx:133-139` | seis faixas | retirar, já há voltar |
| "Ver o placar" com 40px | `home/track-home-cards.tsx:89` | sem uso | retirar com o código |
| Linhas da lista de aulas com 40px | `outline.tsx:128` | todas | 44px |
| "Próxima" branca sobre #58a700: contraste 3,0 com letra de 17px | `faixa-aula.css:127, 134-135` | Con, Inv | verde #0b7a54 ou o azul da ação |
| Check branco sobre #2fbf71: contraste 2,4 | `trilhas/[id]/page.tsx:233`, `seu-dia.tsx:203` | Faí a Arq | verde #0b7a54 |
| Chama branca sobre #ff9600: contraste 2,2 | `seu-dia.tsx:146` | Con, Inv, Arq | chama escura |
| Aula trancada com 60% de opacidade e sem explicar na tela | `curso-faixa.tsx:59-61` | Faí | escrever o motivo; Con e Inv também só têm o texto para leitor de tela |
| A mesma capa em todas as aulas | `curso-do-explorador.tsx:316` | Exp | capa da aula ou o número grande |
| Curso da Faísca sem "Continuar": a criança precisa achar o bloco azul | `faisca-curso-heroi.tsx` | Faí | botão no herói |
| Título do curso com 18 a 28px, menor que os títulos das seções | `cursos/[slug]/page.tsx:137` | Vis, Rea | topo da ficha 6.3 |
| Topo da aula preso a 860px; o 1100px escrito por dentro não vale | `lesson-player-client.tsx:552` | todas | uma largura só |
| Dois voltares para o mesmo lugar | `library-step.tsx:47-54, 133-139` | seis faixas | um só |
| Dois botões de ajuda na mesma tela | topo e rodapé da aula | Con, Inv | um só |
| Aula trancada sem caminho para a aula que falta | `kids-locked-lesson.tsx` (versão comum) | Faí, Con, Inv, Vis, Rea | botão "Ir para a aula anterior", como no Arquiteto |
| Mensagem de erro com "Ops!" e emoji | `APP/error.tsx:63-77` | Con a Rea | recado da ficha 6.15 |
| Menu da esquerda some no simulado | `useTelaCheia` (`K/faisca/faisca-jogos.tsx:973-979`), usado nos seis `K/<faixa>/simulado-tela.tsx` | seis faixas | manter o menu, como foi pedido para jogos e atividades |
| Baú do Realizador com cor própria #0e7c86 | `track-chest.tsx:524` | Rea | cor da ação |

---

## 8. Dúvidas reais

1. O caminho em S vale também para Arquiteto, Visionário e Realizador? O relatório parte de que sim, mais compacto.
2. Dentro do curso, as aulas ficam em cartões nas sete ou em caminho? Hoje são cartões até o Inventor e caminho depois.
3. Continuar tem uma cor só em todas as faixas? Hoje são três.
4. O simulado mantém o menu da esquerda, como os jogos, ou é a exceção por ser prova?
5. Matemática e Educação financeira, abertas pela trilha, mostram o mapa em todas as faixas, como no Explorador?

---

## 9. O que não foi conferido

- Nenhuma tela foi aberta. Sobreposição, espaço vazio e quebra de linha só foram apontados quando o código basta.
- As cenas das bibliotecas e os jogos são de outra área.
- Não segui linha a linha os editores dentro da aula (Estúdio, Pinta, Molda, Pensa), só a moldura em volta.
- Cascas do simulado: li a barra, o balão, os botões e a abertura; não comparei cada tela de questão e correção.

---

## Anexo A. A aula e o caminho, em detalhe

### A.1 O que a aula tem de igual nas sete

- A ordem: retomar, topo, partes, blocos, rodapé fixo, conclusão.
- Os blocos (`MS/lesson-ui/blocks.tsx:118-228`) com a mesma etiqueta em cima: O Zappy fala, Responda, Assista,
  Escute, Crie, Desenhe, Modele, Organize suas ideias, Leia o livro, Conquiste, Consulte, Jogue, Em breve.
- O portão do vídeo, o quiz (perguntas, correção, "Meta: N% de acertos"), os materiais, os objetivos do projeto.
- O rodapé: Anterior, Preciso de ajuda, Próxima, com a faixa "Para seguir" em cima. A exceção é o Explorador, que
  não tem a ajuda no rodapé.
- A lista de aulas ao lado (`MS/lesson-ui/outline.tsx:33-150`).
- A largura do conteúdo: topo limitado a 860px (`lesson-player-client.tsx:552`).

### A.2 O que varia, e se ajuda

| Detalhe | Ajuda a faixa? | Leitura |
| --- | --- | --- |
| Tamanho dos botões do rodapé (64, 60, 52px) | sim | é a escada. Falta o degrau seguinte: Arq, Vis e Rea caem todas em 44px |
| Barra do topo: estrelas, partes, contínua | em parte | estrelas na Faísca ajudam. Partes no Explorador ajuda. Voltar à contínua no Construtor perde informação; no Arquiteto a parte volta como texto |
| Moedas no topo da aula | sobra | aparece em Exp, Con e Inv, some em Arq. Não ajuda a fazer a aula |
| "Me ajuda" no topo e no rodapé | sobra | Con e Inv têm o mesmo botão duas vezes |
| Janela de ajuda do Explorador | ajuda | é a mais clara. Merece valer para todas |
| "Próxima" verde ou azul | sobra | a cor muda no meio da escada sem motivo pedagógico |
| "Concluir aula" azul ao lado da "Próxima" verde | sobra | é a mesma ação de seguir |
| Alternativas em 72 e 60px | sim | de Arq em diante faltou definir |
| Previsão com figura (Explorador) | ajuda | a Faísca, que lê menos, não tem. É o contrário do esperado |
| Resposta certa ou errada embaixo da tela | ajuda | falta em Arq, Vis e Rea: baque |
| Texto "Tentar de novo" e "Testar de novo" | ajuda | no projeto, "testar" é mais certo |
| Plano do projeto | ajuda | escada boa em Exp, Con e Inv. Some no Arquiteto |
| Material em linha grande (Explorador) | sobra | as outras deveriam ter a mesma linha, em outro tamanho |
| "Para seguir" em lista aberta (Explorador) | em parte | bom para quem lê pouco. A Faísca também lê pouco e não tem |
| Pergunta no fim | ajuda | três redações podem ser uma por faixa, no mesmo lugar |
| Conclusão: quatro telas | sobra na estrutura | as quatro mostram ganhos e o próximo passo. A festa pode crescer ou encolher sem trocar a tela |
| Zappy na conclusão do Realizador | sobra | a regra do Realizador é não ter mascote (`mascot.tsx:42`). A regra do CSS só esconde a imagem parada (`realizador.css:152`), e a festa usa a animada |
| Confete e festas depois da aula | em parte | hoje só o Explorador encadeia as festas |
| Seta ou X para sair | sobra | escolher um |

**Pele da aula.** `faixa-aula.css` só alcança `[data-sz-faixa]`, e esse atributo recebe `visual`, que é nulo do
Arquiteto em diante (`lesson-player-client.tsx:546`). A aula do Arquiteto fica com topo e conclusão próprios em volta
de blocos, quiz e rodapé com a cara antiga. O Visionário e o Realizador recebem, pela regra das páginas comuns, só o botão
em degradê, as abas e os cartões (`visionario.css:118-145`, `realizador.css:116-143`), não o rodapé nem o quiz.

**De onde a aula tira a faixa.** A página da aula usa duas fontes: `platform.presentationBand` para a aula trancada
(linhas 49 e 71) e `learnerToolsForSession(...).band` para o player (linhas 113 e 167). Se as duas discordarem, a
aula trancada e a aula aberta saem com caras diferentes. Não confirmei se isso acontece na prática.

### A.3 O caminho da trilha nas quatro primeiras faixas

Peça: `K/faisca/faisca-trilha.tsx`, com o CSS em `CSS/trilha.css`.

- Largura 640px, linha de 260px (Faísca) ou 228px (compacta), lados alternados, balanço de 64 a 150px (30-43).
- Curva #c9d5e6 de 22px com pontos brancos de 5px (513-522).
- Selo de 7rem, o atual com 9rem (Faísca); 6rem e 7rem (compacta); degrau 9px; feito amarelo com degrau #b98100.
- Balão "Começar" no selo atual, sem bico (`trilha.css:78-93`).
- Nome da etapa ao lado, em cartão branco quando é a atual (621-655).
- Título de unidade em carta branca: "Unidade 2 de 4 · 1 de 3" (363-385).
- Baú como último nó da unidade, 112px ou 96px (558).
- Nenhuma etapa fica trancada: a criança pode ir a qualquer uma.

O que muda entre as quatro: tamanho, estrelas ou barra, cor do banner (roxo no Inventor) e a linha dos passos (Con e
Inv). As mudanças de tamanho ajudam. O **roxo do Inventor é sobra**: roxo é a cor da biblioteca na mesma tela
(`LinhaDaBiblioteca`, #6b3fd1), então banner e biblioteca se confundem.
