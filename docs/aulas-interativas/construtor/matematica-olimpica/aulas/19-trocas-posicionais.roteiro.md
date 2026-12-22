# Aula 19 · Somar e subtrair entendendo as trocas

**Objetivo observável:** Subtrair números de até quatro algarismos trocando uma ficha da casa da esquerda quando falta, inclusive em cadeia, e conferir somando.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Modelos visuais antes da fórmula; registros parciais e exemplos resolvidos. Separar dificuldade de cálculo e de interpretação.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-19.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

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

**Clipe:** `video-19-ideia`

**Na tela:** No "O Dedé e a Debinha estão jogando um jogo de tabuleiro com fichas: a verde vale cem, a azul vale dez e a amarela vale um.", sala; Dedé e Debinha sentados no tapete com um tabuleiro e montinhos de fichas verdes, azuis e amarelas, com 100, 10 e 1 ao lado. Helena à esquerda. No "A Debinha tem três fichas de cem, cinco de dez e duas de um: trezentos e cinquenta e dois.", um quadro de três colunas, centenas, dezenas e unidades, com 3 verdes, 5 azuis e 2 amarelas; embaixo, o 127 que ela precisa pagar. No "Ela começa pelas unidades: precisa pagar sete fichas de um.", a coluna das unidades ganha contorno, com as 2 amarelas. No "Mas eu só tenho duas fichas de um!", Debinha fala, segurando as duas fichas amarelas; nada mais se mexe. No "E agora?", pausa de 3 s: a coluna das unidades pulsa, com as 2 amarelas. No "Ela leva uma ficha de dez ao banco e troca por dez fichas de um.", uma ficha azul sai da coluna das dezenas, vira dez amarelas e cai nas unidades: agora são 4 azuis e 12 amarelas. No "Agora dá: doze menos sete, cinco.", as fichas pagas saem coluna por coluna, das unidades para a esquerda; ficam 2, 2 e 5, e o numeral 225 aparece. No "Então, quando falta numa casa, troque uma ficha da casa da esquerda por dez fichas menores, e só depois tire.", Helena volta; atrás dela, o quadro com o 225. No "Se a Debinha tivesse que pagar cento e trinta e oito, em qual casa ela precisaria trocar?", pausa de 3 s: volta ao tapete com as fichas de antes do pagamento; Debinha pensa. No "Abra e feche as mãos para mostrar uma ficha de dez virando dez fichas de um.", pausa de 3 s: uma ficha azul pulsa ao lado de dez amarelas, paradas.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé e a Debinha estão jogando um jogo de tabuleiro com fichas: a verde vale cem, a azul vale dez e a amarela vale um. [engaging, energetic, conversational voice] A Debinha tem três fichas de cem, cinco de dez e duas de um: trezentos e cinquenta e dois. E ela precisa pagar cento e vinte e sete. Ela começa pelas unidades: precisa pagar sete fichas de um. [thoughtful] Mas eu só tenho duas fichas de um! [curious] E agora? [short pause] [engaging, energetic, conversational voice] Ela leva uma ficha de dez ao banco e troca por dez fichas de um. O valor não muda: só fica em fichas menores. [confident, clear, unhurried voice] Agora dá: doze menos sete, cinco. Nas dezenas, quatro menos dois, dois. Nas centenas, três menos um, dois. Ficam duzentos e vinte e cinco. [engaging, energetic, conversational voice] Então, quando falta numa casa, troque uma ficha da casa da esquerda por dez fichas menores, e só depois tire. [curious] Se a Debinha tivesse que pagar cento e trinta e oito, em qual casa ela precisaria trocar? [short pause] [upbeat, encouraging voice] Abra e feche as mãos para mostrar uma ficha de dez virando dez fichas de um. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Trocar em cadeia e conferir somando

**Clipe:** `video-19-aplicar`

