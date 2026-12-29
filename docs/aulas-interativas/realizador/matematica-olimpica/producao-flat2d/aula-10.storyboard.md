# Aula 10 · Caminhos possíveis, curtos e permitidos

Contar os caminhos mais curtos numa malha, só para a direita e para cima, pondo um no começo e somando as entradas de cada ponto, reconhecer o total como o número de jeitos de escolher em quais passos subir e dizer quando a soma das entradas vale e a fórmula não (com uma esquina fechada). · Faça você: Primeiro um caminho: leve o lápis até a estrela. Só vale para a direita ou para cima. Previsão antes de começar: Todo caminho até a estrela tem 5 passos. Quantos caminhos diferentes existem? Depois do acerto, a situação nova. Depois, outro caso: Agora 5 para a direita e 2 para cima. Só as bordas têm 1. Toque nos pontos da linha 1 para somar. · Plano do jogo: Um caminho · Somar as entradas · Chegar à estrela · Ordem: vídeos 1 e 2, Faça você e vídeo 3 (conferir a solução, que fecha a aula).

Fala completa e Na tela: [roteiro da aula](../aulas/10-caminhos.roteiro.md). As âncoras abaixo são trechos literais dessa fala; o tempo de cada uma vem do áudio gerado. Nas pausas, a imagem fica parada, a Helena fica em `escuta` com a boca em repouso e nada se revela. Nos planos `detalhe`, `superior` e `comparacao`, a Helena sai do quadro e só a voz conduz.

## Clipe video-10-ideia · Rotas de bicicleta até o cursinho

