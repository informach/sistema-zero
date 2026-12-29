# Aula 15 · Garantir exige olhar o pior caso

**Objetivo observável:** Achar quantos objetos garantem um tanto numa mesma caixa montando o pior caso, todas com uma a menos do que o pedido, e somando mais um; distinguir o que é possível do que é garantido.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-15.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Meias no escuro

**Clipe:** `video-15-ideia`

**Na tela:** No "No acampamento da escola, a lanterna do Dedé apagou.", barraca à noite; Dedé de jaqueta corta-vento, com a lanterna apagada na mão, diante de uma sacola de meias. Helena à esquerda. No "Quantas meias ele precisa tirar, sem ver, para ter certeza de um par da mesma cor?", pausa de 3 s: nada se mexe; a área Hipótese do quadro de investigação pulsa. No "Fácil: e se ele tirar a sacola inteira de uma vez?", o Zappy aparece no alto da barraca, longe da sacola, e fala. No "Duas podem dar certo, se ele tiver sorte.", duas meias saem da sacola: uma preta e uma branca, lado a lado. No "Esse é o pior caso: espalhar o máximo sem chegar lá.", uma terceira meia sai, ainda cinza; ela se divide em duas possibilidades, preta e branca, e cada uma forma par com a meia igual. No "Garantir é vencer o pior caso: espalhe o máximo sem chegar lá e ponha mais uma.", na área Teste do quadro, “pior caso + 1”, com o pior caso desenhado como uma meia de cada cor. No "E se o Dedé quisesse três meias da mesma cor? Qual é o pior caso agora?", pausa de 3 s: nada se mexe. No "Duas pretas e duas brancas: quatro meias sem conseguir.", quatro meias em dois montes, 2 pretas e 2 brancas; uma quinta meia pulsa acima delas. No "Mostre nos dedos o pior caso das três meias e, depois, a que garante.", pausa de 3 s: os dois montes de 2 e a quinta meia, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No acampamento da escola, a lanterna do Dedé apagou. Na sacola, há meias pretas e brancas misturadas, e ele precisa de duas da mesma cor. [curious] Quantas meias ele precisa tirar, sem ver, para ter certeza de um par da mesma cor? [short pause] Fácil: e se ele tirar a sacola inteira de uma vez? [thoughtful] Garante, Zappy, mas a graça é achar o menor número que dá certeza. Duas podem dar certo, se ele tiver sorte. Mas pode vir uma preta e uma branca. [confident, clear, unhurried voice] Esse é o pior caso: espalhar o máximo sem chegar lá. A terceira meia vai ser preta ou branca, e as duas cores já estão na mão. Três meias garantem um par. [pleased, lively voice] Garantir é vencer o pior caso: espalhe o máximo sem chegar lá e ponha mais uma. [curious] E se o Dedé quisesse três meias da mesma cor? Qual é o pior caso agora? [short pause] [confident, clear, unhurried voice] Duas pretas e duas brancas: quatro meias sem conseguir. A quinta garante. [upbeat, encouraging voice] Mostre nos dedos o pior caso das três meias e, depois, a que garante. [short pause] Com quatro meias ainda pode empatar. A quinta desempata.
```

## Parte 2 · Testar ou montar o pior caso

**Clipe:** `video-15-ideia-1`

**Na tela:** No "No grêmio, a Debinha e o Dedé discutem um desafio: quantas cartas tirar de um baralho, sem olhar, para garantir três do mesmo naipe?", sala do grêmio; um baralho na mesa e os quatro naipes desenhados no quadro branco; Dedé e Debinha de uniforme, um de cada lado. Helena à esquerda. No "O Dedé testou: tirou cartas várias vezes e anotou quando apareceram três iguais.", na metade esquerda, a folha de testes do Dedé: cinco linhas, com 6, 7, 6, 7 e 6 cartas. No "A Debinha montou o pior caso: duas cartas de cada naipe.", na metade direita, na mesma altura, quatro montes de 2 cartas, um por naipe; embaixo, 4 × 2 = 8. No "Os testes do Dedé deram certo com menos cartas. Por que eles não bastam para garantir?", pausa de 3 s: as duas metades paradas. No "Porque testes que deram certo mostram que é possível, e não que sempre acontece.", uma nona carta cai sobre um dos montes, que vira 3 e acende; as linhas do Dedé ficam com o rótulo “Possível”, e os montes, com “Garantido”. No "No pior caso, todos os montes ficam com uma a menos do que o pedido.", os quatro montes de 2 com o rótulo “3 − 1” em cima de cada um; a nona carta ao lado com “+ 1”. No "Agora é a sua vez, com caixas.", fusão para o palco do jogo da aula 15; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pior caso: 2 em cada”, “Mais uma”, “Contar”. No "São cinco caixas, e a meta é garantir três peças numa delas.", visual do jogo: as cinco caixas vazias e as peças fora delas. No "Antes de pôr, aposte: três peças bastam, ou precisa de mais?", pausa de 3 s: nenhuma peça entra nas caixas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No grêmio, a Debinha e o Dedé discutem um desafio: quantas cartas tirar de um baralho, sem olhar, para garantir três do mesmo naipe? [engaging, energetic, conversational voice] O Dedé testou: tirou cartas várias vezes e anotou quando apareceram três iguais. Em todos os testes, seis ou sete cartas bastaram. A Debinha montou o pior caso: duas cartas de cada naipe. São oito cartas, e ainda não há três iguais. [curious] Os testes do Dedé deram certo com menos cartas. Por que eles não bastam para garantir? [short pause] [pleased, lively voice] Porque testes que deram certo mostram que é possível, e não que sempre acontece. Os oito da Debinha provam que oito ainda podem falhar, e a nona carta força um naipe a ter três. [confident, clear, unhurried voice] No pior caso, todos os montes ficam com uma a menos do que o pedido. Depois, mais uma. [upbeat, encouraging voice] Agora é a sua vez, com caixas. O plano tem três passos: pior caso, dois em cada; mais uma; e contar. [engaging, energetic, conversational voice] São cinco caixas, e a meta é garantir três peças numa delas. [curious] Antes de pôr, aposte: três peças bastam, ou precisa de mais? [short pause] [upbeat, encouraging voice] Distribua as peças e teste o pior caso.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Quantas peças garantem 3 numa caixa? Monte o pior caso: 2 em cada. Rever: “No vídeo: garantir é vencer o pior caso: espalhe o máximo sem chegar lá e ponha mais uma.”
2. **Agora outro caso:** Agora a meta é 4 numa caixa. Monte o pior caso: toque numa caixa para pôr. Rever: “No vídeo: no pior caso, todos os montes ficam com uma a menos do que o pedido.”

**Verificação da apostila:** Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando 4 caixas? Referência para quem acompanha: Sem quatro, cabem no máximo três por caixa: 12; mais uma garante quatro.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: uma regra que bateu por acaso

**Clipe:** `video-15-conferir`

**Na tela:** No "No torneio de pingue-pongue, as bolinhas ficam num saco escuro, laranjas e brancas.", pátio coberto; Debinha e Dedé de roupa de time junto à mesa, com o saco de bolinhas pendurado na rede. Helena à esquerda. No "Achei a regra: é sempre o número de cores mais um.", Debinha fala, com uma bolinha em cada mão; um balão de pensamento sobre ela com “cores + 1”; nada mais se mexe. No "Ela usou a regra para garantir três bolinhas da mesma cor: duas cores mais um, três bolinhas.", no balão, embaixo de “cores + 1”, aparece 2 + 1 = 3. No "Três bolinhas garantem mesmo três da mesma cor?", pausa de 3 s: nada se mexe. No "Não garantem: pode vir laranja, branca e laranja, só duas iguais.", três bolinhas saem do saco: laranja, branca, laranja; as duas laranjas ganham contorno e a contagem para em 2. No "O pior caso para três iguais é duas de cada cor: quatro bolinhas sem conseguir.", dois montes, 2 laranjas e 2 brancas; uma quinta bolinha pulsa acima deles. No "Uma conta que deu certo num caso ainda é uma hipótese.", o balão da Debinha some; ela faz cara de descoberta e risca a regra num papel; Dedé sorri. No "Como você explicaria à Debinha por que três bolinhas não garantem três da mesma cor?", pausa de 3 s: a cena parada nos dois montes de 2 e na quinta bolinha.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No torneio de pingue-pongue, as bolinhas ficam num saco escuro, laranjas e brancas. Para garantir duas da mesma cor, três bolinhas bastam. [confident, clear, unhurried voice] Achei a regra: é sempre o número de cores mais um. [thoughtful] Ela usou a regra para garantir três bolinhas da mesma cor: duas cores mais um, três bolinhas. [curious] Três bolinhas garantem mesmo três da mesma cor? [short pause] [reassuring, encouraging voice] Não garantem: pode vir laranja, branca e laranja, só duas iguais. A regra bateu no primeiro caso porque ele pedia duas; ela não diz o porquê. [confident, clear, unhurried voice] O pior caso para três iguais é duas de cada cor: quatro bolinhas sem conseguir. A quinta garante. [engaging, energetic, conversational voice] Uma conta que deu certo num caso ainda é uma hipótese. A regra segura vem do pior caso. [upbeat, encouraging voice] Como você explicaria à Debinha por que três bolinhas não garantem três da mesma cor? [short pause] Garantir é acertar até no pior caso.
```
