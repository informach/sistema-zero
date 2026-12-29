# Aula 36 · Somar e subtrair entendendo as trocas

**Objetivo observável:** Subtrair pelo quadro de ordens trocando uma ficha por dez da ordem vizinha quando falta, inclusive em cadeia sobre zeros, e conferir somando o resultado com o que foi tirado.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-36.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A troca que desce em cadeia

**Clipe:** `video-36-ideia`

**Na tela:** No "O grêmio tinha cinco mil e três reais no caixa e pagou mil oitocentos e quarenta e sete pelo som da festa.", sala do grêmio; no caderno do caixa: saldo 5003, som da festa 1847. Debinha com o lápis, Dedé conferindo; Helena à esquerda. No "Ela escreveu em linhas: nas unidades, três menos sete não dá, então sete menos três, quatro.", quadro de investigação, área Hipótese: a solução da Debinha em linhas numeradas: 1. Unidades: 7 − 3 = 4. 2. Dezenas: 4 − 0 = 4. 3. Centenas: 8 − 0 = 8. 4. Milhares: 5 − 1 = 4. Resposta: 4844. No "O critério: o resultado mais o que foi tirado tem de voltar ao número de cima.", pausa de 3 s: nada se mexe; embaixo das linhas, 4844 + 1847 = ? com um espaço vazio. No "Dá seis mil seiscentos e noventa e um, não cinco mil e três.", o espaço vira 6691 ≠ 5003 em laranja; a linha 1 fica riscada. No "E se a vizinha da esquerda também estiver vazia?", o Zappy aparece no canto do caderno do caixa, longe das linhas, e fala; Helena e a dupla olham para ele. No "O Dedé montou o quadro.", área Teste: o quadro de ordens M C D U com 5, 0, 0 e 3 fichas; uma ficha do milhar desce e vira 10 centenas, depois 1 centena vira 10 dezenas, depois 1 dezena vira 10 unidades; fica 4, 9, 9, 13. No "A troca não muda o valor: cinco mil e três é quatro mil, mais nove centenas, mais nove dezenas, mais treze.", embaixo: 5003 = 4 × 1000 + 9 × 100 + 9 × 10 + 13, com a legenda “o mesmo valor, outras fichas”; depois 13 − 7, 9 − 4, 9 − 8, 4 − 1, e o resultado 3156. No "Confira em voz alta: três mil cento e cinquenta e seis mais mil oitocentos e quarenta e sete volta a cinco mil e três?", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio tinha cinco mil e três reais no caixa e pagou mil oitocentos e quarenta e sete pelo som da festa. A Debinha fez a conta de cabeça, coluna por coluna. [engaging, energetic, conversational voice] Ela escreveu em linhas: nas unidades, três menos sete não dá, então sete menos três, quatro. Depois quatro, oito e quatro. Resposta: quatro mil oitocentos e quarenta e quatro. [curious] O critério: o resultado mais o que foi tirado tem de voltar ao número de cima. Volta? [short pause] [reassuring, encouraging voice] Dá seis mil seiscentos e noventa e um, não cinco mil e três. O erro começou na linha um: tirar o menor do maior troca a conta. Quando falta, a ordem pede uma ficha à vizinha da esquerda. [curious] E se a vizinha da esquerda também estiver vazia? [confident, clear, unhurried voice] Boa pergunta, Zappy! O Dedé montou o quadro. Nas dezenas e nas centenas não há nada, então a troca começa no milhar: um milhar vira dez centenas, uma centena vira dez dezenas, uma dezena vira dez unidades. Com zeros no meio, a troca desce em cadeia, uma ordem por vez. [thoughtful] A troca não muda o valor: cinco mil e três é quatro mil, mais nove centenas, mais nove dezenas, mais treze. Agora cada ordem tira a sua: seis, um, cinco e três, três mil cento e cinquenta e seis. [upbeat, encouraging voice] Confira em voz alta: três mil cento e cinquenta e seis mais mil oitocentos e quarenta e sete volta a cinco mil e três? [short pause] Sim. Somar o pagamento ao saldo recupera o caixa inicial.
```

## Parte 2 · Trocar ou deslocar

**Clipe:** `video-36-aplicar`

**Na tela:** No "Na aula, a conta do quadro era oito mil e dois menos três mil quinhentos e setenta e cinco.", sala do 9º ano; no quadro branco, 8002 − 3575 armada. Dedé e Debinha de uniforme nas carteiras; Helena à esquerda. No "O Dedé fez as trocas em cadeia: sete milhares, nove centenas, nove dezenas e doze unidades.", metade esquerda: o quadro de ordens com 8, 0, 0, 2 virando 7, 9, 9, 12; embaixo, 12 − 5, 9 − 7, 9 − 5, 7 − 3 e o resultado 4427. No "A Debinha tirou três dos dois números: sete mil novecentos e noventa e nove menos três mil quinhentos e setenta e dois.", metade direita, mesma altura: numa reta, 3575 e 8002 deslizam juntos três casas para a esquerda até 3572 e 7999, com a mesma distância entre eles; embaixo, a − b = (a − 3) − (b − 3) e 7999 − 3572 = 4427. No "O que cada estratégia mostra que a outra não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "O deslocamento da Debinha mostra que a diferença é uma distância e é rápido quando aparece um número bom para tirar.", embaixo da Debinha, o rótulo “Rápido com um número bom”; embaixo do Dedé, “Vale sempre”; nas duas metades, 4427 + 3575 = 8002 acende. No "Agora é a sua vez.", fusão para o palco do jogo da aula 36; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Trocar quando falta”, “Tirar por ordem”, “Conferir somando”. No "A conta é seis mil e quatro menos dois mil setecentos e trinta e oito.", visual do jogo: o quadro de ordens com 6, 0, 0 e 4 fichas e, embaixo, a conta armada 6004 − 2738 com as lacunas vazias. No "Faça a sua aposta: o resultado dá menos de três mil, entre três mil e três mil e quinhentos, ou mais de três mil e quinhentos?", pausa de 3 s: nenhuma ficha se mexe.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na aula, a conta do quadro era oito mil e dois menos três mil quinhentos e setenta e cinco. [engaging, energetic, conversational voice] O Dedé fez as trocas em cadeia: sete milhares, nove centenas, nove dezenas e doze unidades. Depois tirou por ordem: quatro mil quatrocentos e vinte e sete. [confident, clear, unhurried voice] A Debinha tirou três dos dois números: sete mil novecentos e noventa e nove menos três mil quinhentos e setenta e dois. A diferença não muda, e nenhuma troca é precisa. [curious] Os dois chegaram ao mesmo. O que cada estratégia mostra que a outra não mostra? [short pause] [pleased, lively voice] O deslocamento da Debinha mostra que a diferença é uma distância e é rápido quando aparece um número bom para tirar. As trocas do Dedé valem para qualquer conta e mostram o valor de cada ordem. E os dois conferem do mesmo jeito: some o resultado com o que foi tirado; tem de voltar ao número de cima. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, trocar quando falta; depois, tirar por ordem; e, por fim, conferir somando. [engaging, energetic, conversational voice] A conta é seis mil e quatro menos dois mil setecentos e trinta e oito. [curious] Faça a sua aposta: o resultado dá menos de três mil, entre três mil e três mil e quinhentos, ou mais de três mil e quinhentos? [short pause] [upbeat, encouraging voice] Compare sua previsão com o resultado.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** Calcule 6004 − 2738 no quadro, das unidades para a esquerda. Quando faltar, troque. Rever: “No vídeo: com zeros no meio, a troca desce em cadeia, uma ordem por vez.”
2. **Agora outro caso:** Agora 9001 − 4386, sem ajuda por coluna. Troque no quadro e escreva o resultado. Rever: “No vídeo: some o resultado com o que foi tirado; tem de voltar ao número de cima.”

**Verificação da apostila:** Calcule 4006−1756 e confira pela operação inversa. Referência para quem acompanha: Reagrupe pelas ordens e subtraia. O resultado é 2250; somando o que foi retirado, reconstrói 4006.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
