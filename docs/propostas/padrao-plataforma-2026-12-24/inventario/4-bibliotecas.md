# 4. Bibliotecas de Matemática, Educação financeira e Computação nas sete faixas

Levantamento de 24/12/2026, só leitura, feito no código de `C:/Users/tocha/projects/sistema-zero-explorador`
(`82f415fbe8`, igual à `origin/staging`). Nada foi executado: o que depende de ver rodando está marcado como
"não confirmado". Qual biblioteca está publicada em cada ambiente também não foi conferido.

**Abreviações dos caminhos**

| Sigla | Pasta |
| --- | --- |
| `CK` | `packages/community-kids` |
| `K` | `CK/src/components/kids` |
| `B` | `CK/src/app/(app)/bibliotecas` |
| `T` | `CK/src/app/(app)/trilhas` |
| `P` | `CK/public` |
| `MS` | `packages/member-shell` |
| `AL` | `MS/src/components/activity-library` |
| `G` | `AL/games` |
| `CORE` | `packages/core/src/activity-games` |

Faixas: Fa (Faísca), Ex (Explorador), Co (Construtor), In (Inventor), Ar (Arquiteto), Vi (Visionário),
Re (Realizador). Níveis: B (Básico), I (Intermediário), A (Avançado).

## Em uma página

1. **As três matérias não são iguais entre si em nenhuma faixa.** São oito famílias de desenho para 63 bibliotecas
   (3 matérias, 3 níveis, 7 faixas). Dentro de uma mesma faixa a criança troca de mapa, de voltar, de botão e de cor ao
   trocar de matéria.
2. **Pela trilha, do Construtor ao Realizador, a Matemática não abre o mapa.** Abre uma lista com 77 a 270 linhas de
   texto, e cada linha leva a uma ficha e a um formulário genéricos. O mapa existe, mas quase não há caminho até ele.
3. **Os 15 mapas de Matemática do Construtor ao Realizador não têm botão de voltar.**
4. **O menu lateral some em parte das bibliotecas e fica em outras**, por três regras diferentes no código. Em Finanças, do
   Explorador ao Realizador, ele some até no mapa.
5. **O desafio final é a única parada que sai do mundo do jogo.** Isso vale para as três matérias da Faísca e para o
   simulado de Computação do Construtor ao Realizador (seção 1.6).
6. **O padrão já existe quase todo.** O convite "Começar" no alto do mapa, o acerto sem janela e a rodada em três
   estrelas já são maioria. Falta levar às outras famílias e dar a todas a mesma moldura.
7. **Nenhum jogo em iframe, na Vila ou em Finanças usa Dedé, Debinha, Helena ou Júlio.** Todos têm criança genérica.

---

## 1. Telas e estados

### 1.1 As oito famílias de desenho

| Nº | Família | Quem usa | Onde é desenhada | Como entra na página |
| --- | --- | --- | --- | --- |
| 1 | Ilhas | Mat. Fa (B, I, A); Fin. Fa (B) | `K/faisca/faisca-mapa.tsx` e `K/faisca/faisca-jogos.tsx` | React |
| 2 | Planos | Fin. Fa (I, A) | `K/faisca/mapa-dos-planos.tsx`, `MS/src/styles/faisca-planos.css`, `G/plano-stage.tsx`, `G/decisao-stage.tsx` | React |
| 3 | Expedição dos Números | Mat. Ex (B, I, A) | `K/faisca/faisca-mapa-expedicao.tsx` | React |
| 4 | Vila das Moedas | Fin. Ex (B, I, A) | `G/vila/board.js` | caixa isolada dentro de uma janela de tela inteira |
| 5 | Quadro de Finanças | Fin. Co, In, Ar, Vi, Re | `G/construtor-financeira/board.js`, `arquiteto.js`, `arquiteto-intermediario.js` | caixa isolada dentro de uma janela de tela inteira |
| 6 | Quadro de Matemática | Mat. Co, In, Ar, Vi, Re | `P/mat-construtor/` (e uma subpasta por nível) | iframe |
| 7 | Computação | Comp. nas 7 faixas | `P/computacao-*/` (Fa e Re compartilham estilo; as outras têm um CSS por nível) | iframe |
| 8 | Genérico | tudo o que não é reconhecido como jogo | `K/band-tracks/library-step.tsx`, `B/atividade/[activityId]/activity-sheet.tsx`, `AL/activity-player.tsx` | React |

A escolha entre elas está em `B/[libraryId]/library-activities.tsx`: Computação (98-109), espera (110),
Finanças Co a Re (111-126), Matemática Co a Re (127-136), Vila (137-153), ilhas e expedição (154-163), lista (164-180).

### 1.2 Entrada e listas

| Tela ou estado | Fa | Ex | Co | In | Ar | Vi | Re |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/bibliotecas` | manda para `/trilhas` (`B/page.tsx:10-12`) | igual | igual | igual | igual | igual | igual |
| Etapa da trilha, Matemática | mapa embutido abaixo de um cabeçalho de lista (`library-step.tsx:79-84`) | mapa inteiro (`T/[id]/biblioteca/[libraryId]/page.tsx:48-57`) | **lista genérica** | **lista genérica** | **lista genérica** | **lista genérica** | **lista genérica** |
| Etapa da trilha, Finanças | mapa embutido abaixo de um cabeçalho de lista | mapa inteiro | **lista genérica** | **lista genérica** | **lista genérica** | **lista genérica** | **lista genérica** |
| Etapa da trilha, Computação | mapa inteiro (`page.tsx:39-47`) | mapa inteiro | mapa inteiro | mapa inteiro | mapa inteiro | mapa inteiro | mapa inteiro |
| Etapa com uma atividade só (desafio, simulado) | **lista genérica** de uma linha | direto na ficha (`page.tsx:48-57`) | **lista genérica** de uma linha | igual ao Co | igual ao Co | igual ao Co | igual ao Co |
| Lista: linha feita, por fazer, bloqueada | "Feita", "Começar", "Ainda não" (`library-step.tsx:85-131`) | comum | comum | comum | comum | comum | comum |
| Botão da linha | `fx-botao` | `fx-botao` | `fx-botao` | `fx-botao` | `aq-botao` | `kids-3d` | `kids-3d` |
| Biblioteca sem atividade | `FaiscaVazio` (`library-activities.tsx:227`) | `KidsEmptyState` (`:229`) | comum | comum | comum | comum | comum |
| Busca e filtros | não tem | só na Vila: "Todas as missões" (`G/vila/board.js:3443-3500`) | não tem | não tem | não tem | não tem | só em Matemática: busca e "Pendentes" (`P/mat-construtor/realizador-basico/jogos.js:1905+`) |
| Diagnósticos e simulados (`B/[libraryId]/avaliacoes/page.tsx`) | comum | comum | comum | comum | comum | comum | comum |

A classe do botão por faixa está em `library-step.tsx:39-44`. Só a próxima linha tem o botão "Começar". Nas outras, "Ainda não" parece
bloqueio, mas o nome continua sendo um link que abre a atividade (`:97-103`): o texto diz uma coisa e a tela faz outra.

**Tamanho das listas genéricas de Matemática na trilha** (contagem dos planos em
`docs/aulas-interativas/<faixa>/matematica-olimpica/trilha.json`):

| | Co | In | Ar | Vi | Re |
| --- | --- | --- | --- | --- | --- |
| Básico | 120 | 163 | 179 | 194 | 198 |
| Intermediário | 162 | 216 | 241 | 270 | 192 |
| Avançado | 77 | 115 | 138 | 150 | 108 |

São linhas como "Básico · Desafio 87". O mapa correspondente tem 25 paradas (35 no Visionário Intermediário).
Ele só abre pelo endereço `/bibliotecas/<id>`: pelo "Treinar" do simulado (`CK/src/lib/simulado-treino.ts`), pelo tablet da
escola (`CK/src/components/escola/activities-view.tsx:194`), pelo seletor de nível e pela volta de uma atividade aberta
sem origem (`CK/src/lib/activity-return.ts:12-16`).

### 1.3 Mapa por matéria e faixa

**Matemática**

| | Fa | Ex | Co | In | Ar | Vi | Re |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tipo | ilhas | expedição | estrada com 5 ilhas | herda do Co | herda do Co | herda do Co | **painel com lista de linhas** |
| Paradas (B, I, A) | 13, 13, 13 | 32, 32, 32 | 25, 25, 25 | 25, 25, 25 | 25, 25, 25 | 25, 35, 25 | 25, 25, 25 |
| Voltar | 56 no celular, 68 (`faisca-mapa.tsx:638-646`) | igual (`faisca-mapa-expedicao.tsx:418-426`) | **não tem** (`P/mat-construtor/mapa.js:1527-1569`) | **não tem** (`inventor/mapa.js:3060+`) | **não tem** | **não tem** | **não tem** (`realizador-basico/jogos.js:1905+`) |
| Plaquinha | pílula azul `#1b5cf3`, sem subtítulo | verde `#0c7a55`, "Expedição dos Números" e "Matemática · Explorador · Básico" | título em texto | igual ao Co | igual | igual | migalhas "Matemática > Realizador > Básico" |
| Convite para começar | não tem | botão fixo embaixo, verde (`:196-228`) | `#goMap` no alto, com Zappy | igual | igual | igual | cartão de destaque com o propósito do jogo |
| Estrelas | só o número | "N / total" | "N / 75" | "N / 75" | "N / 75" | "N / 75" | "Rodadas N / 75" em barra |
| Nome da parada | **não aparece** (`faisca-mapa.tsx:396-504`) | aparece, com número "01" (`:360-373`) | aparece | aparece | aparece | aparece | aparece, em linha |
| Zappy | animado (`:531`) | animado (`:92`), com Dedé na parada de agora | parado | parado | parado | parado | não tem |
| Para o adulto | não tem no mapa | gaveta (`:480-528`) | não tem no mapa | não tem | não tem | não tem | "Como usar" |
| Níveis | pílulas (`:694-737`) | pílulas, na linha de baixo | pílulas da página | igual | igual | igual | igual |
| Menu lateral | aparece | aparece | aparece | aparece | aparece | aparece | aparece |

**Educação financeira**

| | Fa B | Fa I e A | Ex | Co | In | Ar | Vi | Re |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tipo | ilhas | planos | vila com bairros | estrada com 2 abas | igual ao Co | igual ao Co, com rotas | igual ao Ar | igual ao Ar |
| Paradas | 9 | 17 atividades em 9 paradas (I) | 44 | 44 | 46 | 48 | 48 | 48 |
| Voltar | 56 e 68 | próprio, **sempre a `/bibliotecas`** (`mapa-dos-planos.tsx:131`) | próprio, volta à trilha | "Voltar às bibliotecas", **sempre** (`K/construtor/financeira.tsx:190`, `board.js:508`) | igual | igual (`arquiteto.js:781`) | igual | igual |
| Plaquinha | pílula verde `#0d874b` | cabeçalho verde `#0b7a54` | verde `#087b55` | "Mapa de atividades" | igual | igual | igual | igual |
| Convite | não tem | botão azul no painel do lado (`:282-289`) | painel de missões ao lado | `#goMap` no alto | igual | igual | igual | igual |
| Estrelas | só o número | "Rodada N" | "N / 132" | "N / 132" | "N / 138" | "N / 144" | "N / 144" | "N / 144" |
| Menu lateral | aparece | aparece | **some** (`G/vila/screen.tsx:26-32, 72-99`) | **some** (`G/construtor-financeira/screen.tsx`) | **some** | **some** | **some** | **some** |

**Computação**

| | Fa | Ex | Co | In | Ar | Vi | Re |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Tipo | 3 ilhas com 2 paradas cada | vila com 6 paradas em 2 linhas | feira em 3 partes | linhas, uma por missão, com 3 passos | igual ao In | trilhas com barra de progresso | **grade de cartões** |
| Paradas (B, I, A) | 6, 6, 6 | 6, 6, 6 | 6, 10, 10 | 4, 6, 6 | 6, 10, 10 | 8, 10, 7 | 6, 6, 6 |
| Voltar | 62 (`P/computacao-faisca/style.css:150`) | próprio, `.btn` de 45 no mínimo | próprio, borda 2 `#a9c2fa` | próprio | igual ao In | borda 1, canto 12 | link em texto "← Trilha" |
| Convite | no alto, "Vamos brincar? Acenda o farol" (`jogos.js:468-510`) | no rodapé, com Zappy (`jogos.js:640-785`) | no alto, `jump` (`jogos.js:448-530`) | no alto, `jump` | no alto, `jump` | no alto | faixa com Zappy e barra |
| Cor | roxo na plaquinha, azul na ação | verde `#0c7a55` | azul | roxo `#6a3fd2` | roxo `#6a3fd2` | cinza azulado | verde `#006c60` |
| Extras | não tem | não tem | "Meu guia" | "Diário" | "Diário" | "Meu diário" | "Meu registro" |
| Menu lateral no mapa | aparece | aparece | aparece | aparece | aparece | aparece | aparece |

### 1.4 Abertura, jogo e fim

| Estado | Ilhas e expedição (Fa, Ex) | Planos (Fa) | Vila (Ex) | Finanças Co a Re | Matemática Co a Re | Computação |
| --- | --- | --- | --- | --- | --- | --- |
| Abertura | "Veja como joga", 3 rodadas, "Vamos!" amarelo (`faisca-jogos.tsx:598-796`) | não tem página própria; o painel do mapa faz esse papel | própria (`board.js:725-727`) | **não tem**, abre direto | **não tem**, abre direto | Fa: "Assim é o jogo" (`ilhas.js:312-333`). As outras abrem direto |
| Demonstração | animada na abertura | "Ver como" | "Ver como" | "Ver exemplo" dentro do jogo | dentro do jogo | Vi: "Passo a passo". Fa Int.: "Modelo" |
| Voltar do jogo | 56 e 68 (`faisca-game-chrome.tsx:70-228`) | próprio | próprio | 58, canto 18 (`board.js:995-1018`) | 56, canto 17,6 (`tela.html:48-57`) | um por faixa |
| Rodadas | 3 estrelas na barra | números | números e estrelas | 3 estrelas que são botões, 53 | progresso | 3 estrelas; Re "1 · fase" |
| Fala do Zappy | balão no alto, sem bico (`faisca-game-stage.tsx:423-452`) | balão no alto, sem bico | balão, sem bico (`styles.ts:59`) | balão com bico | balão com bico; do Ar em diante sem bico | Fa no alto; Ex e Co **no rodapé**; In, Ar e Vi no alto; Re não tem |
| Dica | "Dica", 72 por 80, embaixo à esquerda | "Pista" | "Pista" | só ícone, 68 por 64 | só ícone | Ex e Co **no alto**; In e Ar vira "Tarefa"; Re "Pista" |
| Recomeçar | "Recomeçar", rosa | "Reiniciar" | "Reiniciar" | só ícone, `#c8246f` | só ícone | Fa "Recomeçar"; Ex não tem; In e Ar "Reiniciar rodada" só ícone; Re "Recomeçar etapa" |
| Ação principal | "Conferir", cor da ilha, 80 e 96 | "Pronto!" | "Pronto!", "Conferir" ou "Explicar" | "Conferir", com o "✓" escrito em texto | "Conferir", com o "✓" escrito em texto | "Conferir", "Testar", "Executar", "Simular" |
| Resposta certa | **janela** "rodada vencida" (`faisca-game-chrome.tsx:231-367`) | janela | janela `win()` (`board.js:2885-2895`) | **sem janela**: "★ Estrela conquistada" (`:1145-1154`) | **sem janela**: "Muito bem!" e o botão vira "Continuar" (`mapa.js:1450-1800`) | **sem janela** (`jogos.js:705-707`); fim em janela |
| Resposta errada | balão âmbar e peça marcada | balão âmbar | faixa `#fff1cf` com letra `#70300e` | balão âmbar | balão âmbar | balão âmbar; Re mensagem em texto |
| Sair no meio | janela "Quer parar agora? O jogo fica guardado." (`:370-420`) | igual | sai e guarda | sai e guarda | sai e guarda | sai e guarda |
| Fim do jogo | 3 estrelas, "Você fez o jogo todo!", "Próxima parada", "Voltar ao mapa", "Jogar de novo" (`faisca-jogos.tsx:803-970`) | painel do mapa | janela | "Atividade completa!" no balão | "Próximo jogo", "Ver mapa" | janela "Missão cumprida!", "Atividade concluída!" ou "Ver conquista" |
| Fim do mapa | "Você terminou a trilha inteira!" | "Abrir o baú" (`mapa-dos-planos.tsx:282-289`) | "Mapa completo" | "Mapa completo · N estrelas!" | "Ver mapa" | "Vila completa!", "Feira completa!" |
| Área do adulto | gaveta "Para o adulto" | igual | "Para o adulto" | "Para a família"; Re "Como praticar" (`arquiteto.js:1466, 2055`); **some abaixo de 740** | "Para o adulto"; Vi "Revisar o plano" (`K/construtor/matematica/tela.ts:84`) | "Para o adulto"; Re "Meu registro" |
| Caderno | não tem | não tem | não tem | "Caderno" | Re: "Diário e rascunhos neste navegador" | Co guia; In, Ar e Vi diário |

