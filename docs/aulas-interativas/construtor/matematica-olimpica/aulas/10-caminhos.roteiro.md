# Aula 10 · Caminhos possíveis, curtos e permitidos

**Objetivo observável:** Contar os caminhos que só andam para a direita ou para cima pondo um nas bordas e somando, em cada encontro, as entradas de baixo e da esquerda.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-10.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Some as entradas

**Clipe:** `video-10-ideia`

**Na tela:** No "O Dedé vai a pé até a casa da vó, e o bairro dele é todo de quarteirões quadrados.", rua do bairro de frente; Dedé de boné e mochila acena. Helena à esquerda. No "Primeiro, uma esquina perto: um quarteirão para a direita e um para cima.", vista de cima do bairro em malha; a casa do Dedé num canto e uma esquina marcada um para a direita e um para cima. No "Quantos caminhos diferentes levam até lá?", pausa de 3 s: nada se mexe. No "Dois: direita e depois cima, ou cima e depois direita.", dois caminhos se desenham, um azul e um laranja. No "Agora uma esquina dois para a direita e um para cima.", a esquina nova pulsa; duas setas entram nela, uma de baixo e uma da esquerda. No "Na esquina de baixo chega um caminho só, e na esquina da esquerda chegam os dois de antes.", um 1 aparece na esquina de baixo e um 2 na da esquerda; os dois se somam e o 3 aparece na esquina nova. No "Em cada encontro, some as entradas: a de baixo e a da esquerda.", os números 1, 2 e 3 ficam nas esquinas, com as setas de entrada acesas. No "É como um rio que recebe dois riachos: a água que segue é a dos dois juntos.", desenho de 2 a 3 s: dois riachos se encontram e formam um rio mais largo. No "Com as duas mãos, mostre por onde os caminhos entram numa esquina: uma mão vem de baixo e a outra vem da esquerda.", pausa de 3 s: volta ao mapa; a esquina do 3 pulsa com as duas setas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé vai a pé até a casa da vó, e o bairro dele é todo de quarteirões quadrados. Para não dar volta à toa, ele só anda para a direita ou para cima no mapa. [engaging, energetic, conversational voice] Primeiro, uma esquina perto: um quarteirão para a direita e um para cima. [curious] Quantos caminhos diferentes levam até lá? [short pause] [pleased, lively voice] Dois: direita e depois cima, ou cima e depois direita. [engaging, energetic, conversational voice] Agora uma esquina dois para a direita e um para cima. Repare: para chegar nela, o Dedé só pode vir da esquina de baixo ou da esquina da esquerda. [confident, clear, unhurried voice] Na esquina de baixo chega um caminho só, e na esquina da esquerda chegam os dois de antes. Um mais dois: três caminhos. [pleased, lively voice] Em cada encontro, some as entradas: a de baixo e a da esquerda. [engaging, energetic, conversational voice] É como um rio que recebe dois riachos: a água que segue é a dos dois juntos. [upbeat, encouraging voice] Com as duas mãos, mostre por onde os caminhos entram numa esquina: uma mão vem de baixo e a outra vem da esquerda. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · As bordas têm um

**Clipe:** `video-10-ideia-1`

