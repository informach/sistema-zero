# Aula 11 · Relações geométricas que explicam a figura

**Objetivo observável:** Somar os ângulos de um polígono dividindo-o em triângulos com as diagonais de um canto só, e justificar por que essa divisão não deixa sobrar nem faltar ângulo.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-11.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Medir ou provar

**Clipe:** `video-11-ideia`

**Na tela:** No "O time de vôlei da Debinha vai ter um escudo novo, de quatro lados, com os quatro cantos diferentes.", quarto da Debinha; no notebook, um escudo de quatro lados tortos; Debinha à escrivaninha e Dedé ao lado com um transferidor de plástico. Helena à esquerda. No "Quanto dá a soma dos quatro ângulos do escudo?", pausa de 3 s: nada se mexe; a área Hipótese do quadro de investigação, ao lado, pulsa. No "O Dedé mediu cada canto com o transferidor e somou.", o transferidor passa pelos quatro cantos do escudo, que ganham 88°, 97°, 71° e 106°. No "Medi canto por canto: deu trezentos e sessenta e dois graus.", Dedé fala, segurando o transferidor; a soma 362° vai para a área Teste; nada mais se mexe. No "Para ter certeza, a Debinha traçou uma diagonal, de um canto até o canto oposto, e o escudo virou dois triângulos.", uma diagonal corta o escudo; um triângulo fica azul e o outro, rosa. No "A soma dos três ângulos de um triângulo é sempre cento e oitenta graus, meia volta.", os três cantos do triângulo azul se destacam e se encostam, formando uma linha reta com um arco de meia volta em cima. No "Os cantos dos dois triângulos, juntos, formam exatamente os quatro cantos do escudo.", os cantos dos dois triângulos voltam aos lugares e preenchem os quatro cantos do escudo; embaixo, 2 × 180° = 360°. No "A medida do Dedé chegou perto, e a diagonal mostra o valor exato.", Helena de volta; atrás dela, o quadro com 362° riscado e 360° na área Teste; Dedé faz sinal de positivo. No "Desenhe no ar um quadrilátero qualquer e mostre a diagonal que o divide em dois triângulos.", pausa de 3 s: o escudo dividido pela diagonal, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O time de vôlei da Debinha vai ter um escudo novo, de quatro lados, com os quatro cantos diferentes. [curious] Quanto dá a soma dos quatro ângulos do escudo? Faça a sua aposta. [short pause] [engaging, energetic, conversational voice] O Dedé mediu cada canto com o transferidor e somou. [confident, clear, unhurried voice] Medi canto por canto: deu trezentos e sessenta e dois graus. Só que todo transferidor tem um errinho de leitura. Para ter certeza, a Debinha traçou uma diagonal, de um canto até o canto oposto, e o escudo virou dois triângulos. A soma dos três ângulos de um triângulo é sempre cento e oitenta graus, meia volta. Dá para ver recortando os três cantos e juntando: eles formam uma linha reta. Os cantos dos dois triângulos, juntos, formam exatamente os quatro cantos do escudo. Por isso a soma é duas vezes cento e oitenta, trezentos e sessenta graus. [pleased, lively voice] A medida do Dedé chegou perto, e a diagonal mostra o valor exato. Medir parece, mas não prova. [upbeat, encouraging voice] Desenhe no ar um quadrilátero qualquer e mostre a diagonal que o divide em dois triângulos. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · De um canto só

**Clipe:** `video-11-ideia-1`

