# Aula 31 · Lados, cantos e decomposições de polígonos

**Objetivo observável:** Decompor um polígono convexo em triângulos traçando as diagonais de um só canto, explicar por que são n − 2 triângulos e calcular a soma dos ângulos, prevendo quanto ela muda quando o número de lados muda.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-31.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Triângulos que não se sobrepõem

**Clipe:** `video-31-ideia`

**Na tela:** No "Na robótica, o Dedé e a Debinha programam um robô que desenha polígonos, e o programa precisa saber quanto somam os ângulos de dentro.", laboratório de ideias; o robô de desenho sobre uma folha grande com um pentágono traçado; Dedé ao notebook, Debinha ao lado da folha. Helena à esquerda. No "Ele escreveu a solução em linhas para o quadrado.", quadro de investigação; na área Hipótese, um quadrado com quatro triângulos até o centro. Ao lado, a solução do Dedé em linhas numeradas: 1. Quadrado: 4 lados. 2. Do centro saem 4 triângulos. 3. 4 × 180 = 720. 4. O quadrado soma 720°. No "Um quadrado tem quatro ângulos retos.", pausa de 3 s: nada se mexe; ao lado das linhas, o quadrado com os quatro cantos marcados com o símbolo de ângulo reto. No "Quatro ângulos retos somam trezentos e sessenta.", na linha 3, os quatro ângulos do centro ganham contorno laranja e se juntam num círculo marcado 360°; a linha 3 fica riscada. No "A Debinha propôs outro corte, ligando um canto só aos cantos que não são vizinhos.", área Teste: um hexágono com o canto de cima amarelo; três diagonais saem dele, uma de cada vez, e quatro triângulos se pintam, numerados. No "Agora todo ângulo de triângulo é um pedaço de um ângulo do polígono.", embaixo do hexágono: (n − 2) × 180°; sob cada símbolo, a legenda: n = lados; n − 2 = triângulos; 180° = soma de um triângulo. No hexágono: (6 − 2) × 180° = 720°. No "E se um canto do polígono apontar para dentro?", o Zappy aparece no canto da folha, longe do hexágono e da fórmula, e fala; Helena e a dupla olham para ele. No "Boa pergunta, Zappy!", ao lado, um polígono com um canto para dentro e uma diagonal tracejada que sai dele, em vermelho; embaixo, “÷ n só se for regular”. No "Explique em voz alta, com o pentágono, por que n menos dois conta os triângulos.", pausa de 3 s: volta ao quadro de investigação completo, parado, com um pentágono vazio e o canto amarelo ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na robótica, o Dedé e a Debinha programam um robô que desenha polígonos, e o programa precisa saber quanto somam os ângulos de dentro. [engaging, energetic, conversational voice] A hipótese do Dedé: ligar cada canto ao centro, contar os triângulos e somar cento e oitenta para cada um. Ele escreveu a solução em linhas para o quadrado. [curious] Um quadrado tem quatro ângulos retos. Qual linha não passa nesse teste? [short pause] [reassuring, encouraging voice] Quatro ângulos retos somam trezentos e sessenta. A linha três soma também os ângulos em volta do centro, que não são ângulos do quadrado: sobrou uma volta inteira. [engaging, energetic, conversational voice] A Debinha propôs outro corte, ligando um canto só aos cantos que não são vizinhos. De um canto, as diagonais cortam o polígono em triângulos que não se sobrepõem. [thoughtful] Agora todo ângulo de triângulo é um pedaço de um ângulo do polígono. Em geral, a soma é n menos dois, vezes cento e oitenta graus: n é o número de lados, n menos dois conta os triângulos, porque os dois lados do canto amarelo não ganham triângulo próprio, e cento e oitenta é a soma de cada triângulo. [curious] E se um canto do polígono apontar para dentro? [thoughtful] Boa pergunta, Zappy! Aí uma diagonal pode sair da figura: o corte por um canto vale para polígonos convexos. E dividir a soma pelo número de lados só dá cada ângulo quando todos são iguais. [upbeat, encouraging voice] Explique em voz alta, com o pentágono, por que n menos dois conta os triângulos. [short pause] Duas diagonais do mesmo vértice formam três triângulos.
```

## Parte 2 · Um lado a mais

**Clipe:** `video-31-aplicar`

**Na tela:** No "O robô já sabe o hexágono, com setecentos e vinte graus.", laboratório; na folha, o hexágono pronto com 720° escrito; ao lado, um heptágono ainda sem diagonais. Dedé e Debinha à bancada; Helena à esquerda. No "O Dedé traçou as diagonais do heptágono e contou de novo: cinco triângulos, novecentos graus.", metade esquerda: o heptágono com 4 diagonais e 5 triângulos numerados; embaixo, 5 × 180 = 900°. No "Não vou traçar tudo de novo: eu parto do hexágono.", Debinha fala, ao lado do hexágono pronto; nada mais se mexe. No "Um lado a mais é um triângulo a mais, e cada triângulo soma cento e oitenta graus.", metade direita, mesma altura: o hexágono e um triângulo novo encostado num lado, que vira heptágono; embaixo, 720 + 180 = 900°. No "O que cada estratégia mostra que a outra não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "O desenho do Dedé mostra os triângulos de verdade, mas pede tudo de novo a cada polígono.", embaixo do Dedé, o rótulo “Mostra os triângulos”; embaixo da Debinha, “Mostra a mudança”; uma tabela pequena: 5 lados 540°, 6 lados 720°, 7 lados 900°, com setas +180 entre as linhas. No "Agora é a sua vez.", fusão para o palco do jogo da aula 31; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Diagonais de um canto”, “Contar triângulos”, “180 cada”. No "O polígono tem catorze lados, e o canto amarelo está no alto.", visual do jogo: o polígono de 14 lados com os cantos marcados e o canto de cima amarelo; nenhuma diagonal. No "Antes de traçar, faça a sua aposta: a soma dos ângulos do polígono de catorze lados passa de dois mil graus?", pausa de 3 s: nenhuma diagonal aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O robô já sabe o hexágono, com setecentos e vinte graus. Agora ele vai desenhar um heptágono, de sete lados. [engaging, energetic, conversational voice] O Dedé traçou as diagonais do heptágono e contou de novo: cinco triângulos, novecentos graus. [confident, clear, unhurried voice] Não vou traçar tudo de novo: eu parto do hexágono. [engaging, energetic, conversational voice] Um lado a mais é um triângulo a mais, e cada triângulo soma cento e oitenta graus. [curious] Os dois chegaram a novecentos. O que cada estratégia mostra que a outra não mostra? [short pause] [pleased, lively voice] O desenho do Dedé mostra os triângulos de verdade, mas pede tudo de novo a cada polígono. A ideia da Debinha mostra o que muda de um polígono para outro, e serve também para lados a menos: cada lado a menos é um triângulo a menos. É o que n menos dois, vezes cento e oitenta, já diz. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, as diagonais de um canto; depois, contar os triângulos; e, por fim, cento e oitenta para cada um. [engaging, energetic, conversational voice] O polígono tem catorze lados, e o canto amarelo está no alto. [curious] Antes de traçar, faça a sua aposta: a soma dos ângulos do polígono de catorze lados passa de dois mil graus? [short pause] [upbeat, encouraging voice] Teste seu palpite nos dois casos.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** Qual é a soma dos ângulos de um polígono de 14 lados? Do canto amarelo, trace as diagonais. Rever: “No vídeo: de um canto, as diagonais cortam o polígono em triângulos que não se sobrepõem.”
2. **Agora outro caso:** Agora 13 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos. Rever: “No vídeo: um lado a mais é um triângulo a mais, e cada triângulo soma cento e oitenta graus.”

**Verificação da apostila:** Qual é a soma dos ângulos internos de um polígono convexo com 9 lados? Referência para quem acompanha: São 7 triângulos de 180°: 1260°.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
