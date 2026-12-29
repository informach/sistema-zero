# Aula 42 · Passar de exemplos para uma prova

**Objetivo observável:** Mostrar com camadas em L que a soma dos n primeiros ímpares é n², escrever o passo da indução k² + (2k + 1) = (k + 1)² e explicar por que a base e o passo, juntos, provam para todo n, enquanto exemplos, mesmo muitos, não provam.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-42.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Camadas que fecham quadrados

**Clipe:** `video-42-ideia`

**Na tela:** No "Na loja, o André monta um mostruário de pastilhas em quadrado.", loja de materiais; André diante de uma placa com pastilhas coloridas: uma pastilha, depois uma faixa em L de 3. Helena à esquerda. No "Uma pastilha; a faixa de três fecha o quadrado de dois por dois; a de cinco, o de três por três; a de sete, o de quatro por quatro.", as camadas em L acendem uma por vez, cada uma numa cor: 1, 3, 5 e 7, formando os quadrados 2 × 2, 3 × 3 e 4 × 4. No "Na notação: um mais três mais cinco, até dois n menos um, é igual a n ao quadrado.", embaixo: 1 + 3 + 5 + … + (2n − 1) = n²; sob os símbolos, “n camadas” e “a última camada”. No "Testei até o lado mil e deu certo, então já está provado?", o Zappy aparece no canto, longe da placa, com uma lista comprida de testes. No "Boa tentativa, Zappy.", um quadrado de lado k; a camada nova em L com os dois braços marcados “k” e o canto “1”; embaixo, “2k + 1: o próximo ímpar”. No "Quantas pastilhas tem a camada que fecha o quadrado de lado seis?", pausa de 3 s: o quadrado de lado 5 com a camada em L seguinte pontilhada, sem número. No "Agora uma decisão no quadro.", o quadro de decisão com as três áreas fixas; na área Situação, uma fila longa de dominós e a mão do André no primeiro. No "Três caminhos: base e passo, o primeiro cai e cada um derruba o próximo; olhar os cinco primeiros caindo e concluir; ou ver quanto tempo leva para todos caírem.", na área Caminhos, três cartões: “Base e passo”, “Os 5 primeiros caíram”, “Quanto tempo leva”. No "Qual caminho garante que o último cai?", pausa de 3 s: os três cartões parados; a área Razão vazia, tracejada. No "Base e passo.", na área Razão: “base: o 1º cai; passo: cada um derruba o próximo”; um buraco largo aparece pontilhado no meio da fila, com o rótulo “aí o passo falharia”. No "Diga em voz alta a base e o passo da soma dos ímpares, com as suas palavras.", pausa de 3 s: volta ao quadro de decisão completo, parado, com as camadas em L ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o André monta um mostruário de pastilhas em quadrado. Começa com uma pastilha e, a cada etapa, cola uma faixa em L que fecha um quadrado maior. [engaging, energetic, conversational voice] Uma pastilha; a faixa de três fecha o quadrado de dois por dois; a de cinco, o de três por três; a de sete, o de quatro por quatro. [confident, clear, unhurried voice] Na notação: um mais três mais cinco, até dois n menos um, é igual a n ao quadrado. n é quantas camadas, e dois n menos um, a última camada. [curious] Testei até o lado mil e deu certo, então já está provado? [reassuring, encouraging voice] Boa tentativa, Zappy. Exemplos, mesmo muitos, não provam para todo n. A prova olha a camada nova: num quadrado de lado k, ela tem dois braços de k e o canto, dois k mais um, que é o próximo ímpar. Cada camada em L é um ímpar e fecha o quadrado seguinte. [curious] Quantas pastilhas tem a camada que fecha o quadrado de lado seis? [short pause] [thoughtful] Agora uma decisão no quadro. Uma fila de dominós de pé: cada um, ao cair, derruba o próximo. O André derruba o primeiro. O último cai? [engaging, energetic, conversational voice] Três caminhos: base e passo, o primeiro cai e cada um derruba o próximo; olhar os cinco primeiros caindo e concluir; ou ver quanto tempo leva para todos caírem. [curious] Qual caminho garante que o último cai? [short pause] [pleased, lively voice] Base e passo. O primeiro cai, e o passo vale para qualquer dominó da fila: a cadeia não para. Ver cinco caírem é exemplo; se houvesse um buraco largo no meio da fila, o passo falharia ali. [upbeat, encouraging voice] Diga em voz alta a base e o passo da soma dos ímpares, com as suas palavras. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Muitos casos ou base e passo

**Clipe:** `video-42-ideia-1`

