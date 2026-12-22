# Aula 19 · Relacionar ângulos e medidas

**Objetivo observável:** Definir o seno de um ângulo agudo do triângulo retângulo como cateto oposto sobre hipotenusa, justificar por semelhança que ele depende só do ângulo, calcular e simplificar o seno a partir dos lados, justificar que o seno de trinta graus é um meio e achar a área de um triângulo sem ângulo reto pela altura b · sen θ.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-19.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · A inclinação das rampas

**Clipe:** `video-19-ideia`

**Na tela:** No "Na pista de skate do bairro, o Dedé mediu duas rampas.", pista; duas rampas de madeira, uma com “13 dm” na subida e “5 dm” de altura, outra com “26 dm” e “10 dm”; Dedé com a trena, Debinha com o skate. Helena à esquerda. No "Duvido que a menor seja tão íngreme: a maior sobe muito mais.", Debinha fala, apontando a rampa maior com o skate; sobre ela aparece “mais íngreme?”; nada mais se mexe. No "Como comparar a inclinação sem olhar só para a altura?", pausa de 3 s: nada se mexe; as duas rampas paradas, lado a lado. No "Chame de teta o ângulo da rampa com o chão.", θ no pé de cada rampa; sen θ = oposto / hipotenusa, com “oposto: de frente para θ” e “hipotenusa: de frente para o ângulo reto”; 5/13 e 10/26 = 5/13. No "Por que o seno depende só do ângulo?", a rampa pequena se amplia sobre a grande; os lados correspondentes ligados por “× k”; k · oposto / (k · hipotenusa) = oposto / hipotenusa; embaixo, “θ agudo: 0 < sen θ < 1”. No "Agora uma afirmação: quanto maior a rampa, maior o seno do ângulo dela.", o quadro de fronteira com as três áreas fixas; em Afirmação, “rampa maior → seno maior”; em Casos, “13 e 5: 5/13; 25 e 24: 24/25 ✓”. No "Que rampa desta pista derruba a afirmação?", pausa de 3 s: nada se mexe; uma linha vazia em Casos. No "A de vinte e seis: é maior que a de treze e tem o mesmo seno.", em Casos, “26 e 10: 10/26 = 5/13 ✗”; em Condição, “o ângulo cresce”. No "Diga qual das duas rampas da pista é mais íngreme, e por quê.", pausa de 3 s: as duas rampas com “5/13” e o quadro de fronteira parados lado a lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na pista de skate do bairro, o Dedé mediu duas rampas. Uma tem treze decímetros de madeira e cinco de altura; a outra, vinte e seis de madeira e dez de altura. [confident, clear, unhurried voice] Duvido que a menor seja tão íngreme: a maior sobe muito mais. [curious] Como comparar a inclinação sem olhar só para a altura? [short pause] [confident, clear, unhurried voice] Chame de teta o ângulo da rampa com o chão. O seno de teta é o cateto oposto dividido pela hipotenusa: o oposto é a altura, de frente para teta, e a hipotenusa é a madeira, de frente para o ângulo reto. Na pequena, cinco treze avos; na grande, dez vinte e seis avos, que simplifica para cinco treze avos. [interested, animated voice] Por que o seno depende só do ângulo? Duas rampas com o mesmo teta formam triângulos semelhantes: um é o outro ampliado por um fator k. O oposto e a hipotenusa ficam os dois k vezes maiores, e a divisão não muda. Isso vale para todo ângulo agudo de um triângulo retângulo, e o seno fica entre zero e um. [thoughtful] Agora uma afirmação: quanto maior a rampa, maior o seno do ângulo dela. Uma rampa de vinte e cinco com altura vinte e quatro, comparada à de treze, confirma. [curious] Que rampa desta pista derruba a afirmação? [short pause] [reassuring, encouraging voice] A de vinte e seis: é maior que a de treze e tem o mesmo seno. A afirmação só vale se o ângulo também cresce: o seno mede o ângulo, e não o tamanho. [upbeat, encouraging voice] Diga qual das duas rampas da pista é mais íngreme, e por quê. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Traçar a altura ou usar a fórmula