**Na tela:** No "Na rodada seguinte, a Debinha tem três fichas de cem e quatro de um, e nenhuma de dez: trezentos e quatro.", o quadro de ordens com 3 verdes, a coluna das dezenas vazia e 4 amarelas; embaixo, o 116 que ela precisa pagar. Dedé e Debinha no tapete; Helena à esquerda. No "Nas unidades, quatro não dá para tirar seis.", a coluna das unidades, com 4 amarelas, ganha contorno. No "Então eu troco uma ficha da casa das dezenas!", o Zappy aparece no canto do quadro, longe das colunas, e fala. No "De onde vem a troca?", pausa de 3 s: a coluna das dezenas, vazia, pulsa. No "Vem da casa das centenas.", uma verde vira dez azuis; depois uma azul vira dez amarelas; o quadro fica com 2 verdes, 9 azuis e 14 amarelas. No "Agora tire casa por casa: catorze menos seis, oito; nove menos um, oito; dois menos um, um.", as fichas pagas saem coluna por coluna; ficam 1, 8 e 8, e o numeral 188 aparece. No "O Dedé, o banqueiro, conferiu de outro jeito: somou o que ficou com o que foi pago, e deu trezentos e quatro, exatamente o que ela tinha.", lado a lado: a conta de menos da Debinha e a conta de mais do Dedé, com 304 nas duas pontas. No "Se a soma volta ao começo, a conta de menos está certa, porque tirar e somar se desfazem.", volta ao tapete: Dedé e Debinha batem as mãos. No "Agora é a sua vez, com números maiores.", fusão para o palco do jogo da aula 19; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Trocar quando falta”, “Tirar por ordem”, “Conferir somando”. No "A conta é quatro mil e seis menos mil setecentos e cinquenta e seis.", visual do jogo: o quadro de ordens com 4 fichas de milhar, as colunas das centenas e das dezenas vazias e 6 fichas de unidade; ao lado, a conta armada 4006 − 1756, sem resultado. No "Quanto dá, e como você confere?", pausa de 3 s: nenhuma ficha se mexe.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na rodada seguinte, a Debinha tem três fichas de cem e quatro de um, e nenhuma de dez: trezentos e quatro. Ela precisa pagar cento e dezesseis. [engaging, energetic, conversational voice] Nas unidades, quatro não dá para tirar seis. [interested, animated voice] Então eu troco uma ficha da casa das dezenas! [curious] Olha só, Zappy: a casa das dezenas está vazia. De onde vem a troca? [short pause] [engaging, energetic, conversational voice] Vem da casa das centenas. Uma ficha de cem vira dez de dez, e uma dessas fichas de dez vira dez de um. É uma troca em cadeia, sempre da esquerda para a direita. [confident, clear, unhurried voice] Agora tire casa por casa: catorze menos seis, oito; nove menos um, oito; dois menos um, um. Ficam cento e oitenta e oito. [engaging, energetic, conversational voice] O Dedé, o banqueiro, conferiu de outro jeito: somou o que ficou com o que foi pago, e deu trezentos e quatro, exatamente o que ela tinha. [pleased, lively voice] Se a soma volta ao começo, a conta de menos está certa, porque tirar e somar se desfazem. [upbeat, encouraging voice] Agora é a sua vez, com números maiores. O plano tem três passos: trocar quando falta, tirar por ordem e conferir somando. [engaging, energetic, conversational voice] A conta é quatro mil e seis menos mil setecentos e cinquenta e seis. [curious] Quanto dá, e como você confere? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta; o momento 1 traz um registro parcial para completar, e o momento 2 tem uma etapa de apoio a menos.

1. **Como no vídeo:** Comece pelas unidades: 6 − 6. Escreva o resultado embaixo da conta. Rever: “No vídeo: quando falta numa casa, troque uma ficha da casa da esquerda por dez fichas menores, e só depois tire.”
2. **Agora outro caso:** Agora 3005 − 1248, sem ajuda por coluna. Troque no quadro e escreva o resultado. Rever: “No vídeo: é uma troca em cadeia, sempre da esquerda para a direita. Se a soma volta ao começo, a conta de menos está certa.”

**Verificação da apostila:** Calcule 4006−1756 e confira pela operação inversa. Referência para quem acompanha: Reagrupe pelas ordens e subtraia. O resultado é 2250; somando o que foi retirado, reconstrói 4006.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
