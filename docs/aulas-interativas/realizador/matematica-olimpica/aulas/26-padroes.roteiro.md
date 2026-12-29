# Aula 26 · Do desenho à generalização

**Objetivo observável:** Achar o símbolo de uma posição num padrão que se repete escrevendo a posição como blocos inteiros mais um resto, justificar que posições cuja diferença é múltipla do tamanho do bloco têm o mesmo símbolo, reconhecer que resto zero é o último do bloco e contar a posição a partir do começo do padrão.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-26.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A cor da pastilha

**Clipe:** `video-26-ideia`

**Na tela:** No "Um cliente quer uma faixa de pastilhas no banheiro, em quatro cores que se repetem: azul, branca, verde e cinza, começando pela azul.", loja de materiais; André no balcão com a amostra da faixa: azul, branca, verde, cinza, azul, branca… Helena à esquerda. No "O André precisa saber a cor da pastilha trinta e oito sem contar uma a uma.", pausa de 3 s: a amostra parada; a pastilha 38, ao longe, coberta com um ponto de interrogação. No "Escreva a posição como n igual a quatro q mais r: q é o número de blocos inteiros de quatro cores, e r é o resto, de zero a três.", embaixo da faixa: n = 4q + r; sob cada letra, o nome: “a posição”, “blocos inteiros”, “o resto, de 0 a 3”. No "Trinta e oito é quatro vezes nove, mais dois: nove blocos inteiros e sobram duas pastilhas.", 38 = 4 · 9 + 2 aparece sob a faixa; nove blocos se acendem e as duas pastilhas de sobra ganham contorno; a 38 fica branca. No "Por que vale: somar um bloco inteiro troca q por q mais um e não muda r.", ao lado: 4q + r → 4(q + 1) + r, com o r contornado; embaixo, a condição: “o padrão começa na posição 1 e não muda”. No "Agora uma decisão do André: a playlist de estudo dele repete seis faixas, e a quarta é a aula de inglês.", o quadro de decisão aparece com as três áreas fixas; na área Situação: “6 faixas se repetem; a 4ª é inglês. A faixa 24 é de inglês?”. No "Três caminhos: ver se vinte e quatro menos quatro é múltiplo de seis; confiar no final, porque vinte e quatro termina em quatro; ou ver quanto tempo dura a playlist.", na área Caminhos, três cartões: “24 − 4 é múltiplo de 6?”, “Termina em 4: é a 4ª”, “Quanto dura a playlist?”. No "Qual caminho decide, e por quê?", pausa de 3 s: a área Razão vazia, tracejada. No "Vinte e quatro menos quatro é vinte, que não é múltiplo de seis: não é inglês.", na área Razão: “24 − 4 = 20, não é múltiplo de 6: não é inglês”; o cartão “Termina em 4” ganha “só com bloco de 10”. No "Diga em voz alta a cor da pastilha cinquenta, pelo resto.", pausa de 3 s: volta ao quadro de decisão completo, parado, com a faixa de pastilhas ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Um cliente quer uma faixa de pastilhas no banheiro, em quatro cores que se repetem: azul, branca, verde e cinza, começando pela azul. [curious] O André precisa saber a cor da pastilha trinta e oito sem contar uma a uma. Qual é? [short pause] [confident, clear, unhurried voice] Escreva a posição como n igual a quatro q mais r: q é o número de blocos inteiros de quatro cores, e r é o resto, de zero a três. Trinta e oito é quatro vezes nove, mais dois: nove blocos inteiros e sobram duas pastilhas. A segunda cor do bloco é a branca. [thoughtful] Por que vale: somar um bloco inteiro troca q por q mais um e não muda r. Blocos inteiros não mudam a cor; só o resto decide. Isso vale se o padrão começa na posição um e nunca muda a ordem. Agora uma decisão do André: a playlist de estudo dele repete seis faixas, e a quarta é a aula de inglês. A faixa vinte e quatro do dia é de inglês? [engaging, energetic, conversational voice] Três caminhos: ver se vinte e quatro menos quatro é múltiplo de seis; confiar no final, porque vinte e quatro termina em quatro; ou ver quanto tempo dura a playlist. [curious] Qual caminho decide, e por quê? [short pause] [pleased, lively voice] Vinte e quatro menos quatro é vinte, que não é múltiplo de seis: não é inglês. O final do número só decidiria com um bloco de dez; a duração responde a outra pergunta. [upbeat, encouraging voice] Diga em voz alta a cor da pastilha cinquenta, pelo resto. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A pasta que fecha o bloco

**Clipe:** `video-26-ideia-1`

