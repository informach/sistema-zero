# Aula 68 · Raízes, estimativas e operações que preservam o valor

**Objetivo observável:** Localizar a raiz quadrada de um número que não é quadrado perfeito entre dois inteiros consecutivos pelos quadrados vizinhos (a² ≤ n < (a + 1)² ⇒ a ≤ √n < a + 1), achar o menor deles sem arredondar e escolher, numa situação real, o inteiro que garante a medida.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-68.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Entre dois quadrados

**Clipe:** `video-68-ideia`

**Na tela:** No "No condomínio, a Débora ganhou trinta metros quadrados de grama em placas para um canteiro quadrado, e quer saber quanto mede o lado.", varanda do apartamento da Débora; as placas de grama empilhadas com “30 m²” e o canteiro marcado no chão. Débora com a trena; Helena à esquerda. No "O lado é a raiz de trinta.", dois quadrados de placas: 5 × 5 = 25 (cabe) e 6 × 6 = 36 (passa), com a marca dos 30. No "Então a raiz de trinta fica entre quais inteiros?", pausa de 3 s: os dois quadrados parados, com um ponto de interrogação entre eles. No "Entre cinco e seis.", embaixo: a² ≤ n < (a + 1)² ⇒ a ≤ √n < a + 1; com 25 ≤ 30 < 36: 5 ≤ √30 < 6; a legenda: a = o lado do maior quadrado que cabe; n ≥ 0. No "Na calculadora, a raiz de trinta dá cinco vírgula quatro e pouco; os quadrados vizinhos dão o mesmo intervalo, com prova.", ao lado: √30 ≈ 5,48 dentro do intervalo de 5 a 6. No "No quadro de decisão, a Débora precisa de uma lona quadrada que cubra pelo menos vinte e oito metros quadrados da varanda, e a loja só vende lado de metro inteiro.", quadro de decisão. Situação: “Lona quadrada que cubra 28 m²; lado inteiro.” Caminhos: “Arredondar a raiz”; “Olhar os quadrados vizinhos”; “Perguntar o preço do metro”. Razão: vazia. No "Qual caminho garante que a lona cobre a varanda?", pausa de 3 s: os três caminhos pulsam, um de cada vez. No "Os quadrados vizinhos: cinco por cinco dá vinte e cinco, e não cobre; seis por seis dá trinta e seis, e cobre.", na área Razão: 25 < 28 < 36; lado 6 cobre; “arredondar: 5” riscado. No "Explique em voz alta por que a raiz de trinta não é cinco nem seis.", pausa de 3 s: volta à varanda com os quadrados, a prova e o quadro de decisão, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No condomínio, a Débora ganhou trinta metros quadrados de grama em placas para um canteiro quadrado, e quer saber quanto mede o lado. [confident, clear, unhurried voice] O lado é a raiz de trinta. Ela testou quadrados: cinco por cinco dá vinte e cinco, que cabe; seis por seis dá trinta e seis, que passa. [curious] Então a raiz de trinta fica entre quais inteiros? [short pause] [thoughtful] Entre cinco e seis. Por que vale sempre: entre números maiores ou iguais a zero, quem tem o quadrado maior é maior. Se a ao quadrado é menor ou igual a n, e n é menor que a mais um ao quadrado, a raiz de n fica entre a e a mais um. A raiz fica entre os lados dos quadrados vizinhos. [confident, clear, unhurried voice] Na calculadora, a raiz de trinta dá cinco vírgula quatro e pouco; os quadrados vizinhos dão o mesmo intervalo, com prova. [thoughtful] No quadro de decisão, a Débora precisa de uma lona quadrada que cubra pelo menos vinte e oito metros quadrados da varanda, e a loja só vende lado de metro inteiro. Os caminhos: arredondar a raiz para o inteiro mais perto; olhar os quadrados vizinhos; ou perguntar o preço do metro. [curious] Qual caminho garante que a lona cobre a varanda? [short pause] [pleased, lively voice] Os quadrados vizinhos: cinco por cinco dá vinte e cinco, e não cobre; seis por seis dá trinta e seis, e cobre. A raiz de vinte e oito é cinco vírgula três e pouco, e arredondar dá cinco, que fica curto. [upbeat, encouraging voice] Explique em voz alta por que a raiz de trinta não é cinco nem seis. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Calculadora ou quadrados vizinhos

