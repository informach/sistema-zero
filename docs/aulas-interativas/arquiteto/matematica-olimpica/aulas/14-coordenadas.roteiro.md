# Aula 14 · Pontos e movimentos no plano

**Objetivo observável:** Localizar um ponto pelo par ordenado, andando primeiro na horizontal e depois na vertical, distinguir o caminho pela malha da distância em linha reta, calcular a distância pela soma das áreas dos quadrados sobre os lados e prever o que acontece com ela quando a malha muda de escala.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Comparar estratégias com critérios. Manter exemplos e consulta disponíveis; ensinar a notação antes de exigi-la.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-14.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Arquiteto (13 e 14 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo adolescente ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de justificativa ou de revisão é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Diagnosticar cálculo, leitura da notação e relação matemática separadamente. Uma iniciação deve manter contexto juvenil.

**Modelo:** Conectar exemplo, representação visual e expressão. Comparar métodos pelo que cada um torna visível e pelas condições de validade.

**Participação:** Escolher entre representações, registrar hipótese e justificar uma exclusão. Aceitar planejamento oral, desenho ou esquema.

**Retirada:** Retirar o modelo de resolução em um novo caso, mantendo exemplos e convenções para consulta. Pedir uma alteração que revele compreensão.

**Evidência:** Argumento verificável, contraexemplo quando cabível e revisão de uma solução. Não inferir transferência a outros domínios de um único acerto.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O endereço e a distância

**Clipe:** `video-14-ideia`

**Na tela:** No "No jogo que o Dedé faz no Estúdio, o robô começa em A, na origem da malha, e o baú está em B, com x igual a oito e y igual a seis.", quarto do Dedé; no notebook, o jogo com uma malha quadriculada, o robô em A = (0, 0) e um baú em B = (8, 6). Debinha sentada ao lado, com o controle. Helena à esquerda. No "O par ordenado oito, seis é um endereço: o primeiro número, x, diz quanto andar na horizontal a partir da origem; o segundo, y, quanto subir.", b = (8, 6); embaixo de 8, “x: quanto anda na horizontal”; embaixo de 6, “y: quanto sobe”; um ponto fantasma em (6, 8) com “outro ponto”. No "O robô anda oito e sobe seis, então o baú fica a catorze.", Debinha fala, com o controle na mão; na malha, o robô faz o caminho em degraus até o baú. No "A Debinha registrou o teste em três linhas.", a solução da Debinha em linhas numeradas: 1. “A = (0, 0) e B = (8, 6).” 2. “O robô anda 8 e sobe 6.” 3. “Distância AB = 8 + 6 = 14.”; na malha, o caminho em degraus fica marcado. No "Catorze é a distância de A até B?", pausa de 3 s: nada se mexe; o caminho em degraus e a reta tracejada de A a B, lado a lado. No "Catorze é o caminho pela malha.", a reta AB acende sobre o caminho em degraus; a linha 3 ganha contorno. No "Para medir a reta, construa quadrados sobre os lados: um de oito por oito, com sessenta e quatro quadradinhos, e um de seis por seis, com trinta e seis.", um quadrado de 8 × 8 cresce sobre o lado horizontal e um de 6 × 6 sobre o vertical, com os números 64 e 36 dentro. No "O quadrado sobre a reta AB cobre exatamente a soma, cem quadradinhos, e dez vezes dez dá cem: AB mede dez.", um quadrado inclinado cresce sobre AB; os quadradinhos dos dois quadrados menores deslizam para dentro dele e o enchem; “100 = 10 × 10” e “AB = 10”. No "Diga em voz alta a diferença entre o caminho pela malha e a distância em linha reta.", pausa de 3 s: a malha parada com o triângulo, os três quadrados e a reta AB.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo que o Dedé faz no Estúdio, o robô começa em A, na origem da malha, e o baú está em B, com x igual a oito e y igual a seis. [confident, clear, unhurried voice] O par ordenado oito, seis é um endereço: o primeiro número, x, diz quanto andar na horizontal a partir da origem; o segundo, y, quanto subir. Trocar a ordem dá outro ponto. O robô anda oito e sobe seis, então o baú fica a catorze. [thoughtful] A Debinha registrou o teste em três linhas. [curious] Catorze é a distância de A até B? [short pause] [reassuring, encouraging voice] Catorze é o caminho pela malha. A distância é a reta AB, o lado comprido do triângulo, e ela é mais curta que os dois lados juntos: a linha três troca o caminho pela distância. [confident, clear, unhurried voice] Para medir a reta, construa quadrados sobre os lados: um de oito por oito, com sessenta e quatro quadradinhos, e um de seis por seis, com trinta e seis. [interested, animated voice] O quadrado sobre a reta AB cobre exatamente a soma, cem quadradinhos, e dez vezes dez dá cem: AB mede dez. Na aula dezesseis, você vai ver por que essa soma sempre vale no triângulo retângulo. [upbeat, encouraging voice] Diga em voz alta a diferença entre o caminho pela malha e a distância em linha reta. [short pause] Na malha, somamos trechos. A diagonal corta caminho.
```

## Parte 2 · Refazer as contas ou usar o fator

**Clipe:** `video-14-ideia-1`

**Na tela:** No "Na fase dois do jogo do Dedé, o mapa cresceu: cada quadrado da malha passou a valer dois metros, e o baú foi para dezesseis, doze.", o notebook com a fase 2: a mesma malha, agora com os rótulos de 2 em 2, e o baú em B = (16, 12). Dedé e Debinha sentados. Helena à esquerda. No "O Dedé refez tudo com quadrados: dezesseis vezes dezesseis dá duzentos e cinquenta e seis, doze vezes doze dá cento e quarenta e quatro, e a soma é quatrocentos, vinte vezes vinte.", na metade esquerda, as contas do Dedé: 256 + 144 = 400 = 20 × 20. No "A Debinha nem fez conta: o triângulo é o de antes ampliado, com os dois lados vezes dois.", na metade direita, na mesma altura, o triângulo de antes e o ampliado, com “× 2” em cada lado e em AB: 10 × 2 = 20. No "O que cada jeito mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "E se só o lado de baixo dobrar, a reta dobra também?", o Zappy aparece no canto de cima da metade direita, longe dos triângulos, e fala; o lado de baixo do triângulo ampliado pisca. No "Boa pergunta, Zappy: aí ela não dobra.", embaixo do fator, “os dois lados × o mesmo número”; nas contas, 400 = 4 × 100 acende; o quadrado sobre AB fica 4 vezes maior, e AB só 2. No "Agora é a sua vez.", fusão para o palco do jogo da aula 14; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Andar até B”, “Os dois lados”, “A reta AB”. No "A está na origem, e B está em vinte, quinze.", visual do jogo: a malha de 5 quadrados com rótulos de 5 em 5, A em (0, 0), o ponto em A e B marcado em (20, 15). No "Antes de andar, aposte: a reta AB é menor, igual ou maior que vinte mais quinze?", pausa de 3 s: o ponto parado em A.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na fase dois do jogo do Dedé, o mapa cresceu: cada quadrado da malha passou a valer dois metros, e o baú foi para dezesseis, doze. [engaging, energetic, conversational voice] O Dedé refez tudo com quadrados: dezesseis vezes dezesseis dá duzentos e cinquenta e seis, doze vezes doze dá cento e quarenta e quatro, e a soma é quatrocentos, vinte vezes vinte. A Debinha nem fez conta: o triângulo é o de antes ampliado, com os dois lados vezes dois. Então a reta também fica vezes dois: dez vezes dois, vinte. [curious] O que cada jeito mostra que o outro não mostra? [short pause] E se só o lado de baixo dobrar, a reta dobra também? [pleased, lively voice] Boa pergunta, Zappy: aí ela não dobra. O fator da Debinha vale para qualquer ampliação, desde que os dois lados mudem pelo mesmo número. As contas do Dedé mostram as áreas: quatrocentos é quatro vezes cem. Os quadrados ficam quatro vezes maiores, enquanto a reta só dobra. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: andar até B, olhar os dois lados e calcular a reta AB. [engaging, energetic, conversational voice] A está na origem, e B está em vinte, quinze. Cada quadrado vale cinco. [curious] Antes de andar, aposte: a reta AB é menor, igual ou maior que vinte mais quinze? [short pause] [upbeat, encouraging voice] Experimente e revise seu plano.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem a revisão da solução de um colega: tocar a linha com o erro e escolher a correção entre três cartões. Depois do jogo, o vídeo 3 revisa com critério uma solução escrita em linhas, com o engano comum da aula, e fecha a aula.

1. **Como no vídeo:** A está em (0, 0). Leve o ponto até B = (20, 15). Cada quadrado vale 5. Rever: “No vídeo: construa quadrados sobre os lados.”
2. **Agora outro caso:** Agora cada quadrado vale 15. Leve o ponto até B = (60, 45) e ache AB. Rever: “No vídeo: os quadrados ficam quatro vezes maiores, enquanto a reta só dobra.”

**Verificação da apostila:** A=(0,0) e B=(24,32). Qual é a distância AB? Referência para quem acompanha: Pitágoras: raiz de 576+1024=40.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Revisão com critério: o fator da rampa

**Clipe:** `video-14-conferir`

**Na tela:** No "No laboratório, o Dedé montou a maquete de uma rampa de skate para a praça do bairro.", bancada do laboratório; a maquete da rampa sobre uma malha, com os lados 4, 3 e a rampa 5; ao lado, o desenho da praça. Dedé e Debinha diante da maquete. Helena à esquerda. No "Ele escreveu a solução em quatro linhas.", a solução do Dedé em linhas numeradas: 1. “Maquete: lados 4 e 3, rampa 5.” 2. “Na praça: lados 16 e 12.” 3. “Lados × 4, então a rampa fica × 16: 5 × 16 = 80.” 4. “Resposta: rampa de 80.”. No "Qual linha tem a falha?", pausa de 3 s: nada se mexe. No "A linha três.", ao lado da linha 3: 16 + 12 = 28 e “80 > 28” com um x; a linha 3 ganha contorno. No "O fator dezesseis é o das áreas: os quadrados sobre os lados ficam dezesseis vezes maiores.", o quadrado sobre o lado 3 da maquete e o quadrado sobre o lado 12 da praça, lado a lado: 16 cópias do pequeno cobrem o grande; o lado só 4. No "O Dedé corrigiu para cinco vezes quatro, vinte, e conferiu com os quadrados: dezesseis vezes dezesseis mais doze vezes doze dá quatrocentos, e vinte vezes vinte também.", o Dedé troca a linha 3 por “Lados × 4, rampa × 4: 5 × 4 = 20” e escreve 256 + 144 = 400 = 20 × 20 com visto. No "Explique em voz alta por que a rampa multiplica por quatro e os quadrados, por dezesseis.", pausa de 3 s: a solução corrigida parada, com a conferência pelos quadrados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No laboratório, o Dedé montou a maquete de uma rampa de skate para a praça do bairro. Na malha da maquete, a rampa anda quatro, sobe três e mede cinco. Na praça, os dois lados vão ser quatro vezes maiores. [engaging, energetic, conversational voice] Ele escreveu a solução em quatro linhas. [curious] Qual linha tem a falha? [short pause] [reassuring, encouraging voice] A linha três. Um critério rápido: a rampa nunca pode passar dos dois lados juntos, dezesseis mais doze, vinte e oito. Oitenta passa muito disso. O fator dezesseis é o das áreas: os quadrados sobre os lados ficam dezesseis vezes maiores. A rampa é um comprimento, como os lados, e fica quatro vezes maior. [pleased, lively voice] O Dedé corrigiu para cinco vezes quatro, vinte, e conferiu com os quadrados: dezesseis vezes dezesseis mais doze vezes doze dá quatrocentos, e vinte vezes vinte também. [upbeat, encouraging voice] Explique em voz alta por que a rampa multiplica por quatro e os quadrados, por dezesseis. [short pause] Quatro vezes quatro dá dezesseis. Uma medida de comprimento tem só um fator.
```