### 1.5 Menu lateral: aparece ou some

| Situação | Mapa | Abertura, jogo e fim | Regra e arquivo |
| --- | --- | --- | --- |
| Mat. Fa e Ex; Fin. Fa | aparece | **some** | `useTelaCheia` marca `html[data-faisca-tela-cheia]` (`K/faisca/faisca-jogos.tsx:973-1010`); o CSS esconde menu e topo (`CK/src/app/faisca.css:308-314`) |
| Fin. Ex (Vila) | **some** | **some** | janela de tela inteira `showModal()` (`G/vila/screen.tsx:26-32, 72-99`) |
| Fin. Co, In, Ar, Vi, Re | **some** | **some** | janela de tela inteira `showModal()` (`G/construtor-financeira/screen.tsx`) |
| Mat. Co, In, Ar, Vi, Re | aparece | aparece | iframe dentro da página (`K/construtor/matematica/mapa.tsx:186-201`) |
| Comp. Fa, Co, In, Ar, Vi, Re | aparece | aparece | iframe dentro da página (`K/computacao/mapa.tsx`) |
| Comp. Ex | aparece | **some** | só o Explorador liga a tela cheia (`K/computacao/mapa.tsx:86-96`) |
| Simulados | não se aplica | **some** | `FaiscaTelaDeJogo` no Ex; `useTelaCheia` em `K/<faixa>/simulado-tela.tsx` (Co:19, In:20, Ar:21, Vi:21, Re:25) |
| Lista, ficha e formulário genéricos | aparece | aparece | páginas comuns |

Pedido da Helena: o menu fica visível também nos jogos. O caminho já existe em Matemática Co a Re e em Computação.
Falta tirar `useTelaCheia` dos jogos e trocar as duas janelas de tela inteira por conteúdo dentro da página.
No celular o menu já é uma barra, então o que muda é a altura útil do jogo: o jogo passa a caber em
"altura da tela menos topo menos barra", como a Computação faz hoje com `h-[calc(100dvh-9.5rem)]` (fim de
`K/computacao/mapa.tsx`).

### 1.6 Desafio final das trilhas (pedido novo)

A Helena mostrou o de Computação da Faísca. O que ela viu é o caminho genérico inteiro: lista, ficha e formulário.

#### (a) Quem cai no caminho genérico

| Matéria e faixa | Biblioteca | Conteúdo | Por que cai no genérico |
| --- | --- | --- | --- |
| Computação Fa | "Desafio final de Computação" | 6 perguntas, 3 alternativas, modo treino | `faiscaGameMechanic` só aceita passos `faisca_game` (`K/faisca/faisca-jogos.tsx:367-377`); aqui os passos são `choice` |
| Matemática Fa | "A feira das brincadeiras" | 6 perguntas, 3 alternativas, modo treino | igual |
| Finanças Fa | "Desafio das pequenas escolhas" | 6 perguntas, 3 alternativas, modo treino | igual |
| Computação Co, In, Ar, Vi, Re | "Simulado final de Computação" | 9 perguntas, 4 alternativas e "Deixar em branco" | `lerSimulado` devolve vazio para Computação fora do Explorador (`AL/explorador-simulado/modelo.tsx:162-165`) |
| Missão Saber Co, In, Ar, Vi | "Percursos de avaliação": diagnóstico e avaliação formativa | 12 perguntas, 3 alternativas | do Construtor em diante a tela de simulado exige 5 alternativas (`modelo.tsx:148-154` e a conferência logo abaixo) |
| Matemática Co, In, Ar, Vi, Re | todas as 77 a 270 atividades abertas pela lista da trilha | número, escolha, argumento, laboratório | a etapa abre a lista, e não o mapa (seção 1.2) |
| Qualquer faixa | atividade com mais de uma forma de fazer | | `sheet.variants.length > 1` zera o jogo (`activity-sheet.tsx:354`) |
| Qualquer faixa | atividade aberta na sala da escola (`sharedSessionId`), versão retirada, estado fora do comum | | condições de `B/tentativa/[attemptId]/attempt-player.tsx` |

**Não caem** no genérico, porque a tela de simulado da faixa os reconhece: o simulado de Computação do Explorador
(15 perguntas), a "Revisão final" de Finanças do Ex ao Re (15 ou 20 perguntas, 5 alternativas e "em branco") e as provas
Canguru, Mirim e OBMEP. A abertura delas pela trilha, porém, ainda passa pela lista de uma linha, menos no Explorador.

Duas observações sobre os textos do desafio:
- Computação Fa, pergunta 3, cita **Lia**. Finanças Fa cita **Dedé e Debinha**, que é o certo.
- Matemática Fa tem uma pista por pergunta. Computação e Finanças não têm nenhuma, então o botão "Ver uma pista" não aparece.

#### (b) Todos os estados desse caminho

| Passo | Estado | O que aparece | Arquivo |
| --- | --- | --- | --- |
| 1. Lista | por fazer | "Voltar à trilha" em link azul, cartão "Biblioteca inteira", uma linha com "Começar", "Fechar e voltar à trilha" embaixo | `library-step.tsx:47-139` |
| | feita | selo "Feita" verde na mesma linha | `:85-131` |
| | bloqueada | "Ainda não" em cinza | `:85-131` |
| 2. Ficha | esperando | fundo sem cabeçalho, com a espera "Abrindo a atividade" | `activity-sheet.tsx:213-218` |
| | falhou | "A atividade não abriu", com tentar de novo | `:202-211` |
| | pronta | título "Atividade", "Cerca de 15 minutos", "Para computador, tablet, celular", "6 etapas", "O que você vai fazer", **segundo "Começar"** | `:410-490` |
| | formas de fazer | escolha "Como você quer fazer" e "Conferindo essa forma de fazer..." | `:410-490` |
| | em andamento | o botão vira "Continuar de onde parei" | `:410-490` |
| | já feita | **a ficha não diz que já foi feita**: mostra "Começar" de novo | `:410-490` |
| | retirada | Fa: "Esta atividade mudou."; outras: "Esta versão foi substituída..." | mesmo arquivo |
| | sem licença | Fa: "Esta atividade não abre agora."; outras: "Esta biblioteca não está liberada para você agora." | mesmo arquivo |
| | erro ao começar | "Não deu para começar agora." | mesmo arquivo |
| 3. Tentativa | esperando ou falhou | fundo sem cabeçalho e outro Voltar (`KidsBackButton`) | `attempt-player.tsx:88-109` |
| | em andamento | "Níveis 0 a 1", "Em andamento", "Pausar", abas "1 · Situação 1" | `AL/activity-player.tsx:520-1000` |
| | pausada | "Em pausa" e "Continuar" | idem |
| | escolhendo | rádio, letra, texto; "Salvar resposta" e "Conferir resposta" lado a lado; duas caixas "Recebi ajuda..." | `AL/activity-interaction-fields.tsx`, `AL/activity-interactive-workspace.tsx` |
| | mudou e não salvou | "Você mudou a resposta. Salve ou registre antes de trocar de etapa." | `activity-interactive-workspace.tsx:531` |
| | certa | caixa verde com o texto da explicação; **a criança precisa tocar na próxima aba** | idem |
| | errada | texto e "Tentar de novo" | idem |
| | outra tela mexeu | "Esta atividade mudou em outra tela..." e "Carregar resposta guardada" | `:220, 293-302` |
| | sem internet | "Não deu para guardar agora. Sua resposta continua aqui; tente de novo." | `:226` |
| | falta algo | lista "Ainda falta" | `activity-player.tsx:520-1000` |
| | pronta para entregar | "Tudo pronto. Você pode concluir a atividade.", "Concluir atividade", "Recomeçar do zero" | idem |
| | concluída | "Você concluiu esta atividade. Suas respostas continuam guardadas." **Sem festa, sem estrela, sem próxima parada** | idem |
| | aguardando, encerrada, retirada | etiqueta e aviso em texto | idem |
| | resultado do simulado de Computação | "Acertou N de 9 questões." e lista "Acertou", "Para rever", "Em branco" (`ComputingAssessmentReview`) | idem |

Do toque na trilha até a primeira pergunta são três telas, dois "Começar" e três desenhos de Voltar.

#### A tela que pisca

Lido no código, falta ver rodando:
1. A ficha monta sem dados e mostra só o fundo com a espera. A espera fica **transparente por 0,4 segundo**
   (`MS/src/components/estados/cartao-de-espera.tsx`, `APARECE_DEPOIS`), sem cabeçalho e sem Voltar.
2. "Começar" cria a tentativa e troca de página. A página nova repete a mesma sequência: vazio, espera, conteúdo.
3. Não existe `loading.tsx` dentro de `bibliotecas`. O esqueleto geral `CK/src/app/(app)/loading.tsx` pode entrar no meio,
   com um desenho que não é o desta tela.

São até quatro desenhos em sequência entre um toque e outro. A cor de fundo é quase a mesma: hoje os tons de `KidsBand` são
todos o chão da faixa, menos lilás e branco (`K/kids-band.tsx:25-31`). O que salta é o cabeçalho sumir e voltar.

#### (c) O que o código exigiria para abrir direto na tela de jogo

| Passo | O que mudar | Tamanho |
| --- | --- | --- |
| 1 | Etapa com uma atividade só abre a atividade em **todas** as faixas. Hoje a regra é só do Explorador (`T/[id]/biblioteca/[libraryId]/page.tsx:48-57`) | pequeno |
| 2 | Pular a ficha: o "Vamos!" cria a tentativa e a mesma moldura fica na tela durante a espera. `FinanceMap` já cria a tentativa sem ficha | médio |
| 3 | Reconhecer o desafio (treino, todos os passos de escolha, faixa Faísca) e abrir em `FaiscaTelaDeJogo`, com abertura, barra, palco, festa e fim que já existem | médio |
| 4 | Tela de pergunta: balão do Zappy com o enunciado, figura, três cartões grandes, Conferir. `GameStage` cuida de tudo, menos do miolo; `FaiscaCardOptions` (`G/faisca-card.tsx`) já desenha cartões A a E, mas pede as figuras de um jogo | médio |
| 5 | Seis perguntas em vez de três rodadas: a barra precisa aceitar seis pontos. Sugestão: duas perguntas por estrela, para manter as três estrelas do padrão | pequeno |
| 6 | Simulado de Computação Co a Re: liberar em `lerSimulado` e aceitar 4 alternativas e "em branco" | pequeno, com teste |
| 7 | Fim único: 3 estrelas, "Você terminou a trilha!", baú da trilha, "Voltar à trilha", "Jogar de novo" | usa `FaiscaJogoFim` |

**Outro caminho, sem código novo de tela:** refazer o conteúdo do desafio como `faisca_game` com cartão (`CORE/comum.ts:176-191`).
Abre na tela de jogo no mesmo dia, mas o cartão exige cinco alternativas (hoje há três) e as figuras são as do brinquedo
daquela rodada. Serve bem para Matemática, que já tem os brinquedos. Para Computação e Finanças o passo 3 é melhor.

#### (d) De onde podem vir as figuras

- **Figura da pergunta: pode vir do conteúdo, mas só desenhada por formas.** O campo `interaction.figure`
  (`packages/core/src/activity-interactions/figures.ts`) aceita quatro tipos: `illustration` (círculo, retângulo, polígono, linha
  e texto), `graph`, `nets` e `explorador` (desenho pronto no código, chamado pelo nome). **Não existe campo de imagem.**
- Hoje o desafio de Computação e o de Finanças usam só retângulos com texto dentro. Por isso os cartões parecem uma tabela.
  O de Matemática desenha bolinhas e formas.
- **Alternativas: o texto é obrigatório e o desenho é opcional**, mas só de duas famílias, formas e setas
  (`packages/core/src/activity-interactions/question-schemas.ts:26-31`, campo `visual`). O formulário genérico **ignora esse desenho**: não há
  nenhum uso de `visual` em `AL/activity-interaction-fields.tsx`. Só a tela de simulado o mostra.
- **Caminho recomendado:** o mesmo do Explorador. Um catálogo de figuras no código, com nome (`semente`, `cobrir-terra`, `palma`,
  `pe`, `sino`...), usado na pergunta e na alternativa. A figura fica igual em todas as telas e troca sem refazer conteúdo.
- **O que falta desenhar** para as três matérias da Faísca: 18 alternativas por desafio, 54 no total. Várias são
  aproveitáveis da arte dos jogos da própria biblioteca.

### 1.7 Baús, esperas e erros

| Estado | O que desenha | Onde | Diferença entre faixas |
| --- | --- | --- | --- |
| Espera do mapa e do jogo | "Abrindo o mapa", "Preparando o jogo", "Abrindo a atividade" | `K/faixa/esperas.tsx:216`; frases em `MS/src/components/estados/estados-da-faixa.tsx` | Fa a In com cena e Zappy; Ar e Vi cartão sóbrio; Re sem Zappy |
| Demora de 8 segundos | "Está demorando um pouco." ou "Está demorando mais que o normal" | `esperas.tsx:47-48, 240` | duas frases para o mesmo aviso |
| Mapa não abriu | Computação tem uma frase por lugar: "Não deu para abrir as ilhas agora.", "a vila", "a estação", "o parque", "a feira"... | fim de `K/computacao/mapa.tsx` | proposital, bom |
| Atividades não vieram | "As atividades não vieram agora" | `K/faisca/faisca-estados.tsx` | só Fa; as outras usam `KidsAccessUnavailable` |
| Estrelas não vieram | Finanças avisa (`board.js:2448`); Mat. Fa **mostra zero sem avisar** (`faisca-mapa.tsx:854`) | | diferença sem motivo |
| Resposta não foi | Mat. Co+: "Não consegui salvar. Confira a conexão e toque em Conferir de novo."; Comp. Re: "A confirmação não chegou. Confira de novo..." | `P/mat-construtor/mapa.js`; `P/computacao-realizador/jogos.js` | três frases para o mesmo erro |
| Retomar | `RetomarNaPlataforma` | `esperas.tsx:372` | comum |
| Baú da trilha | "Baú da unidade"; nas faixas sóbrias, "Recompensa da unidade" | `K/band-tracks/track-chest.tsx` | proposital |
| Baú no mapa | "Baú da Faísca" é a última parada de Fin. Fa I e A | `K/faisca/mapa-dos-planos.tsx:17-25, 116` | **mesma palavra para outra coisa** |

---

## 2. O que está diferente sem motivo

### 2.1 Por função

