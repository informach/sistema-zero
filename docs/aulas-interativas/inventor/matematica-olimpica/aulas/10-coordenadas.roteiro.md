# Aula 10 · Caminhos e distâncias na malha

**Objetivo observável:** Localizar pontos na malha pelo par de números (quanto andar para a direita e quanto subir), comparar a reta com o caminho pela malha e prever o que acontece com a reta quando o triângulo é ampliado.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-10.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O voo do drone

**Clipe:** `video-10-ideia`

**Na tela:** No "No clube de robótica, a Debinha testa um drone de entrega sobre um tapete quadriculado.", laboratório maker; um tapete quadriculado no chão, o drone pousado num canto e uma casinha de papelão na outra ponta; Debinha com o controle, Dedé ao lado. Helena à esquerda. No "No programa, cada lugar tem um endereço com dois números: a base é o ponto zero, zero, e a casa de entrega é o ponto três, quatro.", vista de cima do tapete: os eixos com as marcas 0 a 5, uma seta para a direita e uma para cima; os rótulos (0, 0) na base e (3, 4) na casa aparecem quando falados. No "Um robô preso às linhas do tapete anda três e depois quatro: sete quadrados.", o caminho em L acende, três quadrados para a direita e quatro para cima, com 7 no fim; uma linha tracejada liga a base à casa. No "O voo em linha reta tem quantos quadrados? Faça a sua aposta.", pausa de 3 s: nada se mexe; a área Hipótese do quadro de investigação, ao lado, pulsa. No "A Debinha esticou um barbante da base até a casa e o deitou na borda do tapete: cinco quadrados.", um barbante vermelho cobre a linha tracejada e depois gira até ficar deitado sobre a borda, marcando 5. No "A reta é mais curta que o caminho pela malha: cinco contra sete, porque ela corta o canto.", o caminho em L, com 7, e o barbante, com 5, lado a lado na mesma escala. No "E uma curiosidade: desenhe um quadrado em cada lado do triângulo.", sobre cada lado do triângulo nasce um quadrado quadriculado; os quadradinhos se contam, 9 e 16, e depois os 25 do quadrado inclinado. No "Isso funciona em qualquer triângulo, ou só nesse do drone?", o Zappy pousa no drone, longe dos quadrados, e fala. No "Boa pergunta, Zappy!", Helena de volta; atrás dela, o triângulo com os três quadrados, parado. No "Com o dedo no ar, mostre o caminho do robô e o voo do drone, e diga qual é mais curto.", pausa de 3 s: a vista de cima do tapete, parada, com os dois caminhos.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No clube de robótica, a Debinha testa um drone de entrega sobre um tapete quadriculado. [confident, clear, unhurried voice] No programa, cada lugar tem um endereço com dois números: a base é o ponto zero, zero, e a casa de entrega é o ponto três, quatro. O primeiro número diz quanto andar para a direita, e o segundo, quanto subir. [engaging, energetic, conversational voice] Um robô preso às linhas do tapete anda três e depois quatro: sete quadrados. O drone voa reto. [curious] O voo em linha reta tem quantos quadrados? Faça a sua aposta. [short pause] [confident, clear, unhurried voice] A Debinha esticou um barbante da base até a casa e o deitou na borda do tapete: cinco quadrados. [pleased, lively voice] A reta é mais curta que o caminho pela malha: cinco contra sete, porque ela corta o canto. [interested, animated voice] E uma curiosidade: desenhe um quadrado em cada lado do triângulo. Nove quadradinhos e dezesseis quadradinhos, juntos, dão vinte e cinco, exatamente o quadrado do lado inclinado. [curious] Isso funciona em qualquer triângulo, ou só nesse do drone? [thoughtful] Boa pergunta, Zappy! Vale em todo triângulo com um canto reto, e você vai estudar essa relação com calma mais adiante. [upbeat, encouraging voice] Com o dedo no ar, mostre o caminho do robô e o voo do drone, e diga qual é mais curto. [short pause] O drone faz o caminho mais curto, em linha reta.
```

## Parte 2 · O mesmo triângulo, maior

**Clipe:** `video-10-ideia-1`

**Na tela:** No "Na fase do Dedé, um dragão voa reto do castelo, no ponto zero, zero, até a torre, no ponto seis, oito.", quarto do Dedé; no notebook, um mapa em malha com o castelo no canto, a torre em (6, 8) e o dragão; Debinha sentada ao lado. Helena à esquerda. No "Quantos quadrados tem o voo do dragão?", pausa de 3 s: nada se mexe. No "A Debinha desenhou os quadrados nos lados: trinta e seis e sessenta e quatro quadradinhos, cem ao todo, e o quadrado de cem tem lado dez.", na metade esquerda, o triângulo de lados 6 e 8 com um quadrado em cada lado: 36, 64 e o inclinado com 100; embaixo, lado 10. No "O Dedé reconheceu o triângulo do drone, com tudo dobrado: se os lados dobram, a reta também dobra, dez.", na metade direita, na mesma escala, o triângulo 3, 4 e 5 e, ao lado, o mesmo triângulo ampliado duas vezes, com 6, 8 e 10. No "Os quadrados da Debinha ficaram quatro vezes maiores que os do drone. Por que a reta só dobrou?", pausa de 3 s: as duas metades paradas. No "Porque, quando o triângulo é ampliado, todos os lados crescem na mesma proporção.", o quadrado de lado 3 é coberto por quatro cópias de si mesmo dentro do quadrado de lado 6, enquanto o lado só dobra. No "O atalho do Dedé só serve para um triângulo ampliado; os quadrados da Debinha servem para qualquer canto reto.", embaixo dos triângulos, o rótulo “Só se for ampliado”; embaixo dos quadrados, “Qualquer canto reto”. No "Agora é a sua vez, numa malha em que cada quadrado vale quatro.", fusão para o palco do jogo da aula 10; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Andar até B”, “Os dois lados”, “A reta AB”. No "A está no ponto zero, zero, e B no ponto doze, dezesseis. Antes de andar, aposte: a reta de A até B é menor, igual ou maior que doze mais dezesseis?", pausa de 3 s: visual do jogo: a malha com A em (0, 0) e B em (12, 16), sem nenhum caminho traçado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na fase do Dedé, um dragão voa reto do castelo, no ponto zero, zero, até a torre, no ponto seis, oito. [curious] Quantos quadrados tem o voo do dragão? [short pause] [engaging, energetic, conversational voice] A Debinha desenhou os quadrados nos lados: trinta e seis e sessenta e quatro quadradinhos, cem ao todo, e o quadrado de cem tem lado dez. O Dedé reconheceu o triângulo do drone, com tudo dobrado: se os lados dobram, a reta também dobra, dez. [curious] Os quadrados da Debinha ficaram quatro vezes maiores que os do drone. Por que a reta só dobrou? [short pause] [pleased, lively voice] Porque, quando o triângulo é ampliado, todos os lados crescem na mesma proporção. Quem fica quatro vezes maior é a área de cada quadrado. [engaging, energetic, conversational voice] O atalho do Dedé só serve para um triângulo ampliado; os quadrados da Debinha servem para qualquer canto reto. [upbeat, encouraging voice] Agora é a sua vez, numa malha em que cada quadrado vale quatro. O plano tem três passos: andar até B, olhar os dois lados e achar a reta de A até B. [curious] A está no ponto zero, zero, e B no ponto doze, dezesseis. Antes de andar, aposte: a reta de A até B é menor, igual ou maior que doze mais dezesseis? [short pause] [upbeat, encouraging voice] Teste na malha.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** A está em (0, 0). Leve o ponto até B = (12, 16). Cada quadrado vale 4. Rever: “No vídeo: o primeiro número diz quanto andar para a direita, e o segundo, quanto subir. A reta é mais curta que o caminho pela malha.”
2. **Agora outro caso:** Agora cada quadrado vale 8. Leve o ponto até B = (24, 32). Rever: “No vídeo: quando o triângulo é ampliado, todos os lados crescem na mesma proporção.”

**Verificação da apostila:** A=(0,0) e B=(24,32). Qual é a distância AB? Referência para quem acompanha: Pitágoras: raiz de 576+1024=40.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: a vareta da pipa grande

**Clipe:** `video-10-conferir`

**Na tela:** No "A Debinha fez uma pipa com uma vareta atravessada de canto a canto, de cinquenta centímetros.", praça do bairro; Debinha no banco com uma pipa pronta e varetas soltas; Dedé segura o carretel. Helena à esquerda. No "Ela lembrou que, quando o tamanho dobra, a área fica quatro vezes maior.", um balão de pensamento sobre a Debinha com “área × 4”. No "Então a vareta também quadruplica: vou comprar uma de dois metros.", Debinha fala, segurando a vareta velha; no balão aparece 50 cm × 4 = 2 m; nada mais se mexe. No "Será que a vareta de dois metros serve na pipa nova?", pausa de 3 s: nada se mexe. No "Não serve.", a pipa pequena e a grande lado a lado, na mesma escala; a pipa pequena cabe quatro vezes dentro da grande, e a vareta grande tem o comprimento de duas varetas pequenas. No "Então a vareta nova tem cem centímetros, um metro.", a vareta de 1 m encaixa de canto a canto na pipa grande; uma vareta de 2 m, tracejada, passa da borda. No "Comprimento dobra, área quadruplica: são medidas diferentes, que crescem de jeitos diferentes.", o balão da Debinha some; ela faz cara de descoberta e pega a vareta certa; Dedé sorri. No "Como você explicaria à Debinha por que a vareta dobra e o papel fica quatro vezes maior?", pausa de 3 s: a cena parada nas duas pipas, na mesma escala.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha fez uma pipa com uma vareta atravessada de canto a canto, de cinquenta centímetros. Agora ela quer uma pipa maior, com a largura e a altura dobradas. [thoughtful] Ela lembrou que, quando o tamanho dobra, a área fica quatro vezes maior. [confident, clear, unhurried voice] Então a vareta também quadruplica: vou comprar uma de dois metros. [curious] Será que a vareta de dois metros serve na pipa nova? [short pause] [reassuring, encouraging voice] Não serve. Numa ampliação, todo comprimento dobra junto: a largura, a altura e também a vareta de canto a canto. Quem fica quatro vezes maior é o papel, porque ele cobre uma área. [confident, clear, unhurried voice] Então a vareta nova tem cem centímetros, um metro. A de dois metros sairia muito para fora da pipa. [pleased, lively voice] Comprimento dobra, área quadruplica: são medidas diferentes, que crescem de jeitos diferentes. [upbeat, encouraging voice] Como você explicaria à Debinha por que a vareta dobra e o papel fica quatro vezes maior? [short pause] Dobrar o lado também muda a quantidade de fileiras.
```
