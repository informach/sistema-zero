# Aula 1 · Contar, comparar e transformar quantidades

**Objetivo observável:** Formar o maior número com três cartões pondo o maior na casa que vale mais e justificar, pelo valor de cada casa, por que nenhuma outra ordem ganha.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-01.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena sem voz própria; todo jovem ilustrado é um dos dois. O Zappy não aparece nem fala no vídeo: ele acompanha o Faça você na página.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Uma regra para o adversário

**Clipe:** `video-1-ideia`

**Na tela:** No "O Dedé está programando um jogo de cartas no Estúdio, e o adversário é o computador: com três cartas, ele precisa montar o maior número.", quarto do Dedé; ele sentado à escrivaninha, de frente para o notebook; na tela, três cartas viradas e a palavra “Adversário”. Helena à esquerda. No "Para isso, o Dedé precisa de uma regra que funcione com quaisquer cartas.", o quadro de investigação aparece ao lado do notebook com as três áreas fixas: Problema, Hipótese e Teste; na área Problema, três cartas com um ponto de interrogação em cada. No "Que regra você colocaria no programa?", pausa de 3 s: nada se mexe; a área Hipótese, vazia, pulsa. No "A hipótese do Dedé: o maior algarismo vai na casa que vale mais, e assim por diante.", na área Hipótese, três casas tracejadas com uma seta de cima para baixo em cada: “maior”, “segundo”, “menor”. No "Ele testou com seis, um e oito e chegou a oitocentos e sessenta e um.", na área Teste, as cartas 6, 1 e 8 entram nas casas na ordem 8, 6 e 1, uma de cada vez; embaixo, 861 grande. No "Um teste que deu certo prova que a regra vale sempre?", pausa de 3 s: o 861 parado; um ponto de interrogação aparece entre a área Hipótese e a área Teste. No "Repare no que cada casa vale: oitocentos e sessenta e um é oito vezes cem, mais seis vezes dez, mais um.", embaixo do 861 aparece 8 × 100 + 6 × 10 + 1, e cada parcela ganha o nome da casa: centenas, dezenas, unidades. No "Agora troque o oito e o seis de lugar: seiscentos e oitenta e um.", lado a lado, na mesma escala: 861 e 681; embaixo das centenas, uma barra de 800 e uma de 600; embaixo das dezenas, duas barras curtas de 60 e 80. No "Por isso a regra vale para quaisquer cartas: uma centena a mais vale mais do que tudo o que cabe nas duas casas de trás, que chegam no máximo a noventa e nove.", a barra de 100 aparece ao lado de uma barra de 99, um pouco mais baixa; a área Teste ganha um contorno verde. No "Escolha três cartas quaisquer, monte o maior número e explique em voz alta por que nenhuma troca melhora.", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé está programando um jogo de cartas no Estúdio, e o adversário é o computador: com três cartas, ele precisa montar o maior número. [engaging, energetic, conversational voice] Para isso, o Dedé precisa de uma regra que funcione com quaisquer cartas. [curious] Que regra você colocaria no programa? [short pause] [engaging, energetic, conversational voice] A hipótese do Dedé: o maior algarismo vai na casa que vale mais, e assim por diante. [confident, clear, unhurried voice] Ele testou com seis, um e oito e chegou a oitocentos e sessenta e um. [curious] Um teste que deu certo prova que a regra vale sempre? [short pause] [thoughtful] Ainda não: o teste mostra um caso, e a regra precisa de um porquê. Repare no que cada casa vale: oitocentos e sessenta e um é oito vezes cem, mais seis vezes dez, mais um. [confident, clear, unhurried voice] Agora troque o oito e o seis de lugar: seiscentos e oitenta e um. A centena perdeu duzentos, e a dezena ganhou só vinte. [pleased, lively voice] Por isso a regra vale para quaisquer cartas: uma centena a mais vale mais do que tudo o que cabe nas duas casas de trás, que chegam no máximo a noventa e nove. [upbeat, encouraging voice] Escolha três cartas quaisquer, monte o maior número e explique em voz alta por que nenhuma troca melhora. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A tabela e a regra

**Clipe:** `video-1-ideia-1`