| Função | Quantos desenhos | Onde e com que medida |
| --- | --- | --- |
| **Voltar** do mapa | 9, mais 15 mapas sem nenhum | 56 e 68 com degrau 6 `#8fb6cf` (ilhas), `#b9c7dc` (expedição), `#9fd8b8` (planos); Vila; Finanças; Comp. Fa 62; Comp. Ex 45; Comp. Co, In e Ar; Vi borda 1; Re texto "← Trilha" |
| **Voltar** do jogo | 9 | 56 e 68; 58 canto 18 (Finanças); 56 canto 17,6 (Mat.); Comp. 62, 45, 44 e texto |
| **Voltar** da lista e do formulário | 3, dois na mesma tela | link azul 44 (`library-step.tsx:47-54`); texto "Fechar e voltar à trilha" (`:133-139`); `KidsBackButton` |
| Para onde o Voltar leva | 3 | trilha de origem; sempre `/bibliotecas` (planos e Finanças Co+); lugar nenhum (Mat. Co+) |
| **Ação principal** no mapa | 5 cores e 4 lugares | sem botão (ilhas); verde fixo embaixo (expedição); azul no painel (planos); no alto com Zappy (Mat. Co+, Fin. Co+, Comp. Fa, Co, In, Ar, Vi); rodapé (Comp. Ex) |
| Cor da ação principal | 6 | amarelo `#ffc02e` (abertura das ilhas), cor da ilha (jogos React), azul `#1b5cf3`, verde `#0c7a55`, verde `#006c60` (só Comp. Re), roxo `#6a3fd2` |
| Altura do Conferir | 7 | 96, 80, 76, 74, 62, 52 e o mínimo de 45 |
| **Conferir**, o nome | 5 | Conferir, Pronto!, Explicar, Testar, Executar |
| **Dica**, o nome | 3 | Dica, Pista, Tarefa |
| Dica, o lugar | 3 | rodapé à esquerda; topo; dentro do texto |
| **Recomeçar**, o nome | 6 | Recomeçar, Reiniciar, Reiniciar rodada, Recomeçar etapa, Recomeçar do zero, Jogar de novo |
| **Demonstração**, o nome | 7 | Veja como joga, Veja como, Ver como, Assim é o jogo, Ver exemplo, Passo a passo, Modelo |
| **Área do adulto**, o nome | 5 | Para o adulto, Para a família, Revisar o plano, Como praticar, Meu registro |
| **Lugar do mapa**, o nome | 6 | ilha, acampamento, bairro, parte, trilha, área |
| **Parada**, o nome | 5 | parada, missão, atividade, jogo, desafio |
| **Convite**, o nome | 4 | Vamos!, Vamos lá!, Começar, Vamos brincar? |
| **Refazer**, o nome | 4 | Rever, Jogar de novo, Refazer, Ver conquista |
| **Seguir**, o nome | 5 | Continuar, Próxima rodada, Próxima parada, Próximo jogo, Próxima atividade |
| **Fim do jogo**, a frase | 5 | Você fez o jogo todo!, Missão cumprida!, Atividade concluída!, Atividade completa!, "Atividade concluída." |
| **Ouvir** | 6 na Faísca, mais um por família de iframe | amarelo no jogo, branco na página |
| **Plaquinha** | 7 | pílula azul, pílula verde, bloco verde com subtítulo, roxa, texto, migalhas, "ATIVIDADE 1 / 6" |
| Cor da matéria | muda por faixa | Matemática é azul na Faísca e verde no Explorador; Finanças verde; Computação roxa, verde, azul, roxa, cinza e verde |
| **Estrela** vazia | 6 cores na Faísca; 3 nas outras | `#c6d0e0`, `#cbd5e1`, `#bdc6df` |
| **Placar** | 5 | número só; "N / total"; "Rodadas N / 75"; "N de M estrelas"; "N de 18 etapas" |
| **Balão** | 10 | seção 7.3 |
| **Acerto** | 2 | janela (React e Vila); sem janela (todos os outros) |
| **Vazio** | 3 | `FaiscaVazio`, `KidsEmptyState`, "Nenhum jogo encontrado. Ver todos" |
| **Abas** | 3 | níveis em pílula; "Dia a dia" e "Investigações" em Finanças; abas numeradas do formulário |

### 2.2 As maiores, em ordem de incômodo para a criança

1. Lista genérica no lugar do mapa (Mat. e Fin. do Co ao Re, pela trilha).
2. Mapa sem voltar (Mat. do Co ao Re).
3. Menu que some e volta conforme a matéria.
4. Desafio final em formulário.
5. Três nomes e três lugares para a Dica na mesma faixa. No Explorador: "Dica" embaixo em Matemática, "Pista" em Finanças,
   "Dica" no alto em Computação.
6. Na Faísca, Finanças troca de mapa, de botão e de palavras entre o Básico e o Intermediário.
7. Voltar de Finanças leva a `/trilhas` mesmo quando a criança veio de uma trilha específica (`K/construtor/financeira.tsx:190`
   e o redirecionamento de `B/page.tsx:10-12`).

---

## 3. O que muda de propósito e onde a escadinha quebra

### 3.1 De propósito, e deve ficar

- Quantidade de paradas e de texto; número da parada e subtítulo a partir do Explorador.
- O lugar da história: ilhas, vila, feira, missão, festival, cidade, cooperativa.
- Caderno, guia ou diário a partir do Construtor.
- Rotas e "Ver objetivo" a partir do Arquiteto; propósito do jogo e busca no Realizador.
- Zappy menor nas faixas mais velhas e fora das páginas do Realizador.
- Exemplo à mão dentro do jogo, no lugar da abertura completa, para quem já sabe jogar.

### 3.2 Onde quebra

| De | Para | O baque |
| --- | --- | --- |
| Fa Básico | Fa Intermediário, em Finanças | outro mapa, outra moldura, "Pronto!" no lugar de "Conferir", rodadas em números |
| Fa | Ex, em Computação | balão vai do alto para o rodapé, Dica vai do rodapé para o alto, Recomeçar some, o menu some |
| Ex | Co, em Matemática | some o mapa na trilha e entra a lista; some a abertura; somem os textos de Dica e Recomeçar; some o voltar do mapa |
| Ex | Co, em Finanças | some o mapa na trilha; muda a barra inteira |
| Co | In, em Computação | feira com medalhas vira linhas com três passos; azul vira roxo |
| Ar | Vi, em Computação | botões perdem o degrau e a borda grossa de uma vez |
| Vi | Re, em Matemática | mapa vira lista de linhas com busca, sem Zappy |
| Vi | Re, em Computação | mapa vira grade de cartões; surge um verde que não existe em outro lugar; códigos da BNCC aparecem na tela da pessoa |
| Qualquer jogo | desafio final | o jogo vira formulário |

---

## 4. Padrão sugerido

Todas as peças partem de um desenho que já existe. As medidas seguem os tokens por faixa propostos no levantamento
`1-fundamentos.md`: Voltar com 68, 58, 52, 50, 44, 44, 40 e o canto, o degrau e a borda da faixa.

### 4.1 Uma moldura para tudo

```
menu lateral | barra:    Voltar | plaquinha | progresso ...... Para o adulto | Ouvir
(sempre)     | conteúdo: mapa, abertura, jogo ou fim
             | pé:       só no jogo: Dica | Recomeçar ............ Conferir
```

| Função | Vale em todas | Base que já existe | O que varia por faixa |
| --- | --- | --- | --- |
| Menu lateral | sempre visível | comportamento de Mat. Co+ e de Computação | nada |
| Barra do mapa | Voltar, plaquinha com o nome do lugar e "Matéria · Faixa · Nível", estrelas "N / total", Para o adulto, Ouvir; níveis na linha de baixo | `ExpedicaoMapaBarra` (`faisca-mapa-expedicao.tsx:394-475`) | tamanho; Fa sem subtítulo; Re "Meu registro" no lugar de "Para o adulto" |
| Barra do jogo | a mesma, com o nome do jogo e três estrelas no lugar do placar | `FaiscaGameBar` (`faisca-game-chrome.tsx:70-228`) | tamanho |
| Voltar do mapa | quadrado branco com seta, sempre para a trilha de origem | desenho das ilhas; peça única do levantamento 1 | tamanho |
| Voltar do jogo | o mesmo quadrado, sempre para o mapa | igual | tamanho |
| Cor da matéria | Matemática azul `#1b5cf3`, Finanças verde `#0b7a54`, Computação roxo. Só na plaquinha e nos detalhes | já é assim na Faísca | nada |
| Convite do mapa | botão largo no alto, com Zappy: "Começar", "Continuar" ou "Jogar de novo", e o nome da parada | o convite da Comp. Fa; `#goMap` de Mat. e Fin. Co+ (já é a maioria) | tamanho; Re com barra de progresso e propósito |
| Mapa | lugares com nome em pílula, paradas redondas com ícone, número, nome e três estrelas, ligadas por pontilhado; última parada é o desafio final, com bandeira | mapa da Comp. Fa | seção 4.2 |
| Abertura | cena, "Veja como joga", três rodadas, "Vamos!" | `FaiscaJogoAbertura` (`faisca-jogos.tsx:598-796`) | do Co em diante só na primeira vez; depois, "Ver exemplo" na barra |
| Fala | Zappy animado e balão no alto do jogo, com bico contínuo | `GameStage` com o bico de `P/computacao-explorador/style.css:395-406` | altura; Re fala curta sem Zappy |
| Dica e Recomeçar | no pé, à esquerda, **sempre com texto** | `GameStage` | tamanho |
| Conferir | no pé, à direita, sempre "Conferir", ícone de check em traço | `GameStage` | tamanho. Quando o jogo roda algo, o botão "Testar" fica no palco e o Conferir continua no pé |
| Certo | sem janela: balão verde, festa curta, a estrela enche, o botão vira "Próxima rodada" | já é assim em Computação, Mat. Co+ e Fin. Co+ | intensidade da festa |
| Errado | balão âmbar, a peça que errou marcada, tudo continua no lugar | todos | nada |
| Sair no meio | sai na hora, guarda, e a parada mostra "Continuar" | já é assim em 4 das 6 famílias | nada |
| Fim do jogo | três estrelas, "Você fez o jogo todo!", "Próxima parada", "Voltar ao mapa", "Jogar de novo" | `faisca-jogos.tsx:803-970` | frase e festa |
| Fim do mapa | a mesma tela, com a festa maior e "Voltar à trilha" | igual | igual |
| Baú | só a recompensa da trilha | `track-chest.tsx` | Ar em diante, "Recompensa" |
| Desafio final | última parada do mapa e etapa da trilha; abre a mesma abertura e a mesma tela de jogo | seção 1.6 (c) | Fa: 6 perguntas com figuras. Ex a Re: simulado com a mesma barra |
| Lista de atividades | deixa de existir na trilha | o mapa | vira "Todas as paradas" (4.2) |
| Níveis | três pílulas na barra | já é comum | nada |
| Espera | a moldura inteira já no lugar, com o Voltar funcionando, e a cena no meio | `esperas.tsx` | nada |
| Erro | Zappy, uma frase, "Tentar de novo", na mesma moldura | `NaoAbriuNaPlataforma` (`esperas.tsx:304`) | Re sem Zappy |
| Resposta não foi | "Não consegui guardar. Toque em Conferir de novo." | frase da Mat. Co+ | nada |

**Palavras únicas:** parada, rodada, Começar no mapa, Vamos! na abertura, Dica, Recomeçar, Conferir, Próxima rodada, Próxima
parada, Voltar ao mapa, Jogar de novo, Veja como joga, Para o adulto.

### 4.2 O mapa, da Faísca ao Realizador

A ideia do mapa de Computação da Faísca que vale guardar: poucos lugares grandes, cada um com nome e cor; paradas que se
entendem pelo desenho; um caminho só; e um convite no alto que diz onde a criança está. O que não serve nas outras faixas é
o tamanho: ele tem 6 paradas, e Finanças tem até 48.

| Faixa | Um detalhe a mais em relação à anterior | Lugares e paradas |
| --- | --- | --- |
| Faísca | a base: ilhas no mar, paradas de 96 com ícone, nome embaixo, Zappy animado na parada de agora | 3 a 5 ilhas; no computador cabem na tela |
| Explorador | número na parada, subtítulo na plaquinha; o mapa pode crescer para baixo. Dedé e Debinha no caminho | 6 a 8 lugares |
| Construtor | os lugares viram seções com nome e "2 de 5"; guia no alto; abertura só na primeira vez | 5 seções de 5; Finanças em duas pílulas, "Dia a dia" e "Investigações" |
| Inventor | cada parada pode mostrar as três rodadas; diário no alto | igual |
| Arquiteto | cenário mais leve, fundo liso com ilustração só no título do lugar; "Ver objetivo" na parada | igual, com "Todas as paradas" e busca |
| Visionário | barra de progresso por lugar; Zappy só no convite | igual |
| Realizador | o convite mostra para que serve o jogo; busca e "Pendentes" sempre à vista; sem Zappy | o mesmo caminho, com paradas menores. A lista de linhas de hoje vira a vista "Todas as paradas" |

Regras para o baque não voltar:
- Entre duas faixas vizinhas mudam no máximo dois itens da tabela.
- O caminho com paradas existe nas sete faixas. A lista é uma segunda vista, nunca a primeira.
- O mapa longo se divide por lugar. Nunca passa de 10 paradas à vista sem um nome de lugar.
- Zappy e cenário diminuem aos poucos. Voltar, convite, Conferir e estrelas não mudam de lugar em nenhuma faixa.

### 4.3 Ordem de implantação que rende mais

1. Abrir o mapa em toda etapa de biblioteca e pôr voltar nos 15 mapas de Matemática. São dois consertos pequenos que tiram a
   pior quebra.
2. Menu sempre visível.
3. Barra única (mapa e jogo), primeiro nas famílias React, depois entregue às caixas isoladas e aos iframes como valores de
   tamanho e cor. A Vila já recebe de fora o rótulo do voltar.
4. Desafio final na tela de jogo.
5. Pé do jogo com os mesmos três botões e as mesmas palavras.
6. Personagens e figuras.

---

## 5. Lista de pranchas do Canvas

### 5.1 Comuns, uma vez só (mostradas em uma faixa, com nota das medidas)

1. Moldura: menu, barra do mapa, barra do jogo e pé, no computador, no tablet e no celular.
2. Mapa: parada por fazer, de agora, feita com 1, 2 e 3 estrelas, em andamento e bloqueada; lugar completo.
3. Convite do mapa: começar, continuar, jogar de novo, desafio final.
4. Troca de nível: três pílulas, com nível completo e nível ainda fechado.
5. Abertura do jogo: primeira vez, continuar e jogar de novo.
6. Jogo: parado, com uma escolha, conferindo, certo, errado, com dica aberta.
7. Recomeçar e sair no meio.
8. Fim do jogo e fim do mapa.
9. Para o adulto, como gaveta no computador e folha no celular.
10. Desafio final: abertura, pergunta, certo, errado, fim com baú da trilha.
11. Simulado: abertura, questão, pausa, revisar, entregue, correção.
12. Espera do mapa e do jogo; demora de 8 segundos.
13. Erros: mapa não abriu, jogo não abriu, estrelas não vieram, resposta não foi guardada.
14. Bloqueios: sem licença, atividade substituída, biblioteca sem atividade.
15. "Todas as paradas": lista, busca, pendentes e nenhum resultado.

### 5.2 Por faixa

Para cada uma das sete faixas:

| Prancha | Quantas |
| --- | --- |
| Mapa de Matemática, de Finanças e de Computação lado a lado | 3 |
| O mesmo mapa no celular (uma matéria) | 1 |
| Abertura | 1 |
| Um jogo de cada tipo de interação que a faixa tem (5.3) | 6 a 8 |
| Fim do jogo e fim do mapa | 2 |
| Desafio final ou simulado: abertura e uma pergunta | 2 |
| "Todas as paradas" (do Construtor em diante) | 1 |

Só na Faísca: um mapa de Finanças Intermediário no desenho das ilhas, para mostrar que os "planos" entram no padrão.
Só no Realizador: Matemática e Computação no caminho, com o painel de hoje como segunda vista.

### 5.3 Tipos de interação e o exemplo de cada um