**Na tela:** No "Na mesa de estudo, a Débora e o André querem mostrar que a soma dos ímpares sempre dá um quadrado.", mesa de estudo à noite; Débora com a planilha no notebook; André com o caderno quadriculado. Helena à esquerda. No "A Débora monta na planilha os casos de n igual a um até cem: em todas as linhas, a soma dá n ao quadrado.", na metade esquerda, a planilha da Débora com colunas n, soma e n², linhas de 1 a 100, todas com um visto. No "O André prova por indução.", na metade direita, na mesma altura: “base: 1 = 1²”; “passo: k² + (2k + 1) = (k + 1)²”; uma corrente de elos 1 → 2 → 3 → …. No "E uma afirmação com o passo, mas sem a base: dá para concluir?", pausa de 3 s: as duas metades paradas; na direita, a base é coberta por uma mancha, com um ponto de interrogação. No "Não.", na direita, “n + 1 = n”: o passo com um visto e a base com um X; a corrente sem o primeiro elo. No "A planilha mostra muitos casos e acha um erro depressa, mas não prova o caso seguinte.", embaixo da esquerda, “Muitos casos, acha erro”; embaixo da direita, “Prova para todo n, com base e passo”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 42; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Camada nova em L”, “Até o lado 5”, “Somar tudo”. No "Os cartões são os cinco primeiros ímpares, embaralhados.", visual do jogo: o quadrado vazio e os cinco cartões de camada na bandeja, embaralhados. No "Antes de montar, aposte: somando os cinco primeiros ímpares, o total passa de vinte?", pausa de 3 s: nenhum cartão sai da bandeja.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na mesa de estudo, a Débora e o André querem mostrar que a soma dos ímpares sempre dá um quadrado. [engaging, energetic, conversational voice] A Débora monta na planilha os casos de n igual a um até cem: em todas as linhas, a soma dá n ao quadrado. [confident, clear, unhurried voice] O André prova por indução. A base: com n igual a um, um é um ao quadrado. O passo: se a soma até k camadas é k ao quadrado, somar dois k mais um dá k ao quadrado mais dois k mais um, que é k mais um, ao quadrado. A base inicia a cadeia e o passo garante que ela continua. [curious] E uma afirmação com o passo, mas sem a base: dá para concluir? [short pause] [reassuring, encouraging voice] Não. A afirmação n mais um é igual a n tem passo: se valesse para k, valeria para k mais um. E é falsa para todo n, porque a cadeia nunca começou. [pleased, lively voice] A planilha mostra muitos casos e acha um erro depressa, mas não prova o caso seguinte. A indução prova para todo n a partir da base, com uma condição: o passo vale para todo k desde a base. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: camada nova em L, até o lado cinco e somar tudo. [engaging, energetic, conversational voice] Os cartões são os cinco primeiros ímpares, embaralhados. [curious] Antes de montar, aposte: somando os cinco primeiros ímpares, o total passa de vinte? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha. Depois do jogo, o vídeo 3 (“Conferir a solução”) confere uma solução escrita em linhas, acha a condição que não valia e fecha a aula.

1. **Como no vídeo:** Monte o quadrado por camadas. Cada camada é um ímpar: toque nela e no quadrado. Rever: “No vídeo: cada camada em L é um ímpar e fecha o quadrado seguinte.”
2. **Agora outro caso:** O quadrado antigo tem lado k = 5. Qual camada leva ao lado k + 1? Rever: “No vídeo: a base inicia a cadeia e o passo garante que ela continua.”

**Verificação da apostila:** Prove o passo de indução da soma dos primeiros n ímpares: suponha que a soma até k é k² e mostre a soma até k+1. Referência para quem acompanha: O termo novo é 2k+1. A soma fica k²+2k+1=(k+1)².

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Conferir a solução: a fórmula dos primos

**Clipe:** `video-42-conferir`

**Na tela:** No "Num desafio do cursinho, a Débora testa a fórmula n ao quadrado menos n mais quarenta e um, para ver se ela sempre dá um número primo.", sala do apartamento da Débora; ela com a planilha aberta no notebook; André sentado com a apostila. Helena à esquerda. No "Ela escreveu em linhas.", solução em linhas numeradas, uma de cada vez: 1. “n = 1: 41, primo.” 2. “n = 2: 43, primo.” 3. “Até n = 40: todos primos.” 4. “Logo, primo para todo n.”. No "Teste n igual a quarenta e um e procure a linha que não se sustenta.", pausa de 3 s: nada se mexe; as quatro linhas paradas; a próxima linha da planilha, n = 41, vazia. No "Em n igual a quarenta e um, a conta dá quarenta e um ao quadrado: quarenta e um vezes quarenta e um, que não é primo.", ao lado da linha 4: 41² − 41 + 41 = 41² = 41 · 41, com um X no “primo”; a linha 4 ganha contorno e o rótulo “exemplos, sem passo”. No "A Débora reescreveu a linha quatro: dá primo de n igual a um até quarenta; em quarenta e um, falha.", Débora risca a linha 4 e escreve “Primo de 1 a 40; em 41, falha.”; André confere. No "O limite: muitos casos servem para levantar uma suspeita, nunca para encerrar a questão.", embaixo, “casos: suspeita; base e passo: prova”. No "Diga em voz alta o que falta à linha quatro para virar prova, e por que aqui não dá para conseguir.", pausa de 3 s: a solução reescrita parada, com a conta de n = 41 embaixo.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Num desafio do cursinho, a Débora testa a fórmula n ao quadrado menos n mais quarenta e um, para ver se ela sempre dá um número primo. [engaging, energetic, conversational voice] Ela escreveu em linhas. Um: em n igual a um, dá quarenta e um, primo. Dois: em n igual a dois, quarenta e três, primo. Três: testei na planilha até n igual a quarenta, todos primos. Quatro: então dá primo para todo n. [curious] Teste n igual a quarenta e um e procure a linha que não se sustenta. [short pause] [reassuring, encouraging voice] Em n igual a quarenta e um, a conta dá quarenta e um ao quadrado: quarenta e um vezes quarenta e um, que não é primo. A linha quatro tirou de quarenta exemplos uma regra para todo n, sem um passo que leve de k a k mais um. [pleased, lively voice] A Débora reescreveu a linha quatro: dá primo de n igual a um até quarenta; em quarenta e um, falha. A fórmula não vale para todo n. [confident, clear, unhurried voice] O limite: muitos casos servem para levantar uma suspeita, nunca para encerrar a questão. Para todo n, é a base e o passo. [upbeat, encouraging voice] Diga em voz alta o que falta à linha quatro para virar prova, e por que aqui não dá para conseguir. [short pause] Quando terminar, clique em Concluir aula.
```
