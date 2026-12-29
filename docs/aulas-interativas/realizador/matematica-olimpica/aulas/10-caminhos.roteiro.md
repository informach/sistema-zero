# Aula 10 · Caminhos possíveis, curtos e permitidos

**Objetivo observável:** Contar os caminhos mais curtos numa malha, só para a direita e para cima, pondo um no começo e somando as entradas de cada ponto, reconhecer o total como o número de jeitos de escolher em quais passos subir e dizer quando a soma das entradas vale e a fórmula não (com uma esquina fechada).

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-10.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Rotas de bicicleta até o cursinho

**Clipe:** `video-10-ideia`

**Na tela:** No "O André vai de bicicleta do apartamento até o cursinho: três quadras para leste e três para norte.", quarto e sala do André; ele com o celular no mapa do bairro: a casa num canto, o cursinho 3 quadras a leste e 3 a norte. Helena à esquerda. No "Caminho mais curto aqui é andar só para leste e para norte, sem voltar: toda rota assim tem seis quadras.", duas rotas diferentes se desenham na malha, cada uma com 6 trechos; o contador “6 quadras” embaixo das duas. No "Para contar sem desenhar, ponha um na partida e nas esquinas das duas bordas: só há um jeito de chegar a elas.", a malha vira o mapa de somas: 1 na partida e nas bordas; a primeira linha de dentro se preenche: 2, 3, 4; a segunda: 3, 6, 10. No "Em símbolos: N de um ponto é N do ponto de baixo mais N do da esquerda, com N igual a um nas bordas.", embaixo: N(x, y) = N(x − 1, y) + N(x, y − 1), com “N = 1 nas bordas”; as duas entradas de um ponto piscam, cada uma com o seu grupo de caminhos. No "A condição: só se anda para leste e para norte.", uma esquina ganha um cone e o número 0; os pontos depois dela se recalculam. No "No quadro de decisão, a Débora vai a pé ao banco, quatro quadras para leste e duas para norte, e uma esquina está em obra.", quadro de decisão. Situação: “4 leste, 2 norte, uma esquina em obra”. Caminhos: “Mapa de somas, 0 na obra”, “Escolher 2 entre 6”, “Medir no celular”. No "Qual caminho conta as rotas que a Débora pode fazer?", pausa de 3 s: os três caminhos parados, sem marca. No "O mapa de somas com zero na obra: nenhuma rota passa pela esquina fechada.", em Razão: “a obra vale 0: as rotas por ela não contam”; “Escolher 2 entre 6” com a etiqueta “conta a obra”; “Medir” com “outra pergunta”. No "Some as duas entradas e diga em voz alta quantas rotas chegam ao cursinho do André.", pausa de 3 s: volta ao mapa de somas com as duas primeiras linhas preenchidas e a esquina de chegada vazia, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O André vai de bicicleta do apartamento até o cursinho: três quadras para leste e três para norte. Ele quer trocar de rota todo dia, sempre pelo caminho mais curto. [engaging, energetic, conversational voice] Caminho mais curto aqui é andar só para leste e para norte, sem voltar: toda rota assim tem seis quadras. O que muda é a ordem. [confident, clear, unhurried voice] Para contar sem desenhar, ponha um na partida e nas esquinas das duas bordas: só há um jeito de chegar a elas. Em cada ponto, some os caminhos que chegam de baixo e os que chegam da esquerda. Em símbolos: N de um ponto é N do ponto de baixo mais N do da esquerda, com N igual a um nas bordas. Por que vale: todo caminho chega pela última quadra, de baixo ou da esquerda, e os dois grupos não se misturam. [thoughtful] A condição: só se anda para leste e para norte. Se uma esquina estiver fechada, ela vale zero, e a soma das entradas continua certa. [engaging, energetic, conversational voice] No quadro de decisão, a Débora vai a pé ao banco, quatro quadras para leste e duas para norte, e uma esquina está em obra. Os caminhos: o mapa de somas com zero na obra; escolher dois passos entre seis; ou medir a distância no celular. [curious] Qual caminho conta as rotas que a Débora pode fazer? [short pause] [pleased, lively voice] O mapa de somas com zero na obra: nenhuma rota passa pela esquina fechada. A conta de escolher inclui as rotas pela obra; o celular mede o comprimento, igual em todas. [upbeat, encouraging voice] Some as duas entradas e diga em voz alta quantas rotas chegam ao cursinho do André. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Listar as rotas ou escolher os passos

**Clipe:** `video-10-ideia-1`

