# Aula 31 · Lados, cantos e decomposições de polígonos

Decompor um polígono convexo em triângulos traçando as diagonais de um só canto, explicar por que são n − 2 triângulos e calcular a soma dos ângulos, prevendo quanto ela muda quando o número de lados muda. · Faça você: Qual é a soma dos ângulos de um polígono de 14 lados? Do canto amarelo, trace as diagonais. Previsão antes de começar: A soma dos ângulos do polígono de 14 lados passa de 2000°? Depois do acerto, a revisão da solução de um colega. Depois, outro caso: Agora um polígono de 13 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos. · Plano do jogo: Diagonais de um canto · Contar triângulos · 180 cada · Ordem: vídeos 1 e 2 e Faça você (que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/31-poligonos.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-31-ideia · Triângulos que não se sobrepõem

Duração estimada: 108 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto, Zappy · Cenário: `laboratorio-maker` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto`, Debinha Arquiteto `debinha-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na robótica, o Dedé e a Debinha programam um robô que desenha polígonos, e o programa precisa saber quanto somam os ângulos de dentro.” | conjunto | Laboratório de ideias; o robô de desenho sobre uma folha grande com um pentágono traçado; Dedé ao notebook, Debinha ao lado da folha. Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `sentado`; Debinha `repouso` | robô | situar |
| 2 | “Ele escreveu a solução em linhas para o quadrado.” | detalhe | Quadro de investigação; na área Hipótese, um quadrado com quatro triângulos até o centro. Ao lado, a solução do Dedé em linhas numeradas: 1. Quadrado: 4 lados. 2. Do centro saem 4 triângulos. 3. 4 × 180 = 720. 4. O quadrado soma 720°. | Dedé `pensar` | robô | registrar a hipótese |
| 3 | “Um quadrado tem quatro ângulos retos.” | detalhe | Nada se mexe; ao lado das linhas, o quadrado com os quatro cantos marcados com o símbolo de ângulo reto. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | conferir uma linha por um critério |
| 4 | “Quatro ângulos retos somam trezentos e sessenta.” | detalhe | Na linha 3, os quatro ângulos do centro ganham contorno laranja e se juntam num círculo marcado 360°; a linha 3 fica riscada. | Dedé `repouso` | linhas | explicar o engano |
| 5 | “A Debinha propôs outro corte, ligando um canto só aos cantos que não são vizinhos.” | detalhe | Área Teste: um hexágono com o canto de cima amarelo; três diagonais saem dele, uma de cada vez, e quatro triângulos se pintam, numerados. | Debinha `apontar-d` | hexágono | testar |
| 6 | “Agora todo ângulo de triângulo é um pedaço de um ângulo do polígono.” | detalhe | Embaixo do hexágono: (n − 2) × 180°; sob cada símbolo, a legenda: n = lados; n − 2 = triângulos; 180° = soma de um triângulo. No hexágono: (6 − 2) × 180° = 720°. | só a voz da Helena | hexágono | notação com significado |
| 7 | “E se um canto do polígono apontar para dentro?” | medio | O Zappy aparece no canto da folha, longe do hexágono e da fórmula, e fala; Helena e a dupla olham para ele. | Zappy `falando`; Helena `escuta` (curiosa); Dedé `sentado`; Debinha `repouso` | fórmula | propor o caso de fronteira |
| 8 | “Boa pergunta, Zappy!” | detalhe | Ao lado, um polígono com um canto para dentro e uma diagonal tracejada que sai dele, em vermelho; embaixo, “÷ n só se for regular”. | Zappy `pensando` | fórmula | dizer o limite |
| 9 | “Explique em voz alta, com o pentágono, por que n menos dois conta os triângulos.” | conjunto | Volta ao quadro de investigação completo, parado, com um pentágono vazio e o canto amarelo ao lado. **pausa de 3 s** | Helena `escuta` (atencao); Dedé `repouso`; Debinha `repouso` | tudo | passar a vez |

**Voz do Zappy:** “E se um canto do polígono apontar para dentro?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** o quadro de investigação com o hexágono cortado em quatro triângulos e a fórmula com a legenda, parados, enquanto quem assiste explica com o pentágono.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, `zappy`, cenário `laboratorio-maker`, objetos `robo-de-desenho`, `quadro-de-investigacao`, `solucao-em-linhas`, `poligono`, `diagonal`, `formula-com-legenda`. O que falta desenhar está no [README](README.md).

## Clipe video-31-aplicar · Um lado a mais

Duração estimada: 91 s (pela fala, com as pausas) · Elenco: Helena, Dedé Arquiteto, Debinha Arquiteto · Cenário: `laboratorio-maker` · Figurino: Helena `helena-aula`, Dedé Arquiteto `dede-arquiteto`, Debinha Arquiteto `debinha-arquiteto`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O robô já sabe o hexágono, com setecentos e vinte graus.” | conjunto | Laboratório; na folha, o hexágono pronto com 720° escrito; ao lado, um heptágono ainda sem diagonais. Dedé e Debinha à bancada; Helena à esquerda. | Helena `apresentar` (curiosa); Dedé `repouso`; Debinha `repouso` | folha | situar |
| 2 | “O Dedé traçou as diagonais do heptágono e contou de novo: cinco triângulos, novecentos graus.” | comparacao | Metade esquerda: o heptágono com 4 diagonais e 5 triângulos numerados; embaixo, 5 × 180 = 900°. | só a voz da Helena | hexágono | mostrar a estratégia 1 |
| 3 | “Não vou traçar tudo de novo: eu parto do hexágono.” | comparacao | Debinha fala, ao lado do hexágono pronto; nada mais se mexe. | Debinha `falando`; Dedé `repouso` | estratégia do Dedé | o plano da Debinha |
| 4 | “Um lado a mais é um triângulo a mais, e cada triângulo soma cento e oitenta graus.” | comparacao | Metade direita, mesma altura: o hexágono e um triângulo novo encostado num lado, que vira heptágono; embaixo, 720 + 180 = 900°. | só a voz da Helena | estratégia do Dedé | mostrar a estratégia 2 |
| 5 | “O que cada estratégia mostra que a outra não mostra?” | comparacao | As duas metades paradas, lado a lado. **pausa de 3 s** | Helena `escuta` (curiosa); Dedé `pensar`; Debinha `pensar` | tudo | comparar estratégias |
| 6 | “O desenho do Dedé mostra os triângulos de verdade, mas pede tudo de novo a cada polígono.” | comparacao | Embaixo do Dedé, o rótulo “Mostra os triângulos”; embaixo da Debinha, “Mostra a mudança”; uma tabela pequena: 5 lados 540°, 6 lados 720°, 7 lados 900°, com setas +180 entre as linhas. | só a voz da Helena | as duas estratégias | comparar estratégias |
| 7 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 31; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Diagonais de um canto”, “Contar triângulos”, “180 cada”. | Helena `apresentar` (curiosa) | palco | ponte |
| 8 | “O polígono tem catorze lados, e o canto amarelo está no alto.” | conjunto | Visual do jogo: o polígono de 14 lados com os cantos marcados e o canto de cima amarelo; nenhuma diagonal. | Helena `apontar-d` (atencao) | polígono | apresentar o caso |
| 9 | “Antes de traçar, faça a sua aposta: a soma dos ângulos do polígono de catorze lados passa de dois mil graus?” | conjunto | Nenhuma diagonal aparece. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Voz da Debinha:** “Não vou traçar tudo de novo: eu parto do hexágono.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dela entra no lugar.

**Último quadro:** o polígono de catorze lados com o canto amarelo, sem diagonais, e o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `dede-arquiteto`, `debinha-arquiteto`, cenário `laboratorio-maker`, objetos `poligono`, `diagonal`, `tabela-de-casos`, `cartao-do-plano`, `cartao-do-jogo`. O que falta desenhar está no [README](README.md).
