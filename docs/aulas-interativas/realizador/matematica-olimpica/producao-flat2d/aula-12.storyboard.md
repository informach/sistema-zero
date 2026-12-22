# Aula 12 · Padrões em números, tabelas e desenhos

Achar o elemento de uma posição num padrão que se repete escrevendo a posição como n = k · q + r, reconhecer que resto zero corresponde ao último elemento do bloco e justificar que posições cuja diferença é múltiplo do tamanho do bloco têm o mesmo elemento. · Faça você: Estrela, círculo, quadrado... Qual fica na posição 24? Primeiro toque no bloco que se repete. Previsão antes de começar: Até a posição 24, quantos blocos de 3 cabem inteiros? Depois do acerto, a situação nova. Depois, outro caso: Agora a posição 46. O bloco já está marcado: pule blocos e escolha o símbolo. · Plano do jogo: Achar o bloco · Pular blocos · Ver a sobra · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (conferir a solução, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/12-padroes-iniciais.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-12-ideia · O treino do dia vinte e oito

Duração estimada: 93 s (pela fala, com as pausas) · Elenco: Helena, Débora, Zappy · Cenário: `apartamento-da-debora` · Figurino: Helena `helena-aula`, Débora `debora`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A academia da Débora alterna quatro treinos, um por dia: perna, costas, peito e ombro.” | conjunto | Apartamento da Débora; ela com a ficha da academia presa na geladeira: Perna, Costas, Peito, Ombro, e o calendário do mês ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); Débora `repouso` | geladeira | situar |
| 2 | “Agrupe os dias em blocos de quatro.” | detalhe | O calendário ganha faixas de 4 em 4 dias; embaixo: n = 4q + r; sob cada letra, o nome: “o dia”, “blocos inteiros”, “o que sobra, de 0 a 3”. | Débora `apontar-d` | calendário | notação com significado |
| 3 | “Pelo resto, que treino cai no dia trinta e um?” | detalhe | O dia 31 pisca no calendário; a notação parada. **pausa de 3 s** | Helena `escuta` (curiosa); Débora `pensar` | tudo | aplicar |
| 4 | “Trinta e um é quatro vezes sete, mais três: sobra três, o terceiro treino, peito.” | detalhe | Ao lado: 31 = 4 · 7 + 3; o dia 31 ganha a cor do treino de peito. | só a voz da Helena | notação | conferir |
| 5 | “Sobra zero, então o dia vinte e oito volta ao primeiro treino?” | detalhe | O Zappy aparece no canto do calendário, longe do dia 28, que mostra “28 = 4 · 7 + 0”. | Zappy `falando`; Helena `escuta` (curiosa); Débora `pensar` | calendário | tentar o engano comum |
| 6 | “Boa tentativa, Zappy.” | detalhe | O sétimo bloco acende do dia 25 ao 28; o 28 ganha a cor do ombro; o 29 ganha a cor da perna, com a etiqueta “recomeça”. | Helena `apresentar` (atencao); Débora `repouso`; Zappy `pensando` | notação | explicar o engano |
| 7 | “A condição: o bloco começa no dia um.” | detalhe | A etiqueta “o bloco começa no dia 1” sob a notação. | só a voz da Helena | notação | nomear a condição |
| 8 | “Diga em voz alta o treino da Débora no dia quarenta, pelo resto.” | conjunto | Volta à geladeira com o calendário, a notação e o dia 28 marcado, parados. **pausa de 3 s** | Helena `escuta` (atencao); Débora `repouso` | tudo | passar a vez |

**Voz do Zappy:** “Sobra zero, então o dia vinte e oito volta ao primeiro treino?” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dele entra no lugar.

**Último quadro:** o calendário com os blocos de quatro dias, a notação n igual a quatro q mais r e o dia vinte e oito marcado como o último do bloco, parados, enquanto quem assiste diz o treino do dia quarenta.

**Acervo usado:** `helena`, `debora`, `zappy`, cenário `apartamento-da-debora`, objetos `ficha-da-academia`, `calendario-do-mes`, `notacao-n-4q-r`. O que falta desenhar está no [README](README.md).

## Clipe video-12-ideia-1 · Contar de bloco em bloco ou olhar a diferença

