# Aula 14 · Relações geométricas que explicam a figura

**Objetivo observável:** Decompor um polígono convexo em triângulos a partir de um vértice, escrever a soma dos ângulos internos como n menos dois vezes cento e oitenta graus, provar que cada lado a mais acrescenta cento e oitenta graus e dizer as hipóteses de que essa decomposição precisa.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-14.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O tablado de oito lados

**Clipe:** `video-14-ideia`

**Na tela:** No "O grêmio vai montar um tablado de oito lados para a apresentação de dança, e o Dedé desenha as tábuas do contorno.", quarto do Dedé; no segundo monitor, o desenho do tablado octogonal visto de cima. Helena à esquerda. No "Como somar oito ângulos sem medir nenhum?", pausa de 3 s: o tablado com os oito cantos marcados por arcos. No "Ele testou nos menores: o triângulo soma cento e oitenta graus; o quadrilátero, cortado por uma diagonal, vira dois triângulos, trezentos e sessenta; o pentágono, três triângulos, quinhentos e quarenta.", em fila: o triângulo, o quadrilátero com 1 diagonal e o pentágono com 2 diagonais saindo do mesmo canto; embaixo, 180°, 360° e 540°. No "A conjectura: S de n é igual a n menos dois vezes cento e oitenta graus.", embaixo: S(n) = (n − 2) · 180°; sob o n, “lados”; sob o S(n), “soma dos ângulos internos”. No "Por que vale?", no tablado, do canto de cima saem 5 diagonais; os 6 triângulos se pintam, e os arcos dos cantos se dividem entre eles. No "Para o octógono, seis vezes cento e oitenta, mil e oitenta graus.", a notação vira 6 · 180° = 1080°; ao lado, “convexo, n ≥ 3”. No "No quadro de fronteira, a afirmação: de qualquer canto, as diagonais cortam o polígono em n menos dois triângulos.", o quadro de fronteira aparece; Afirmação: “De qualquer canto: n − 2 triângulos.”; Casos: “octógono convexo”, com um visto. No "Mas num tablado em forma de L, com um canto para dentro, uma diagonal de um dos cantos passa por fora do tablado.", na área Casos, embaixo: o tablado em L com uma diagonal tracejada por fora dela, com um X. No "A condição: o polígono é convexo, sem canto para dentro.", na área Condição: “convexo: nenhum canto para dentro”. No "Diga em voz alta quantas diagonais e quantos triângulos saem de um canto de um polígono de dez lados.", pausa de 3 s: o tablado, a notação e o quadro de fronteira, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio vai montar um tablado de oito lados para a apresentação de dança, e o Dedé desenha as tábuas do contorno. Para cortar os cantos, ele precisa da soma dos ângulos internos. [curious] Como somar oito ângulos sem medir nenhum? [short pause] [engaging, energetic, conversational voice] Ele testou nos menores: o triângulo soma cento e oitenta graus; o quadrilátero, cortado por uma diagonal, vira dois triângulos, trezentos e sessenta; o pentágono, três triângulos, quinhentos e quarenta. [confident, clear, unhurried voice] A conjectura: S de n é igual a n menos dois vezes cento e oitenta graus. O n é o número de lados, e o S de n, a soma dos ângulos internos. [thoughtful] Por que vale? De um canto saem n menos três diagonais e n menos dois triângulos. Os ângulos dos triângulos juntos formam exatamente os ângulos do polígono, porque eles só se encontram nos cantos. [pleased, lively voice] Para o octógono, seis vezes cento e oitenta, mil e oitenta graus. E vale para todo polígono convexo de n lados, com n maior ou igual a três. [thoughtful] No quadro de fronteira, a afirmação: de qualquer canto, as diagonais cortam o polígono em n menos dois triângulos. O tablado convexo confirma. [engaging, energetic, conversational voice] Mas num tablado em forma de L, com um canto para dentro, uma diagonal de um dos cantos passa por fora do tablado. [pleased, lively voice] A condição: o polígono é convexo, sem canto para dentro. [upbeat, encouraging voice] Diga em voz alta quantas diagonais e quantos triângulos saem de um canto de um polígono de dez lados. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Um lado a mais

**Clipe:** `video-14-ideia-1`

