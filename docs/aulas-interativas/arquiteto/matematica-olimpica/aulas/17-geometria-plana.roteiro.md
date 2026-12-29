# Aula 17 · Relações geométricas que explicam a figura

**Objetivo observável:** Decompor um polígono em triângulos a partir de um canto, justificar a soma dos ângulos internos como (n − 2) × 180° dizendo o que cada parte conta, e achar numa solução a linha que conta um triângulo por lado ou esquece a volta em torno do centro.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-17.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Um triângulo por lado?

**Clipe:** `video-17-ideia`

**Na tela:** No "O Dedé está montando no Estúdio uma arena de sete lados para o jogo dele, e quer conferir os ângulos que digitou em cada canto.", quarto do Dedé; ele sentado à escrivaninha, de frente para o notebook; na tela, a planta de uma arena de 7 lados com um número em cada canto. Helena à esquerda. No "Para isso, ele precisa saber quanto os sete ângulos internos somam, sem medir um por um.", o quadro de investigação aparece ao lado do notebook com as três áreas fixas; na área Problema, a arena de 7 lados e “soma dos ângulos internos?”. No "Cada lado dá um triângulo, então são sete de cento e oitenta.", Dedé fala, sentado de frente para o quadro de investigação; na área Hipótese aparece “7 lados → 7 triângulos → 7 × 180°?”; nada mais se mexe. No "Como pôr essa hipótese à prova antes de usar no jogo?", pausa de 3 s: nada se mexe; a área Teste, vazia, pulsa. No "Um bom teste é um caso em que a resposta já se sabe: o retângulo.", na área Teste, um retângulo com os 4 cantos retos marcados; ao lado, na mesma escala: 4 × 90° = 360° e 4 × 180° = 720°, este com um traço vermelho. No "A hipótese não resistiu.", uma diagonal atravessa o retângulo; os dois triângulos se pintam; 2 × 180° = 360° aparece com contorno verde. No "Na arena, de um canto só, as diagonais vão para todos os cantos, menos ele mesmo e os dois vizinhos: quatro diagonais, cinco triângulos.", a arena de 7 lados grande; um canto fica amarelo; as diagonais saem dele uma de cada vez para os cantos não vizinhos, e os triângulos se pintam e se numeram de 1 a 5. No "Com n lados, saem n menos três diagonais e n menos dois triângulos.", embaixo da arena, (n − 2) × 180°; sob o n, “lados”; sob o n − 2, “triângulos de um canto”; sob o 180°, “soma de cada triângulo”. No "Um cuidado: o corte por um canto qualquer vale quando nenhum canto aponta para dentro; senão, uma diagonal pode sair da figura.", ao lado, uma figura em forma de seta, com um canto para dentro; uma diagonal tracejada sai dela e fica vermelha. No "Explique em voz alta, para o Dedé, o que o n menos dois conta e por que a arena não tem sete triângulos.", pausa de 3 s: volta à arena com as 4 diagonais e a notação embaixo, parada.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé está montando no Estúdio uma arena de sete lados para o jogo dele, e quer conferir os ângulos que digitou em cada canto. [engaging, energetic, conversational voice] Para isso, ele precisa saber quanto os sete ângulos internos somam, sem medir um por um. [confident, clear, unhurried voice] Cada lado dá um triângulo, então são sete de cento e oitenta. [curious] Como pôr essa hipótese à prova antes de usar no jogo? [short pause] [confident, clear, unhurried voice] Um bom teste é um caso em que a resposta já se sabe: o retângulo. Os quatro cantos retos somam trezentos e sessenta graus; pela hipótese, seriam quatro triângulos, setecentos e vinte. [pleased, lively voice] A hipótese não resistiu. Uma diagonal corta o retângulo em dois triângulos, e dois vezes cento e oitenta dá os trezentos e sessenta. [engaging, energetic, conversational voice] Na arena, de um canto só, as diagonais vão para todos os cantos, menos ele mesmo e os dois vizinhos: quatro diagonais, cinco triângulos. [confident, clear, unhurried voice] Com n lados, saem n menos três diagonais e n menos dois triângulos. A soma é n menos dois, vezes cento e oitenta: o n é o número de lados, o n menos dois conta os triângulos e o cento e oitenta é a soma de cada um. [thoughtful] Um cuidado: o corte por um canto qualquer vale quando nenhum canto aponta para dentro; senão, uma diagonal pode sair da figura. [upbeat, encouraging voice] Explique em voz alta, para o Dedé, o que o n menos dois conta e por que a arena não tem sete triângulos. [short pause] Sete menos dois dá cinco triângulos, partindo de um vértice.
```

## Parte 2 · Do centro ou de um canto

**Clipe:** `video-17-ideia-1`

**Na tela:** No "O grêmio vai montar um painel de mosaico com peças de seis lados, e o Dedé e a Debinha precisam dos ângulos de cada peça para o corte.", sala do grêmio; na mesa, uma peça de mosaico de 6 lados e o esboço do painel; Dedé e Debinha de uniforme, um de cada lado. Helena à esquerda. No "O Dedé pôs um ponto no centro e ligou aos seis cantos.", na metade esquerda, o hexágono do Dedé com o centro ligado aos 6 cantos e 6 triângulos pintados; embaixo, a solução em linhas: “1. Do centro saem 6 triângulos.” “2. 6 × 180° = 1080°.” “3. Tiro a volta do centro: 1080° − 360° = 720°.”. No "A linha três está certa?", pausa de 3 s: nada se mexe; a linha 3 pulsa. No "O critério: cada ângulo somado tem de ser um ângulo da peça.", os 6 ângulos em volta do centro se acendem e formam um círculo com “360°”; a linha 3 ganha um visto verde. No "A Debinha partiu de um canto: três diagonais, quatro triângulos, o mesmo resultado.", na metade direita, na mesma escala, o hexágono da Debinha com um canto amarelo e 3 diagonais; 4 triângulos pintados; 4 × 180° = 720°. No "O que cada estratégia deixa ver que a outra esconde?", pausa de 3 s: as duas metades paradas, lado a lado. No "A do centro mostra que cada lado ganha um triângulo, mas cobra a volta do meio.", embaixo das duas metades: n × 180° − 360° = (n − 2) × 180°, com 360° = 2 × 180° destacado; no hexágono da Debinha, um sétimo canto surge e um triângulo novo se pinta. No "Agora é a sua vez.", fusão para o palco do jogo da aula 17; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Diagonais de um canto”, “Contar triângulos”, “180 cada”. No "No jogo, o polígono é um decágono, de dez lados, com um canto amarelo.", visual do jogo: o decágono com o canto do alto amarelo e nenhuma diagonal. No "Antes de traçar, faça a sua aposta: quantos triângulos saem de um canto do decágono?", pausa de 3 s: nenhuma diagonal aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio vai montar um painel de mosaico com peças de seis lados, e o Dedé e a Debinha precisam dos ângulos de cada peça para o corte. [engaging, energetic, conversational voice] O Dedé pôs um ponto no centro e ligou aos seis cantos. Ele escreveu a solução em linhas. [curious] A linha três está certa? Que critério confere? [short pause] [reassuring, encouraging voice] O critério: cada ângulo somado tem de ser um ângulo da peça. Os ângulos em volta do centro formam uma volta inteira e não são cantos da peça; por isso saem os trezentos e sessenta. [engaging, energetic, conversational voice] A Debinha partiu de um canto: três diagonais, quatro triângulos, o mesmo resultado. [curious] O que cada estratégia deixa ver que a outra esconde? [short pause] [pleased, lively voice] A do centro mostra que cada lado ganha um triângulo, mas cobra a volta do meio. A da Debinha mostra por que um lado a mais é um triângulo a mais, sem correção. E as duas contas são a mesma: n vezes cento e oitenta, menos trezentos e sessenta, é igual a n menos dois, vezes cento e oitenta. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: as diagonais de um canto, contar os triângulos e cento e oitenta para cada um. [engaging, energetic, conversational voice] No jogo, o polígono é um decágono, de dez lados, com um canto amarelo. [curious] Antes de traçar, faça a sua aposta: quantos triângulos saem de um canto do decágono? Dez, um por lado, menos ou mais? [short pause] [upbeat, encouraging voice] Experimente e revise seu plano.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** Quanto somam os ângulos internos do decágono, 10 lados? Do canto amarelo, trace as diagonais. Rever: “No vídeo: de um canto só, as diagonais vão para todos os cantos, menos ele mesmo e os dois vizinhos.”
2. **Agora outro caso:** Agora o undecágono, 11 lados. Trace as diagonais do canto amarelo e ache a soma. Rever: “No vídeo: um lado a mais é um triângulo a mais.”

**Verificação da apostila:** Um polígono regular tem 6 lados. Quanto mede a soma dos ângulos internos? Referência para quem acompanha: De um vértice, dividimos em 4 triângulos: 720°.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: a volta do centro

**Clipe:** `video-17-conferir`

**Na tela:** No "Na horta comunitária, o canteiro do meio tem cinco lados, e o Dedé vai cortar as tábuas da borda.", horta comunitária; no centro, um canteiro de 5 lados com as tábuas da borda soltas no chão; Dedé com uma prancheta, Debinha ao lado. Helena à esquerda. No "Linha um: o canteiro tem cinco lados.", a prancheta do Dedé de perto; a solução em linhas: “1. 5 lados.” “2. Do centro, 5 triângulos.” “3. Soma: 5 × 180° = 900°.” “4. Resposta: 900°.”. No "Em que linha está a falha?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Na linha três.", a linha 3 ganha um contorno laranja; no desenho do canteiro, os 5 ângulos em volta do centro se acendem e formam um círculo com “360°”. No "O Dedé tirou a volta: novecentos menos trezentos e sessenta, quinhentos e quarenta graus.", ao lado da linha 3 riscada: 900° − 360° = 540°; à direita, o canteiro da Debinha com um canto amarelo, 2 diagonais e 3 triângulos: (5 − 2) × 180° = 540°; os dois 540° com contorno verde. No "Refaça em voz alta, como se fosse o Dedé: por que tirar os trezentos e sessenta, e por que as duas contas tinham de dar o mesmo?", pausa de 3 s: a cena parada na prancheta corrigida, com as duas contas lado a lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na horta comunitária, o canteiro do meio tem cinco lados, e o Dedé vai cortar as tábuas da borda. Antes, ele calculou a soma dos ângulos internos e escreveu em linhas. [confident, clear, unhurried voice] Linha um: o canteiro tem cinco lados. Linha dois: do centro aos cinco cantos saem cinco triângulos. Linha três: a soma é cinco vezes cento e oitenta, novecentos graus. Linha quatro: a resposta, novecentos graus. [curious] Em que linha está a falha? [short pause] [reassuring, encouraging voice] Na linha três. Partir do centro vale, e a linha dois está certa. Só que cada ângulo somado precisa ser um ângulo do canteiro, e os cinco ângulos em volta do centro formam uma volta inteira, que não é canto nenhum. [confident, clear, unhurried voice] O Dedé tirou a volta: novecentos menos trezentos e sessenta, quinhentos e quarenta graus. Para conferir, a Debinha partiu de um canto: cinco menos dois, três triângulos, quinhentos e quarenta de novo. [upbeat, encouraging voice] Refaça em voz alta, como se fosse o Dedé: por que tirar os trezentos e sessenta, e por que as duas contas tinham de dar o mesmo? [short pause] A volta no centro não faz parte dos ângulos internos do pentágono.
```