| Tipo | O que a pessoa faz | Matemática | Finanças | Computação | Faixas |
| --- | --- | --- | --- | --- | --- |
| 1. Contar e juntar | levar peças a um lugar | Cada passarinho no seu ninho; O barquinho dos sapos | Troca-troca; A feira da vila | Prepare a mesa | Fa, Ex |
| 2. Encaixar e montar | girar, arrastar, cobrir | Gira e encaixa; Cobrir sem buraco; Oficina de peças | não tem | A planta da feira; Um piso inteiro | todas |
| 3. Classificar | separar em grupos | A pesquisa da escola | A mochila de Lia; Preciso agora? | Onde guardar?; O que dá para tocar? | Fa a In |
| 4. Ordenar | pôr em ordem | O que vem primeiro?; Meu mapa de viagem | O que vem primeiro? | A história do tucano; Fichas de missão | todas |
| 5. Ligar pares | unir dois lados | Quem mora em cada casa? | Quem define a Selic?; O caminho do Pix | A mesa dos sons; Conexões da turma | todas |
| 6. Programar um caminho | montar passos e testar | Zappy volta pra casa; Comandos do robô | não tem | O carteiro da praça; Robô de irrigação | todas |
| 7. Medir, pesar e ajustar | mexer num valor e observar | A balança das maçãs; Escalas da régua | Cofrinho da bola; Até a meta | Está ligado?; O sensor da horta | todas |
| 8. Calcular e digitar | escrever um número | Casas e ordens; Frações e descontos | O caixa da turma; Juros sobre juros | não tem | Co a Re |
| 9. Escolher e justificar | marcar a resposta e a prova | Pistas e conclusões; Provas e limites | Quem decide a taxa?; Mensagem suspeita | Quem publicou?; Segunda fonte | todas; Fa com figuras |
| 10. Laboratório | experimentar e comparar resultados | Dentro da urna; Máquina de funções | Duas curvas de juros; Dinheiro a tempo? | Buscar sem desperdiçar; Tempo de busca | In a Re |
| 11. Ler tabela e gráfico | achar o dado | A tabela da turma; Leitura de dados | O caixa da feira | O mapa em trânsito; Dados da mobilidade | Ex a Re |
| 12. Criar | desenhar, escrever ou montar o seu | Mostre do seu jeito; Desenhe a história | Meu plano para o parque | Um convite para todos; Boletim da horta | todas |

Doze tipos cobrem as 1.544 paradas dos 63 mapas (520 de Matemática, 877 de Finanças, 147 de Computação). No Canvas basta um exemplo por tipo com a moldura comum, repetido só quando a faixa
muda o desenho do palco. O agrupamento é leitura minha pelos títulos, pelos códigos de cada rodada e pelos enunciados. A lista
completa dos jogos está no anexo.

---

## 6. Para o design system

O levantamento 1 já traz as fichas de Voltar, Botão, Ouvir, Abas, Janela, Balão, Zappy e Espera. Aqui ficam só as peças
próprias das bibliotecas. Tamanhos na ordem Fa, Ex, Co, In, Ar, Vi, Re.

### Barra do lugar
- **Função:** dizer onde a pessoa está, quanto já fez e por onde sai. A mesma no mapa, na abertura, no jogo, no fim, no
  desafio e no simulado.
- **Usar:** em toda tela de biblioteca. **Não usar:** em página comum (usar Cabeçalho de página) nem dentro da aula.
- **Partes:** Voltar, plaquinha (nome e subtítulo), progresso (estrelas do mapa ou das rodadas), Para o adulto, Ouvir.
- **Tamanhos:** altura do Voltar da faixa. No celular, a plaquinha encolhe e "Para o adulto" vira só ícone, sem sumir.
- **Estados:** normal; carregando (nome e progresso em cinza, Voltar já funciona); sem estrelas ("não vieram agora").
- **Texto padrão:** "Voltar para [trilha]" no mapa, "Voltar ao mapa" no jogo.
- **Acessibilidade:** um título por tela, na plaquinha; as estrelas lidas como "2 de 3 estrelas".
- **Base:** `ExpedicaoMapaBarra` (`K/faisca/faisca-mapa-expedicao.tsx:394-475`) e `FaiscaGameBar`
  (`G/faisca-game-chrome.tsx:70-228`), que viram uma peça só.
- **Substitui:** barra das ilhas (`faisca-mapa.tsx:621-691`), cabeçalho dos planos, `G/vila/board.js:200-202`, `.mapTop` e a barra
  de `board.js:995-1018`, `P/mat-construtor/tela.html:48-57`, sete cabeçalhos de `P/computacao-*`, `BarraDoSimulado`
  (`AL/explorador-simulado/pecas.tsx:178+`), migalhas da Mat. Re.
- **Por faixa:** Fa sem subtítulo; Ex igual com subtítulo; Co com guia; In, Ar e Vi com diário; Re "Meu registro" no lugar de
  "Para o adulto".

### Convite do mapa
- **Função:** levar à parada certa com um toque. **Usar:** uma vez, no alto do mapa. **Não usar:** dentro do jogo.
- **Partes:** Zappy, frase curta, nome da parada, seta.
- **Tamanhos:** altura 96, 84, 76, 72, 64, 60, 56. É sugestão, a conferir no Canvas.
- **Estados:** começar, continuar ("Continuar · Rodada 2"), desafio final, tudo feito ("Jogar de novo"), carregando.
- **Acessibilidade:** um botão só, lido como "Continuar: Acenda o farol, rodada 2".
- **Base:** convite da Computação da Faísca (`P/computacao-faisca/jogos.js:468-510`) e `#goMap` (`board.js:490-560`).
- **Substitui:** botão fixo da expedição (`:196-228`), `fp-next` dos planos, `jump` da Computação, rodapé do mapa da Comp. Ex, banner
  da Comp. Re, destaque da Mat. Re.
- **Por faixa:** por tamanho; Re sem Zappy, com o propósito do jogo.

### Mapa de lugares
- **Função:** mostrar o caminho inteiro. **Usar:** em toda biblioteca com mais de uma atividade. **Não usar:** para uma atividade só
  (abrir direto).
- **Partes:** lugar (nome em pílula, cor, desenho), caminho pontilhado, paradas, personagem na parada de agora.
- **Estados:** espera, erro, vazio, completo.
- **Acessibilidade:** as paradas são uma lista em ordem; o teclado segue o caminho; o pontilhado é decorativo e passa por
  trás dos nomes.
- **Base:** `P/computacao-faisca` para o desenho; `K/faisca/faisca-mapa.tsx` para o código React.
- **Substitui:** as oito famílias da seção 1.1 e a lista `library-step.tsx`.
- **Por faixa:** tabela da seção 4.2.

### Parada
- **Função:** abrir um jogo. **Partes:** círculo com ícone, número (do Ex em diante), nome, três estrelas.
- **Tamanhos:** 96, 84, 76, 72, 64, 60, 56. É sugestão, a conferir no Canvas; mínimo de 44 no celular.
- **Estados:** por fazer, agora (anel e personagem), em andamento, feita, bloqueada, foco, apertada, desafio final (bandeira).
- **Texto:** o nome sempre visível, em até duas linhas, sem corte.
- **Acessibilidade:** lida como "Parada 3, Onde guardar?, 2 de 3 estrelas".
- **Base:** paradas da expedição (`faisca-mapa-expedicao.tsx:360-373`). **Substitui:** `disc` de Finanças e Matemática, `.plate`,
  `.medal`, `.lane` e pinos da Computação.
- **Por faixa:** In mostra as rodadas; Ar em diante mostra o objetivo ao tocar.

### Estrelas
- **Função:** mostrar rodadas feitas. **Não usar:** como botão pequeno. Para voltar a uma rodada, usar "Jogar de novo" e escolher.
- **Estados:** vazia (só contorno), cheia, enchendo.
- **Cores:** cheia `#ffc02e` com contorno escuro; vazia com contorno que dê contraste 3 sobre branco (hoje dá 1,4 a 1,7).
- **Base:** `FaiscaGameBar`. **Substitui:** seis versões na Faísca, `.stars` de Finanças e Matemática, texto "★☆" da Comp. Re.
- **Por faixa:** igual.

### Abertura do jogo
- **Função:** mostrar como se joga antes de jogar. **Usar:** sempre em Fa e Ex; na primeira vez do Co em diante.
- **Partes:** nome, cena com demonstração, três rodadas, "Vamos!".
- **Estados:** primeira vez, continuar, jogar de novo, preparando (o botão vira "Preparando", a tela não muda).
- **Base:** `FaiscaJogoAbertura` (`faisca-jogos.tsx:598-796`). **Substitui:** "Assim é o jogo", abertura da Vila, ficha genérica
  (`activity-sheet.tsx:410-490`).
- **Por faixa:** Co em diante com o objetivo em uma linha.

### Palco do jogo
- **Função:** a moldura de qualquer jogo. **Partes:** fala do Zappy, área do jogo, pé com Dica, Recomeçar e Conferir.
- **Tamanhos:** Conferir 96, 84, 76, 72, 64, 60, 56 no computador; 80 ou menos no celular. O palco ocupa o que sobra, sem vazio maior que
  um quarto da altura.
- **Estados:** jogando, pronto para conferir, conferindo ("Conferindo…" sem trocar de tamanho), certo, errado, sem internet.
- **Texto:** Dica, Recomeçar, Conferir, Próxima rodada, Próxima parada. Sempre com o texto, nunca só o ícone.
- **Acessibilidade:** o resultado é anunciado; o foco vai para "Próxima rodada"; toda peça de arrastar também funciona com toque.
- **Base:** `GameStage` (`G/faisca-game-stage.tsx:282-678`), que já cuida de tela baixa (`:41-56`).
- **Substitui:** `plano-stage`, `decisao-stage`, pés da Vila, de Finanças, de Matemática e das sete Computações,
  `activity-interactive-workspace` nos jogos.
- **Por faixa:** Co em diante com "Caderno" ou "Diário" no pé; Re fala em texto curto, sem Zappy.

### Cartão de resposta
- **Função:** escolher uma alternativa. **Partes:** letra, figura, texto curto.
- **Usar:** desafio final, simulado e jogos de escolha. **Não usar:** para arrastar.
- **Estados:** normal, escolhida, certa, errada, em branco, desligada.
- **Texto:** Fa com figura obrigatória e uma ou duas palavras; do Ex em diante figura quando ajuda.
- **Acessibilidade:** grupo de escolha única; cada cartão com Ouvir na Faísca.
- **Base:** `FaiscaCardOptions` (`G/faisca-card.tsx`). **Substitui:** alternativas de `activity-interaction-fields.tsx`, `.option` das
  famílias em iframe e alternativas do simulado.
- **Por faixa:** Fa em três colunas grandes; as outras em lista a partir do Construtor.

### Fim
- **Função:** festejar e mostrar o próximo passo. **Partes:** três estrelas, frase, "Próxima parada" (principal), "Voltar ao mapa",
  "Jogar de novo".
- **Variações:** fim do jogo, fim do mapa, fim do desafio (com o baú da trilha).
- **Base:** `faisca-jogos.tsx:803-970`. **Substitui:** janelas de fim da Vila e das Computações, "Você concluiu esta atividade.",
  `ComputingAssessmentReview`.
- **Por faixa:** a festa diminui; Vi e Re com resumo do que foi feito.

### Área do adulto
- **Função:** explicar ao adulto o que o jogo ensina e como ajudar. **Partes:** objetivo, como ajudar, códigos da BNCC, resultado.
- **Regra:** código da BNCC só aqui, nunca na tela da pessoa que joga.
- **Base:** `FaiscaAdultDrawer` (`faisca-game-chrome.tsx:423-464`). **Substitui:** cinco nomes e cinco desenhos.
- **Por faixa:** Fa a Vi "Para o adulto"; Re "Meu registro", escrito para a própria pessoa.

---

## 7. Defeitos de acabamento

### 7.1 Ícone de traço com preenchimento

| Onde | Arquivo | Faixa | Correção |
| --- | --- | --- | --- |
| **Conferir** (o caso da Helena) | `P/computacao-faisca/style.css:544-546`: `.big .ic:first-child:last-child { fill: white }` | Fa, 3 níveis | tirar a regra; pintar só o ícone de play, pelo nome |
| Setas de "Próxima rodada" e "Ver as estrelas" | a mesma regra; `jogos.js:707`, `intermediario/jogos.js:985` | Fa | igual |
| Botão "Modelo" | `P/computacao-faisca/intermediario/style.css:123-127` | Fa I | o ícone é play; aceitável, mas a regra deve citar o play |
| Lâmpada da Dica | `P/computacao-explorador/style.css:190`; `intermediario` e `avancado`:191 | Ex | tirar o preenchimento |
| Setas do carteiro | `P/computacao-explorador/style.css:578-586` | Ex B | tirar |
| Ícones sobre o céu | `P/computacao-explorador/intermediario/style.css:2382` | Ex I | tirar |
| "✓" escrito como letra no lugar do ícone | `board.js` e `P/mat-construtor` | Co a Re, Mat. e Fin. | usar o ícone de check em traço |

Preenchimento correto, que fica: estrela, play, pausa, coração, círculo marcado do Visionário (`style.css:619`).

### 7.2 Zappy no desenho antigo

- As imagens de `P/zappy/`, `P/edisvg/` e da Vila **já são a flat 2D** no código (abertas uma a uma). A troca veio em
  `90fd55bc7e`, no mesmo dia. O navegador guarda a antiga por 24 horas porque o endereço não mudou (`CK/next.config.ts:311-315`).
- Quem pede esse endereço sem versão: `K/computacao/tela.ts:68`, `K/construtor/matematica/tela.ts:53`,
  `MS/src/components/lesson-ui/mascot.tsx:12-16`. Vale para todas as faixas. Correção: endereço com versão.
- **Zappy parado em todos os jogos.** `GameStage`, planos, decisões, iframes e Finanças usam a imagem parada. O animado só aparece nos mapas,
  na abertura e no fim em React. O pedido é "animado quando couber": cabe na fala do jogo.

### 7.3 Balão de fala

| Balão | Situação | Arquivo | Faixa |
| --- | --- | --- | --- |
| Computação | bico branco sem borda, que ainda **apaga um pedaço da borda** | `P/computacao-faisca/style.css:376-386` | Fa, 3 níveis |
| Matemática e Finanças | bico com borda 2 e balão com 3 | `P/mat-construtor/tela.css:706`; `G/construtor-financeira/styles.ts:379-389, 786-796` | Co, In e Fin. até Re |
| Matemática, certo e errado | o balão fica verde ou âmbar e o **bico continua azul** | `P/mat-construtor/tela.css:1258-1266` | Co, In |
| Matemática | bico escondido | `body #speech:before`, em `*/tela.css:1326` e `realizador-basico/tela.css:1329` | Ar, Vi, Re |
| Jogos React | sem bico | `G/faisca-game-stage.tsx:423-452` | Fa, Ex |
| Mapas | sem bico | `faisca-mapa.tsx:536-552`; `faisca-mapa-expedicao.tsx:378-387` | Fa, Ex |
| Planos | sem bico | `MS/src/styles/faisca-planos.css:54-63` | Fa I e A |
| Vila | sem bico | `G/vila/styles.ts:59` | Ex |
| **Certo** | o bico herda fundo e borda | `P/computacao-explorador/style.css:395-406`; Co `:598`; In, Ar, Vi | Ex a Vi |

Correção: usar em todos a regra do Explorador (`background: inherit; border: inherit`), que também acompanha a mudança de cor.

### 7.4 Voz antiga

**Não há como apontar fala por fala.** O código não guarda uma lista de áudios com a voz usada. As falas dos jogos são geradas na hora, por
`MS/src/components/use-narracao-zappy.tsx` e `MS/src/routes/voz-zappy-plataforma.ts`. O nome do arquivo de som inclui a voz, então um som
da voz antiga não volta por esse caminho.

O que explica a mudança no meio do jogo (provável, não confirmado):
- cada perfil pode gerar **40 falas novas por dia**, e a plataforma, 400 (`voz-zappy-plataforma.ts:62-68`);
- passou disso, o staging cai na **voz do aparelho** (`CK/src/app/(app)/layout.tsx:327`; `use-narracao-zappy.tsx:110-115`);
- em produção, a fala fica sem som.

Um único nível de Computação tem de 116 a 544 falas diferentes, então o limite é atingido em qualquer jogo, não só em "Onde guardar?":

| Falas diferentes por nível | Fa | Ex | Co | In | Ar | Vi | Re |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Básico | 266 | 201 | 193 | 144 | 206 | 288 | 117 |
| Intermediário | 263 | 248 | 262 | 211 | 342 | 310 | 116 |
| Avançado | 258 | 255 | 313 | 202 | 544 | 246 | 119 |

Correção: gerar todas as falas fixas antes de publicar e nunca trocar para a voz do aparelho.

Sons fora desse caminho, para conferir de ouvido: `P/computacao-explorador/avancado/apple.mp3`, `banana.mp3` e `grape.mp3`;
`P/computacao-arquiteto/intermediario/chamada.mp4`; `P/zappy/assista-ao-video-v1.mp3`. O "Boletim da horta" (Comp. In A) usa sempre a voz do
aparelho (`K/computacao/boletim.ts`).

### 7.5 Criança ou adulto genérico no lugar da família

