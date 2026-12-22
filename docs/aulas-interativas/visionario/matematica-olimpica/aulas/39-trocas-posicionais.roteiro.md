# Aula 39 · Somar e subtrair entendendo as trocas

**Objetivo observável:** Subtrair números de quatro algarismos trocando uma unidade de uma ordem por dez da ordem de baixo, explicar a troca pela escrita posicional com potências de dez, inclusive quando a troca desce por um zero, e conferir somando.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-39.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A troca muda a escrita, não o número

**Clipe:** `video-39-ideia`

**Na tela:** No "No grêmio, a Debinha cuida da planilha da formatura: o caixa tem oito mil e quatro reais, e o aluguel do salão custa três mil quinhentos e sessenta e nove.", sala do Ensino Médio; no projetor, a planilha com “caixa: 8 004” e “salão: 3 569”. Debinha ao notebook, Dedé de pé. Helena à esquerda. No "O Dedé escreveu o número pelas ordens: oito mil e quatro é oito vezes mil, mais zero vezes cem, mais zero vezes dez, mais quatro.", quadro de ordens M C D U com 8, 0, 0, 4; embaixo: 8 004 = 8·10³ + 0·10² + 0·10 + 4 e N = d₃·10³ + d₂·10² + d₁·10 + d₀; a legenda: dᵢ = algarismo de 0 a 9; 10ⁱ = o valor da posição. No "Nas unidades, quatro menos nove não dá, e as dezenas e as centenas estão vazias.", pausa de 3 s: a conta 8 004 − 3 569 armada; a coluna das unidades pulsa; as dezenas e as centenas com 0. No "Do milhar.", uma ficha do milhar vira 10 centenas, uma centena vira 10 dezenas, uma dezena vira 10 unidades; embaixo: 8·10³ + 4 = 7·10³ + 9·10² + 9·10 + 14. No "Agora cada ordem tem o bastante: catorze menos nove, nove menos seis, nove menos cinco e sete menos três.", as quatro colunas se resolvem uma de cada vez: 5, 3, 4, 4; o resultado 4 435 aparece embaixo. No "No quadro de fronteira, a Debinha testou: se o número de cima termina em zero, a conta sempre pede troca nas unidades.", quadro de fronteira. Afirmação: “Zero em cima nas unidades pede troca.” Casos: 8 000 − 3 569 (confirma); 8 000 − 3 560 (derruba, com contorno laranja); 8 004 − 3 569 (nem testa). Condição: “o de baixo não termina em 0”. No "Explique em voz alta, para a Debinha, por que trocar um milhar por dez centenas não muda o caixa.", pausa de 3 s: volta à sala com o quadro de ordens e o quadro de fronteira completos, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No grêmio, a Debinha cuida da planilha da formatura: o caixa tem oito mil e quatro reais, e o aluguel do salão custa três mil quinhentos e sessenta e nove. [confident, clear, unhurried voice] O Dedé escreveu o número pelas ordens: oito mil e quatro é oito vezes mil, mais zero vezes cem, mais zero vezes dez, mais quatro. Em geral, cada algarismo vale ele vezes a potência de dez da sua posição. [curious] Nas unidades, quatro menos nove não dá, e as dezenas e as centenas estão vazias. De onde vem a troca? [short pause] [thoughtful] Do milhar. Como mil é dez vezes cem, trocar um milhar por dez centenas escreve o mesmo número de outro jeito. Depois uma centena vira dez dezenas, e uma dezena vira dez unidades. A troca desce em cadeia, uma ordem por vez, até as unidades, e o valor nunca muda. [pleased, lively voice] Agora cada ordem tem o bastante: catorze menos nove, nove menos seis, nove menos cinco e sete menos três. Sobram quatro mil quatrocentos e trinta e cinco reais. Vale para quaisquer números com o de cima maior: a troca muda a escrita, não o número. [thoughtful] No quadro de fronteira, a Debinha testou: se o número de cima termina em zero, a conta sempre pede troca nas unidades. Oito mil menos três mil quinhentos e sessenta e nove confirma. Oito mil menos três mil quinhentos e sessenta derruba: zero menos zero não pede nada. A condição que salva é o de baixo não terminar em zero. [upbeat, encouraging voice] Explique em voz alta, para a Debinha, por que trocar um milhar por dez centenas não muda o caixa. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Trocar em cadeia ou andar os dois juntos

