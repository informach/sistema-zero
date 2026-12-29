# Aula 8 · Dois números escondidos nas barras

**Objetivo observável:** Achar dois números pela soma e pela diferença com duas barras, tirando a diferença, repartindo o resto e devolvendo a diferença ao maior, e conferir as duas condições no fim.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-08.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Tirar a diferença primeiro

**Clipe:** `video-8-ideia`

**Na tela:** No "No campeonato de skate do bairro, o Dedé e a Debinha fizeram, juntos, trinta pontos, e o Dedé fez oito pontos a mais que ela.", pista de skate; Dedé e Debinha de capacete, com o skate na mão, diante do placar de pontos. Helena à esquerda. No "Aposto em quinze para cada um, metade e metade.", Debinha fala, com o skate debaixo do braço; na área Hipótese do quadro de investigação aparece 15 e 15; nada mais se mexe. No "Mas, assim, a diferença seria zero, e não oito.", na área Hipótese, embaixo de 15 e 15, a diferença 0 aparece riscada. No "Como partir trinta em duas partes com oito de diferença?", pausa de 3 s: nada se mexe; a área Teste fica vazia. No "Desenhe duas barras: a do Dedé é igual à da Debinha, mais um pedaço de oito.", na área Teste, duas barras: a de cima, do Dedé, um pouco mais comprida, com o pedaço de 8 em outra cor; uma chave junta as duas com 30. No "Tire o pedaço da diferença: sobram vinte e dois, e agora as duas barras são iguais.", o pedaço de 8 sai para o lado; as duas barras ficam do mesmo tamanho, com 11 em cada. No "Devolva o pedaço ao maior: o Dedé fez onze mais oito, dezenove, e a Debinha fez onze.", o pedaço de 8 volta para a barra do Dedé: 19; a da Debinha fica com 11; o placar mostra os dois números. No "Ou seja: tire a diferença, reparta o resto e devolva a diferença ao maior.", Helena de volta, ao lado do quadro parado; os dois skatistas comemoram. No "Com as mãos, mostre duas barras, uma igual à outra mais um pedaço, e aponte o pedaço que sai primeiro.", pausa de 3 s: as duas barras paradas no quadro.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No campeonato de skate do bairro, o Dedé e a Debinha fizeram, juntos, trinta pontos, e o Dedé fez oito pontos a mais que ela. [confident, clear, unhurried voice] Aposto em quinze para cada um, metade e metade. [thoughtful] Mas, assim, a diferença seria zero, e não oito. [curious] Como partir trinta em duas partes com oito de diferença? [short pause] [confident, clear, unhurried voice] Desenhe duas barras: a do Dedé é igual à da Debinha, mais um pedaço de oito. Juntas, as duas valem trinta. Tire o pedaço da diferença: sobram vinte e dois, e agora as duas barras são iguais. Repartindo, onze para cada uma. [pleased, lively voice] Devolva o pedaço ao maior: o Dedé fez onze mais oito, dezenove, e a Debinha fez onze. Conferindo: dezenove mais onze dá trinta, e a diferença é oito. [engaging, energetic, conversational voice] Ou seja: tire a diferença, reparta o resto e devolva a diferença ao maior. [upbeat, encouraging voice] Com as mãos, mostre duas barras, uma igual à outra mais um pedaço, e aponte o pedaço que sai primeiro. [short pause] É o pedaço que só a barra maior tem.
```

## Parte 2 · A tabela e as barras

**Clipe:** `video-8-ideia-1`

**Na tela:** No "O Dedé e a Debinha juntaram as playlists para a festa da turma: são quarenta músicas, e a playlist do Dedé tem seis a mais.", quarto da Debinha; os dois diante do notebook, com duas playlists abertas lado a lado. Helena à esquerda. No "O Dedé fez uma tabela: começou com vinte e vinte, e foi passando uma música de uma lista para a outra.", na metade esquerda, a tabela do Dedé cresce linha a linha: 20 e 20 (0), 21 e 19 (2), 22 e 18 (4), 23 e 17 (6). No "A Debinha usou as barras: tirou as seis a mais, repartiu trinta e quatro em dezessete e dezessete, e devolveu as seis ao Dedé.", na metade direita, na mesma altura, duas barras: o pedaço de 6 sai, as barras iguais ficam com 17 cada, e o pedaço volta para a barra do Dedé: 23. No "O que a tabela do Dedé mostra que as barras não mostram?", pausa de 3 s: as duas metades paradas. No "Que cada música que muda de lista aumenta a diferença em dois.", na tabela, setas de “+2” aparecem entre as diferenças; embaixo das barras, o rótulo “Direto”. No "Nas duas estratégias, confira as duas condições, a soma e a diferença: vinte e três mais dezessete dá quarenta, e a diferença é seis.", 23 + 17 = 40 e 23 − 17 = 6 aparecem embaixo das duas metades, cada um com um visto. No "Agora é a sua vez, com barras.", fusão para o palco do jogo da aula 8; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar a diferença”, “Repartir”, “Achar o maior”. No "Juntos são sete, e o maior tem três a mais. Antes de mexer nas barras, aposte: o maior passa da metade de sete?", pausa de 3 s: visual do jogo: as duas barras, a maior com o pedaço da diferença marcado, e o total 7 ao lado; nada se mexe.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé e a Debinha juntaram as playlists para a festa da turma: são quarenta músicas, e a playlist do Dedé tem seis a mais. [engaging, energetic, conversational voice] O Dedé fez uma tabela: começou com vinte e vinte, e foi passando uma música de uma lista para a outra. Vinte e um e dezenove, diferença dois; vinte e dois e dezoito, diferença quatro; vinte e três e dezessete, diferença seis. A Debinha usou as barras: tirou as seis a mais, repartiu trinta e quatro em dezessete e dezessete, e devolveu as seis ao Dedé. [curious] O que a tabela do Dedé mostra que as barras não mostram? [short pause] [pleased, lively voice] Que cada música que muda de lista aumenta a diferença em dois. As barras chegam direto; a tabela mostra como a diferença cresce. [confident, clear, unhurried voice] Nas duas estratégias, confira as duas condições, a soma e a diferença: vinte e três mais dezessete dá quarenta, e a diferença é seis. [upbeat, encouraging voice] Agora é a sua vez, com barras. O plano tem três passos: tirar a diferença, repartir e achar o maior. [curious] Juntos são sete, e o maior tem três a mais. Antes de mexer nas barras, aposte: o maior passa da metade de sete? [short pause] [upbeat, encouraging voice] Compare as barras e confira os dois números.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Juntos são 7; o maior tem o pedaço 3 a mais. Tire o pedaço: arraste, toque nele ou no botão. Rever: “No vídeo: tire a diferença, reparta o resto e devolva a diferença ao maior.”
2. **Agora outro caso:** Agora somam 8 e a diferença é 0. Toque em “Comparar barras” e descubra quanto vale cada uma. Rever: “No vídeo: confira as duas condições, a soma e a diferença.”

**Verificação da apostila:** Dois números somam 8; a diferença entre o maior e o menor é 0. Qual é o maior? Referência para quem acompanha: Somando as equações, duas vezes o maior é 8; maior=4.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: o que sobra depois de tirar

**Clipe:** `video-8-conferir`

**Na tela:** No "Numa caixa de vinte e seis lápis de cor, há dez lápis de tons quentes a mais do que de tons frios.", sala de aula; Dedé com uma caixa aberta de 26 lápis, os quentes de um lado e os frios do outro; Debinha na carteira ao lado. Helena à esquerda. No "O Dedé fez vinte e seis menos dez e anunciou: dezesseis lápis de tons quentes.", um balão de pensamento sobre o Dedé: 26 − 10 = 16 quentes. No "Onde está a falha?", pausa de 3 s: nada se mexe. No "Os dezesseis são as duas barras iguais juntas, depois que a diferença saiu.", duas barras: o pedaço de 10 sai da barra dos quentes; as duas barras iguais, juntas, mostram 16; depois se separam com 8 em cada. No "Devolvendo a diferença ao maior, são dezoito lápis quentes e oito frios.", o pedaço de 10 volta para a barra dos quentes: 18; a dos frios fica com 8. No "Conferindo as duas condições: dezoito mais oito dá vinte e seis, e dezoito menos oito dá dez.", 18 + 8 = 26 e 18 − 8 = 10 com um visto cada; ao lado, 16 e 10 com a diferença 6 riscada. No "Como você explicaria ao Dedé o que os dezesseis representam no desenho das barras?", pausa de 3 s: a cena parada nas duas barras e nas conferências; Dedé olha as barras, Debinha também.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Numa caixa de vinte e seis lápis de cor, há dez lápis de tons quentes a mais do que de tons frios. [thoughtful] O Dedé fez vinte e seis menos dez e anunciou: dezesseis lápis de tons quentes. [curious] Onde está a falha? [short pause] [reassuring, encouraging voice] Os dezesseis são as duas barras iguais juntas, depois que a diferença saiu. Ainda falta repartir: oito para cada uma. [confident, clear, unhurried voice] Devolvendo a diferença ao maior, são dezoito lápis quentes e oito frios. [pleased, lively voice] Conferindo as duas condições: dezoito mais oito dá vinte e seis, e dezoito menos oito dá dez. Com dezesseis quentes, os frios seriam dez, e a diferença seria só seis. [upbeat, encouraging voice] Como você explicaria ao Dedé o que os dezesseis representam no desenho das barras? [short pause] Dezesseis é a soma das duas barras já igualadas.
```