Duração estimada: 119 s (pela fala, com as pausas) · Elenco: Helena, André · Cenário: `apartamento-do-andre` · Figurino: Helena `helena-aula`, André `andre`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “O André vai de bicicleta do apartamento até o cursinho: três quadras para leste e três para norte.” | conjunto | Quarto e sala do André; ele com o celular no mapa do bairro: a casa num canto, o cursinho 3 quadras a leste e 3 a norte. Helena à esquerda. | Helena `apresentar` (curiosa); André `repouso` | mapa | situar |
| 2 | “Caminho mais curto aqui é andar só para leste e para norte, sem voltar: toda rota assim tem seis quadras.” | detalhe | Duas rotas diferentes se desenham na malha, cada uma com 6 trechos; o contador “6 quadras” embaixo das duas. | André `apontar-d` | mapa | definir o permitido |
| 3 | “Para contar sem desenhar, ponha um na partida e nas esquinas das duas bordas: só há um jeito de chegar a elas.” | detalhe | A malha vira o mapa de somas: 1 na partida e nas bordas; a primeira linha de dentro se preenche: 2, 3, 4; a segunda: 3, 6, 10. | só a voz da Helena | malha | aplicar a regra |
| 4 | “Em símbolos: N de um ponto é N do ponto de baixo mais N do da esquerda, com N igual a um nas bordas.” | detalhe | Embaixo: N(x, y) = N(x − 1, y) + N(x, y − 1), com “N = 1 nas bordas”; as duas entradas de um ponto piscam, cada uma com o seu grupo de caminhos. | só a voz da Helena | mapa | notação e justificativa |
| 5 | “A condição: só se anda para leste e para norte.” | detalhe | Uma esquina ganha um cone e o número 0; os pontos depois dela se recalculam. | só a voz da Helena | notação | nomear a condição |
| 6 | “No quadro de decisão, a Débora vai a pé ao banco, quatro quadras para leste e duas para norte, e uma esquina está em obra.” | detalhe | Quadro de decisão. Situação: “4 leste, 2 norte, uma esquina em obra”. Caminhos: “Mapa de somas, 0 na obra”, “Escolher 2 entre 6”, “Medir no celular”. | Helena `apresentar` (atencao); André `repouso` | mapa | pôr a decisão à prova |
| 7 | “Qual caminho conta as rotas que a Débora pode fazer?” | detalhe | Os três caminhos parados, sem marca. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar` | tudo | escolher o caminho |
| 8 | “O mapa de somas com zero na obra: nenhuma rota passa pela esquina fechada.” | detalhe | Em Razão: “a obra vale 0: as rotas por ela não contam”; “Escolher 2 entre 6” com a etiqueta “conta a obra”; “Medir” com “outra pergunta”. | só a voz da Helena | caminhos | justificar a decisão |
| 9 | “Some as duas entradas e diga em voz alta quantas rotas chegam ao cursinho do André.” | conjunto | Volta ao mapa de somas com as duas primeiras linhas preenchidas e a esquina de chegada vazia, parado. **pausa de 3 s** | Helena `escuta` (atencao); André `repouso` | tudo | passar a vez |

**Último quadro:** o mapa de somas com as duas primeiras linhas preenchidas e a esquina de chegada vazia, a regra das entradas e o quadro de decisão com a razão, parados, enquanto quem assiste soma a chegada.

**Acervo usado:** `helena`, `andre`, cenário `apartamento-do-andre`, objetos `mapa-do-bairro`, `mapa-de-somas`, `notacao-entradas`, `quadro-de-decisao`. O que falta desenhar está no [README](README.md).

## Clipe video-10-ideia-1 · Listar as rotas ou escolher os passos

Duração estimada: 98 s (pela fala, com as pausas) · Elenco: Helena, André, Débora · Cenário: `escritorio-da-debora` · Figurino: Helena `helena-aula`, André `andre`, Débora `debora-trabalho`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A Débora quer variar o caminho do escritório até a padaria: quatro quadras para leste e uma para norte.” | conjunto | Escritório de contabilidade; Débora com um papel quadriculado e o caminho até a padaria: 4 leste e 1 norte; André ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); André `repouso`; Débora `sentado` | papel | situar |
| 2 | “A Débora desenha as rotas: a que sobe logo no começo, a que sobe depois da primeira quadra, e assim até a que sobe só no fim.” | comparacao | Metade esquerda: as rotas desenhadas da Débora, uma a uma, cada uma com a subida num lugar; embaixo, “5 rotas”. | só a voz da Helena | papel | mostrar o método 1 |
| 3 | “O André escreve cada rota como uma fila de cinco passos, quatro leste e um norte, e só escolhe em qual dos cinco passos fica o norte: cinco escolhas.” | comparacao | Metade direita, os mesmos dados: a fila L L L L N e o N passeando pelos cinco lugares; embaixo, “escolher 1 lugar entre 5”. | só a voz da Helena | rotas da Débora | mostrar o método 2 |
| 4 | “E se a padaria ficasse duas quadras para norte?” | comparacao | As duas metades paradas; o “1 norte” vira “2 norte”, com um ponto de interrogação. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar`; Débora `pensar` | tudo | testar o alcance |
| 5 | “Seis passos, e agora são duas subidas para pôr em seis lugares.” | comparacao | Embaixo da esquerda, o rótulo “Mostra cada rota”; embaixo da direita, “Conta sem desenhar, sem obstáculo”. | Helena `apresentar` (atencao); André `repouso`; Débora `repouso` | os dois métodos | comparar os métodos |
| 6 | “Agora é a sua vez.” | medio (fusao) | Fusão para o palco do jogo da aula 10; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Um caminho”, “Somar as entradas”, “Chegar à estrela”. | Helena `apresentar` (curiosa) | palco | ponte |
| 7 | “A estrela fica três passos para a direita e dois para cima.” | conjunto | Visual do jogo: a malha de pontos com a partida, a estrela em (3, 2) e o lápis na partida. | Helena `apontar-d` (atencao) | malha | apresentar o caso |
| 8 | “Antes de desenhar, aposte: todo caminho até a estrela tem cinco passos.” | conjunto | O lápis parado na partida. **pausa de 3 s** | Helena `escuta` (curiosa) | tudo | passar a vez |

**Último quadro:** a malha do jogo com a partida, a estrela três passos à direita e dois acima, e o lápis parado, com o cartão do plano ao lado: a aposta fica com quem assiste.