**Na tela:** No "A Débora quer variar o caminho do escritório até a padaria: quatro quadras para leste e uma para norte.", escritório de contabilidade; Débora com um papel quadriculado e o caminho até a padaria: 4 leste e 1 norte; André ao lado. Helena à esquerda. No "A Débora desenha as rotas: a que sobe logo no começo, a que sobe depois da primeira quadra, e assim até a que sobe só no fim.", metade esquerda: as rotas desenhadas da Débora, uma a uma, cada uma com a subida num lugar; embaixo, “5 rotas”. No "O André escreve cada rota como uma fila de cinco passos, quatro leste e um norte, e só escolhe em qual dos cinco passos fica o norte: cinco escolhas.", metade direita, os mesmos dados: a fila L L L L N e o N passeando pelos cinco lugares; embaixo, “escolher 1 lugar entre 5”. No "E se a padaria ficasse duas quadras para norte?", pausa de 3 s: as duas metades paradas; o “1 norte” vira “2 norte”, com um ponto de interrogação. No "Seis passos, e agora são duas subidas para pôr em seis lugares.", embaixo da esquerda, o rótulo “Mostra cada rota”; embaixo da direita, “Conta sem desenhar, sem obstáculo”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 10; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Um caminho”, “Somar as entradas”, “Chegar à estrela”. No "A estrela fica três passos para a direita e dois para cima.", visual do jogo: a malha de pontos com a partida, a estrela em (3, 2) e o lápis na partida. No "Antes de desenhar, aposte: todo caminho até a estrela tem cinco passos.", pausa de 3 s: o lápis parado na partida.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Débora quer variar o caminho do escritório até a padaria: quatro quadras para leste e uma para norte. O André passou para buscá-la. [engaging, energetic, conversational voice] A Débora desenha as rotas: a que sobe logo no começo, a que sobe depois da primeira quadra, e assim até a que sobe só no fim. São cinco. O André escreve cada rota como uma fila de cinco passos, quatro leste e um norte, e só escolhe em qual dos cinco passos fica o norte: cinco escolhas. Cada caminho curto é uma escolha de em quais passos subir. [curious] E se a padaria ficasse duas quadras para norte? Quantos passos teria cada rota, e quantas subidas para escolher? [short pause] [pleased, lively voice] Seis passos, e agora são duas subidas para pôr em seis lugares. Desenhar ainda funciona e mostra cada rota, mas a lista cresce rápido e fica fácil repetir uma. Escolher os lugares das subidas conta sem desenhar, para qualquer malha sem esquina fechada; com obra, vale o mapa de somas. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: um caminho, somar as entradas e chegar à estrela. [engaging, energetic, conversational voice] A estrela fica três passos para a direita e dois para cima. [curious] Antes de desenhar, aposte: todo caminho até a estrela tem cinco passos. São cinco caminhos, um por passo, ou mais que cinco? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Primeiro um caminho: leve o lápis até a estrela. Só vale para a direita ou para cima. Rever: “No vídeo: em cada ponto, some os caminhos que chegam de baixo e os que chegam da esquerda.”
2. **Agora outro caso:** Agora 5 para a direita e 2 para cima. Só as bordas têm 1. Toque nos pontos da linha 1 para somar. Rever: “No vídeo: cada caminho curto é uma escolha de em quais passos subir.”

**Verificação da apostila:** Numa malha sem obstáculos, quantos caminhos usam exatamente 4 passos para a direita e 2 para cima, em qualquer ordem? Referência para quem acompanha: Escolha as 2 posições dos passos para cima entre 6: C(6,2)=15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: a rota com menos curvas

**Clipe:** `video-10-conferir`

**Na tela:** No "Do escritório até a agência dos Correios, a Débora tem quatro quadras para leste e três para norte, e duas rotas no mapa: a rota A faz uma curva só; a rota B faz quatro.", escritório de contabilidade; Débora com o mapa do centro: a rota A (uma curva) e a rota B (quatro curvas); André ao lado. Helena à esquerda. No "Menos curvas, menos caminho: vou sempre pela rota de uma curva só.", Débora fala, apontando a rota A no mapa; nada mais se mexe. No "Ela escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “4 leste, 3 norte.” 2. “Rota A: 1 curva; rota B: 4.” 3. “Curva a mais, caminho a mais.” 4. “A rota A é a mais curta.”. No "Conte as quadras de cada rota e procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas e as duas rotas paradas. No "A linha três.", as duas rotas ganham os trechos numerados de 1 a 7; ao lado, “A: 7 quadras” e “B: 7 quadras”; a linha 3 ganha contorno. No "Numa malha, andando só para leste e para norte, todas as rotas curtas têm o mesmo comprimento.", embaixo, a etiqueta “só leste e norte: mesma distância”; ao lado, um semáforo pequeno com “tempo é outra medida”. No "A Débora reescreveu as linhas três e quatro: só para leste e para norte, as duas rotas têm sete quadras; a curva não muda a distância.", Débora risca as linhas 3 e 4 e escreve “Só leste e norte: as duas têm 7 quadras.”; André confere. No "Diga em voz alta em que caso uma rota com menos curvas fica de fato mais curta.", pausa de 3 s: a solução reescrita parada, com as duas rotas embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Do escritório até a agência dos Correios, a Débora tem quatro quadras para leste e três para norte, e duas rotas no mapa: a rota A faz uma curva só; a rota B faz quatro. [confident, clear, unhurried voice] Menos curvas, menos caminho: vou sempre pela rota de uma curva só. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: são quatro quadras para leste e três para norte. Dois: a rota A tem uma curva; a rota B, quatro. Três: cada curva a mais é caminho a mais. Quatro: a rota A é a mais curta. [curious] Conte as quadras de cada rota e procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] A linha três. As duas rotas só vão para leste e para norte: cada uma tem quatro quadras para leste e três para norte, sete quadras. A curva troca a ordem dos passos, não o total. A linha três usou, sem dizer, que curva custa distância. [confident, clear, unhurried voice] Numa malha, andando só para leste e para norte, todas as rotas curtas têm o mesmo comprimento. A curva pode pesar no tempo, num cruzamento com semáforo, mas aí a pergunta é outra: o tempo, e não a distância. [pleased, lively voice] A Débora reescreveu as linhas três e quatro: só para leste e para norte, as duas rotas têm sete quadras; a curva não muda a distância. [upbeat, encouraging voice] Diga em voz alta em que caso uma rota com menos curvas fica de fato mais curta. [short pause] Quando terminar, clique em Concluir aula.
```