Busca por `dede-flat` e `debinha-flat`: **nenhum arquivo** de `P/computacao-*`, `P/mat-construtor`, `G/vila` ou `G/construtor-financeira`.

**Computação**

| Faixa | Jogos | Quem aparece | Arquivo |
| --- | --- | --- | --- |
| Fa B | Posso mostrar?; A festa do farol | criança desenhada por `friend()` | `P/computacao-faisca/jogos.js:818-837` (usos em 294, 316, 337, 421, 697, 841, 848) |
| Fa I | **A campainha**; Pausa combinada; O recado viajou | Bia e amigos | `intermediario/jogos.js:84-104, 871, 891-896` |
| Fa A | Saídas do jardim; O sino da porta; Sinal de saída; Aviso à turma; Meu nome fica comigo | Bia | `avancado/jogos.js:83, 1093-1096` |
| Fa, desafio final | pergunta 3 | Lia, só no texto | `docs/aulas-interativas-tecnico/computacao/avaliacoes/questoes.ts` |
| Ex B | texto dos jogos | Lia, só no nome | `P/computacao-explorador/roteiro.json` |
| Ex I | O tablet da turma | Bia, só no nome | `intermediario/roteiro.json` |
| Ex A | Antes de compartilhar | Bia, Leo, amigo e **responsável adulto** | `avancado/jogos.js:1712-1760` |
| Co I | textos | Bia, Caio | `P/computacao-construtor/intermediario` |
| Co A | Um trabalho que mudou; Atendimento da feira; Revisão antes da mostra | Joana e visitantes | `avancado/jogos.js:304-314, 1227, 1576, 1776, 1822-1833, 1903` |
| In B | Revisão entre colegas; Duas opiniões | Iara e colegas | `basico/jogos.js:207, 1629` |
| In I | Conexões da turma; A conversa saiu do rumo | Ana, Beto, Caio, Duda, Eva, Fábio, Davi, Mel, Lia | `intermediario/jogos.js:261, 1444, 1805, 2111-2149` |
| Ar B | A fila do festival | Bia, Rui, Caio, em iniciais | `basico/jogos.js:58` |
| Ar A | texto | Lia | `P/computacao-arquiteto/avancado` |
| Vi I e A | textos | Bia, Lua, Tom, Isa, Mel, Beto, Ana, Lia | `P/computacao-visionario/*` |

**Educação financeira**

| Faixa | Jogos | Quem aparece | Arquivo |
| --- | --- | --- | --- |
| Fa I e A | mapa dos planos: vários, entre eles Dois combinados e Na mochila | Lia, Léo, Lia de capa de chuva | `G/plano-pecas.tsx:103-150`, `plano-game.tsx:281-282`, `decisao-mesa.tsx:38-39, 557, 711, 815, 893`, `decisao-stage.tsx:41` |
| Ex B | 13, 20, 27, 34 com figura; Lia e Léo citados em cerca de metade das missões, a começar por "A mochila de Lia" | Lia, Léo, grupo de pessoas | `G/vila/art.json`, `G/vila/board.js:383-401, 532, 1487, 1565-1586, 2203, 2617, 2782, 3242-3246` |
| Ex I | 14, 20, 27, 31, 34 | igual | igual |
| Ex A | 2, 21, 23, 25, 34, 35 | igual | igual |
| Co B, I, A | B: 13, 14, 21, 25, 34, 36. I: 3, 4, 13, 14, 27, 34. A: 2, 21, 25, 34 | ícone de pessoas, Lia, Léo | `board.js:801`; `intermediario.js:382, 444, 478` |
| In B, I, A | B: 14, 20, 27, 34. I: 3, 14, 21, 27, 31, 34, 36. A: 2, 21, 27, 34 | igual | `inventor.js:790, 802, 932` |
| Ar B, I, A | B: 20, 21, 22, 29, 33, 36. I: 14, 20, 21, 22, 36. A: 7, 21, 29 | ícone de pessoas | `CORE/arquiteto-*.json` |
| Vi e Re | B: 21, 29, 33, 36. I: 14, 21, 36. A: 7, 21, 29 | ícone de pessoas | `CORE/visionario-*.json`, `CORE/realizador-*.json` |

Os números são os das paradas; os nomes estão no anexo.

**Matemática**

| Faixa | Jogos | Quem aparece | Arquivo |
| --- | --- | --- | --- |
| Fa | Quem é o monstrinho? não entra (é monstro). Entram: Quem mora em cada casa?; Ninguém fica de fora; O elevador da Debinha; A pista que falta; As meias no escuro; Todas as bandeiras; cartões do parque | Ana, Bia, Caio, Lia, Téo e bonecos coloridos | `G/faisca-arte.tsx:1045, 1104-1150`; `faisca-game-kit.tsx:134-143`; `houses-game.tsx:62-93`; `counting-games.tsx:697`; `av-a-parque.tsx:26, 129, 401`; `av-a-cartoes.tsx:47`; `av-a-elevador.tsx:30-70`; `av-c-comum.tsx:360-392`; `av-c-combinar.tsx:782-800, 963, 1020` |
| Ex | A loja de figurinhas | **Dedé e Debinha no nome, com desenho de criança genérica** | `G/explorador/m1-figurinhas.tsx:700-768` |
| Ex | Desenhe a história; A tabela da turma; Histórias em dois passos; Contado duas vezes | crianças genéricas | `m1-historia.tsx:277`; `m2-grafico.tsx:193, 241, 258, 772, 902`; `i1-doispassos.tsx:44, 227`; `v1-fila.tsx:47-56, 227, 853-863` |
| Ex, já certos | jogos com Dedé e Debinha em flat 2D, bons de modelo | | `a2-passos.tsx:31`; `x2-direita.tsx:42-44`; `placa-conferir.tsx:9-10` |
| Co B | As pistas da fila | pessoas desenhadas por `person()` | `P/mat-construtor/jogos.js:1101-1120, 1430` |
| Ar I | figuras da peça `figures` | não confirmado se são pessoas | `P/mat-construtor/arquiteto-intermediario/jogos.js:1113, 2191` |

A ligação entre arquivo e nome do jogo em Matemática Fa foi feita pelo tema do arquivo; vale confirmar jogo a jogo antes de desenhar.

**Simulados** (decidir se entram, porque as provas citam personagens próprios): `AL/explorador-simulado/figuras/ano.tsx:431, 538, 693`;
`canguru.tsx:866-884`; `fase1.tsx:863-874`; `fase2.tsx:167-214`; `construtor-canguru-e.tsx:883`; `construtor-fase2.tsx:209`;
`arquiteto-canguru-b.tsx:69, 673`; `inventor-canguru-b.tsx:211`.

**Arte pronta para usar:** `P/ilustra/dede-flat.webp`, `dede-flat-rosto.webp`, `dede-flat-costas.webp`, `debinha-flat.webp`,
`debinha-flat-rosto.webp`, `debinha-flat-pulando.webp`, `ilustra/explorador/helena*.webp`. **Não há arte do Júlio** em `P/ilustra`.
Falta também Dedé e Debinha sentados, de mochila e com capa de chuva, que são as poses das cenas de hoje.

Quando a cena precisa de mais de duas crianças (Conexões da turma tem seis), sugiro: Dedé e Debinha nos papéis principais e, nos outros,
bichos ou objetos, e não crianças novas.

### 7.6 Alvo pequeno (menos de 44)

| Onde | Medida | Arquivo | Faixa |
| --- | --- | --- | --- |
| Estrelas que são botões | 36, 30, 26, 24 | `G/construtor-financeira/styles.ts:287, 451, 486, 553`; `P/mat-construtor/tela.css:593, 856, 905` | Co a Re |
| Voltar | 42 | `styles.ts:476`; `tela.css:894` | Co a Re |
| Voltar | 39 por 35 | `P/computacao-inventor/basico/style.css:1707` (e irmãos; Ar `:1268-1306`) | In, Ar |
| Voltar e ferramentas | 34 | `P/computacao-visionario/basico/style.css:1672-1676` | Vi |
| Malha e bandeja | 26, 33, 36, 32 | `P/mat-construtor/arquiteto-basico/tela.css:177, 203, 290, 403` e irmãos | Ar, Vi, Re |
| Rodadas da Vila | 39 e 31 | `G/vila/styles.ts:199-200` | Ex |
| Botões de jogo | 43 e 40 | `P/computacao-faisca/avancado/style.css:497, 607` | Fa A |
| Botões de jogo | 39, 36, 32 | `P/computacao-construtor/style.css:1826, 1830`; `avancado/style.css:600, 879` | Co |
| "Ver mais atividades" | 32 | `B/[libraryId]/library-activities.tsx` | lista comum |

Correção: 44 no mínimo. Quando a peça precisa ser pequena, a área de toque cresce sem crescer o desenho.

### 7.7 Contraste baixo (calculado pelas cores do CSS)

| Onde | Contraste | Arquivo |
| --- | --- | --- |
| Estrela vazia | 1,4 a 1,7 | `styles.ts:287, 723`; `tela.css:593, 1184`; `P/computacao-inventor` e `arquiteto` `style.css:406-412` |
| Estrela da rodada de agora | 1,9 | `styles.ts:287` |
| Bola do passo com número branco em `#2fbf71` | 2,4 | `CK/src/app/faisca.css:278` |
| Aviso laranja da Mat. Re | 2,8 | `P/mat-construtor/realizador-basico/tela.css:4379` |
| Medalha da feira | 4,0 | `P/computacao-construtor/style.css:354` |

Correção: letra com 4,5 e desenho com 3, no mínimo.

### 7.8 Espaço, corte e sobreposição

| Defeito | Onde | Faixa | Correção |
| --- | --- | --- | --- |
| Muito vazio acima e abaixo da cena, na abertura e no jogo | `P/computacao-faisca`, visto em 1440 e em 390 | Fa | o palco cresce até a borda do pé |
| Cartas por cima da borda da cena | jogo de Computação no celular | Fa | reservar a faixa das cartas |
| Pontilhado por cima do nome da parada ("Prepare a mesa", "Onde guardar?") | mapa no celular | Fa | nome com fundo e caminho por trás |
| Legenda das ilhas longe do mapa | mapa no computador | Fa | nome em pílula sobre a ilha |
| Três estrelas soltas, sem ligação com o título | jogo no celular | Fa | estrelas dentro da plaquinha |
| "Para a família" some | abaixo de 740, em Finanças | Co a Re | vira ícone |
| Nome da parada em linha única | `white-space: nowrap` em `P/computacao-inventor` | In | duas linhas |
| Letra de 12 ou menos | Comp. Vi (11 a 12 regras por arquivo), Comp. Fa I (9) e A (6), Mat. Re B (13), Mat. Vi I (11) | | mínimo da faixa |
| Códigos da BNCC à vista | `P/computacao-realizador/jogos.js:48-160` | Re | mover para "Meu registro" |
| "Níveis 0 a 1", "Em andamento", "Situação 1" | `activity-player.tsx`; `packages/core/src/activity-library/record.ts:209-211` | genérico | tirar das telas da criança |
| Estrelas zeradas sem aviso quando falta internet | `faisca-mapa.tsx:854` | Fa | avisar e oferecer "Tentar de novo" |
| O fim perde a origem e o voltar cai noutro lugar | `faisca-jogos.tsx:1088` | Fa, Ex | levar a origem adiante |
| Figura da questão some quando não é do catálogo | `AL/explorador-simulado/modelo.tsx`, campo `figura` só aceita `explorador` | Re, provas adaptadas com figura do tipo `illustration` | desenhar também esse tipo. Não confirmado se essas provas estão publicadas |

---

## Dúvidas reais

1. **Simulado de prova (Canguru, OBMEP).** Ele também fica com o menu lateral visível, ou a prova continua em tela cheia? O pedido falou
   em jogos e atividades das bibliotecas.
2. **As centenas de atividades de Matemática do Construtor ao Realizador.** Quando a etapa abrir o mapa de 25 paradas, as atividades que não estão
   no mapa ficam em "Todas as paradas" ou saem da trilha? O avanço da etapa hoje conta a lista inteira.
3. **Realizador.** Mapa com caminho como primeira vista, como sugeri para não haver baque, ou o painel com busca que existe hoje?
4. **Júlio.** Não há arte dele no app. Ele entra nas cenas ou basta Helena, Dedé e Debinha?

---

## Anexo. Todos os jogos por matéria e faixa

Os números são a ordem no mapa. Fontes: Matemática em `CORE/basico.ts`, `intermediario.ts`, `avancado.ts`, `explorador-ano.ts` e nos `jogos.js` de
`P/mat-construtor`; Finanças nos `*-cenas.json` e `vila-*.json` de `CORE`; Computação nos `jogos.js` de cada nível.

### A.1 Matemática

**Faísca** (13 por nível)

- **Básico:** Cada passarinho no seu ninho; O barquinho dos sapos; A balança das maçãs; O colar que se repete; Gira e encaixa; Zappy volta pra casa; Duas peças, um quadrado; Qual cobrinha é maior?; O que vem primeiro?; Quem é o monstrinho?; O que vai sair do saquinho?; Mostre do seu jeito; Quantos cubinhos?
- **Intermediário:** Duas minhocas para cada filhote; O ônibus da Debinha; A balança da melancia; O trem das figuras; A borboleta do espelho; Zappy passa pela maçã; A peça que sobra; Medir com dois blocos; A roda dos dias; Quem mora em cada casa?; Os dois saquinhos; Todas as roupas do Zappy; Quantos faltam para o cubão?
- **Avançado:** Ninguém fica de fora; O elevador da Debinha; As balanças do mercado; A figura que cresce; Quantos quadrados você vê?; O programa com defeito; Dá ou não dá?; A régua quebrada; Quantas noites faltam?; A pista que falta; As meias no escuro; Todas as bandeiras; Visto de cima

**Explorador** (32 por nível: 18 de raciocínio e 14 do ano escolar)

- **Básico:** A loja de figurinhas; O trem que se repete; Gira, olha e reconhece; Desenhe a história; A fita e a régua; Para onde o robô vai?; Sem esquecer, sem repetir; A tabela da turma; A balança dos pesos escondidos; Caminhos na cidade; Cobrir sem buraco; Padrões que crescem; Tirar sem olhar; O código dos símbolos; As caixas da fábrica; A unidade importa; Semanas e relógios; O maior número possível; O depósito de blocos; O pino na reta; A máquina de trocar; A horta em fileiras; O lanche repartido; Pizza em partes iguais; O museu das formas; O ateliê das figuras; A sala dos espelhos; A oficina de relógios; A cozinha das medidas; O saco das surpresas; O jornal da turma; O caso das pistas
- **Intermediário:** A fábrica das centenas; O trem que entra no túnel; Olhe de frente, olhe de cima; Histórias em dois passos; A fita do metro e o troco; O robô e as voltas; Todas as combinações; A pesquisa da escola; A balança das trocas; Contar pelas esquinas; Dobrar, cortar e abrir; A figura lá na frente; Certeza com azar; O cofre das pistas; Agrupar e repartir; Um quilo de muitos jeitos; Virar o mês, passar da hora; Nenhum é melhor; O depósito de mil; A estrada dos números; Duas trocas na conta; A fábrica de fileiras; A partilha dos piratas; A barra de chocolate; A fábrica de embalagens; O quebra-cabeça dos lados; O papel dobrado; A estação de trem; O laboratório das medidas; O sorteio da feira; A redação da escola; O clube dos detetives
- **Avançado:** Nenhum número fica de fora; O colar que eu invento; Menos cubos, mesma vista; Contado duas vezes; Medidas que não brigam; A ordem dos giros; Códigos sem repetir; Nivelar ou pegar a do meio; O triplo e a troca; Caminhos que passam pela praça; Metade do retângulo; Toques e intervalos; O pior caso das caixas; Pistas que se provam; O resto que não pode; Unidade grande, número pequeno; Dias e datas; Ninguém tem contorno menor; O cofre dos milhares; O salto do sapo gigante; A conta escondida; As fileiras do desfile; A herança das moedas; O mapa do terreno; A torre do arquiteto; O detetive dos lados; A dobra dupla; A agenda do maquinista; A mudança; O jogo justo; A reportagem; O tribunal das pistas

**Construtor** (25 por nível, 5 lugares de 5)

