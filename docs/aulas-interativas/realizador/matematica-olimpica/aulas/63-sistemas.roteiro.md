# Aula 63 · Duas condições precisam valer ao mesmo tempo

**Objetivo observável:** Achar dois preços que cumprem duas condições ao mesmo tempo, tirando uma relação da outra para a parte igual sumir, conferir o par nas duas e reconhecer, pelas retas, quando há um par só, nenhum (retas paralelas) ou infinitos (a mesma reta).

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-63.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A parte igual some na diferença

**Clipe:** `video-63-ideia`

**Na tela:** No "Na loja, o André confere duas notas: dois sacos de cimento e um balde de argamassa, noventa e sete reais; um saco e um balde, cinquenta e nove.", loja de materiais; no balcão, duas notas: “2 sacos + 1 balde = R$ 97” e “1 saco + 1 balde = R$ 59”. André com as notas, Débora de visita ao lado do balcão; Helena à esquerda. No "Se faz tempo que você não mexe com equação: a letra guarda um preço desconhecido, e o igual é uma balança em equilíbrio.", embaixo das notas: 2s + b = 97 e s + b = 59; a legenda: s = preço do saco; b = preço do balde; = é equilíbrio. No "O que sobra quando a segunda nota sai da primeira?", pausa de 3 s: as duas notas uma embaixo da outra; a parte “s + b” das duas pisca. No "Sobra um saco.", (2s + b) − (s + b) = 97 − 59 ⇒ s = 38; b = 59 − 38 = 21; a parte igual riscada nas duas. No "Setenta e seis mais vinte e um dá noventa e sete, e trinta e oito mais vinte e um dá cinquenta e nove.", 2 × 38 + 21 = 97 e 38 + 21 = 59, com um visto verde em cada nota. No "No quadro de decisão, outra venda: tinta e rolo saem por cento e dez reais, e a tinta custa setenta a mais.", quadro de decisão. Situação: “Tinta + rolo = R$ 110; a tinta custa R$ 70 a mais.” Caminhos: “Dividir por 2: R$ 55 cada”; “Juntar as duas condições”; “Ver o preço da concorrência”. Razão: vazia. No "Qual caminho acha o preço do rolo?", pausa de 3 s: os três caminhos pulsam, um de cada vez. No "Juntar as condições: dois rolos mais setenta dão cento e dez, e o rolo sai a vinte reais.", na área Razão: r + (r + 70) = 110 ⇒ r = 20 e a tinta, 90; “55 e 55: diferença 0, não 70” riscado. No "Explique em voz alta por que o par precisa valer nas duas notas.", pausa de 3 s: volta ao balcão com as notas e o quadro de decisão completos, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na loja, o André confere duas notas: dois sacos de cimento e um balde de argamassa, noventa e sete reais; um saco e um balde, cinquenta e nove. [confident, clear, unhurried voice] Se faz tempo que você não mexe com equação: a letra guarda um preço desconhecido, e o igual é uma balança em equilíbrio. Com s para o saco e b para o balde: dois s mais b igual a noventa e sete, e s mais b igual a cinquenta e nove. [curious] O que sobra quando a segunda nota sai da primeira? [short pause] [thoughtful] Sobra um saco. Tirar o mesmo valor dos dois lados mantém a igualdade, e a parte que as duas notas têm igual some: o saco custa trinta e oito reais, e o balde, vinte e um. Vale porque os preços são os mesmos nas duas notas. [pleased, lively voice] Setenta e seis mais vinte e um dá noventa e sete, e trinta e oito mais vinte e um dá cinquenta e nove. Confira o mesmo par nas duas condições. [thoughtful] No quadro de decisão, outra venda: tinta e rolo saem por cento e dez reais, e a tinta custa setenta a mais. Os caminhos: dividir por dois; juntar as duas condições; ou ver o preço da concorrência. [curious] Qual caminho acha o preço do rolo? [short pause] [pleased, lively voice] Juntar as condições: dois rolos mais setenta dão cento e dez, e o rolo sai a vinte reais. Cinquenta e cinco para cada um soma certo, mas não tem setenta de diferença: o atalho cumpre só uma condição. [upbeat, encouraging voice] Explique em voz alta por que o par precisa valer nas duas notas. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Testar preços ou tirar uma da outra

**Clipe:** `video-63-aplicar`

