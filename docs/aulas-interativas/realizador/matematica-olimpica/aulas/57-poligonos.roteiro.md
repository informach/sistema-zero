# Aula 57 · Lados, cantos e decomposições de polígonos

**Objetivo observável:** Traçar as diagonais de um só vértice de um polígono convexo, contar os n − 2 triângulos, calcular a soma dos ângulos internos, S = (n − 2) · 180°, justificar por que os cantos dos triângulos formam os cantos do polígono e dizer quando dividir a soma dá cada canto.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Partir de experiências reais, explicitar pré-requisitos e permitir pausas. Linguagem adulta, com diagramas e exemplos completos.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-57.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. André e Débora, as versões adultas do Dedé e da Debinha no acervo flat 2D (`art/aulas/flat-2d/`, `andre` e `debora`, adultos jovens de 18 a 24 anos), vivem a situação real de cada clipe e, só nos clipes que o storyboard indica, dizem uma frase curta de adulto com a própria voz (uma decisão, uma dúvida prática ou um atalho tentador, nunca a resposta); todo adulto ilustrado é um dos dois. O Zappy fica nas atividades e aparece raramente no vídeo: além da abertura do curso, só nos clipes que o storyboard indica, como contraponto breve, com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de uma escolha de caminho ou de um pedido de conferência é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Partir do propósito da pessoa e de seu repertório real. Conferir leitura, vocabulário, operações e recursos de acesso com tratamento adulto.

**Modelo:** Usar situação significativa e modelo visual antes de notação extensa. Explicar todos os fundamentos necessários, independentemente de idade ou escolaridade declarada.

**Participação:** Permitir escolher representação e forma de registro. Oferecer demonstração, áudio, consulta, pausas e retomada sem associar apoio a incapacidade.

**Retirada:** Combinar um próximo passo possível e testar em outro contexto. Ajustar a ajuda ao que foi observado, conservando acessibilidade e registro.

**Evidência:** Explicar uma decisão e verificar uma solução em situação nova. Diferenciar experiência de vida, operação da interface e compreensão matemática.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Os cantos do canteiro

**Clipe:** `video-57-ideia`

**Na tela:** No "Uma cliente vai cercar um canteiro de cinco lados e pergunta ao André quanto somam os cinco cantos.", loja de materiais; André de uniforme no balcão com a planta de um canteiro de 5 lados e uma tábua. Helena à esquerda. No "Se faz tempo que você não vê isso: os três cantos de qualquer triângulo somam cento e oitenta graus: juntos, formam meia volta.", um triângulo de papel com os três cantos recortados e juntados numa linha reta: 180°. No "O canteiro é um polígono: cada canto é um vértice, e diagonal é o segmento que liga dois vértices não vizinhos.", a planta do canteiro; rótulos “vértice” num canto e “diagonal” num segmento; do vértice de cima, as diagonais tracejadas. No "Em quantos triângulos as diagonais de um só vértice cortam o canteiro?", pausa de 3 s: as diagonais tracejadas; os triângulos ainda sem cor. No "Em três.", os três triângulos se pintam; os cantos de cada um acendem dentro dos cantos do canteiro; embaixo, 3 × 180° = 540°. No "Em geral, de um vértice, as diagonais cortam o polígono em triângulos, dois a menos que os lados.", embaixo: S = (n − 2) × 180°; legenda: n = número de lados, S = soma dos ângulos internos; ao lado, “convexo”. No "No quadro de decisão, uma placa de oito lados iguais: quanto mede cada canto, para a moldura?", quadro de decisão. Situação: “Placa de 8 lados iguais: cada canto?”. Caminhos: “Triângulos e ÷ 8”, “360 ÷ 8”, “Medir o lado”. No "Qual caminho dá o canto da moldura?", pausa de 3 s: os três caminhos parados, sem marca. No "Os triângulos: seis deles, mil e oitenta graus, e como os oito cantos são iguais, cada um mede cento e trinta e cinco.", em Razão: 6 × 180° = 1080°, 1080 ÷ 8 = 135°, “só porque os cantos são iguais”; 360 ÷ 8 riscado. No "Explique em voz alta por que o canteiro de cinco lados vira três triângulos, e não cinco.", pausa de 3 s: volta ao balcão com o canteiro em triângulos, a fórmula e o quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Uma cliente vai cercar um canteiro de cinco lados e pergunta ao André quanto somam os cinco cantos. [engaging, energetic, conversational voice] Se faz tempo que você não vê isso: os três cantos de qualquer triângulo somam cento e oitenta graus: juntos, formam meia volta. [confident, clear, unhurried voice] O canteiro é um polígono: cada canto é um vértice, e diagonal é o segmento que liga dois vértices não vizinhos. Do vértice de cima, o André traçou as diagonais. [curious] Em quantos triângulos as diagonais de um só vértice cortam o canteiro? [short pause] [pleased, lively voice] Em três. Os cantos dos três triângulos formam, juntos, exatamente os cinco cantos do canteiro: três vezes cento e oitenta, quinhentos e quarenta graus. [confident, clear, unhurried voice] Em geral, de um vértice, as diagonais cortam o polígono em triângulos, dois a menos que os lados. Com n lados, a soma dos ângulos internos é S igual a n menos dois, vezes cento e oitenta graus. Vale para o polígono convexo, sem canto para dentro, em que as diagonais ficam lá dentro. [engaging, energetic, conversational voice] No quadro de decisão, uma placa de oito lados iguais: quanto mede cada canto, para a moldura? Os caminhos: somar pelos triângulos e dividir por oito; dividir trezentos e sessenta por oito; ou medir o lado da placa. [curious] Qual caminho dá o canto da moldura? [short pause] [pleased, lively voice] Os triângulos: seis deles, mil e oitenta graus, e como os oito cantos são iguais, cada um mede cento e trinta e cinco. Trezentos e sessenta é a volta de fora, não a soma de dentro. [upbeat, encouraging voice] Explique em voz alta por que o canteiro de cinco lados vira três triângulos, e não cinco. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Desenhar ou usar a fórmula