- **Básico:** A caixa dos pares; A corrida dos ponteiros; A pista dos saltos; A fita em seis partes; Os pratos do mercado; O bloco escondido; Gira e confere; O chão e a cerca; A fábrica de combinações; A trilha das setas; A mesa de pesquisa; As pistas da fila; Quatro partes do todo; O mosaico de duas cores; A última peça; Os dois clubes; O cofre das centenas; A encomenda das caixas; A central de trocas; O painel de produtos; Lotes e sobras; A régua que perdeu o zero; De segunda a segunda; A maior senha; O leque de triângulos
- **Intermediário:** A feira das trocas; O peso escondido; O segredo da caixa; A fábrica de pares; A última viagem; Ruas e atalhos; Caminhos na malha; Saída do labirinto; A rota da entrega; Comandos do robô; Entre vizinhos; Uma volta e mais um pouco; A cerca e o piso; Dobras e ângulos; Blocos e áreas; A máquina de padrões; Livros e gráficos; Pontos em disputa; O clube dos enigmas; O cofre dos números; A corrida dos ponteiros; O calendário secreto; A régua fora do zero; A bancada de medidas; Partes que mudam
- **Avançado:** Quem pesa mais?; O torneio da balança; Duas coleções; Cabe mais um grupo?; A última peça; Dominós no piso; Cobrir sem buracos; Girar e refletir; A oficina de recortes; A caixa em camadas; As ruas de Iris; Todos os caminhos; Meu mapa de viagem; Pelo ponto ou por fora?; Entre dois toques; Figuras que crescem; O segredo do ciclo; Senhas sem repetição; Duplas e códigos; Uma semana em dados; Lugares e grupos; A régua e o contorno; Trocas de valor; Partes do que sobrou; Basta um exemplo?

**Inventor** (25 por nível)

- **Básico:** Fitas e frações; O que falta?; Escalas da régua; Razões e descontos; Pares e grupos; Casas e trocas; Dividir e decompor; O que sobra?; Caixas e divisores; Ciclos e potências; Ache a regra; Balança de valores; Máquinas e somas; Pistas e conclusões; Pontos no plano; Rotas e giros; Contorno e área; Cortes e ângulos; Círculos e eixos; Espelhos; Chance em jogo; Dentro da urna; Dados e amostras; Camadas de cubos; Oficina de peças
- **Intermediário:** Capas e fechos; Códigos sem repetição; Rotas e escolhas; Uma caixa a mais; Pistas e deduções; Metades e medidas; Frações em etapas; Receitas e razões; Preço e desconto; Mudanças sucessivas; Padrões e ciclos; Máquinas inversas; Pares e restos; Sinais e igualdades; Provas e exceções; Área e contorno; Recortes e malhas; Giros e espelhos; Setores e polígonos; Distância e tempo; Sorteios em série; Modelo e amostra; Grupos e operações; Colunas e volumes; Oficina de encaixes
- **Avançado:** Feira de oficinas; Códigos e duplas; Rotas na malha; Pares inevitáveis; O pior caso; Uma exceção basta; Pistas e inversões; Pares e saltos; O que não muda; Regras em disputa; Inteiros diferentes; Mudança de base; Cortes sem sobra; Raízes e equilíbrio; Trocas de unidade; Área e contorno; Ampliar e recortar; Giros em sequência; Eixos e ângulos; Sombras e volumes; Sorteio duplo; Amostras e previsões; O efeito dos extremos; Quem ficou de fora?; Oficina de cinco peças

**Arquiteto** (25 por nível)

- **Básico:** Casas e ordens; Trocas na soma; Produtos em partes; Divisão na prática; Restos e divisores; Medidas e cortes; Além dos 100%; Razão constante; Taxas e consumo; Escalas de projeto; Equações em teste; Somas e sistemas; Passos e ciclos; Máquina de funções; Potências e termos; Paridade e lógica; Lugares e caixas; Rotas e códigos; Grupos e duplas; Dados e chances; Plano cartesiano; Diagonais e lados; Ângulos e cortes; Área em movimento; Oficina de sólidos
- **Intermediário:** Escolhas e senhas; Equipes e caminhos; Grupos e chances; Pistas e conclusões; O que se conserva?; Restos e divisores; Ciclos e encontros; Cálculo por partes; Máquinas e sequências; Potências e expressões; Partes e percentuais; Mudanças sucessivas; Preço e decisão; Razões e escalas; Ritmo e trabalho; Equações em equilíbrio; Duas condições; Rotas no plano; Distâncias e áreas; Simetria e escala; Triângulos semelhantes; Catetos e diagonais; Alturas e recortes; Ângulos e setores; Oficina espacial
- **Avançado:** Arranjos e filas; Senhas e números; Equipes e pares; Rotas e conjuntos; Garantias e dados; Contagem dupla; Provas e exemplos; Lógica das pistas; Jogos de paridade; O que se conserva?; Ciclos e restos; Divisão e medidas; Partes e trocas; Modelos e sistemas; Raízes e domínio; Parábolas e fatores; Razões em cadeia; Ofertas e escolhas; Plano e distâncias; Escalas na prática; Retas e triângulos; Critérios de semelhança; Áreas em escala; Cortes e volumes; Oficina de sólidos

**Visionário** (25, 35 e 25)

- **Básico:** Códigos e posições; Somar e equilibrar; Produtos em partes; Divisão e ciclos; Medidas e lotes; Pares e escolhas; Rotas e coordenadas; Grupos e garantias; Dados e chances; Condições e lógica; Máquinas e funções; Equações e sistemas; Potências e raízes; Polinômios e zeros; Inclinação e escala; Progressões; Sequências em uso; Indução e padrões; Ângulos e retas; Áreas e polígonos; Círculos e setores; Triângulos e razões; Rampas e distâncias; Sólidos e diagonais; Oficina de sólidos
- **Intermediário:** Códigos e cálculos; Fatores e restos; Ciclos e invariantes; Escalas e medidas; Progressões; Recorrência e indução; Potências e raízes; Sistemas lineares; Relações e domínio; Retas e sinais; Parábolas; Raízes e restos; Identidades; Encontro de retas; Valores lógicos; Provas e falhas; Pistas e garantias; Escolhas e códigos; Equipes e rotas; Restrições; Distribuições; Dados e eventos; Sorteios e urnas; Distâncias no plano; Semelhança; Recortes e áreas; Polígonos; Arcos e tangentes; Razões e alturas; Senos e cossenos; Construções; Superfícies; Volumes; Cortes e encaixes; Oficina 3D
- **Avançado:** Códigos e bases; Divisão e cortes; Restos e saltos; Trocas e partes; Identidades; Raízes sob teste; Intervalos e sinais; Sistemas e fatores; Máquinas de funções; Decisões e modelos; Prever padrões; Camadas e somas; Indução e limites; Dividir para resolver; Conjecturas; Ordem e repetição; Rotas e grupos; Garantias; Eventos e conjuntos; Risco e retorno; Provas por casos; Lógica em revisão; Argumentos na figura; Escalas e áreas; Oficina 3D

**Realizador** (25 por nível)

- **Básico:** Códigos e posições; Somas e saldos; Produtos e lotes; Divisão e sobras; Horários e ciclos; Medidas e cortes; Frações e descontos; Razões e escalas; Pisos e contornos; Leitura de dados; Pares e escolhas; Distribuições; Probabilidade; Condições e regras; Rotas e posições; Funções e custos; Equações e sistemas; Potências e raízes; Valores de polinômios; Sequências e somas; Ângulos e divisões; Áreas circulares; Triângulos e cabos; Volume e distância; Oficina 3D
- **Intermediário:** Códigos e filas; Saldos e parcelas; Lotes e embalagens; Restos e intervalos; Turnos e ciclos; Medidas e limites; Variações de preço; Mapas e ampliações; Pisos e recortes; Dados sem duplicação; Pares e escolhas; Distribuição de carga; Chance sem reposição; Regras e argumentos; Rotas e distâncias; Tarifas e funções; Equações e ingressos; Raízes e estimativas; Regras algébricas; Padrões e provas; Ângulos internos; Setores circulares; Diagonais e áreas; Volume e posição; Oficina 3D
- **Avançado:** Números sem repetição; Transferências e saldo; Trocas e lotes; Divisão e resto; Pontos e intervalos; Unidades e cortes; Bases de cálculo; Área e contorno; Média e mediana; Grupos e interseções; Códigos e escolhas; Garantias e restrições; Eventos e evidências; Rotas com desvio; Ciclos e padrões; Equações e sistemas; Raízes e sinais; Mínimos e funções; Fatores e raízes; Provas e limites; Escala e área; Ângulos e limites; Distâncias e planos; Formas e projeções; Oficina 3D

**Como se responde, do Construtor ao Realizador** (rodadas e questões nos JSON de `K/construtor/matematica/`, campo `tipo`)

| Nível | Digitar número | Escolher | Argumentar | Ordenar | Laboratório | Montar peças |
| --- | --- | --- | --- | --- | --- | --- |
| Co B | 117 | 4 | 2 | 0 | 13 | 1 |
| Co I | 218 | 115 | 29 | 14 | 20 | 1 |
| Co A | 20 | 29 | 84 | 6 | 3 | 1 |
| In B | 149 | 24 | 3 | n/c | 28 | n/c |
| In I | 182 | 130 | 20 | 9 | 94 | n/c |
| In A | 29 | 108 | 114 | 14 | 22 | n/c |
| Ar B | 177 | 23 | n/c | n/c | 24 | n/c |
| Ar I | 296 | 147 | 23 | 15 | 82 | n/c |
| Ar A | 34 | 47 | 121 | 10 | 62 | n/c |
| Vi B | 209 | 13 | n/c | n/c | 18 | n/c |
| Vi I | 318 | 144 | 23 | 15 | 108 | n/c |
| Vi A | 41 | 56 | 124 | 11 | 74 | n/c |
| Re B | 196 | n/c | n/c | n/c | n/c | n/c |
| Re I | 184 | n/c | n/c | n/c | n/c | n/c |
| Re A | n/c | n/c | 108 | n/c | n/c | n/c |

"n/c" quer dizer que a contagem não foi anotada, por ser pequena ou zero. O básico de cada faixa é quase todo de digitar número; o avançado é
quase todo de argumentar. São os dois desenhos de palco que mais aparecem e os primeiros a padronizar.

### A.2 Educação financeira

Letras: L liga pares; M monta o valor e paga; E escolhe e justifica; C compara opções; P calcula em passos; T tempo e calendário;
R livro de contas; X laboratório. O agrupamento é leitura minha dos códigos das rodadas.

**Faísca**

- **Básico (9):** Troca-troca; Mercadinho do piquenique; Preciso agora?; Duas barracas; Cofrinho da bola; Agora ou depois?; Cada moedinha num lugar; Lista do lanche; Desafio da Faísca
- **Intermediário (17):** Mercadinho; Duas para a viagem; Cartão e saldo; Chuva no parque; O suco e a entrega; Os pacotes; Quanto falta para a bola?; Guardar para depois; Dois destinos; Chega a tempo?; As duas caixas; O combinado; Para onde vai?; Sobe ou desce?; Na bolsa; Dois combinados; Meu plano para o parque
- **Avançado (17):** Mercadinho; De volta pra casa; Cartão e saldo; Na mochila; Duas barracas; Os pacotes; Cofrinho da bola; Guardar para depois; Dois destinos; Chega a tempo?; As duas caixas; O combinado; Para onde vai?; Sobe ou desce?; Na bolsa; Dois combinados; Desafio da Faísca

**Explorador** (44, 44, 44)

- **Básico:** 1 A feira da vila (M); 2 Pix de mentirinha (M); 3 A mochila de Lia (LE); 4 Caixa da barraca (M); 5 O preço de cada uma (M); 6 Meta da bicicleta (P); 7 Metade para cada lado (PE); 8 Etiquetas da loja (P); 9 Sempre o começo (P); 10 Cresce com o saldo (P); 11 A compra em parcelas (P); 12 A cesta do mês (C); 13 A reunião dos juros (LE); 14 O que a vila produziu? (LE); 15 Hoje e amanhã (LE); 16 Chega a tempo? (T); 17 A regra do papel (LE); 18 Medidores de preços (LE); 19 Cofrinho ou caderneta? (LE); 20 O papel do Tesouro (LE); 21 O caminho do CDB (LE); 22 O escudo tem regras (LE); 23 Um pedaço da loja (LE); 24 O painel da bolsa (LE); 25 A oferta no celular (C); 26 A pergunta certa (E); 27 Quem acompanha o quê? (LE); 28 Que referência usar? (LE); 29 O dia do rendimento (LE); 30 Três títulos do Tesouro (LE); 31 Dois calendários (LE); 32 A janela de acesso (LE); 33 Casa e campo (LE); 34 Depósitos diferentes (LE); 35 Na mesma vitrine (LE); 36 O que há no fundo? (LE); 37 Índice ou certificado? (LE); 38 O resultado da ação (R); 39 Um lugar para cada moeda (P); 40 Dois caminhos (P); 41 Quantos pães cabem? (P); 42 O dia da festa (T); 43 Pacotes e entrega (M); 44 O preço pode mudar (T)
- **Intermediário:** 1 Trocas na feira (ME); 2 Cada serviço no lugar (LE); 3 Duas bicicletas iguais (LE); 4 O caixa da feira (R); 5 Frete na conta (P); 6 Semanas para a meta (P); 7 Duas partes iguais (PE); 8 O preço de ontem (P); 9 O mesmo acréscimo (P); 10 O grupo que dobra (P); 11 Os meses da compra (P); 12 A sacola de pães (P); 13 Duas notícias da vila (LE); 14 A produção e as famílias (LE); 15 De onde vieram as moedas? (LE); 16 A reserva de amanhã (T); 17 A promessa do papel (LE); 18 Três siglas no jornal (LE); 19 O aniversário da poupança (LE); 20 Um calendário para estudar (LE); 21 Sócio ou credor? (LE); 22 O escudo da corretora (LE); 23 O cartão da loja (T); 24 O caminho do índice (LE); 25 A oferta escondida (C); 26 Leia o pedido (R); 27 Quem cuida de qual setor? (LE); 28 Uma régua para cada regra (LE); 29 Posso usar hoje? (LE); 30 Três regras do Tesouro (LE); 31 Quanto tempo dura a renda? (LE); 32 A pausa do sistema (LE); 33 Casa, campo e crédito (LE); 34 As letras do depósito (LE); 35 Dois papéis no aplicativo (LE); 36 Por dentro dos fundos (LE); 37 O que o papel acompanha? (LE); 38 O resultado completo (R); 39 Três destinos (P); 40 Duas trilhas de moedas (P); 41 Quanto cabe no bolso? (P); 42 Quando a caixa abre? (T); 43 Pacotes para a turma (M); 44 Dois futuros da ação (T)
- **Avançado:** 1 Quanto vale a carteira? (ME); 2 Quem decide a taxa? (LE); 3 Um brinde de verdade? (M); 4 O dinheiro já reservado (C); 5 Um pacote ou só um? (M); 6 A meta mudou (P); 7 Metades de dois potes (PE); 8 Duas etiquetas (P); 9 Saltos do mesmo tamanho (P); 10 Dobrar ou somar? (P); 11 A compra e o amanhã (C); 12 O que o dinheiro compra (P); 13 A taxa da loja (LE); 14 Mais pães ou preço maior? (P); 15 Dois planos e dois prazos (T); 16 O escudo e o preço (LE); 17 Vender antes da data (LE); 18 A mesma janela de tempo (LE); 19 A regra da poupança (LE); 20 Cada título, seu relógio (LE); 21 A quem emprestei? (LE); 22 O que o escudo cobre? (LE); 23 O cartão de participação (T); 24 O placar da bolsa (LE); 25 O código secreto (LE); 26 A resposta mudou? (LE); 27 Duas funções na vila (LE); 28 Uma parte do CDI (LE); 29 Depósito ou rendimento? (R); 30 O preço do IPCA+ (LE); 31 Quanto dura a renda? (LE); 32 A porta do Reserva (LE); 33 Além do nome (LE); 34 Dois escudos (LE); 35 O limite do grupo (LE); 36 Um mês de cada vez (LE); 37 Por trás do certificado (LE); 38 O pagamento se repete? (LE); 39 Dois destinos e uma sobra (P); 40 A corrida das fichas (P); 41 Mais dinheiro, mais pão? (P); 42 Abrir no dia certo (T); 43 O pacote e a entrega (M); 44 Dois finais possíveis (T)

