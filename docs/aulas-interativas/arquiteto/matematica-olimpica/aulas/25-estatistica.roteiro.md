# Aula 25 · Média, mediana e conclusões sustentadas pelos dados

**Objetivo observável:** Pôr três medidas em ordem e achar a mediana, o valor do meio, distinguindo-a da média, a soma repartida; e prever o que muda em cada uma quando um valor da ponta cresce muito.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-25.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O jogo típico do time

**Clipe:** `video-25-ideia`

**Na tela:** No "No interclasse de basquete, o time do Dedé fez nove pontos no primeiro jogo, trinta no segundo e doze no terceiro.", quadra da escola; no placar eletrônico, “9 · 30 · 12”; Dedé e Debinha de camiseta de time na arquibancada. Helena à esquerda. No "O técnico pediu um número só para resumir um jogo típico do time.", o quadro de investigação ao lado do placar; na área Problema, “um jogo típico = ?”. No "Fácil: a mediana é o número do meio da lista, então é trinta.", Dedé fala, sentado na arquibancada; na área Hipótese, a lista como foi escrita, 9, 30, 12, com o 30 circulado; nada mais se mexe. No "O do meio da lista escrita resume bem um jogo típico?", pausa de 3 s: nada se mexe. No "A Debinha pôs os pontos em ordem: nove, doze, trinta.", na área Teste, três barras em escala trocam de lugar até ficar 9, 12, 30; a do meio, 12, ganha contorno. No "A média é outra conta: a soma repartida igualmente.", embaixo das barras: (9 + 30 + 12) ÷ 3 = 17, com “a soma dos pontos” embaixo do parêntese e “a quantidade de jogos” embaixo do 3; uma linha tracejada na altura 17 cruza as barras. No "O trinta puxou a média para cima, e a mediana nem sentiu.", a barra de 30 pulsa e a linha tracejada da média sobe um pouco; a barra do meio continua parada. No "Explique em voz alta por que é preciso pôr os valores em ordem para achar a mediana, mas não para calcular a média.", pausa de 3 s: volta às três barras em ordem, com a mediana e a média marcadas, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No interclasse de basquete, o time do Dedé fez nove pontos no primeiro jogo, trinta no segundo e doze no terceiro. [engaging, energetic, conversational voice] O técnico pediu um número só para resumir um jogo típico do time. [confident, clear, unhurried voice] Fácil: a mediana é o número do meio da lista, então é trinta. [curious] O do meio da lista escrita resume bem um jogo típico? [short pause] [confident, clear, unhurried voice] A Debinha pôs os pontos em ordem: nove, doze, trinta. A mediana é o valor do meio, com a lista em ordem: doze. A média é outra conta: a soma repartida igualmente. Nove mais trinta mais doze dá cinquenta e um, e dividido por três dá dezessete. [thoughtful] O trinta puxou a média para cima, e a mediana nem sentiu. Nenhum dos dois resumos é melhor sempre: para o total da temporada, a média ajuda; para um jogo típico, a mediana. [upbeat, encouraging voice] Explique em voz alta por que é preciso pôr os valores em ordem para achar a mediana, mas não para calcular a média. [short pause] A ordem revela o valor central. A soma e a quantidade continuam iguais.
```

## Parte 2 · Uma ponta que muda

**Clipe:** `video-25-aplicar`

**Na tela:** No "Três colegas da turma gastam dez, quinze e vinte minutos até a escola.", sala do 9º ano; no quadro branco, três barras de 10, 15 e 20 min, e a de 20 cresce até 50; Dedé e Debinha de uniforme diante do quadro. Helena à esquerda. No "O Dedé refez tudo do zero: pôs em ordem, somou e dividiu.", na metade esquerda, as contas do Dedé: 10, 15, 50 em ordem; (10 + 15 + 50) ÷ 3 = 25. No "A Debinha pensou antes: só uma ponta mudou e a ordem ficou a mesma, então o meio não muda.", na metade direita, na mesma altura: a barra do meio parada com um cadeado; a ponta cresce +30, e +30 ÷ 3 = +10 aparece ao lado da média. No "E se o vinte tivesse virado cinco, em vez de cinquenta?", o Zappy aparece no canto do quadro branco, longe das barras, e fala; Helena e a dupla olham para ele. No "A ideia da Debinha ainda valeria?", pausa de 3 s: as duas metades paradas; a barra de 20 pisca entre 50 e 5. No "Não: o cinco passaria para antes do dez, e o meio da fila mudaria.", a barra de 5 desliza para a esquerda do 10; o cadeado da barra do meio abre. No "Um colega escreveu em linhas: um, antes, dez, quinze e vinte.", a solução em três linhas numeradas: “1. Antes: 10, 15, 20.”, “2. O 20 virou 50.”, “3. A média subiu, e a mediana também.”. No "Qual linha não passa no critério da mediana, o valor do meio da lista em ordem?", pausa de 3 s: nada se mexe; as três linhas paradas. No "A linha três.", a linha 3 fica riscada; ao lado, 10, 15, 50 com o 15 contornado. No "Agora é a sua vez.", fusão para o palco do jogo da aula 25; o cartão do plano aparece à direita com duas linhas, acesas uma de cada vez: “Pôr em ordem”, “Achar a do meio”. No "As medidas são catorze, dois e cinco.", visual do jogo: três barras fora de ordem, 14, 2 e 5, aparecendo quando nomeadas. No "Antes de ordenar, aposte: a média e a mediana vão dar o mesmo número?", pausa de 3 s: nenhuma barra se mexe.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Três colegas da turma gastam dez, quinze e vinte minutos até a escola. Um deles mudou de bairro, e o vinte virou cinquenta. [engaging, energetic, conversational voice] O Dedé refez tudo do zero: pôs em ordem, somou e dividiu. A mediana ficou quinze, e a média foi de quinze para vinte e cinco. A Debinha pensou antes: só uma ponta mudou e a ordem ficou a mesma, então o meio não muda. A soma cresceu trinta, e, repartida em três, a média sobe dez. [curious] E se o vinte tivesse virado cinco, em vez de cinquenta? Boa pergunta, Zappy. A ideia da Debinha ainda valeria? [short pause] [thoughtful] Não: o cinco passaria para antes do dez, e o meio da fila mudaria. A mediana só fica parada enquanto o valor que muda continua sendo uma ponta. [engaging, energetic, conversational voice] Um colega escreveu em linhas: um, antes, dez, quinze e vinte. Dois, o vinte virou cinquenta. Três, a média subiu, e a mediana também. [curious] Qual linha não passa no critério da mediana, o valor do meio da lista em ordem? [short pause] [reassuring, encouraging voice] A linha três. A média sobe com a ponta, mas o meio continua o quinze. Refazer tudo funciona; o jeito da Debinha mostra por que a ponta mexe na média e não no meio. [upbeat, encouraging voice] Agora é a sua vez. O plano tem dois passos: pôr em ordem e achar a do meio. [engaging, energetic, conversational voice] As medidas são catorze, dois e cinco. [curious] Antes de ordenar, aposte: a média e a mediana vão dar o mesmo número? [short pause] [upbeat, encouraging voice] Teste seu palpite nos dois casos.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** Ponha as barras em ordem: a menor à esquerda, a maior à direita. Rever: “No vídeo: a mediana é o valor do meio, com a lista em ordem.”
2. **Agora outro caso:** A fila 4, 7, 10 já está em ordem. Toque em “O 10 virou 37” e veja a barra mudar. Rever: “No vídeo: a mediana só fica parada enquanto o valor que muda continua sendo uma ponta.”

**Verificação da apostila:** As medidas são 6, 8 e 13. Qual é a mediana? Referência para quem acompanha: Os valores estão em ordem; a mediana é o central.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