**Clipe:** `video-57-aplicar`

**Na tela:** No "Na mesa de estudo, o André e a Débora fazem uma questão do simulado: quanto somam os ângulos internos de um polígono convexo de doze lados?", mesa de estudo à noite; André e Débora sentados com o simulado aberto: “polígono convexo de 12 lados”. Helena à esquerda. No "O André desenhou o polígono, traçou as diagonais de um vértice e contou: dez triângulos, mil e oitocentos graus.", metade esquerda: o polígono de 12 lados desenhado no caderno, com as diagonais de um vértice e os 10 triângulos numerados; embaixo, 10 × 180° = 1800°. No "A Débora não desenhou: doze menos dois, dez, vezes cento e oitenta, mil e oitocentos.", metade direita, o mesmo polígono de 12 lados de partida: (12 − 2) × 180° = 1800°; embaixo, a fila 3 lados 180°, 4 lados 360°, 5 lados 540°, com “+ 180°” entre eles. No "Qual método você usaria num polígono de cem lados?", pausa de 3 s: as duas metades paradas, lado a lado. No "O desenho mostra por que a conta vale e serve para conferir num polígono pequeno; com cem lados, ninguém desenha noventa e oito triângulos.", embaixo do desenho, o rótulo “Mostra por quê”; embaixo da fórmula, “Qualquer n ≥ 3”; a fila do padrão acende. No "Agora é a sua vez, com o desenho.", fusão para o palco do jogo da aula 57; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Diagonais de um canto”, “Contar triângulos”, “180 cada”. No "Qual é a soma dos ângulos de um polígono de onze lados?", visual do jogo: o polígono de 11 lados com o canto amarelo no alto, os cantos marcados e o registro vazio. No "Antes de traçar, aposte: do canto amarelo saem quantos triângulos?", pausa de 3 s: nenhuma diagonal aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na mesa de estudo, o André e a Débora fazem uma questão do simulado: quanto somam os ângulos internos de um polígono convexo de doze lados? [engaging, energetic, conversational voice] O André desenhou o polígono, traçou as diagonais de um vértice e contou: dez triângulos, mil e oitocentos graus. [confident, clear, unhurried voice] A Débora não desenhou: doze menos dois, dez, vezes cento e oitenta, mil e oitocentos. E viu o padrão: cada lado a mais acrescenta um triângulo, cento e oitenta graus. [curious] Os dois chegaram a mil e oitocentos. Qual método você usaria num polígono de cem lados? [short pause] [pleased, lively voice] O desenho mostra por que a conta vale e serve para conferir num polígono pequeno; com cem lados, ninguém desenha noventa e oito triângulos. A fórmula da Débora vale para qualquer número inteiro de lados a partir de três, e o padrão explica de onde ela vem. [upbeat, encouraging voice] Agora é a sua vez, com o desenho. O plano tem três passos: as diagonais de um canto, contar os triângulos e cento e oitenta em cada. [engaging, energetic, conversational voice] Qual é a soma dos ângulos de um polígono de onze lados? [curious] Antes de traçar, aposte: do canto amarelo saem quantos triângulos? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a situação nova: tocar, num caso do dia a dia adulto, o caminho que usa a mesma matemática e escolher, entre três cartões, a razão da escolha.

1. **Como no vídeo:** Qual é a soma dos ângulos de um polígono de 11 lados? Do canto amarelo, trace as diagonais. Rever: “No vídeo: de um vértice, as diagonais cortam o polígono em triângulos, dois a menos que os lados.”
2. **Agora outro caso:** Agora um polígono de 14 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos. Rever: “No vídeo: cada lado a mais acrescenta um triângulo, cento e oitenta graus.”

**Verificação da apostila:** Qual é a soma dos ângulos internos de um polígono convexo com 9 lados? Referência para quem acompanha: São 7 triângulos de 180°: 1260°.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
