# Aula 5 · Garantir exige olhar o pior caso

**Objetivo observável:** Achar a menor quantidade de peças que garante uma meta numa caixa montando o pior caso, todas as caixas no limite, e mais uma; escrever a conta como caixas vezes (meta menos um) mais um e explicar por que uma distribuição com sorte ou muitos testes não garantem.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-05.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Sorte não é garantia

**Clipe:** `video-5-ideia`

**Na tela:** No "Na sala do grêmio, a Debinha prepara a gincana: numa caixa fechada há pulseiras de três cores, muitas de cada.", sala do grêmio; Debinha de uniforme segura uma caixa fechada com um furo na tampa; na mesa, três pulseiras de amostra: azul, verde e laranja. Dedé ao lado. Helena à esquerda. No "Cada equipe tira pulseiras sem olhar.", o quadro de investigação aparece ao lado da caixa com as três áreas fixas: Problema, Hipótese e Teste; na área Problema, “garantir 4 da mesma cor” e as três cores. No "Quatro bastam, é só virem todas azuis.", Dedé fala, apontando a caixa; na área Hipótese aparecem “4 bastam?” e quatro pulseiras azuis em fila. No "Quatro pulseiras garantem quatro da mesma cor?", pausa de 3 s: nada se mexe; um ponto de interrogação aparece sobre a área Hipótese. No "Não garantem.", na área Teste, as pulseiras saem da caixa uma de cada vez e formam três colunas por cor, até ficarem três em cada; uma faixa marca o 3 como o teto de cada coluna. No "São três cores vezes três pulseiras: nove, e ainda nenhuma cor com quatro.", embaixo das colunas aparece 3 × 3 + 1; sob o primeiro 3, “cores”; sob o segundo, “o máximo sem chegar a 4”; sob o + 1, “a pulseira seguinte”. Uma pulseira a mais entra na coluna azul, que acende. No "Quem garante não conta com a sorte.", embaixo de 3 × 3 + 1 aparece c × (m − 1) + 1, com “c: as cores” e “m: a meta” escritos sob as letras. No "E o pior caso também mostra que não dá para gastar menos: com uma pulseira a menos, ainda existe o sorteio de três em cada.", a última pulseira sai; as três colunas de três ganham um contorno com o rótulo “ainda possível”. No "Agora mude a meta: com as mesmas três cores, quantas pulseiras garantem duas iguais?", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na sala do grêmio, a Debinha prepara a gincana: numa caixa fechada há pulseiras de três cores, muitas de cada. [engaging, energetic, conversational voice] Cada equipe tira pulseiras sem olhar. Quantas é preciso tirar para garantir quatro da mesma cor? [confident, clear, unhurried voice] Quatro bastam, é só virem todas azuis. [curious] Quatro pulseiras garantem quatro da mesma cor? [short pause] [thoughtful] Não garantem. Garantir quer dizer que acontece em qualquer sorteio, até no mais azarado. E o mais azarado espalha: três azuis, três verdes e três laranja, sem nenhuma cor com quatro. [confident, clear, unhurried voice] São três cores vezes três pulseiras: nove, e ainda nenhuma cor com quatro. A pulseira seguinte cai numa coluna que já tem três. [pleased, lively voice] Quem garante não conta com a sorte. Monta o pior caso e põe mais um. Em geral, com c cores e a meta m: o pior caso tem m menos um de cada cor, c vezes, e a garantia vem com mais um. [thoughtful] E o pior caso também mostra que não dá para gastar menos: com uma pulseira a menos, ainda existe o sorteio de três em cada. [upbeat, encouraging voice] Agora mude a meta: com as mesmas três cores, quantas pulseiras garantem duas iguais? Diga em voz alta qual é o pior caso. [short pause] Três cores diferentes ainda cabem. A quarta pulseira força uma repetição.
```

## Parte 2 · Cem sorteios ou um pior caso

**Clipe:** `video-5-ideia-1`

**Na tela:** No "No jogo que o Dedé desenvolve no Estúdio, um baú solta gemas de seis tipos, ao acaso.", quarto do Dedé; ele à escrivaninha; no notebook, um baú aberto soltando gemas de seis cores. Debinha de pé ao lado. Helena à esquerda. No "O Dedé programou uma simulação e abriu o baú cem vezes.", na metade esquerda, o gráfico da simulação do Dedé: “100 sorteios” e uma barra para cada espera; as barras vão até 6, e a barra do 6 é baixinha. No "A Debinha não sorteou nada.", na metade direita, na mesma altura, seis gemas de cores diferentes em fila, cada uma numa caixinha com o nome do tipo. No "E a sétima gema?", pausa de 3 s: nada se mexe; uma sétima caixinha vazia pulsa no fim da fila. No "Ela escreveu em três linhas.", a solução da Debinha em linhas numeradas: “1. Sem repetir: no máximo 1 de cada tipo.” “2. 6 tipos: 6 gemas sem repetição.” “3. A 7ª repete.” A linha 2 ganha contorno, e a fila de seis gemas diferentes acende ao lado. No "E se eu rodar a simulação mil vezes, aí garante?", o Zappy aparece no canto de cima da metade esquerda, acima do gráfico e longe da fila de gemas, e fala. No "Nem com mil, Zappy.", embaixo da simulação, o rótulo “O que é comum”; embaixo do pior caso, “O que é garantido”. No "Agora é a sua vez, com caixas.", fusão para o palco do jogo da aula 5; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Pior caso: 4 em cada”, “Mais uma”, “Contar”. No "São duas caixas e um montinho de dez peças.", visual do jogo: duas caixas abertas e vazias e o montinho de 10 peças embaixo. No "Antes de pôr as peças, aposte: com duas caixas, garantir cinco numa pede dez peças, cinco em cada?", pausa de 3 s: nenhuma peça entra nas caixas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo que o Dedé desenvolve no Estúdio, um baú solta gemas de seis tipos, ao acaso. Ele quer saber quantas gemas garantem duas do mesmo tipo. [engaging, energetic, conversational voice] O Dedé programou uma simulação e abriu o baú cem vezes. A repetição quase sempre veio cedo, e a espera mais longa foi de seis gemas. Conclusão dele: seis garantem. A Debinha não sorteou nada. Ela montou o caso mais azarado: uma gema de cada tipo, seis gemas, todas diferentes. [curious] E a sétima gema? [short pause] [confident, clear, unhurried voice] Ela escreveu em três linhas. Um: sem repetir, cabe no máximo uma de cada tipo. Dois: com seis tipos, são seis gemas sem repetição. Três: a sétima repete um tipo. Confira a linha dois por um critério: esse pior caso existe? Existe, e a fila mostra. [curious] E se eu rodar a simulação mil vezes, aí garante? [pleased, lively voice] Nem com mil, Zappy. Testar muitas vezes mostra o que é comum, não o que é garantido. A simulação diz o que costuma acontecer; o pior caso diz o que sempre acontece, e continua valendo com mais tipos e outras metas. [upbeat, encouraging voice] Agora é a sua vez, com caixas. O plano tem três passos: o pior caso, quatro em cada; mais uma peça; e contar. [engaging, energetic, conversational voice] São duas caixas e um montinho de dez peças. A meta é cinco numa caixa. [curious] Antes de pôr as peças, aposte: com duas caixas, garantir cinco numa pede dez peças, cinco em cada? [short pause] [upbeat, encouraging voice] Experimente e revise seu plano.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Quantas peças garantem 5 numa caixa? Comece pelo pior caso. Rever: “No vídeo: Quem garante não conta com a sorte. Monta o pior caso e põe mais um.”
2. **Agora outro caso:** Agora 3 caixas, a mesma meta. Monte o pior caso: toque numa caixa para pôr. Rever: “No vídeo: Testar muitas vezes mostra o que é comum, não o que é garantido.”

**Verificação da apostila:** Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando 4 caixas? Referência para quem acompanha: Sem quatro, cabem no máximo três por caixa: 12; mais uma garante quatro.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: quem garante não escolhe

**Clipe:** `video-5-conferir`

**Na tela:** No "O grêmio abriu inscrições para o torneio de xadrez, e as quatro turmas do nono ano podem participar.", sala do 9º ano; no quadro branco, o cartaz do torneio de xadrez e as quatro turmas: 9º A, B, C e D. Dedé de pé com uma ficha. Debinha sentada. Helena à esquerda. No "Ele escreveu a solução em linhas.", a solução do Dedé no quadro, em linhas numeradas: “1. Quero 3 da mesma turma.” “2. Se os 3 primeiros forem do 9º A, pronto.” “3. Então 3 inscrições bastam.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe; as três linhas paradas. No "Na linha dois.", a linha 2 ganha contorno e fica riscada; ao lado, “Quem garante não escolhe”. No "O critério que pega essa falha é montar o pior caso.", quatro colunas, uma por turma, recebem dois inscritos cada; embaixo, 4 × 2 = 8, com “turmas” e “o máximo sem chegar a 3” sob os números. No "O Dedé reescreveu a linha dois: no pior caso ficam dois em cada turma, e só a nona inscrição garante três de uma turma.", a linha 2 é reescrita: “2. No pior caso, 2 em cada turma: 8. A 9ª garante.”; a linha 3 passa a “Então 9 inscrições garantem.”. No "Agora justifique em voz alta, como se fosse para o Dedé, por que oito inscrições ainda não garantem.", pausa de 3 s: a solução corrigida parada ao lado das quatro colunas de dois.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio abriu inscrições para o torneio de xadrez, e as quatro turmas do nono ano podem participar. O Dedé quis saber quantas inscrições garantem três alunos de uma mesma turma. [engaging, energetic, conversational voice] Ele escreveu a solução em linhas. Um: quero três inscritos da mesma turma. Dois: se os três primeiros forem do nono A, pronto. Três: então três inscrições bastam. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha dois. O Dedé escolheu a ordem das inscrições, e escolheu a mais favorável. Só que quem garante não escolhe: precisa dar certo em qualquer ordem. [confident, clear, unhurried voice] O critério que pega essa falha é montar o pior caso. Sem três da mesma turma, cada turma tem no máximo dois inscritos: quatro turmas vezes dois, oito inscrições, e ainda nenhuma turma com três. [pleased, lively voice] O Dedé reescreveu a linha dois: no pior caso ficam dois em cada turma, e só a nona inscrição garante três de uma turma. [upbeat, encouraging voice] Agora justifique em voz alta, como se fosse para o Dedé, por que oito inscrições ainda não garantem. [short pause] Duas inscrições de cada turma já somam oito, sem nenhuma turma com três.
```
