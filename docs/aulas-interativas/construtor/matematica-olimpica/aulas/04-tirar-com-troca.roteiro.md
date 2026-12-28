# Aula 4 · Tirar com troca

**Objetivo observável:** Subtrair números de até quatro algarismos trocando uma ficha da casa da esquerda quando falta, inclusive passando por uma casa vazia, e conferir somando.

**Pré-requisitos e apoio:** Trocar dez fichas por uma da casa da esquerda (aula 3). Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-04.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão criança do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz; toda criança ilustrada é um dos dois. O Zappy entra só nos clipes que o storyboard indica, com uma dúvida curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta ou de um pedido de gesto é a vez da criança. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Separar compreensão do enunciado, domínio da operação e uso da representação. Ensinar unidades, legenda e referência usadas.

**Modelo:** Conectar desenho, tabela e conta. Apresentar cada condição isolada e depois mostrar como elas atuam juntas.

**Participação:** Oferecer um registro parcial para completar e um plano curto consultável. Pedir que mostre como um dado aparece no modelo.

**Retirada:** Apresentar outro problema com a mesma relação e retirar uma etapa do modelo. Conservar a consulta às convenções.

**Evidência:** Relacionar duas condições, conferir e explicar o que mudou no novo caso. Dificuldade de cálculo não é automaticamente dificuldade conceitual.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Trocar quando falta

**Clipe:** `video-4-ideia`

**Na tela:** No "A Debinha tem trezentos e cinquenta e dois pontos num jogo de tabuleiro: três fichas azuis de cem, cinco verdes de dez e duas amarelas de um.", sala; Dedé e Debinha no tapete com um tabuleiro; na frente dela, 3 fichas azuis, 5 verdes e 2 amarelas, com 100, 10 e 1 ao lado. Helena à esquerda. No "Ela caiu na casa do pedágio e perdeu cento e vinte e sete.", um quadro de três colunas, centenas, dezenas e unidades, com 3 azuis, 5 verdes e 2 amarelas; embaixo, o 127 com o sinal de menos. No "Nas unidades, ela precisa tirar sete, mas só tem duas. E agora?", pausa de 3 s: a coluna das unidades ganha contorno, com as 2 amarelas. No "Quando falta numa casa, troque uma ficha da casa da esquerda por dez fichas menores, e só depois tire.", uma ficha verde sai da coluna das dezenas, vira dez amarelas e cai nas unidades: agora são 4 verdes e 12 amarelas. No "Agora dá: doze menos sete, cinco.", as fichas perdidas saem coluna por coluna, das unidades para a esquerda; ficam 2, 2 e 5, e o numeral 225 aparece. No "E se ela tivesse perdido cento e trinta e oito? Em qual casa seria a troca?", pausa de 3 s: volta ao tapete com as fichas do começo: 3 azuis, 5 verdes e 2 amarelas; Debinha pensa. No "Nas unidades de novo: de duas amarelas não dá para tirar oito.", a coluna das unidades acende com 2 e 8; depois a das dezenas, com 4 e 3. No "Abra e feche as mãos, junto com a Debinha, para mostrar uma ficha de dez virando dez fichas de um.", pausa de 3 s: uma ficha verde pulsa ao lado de dez amarelas, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha tem trezentos e cinquenta e dois pontos num jogo de tabuleiro: três fichas azuis de cem, cinco verdes de dez e duas amarelas de um. [engaging, energetic, conversational voice] Ela caiu na casa do pedágio e perdeu cento e vinte e sete. Numa história de perder, o que sobra é o que tinha menos o que saiu. [curious] Nas unidades, ela precisa tirar sete, mas só tem duas. E agora? [short pause] [engaging, energetic, conversational voice] Quando falta numa casa, troque uma ficha da casa da esquerda por dez fichas menores, e só depois tire. Uma verde vira dez amarelas, e o valor não muda. [confident, clear, unhurried voice] Agora dá: doze menos sete, cinco. Nas dezenas, quatro menos dois, dois. Nas centenas, três menos um, dois. Ficam duzentos e vinte e cinco. [curious] E se ela tivesse perdido cento e trinta e oito? Em qual casa seria a troca? [short pause] [pleased, lively voice] Nas unidades de novo: de duas amarelas não dá para tirar oito. Nas dezenas, depois da troca, quatro menos três dá certinho. [upbeat, encouraging voice] Abra e feche as mãos, junto com a Debinha, para mostrar uma ficha de dez virando dez fichas de um. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A casa vazia, e a soma que confere

**Clipe:** `video-4-ideia-1`