**Construtor** (44, 44, 44)

- **Básico:** 1 A feira da troca (M); 2 O caminho do Pix (M); 3 O que vem primeiro? (LM); 4 O caixa da turma (R); 5 Qual pacote levar? (C); 6 Até a meta (T); 7 Metade de quê? (P); 8 A etiqueta mudou (P); 9 Juros simples (P); 10 Juros sobre juros (P); 11 O peso das parcelas (P); 12 A cesta de preços (LC); 13 Quem define a Selic? (L); 14 Por dentro do PIB (LM); 15 Plano do cofrinho (P); 16 A hora do resgate (LC); 17 Regras da renda fixa (L); 18 O que cada índice mede? (LP); 19 Guardar de três jeitos (LP); 20 Quem fica devendo? (L); 21 O caminho do CDB (L); 22 O escudo tem limites (LE); 23 Sócio ou credor? (LR); 24 O mapa da bolsa (L); 25 Oferta ou cilada? (LE); 26 A pergunta da vez (R); 27 Quem fiscaliza? (L); 28 As pistas das siglas (L); 29 O dia do rendimento (LT); 30 Três títulos do Tesouro (L); 31 Rendas para o futuro (LT); 32 Antes de resgatar (LC); 33 Casa ou campo? (L); 34 Banco ou cooperativa? (L); 35 De olho na cobertura (LE); 36 Os fundos e seus setores (L); 37 Uma janela para a bolsa (L); 38 Ganhei ou perdi? (R); 39 Cada peça no seu lugar (P); 40 Dois caminhos do saldo (P); 41 Quanto ainda compro? (P); 42 Chega a tempo? (T); 43 O preço de verdade (C); 44 Emprestar ou participar? (R)
- **Intermediário:** 1 A feira de trocas (M); 2 Saldo, Pix e seguro (LM); 3 Uma bike, dois usos (LC); 4 O caixa da feira (R); 5 O frete muda tudo (C); 6 A última semana (T); 7 Partes da coleção (P); 8 Sobe e depois desce (P); 9 A base dos juros (P); 10 Juros que rendem (P); 11 À vista ou em partes? (P); 12 A mesma cesta? (P); 13 Notícia sobre a Selic (LE); 14 O retrato da cidade (LR); 15 De onde veio o ganho? (R); 16 Dinheiro para amanhã (T); 17 A regra e o resultado (LE); 18 Juros ou inflação? (LP); 19 O menor saldo (C); 20 Um título, um objetivo (LP); 21 Sou sócio ou credor? (LE); 22 No mesmo aplicativo (LE); 23 A conta do sócio (R); 24 Dentro de um índice (LR); 25 A oferta completa (R); 26 O que foi pedido? (R); 27 Quem supervisiona? (LE); 28 Cada taxa no seu lugar (LP); 29 Saldo e rendimento (T); 30 As três regras (LT); 31 Cinco ou vinte anos? (T); 32 A janela de acesso (LT); 33 Crédito e propriedade (LE); 34 RDC e RDB (LE); 35 O limite da garantia (LR); 36 A carteira do fundo (LR); 37 O que o ETF segue? (LE); 38 A venda é só uma parte (R); 39 Dividir sem repetir (P); 40 Duas curvas (P); 41 Compro mais ou menos? (P); 42 Antes do prazo (T); 43 Quantos pacotes? (C); 44 Dois futuros possíveis (R)
- **Avançado:** 1 Notas ou valor? (XC); 2 Quem decide a taxa? (LE); 3 O brinde compensa? (LC); 4 Já estava separado (RC); 5 Sobrou um produto (C); 6 A meta mudou (T); 7 Metade de quanto? (XC); 8 O desconto desfez? (PC); 9 O ganho se repete? (PC); 10 O ganho também rende (PC); 11 O compromisso de amanhã (RC); 12 Até onde vai a ficha? (PC); 13 Juros diferentes (LE); 14 O retrato da padaria (XC); 15 Dois planos, dois prazos (LE); 16 O que está protegido? (LE); 17 Antes da data final (LC); 18 A mesma régua (LE); 19 Uma regra para cada caso (LE); 20 Cada título tem regras (LE); 21 Quem recebe o dinheiro? (LE); 22 O selo do aplicativo (LE); 23 Entrou dinheiro e agora? (RE); 24 Pistas da carteira (LE); 25 A mensagem secreta (LE); 26 O teste de outra turma (RL); 27 Oferecer ou fiscalizar? (LE); 28 Uma parte do CDI (XC); 29 De onde veio o aumento? (RC); 30 O preço de hoje (LE); 31 O que vem na parcela? (RC); 32 O horário também conta (LE); 33 O nome não basta (LE); 34 Duas redes de proteção (LE); 35 Somar por grupo (XC); 36 Mês bom, mês incerto (LRE); 37 Por trás do papel (LE); 38 O mês seguinte (RE); 39 Cada moeda, um destino (P); 40 Qual curva dispara? (PC); 41 Mais dinheiro, menos? (PC); 42 O dia do resgate (T); 43 Etiqueta ou total? (C); 44 Sócio ou credor? (LE)

**Inventor** (46, 46, 46)

- **Básico:** 1 Uma feira, vários preços (MXC); 2 O caminho do Pix (LME); 3 O que vale levar? (LE); 4 Caixa do festival (RC); 5 Pacote ou unidade? (C); 6 A meta do clube (TC); 7 Qual é o todo? (PC); 8 A nova etiqueta (PC); 9 Ganho constante (XPC); 10 Juros sobre juros (PC); 11 Parcelas no calendário (PC); 12 O poder de compra (PC); 13 Quem define a taxa? (LE); 14 O que o PIB mede? (REC); 15 Prazo da equipe (LE); 16 Três tipos de risco (LE); 17 O contrato por dentro (LE); 18 Duas medidas de preços (LE); 19 Poupar ou aplicar? (LE); 20 Quem deve a quem? (LE); 21 Destino do empréstimo (LE); 22 Antes de confiar no selo (LE); 23 Cotação e distribuição (LRC); 24 A bolsa e seus índices (LE); 25 Oferta sob pressão (LE); 26 Qual dado usar? (RC); 27 Mapa da supervisão (LE); 28 Siglas da referência (LE); 29 Saque e aniversário (LE); 30 Três títulos públicos (LE); 31 Renda ao longo do tempo (LXE); 32 A janela de resgate (LXE); 33 Crédito e setor (LE); 34 Depósitos e garantias (LE); 35 O canal de venda (LE); 36 Imóveis e agronegócio (LRE); 37 O que está por trás? (LE); 38 O que sobrou? (RC); 39 A regra da poupança (LE); 40 Um limite por grupo (XC); 41 Orçamento em camadas (RXC); 42 Duas curvas de juros (XPC); 43 O peso da cesta (XC); 44 O mês do resgate (TC); 45 Comparar por quilo (XC); 46 Mesmo ganho, mesmo risco? (LE)
- **Intermediário:** 1 A feira das trocas (ME); 2 Conta ou seguro? (LE); 3 Uma bicicleta, dois usos (LE); 4 O caixa da mostra (RC); 5 Entrega na conta (MC); 6 Quantas semanas? (TC); 7 Metade de qual total? (PC); 8 A etiqueta mudou (PC); 9 A base fixa (PC); 10 Juros que se somam (PC); 11 Além da parcela (PC); 12 O saldo e a cesta (XC); 13 Juros na notícia (LE); 14 Produzir e repartir (RE); 15 Aporte ou rendimento? (RC); 16 Chega amanhã? (LTE); 17 Regra ou previsão? (LE); 18 Uma parte do CDI (XC); 19 Sacar ou esperar? (LE); 20 Qual título é esse? (LXE); 21 Credor ou sócio? (LE); 22 Um app, três ofertas (LE); 23 A venda não conta tudo (RC); 24 Seguir o índice (LE); 25 A assinatura escondida (ME); 26 O que foi pedido? (RLC); 27 Quem supervisiona? (LE); 28 Ler a referência (LE); 29 Data do crédito (LE); 30 Taxa combinada (LE); 31 Calendários de renda (LXE); 32 Aberto até quando? (LXE); 33 Título ou imóvel? (LE); 34 Duas letras trocadas (LE); 35 Mesmo banco, mesma proteção? (LE); 36 Por dentro do fundo (LE); 37 Dois ETFs, dois índices (LE); 38 Preço e distribuição (RC); 39 Antes da mensalização (XC); 40 O teto do grupo (RXC); 41 Meta com data (RXC); 42 Duas curvas (XC); 43 O ganho real (XC); 44 Prazo de resgate (TC); 45 Pacotes e sobras (XC); 46 Preço e retorno (XC)
- **Avançado:** 1 O mistério das notas (XE); 2 Quem decide a taxa? (LE); 3 O brinde vale a pena? (XE); 4 O saldo escondido (XE); 5 Uma ou duas unidades? (XE); 6 A meta mudou (XE); 7 Metade de quanto? (XE); 8 Voltou ao preço? (XE); 9 Descubra a origem (XE); 10 Juros sobre juros (XE); 11 Depois da compra (XE); 12 O que o saldo compra (XE); 13 Além da Selic (LE); 14 Preço ou quantidade? (XE); 15 Uma meta, um prazo (LE); 16 Proteção contra quê? (LE); 17 Antes do vencimento (LE); 18 Referência em aberto (XE); 19 A data do depósito (LE); 20 Cada título, uma regra (LE); 21 Para quem vai o dinheiro? (LE); 22 Um teto, dois produtos (XE); 23 Seis reais de lucro? (XE); 24 O que o fundo reúne? (LE); 25 A mensagem urgente (LE); 26 Teste a sua regra (LE); 27 Quem fiscaliza? (LE); 28 110% de quê? (XE); 29 Entrou ou rendeu? (XE); 30 A cotação de hoje (LE); 31 Renda com fim (XE); 32 Leia as condições (LE); 33 Por trás da sigla (LE); 34 Dois mecanismos (LE); 35 Marcas diferentes (XE); 36 O mês seguinte (LE); 37 O que o BDR representa? (LE); 38 O pagamento vai repetir? (XE); 39 Um mês ou um ano? (XE); 40 O limite que resta (XE); 41 O plano da equipe (XE); 42 Duas curvas de juros (XE); 43 O peso da cesta (XE); 44 Chega a tempo? (XE); 45 Frete e perdas (XE); 46 Sobe e desce (XE)

**Arquiteto** (48, 48, 48)

- **Básico:** 1 O caixa da feira (XE); 2 O caminho do Pix (LE); 3 A oferta relâmpago (LE); 4 Fechamento do mês (XE); 5 Quanto por unidade? (XE); 6 Viagem em grupo (XE); 7 Qual é a base? (XE); 8 O preço volta? (XE); 9 Juro constante (XE); 10 Juro sobre juro (XE); 11 Quanto custa parcelar? (XE); 12 O poder de compra (XE); 13 Quem define a taxa? (LE); 14 O valor produzido (XE); 15 Prazo da filmagem (LE); 16 Três tipos de risco (LE); 17 Leia o contrato (LE); 18 Quanto do CDI? (XE); 19 Guardar ou aplicar? (LE); 20 Títulos públicos (LE); 21 Quem é o devedor? (LE); 22 Proteção do crédito (LE); 23 Sócio por um dia (XE); 24 Bolsa ou índice? (LE); 25 Ganho real (XE); 26 Hoje ou depois? (XE); 27 Clique sob pressão (LE); 28 Revise a resposta (LE); 29 Quem fiscaliza? (LE); 30 Siglas no contrato (LE); 31 Dia de aniversário (LE); 32 Três regras de juros (LE); 33 Renda mensal (LE); 34 Tesouro Reserva (LE); 35 Imóvel ou agro? (LE); 36 Banco ou cooperativa? (LE); 37 Mesma vitrine (LE); 38 Dentro dos fundos (LE); 39 Índice e certificado (LE); 40 Resultado por cota (XE); 41 A regra dos 8,5% (LE); 42 O teto do grupo (XE); 43 Verba do projeto (XE); 44 Duas curvas de juros (XE); 45 O peso dos preços (XE); 46 Dinheiro a tempo (XE); 47 Frete e perdas (XE); 48 Riscos em comum? (LE)
- **Intermediário:** 1 A feira de trocas (XE); 2 Quem resolve? (LE); 3 Preciso da bicicleta? (LE); 4 O extra no caixa (XE); 5 Frete ou desconto? (XE); 6 A última rodada (XE); 7 Metade de quê? (XE); 8 A etiqueta mudou (XE); 9 Base fixa (XE); 10 Saldo que rende (XE); 11 O peso da parcela (XE); 12 Cabe mais na cesta? (XE); 13 Juros na manchete (LE); 14 Renda na cidade (LE); 15 Depósito ou ganho? (LE); 16 A reserva de amanhã (LE); 17 Regra ou promessa? (LE); 18 Além de 100% (XE); 19 A hora do saque (LE); 20 Renda para estudar (LE); 21 Credor ou sócio? (LE); 22 Na mesma corretora (LE); 23 A ação caiu. E daí? (XE); 24 Seguir o índice (LE); 25 Depois da tarifa (XE); 26 De volta a hoje (XE); 27 Oferta com assinatura (LE); 28 Revise a conta (XE); 29 Quem supervisiona? (LE); 30 Três referências (LE); 31 O dia do crédito (LE); 32 Taxas do Tesouro (LE); 33 Quando termina? (LE); 34 Janela de acesso (LE); 35 Imóvel ou crédito? (LE); 36 RDC ou RDB? (LE); 37 A garantia vale? (LE); 38 Dentro da carteira (LE); 39 Por trás da sigla (LE); 40 A cota e o repasse (XE); 41 No limite de 8,5% (XE); 42 Dois tetos do FGC (XE); 43 Uma meta com data (XE); 44 A base de cada mês (XE); 45 Quanto ganhei de fato? (XE); 46 O dia do resgate (XE); 47 Só pacotes inteiros (XE); 48 O preço e o retorno (XE)
- **Avançado:** 1 Menos notas, menos valor? (XE); 2 Quem decide a taxa? (LE); 3 O preço do brinde (XE); 4 O saldo já tem destino (XE); 5 Duas por menos? (XE); 6 A meta mudou (XE); 7 Metades diferentes (XE); 8 A volta dos 20% (XE); 9 De volta à base (XE); 10 Desfazer os juros (XE); 11 Amanhã tem conta (XE); 12 O ganho real (XE); 13 Juros do empréstimo (LE); 14 Preço ou volume? (XE); 15 Prazo para quê? (LE); 16 Qual é o risco? (LE); 17 Vender ou esperar? (LE); 18 A regra e o futuro (XE); 19 A regra da poupança (LE); 20 Regras do Tesouro (LE); 21 Banco ou cooperativa? (LE); 22 Um grupo, um limite (XE); 23 O repasse bastou? (XE); 24 Por dentro dos fundos (LE); 25 Quantas cestas? (XE); 26 Na mesma data (XE); 27 Mensagem suspeita (LE); 28 Acertar e explicar (LE); 29 Quem supervisiona? (LE); 30 110% de quê? (XE); 31 Depósito ou ganho? (XE); 32 IPCA+ antes do fim (LE); 33 Renda com data final (LE); 34 Ler além da taxa (LE); 35 O que a sigla conta? (LE); 36 Qual mecanismo? (LE); 37 Dois bancos, um grupo? (XE); 38 O mês seguinte (LE); 39 Além do BDR (LE); 40 Lucro e distribuição (LE); 41 Mês contra ano (XE); 42 Quanto ainda cabe? (XE); 43 Refazer o plano (XE); 44 Duas curvas (XE); 45 O peso da cesta (XE); 46 Dinheiro a tempo? (XE); 47 Frete e perdas (XE); 48 Subiu e caiu (XE)

**Visionário** (48, 48, 48)