**Na tela:** No "No clube de programação da escola, a Debinha quis conferir a regra do Dedé com outras cartas: dois, nove e seis.", sala do clube; Dedé e Debinha de uniforme na bancada, com o notebook aberto e três cartas grandes, 2, 9 e 6. Helena à esquerda. No "O Dedé fez uma tabela com todas as ordens possíveis, da menor para a maior: são seis números.", na metade esquerda do quadro, uma tabela cresce linha a linha: 269, 296, 629, 692, 926 e 962. No "A Debinha foi casa por casa: o nove na centena, porque é a casa que vale mais.", na metade direita, na mesma altura, três casas tracejadas da Debinha; o 9 entra na centena; o 2 e o 6 ficam fora, esperando. No "Sessenta e dois ou vinte e seis: qual das duas cartas vai na dezena?", pausa de 3 s: nada se mexe; a casa das dezenas pulsa. No "O seis.", o 6 entra na dezena e o 2 na unidade; 962 aparece embaixo das casas; na tabela do Dedé, a última linha, 962, ganha contorno. No "O que cada estratégia mostra que a outra não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A tabela do Dedé mostra que não sobrou nenhum candidato, porque olhou todos.", embaixo da tabela, o rótulo “Olhou todos”; embaixo das casas, “Explica o porquê”; atrás da tabela, uma tabela-fantasma muito comprida desce além do quadro. No "Agora é a sua vez.", fusão para o palco do jogo da aula 1; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Maior na centena”, “Depois a dezena”, “Ler o número”. No "As cartas são zero, três e quatro.", visual do jogo: três casas vazias e os cartões 3, 0 e 4 fora delas, aparecendo quando nomeados. No "Antes de montar, faça a sua aposta: o maior número com essas cartas passa de quatrocentos?", pausa de 3 s: nenhum cartão entra nas casas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No clube de programação da escola, a Debinha quis conferir a regra do Dedé com outras cartas: dois, nove e seis. [engaging, energetic, conversational voice] O Dedé fez uma tabela com todas as ordens possíveis, da menor para a maior: são seis números. A Debinha foi casa por casa: o nove na centena, porque é a casa que vale mais. Sobraram o dois e o seis. [curious] Sessenta e dois ou vinte e seis: qual das duas cartas vai na dezena? [short pause] [confident, clear, unhurried voice] O seis. A dezena vale mais que a unidade, então o segundo maior vai na dezena: novecentos e sessenta e dois. [curious] Os dois chegaram ao mesmo número. O que cada estratégia mostra que a outra não mostra? [short pause] [pleased, lively voice] A tabela do Dedé mostra que não sobrou nenhum candidato, porque olhou todos. A regra da Debinha explica por que o maior vence, e continua rápida com mais cartas: com cinco cartas, a tabela teria cento e vinte linhas. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, o maior na centena; depois, a dezena; e, por fim, ler o número. [engaging, energetic, conversational voice] As cartas são zero, três e quatro. [curious] Antes de montar, faça a sua aposta: o maior número com essas cartas passa de quatrocentos? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Forme o maior número com 0, 3 e 4. Siga o plano: comece pela centena. Rever: “No vídeo: o maior algarismo vai na casa que vale mais.”
2. **Agora outro caso:** Agora sem registro: forme o maior número com 0, 4 e 5. Rever: “No vídeo: a dezena vale mais que a unidade, então o segundo maior vai na dezena.”

**Verificação da apostila:** Forme o maior número de três algarismos usando uma vez cada um: 0, 4, 5. Referência para quem acompanha: A maior ordem recebe 5, depois 4; zero fica na unidade.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: setenta e cinco contra oito

**Clipe:** `video-1-conferir`

**Na tela:** No "Na educação física, a turma cronometrou uma volta na quadra.", quadra da escola; Dedé e Debinha de camiseta de time, ofegantes, ao lado da arquibancada; no placar eletrônico, dois tempos: 9,8 s e 9,75 s. Helena à esquerda. No "O Dedé ficou chateado: setenta e cinco é maior que oito, então o tempo dele foi maior, e ele perdeu.", um balão de pensamento sobre o Dedé com 75 > 8; ele de ombros caídos. No "Onde está a falha no raciocínio do Dedé?", pausa de 3 s: nada se mexe. No "Depois da vírgula, cada casa também vale pela posição.", os dois tempos um embaixo do outro, com as vírgulas alinhadas; sobre as casas, os nomes unidades, décimos e centésimos; o 7 e o 8 ganham contorno. No "Comparando casa por casa, da esquerda para a direita: os dois têm nove inteiros, e nos décimos o Dedé tem sete e a Debinha tem oito.", uma seta compara os dois 9, iguais, e depois o 7 e o 8; os centésimos ficam apagados. No "E, numa corrida, o menor tempo vence.", o balão do Dedé some; ele olha o placar e sorri; a Debinha bate a mão na dele. No "É a mesma ideia das cartas: a casa da esquerda decide, e as de trás só desempatam.", Helena de frente; atrás dela, o placar com os dois tempos alinhados. No "Explique em voz alta, como se fosse para o Dedé, por que nove vírgula setenta e cinco é menor que nove vírgula oito.", pausa de 3 s: a cena parada no placar, com os dois tempos alinhados pela vírgula.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na educação física, a turma cronometrou uma volta na quadra. A Debinha fez em nove vírgula oito segundos, e o Dedé, em nove vírgula setenta e cinco. [thoughtful] O Dedé ficou chateado: setenta e cinco é maior que oito, então o tempo dele foi maior, e ele perdeu. [curious] Onde está a falha no raciocínio do Dedé? [short pause] [reassuring, encouraging voice] Depois da vírgula, cada casa também vale pela posição. O sete de nove vírgula setenta e cinco está na casa dos décimos, e o cinco, na dos centésimos. Comparar setenta e cinco com oito mistura casas diferentes. [confident, clear, unhurried voice] Comparando casa por casa, da esquerda para a direita: os dois têm nove inteiros, e nos décimos o Dedé tem sete e a Debinha tem oito. Então o tempo do Dedé é menor. [pleased, lively voice] E, numa corrida, o menor tempo vence. O Dedé foi o mais rápido e nem tinha percebido. [engaging, energetic, conversational voice] É a mesma ideia das cartas: a casa da esquerda decide, e as de trás só desempatam. [upbeat, encouraging voice] Explique em voz alta, como se fosse para o Dedé, por que nove vírgula setenta e cinco é menor que nove vírgula oito. [short pause] Quando terminar, clique em Concluir aula.
```