**Na tela:** No "No jogo de tabuleiro da Debinha, o peão só anda para a direita ou para cima.", sala; Debinha e Dedé sentados no tapete diante de um tabuleiro quadriculado, com o peão num canto e o castelo uma casa para a direita e três para cima. Helena à esquerda. No "Quantos caminhos diferentes levam o peão ao castelo?", pausa de 3 s: nada se mexe. No "O Dedé desenhou os caminhos, um de cada cor, até não achar mais nenhum.", vista de cima do tabuleiro: quatro caminhos coloridos aparecem um a um. No "Será que eu esqueci algum caminho?", volta ao tapete: Dedé fala, coçando a cabeça; os quatro caminhos coloridos parados no tabuleiro. No "A Debinha escreveu números nos pontos.", números 1 aparecem em todos os pontos da borda de baixo e da borda da esquerda. No "Depois, em cada ponto, ela somou as entradas: um mais um, dois; dois mais um, três; três mais um, quatro.", os pontos da coluna da direita recebem 2, 3 e 4, um de cada vez, com as setas de entrada acendendo. No "Quatro caminhos, e a Debinha tem certeza de que nenhum ficou de fora, porque a soma conta todos.", lado a lado: os quatro caminhos coloridos do Dedé e o 4 da Debinha no castelo. No "Agora é a sua vez, com um lápis.", fusão para o palco do jogo da aula 10; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Um caminho”, “Somar as entradas”, “Chegar à estrela”. No "O lápis sai do canto e vai até a estrela: três para a direita e dois para cima, sempre para a direita ou para cima.", visual do jogo: a malha de pontos com o lápis no canto de baixo e a estrela três pontos para a direita e dois para cima, sem nenhum número. No "Quantos caminhos diferentes chegam à estrela?", pausa de 3 s: nenhum número aparece nos pontos.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo de tabuleiro da Debinha, o peão só anda para a direita ou para cima. Para chegar ao castelo, ele precisa andar uma casa para a direita e três para cima. [curious] Quantos caminhos diferentes levam o peão ao castelo? [short pause] [engaging, energetic, conversational voice] O Dedé desenhou os caminhos, um de cada cor, até não achar mais nenhum. Achou quatro. [curious] Será que eu esqueci algum caminho? [engaging, energetic, conversational voice] A Debinha escreveu números nos pontos. Pela borda só existe um jeito de andar, sempre reto, por isso as bordas têm um. [confident, clear, unhurried voice] Depois, em cada ponto, ela somou as entradas: um mais um, dois; dois mais um, três; três mais um, quatro. [pleased, lively voice] Quatro caminhos, e a Debinha tem certeza de que nenhum ficou de fora, porque a soma conta todos. [upbeat, encouraging voice] Agora é a sua vez, com um lápis. O plano tem três passos: um caminho, somar as entradas e chegar à estrela. [engaging, energetic, conversational voice] O lápis sai do canto e vai até a estrela: três para a direita e dois para cima, sempre para a direita ou para cima. [curious] Quantos caminhos diferentes chegam à estrela? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta; o momento 1 traz um registro parcial para completar, e o momento 2 tem uma etapa de apoio a menos. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Primeiro um caminho: leve o lápis até a estrela. Só vale para a direita ou para cima. Rever: “No vídeo: em cada encontro, some as entradas: a de baixo e a da esquerda.”
2. **Agora outro caso:** Agora 4 para a direita e 2 para cima. Só as bordas têm 1. Toque nos pontos da linha 1 para somar. Rever: “No vídeo: pela borda só existe um jeito de andar, sempre reto, por isso as bordas têm um.”

**Verificação da apostila:** Numa malha sem obstáculos, quantos caminhos usam exatamente 4 passos para a direita e 2 para cima, em qualquer ordem? Referência para quem acompanha: Escolha as 2 posições dos passos para cima entre 6: C(6,2)=15.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: aqui não dá para multiplicar

**Clipe:** `video-10-conferir`

**Na tela:** No "Agora o Dedé quer ir até a padaria, que fica dois quarteirões para a direita e dois para cima.", rua do bairro; Dedé de boné olha a padaria ao longe. Helena à esquerda. No "Ele lembrou da tabela de pares e fez uma conta de vezes: dois vezes dois, quatro caminhos.", um balão de pensamento sobre o Dedé com 2 × 2 = 4. No "Será que são só quatro caminhos?", pausa de 3 s: nada se mexe. No "Não são.", vista de cima: a malha de dois por dois quarteirões, com a casa num canto e a padaria no outro. No "Somando as entradas: as bordas têm um; no meio, um mais um, dois; nas esquinas ao lado da padaria, dois mais um, três; e na padaria, três mais três, seis.", os números aparecem nos pontos, um de cada vez: 1 nas bordas, 2 no meio, 3 e 3 ao lado da padaria e 6 na padaria. No "São seis caminhos.", o balão do Dedé some; os seis caminhos coloridos passam rapidinho pelo mapa e ele faz cara de descoberta. No "Explique em voz alta, como se fosse para o Dedé, por que dois vezes dois não conta os caminhos até a padaria.", pausa de 3 s: a cena parada no mapa, com o 6 na padaria.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Agora o Dedé quer ir até a padaria, que fica dois quarteirões para a direita e dois para cima. [thoughtful] Ele lembrou da tabela de pares e fez uma conta de vezes: dois vezes dois, quatro caminhos. [curious] Será que são só quatro caminhos? [short pause] [reassuring, encouraging voice] Não são. Na tabela, cada linha encontrava cada coluna, mas aqui um caminho é uma ordem de passos, e a conta de vezes não conta essas ordens. [confident, clear, unhurried voice] Somando as entradas: as bordas têm um; no meio, um mais um, dois; nas esquinas ao lado da padaria, dois mais um, três; e na padaria, três mais três, seis. [engaging, energetic, conversational voice] São seis caminhos. Então, para caminhos, some as entradas em vez de multiplicar. [upbeat, encouraging voice] Explique em voz alta, como se fosse para o Dedé, por que dois vezes dois não conta os caminhos até a padaria. [short pause] Quando terminar, clique em Concluir aula.
```