Duração estimada: 120 s (pela fala, com as pausas) · Elenco: Helena, André, Débora · Cenário: `sala-do-cursinho` · Figurino: Helena `helena-aula`, André `andre`, Débora `debora`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “No cursinho do André, as revisões de sábado alternam três áreas: matemática, natureza e linguagens.” | conjunto | Sala do cursinho; no mural, o calendário de revisões: M, N, L repetidos; o sábado 10 marcado com M. André e Débora nas carteiras. Helena à esquerda. | Helena `apresentar` (curiosa); André `sentado`; Débora `sentado` | mural | situar |
| 2 | “A Débora conta de três em três a partir do sábado dez, sempre matemática, até o trinta e quatro.” | comparacao | Metade esquerda: a contagem da Débora, saltos de 3 a partir do 10 até o 34, todos com M; o 35 com N. | só a voz da Helena | mural | mostrar o método 1 |
| 3 | “O André olha a diferença: do dez ao trinta e cinco são vinte e cinco sábados, três vezes oito, mais um.” | comparacao | Metade direita, os mesmos dados: 35 − 10 = 25 = 3 · 8 + 1; “anda 1: M → N”. | só a voz da Helena | contagem da Débora | mostrar o método 2 |
| 4 | “Contar de bloco em bloco mostra cada passo e não erra, mas cresce com a distância.” | comparacao | Embaixo da esquerda, o rótulo “Mostra cada bloco”; embaixo da direita, “Vai direto: divide a diferença por 3”. | Helena `apresentar` (atencao); André `repouso`; Débora `repouso` | os dois métodos | comparar os métodos |
| 5 | “No quadro de decisão, o escritório da Débora faz cópias de segurança em rodízio de três discos, um por dia.” | detalhe | Quadro de decisão. Situação: “Discos A, B, C em rodízio; dia 33 e dia 3”. Caminhos: “Diferença múltipla de 3?”, “Os dois terminam em 3”, “Olhar a etiqueta hoje”. | Helena `apresentar` (atencao); André `repouso`; Débora `repouso` | métodos | pôr a decisão à prova |
| 6 | “Qual caminho decide se é o mesmo disco?” | detalhe | Os três caminhos parados, sem marca. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar`; Débora `pensar` | tudo | escolher o caminho |
| 7 | “A diferença: trinta é três vezes dez, blocos inteiros: o mesmo disco.” | detalhe | Em Razão: 33 − 3 = 30 = 3 · 10; ao lado, “13 e 3: diferença 10, não é múltiplo de 3” riscando o atalho. | só a voz da Helena | caminhos | justificar a decisão |
| 8 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 12; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar o bloco”, “Pular blocos”, “Ver a sobra”. | Helena `apresentar` (curiosa) | palco | ponte |
| 9 | “Estrela, círculo, quadrado, e a pergunta é a posição vinte e quatro.” | conjunto | Visual do jogo: a fila com estrela, círculo, quadrado repetidos e o cartão da posição 24 coberto ao longe. | Helena `apontar-d` (atencao) | fila | apresentar o caso |
| 10 | “Antes de pular, aposte: até a posição vinte e quatro, cabem sete, oito ou nove blocos de três inteiros?” | conjunto | Nenhum bloco é marcado. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** a fila de símbolos com estrela, círculo e quadrado e a posição vinte e quatro coberta ao longe, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `andre`, `debora`, cenário `sala-do-cursinho`, objetos `calendario-de-revisoes`, `contagem-de-tres-em-tres`, `conta-da-diferenca`, `quadro-de-decisao`, `cartao-do-plano`, `fila-de-simbolos`. O que falta desenhar está no [README](README.md).

## Clipe video-12-conferir · Conferir a solução: o boleto de trinta em trinta dias

Duração estimada: 92 s (pela fala, com as pausas) · Elenco: Helena, André, Débora · Cenário: `escritorio-da-debora` · Figurino: Helena `helena-aula`, André `andre`, Débora `debora-trabalho`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Um cliente do escritório paga um boleto que vence a cada trinta dias.” | conjunto | Escritório de contabilidade; Débora com o boleto “vence a cada 30 dias” e o calendário da semana; André ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); André `repouso`; Débora `sentado` | mesa | situar |
| 2 | “Ela escreveu em linhas.” | detalhe | Solução em linhas numeradas, uma de cada vez: 1. “Vence a cada 30 dias.” 2. “Este venceu na segunda.” 3. “30 dias fecham as semanas.” 4. “O próximo, na segunda.” | só a voz da Helena | mesa | mostrar a solução em linhas |
| 3 | “Divida trinta pelo tamanho do bloco da semana e procure a linha que não se sustenta.” | detalhe | Nada se mexe; as quatro linhas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar`; Débora `repouso` | tudo | procurar a linha |
| 4 | “A linha três.” | detalhe | Ao lado da linha 3: 30 = 7 · 4 + 2; no calendário, 4 semanas se fecham e mais 2 dias levam da segunda à quarta; a linha 3 ganha contorno. | Helena `apresentar` (atencao); André `repouso`; Débora `pensar` | linhas 1, 2 e 4 | explicar sem julgar e nomear a condição |
| 5 | “O dia da semana só se repete quando a distância é múltiplo de sete.” | detalhe | Embaixo, a etiqueta “mesmo dia da semana: distância múltipla de 7”. | só a voz da Helena | linhas | nomear o limite |
| 6 | “A Débora reescreveu as linhas três e quatro: trinta é sete vezes quatro, mais dois; o próximo vence dois dias da semana depois, na quarta-feira.” | conjunto | Débora risca as linhas 3 e 4 e escreve “30 = 7 · 4 + 2: o próximo vence na quarta.”; André confere no calendário. | Helena `apresentar` (satisfeita); André `repouso`; Débora `apontar-d` | mesa | reescrever a linha |
| 7 | “Diga em voz alta de quantos em quantos dias o boleto teria de vencer para cair sempre na segunda.” | medio | A solução reescrita parada, com a conta embaixo. **pausa de 3 s** | Helena `escuta` (atencao); André `repouso`; Débora `repouso` | tudo | passar a vez |

**Último quadro:** a solução da Débora com a linha três reescrita e a conta trinta igual a sete vezes quatro mais dois, parada, enquanto quem assiste diz de quantos em quantos dias o boleto cairia sempre na segunda.

**Acervo usado:** `helena`, `andre`, `debora`, cenário `escritorio-da-debora`, objetos `boleto`, `calendario-da-semana`, `solucao-em-linhas`. O que falta desenhar está no [README](README.md).