**Clipe:** `video-19-ideia-1`

**Na tela:** No "A Debinha vai pintar o logo do canal dela: um triângulo com lados de doze e de dez centímetros e trinta graus entre eles.", quarto da Debinha; na mesa digitalizadora, o triângulo com lados 12 cm e 10 cm e o ângulo de 30° entre eles; Dedé ao lado. Helena à esquerda. No "Primeiro, o seno de trinta graus.", o triângulo equilátero de lado 2 cortado pela altura; na metade, hipotenusa 2, ângulos de 30° e 60°, o lado 1 de frente para o 30°; sen 30° = 1/2. No "A Debinha traçou a altura sobre o lado doze: ela fica de frente para o ângulo de trinta graus, num triângulo de hipotenusa dez.", na metade esquerda, o desenho da Debinha: a altura tracejada, “h = 10 · sen 30° = 5” e “A = 12 · 5 / 2 = 30”. No "O Dedé partiu do mesmo triângulo e escreveu com letras: a altura é o lado vezes o seno do ângulo.", na metade direita, na mesma altura: h = b · sen θ; A = ½ · a · b · sen θ, com “a, b: os lados” e “θ: o ângulo entre eles”; ½ · 12 · 10 · ½ = 30. No "Os dois acharam trinta.", pausa de 3 s: as duas metades paradas, lado a lado. No "O desenho da Debinha mostra de onde vem a altura e confere a conta.", embaixo do desenho, “mostra a altura, confere”; embaixo da fórmula, “quaisquer a, b e θ agudo”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 19; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “A hipotenusa”, “Oposto e hipotenusa”, “Simplificar”. No "Os catetos medem trinta e dois e vinte e quatro, e teta é o ângulo de frente para o trinta e dois.", visual do jogo: o triângulo retângulo com os catetos 32 (em pé) e 24 (deitado), θ marcado, a hipotenusa com um ponto de interrogação e as etiquetas dos lados. No "Antes de calcular, aposte: o seno de teta fica mais perto de um meio ou de um?", pausa de 3 s: nenhuma etiqueta posta.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha vai pintar o logo do canal dela: um triângulo com lados de doze e de dez centímetros e trinta graus entre eles. Ela quer a área, para comprar a tinta. [confident, clear, unhurried voice] Primeiro, o seno de trinta graus. Um triângulo equilátero de lado dois, cortado ao meio, dá um triângulo retângulo de hipotenusa dois, com o lado um de frente para o ângulo de trinta graus. Então o seno de trinta graus é um meio. [engaging, energetic, conversational voice] A Debinha traçou a altura sobre o lado doze: ela fica de frente para o ângulo de trinta graus, num triângulo de hipotenusa dez. A altura dá cinco, e a área, doze vezes cinco dividido por dois, trinta. O Dedé partiu do mesmo triângulo e escreveu com letras: a altura é o lado vezes o seno do ângulo. Então a área é um meio vezes a vezes b vezes o seno de teta. [curious] Os dois acharam trinta. O que cada jeito deixa ver? [short pause] [pleased, lively voice] O desenho da Debinha mostra de onde vem a altura e confere a conta. A fórmula do Dedé serve para quaisquer lados a e b e qualquer ângulo agudo teta entre eles, sem desenhar de novo, desde que se saiba o seno de teta. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: achar a hipotenusa, pôr o oposto e a hipotenusa na fração e simplificar. [engaging, energetic, conversational voice] Os catetos medem trinta e dois e vinte e quatro, e teta é o ângulo de frente para o trinta e dois. [curious] Antes de calcular, aposte: o seno de teta fica mais perto de um meio ou de um? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Catetos 32 e 24. Qual é o seno de θ, o ângulo oposto ao 32? Primeiro, a hipotenusa. Rever: “No vídeo: o seno de teta é o cateto oposto dividido pela hipotenusa.”
2. **Agora outro caso:** Lados 14 e 14 com 30° entre eles. Qual é a área? Comece pela altura. Rever: “No vídeo: a altura é o lado vezes o seno do ângulo.”