**Na tela:** No "No cursinho, a Débora comprou três apostilas e um simulado por noventa e cinco reais; o André, uma apostila e um simulado por quarenta e um.", sala do cursinho; duas notas na carteira: “3 apostilas + 1 simulado = R$ 95” e “1 apostila + 1 simulado = R$ 41”. Débora com o celular na planilha, André ao lado; Helena à esquerda. No "Divido os noventa e cinco reais pelos quatro itens e pronto.", Débora fala, com o dedo na nota da compra dela; nada mais se mexe. No "Esse atalho supõe quatro preços iguais, e apostila e simulado custam diferente.", a conta “95 ÷ 4” aparece em cinza e é riscada. No "Na planilha, a Débora testou preços: com a apostila a vinte, o simulado sairia a vinte e um, e as três apostilas com o simulado dariam oitenta e um, longe.", metade esquerda: a planilha com linhas de tentativa: 20 e 21 → 81; …; 27 e 14 → 95, com um visto. No "O André tirou a compra dele da compra da Débora: a apostila e o simulado somem, e sobram duas apostilas, cinquenta e quatro reais.", metade direita, as mesmas duas compras de partida: (3a + s) − (a + s) = 95 − 41 ⇒ 2a = 54 ⇒ a = 27; s = 41 − 27 = 14. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A planilha da Débora mostra o par cumprindo as duas compras, mas pode levar muitas tentativas.", embaixo da Débora, o rótulo “Mostra o par nas duas”; embaixo do André, “Vale sempre e acha o ponto”; no centro, duas retas que se cruzam num ponto e duas paralelas. No "Agora é a sua vez.", fusão para o palco do jogo da aula 63; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Tirar a 2ª da 1ª”, “Achar o inteiro”, “Achar o reduzido”. No "No jogo, dois inteiros e um reduzido custam setenta e quatro; um inteiro e um reduzido, quarenta e cinco.", visual do jogo: a 1ª barra (inteiro, inteiro, reduzido) com 74 e a 2ª barra (inteiro, reduzido) com 45, em escala. No "Faça a sua aposta: tirando a segunda barra da primeira, o que sobra vale mais ou menos que a segunda barra?", pausa de 3 s: nenhuma barra se move.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No cursinho, a Débora comprou três apostilas e um simulado por noventa e cinco reais; o André, uma apostila e um simulado por quarenta e um. [confident, clear, unhurried voice] Divido os noventa e cinco reais pelos quatro itens e pronto. [reassuring, encouraging voice] Esse atalho supõe quatro preços iguais, e apostila e simulado custam diferente. [engaging, energetic, conversational voice] Na planilha, a Débora testou preços: com a apostila a vinte, o simulado sairia a vinte e um, e as três apostilas com o simulado dariam oitenta e um, longe. Foi ajustando até as duas compras fecharem: apostila a vinte e sete, simulado a catorze. [confident, clear, unhurried voice] O André tirou a compra dele da compra da Débora: a apostila e o simulado somem, e sobram duas apostilas, cinquenta e quatro reais. Uma apostila, vinte e sete; o simulado, catorze. [curious] Os dois chegaram ao mesmo par. O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] A planilha da Débora mostra o par cumprindo as duas compras, mas pode levar muitas tentativas. A subtração do André vale para quaisquer números e mostra quando não há par nenhum. Cada condição é uma reta, e o par é o ponto onde as duas se cruzam; retas paralelas não se cruzam. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, tirar a segunda da primeira; depois, achar o inteiro; e, por fim, achar o reduzido. [engaging, energetic, conversational voice] No jogo, dois inteiros e um reduzido custam setenta e quatro; um inteiro e um reduzido, quarenta e cinco. [curious] Faça a sua aposta: tirando a segunda barra da primeira, o que sobra vale mais ou menos que a segunda barra? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** 2 inteiros e 1 reduzido custam 74; 1 inteiro e 1 reduzido, 45. Leve a 2ª barra até a 1ª. Rever: “No vídeo: tirar o mesmo valor dos dois lados mantém a igualdade, e a parte que as duas notas têm igual some.”
2. **Agora outro caso:** Agora 50 e 31. Tire a 2ª da 1ª e ache os dois preços. Rever: “No vídeo: confira o mesmo par nas duas condições.”

**Verificação da apostila:** Dois ingressos inteiros e um reduzido custam 28. Um inteiro e um reduzido custam 17. Quanto custa o inteiro? Referência para quem acompanha: Subtraia as duas relações: resta um ingresso inteiro, de valor 11.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