**Clipe:** `video-68-aplicar`

**Na tela:** No "Esta é a última aula do curso.", mesa de estudo; no caderno, a questão: “Terreno quadrado de 300 m²: o lado fica entre quais inteiros?”. André com a calculadora, Débora com o lápis; Helena à esquerda. No "Vou arredondar o que a calculadora mostrar, que é mais rápido.", André fala, com a calculadora na mão; nada mais se mexe. No "Na calculadora, a raiz de trezentos dá dezessete vírgula três e pouco: entre dezessete e dezoito.", metade esquerda: a calculadora com √300 ≈ 17,32. No "A Débora foi pelos quadrados vizinhos: dezessete ao quadrado é duzentos e oitenta e nove, que cabe; dezoito ao quadrado é trezentos e vinte e quatro, que passa.", metade direita, o mesmo 300 de partida: 17² = 289 ≤ 300 < 324 = 18². No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A calculadora é rápida e mostra a casa decimal, mas leva à tentação de arredondar, e arredondar só dá o menor inteiro quando o número fica mais perto do quadrado de baixo.", embaixo do André, o rótulo “Rápida, mas tenta arredondar”; embaixo da Débora, “Prova para qualquer número”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 68; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Passar de 160”, “O que cabe”, “Os vizinhos”. No "No jogo, o quadrado cresce borda a borda até passar de cento e sessenta quadradinhos.", visual do jogo: a malha 15 × 15 com o quadrado de 1 quadradinho, o botão + borda e o alvo 160. No "Faça a sua aposta: antes de crescer, a raiz de cento e sessenta fica perto da metade, oitenta, ou abaixo de vinte?", pausa de 3 s: nenhuma borda entra.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Esta é a última aula do curso. Na mesa de estudo, o André e a Débora resolvem uma questão de concurso: um terreno quadrado de trezentos metros quadrados tem o lado entre quais metros inteiros? [confident, clear, unhurried voice] Vou arredondar o que a calculadora mostrar, que é mais rápido. Na calculadora, a raiz de trezentos dá dezessete vírgula três e pouco: entre dezessete e dezoito. [engaging, energetic, conversational voice] A Débora foi pelos quadrados vizinhos: dezessete ao quadrado é duzentos e oitenta e nove, que cabe; dezoito ao quadrado é trezentos e vinte e quatro, que passa. [curious] Os dois acharam dezessete e dezoito. O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] A calculadora é rápida e mostra a casa decimal, mas leva à tentação de arredondar, e arredondar só dá o menor inteiro quando o número fica mais perto do quadrado de baixo. Os quadrados vizinhos provam o intervalo para qualquer número e funcionam numa prova sem calculadora. O menor inteiro é o lado do maior quadrado que cabe. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, passar de cento e sessenta; depois, o que cabe; e, por fim, os vizinhos. [engaging, energetic, conversational voice] No jogo, o quadrado cresce borda a borda até passar de cento e sessenta quadradinhos. [curious] Faça a sua aposta: antes de crescer, a raiz de cento e sessenta fica perto da metade, oitenta, ou abaixo de vinte? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** √160: cresça o quadrado até passar de 160 quadradinhos. Toque em + borda, ou arraste o canto. Rever: “No vídeo: a raiz fica entre os lados dos quadrados vizinhos.”
2. **Agora outro caso:** Agora 70 quadradinhos. Cresça até passar e ache o menor inteiro. Rever: “No vídeo: o menor inteiro é o lado do maior quadrado que cabe.”

**Verificação da apostila:** A raiz quadrada de 37 fica estritamente entre quais inteiros consecutivos? Informe o menor. Referência para quem acompanha: 36<37<49, então a raiz fica entre 6 e 7.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