- **Básico:** 1 Caixa do festival (XE); 2 Pix e devolução (LE); 3 Comprar sob pressão (LE); 4 Contas do cineclube (XE); 5 Pedido da oficina (XE); 6 Caixa da viagem (XE); 7 Divisão da verba (XE); 8 Ingresso em promoção (XE); 9 Base constante (XE); 10 Juros acumulados (XE); 11 Preço do crédito (XE); 12 Cesta do mês (XE); 13 A decisão do Copom (LE); 14 Produção e renda (XE); 15 Prazo da filmagem (LE); 16 Risco e liquidez (LE); 17 Taxa em contrato (LE); 18 Escolha do índice (XE); 19 Verba reservada (LE); 20 Canal e emissor (LE); 21 Crédito ou sociedade? (LE); 22 O que está coberto? (LE); 23 Preço e dividendos (XE); 24 A manchete da bolsa (LE); 25 Retorno líquido e real (XE); 26 Duas datas (XE); 27 Assinatura em oferta (LE); 28 Auditoria da resposta (LE); 29 Quem supervisiona? (LE); 30 Qual referência? (LE); 31 Saque e aniversário (LE); 32 Venda antecipada (LE); 33 Quando começa a renda? (LE); 34 Regras do Reserva (LE); 35 LCI ou LCA? (LE); 36 RDB ou RDC? (LE); 37 A vitrine do banco (LE); 38 Fundos e setores (LE); 39 O que o BDR representa? (LE); 40 Balanço por cota (XE); 41 A fronteira de 8,5% (LE); 42 Limites do FGC (XE); 43 Orçamento do evento (XE); 44 Dois regimes (XE); 45 Índice da cesta (XE); 46 Calendário de resgate (XE); 47 Custo por quilo (XE); 48 Projeção e risco (LE)
- **Intermediário:** 1 A feira de trocas (XE); 2 Quem resolve? (LE); 3 Preciso da bicicleta? (LE); 4 Caixa em movimento (XE); 5 Frete ou desconto? (XE); 6 A última rodada (XE); 7 Metade de quê? (XE); 8 A etiqueta mudou (XE); 9 Base fixa (XE); 10 Saldo que rende (XE); 11 O peso da parcela (XE); 12 Cabe mais na cesta? (XE); 13 Juros na manchete (LE); 14 Renda na cidade (LE); 15 Depósito ou ganho? (LE); 16 A reserva de amanhã (LE); 17 Regra ou promessa? (LE); 18 Além de 100% (XE); 19 A hora do saque (LE); 20 Renda para estudar (LE); 21 Credor ou sócio? (LE); 22 Na mesma corretora (LE); 23 A ação caiu. E daí? (XE); 24 Seguir o índice (LE); 25 Depois da tarifa (XE); 26 De volta a hoje (XE); 27 Oferta com assinatura (LE); 28 Revise a conta (XE); 29 Quem supervisiona? (LE); 30 Três referências (LE); 31 O dia do crédito (LE); 32 Taxas do Tesouro (LE); 33 Quando termina? (LE); 34 Janela de acesso (LE); 35 Imóvel ou crédito? (LE); 36 RDC ou RDB? (LE); 37 A garantia vale? (LE); 38 Dentro da carteira (LE); 39 Por trás da sigla (LE); 40 A cota e o repasse (XE); 41 No limite de 8,5% (XE); 42 Dois tetos do FGC (XE); 43 Uma meta com data (XE); 44 A base de cada mês (XE); 45 Quanto ganhei de fato? (XE); 46 O dia do resgate (XE); 47 Só pacotes inteiros (XE); 48 O preço e o retorno (XE)
- **Avançado:** 1 Menos notas, menos valor? (XE); 2 Quem decide a taxa? (LE); 3 O preço do brinde (XE); 4 O saldo já tem destino (XE); 5 Duas por menos? (XE); 6 A meta mudou (XE); 7 Metades diferentes (XE); 8 A volta dos 20% (XE); 9 De volta à base (XE); 10 Desfazer os juros (XE); 11 Amanhã tem conta (XE); 12 O ganho real (XE); 13 Juros do empréstimo (LE); 14 Preço ou volume? (XE); 15 Prazo para quê? (LE); 16 Qual é o risco? (LE); 17 Vender ou esperar? (LE); 18 A regra e o futuro (XE); 19 A regra da poupança (LE); 20 Regras do Tesouro (LE); 21 Banco ou cooperativa? (LE); 22 Um grupo, um limite (XE); 23 O repasse bastou? (XE); 24 Por dentro dos fundos (LE); 25 Quantas cestas? (XE); 26 Na mesma data (XE); 27 Mensagem suspeita (LE); 28 Acertar e explicar (LE); 29 Quem supervisiona? (LE); 30 110% de quê? (XE); 31 Depósito ou ganho? (XE); 32 IPCA+ antes do fim (LE); 33 Renda com data final (LE); 34 Ler além da taxa (LE); 35 O que a sigla conta? (LE); 36 Qual mecanismo? (LE); 37 Dois bancos, um grupo? (XE); 38 O mês seguinte (LE); 39 Além do BDR (LE); 40 Lucro e distribuição (LE); 41 Mês contra ano (XE); 42 Quanto ainda cabe? (XE); 43 Refazer o plano (XE); 44 Duas curvas (XE); 45 O peso da cesta (XE); 46 Dinheiro a tempo? (XE); 47 Frete e perdas (XE); 48 Subiu e caiu (XE)

**Realizador** (48, 48, 48)

- **Básico:** 1 Caixa da feira (XE); 2 Pix e devolução (LE); 3 Comprar sob pressão (LE); 4 Contas do cineclube (XE); 5 Pedido da oficina (XE); 6 Caixa da viagem (XE); 7 Divisão da verba (XE); 8 Ingresso em promoção (XE); 9 Base constante (XE); 10 Juros acumulados (XE); 11 Preço do crédito (XE); 12 Cesta do mês (XE); 13 A decisão do Copom (LE); 14 Produção e renda (XE); 15 Prazo da filmagem (LE); 16 Risco e liquidez (LE); 17 Taxa em contrato (LE); 18 Escolha do índice (XE); 19 Verba reservada (LE); 20 Canal e emissor (LE); 21 Crédito ou sociedade? (LE); 22 O que está coberto? (LE); 23 Preço e dividendos (XE); 24 A manchete da bolsa (LE); 25 Retorno líquido e real (XE); 26 Duas datas (XE); 27 Assinatura em oferta (LE); 28 Auditoria da resposta (LE); 29 Quem supervisiona? (LE); 30 Qual referência? (LE); 31 Saque e aniversário (LE); 32 Venda antecipada (LE); 33 Quando começa a renda? (LE); 34 Regras do Reserva (LE); 35 LCI ou LCA? (LE); 36 RDB ou RDC? (LE); 37 A vitrine do banco (LE); 38 Fundos e setores (LE); 39 O que o BDR representa? (LE); 40 Balanço por cota (XE); 41 A fronteira de 8,5% (LE); 42 Limites do FGC (XE); 43 Orçamento do evento (XE); 44 Dois regimes (XE); 45 Índice da cesta (XE); 46 Calendário de resgate (XE); 47 Custo por quilo (XE); 48 Projeção e risco (LE)
- **Intermediário:** 1 A feira de trocas (XE); 2 Quem resolve? (LE); 3 Preciso da bicicleta? (LE); 4 Caixa em movimento (XE); 5 Frete ou desconto? (XE); 6 A última rodada (XE); 7 Metade de quê? (XE); 8 A etiqueta mudou (XE); 9 Base fixa (XE); 10 Saldo que rende (XE); 11 O peso da parcela (XE); 12 Cabe mais na cesta? (XE); 13 Juros na manchete (LE); 14 Renda na cidade (LE); 15 Depósito ou ganho? (LE); 16 A reserva de amanhã (LE); 17 Regra ou promessa? (LE); 18 Além de 100% (XE); 19 A hora do saque (LE); 20 Renda para estudar (LE); 21 Credor ou sócio? (LE); 22 Na mesma corretora (LE); 23 A ação caiu. E daí? (XE); 24 Seguir o índice (LE); 25 Depois da tarifa (XE); 26 De volta a hoje (XE); 27 Oferta com assinatura (LE); 28 Revise a conta (XE); 29 Quem supervisiona? (LE); 30 Três referências (LE); 31 O dia do crédito (LE); 32 Taxas do Tesouro (LE); 33 Quando termina? (LE); 34 Janela de acesso (LE); 35 Imóvel ou crédito? (LE); 36 RDC ou RDB? (LE); 37 A garantia vale? (LE); 38 Dentro da carteira (LE); 39 Por trás da sigla (LE); 40 A cota e o repasse (XE); 41 No limite de 8,5% (XE); 42 Dois tetos do FGC (XE); 43 Uma meta com data (XE); 44 A base de cada mês (XE); 45 Quanto ganhei de fato? (XE); 46 O dia do resgate (XE); 47 Só pacotes inteiros (XE); 48 O preço e o retorno (XE)
- **Avançado:** 1 Menos notas, menos valor? (XE); 2 Quem decide a taxa? (LE); 3 O preço do brinde (XE); 4 O saldo já tem destino (XE); 5 Duas por menos? (XE); 6 A meta mudou (XE); 7 Metades diferentes (XE); 8 A volta dos 20% (XE); 9 De volta à base (XE); 10 Desfazer os juros (XE); 11 Amanhã tem conta (XE); 12 O ganho real (XE); 13 Juros do empréstimo (LE); 14 Preço ou volume? (XE); 15 Prazo para quê? (LE); 16 Qual é o risco? (LE); 17 Vender ou esperar? (LE); 18 A regra e o futuro (XE); 19 A regra da poupança (LE); 20 Regras do Tesouro (LE); 21 Banco ou cooperativa? (LE); 22 Um grupo, um limite (XE); 23 O repasse bastou? (XE); 24 Por dentro dos fundos (LE); 25 Quantas cestas? (XE); 26 Na mesma data (XE); 27 Mensagem suspeita (LE); 28 Acertar e explicar (LE); 29 Quem supervisiona? (LE); 30 110% de quê? (XE); 31 Depósito ou ganho? (XE); 32 IPCA+ antes do fim (LE); 33 Renda com data final (LE); 34 Ler além da taxa (LE); 35 O que a sigla conta? (LE); 36 Qual mecanismo? (LE); 37 Dois bancos, um grupo? (XE); 38 O mês seguinte (LE); 39 Além do BDR (LE); 40 Lucro e distribuição (LE); 41 Mês contra ano (XE); 42 Quanto ainda cabe? (XE); 43 Refazer o plano (XE); 44 Duas curvas (XE); 45 O peso da cesta (XE); 46 Dinheiro a tempo? (XE); 47 Frete e perdas (XE); 48 Subiu e caiu (XE)

**Títulos repetidos entre faixas, na mesma posição:** Ar I e Vi I, 47 de 48; Vi I e Re I, 48 de 48; Ar A e Vi A, 48 de 48; Vi A e Re A, 48 de 48; Vi B e Re B, 47 de 48.
Quem muda de faixa encontra o mesmo mapa. Só comparei os títulos; se as rodadas mudam, não está confirmado.

### A.3 Computação

**Faísca**

- **Básico:** Acenda o farol; Prepare a mesa; Onde guardar?; Está ligado?; Posso mostrar?; A festa do farol
- **Intermediário:** A batida que volta; Luzes da festa; A campainha; Um som de dois jeitos; Pausa combinada; O recado viajou
- **Avançado:** A ponte muda; Saídas do jardim; O sino da porta; Sinal de saída; Aviso à turma; Meu nome fica comigo

**Explorador**

- **Básico:** O carteiro da praça; O mapa sem enfeites; Duas máquinas na oficina; O que dá para tocar?; A escola e a praça; O número sem legenda
- **Intermediário:** O trem dos carimbos; O passo da dança; A caixa e a bola; A mesa dos sons; Um convite para todos; O tablet da turma
- **Avançado:** Pare no sino; Caminho e som; A história do tucano; Busca no acervo; Antes de compartilhar; O show das luzes

**Construtor**

- **Básico:** A planta da feira; A lista muda; Por dentro da cabine; Cabine em teste; Quem publicou?; Manual da feira
- **Intermediário:** A esteira da oficina; Portas da feira; Pontes do bairro; Desenho por sinais; Paleta em números; Pesquisa com respeito; Créditos do mural; Duas cópias do cartaz; A vez de imprimir; Quem organiza a cabine?
- **Avançado:** Um piso inteiro; A feira em quatro vistas; Atendimento da feira; Montagem em equipe; O mapa em trânsito; O boato da feira; Um trabalho que mudou; Ferramenta certa; Guia do visitante; Revisão antes da mostra

**Inventor**

- **Básico:** Um placar confiável; A foto em pacotes; Revisão entre colegas; Duas opiniões
- **Intermediário:** Uma moeda só; Fichas de missão; Conexões da turma; Pasta de produção; Conta protegida; A conversa saiu do rumo
- **Avançado:** A chuva muda de fase; O sensor da horta; A mensagem chegou?; O caminho do aparelho; Destino das peças; Boletim da horta

**Arquiteto**

- **Básico:** A fila do festival; Cadastro do evento; Entrada e retorno; Para que esse dado?; Um alerta inesperado; Debate do evento
- **Intermediário:** A porta do estúdio; Recepção programada; A fila do festival; Da sala ao servidor; Cartaz em viagem; Arquivo do evento; Dados protegidos; Uma sala mais segura; Uma manchete em três meios; A imagem da campanha
- **Avançado:** A rede da mostra; Pasta dentro de pasta; Módulos da mostra; Duas bilheterias; Qualidade do ar; Mapa de acessibilidade; O gráfico convence?; O problema do bairro; Tecnologia e trabalho; Destino da estrutura

**Visionário**

- **Básico:** A previsão da fila; Quanto tempo na fila?; Uma peça reaproveitável; O novo compartilhamento; Profissões em transformação; Segunda fonte; O sistema em uma página; Atenção e bem-estar
- **Intermediário:** Do pedido ao serviço; Buscar sem desperdiçar; Serviço em dia de pico; Como a sugestão foi feita?; Dados da mobilidade; Um botão que exclui; Rede do projeto; O alcance da divulgação; Quem participa da conversa?; O debate precisa de ajuda
- **Avançado:** Gerador de formulários; Quando o modelo deve parar; Robô de irrigação; A mostra sustentável; Defesa da proposta; Direitos na entrega; Exposição digital

**Realizador**

- **Básico:** Reservas sem duplicar; A lista de presença; O formulário mínimo; O aviso corrigido; Um painel para todos; O grupo do turno
- **Intermediário:** Tempo de busca; Fila de sincronização; Previsão sob revisão; Trabalho em equipe; Uma entrega possível; Créditos em dia
- **Avançado:** Uma regra que cria regras; Quando interromper?; O carrinho da oficina; Falha na central; Auditoria de triagem; A proposta da cooperativa

**Computação por tipo de interação** (leitura minha dos enunciados; um jogo pode ter mais de um tipo)

| Tipo | Exemplos por faixa |
| --- | --- |
| Montar e testar um programa | Fa Acenda o farol; Ex O carteiro da praça, Pare no sino; Co A esteira da oficina; In A chuva muda de fase; Ar A porta do estúdio; Vi Robô de irrigação; Re Quando interromper? |
| Pôr em ordem | Fa Prepare a mesa; Ex A história do tucano; Co A lista muda; In Fichas de missão; Ar A fila do festival; Re Fila de sincronização |
| Separar em grupos | Fa Onde guardar?; Ex O que dá para tocar?; Co Por dentro da cabine; In Destino das peças; Ar Destino da estrutura |
| Ligar peças e redes | Ex A mesa dos sons; Co Pontes do bairro; In Conexões da turma; Ar A rede da mostra; Vi Rede do projeto |
| Escolher com prova | Fa Posso mostrar?; Ex Antes de compartilhar; Co Quem publicou?; In Conta protegida; Ar Um alerta inesperado; Vi Segunda fonte; Re Auditoria de triagem |
| Fazer um documento | Ex Um convite para todos; Co Guia do visitante; In Boletim da horta; Ar Cartaz em viagem; Vi O sistema em uma página; Re O formulário mínimo |
| Explorar um aparelho simulado | Fa Está ligado?; Ex Busca no acervo; Co Cabine em teste; In O sensor da horta; Ar Arquivo do evento |
| Investigar dados | Co O mapa em trânsito; In Um placar confiável; Ar Qualidade do ar; Vi Dados da mobilidade; Re Tempo de busca |
| Conversar e decidir | Fa Pausa combinada; Co Pesquisa com respeito; In Duas opiniões; Ar Debate do evento; Vi Quem participa da conversa?; Re Trabalho em equipe |
