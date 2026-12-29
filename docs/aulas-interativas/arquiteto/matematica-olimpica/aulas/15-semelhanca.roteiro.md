# Aula 15 · Mesma forma, medidas que mudam por fatores

**Objetivo observável:** Reconhecer figuras semelhantes ligando cada lado ao correspondente pela mesma razão k, cobrir a figura ampliada com cópias da menor e explicar por que o comprimento multiplica por k e a área por k vezes k.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-15.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O lado triplica, e a tinta?

**Clipe:** `video-15-ideia`

**Na tela:** No "A Debinha desenhou o logotipo do grêmio, um triângulo.", sala do grêmio; na mesa, o logotipo triangular em papel; na parede, o rascunho do banner com o mesmo triângulo, maior e girado. Dedé segura uma lata de tinta. Helena à esquerda. No "O Dedé, que vai pintar, fez a conta da tinta em três linhas.", a solução do Dedé em linhas numeradas: 1. “Banner: cada lado × 3.” 2. “A tinta cresce como o lado.” 3. “Tinta × 3: 3 latas no lugar de 1.”. No "Lado três vezes maior, então três latas de tinta resolvem.", Dedé fala, sacudindo a lata de tinta; as três linhas paradas. No "Qual linha você questionaria?", pausa de 3 s: nada se mexe; as três linhas paradas. No "Primeiro, ligue cada lado do pequeno ao lado correspondente do grande, mesmo girado: correspondentes são os que estão na mesma razão.", os lados do triângulo pequeno ganham uma, duas e três marcas; as mesmas marcas aparecem nos lados correspondentes do grande, girado; embaixo, “k = lado do maior ÷ lado correspondente do menor = 3”. No "Agora cubra o grande com cópias do pequeno.", cópias do triângulo pequeno entram no grande, uma de cada vez, algumas giradas, até cobrir tudo: 9 cópias. No "A linha dois é a falha: tinta cobre área, e não lado.", a linha 2 ganha contorno e vira “A tinta cresce como a área”; embaixo, “comprimento × k” e “área × k × k = 3 × 3 = 9”. No "Um limite: somar o mesmo número aos lados não mantém a forma.", Helena de frente; ao lado, um retângulo 2 × 4 e outro 3 × 5, com 3 ÷ 2 e 5 ÷ 4 diferentes e um x. No "Diga em voz alta por que a tinta não triplica.", pausa de 3 s: o triângulo grande coberto pelas 9 cópias, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha desenhou o logotipo do grêmio, um triângulo. Para o banner da festa junina, ele vai ser ampliado, com cada lado três vezes maior. [thoughtful] O Dedé, que vai pintar, fez a conta da tinta em três linhas. [confident, clear, unhurried voice] Lado três vezes maior, então três latas de tinta resolvem. [curious] Qual linha você questionaria? [short pause] [confident, clear, unhurried voice] Primeiro, ligue cada lado do pequeno ao lado correspondente do grande, mesmo girado: correspondentes são os que estão na mesma razão. Essa razão é o fator k, aqui igual a três. [interested, animated voice] Agora cubra o grande com cópias do pequeno. Em cada lado cabem três cópias em fila, e o grande inteiro precisa de nove. [pleased, lively voice] A linha dois é a falha: tinta cobre área, e não lado. O comprimento vai vezes k; a área vai vezes k vezes k, porque cresce nas duas direções. São nove latas, e não três. [thoughtful] Um limite: somar o mesmo número aos lados não mantém a forma. Um retângulo de dois por quatro e outro de três por cinco não são semelhantes: as razões não são iguais. [upbeat, encouraging voice] Diga em voz alta por que a tinta não triplica. [short pause] Triplicar os dois lados multiplica a área por nove.
```

## Parte 2 · Recalcular ou usar o fator

**Clipe:** `video-15-ideia-1`

**Na tela:** No "O Dedé vai imprimir o adesivo do canal em dois tamanhos.", quarto do Dedé; no notebook, o adesivo triangular em dois tamanhos, com “base 6 cm, altura 5 cm” no pequeno e “× 3” no grande. Debinha ao lado. Helena à esquerda. No "A Debinha recalculou o grande: base dezoito, altura quinze, e dezoito vezes quinze dividido por dois dá cento e trinta e cinco centímetros quadrados.", na metade esquerda, as contas da Debinha: base 18, altura 15, 18 × 15 ÷ 2 = 135 cm². No "O Dedé usou o fator: o pequeno tem área quinze, e a área vai vezes três vezes três, nove.", na metade direita, na mesma altura: área do pequeno 6 × 5 ÷ 2 = 15; “× k × k = × 9”; 15 × 9 = 135 cm². No "Os dois chegaram ao mesmo número.", pausa de 3 s: as duas metades paradas, lado a lado. No "A conta da Debinha precisa da base e da altura do grande.", embaixo das contas, “precisa de base e altura”; embaixo do fator, “qualquer figura semelhante”; o logotipo do canal, de borda curva, aparece em dois tamanhos com “× 9” na área. No "Agora é a sua vez.", fusão para o palco do jogo da aula 15; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Ligar os lados”, “Cobrir com cópias”, “Área do maior”. No "O menor tem lados três, quatro e cinco, e o maior é ele ampliado e girado.", visual do jogo: o triângulo menor de lados 3, 4 e 5 e o maior girado, sem nenhum lado ligado e sem cópias. No "Antes de ligar, aposte: o lado dobra.", pausa de 3 s: nenhum lado ligado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé vai imprimir o adesivo do canal em dois tamanhos. O pequeno é um triângulo de base seis centímetros e altura cinco, e no grande cada medida é três vezes maior. [engaging, energetic, conversational voice] A Debinha recalculou o grande: base dezoito, altura quinze, e dezoito vezes quinze dividido por dois dá cento e trinta e cinco centímetros quadrados. O Dedé usou o fator: o pequeno tem área quinze, e a área vai vezes três vezes três, nove. Quinze vezes nove, cento e trinta e cinco. [curious] Os dois chegaram ao mesmo número. Quando o jeito do Dedé ajuda mais? [short pause] [pleased, lively voice] A conta da Debinha precisa da base e da altura do grande. O fator k vezes k vale para qualquer figura semelhante, mesmo sem base nem altura, como a borda curva do logotipo do canal, desde que todas as medidas mudem pelo mesmo k. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: ligar os lados, cobrir com cópias e achar a área do maior. [engaging, energetic, conversational voice] O menor tem lados três, quatro e cinco, e o maior é ele ampliado e girado. [curious] Antes de ligar, aposte: o lado dobra. Quantas cópias do menor cobrem o maior? [short pause] [upbeat, encouraging voice] Compare sua previsão com o resultado.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** O maior é o menor ampliado e girado. Ligue cada lado do menor ao seu par no maior. Rever: “No vídeo: a área vai vezes k vezes k, porque cresce nas duas direções.”
2. **Agora outro caso:** Agora o menor tem área 12. Ligue cada lado do menor ao lado correspondente do maior. Rever: “No vídeo: o fator k vezes k vale para qualquer figura semelhante, mesmo sem base nem altura.”

**Verificação da apostila:** Dois triângulos semelhantes têm razão linear 2. O menor tem área 12. Qual é a área do maior? Referência para quem acompanha: A razão das áreas é 2²=4; área=48.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: a moldura e o vidro

**Clipe:** `video-15-conferir`

**Na tela:** No "A Debinha vai ampliar a foto do time de vôlei para o mural da escola.", sala do 9º ano; no mural, a foto do time num quadrado de 20 cm e o contorno tracejado da ampliada, de 40 cm. Debinha com a fita métrica; Dedé segura uma moldura. Helena à esquerda. No "Para comprar a moldura e o vidro, ela escreveu quatro linhas.", a solução da Debinha em linhas numeradas: 1. “Lado: 20 → 40 cm (× 2).” 2. “Moldura: 80 → 160 cm (× 2).” 3. “O vidro cresce como a moldura: × 2.” 4. “Vidro: 400 × 2 = 800 cm².”. No "Qual linha tem a falha?", pausa de 3 s: nada se mexe. No "A linha três.", a moldura ganha a etiqueta “comprimento” e o vidro, “área”; a linha 3 ganha contorno. No "O critério é cobrir: no quadrado de quarenta cabem quatro cópias da foto de vinte, duas em cada direção.", quatro cópias da foto de 20 cm cobrem o quadrado de 40 cm, duas por lado; “× 2 × 2 = × 4”. No "A Debinha corrigiu: o vidro tem quatro vezes quatrocentos, mil e seiscentos centímetros quadrados.", a Debinha troca a linha 3 por “O vidro é área: × 2 × 2 = × 4” e a linha 4 por “Vidro: 400 × 4 = 1600 cm²”; embaixo, 40 × 40 = 1600 com visto. No "Explique em voz alta por que a moldura dobra e o vidro não.", pausa de 3 s: a solução corrigida parada, com as quatro cópias.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha vai ampliar a foto do time de vôlei para o mural da escola. A foto é um quadrado de vinte centímetros de lado, e a ampliada vai ter quarenta. [engaging, energetic, conversational voice] Para comprar a moldura e o vidro, ela escreveu quatro linhas. [curious] Qual linha tem a falha? [short pause] [reassuring, encouraging voice] A linha três. A moldura é um comprimento, o perímetro, e dobra mesmo. O vidro é área, e área não cresce como a moldura. [confident, clear, unhurried voice] O critério é cobrir: no quadrado de quarenta cabem quatro cópias da foto de vinte, duas em cada direção. O fator das áreas é dois vezes dois. [pleased, lively voice] A Debinha corrigiu: o vidro tem quatro vezes quatrocentos, mil e seiscentos centímetros quadrados. E conferiu: quarenta vezes quarenta dá o mesmo. [upbeat, encouraging voice] Explique em voz alta por que a moldura dobra e o vidro não. [short pause] A moldura acompanha o comprimento. O vidro cobre uma área quatro vezes maior.
```