**Acervo usado:** `helena`, `andre`, `debora`, cenário `escritorio-da-debora`, objetos `rotas-desenhadas`, `passos-em-fila`, `cartao-do-plano`, `malha-do-jogo`. O que falta desenhar está no [README](README.md).

## Clipe video-10-conferir · Conferir a solução: a rota com menos curvas

Duração estimada: 105 s (pela fala, com as pausas) · Elenco: Helena, André, Débora · Cenário: `escritorio-da-debora` · Figurino: Helena `helena-aula`, André `andre`, Débora `debora-trabalho`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Do escritório até a agência dos Correios, a Débora tem quatro quadras para leste e três para norte, e duas rotas no mapa: a rota A faz uma curva só; a rota B faz quatro.” | conjunto | Escritório de contabilidade; Débora com o mapa do centro: a rota A (uma curva) e a rota B (quatro curvas); André ao lado. Helena à esquerda. | Helena `apresentar` (curiosa); André `repouso`; Débora `sentado` | mapa | situar |
| 2 | “Menos curvas, menos caminho: vou sempre pela rota de uma curva só.” | conjunto | Débora fala, apontando a rota A no mapa; nada mais se mexe. | Débora `falando`; Helena `escuta` (curiosa); André `repouso` | mapa | a escolha da Débora |
| 3 | “Ela escreveu em linhas.” | detalhe | Solução em linhas numeradas, uma de cada vez: 1. “4 leste, 3 norte.” 2. “Rota A: 1 curva; rota B: 4.” 3. “Curva a mais, caminho a mais.” 4. “A rota A é a mais curta.” | só a voz da Helena | mapa | mostrar a solução em linhas |
| 4 | “Conte as quadras de cada rota e procure a linha que não se sustenta.” | detalhe | Nada se mexe; as quatro linhas e as duas rotas paradas. **pausa de 3 s** | Helena `escuta` (curiosa); André `pensar`; Débora `repouso` | tudo | procurar a linha |
| 5 | “A linha três.” | detalhe | As duas rotas ganham os trechos numerados de 1 a 7; ao lado, “A: 7 quadras” e “B: 7 quadras”; a linha 3 ganha contorno. | Helena `apresentar` (atencao); André `repouso`; Débora `pensar` | linhas 1, 2 e 4 | explicar sem julgar e nomear a condição |
| 6 | “Numa malha, andando só para leste e para norte, todas as rotas curtas têm o mesmo comprimento.” | detalhe | Embaixo, a etiqueta “só leste e norte: mesma distância”; ao lado, um semáforo pequeno com “tempo é outra medida”. | só a voz da Helena | linhas | nomear o limite |
| 7 | “A Débora reescreveu as linhas três e quatro: só para leste e para norte, as duas rotas têm sete quadras; a curva não muda a distância.” | conjunto | Débora risca as linhas 3 e 4 e escreve “Só leste e norte: as duas têm 7 quadras.”; André confere. | Helena `apresentar` (satisfeita); André `repouso`; Débora `apontar-d` | mapa | reescrever a linha |
| 8 | “Diga em voz alta em que caso uma rota com menos curvas fica de fato mais curta.” | medio | A solução reescrita parada, com as duas rotas embaixo. **pausa de 3 s** | Helena `escuta` (atencao); André `repouso`; Débora `repouso` | tudo | passar a vez |

**Voz da Débora:** “Menos curvas, menos caminho: vou sempre pela rota de uma curva só.” A Helena grava o clipe inteiro, com esta frase; na montagem, a voz dela entra no lugar.

**Último quadro:** a solução da Débora com a linha três reescrita e as duas rotas de sete quadras lado a lado, paradas, enquanto quem assiste diz quando menos curvas é mesmo menos caminho.

**Acervo usado:** `helena`, `andre`, `debora`, cenário `escritorio-da-debora`, objetos `mapa-do-centro`, `duas-rotas`, `solucao-em-linhas`. O que falta desenhar está no [README](README.md).