**Verificação da apostila:** Um triângulo tem lados 8 e 8 formando ângulo de 30°. Qual é a área? Referência para quem acompanha: A=ab·senθ/2; aqui (8)×(8)×(1/2)/2=16.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: o seno pelo maior lado

**Clipe:** `video-19-conferir`

**Na tela:** No "Na feira de ciências, o painel solar da robótica fica num suporte triangular.", estande da robótica; o painel solar no suporte triangular de alumínio; Debinha com o caderno, Dedé ajustando o painel. Helena à esquerda. No "As quatro linhas: no triângulo de lados três, quatro e cinco, o seno do ângulo oposto ao três é três quintos; três quintos é o lado oposto dividido pelo maior lado; isso vale nesse triângulo; logo, em todo triângulo, o seno de um ângulo é o lado oposto dividido pelo maior lado.", o argumento da Debinha em linhas numeradas: 1. “Lados 3, 4 e 5: sen = 3/5.” 2. “3/5 = lado oposto / maior lado.” 3. “Vale nesse triângulo.” 4. “Logo, em todo triângulo, sen = lado oposto / maior lado.”. No "Que triângulo derruba a linha quatro?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "O equilátero de lado dois: cada ângulo tem sessenta graus, e o lado oposto dividido pelo maior lado dá um.", o equilátero de lado 2, com “60°” em cada canto e “2/2 = 1?”; a metade dele, com a altura √3 de frente para o 60° e a hipotenusa 2: sen 60° = √3/2 ≈ 0,87; “≠ 1 ✗”. No "A linha dois usou, sem dizer, que o triângulo tem ângulo reto: só aí o maior lado é a hipotenusa.", a linha 2 ganha contorno com “ângulo reto?”; embaixo das linhas, “vale se: triângulo retângulo, θ agudo, maior lado = hipotenusa”. No "A Debinha reescreveu a linha quatro: em todo triângulo retângulo, o seno de um ângulo agudo é o lado oposto dividido pela hipotenusa.", a Debinha troca a linha 4 pela frase nova; o Dedé encosta o esquadro no canto do suporte. No "Diga em voz alta a condição que faltava e como conferir que o suporte do painel tem um ângulo reto.", pausa de 3 s: o argumento corrigido parado, com o esquadro no canto do suporte.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na feira de ciências, o painel solar da robótica fica num suporte triangular. A Debinha quer o seno do ângulo de inclinação e escreveu uma regra para qualquer triângulo. [thoughtful] As quatro linhas: no triângulo de lados três, quatro e cinco, o seno do ângulo oposto ao três é três quintos; três quintos é o lado oposto dividido pelo maior lado; isso vale nesse triângulo; logo, em todo triângulo, o seno de um ângulo é o lado oposto dividido pelo maior lado. [curious] Que triângulo derruba a linha quatro? [short pause] [reassuring, encouraging voice] O equilátero de lado dois: cada ângulo tem sessenta graus, e o lado oposto dividido pelo maior lado dá um. Mas, pela metade do equilátero, o seno de sessenta graus é raiz de três sobre dois, perto de oitenta e sete centésimos, e não um. [confident, clear, unhurried voice] A linha dois usou, sem dizer, que o triângulo tem ângulo reto: só aí o maior lado é a hipotenusa. A regra vale no domínio dos ângulos agudos de um triângulo retângulo. [pleased, lively voice] A Debinha reescreveu a linha quatro: em todo triângulo retângulo, o seno de um ângulo agudo é o lado oposto dividido pela hipotenusa. [upbeat, encouraging voice] Diga em voz alta a condição que faltava e como conferir que o suporte do painel tem um ângulo reto. [short pause] Quando terminar, clique em Concluir aula.
```
