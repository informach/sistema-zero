# Aula 37 · Multiplicação pela decomposição dos fatores

**Objetivo observável:** Multiplicar dois números de dois algarismos cortando cada fator em dezenas e unidades, achar as quatro áreas de (a + b)(c + d) e somá-las, e explicar por que a dezena do segundo fator multiplica o primeiro fator inteiro.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-37.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Os dois pedaços que sumiram

**Clipe:** `video-37-ideia`

**Na tela:** No "O Dedé está montando no Estúdio o mapa de um jogo: quarenta e três blocos de largura por doze de altura.", quarto do Dedé; no monitor, o mapa de blocos com as medidas 43 e 12 nas bordas. Dedé à escrivaninha, Debinha ao lado; Helena à esquerda. No "Ele escreveu em linhas: quarenta e três é quarenta mais três, doze é dez mais dois; quarenta vezes dez, quatrocentos, e três vezes dois, seis; total, quatrocentos e seis.", quadro de investigação, área Hipótese: a solução do Dedé em linhas numeradas: 1. 43 = 40 + 3 e 12 = 10 + 2. 2. 40 × 10 = 400 e 3 × 2 = 6. 3. 400 + 6 = 406. No "Confira por uma estimativa: quarenta e três vezes doze é mais que quarenta vezes doze.", pausa de 3 s: nada se mexe; ao lado, 40 × 12 = 480 com um sinal de maior. No "Quarenta vezes doze já dá quatrocentos e oitenta, então quatrocentos e seis é pouco.", o retângulo do mapa cortado em 40 | 3 e 10 | 2: só os cantos 40 × 10 e 3 × 2 estão pintados; os dois pedaços do meio piscam em laranja; a linha 2 fica riscada. No "A Debinha pintou os quatro: quatrocentos, oitenta, trinta e seis.", área Teste: os quatro pedaços com as áreas 400, 80, 30 e 6, somando 516; embaixo, (a + b)(c + d) = ac + ad + bc + bd, com cada termo ligado ao seu pedaço por uma linha. No "E se o mapa fosse quadrado, tipo treze por treze?", o Zappy aparece no canto do monitor, longe dos quatro pedaços, e fala; Helena e a dupla olham para ele. No "Boa pergunta, Zappy!", um quadrado de 10 + 3 por 10 + 3: os pedaços 100, 30, 30 e 9; os dois de 30 ganham a mesma cor; embaixo, (a + b)² = a² + 2ab + b². No "Explique em voz alta, para o Dedé, de onde vêm os dois pedaços que faltaram.", pausa de 3 s: volta ao quadro de investigação completo, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé está montando no Estúdio o mapa de um jogo: quarenta e três blocos de largura por doze de altura. Quantos blocos ao todo? [engaging, energetic, conversational voice] Ele escreveu em linhas: quarenta e três é quarenta mais três, doze é dez mais dois; quarenta vezes dez, quatrocentos, e três vezes dois, seis; total, quatrocentos e seis. [curious] Confira por uma estimativa: quarenta e três vezes doze é mais que quarenta vezes doze. Qual linha não passa? [short pause] [reassuring, encouraging voice] Quarenta vezes doze já dá quatrocentos e oitenta, então quatrocentos e seis é pouco. A linha dois esqueceu dois pedaços do mapa. [confident, clear, unhurried voice] A Debinha pintou os quatro: quatrocentos, oitenta, trinta e seis. Cada parte de um lado multiplica cada parte do outro lado. Em letras: a mais b, vezes c mais d, é a vezes c, mais a vezes d, mais b vezes c, mais b vezes d. O a e o b são as partes de um fator, o c e o d as do outro, e cada produto é a área de um pedaço. [curious] E se o mapa fosse quadrado, tipo treze por treze? [thoughtful] Boa pergunta, Zappy! Quando os dois fatores são iguais, os dois pedaços do meio ficam iguais: treze vezes treze é cem, mais trinta, mais trinta, mais nove. É o começo dos produtos notáveis. [upbeat, encouraging voice] Explique em voz alta, para o Dedé, de onde vêm os dois pedaços que faltaram. [short pause] Cada parte de um lado multiplica as duas partes do outro.
```

## Parte 2 · A conta armada e as quatro áreas

**Clipe:** `video-37-aplicar`

**Na tela:** No "Na aula, a conta era quarenta e cinco vezes trinta e dois.", sala do 9º ano; no quadro branco, 45 × 32. Dedé e Debinha de uniforme nas carteiras; Helena à esquerda. No "O Dedé armou a conta: quarenta e cinco vezes dois, noventa.", metade esquerda: a conta armada 45 × 32; a primeira linha 90; a segunda linha 1350, com o 0 da dezena escrito em outra cor; a soma 1440. No "A Debinha desenhou o retângulo de quarenta mais cinco por trinta mais dois e somou as quatro áreas: mil e duzentos, cento e cinquenta, oitenta e dez.", metade direita, mesma altura: o retângulo cortado em 40 | 5 e 30 | 2, com as áreas 1200, 150, 80 e 10; a soma 1440. No "O que cada estratégia mostra que a outra não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A conta do Dedé é compacta, e cada linha dela junta dois pedaços do retângulo.", uma chave liga a linha 90 aos pedaços 80 e 10, e a linha 1350 aos pedaços 1200 e 150; embaixo do Dedé, “Compacta”; embaixo da Debinha, “Mostra as partes e vira álgebra”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 37; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Cortar os lados”, “Quatro áreas”, “Somar”. No "O retângulo mede trinta e dois por catorze, sobre uma malha.", visual do jogo: o retângulo 32 × 14 com a malha fraca e os botões de corte de cada lado, ainda sem toque. No "Faça a sua aposta: trinta e dois vezes catorze passa de quatrocentos e cinquenta?", pausa de 3 s: nenhum corte aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na aula, a conta era quarenta e cinco vezes trinta e dois. [engaging, energetic, conversational voice] O Dedé armou a conta: quarenta e cinco vezes dois, noventa. Na linha de baixo, o três é de três dezenas, então ele fez quarenta e cinco vezes trinta, mil trezentos e cinquenta. Somou: mil quatrocentos e quarenta. [confident, clear, unhurried voice] A Debinha desenhou o retângulo de quarenta mais cinco por trinta mais dois e somou as quatro áreas: mil e duzentos, cento e cinquenta, oitenta e dez. [curious] Os dois chegaram ao mesmo produto. O que cada estratégia mostra que a outra não mostra? [short pause] [pleased, lively voice] A conta do Dedé é compacta, e cada linha dela junta dois pedaços do retângulo. A dezena do segundo fator vale dez vezes o algarismo e multiplica o primeiro fator inteiro: sem o zero da dezena, a conta erra muito. O retângulo da Debinha mostra os quatro pedaços e vira álgebra: serve também para a mais b, vezes c mais d. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, cortar os lados; depois, as quatro áreas; e, por fim, somar. [engaging, energetic, conversational voice] O retângulo mede trinta e dois por catorze, sobre uma malha. [curious] Faça a sua aposta: trinta e dois vezes catorze passa de quatrocentos e cinquenta? [short pause] [upbeat, encouraging voice] Teste seu palpite nos dois casos.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões.

1. **Como no vídeo:** O retângulo mede 32 por 14. Corte cada lado em dezenas e unidades. Rever: “No vídeo: cada parte de um lado multiplica cada parte do outro lado.”
2. **Agora outro caso:** Agora 37 por 22, sem nenhuma área pronta. Corte os lados. Rever: “No vídeo: a dezena do segundo fator vale dez vezes o algarismo e multiplica o primeiro fator inteiro.”

**Verificação da apostila:** Um retângulo mede 26 por 15. Divida os dois lados em dezenas e unidades. Qual é a soma das quatro áreas? Referência para quem acompanha: As parcelas são 200, 100, 60 e 30; a soma é 390.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