**Clipe:** `video-39-aplicar`

**Na tela:** No "Para a OBMEP, o Dedé e a Debinha treinam contas sem calculadora.", bancada de projeto; dois cadernos abertos e a conta 6 000 − 1 837 escrita no quadro branco. Helena à esquerda. No "A Debinha armou a conta e trocou em cadeia: um milhar em dez centenas, uma centena em dez dezenas, uma dezena em dez unidades.", metade esquerda: 6 000 − 1 837 armada, com as trocas em cadeia marcadas nas três ordens vazias. No "O Dedé tirou um dos dois números: cinco mil novecentos e noventa e nove menos mil oitocentos e trinta e seis, sem nenhuma troca.", metade direita, a mesma conta de partida: 5 999 − 1 836, sem trocas; embaixo: a − b = (a − k) − (b − k), e uma reta numérica com os dois pontos andando 1 para trás, a distância igual; a legenda: a, b = os números; k = o quanto os dois andam. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "As trocas da Debinha mostram o valor de cada posição e servem para qualquer conta.", embaixo da Debinha, o rótulo “Mostra o valor de cada posição”; embaixo do Dedé, “Mostra a distância”; no centro, a seta da conferência: resultado + b = a. No "Agora é a sua vez.", fusão para o palco do jogo da aula 39; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Trocar quando falta”, “Tirar por ordem”, “Conferir somando”. No "No quadro, sete mil e cinquenta menos dois mil trezentos e oitenta e seis.", visual do jogo: o quadro de ordens com as fichas de 7 050 e, embaixo, a conta armada 7 050 − 2 386. No "Faça a sua aposta: quantas trocas o quadro vai precisar, uma, duas ou três?", pausa de 3 s: nenhuma ficha se move.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para a OBMEP, o Dedé e a Debinha treinam contas sem calculadora. A próxima é seis mil menos mil oitocentos e trinta e sete. [engaging, energetic, conversational voice] A Debinha armou a conta e trocou em cadeia: um milhar em dez centenas, uma centena em dez dezenas, uma dezena em dez unidades. [confident, clear, unhurried voice] O Dedé tirou um dos dois números: cinco mil novecentos e noventa e nove menos mil oitocentos e trinta e seis, sem nenhuma troca. Em geral, a menos b é igual a a menos k, menos b menos k, para qualquer k: a distância não muda quando os dois andam juntos. [curious] Os dois chegaram ao mesmo resultado. O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] As trocas da Debinha mostram o valor de cada posição e servem para qualquer conta. A ideia do Dedé mostra a diferença como distância e vale para quaisquer números, mas só poupa trabalho quando o de cima é redondo. Nos dois, a conferência é a mesma: o resultado mais o que foi tirado tem de voltar ao número de cima. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, trocar quando falta; depois, tirar por ordem; e, por fim, conferir somando. [engaging, energetic, conversational voice] No quadro, sete mil e cinquenta menos dois mil trezentos e oitenta e seis. [curious] Faça a sua aposta: quantas trocas o quadro vai precisar, uma, duas ou três? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** Calcule 7050 − 2386 no quadro, das unidades para a esquerda. Quando faltar, troque. Rever: “No vídeo: a troca desce em cadeia, uma ordem por vez, até as unidades, e o valor nunca muda.”
2. **Agora outro caso:** Agora 5103 − 2648, sem ajuda por coluna. Troque no quadro e escreva o resultado. Rever: “No vídeo: o resultado mais o que foi tirado tem de voltar ao número de cima.”

**Verificação da apostila:** Calcule 4006−1756 e confira pela operação inversa. Referência para quem acompanha: Reagrupe pelas ordens e subtraia. O resultado é 2250; somando o que foi retirado, reconstrói 4006.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