**Na tela:** No "Na rodada seguinte, a Debinha tem trezentos e quatro pontos, sem nenhuma ficha de dez, e perde cento e dezesseis.", o quadro de ordens com 3 azuis, a coluna das dezenas vazia e 4 amarelas; embaixo, o 116. Dedé e Debinha no tapete; Helena à esquerda. No "Nas unidades, de quatro não dá para tirar seis.", a coluna das unidades, com 4 amarelas, ganha contorno. No "Então eu troco uma ficha da casa das dezenas!", o Zappy aparece no canto do quadro, longe das colunas, e fala. No "Olha só, Zappy: a casa das dezenas está vazia. De onde vem a troca?", pausa de 3 s: a coluna das dezenas, vazia, pulsa. No "Vem das centenas.", uma azul vira dez verdes; depois uma verde vira dez amarelas; o quadro fica com 2 azuis, 9 verdes e 14 amarelas. No "Agora tire casa por casa: catorze menos seis, oito; nove menos um, oito; dois menos um, um.", as fichas perdidas saem coluna por coluna; ficam 1, 8 e 8, e o numeral 188 aparece. No "O Dedé confere de outro jeito: some o que sobrou com o que saiu.", lado a lado: a conta de menos da Debinha, 304 − 116 = 188, e a de mais do Dedé, 188 + 116 = 304. No "Agora é a sua vez, com milhares.", fusão para o palco do jogo da aula 4; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Trocar quando falta”, “Tirar por ordem”, “Conferir somando”. No "Quatro mil e seis menos mil setecentos e cinquenta e seis: quanto dá?", pausa de 3 s: visual do jogo: o quadro de ordens com 4 fichas de milhar, as colunas das centenas e das dezenas vazias e 6 fichas de unidade; ao lado, a conta armada 4.006 − 1.756, sem resultado. Nenhuma ficha se mexe.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na rodada seguinte, a Debinha tem trezentos e quatro pontos, sem nenhuma ficha de dez, e perde cento e dezesseis. [engaging, energetic, conversational voice] Nas unidades, de quatro não dá para tirar seis. [interested, animated voice] Então eu troco uma ficha da casa das dezenas! [curious] Olha só, Zappy: a casa das dezenas está vazia. De onde vem a troca? [short pause] [engaging, energetic, conversational voice] Vem das centenas. Uma azul vira dez verdes, e uma dessas verdes vira dez amarelas. A troca passa pela casa vazia. [confident, clear, unhurried voice] Agora tire casa por casa: catorze menos seis, oito; nove menos um, oito; dois menos um, um. Ficam cento e oitenta e oito. [pleased, lively voice] O Dedé confere de outro jeito: some o que sobrou com o que saiu. Se voltar ao começo, a conta está certa. E voltou: trezentos e quatro! [upbeat, encouraging voice] Agora é a sua vez, com milhares. O plano tem três passos: trocar quando falta, tirar por ordem e conferir somando. [curious] Quatro mil e seis menos mil setecentos e cinquenta e seis: quanto dá? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; os outros são casos novos. O vídeo não mostra a resposta de nenhum deles. Todos seguem o plano que o vídeo 2 apresenta, com menos apoio a cada momento. Depois do jogo, o vídeo 3 (“Olho no engano”) mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Comece pelas unidades: 6 − 6. Escreva o resultado embaixo da conta. Rever: “No vídeo: quando falta numa casa, troque uma ficha da casa da esquerda por dez fichas menores, e só depois tire.”
2. **Agora outro caso:** Agora sem ajuda por coluna. Troque no quadro e escreva o resultado. Rever: “No vídeo: some o que sobrou com o que saiu. Se voltar ao começo, a conta está certa.”
3. **Agora crie o seu:** Invente uma história de perder pontos. Toque em cada espaço para escolher. Rever: “No vídeo: numa história de perder, o que sobra é o que tinha menos o que saiu.”

**Verificação da apostila:** Um jogador tinha 5.002 pontos e perdeu 1.734. Com quantos ficou? Referência para quem acompanha: O milhar passa pelas casas vazias: 5.002 vira 4 milhares, 9 centenas, 9 dezenas e 12 unidades. Tirando 1.734, ficam 3.268. Para conferir: 3.268 + 1.734 = 5.002.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no engano: virar a conta da casa

**Clipe:** `video-4-conferir`

**Na tela:** No "O livro do Dedé tem quinhentas e vinte e três páginas, e ele já leu duzentas e sessenta e oito.", Dedé na cama com um livro bem grosso, com o marcador perto do meio; em cima, 523 e 268. Helena à esquerda. No "Nas unidades, três menos oito não dava.", a conta armada 523 − 268; em cada coluna, uma setinha virada de baixo para cima; embaixo aparecem 5, 4 e 3, da direita para a esquerda. No "Faltam trezentas e quarenta e cinco páginas!", Dedé fala e mostra a conta; nada mais se mexe. No "Como você descobre se ele acertou?", pausa de 3 s: nada se mexe. No "Somando de volta.", ao lado, 345 + 268 = 613, com o 613 maior que o livro inteiro, 523. No "Ele tirou o de cima do de baixo.", as setinhas somem; uma dezena vira dez unidades e uma centena vira dez dezenas; embaixo aparecem 5, 5 e 2. No "Explique em voz alta para o Dedé por que não dá para virar a conta de uma casa.", pausa de 3 s: a cena parada na conta certa, com 255 + 268 = 523 ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O livro do Dedé tem quinhentas e vinte e três páginas, e ele já leu duzentas e sessenta e oito. Quantas faltam? [thoughtful] Nas unidades, três menos oito não dava. Então o Dedé virou a conta: oito menos três, cinco. Nas dezenas fez igual: seis menos dois, quatro. E nas centenas, três. [interested, animated voice] Faltam trezentas e quarenta e cinco páginas! [curious] Como você descobre se ele acertou? [short pause] [reassuring, encouraging voice] Somando de volta. Trezentos e quarenta e cinco mais duzentos e sessenta e oito dá seiscentos e treze, e o livro nem tem tudo isso de páginas. [engaging, energetic, conversational voice] Ele tirou o de cima do de baixo. Quando falta, não se vira a conta: se troca. Treze menos oito, cinco. Onze menos seis, cinco. Quatro menos dois, dois. Faltam duzentas e cinquenta e cinco páginas. [upbeat, encouraging voice] Explique em voz alta para o Dedé por que não dá para virar a conta de uma casa. [short pause] Quando terminar, clique em Concluir aula.
```