**Na tela:** No "No escritório, a Débora arquiva as notas em pastas de cinco cores que se repetem: vermelha, azul, verde, amarela e cinza.", escritório da Débora; ela diante do armário de pastas coloridas, na ordem vermelha, azul, verde, amarela, cinza; André de pé ao lado. Helena à esquerda. No "O André conta de cinco em cinco nos dedos até chegar a cinquenta e cinco.", na metade esquerda, a contagem do André: blocos de cinco pastas se acendendo um a um até a nota 55, que cai na cinza. No "A Débora divide: cinquenta e cinco é cinco vezes onze, mais zero.", na metade direita, na mesma altura: 55 = 5 · 11 + 0 e “resto 0 → a última cor, cinza”. No "E a nota quinhentos e um?", pausa de 3 s: as duas metades paradas; embaixo, “nota 501?”. No "Contar de cinco em cinco leva cem passos só para chegar ao quinhentos.", na esquerda, a contagem se alonga para fora do quadro; na direita, 501 = 5 · 100 + 1 e “resto 1 → vermelha”. No "A contagem mostra cada bloco e não erra, mas cresce com a posição.", embaixo da esquerda, o rótulo “Mostra cada bloco”; embaixo da direita, “Chega direto, se o padrão começa no 1”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 26; o cartão do plano aparece à direita com quatro linhas, acesas uma de cada vez: “O bloco”, “Pular blocos”, “A sobra”, “Mesmo símbolo”. No "Estrela, círculo, quadrado, e a pergunta é a posição vinte e cinco.", visual do jogo: a fila com estrela, círculo, quadrado repetidos, o cartão da posição 25 coberto ao longe e a régua até o 30. No "Antes de pular, aposte: de vinte e seis a trinta, quantas posições têm o mesmo símbolo do vinte e cinco?", pausa de 3 s: nenhum bloco é marcado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No escritório, a Débora arquiva as notas em pastas de cinco cores que se repetem: vermelha, azul, verde, amarela e cinza. A nota cinquenta e cinco vai em qual pasta? [engaging, energetic, conversational voice] O André conta de cinco em cinco nos dedos até chegar a cinquenta e cinco. A contagem para no fim de um bloco, então a nota vai na última cor, a cinza. A Débora divide: cinquenta e cinco é cinco vezes onze, mais zero. Resto zero não é posição zero: é a última do bloco. A nota fecha o décimo primeiro bloco e vai na cinza. [curious] E a nota quinhentos e um? Qual dos dois métodos você usaria? [short pause] [reassuring, encouraging voice] Contar de cinco em cinco leva cem passos só para chegar ao quinhentos. Pelo resto, quinhentos e um é cinco vezes cem, mais um: a vermelha, direto. [pleased, lively voice] A contagem mostra cada bloco e não erra, mas cresce com a posição. O resto chega direto, desde que o padrão comece na posição um e o resto zero conte como a última cor. [upbeat, encouraging voice] Agora é a sua vez. O plano tem quatro passos: o bloco, pular blocos, a sobra e o mesmo símbolo. [engaging, energetic, conversational voice] Estrela, círculo, quadrado, e a pergunta é a posição vinte e cinco. [curious] Antes de pular, aposte: de vinte e seis a trinta, quantas posições têm o mesmo símbolo do vinte e cinco? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Qual símbolo fica na posição 25? Comece tocando no bloco que se repete. Rever: “No vídeo: blocos inteiros não mudam a cor; só o resto decide.”
2. **Agora outro caso:** Agora a posição 39, com o bloco já marcado. Qual símbolo fica nela? Rever: “No vídeo: resto zero não é posição zero: é a última do bloco.”

**Verificação da apostila:** Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição 30? Explique. Referência para quem acompanha: quadrado; use o resto da posição na divisão por três, com resto zero indicando o terceiro símbolo.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: o rodízio que começa no dia cinco

**Clipe:** `video-26-conferir`

**Na tela:** No "Na loja, a limpeza do estoque virou rodízio de três pessoas: o André, o colega do caixa e a gerente, nessa ordem, começando pelo André no dia cinco do mês.", loja de materiais; André diante do quadro de avisos com a escala de limpeza, que começa no dia 5; Débora, de visita, ao lado do balcão. Helena à esquerda. No "O André quis saber de quem é o dia vinte e três e escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “Rodízio de 3.” 2. “23 = 3 · 7 + 2.” 3. “Resto 2: a 2ª pessoa, o colega do caixa.” 4. “Dia 23: o colega.”. No "Olhe o quadro de avisos e procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas e, ao lado, o quadro de avisos com “começa no dia 5”. No "A linha dois contou a posição a partir do dia um, mas o rodízio começou no dia cinco.", a linha 2 ganha contorno; embaixo, a régua dos dias com o dia 5 marcado “posição 1” e o dia 23 marcado “posição 19”. No "Dezenove é três vezes seis, mais um: resto um, a primeira pessoa.", ao lado: 19 = 3 · 6 + 1 e “resto 1 → André”; embaixo, a condição: “contar a partir do começo do rodízio”. No "O André reescreveu a linha dois: a posição no rodízio é o dia menos quatro; dezenove é três vezes seis, mais um.", André risca a linha 2 e escreve “posição = dia − 4; 19 = 3 · 6 + 1.”; Débora confere. No "Diga em voz alta de quem é a limpeza no dia trinta e um, contando a partir do começo do rodízio.", pausa de 3 s: a solução reescrita parada, com o quadro de avisos ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, a limpeza do estoque virou rodízio de três pessoas: o André, o colega do caixa e a gerente, nessa ordem, começando pelo André no dia cinco do mês. [engaging, energetic, conversational voice] O André quis saber de quem é o dia vinte e três e escreveu em linhas. Um: o rodízio tem três pessoas. Dois: vinte e três é três vezes sete, mais dois. Três: resto dois, a segunda pessoa, o colega do caixa. Quatro: no dia vinte e três, a limpeza é do colega. [curious] Olhe o quadro de avisos e procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] A linha dois contou a posição a partir do dia um, mas o rodízio começou no dia cinco. O dia cinco é a posição um do rodízio; o dia vinte e três é a posição dezenove. [confident, clear, unhurried voice] Dezenove é três vezes seis, mais um: resto um, a primeira pessoa. A limpeza do dia vinte e três é do próprio André. O resto só funciona quando a contagem começa no começo do padrão. [pleased, lively voice] O André reescreveu a linha dois: a posição no rodízio é o dia menos quatro; dezenove é três vezes seis, mais um. [upbeat, encouraging voice] Diga em voz alta de quem é a limpeza no dia trinta e um, contando a partir do começo do rodízio. [short pause] Quando terminar, clique em Concluir aula.
```
