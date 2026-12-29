# Aula 16 · Distâncias com triângulos retângulos

**Objetivo observável:** Identificar a hipotenusa (o lado de frente para o ângulo reto), explicar pela figura dos quadrados por que a soma das áreas dos quadrados dos catetos é a área do quadrado da hipotenusa e achar um lado desconhecido tirando os quadrados, e não os lados, conferindo que o cateto é menor que a hipotenusa.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-16.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O varal de luzes

**Clipe:** `video-16-ideia`

**Na tela:** No "Para o festival da escola, a turma vai esticar um varal de luzes do alto de um poste de seis metros até uma estaca no chão, a oito metros do pé do poste.", quadra da escola; um poste de 6 m, a estaca no chão a 8 m do pé do poste e o rolo de fio de luzes; Debinha com a trena, Dedé segurando o rolo. Helena à esquerda. No "É só somar seis e oito: compro catorze metros de fio.", Debinha fala, esticando a trena do pé do poste até a estaca; nada mais se mexe. No "A Debinha registrou o cálculo em três linhas.", a solução da Debinha em linhas numeradas: 1. “Poste: 6 m; chão: 8 m.” 2. “Fio = 6 + 8.” 3. “Fio de 14 m.”; ao lado, o triângulo poste, chão e fio, com o ângulo reto marcado. No "Qual linha não resiste a um teste?", pausa de 3 s: nada se mexe; as três linhas paradas. No "A linha dois.", o fio ganha o rótulo “hipotenusa” e o ângulo reto, entre o poste e o chão, pisca; a linha 2 ganha contorno. No "No triângulo retângulo, vale uma relação entre áreas: a ao quadrado mais b ao quadrado é igual a c ao quadrado.", a² + b² = c²; embaixo de a e b, “catetos: formam o ângulo reto”; embaixo de c, “hipotenusa: de frente para o ângulo reto”; os três quadrados aparecem sobre os lados do triângulo. No "Por que vale?", lado a lado, dois quadrados iguais de lado 6 + 8; no primeiro, quatro cópias do triângulo nos cantos e o quadrado inclinado livre no meio; no segundo, as mesmas quatro cópias em dois retângulos e os quadrados de 6 × 6 e 8 × 8 livres. No "Então trinta e seis mais sessenta e quatro dá cem, e o fio mede dez metros, porque dez vezes dez dá cem.", 36 + 64 = 100 = 10 × 10; a linha 3 da solução vira “Fio de 10 m”. No "O limite: isso só vale com ângulo reto.", Helena de frente; ao lado, um triângulo 4, 5, 6 sem ângulo reto e 16 + 25 = 41 ≠ 36 com um x. No "Aponte no varal qual lado é a hipotenusa e diga por quê.", pausa de 3 s: os dois arranjos parados ao lado do triângulo do varal.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Para o festival da escola, a turma vai esticar um varal de luzes do alto de um poste de seis metros até uma estaca no chão, a oito metros do pé do poste. [confident, clear, unhurried voice] É só somar seis e oito: compro catorze metros de fio. [thoughtful] A Debinha registrou o cálculo em três linhas. [curious] Qual linha não resiste a um teste? [short pause] [reassuring, encouraging voice] A linha dois. A hipotenusa é o lado de frente para o ângulo reto, aqui o fio, e ela é mais curta que os outros dois lados juntos. [confident, clear, unhurried voice] No triângulo retângulo, vale uma relação entre áreas: a ao quadrado mais b ao quadrado é igual a c ao quadrado. O a e o b são os catetos, que formam o ângulo reto; o c é a hipotenusa; e cada quadrado é a área do quadrado construído sobre aquele lado. [interested, animated voice] Por que vale? Num quadrado de lado seis mais oito, quatro cópias do triângulo deixam livre o quadrado da hipotenusa. Rearrumadas, deixam livres os quadrados dos catetos. A área livre é a mesma nos dois arranjos. [pleased, lively voice] Então trinta e seis mais sessenta e quatro dá cem, e o fio mede dez metros, porque dez vezes dez dá cem. [thoughtful] O limite: isso só vale com ângulo reto. Num triângulo de lados quatro, cinco e seis, dezesseis mais vinte e cinco dá quarenta e um, e não trinta e seis. [upbeat, encouraging voice] Aponte no varal qual lado é a hipotenusa e diga por quê. [short pause] É o lado oposto ao ângulo reto, o mais comprido.
```

## Parte 2 · Desenhar e medir ou tirar os quadrados

**Clipe:** `video-16-ideia-1`

**Na tela:** No "O grêmio ganhou uma TV para a sala: cinquenta polegadas de diagonal e quarenta de largura.", sala do grêmio; a caixa da TV com “50 polegadas” e “largura 40”; o armário aberto ao lado. Dedé e Debinha de uniforme. Helena à esquerda. No "O Dedé desenhou a TV em escala no caderno e mediu a altura com a régua: deu mais ou menos trinta.", na metade esquerda, o caderno do Dedé: o retângulo desenhado, a régua na altura e “≈ 30”. No "A Debinha usou os quadrados: a diagonal é a hipotenusa, então o quadrado da altura é o que sobra.", na metade direita, na mesma altura: 2500 − 1600 = 900 = 30 × 30, com o quadrado da diagonal e o da largura desenhados. No "Os dois acharam trinta.", pausa de 3 s: as duas metades paradas, lado a lado. No "O desenho mostra o tamanho e serve para conferir, mas a régua dá um valor aproximado.", embaixo do desenho, “aproximado”; embaixo das contas, “exato, se a hipotenusa for a diagonal”; a diagonal pisca. No "Agora é a sua vez.", fusão para o palco do jogo da aula 16; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar a hipotenusa”, “Tirar os quadrados”, “O outro lado”. No "Um retângulo tem lado oito e diagonal dezessete.", visual do jogo: o retângulo com o lado 8 e a diagonal 17 marcados, o triângulo de baixo com o ângulo reto e o outro lado com um ponto de interrogação. No "Antes de tocar, aposte: o outro lado vai dar mais ou menos que dezessete menos oito, nove?", pausa de 3 s: nenhum lado tocado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio ganhou uma TV para a sala: cinquenta polegadas de diagonal e quarenta de largura. A Debinha quer saber a altura, para ver se cabe no armário. [engaging, energetic, conversational voice] O Dedé desenhou a TV em escala no caderno e mediu a altura com a régua: deu mais ou menos trinta. A Debinha usou os quadrados: a diagonal é a hipotenusa, então o quadrado da altura é o que sobra. Cinquenta vezes cinquenta, dois mil e quinhentos, menos quarenta vezes quarenta, mil e seiscentos, dá novecentos, e trinta vezes trinta é novecentos. [curious] Os dois acharam trinta. O que cada jeito garante? [short pause] [pleased, lively voice] O desenho mostra o tamanho e serve para conferir, mas a régua dá um valor aproximado. A conta da Debinha é exata com quaisquer medidas, com uma condição: saber quem é a hipotenusa. Para achar um cateto, tire os quadrados, e não os lados. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: achar a hipotenusa, tirar os quadrados e encontrar o outro lado. [engaging, energetic, conversational voice] Um retângulo tem lado oito e diagonal dezessete. [curious] Antes de tocar, aposte: o outro lado vai dar mais ou menos que dezessete menos oito, nove? [short pause] [upbeat, encouraging voice] Teste seu palpite nos dois casos.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Um retângulo tem lado 8 e diagonal 17. Qual é o outro lado? Toque primeiro na hipotenusa. Rever: “No vídeo: a hipotenusa é o lado de frente para o ângulo reto.”
2. **Agora outro caso:** Agora lado 20 e diagonal 29. Toque na hipotenusa. Rever: “No vídeo: para achar um cateto, tire os quadrados, e não os lados.”

**Verificação da apostila:** Um retângulo tem um lado 20 e diagonal 52. Qual é o outro lado? Referência para quem acompanha: Outro lado²=(52)²−(20)²=2304; lado=48.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: o maior lado da tirolesa

**Clipe:** `video-16-conferir`

**Na tela:** No "Na viagem de formatura, a turma vai descer de tirolesa.", trilha do parque; a tirolesa com o cabo de 13 m e o desnível de 5 m marcado entre as plataformas; Dedé de capacete na plataforma de saída; Debinha ao lado. Helena à esquerda. No "O Dedé quis saber a distância na horizontal entre as plataformas e escreveu quatro linhas.", a solução do Dedé em linhas numeradas: 1. “Cabo: 13 m; desnível: 5 m.” 2. “13 × 13 = 169 e 5 × 5 = 25.” 3. “Os quadrados dos catetos somam: 169 + 25 = 194.” 4. “Na horizontal: quase 14 m.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe. No "Na linha três.", “14 > 13” com um x ao lado da linha 3; a linha 3 ganha contorno. No "E como saber qual lado é a hipotenusa sem medir nada?", o Zappy aparece perto da plataforma de chegada, longe da solução em linhas, e fala. No "Boa pergunta, Zappy.", o triângulo da tirolesa com o ângulo reto embaixo da plataforma de saída, que pisca; o cabo ganha o rótulo “hipotenusa”. No "Então o quadrado do cabo é a soma dos outros dois, e o que falta se acha tirando: cento e sessenta e nove menos vinte e cinco dá cento e quarenta e quatro.", o quadrado sobre o cabo e o quadrado sobre o desnível; o menor sai de dentro do maior: 169 − 25 = 144. No "O Dedé corrigiu: doze vezes doze dá cento e quarenta e quatro, então são doze metros na horizontal, menos que o cabo, como devia ser.", o Dedé troca a linha 3 por “O cabo é a hipotenusa: 169 − 25 = 144” e a linha 4 por “12 × 12 = 144: 12 m”, com “12 < 13” e visto. No "Refaça em voz alta a conferência que pegou o erro: qual lado tem que ser o maior, e por quê?", pausa de 3 s: a solução corrigida parada, com o cabo marcado como hipotenusa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na viagem de formatura, a turma vai descer de tirolesa. O cabo mede treze metros, e a plataforma de chegada fica cinco metros abaixo da de saída. [engaging, energetic, conversational voice] O Dedé quis saber a distância na horizontal entre as plataformas e escreveu quatro linhas. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha três. Um critério rápido: um cateto é sempre menor que a hipotenusa, e quase catorze passa do cabo de treze. [curious] E como saber qual lado é a hipotenusa sem medir nada? [confident, clear, unhurried voice] Boa pergunta, Zappy. Pelo ângulo reto: o cabo fica de frente para ele, então é a hipotenusa, e não um cateto. Então o quadrado do cabo é a soma dos outros dois, e o que falta se acha tirando: cento e sessenta e nove menos vinte e cinco dá cento e quarenta e quatro. [pleased, lively voice] O Dedé corrigiu: doze vezes doze dá cento e quarenta e quatro, então são doze metros na horizontal, menos que o cabo, como devia ser. [upbeat, encouraging voice] Refaça em voz alta a conferência que pegou o erro: qual lado tem que ser o maior, e por quê? [short pause] A hipotenusa fica em frente ao ângulo reto e supera cada cateto.
```
