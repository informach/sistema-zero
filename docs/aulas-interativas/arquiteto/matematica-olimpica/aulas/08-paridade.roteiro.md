# Aula 8 · Pares, ímpares e impossibilidades

**Objetivo observável:** Justificar com 2k e 2k + 1, pelas bolinhas sozinhas, o que acontece ao somar números ímpares, e usar a paridade do número de casas para provar que um tabuleiro com número ímpar de casas não pode ser coberto por dominós.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-08.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Duas sozinhas formam um par

**Clipe:** `video-8-ideia`

**Na tela:** No "Na gincana do interclasse, cada prova vale um número ímpar de pontos.", quadra da escola; no placar eletrônico, “15 + 21 = 36”; Dedé e Debinha de camiseta de time. Helena à esquerda. No "Dois ímpares deram par, mas aposto que foi só coincidência.", Debinha fala, olhando o placar; o quadro de investigação aparece ao lado com as três áreas fixas e, na área Hipótese, “ímpar + ímpar: sempre par?”. No "O que você aposta: sempre, às vezes ou nunca?", pausa de 3 s: nada se mexe; a área Hipótese pulsa. No "Cada ímpar é pares de bolinhas e uma sozinha.", na área Teste, 15 bolinhas em 7 pares e 1 sozinha; 21 bolinhas em 10 pares e 1 sozinha; embaixo, 15 = 2 × 7 + 1, com “os pares” sob o 2 × 7 e “a sozinha” sob o + 1. No "Duas sozinhas formam um par novo.", as duas sozinhas deslizam uma para a outra e ganham um arco de par; embaixo, (2a + 1) + (2b + 1) = 2a + 2b + 2 = 2(a + b + 1), com “a e b: os pares de cada um” sob as letras. No "A conta com letras vale para quaisquer dois ímpares, e a gincana foi só um caso.", Helena de frente; atrás dela, o placar com 15 + 21 = 36 e a conta com letras ao lado. No "Agora responda em voz alta com as letras: um par, dois a, mais um ímpar, dois b mais um, dá par ou ímpar?", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na gincana do interclasse, cada prova vale um número ímpar de pontos. A equipe do Dedé venceu duas provas, uma de quinze e uma de vinte e um, e somou trinta e seis. [thoughtful] Dois ímpares deram par, mas aposto que foi só coincidência. [curious] O que você aposta: sempre, às vezes ou nunca? [short pause] [confident, clear, unhurried voice] Cada ímpar é pares de bolinhas e uma sozinha. Quinze são sete pares e uma sozinha; vinte e um, dez pares e uma sozinha. Na escrita, quinze é dois vezes sete, mais um. Duas sozinhas formam um par novo. Com letras, para quaisquer dois ímpares: dois a mais um, mais dois b mais um, dá dois a mais dois b mais dois, que é duas vezes a mais b mais um. Tudo em pares: par. [pleased, lively voice] A conta com letras vale para quaisquer dois ímpares, e a gincana foi só um caso. [upbeat, encouraging voice] Agora responda em voz alta com as letras: um par, dois a, mais um ímpar, dois b mais um, dá par ou ímpar? [short pause] Sobra uma unidade sem par. A soma é ímpar.
```

## Parte 2 · Tentar arrumações ou contar as casas

**Clipe:** `video-8-ideia-1`

**Na tela:** No "Na horta comunitária, um canteiro de cinco por três quadrados vai ganhar placas de grama, e cada placa cobre dois quadrados vizinhos.", horta comunitária; vista de cima de um canteiro de 5 por 3 quadrados e uma pilha de placas de grama de dois quadrados; Debinha e Dedé agachados. Helena à esquerda. No "A Debinha tentou três arrumações, deitando e virando as placas, e em todas sobrou um quadrado.", na metade esquerda, três tentativas da Debinha lado a lado, vistas de cima, cada uma com um quadrado vazio num lugar diferente. No "O Dedé nem mexeu nas placas.", na metade direita, na mesma altura, a solução do Dedé em linhas numeradas: “1. Cada placa cobre 2.” “2. d placas cobrem 2d: sempre par.” “3. 15 é ímpar: nenhum d serve.”. No "Confira a linha dois por um critério: ela vale para qualquer número de placas?", pausa de 3 s: a linha 2 ganha contorno; o resto da cena parado. No "Vale: dois vezes qualquer inteiro é par.", embaixo das tentativas, “Tentou três”; embaixo das linhas, “Vale para todas”. No "Então todo canteiro com número par de quadrados dá certo?", o Zappy aparece ao lado da Helena, longe das tentativas e das linhas, e fala. No "Olha o limite, Zappy: a conta prova que não dá quando o número de casas é ímpar.", Helena de frente; ao lado dela, um canteiro com número par de quadrados e um ponto de interrogação. No "Agora é a sua vez, com cartões de números ímpares.", fusão para o palco do jogo da aula 8; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Juntar dois”, “Juntar o terceiro”, “Concluir”. No "Antes de juntar, aposte: dá para escolher três números ímpares que somem um número par?", pausa de 3 s: visual do jogo: os cartões 7, 9 e 11, cada um com as suas bolinhas, separados; nenhum cartão junto de outro.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na horta comunitária, um canteiro de cinco por três quadrados vai ganhar placas de grama, e cada placa cobre dois quadrados vizinhos. [engaging, energetic, conversational voice] A Debinha tentou três arrumações, deitando e virando as placas, e em todas sobrou um quadrado. O Dedé nem mexeu nas placas. Ele escreveu em linhas. Um: cada placa cobre dois quadrados. Dois: d placas cobrem dois d quadrados, sempre um número par. Três: o canteiro tem quinze, ímpar, então nenhum d serve. [curious] Confira a linha dois por um critério: ela vale para qualquer número de placas? [short pause] [pleased, lively voice] Vale: dois vezes qualquer inteiro é par. Dominós sempre cobrem um número par de casas. As tentativas da Debinha levantaram a desconfiança; a conta do Dedé prova para toda arrumação. [curious] Então todo canteiro com número par de quadrados dá certo? [thoughtful] Olha o limite, Zappy: a conta prova que não dá quando o número de casas é ímpar. Quando é par, ela sozinha não garante que dá. [upbeat, encouraging voice] Agora é a sua vez, com cartões de números ímpares. O plano tem três passos: juntar dois, juntar o terceiro e concluir. [curious] Antes de juntar, aposte: dá para escolher três números ímpares que somem um número par? [short pause] [upbeat, encouraging voice] Experimente e revise seu plano.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Junte dois cartões: toque num e depois no outro, ou arraste um sobre o outro. Rever: “No vídeo: Cada ímpar é pares de bolinhas e uma sozinha. Duas sozinhas formam um par novo.”
2. **Agora outro caso:** Toque numa casa para pôr um dominó. "Girar" deixa o dominó deitado ou em pé. Rever: “No vídeo: Dominós sempre cobrem um número par de casas.”

**Verificação da apostila:** É possível que a soma de três números ímpares seja par? Explique por pares ou por expressões. Referência para quem acompanha: Não. Dois ímpares somam um par; somar outro ímpar produz ímpar.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: conte as sozinhas

**Clipe:** `video-8-conferir`

**Na tela:** No "No treino da olimpíada, a Debinha quis provar o que acontece com a soma de cinco números ímpares.", quarto da Debinha; ela à escrivaninha com o caderno aberto; Dedé sentado na cama. Helena à esquerda. No "Ela escreveu em linhas.", a solução da Debinha no caderno, em linhas numeradas: “1. Cada ímpar: pares e 1 sozinha.” “2. 5 ímpares: 5 sozinhas.” “3. As sozinhas formam pares: soma par.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe; as três linhas paradas. No "Na linha três.", a linha 3 ganha contorno; embaixo, cinco bolinhas sozinhas se juntam em dois arcos de par e uma fica fora, pulsando. No "O critério que pega a falha é contar as sozinhas e ver se o número delas é par.", ao lado, “5 sozinhas = 2 × 2 + 1”, com “os pares novos” sob o 2 × 2 e “a que sobra” sob o + 1. No "A Debinha reescreveu a linha três: com um número ímpar de sozinhas, sobra uma, e a soma de cinco ímpares é ímpar.", a linha 3 é reescrita: “3. 5 sozinhas: 2 pares e 1 de fora. Soma ímpar.”. No "Agora explique em voz alta, pelo mesmo critério, o que acontece com a soma de seis números ímpares.", pausa de 3 s: a solução corrigida parada no caderno.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No treino da olimpíada, a Debinha quis provar o que acontece com a soma de cinco números ímpares. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: cada ímpar é pares de bolinhas e uma sozinha. Dois: cinco ímpares têm cinco sozinhas. Três: as sozinhas formam pares, então a soma é par. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha três. As linhas um e dois estão certas, mas cinco sozinhas não formam só pares: formam dois pares, e uma fica de fora. [confident, clear, unhurried voice] O critério que pega a falha é contar as sozinhas e ver se o número delas é par. Cinco é ímpar, então sobra uma: a soma é um par mais um, ímpar. [pleased, lively voice] A Debinha reescreveu a linha três: com um número ímpar de sozinhas, sobra uma, e a soma de cinco ímpares é ímpar. [upbeat, encouraging voice] Agora explique em voz alta, pelo mesmo critério, o que acontece com a soma de seis números ímpares. [short pause] As seis unidades soltas formam três pares. A soma é par.
```