**Na tela:** No "O grêmio aumentou o tablado: agora é um eneágono, com nove lados.", bancada de projeto; no notebook, o tablado de oito lados ao lado do de nove; Dedé e Debinha diante dele. Helena à esquerda. No "A Debinha recomeçou do zero: do canto de cima, seis diagonais e sete triângulos, sete vezes cento e oitenta, mil duzentos e sessenta graus.", na metade esquerda, o eneágono com 6 diagonais de um canto e 7 triângulos pintados; embaixo, 7 · 180° = 1260°. No "O Dedé partiu do octógono e colou um triângulo num lado, abrindo um canto novo.", na metade direita, na mesma altura, o octógono com um triângulo colado num lado, formando o eneágono; o triângulo novo pisca; 1080° + 180° = 1260°. No "Em símbolos, S de n mais um é igual a S de n mais cento e oitenta graus.", embaixo do método do Dedé: S(n + 1) = S(n) + 180°; sob o S(n + 1), “um lado a mais”. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A recontagem mostra a figura inteira dividida.", embaixo da recontagem, “a figura inteira”; embaixo da colagem, “de n para n + 1”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 14; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Diagonais de um canto”, “Contar triângulos”, “180 cada”. No "O polígono tem quinze lados, e o canto de cima é o amarelo.", visual do jogo: o polígono de 15 lados com os cantos marcados e o canto de cima amarelo, sem diagonais. No "Antes de traçar: quantos triângulos saem de um canto do polígono de quinze lados?", pausa de 3 s: nenhuma diagonal aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio aumentou o tablado: agora é um eneágono, com nove lados. O Dedé e a Debinha querem a soma nova. [engaging, energetic, conversational voice] A Debinha recomeçou do zero: do canto de cima, seis diagonais e sete triângulos, sete vezes cento e oitenta, mil duzentos e sessenta graus. O Dedé partiu do octógono e colou um triângulo num lado, abrindo um canto novo. Cada lado a mais cola um triângulo, cento e oitenta graus a mais. [confident, clear, unhurried voice] Em símbolos, S de n mais um é igual a S de n mais cento e oitenta graus. [curious] O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] A recontagem mostra a figura inteira dividida. A colagem mostra por que a soma cresce sempre cento e oitenta de um polígono para o seguinte, e vale quando o triângulo colado deixa o polígono convexo. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: diagonais de um canto, contar triângulos e cento e oitenta cada. [engaging, energetic, conversational voice] O polígono tem quinze lados, e o canto de cima é o amarelo. [curious] Antes de traçar: quantos triângulos saem de um canto do polígono de quinze lados? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Qual é a soma dos ângulos de um polígono de 15 lados? Do canto amarelo, trace as diagonais. Rever: “No vídeo: de um canto saem n menos três diagonais e n menos dois triângulos.”
2. **Agora outro caso:** Agora um polígono de 16 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos. Rever: “No vídeo: cada lado a mais cola um triângulo, cento e oitenta graus a mais.”

**Verificação da apostila:** Um polígono regular tem 6 lados. Quanto mede a soma dos ângulos internos? Referência para quem acompanha: De um vértice, dividimos em 4 triângulos: 720°.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: todo polígono regular ladrilha?

**Clipe:** `video-14-conferir`

**Na tela:** No "Na feira de ciências, a Debinha monta um piso de mosaico só com peças regulares iguais.", feira de ciências; Debinha de uniforme diante de uma mesa com peças de mosaico, triângulos, quadrados, pentágonos e hexágonos regulares; Dedé ao lado. Helena à esquerda. No "Qualquer polígono regular serve: é só ir juntando peças em volta.", Debinha fala, com um pentágono de mosaico na mão; nada mais se mexe. No "Ela escreveu um argumento em linhas.", prova em linhas numeradas, uma de cada vez: 1. “Em volta de um ponto: 360°.” 2. “Ângulo do regular: (n − 2) · 180° ÷ n.” 3. “Junto peças até fechar.” 4. “Todo regular ladrilha.”. No "Qual polígono regular derruba a linha quatro?", pausa de 3 s: as quatro linhas paradas. No "O pentágono.", em volta de um ponto, três pentágonos com um vão de 36°; ao lado, quatro pentágonos sobrepostos, em vermelho. No "A linha três supôs, sem dizer, que as peças fecham a volta exatamente.", ao lado da linha 3, o rótulo “supôs: fecha exatamente”; embaixo, “360 ÷ ângulo inteiro”. No "A Debinha reescreveu a linha quatro: o polígono regular ladrilha sozinho quando trezentos e sessenta dividido pelo ângulo é inteiro, o que dá o triângulo, o quadrado e o hexágono.", Debinha risca a linha 4 e escreve: “Ladrilha quando 360 ÷ ângulo é inteiro: triângulo, quadrado e hexágono.”; Dedé confere com as peças. No "Explique em voz alta por que o octógono regular também não ladrilha sozinho.", pausa de 3 s: o argumento corrigido parado, com as peças ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na feira de ciências, a Debinha monta um piso de mosaico só com peças regulares iguais. [confident, clear, unhurried voice] Qualquer polígono regular serve: é só ir juntando peças em volta. [engaging, energetic, conversational voice] Ela escreveu um argumento em linhas. Linha um: em volta de um ponto do piso cabem trezentos e sessenta graus. Linha dois: cada ângulo do polígono regular de n lados mede n menos dois vezes cento e oitenta, dividido por n. Linha três: junto peças em volta do ponto até fechar. Linha quatro: então todo polígono regular ladrilha o piso. [curious] Qual polígono regular derruba a linha quatro? [short pause] [reassuring, encouraging voice] O pentágono. Cada ângulo dele mede cento e oito graus: três peças dão trezentos e vinte e quatro, e sobra um vão; quatro dão quatrocentos e trinta e dois, e as peças se sobrepõem. A linha três supôs, sem dizer, que as peças fecham a volta exatamente. Isso só acontece quando trezentos e sessenta dividido pelo ângulo dá um número inteiro. [pleased, lively voice] A Debinha reescreveu a linha quatro: o polígono regular ladrilha sozinho quando trezentos e sessenta dividido pelo ângulo é inteiro, o que dá o triângulo, o quadrado e o hexágono. [upbeat, encouraging voice] Explique em voz alta por que o octógono regular também não ladrilha sozinho. [short pause] Quando terminar, clique em Concluir aula.
```