**Na tela:** No "Na maquete da feira de ciências, o Dedé e a Debinha querem a soma dos ângulos da placa de pare, que tem oito lados.", laboratório maker; na bancada, uma maquete de rua com uma placa de pare grande de oito lados; Dedé e Debinha diante dela. Helena à esquerda. No "A Debinha traçou diagonais de todos os cantos: virou um emaranhado de triângulos que se cruzam, e ela perdeu a conta.", na metade esquerda, um octógono com diagonais saindo de todos os cantos, cruzando-se num emaranhado. No "O Dedé escolheu um canto só e traçou as diagonais dele até os cantos que não são vizinhos.", na metade direita, na mesma escala, o mesmo octógono com as diagonais de um canto só; os seis triângulos se colorem, um de cada vez. No "Por que os triângulos de um canto só são seguros para somar, e os do emaranhado não?", pausa de 3 s: as duas metades paradas. No "De um canto só, as diagonais cortam a figura em triângulos que não se sobrepõem, e os cantos deles formam exatamente os cantos da placa.", no octógono do Dedé, os cantos dos triângulos acendem só na borda; no da Debinha, pontinhos acendem nos cruzamentos do meio. No "Então são seis triângulos de cento e oitenta graus: mil e oitenta graus.", embaixo do octógono do Dedé, 6 × 180° = 1080°. No "Agora é a sua vez.", fusão para o palco do jogo da aula 11; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Diagonais de um canto”, “Contar triângulos”, “180 cada”. No "A figura é um pentágono, com o canto amarelo marcado.", visual do jogo: o pentágono com o canto amarelo, sem nenhuma diagonal. No "Antes de traçar, aposte: do canto amarelo saem cinco triângulos, um por lado, ou menos que isso?", pausa de 3 s: nenhuma diagonal aparece; o canto amarelo pulsa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na maquete da feira de ciências, o Dedé e a Debinha querem a soma dos ângulos da placa de pare, que tem oito lados. [engaging, energetic, conversational voice] A Debinha traçou diagonais de todos os cantos: virou um emaranhado de triângulos que se cruzam, e ela perdeu a conta. O Dedé escolheu um canto só e traçou as diagonais dele até os cantos que não são vizinhos. A placa virou seis triângulos, um ao lado do outro. [curious] Por que os triângulos de um canto só são seguros para somar, e os do emaranhado não? [short pause] [pleased, lively voice] De um canto só, as diagonais cortam a figura em triângulos que não se sobrepõem, e os cantos deles formam exatamente os cantos da placa. No emaranhado, muitos ângulos ficam no meio da placa, onde não existe canto. [confident, clear, unhurried voice] Então são seis triângulos de cento e oitenta graus: mil e oitenta graus. Conte os triângulos e multiplique por cento e oitenta. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: as diagonais de um canto, contar os triângulos e lembrar que cada um tem cento e oitenta graus. [engaging, energetic, conversational voice] A figura é um pentágono, com o canto amarelo marcado. [curious] Antes de traçar, aposte: do canto amarelo saem cinco triângulos, um por lado, ou menos que isso? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Quanto somam os ângulos do pentágono? Do canto amarelo, trace as diagonais. Rever: “No vídeo: a soma dos três ângulos de um triângulo é sempre cento e oitenta graus, meia volta. Medir parece, mas não prova.”
2. **Agora outro caso:** Agora o hexágono, 6 lados. Trace as diagonais do canto amarelo e ache a soma. Rever: “No vídeo: conte os triângulos e multiplique por cento e oitenta.”

**Verificação da apostila:** Um polígono regular tem 6 lados. Quanto mede a soma dos ângulos internos? Referência para quem acompanha: De um vértice, dividimos em 4 triângulos: 720°.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: a volta do meio

**Clipe:** `video-11-conferir`

**Na tela:** No "O coreto da praça tem dez lados, e o Dedé quis saber a soma dos ângulos dos dez cantos do piso.", praça com o coreto; Dedé e Debinha nos degraus; ao lado, a vista de cima do piso de dez lados. Helena à esquerda. No "Ele traçou linhas do centro até cada canto, contou dez triângulos e fez dez vezes cento e oitenta: mil e oitocentos graus.", o piso visto de cima com dez linhas do centro aos cantos e dez triângulos; um balão de pensamento sobre o Dedé com 10 × 180° = 1800°. No "Onde a conta do Dedé passou do ponto?", pausa de 3 s: nada se mexe. No "Os dez triângulos têm um canto no centro do coreto, e o centro não é canto do piso.", os dez ângulos do centro acendem juntos e formam um círculo completo, com 360° ao lado. No "Tirando a volta do meio, sobram mil quatrocentos e quarenta graus.", lado a lado: 1800° − 360° = 1440° e o piso com as diagonais de um canto só, oito triângulos, com 8 × 180° = 1440°. No "O caminho do centro também funciona, desde que você desconte a volta do meio.", o balão do Dedé some; ele faz cara de descoberta; Debinha aponta o centro do piso. No "Explique em voz alta, como se fosse para o Dedé, de onde vieram os trezentos e sessenta graus a mais.", pausa de 3 s: a cena parada no piso com a volta do centro acesa.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O coreto da praça tem dez lados, e o Dedé quis saber a soma dos ângulos dos dez cantos do piso. [thoughtful] Ele traçou linhas do centro até cada canto, contou dez triângulos e fez dez vezes cento e oitenta: mil e oitocentos graus. [curious] Onde a conta do Dedé passou do ponto? [short pause] [reassuring, encouraging voice] Os dez triângulos têm um canto no centro do coreto, e o centro não é canto do piso. Esses dez ângulos do meio formam uma volta inteira, trezentos e sessenta graus, que entraram na conta sem fazer parte da figura. [confident, clear, unhurried voice] Tirando a volta do meio, sobram mil quatrocentos e quarenta graus. E de um canto só sai o mesmo resultado: oito triângulos, sem nenhum ângulo sobrando no meio. [pleased, lively voice] O caminho do centro também funciona, desde que você desconte a volta do meio. [upbeat, encouraging voice] Explique em voz alta, como se fosse para o Dedé, de onde vieram os trezentos e sessenta graus a mais. [short pause] Quando terminar, clique em Concluir aula.
```
