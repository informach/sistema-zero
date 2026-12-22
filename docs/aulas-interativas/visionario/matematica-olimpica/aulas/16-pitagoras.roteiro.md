# Aula 16 · Distâncias com triângulos retângulos

**Objetivo observável:** Identificar a hipotenusa como o lado de frente para o ângulo reto, justificar a² + b² = c² pela área do quadrado de lado a + b, achar um cateto pela diferença dos quadrados (c² − a², também como (c − a)(c + a)) e explicar por que o cateto que falta não é a diferença dos lados, mesmo quando dois lados quase empatam.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-16.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O mastro da rádio

**Clipe:** `video-16-ideia`

**Na tela:** No "O grêmio vai esticar um cabo de vinte e cinco metros do alto do mastro da rádio até uma estaca a sete metros do pé do mastro.", pátio; o mastro da antena, o cabo de 25 m do alto até a estaca e “7 m” no chão entre o pé do mastro e a estaca; Debinha com a trena, Dedé com o celular. Helena à esquerda. No "Aposto em vinte e cinco menos sete: dezoito metros de mastro.", o triângulo mastro, chão e cabo, com o ângulo reto no pé do mastro; Dedé fala, e ao lado aparece “25 − 7 = 18?”; nada mais se mexe. No "Qual é o lado mais comprido desse triângulo?", pausa de 3 s: nada se mexe; os três lados com a mesma cor. No "A hipotenusa fica de frente para o ângulo reto: aqui, o cabo.", o cabo ganha o rótulo “hipotenusa c”, o mastro “cateto a”, o chão “cateto b”; embaixo, a² + b² = c², com “a, b: catetos, formam o ângulo reto” e “c: hipotenusa, de frente para o ângulo reto”. No "Por que vale?", o quadrado de lado a + b com as quatro cópias nos cantos e o quadrado inclinado de lado c livre no meio; ao lado, (a + b)² = a² + 2ab + b² e (a + b)² = c² + 4 · ab/2; embaixo, a² + b² = c². No "Para achar um cateto, tire os quadrados: seiscentos e vinte e cinco menos quarenta e nove dá quinhentos e setenta e seis, vinte e quatro ao quadrado.", b² = c² − a²; 625 − 49 = 576 = 24 × 24; “mastro: 24 m” no desenho, e o “18?” ganha um x; embaixo, “vale se: ângulo reto, c de frente para ele”. No "A Debinha arriscou: catetos inteiros dão hipotenusa inteira, como sete, vinte e quatro e vinte e cinco.", o quadro de fronteira com as três áreas fixas; em Afirmação, “catetos inteiros → hipotenusa inteira”; em Casos, “7 e 24 → 25 ✓”. No "Que par de catetos derruba essa afirmação?", pausa de 3 s: nada se mexe; a área Casos com uma linha vazia. No "Um e um: a soma dos quadrados dá dois, que não é quadrado de inteiro.", em Casos, “1 e 1 → √2 ✗”; em Condição, “a² + b² é um quadrado perfeito”. No "Aponte a hipotenusa e diga por que o cateto não é a diferença dos lados.", pausa de 3 s: o triângulo do mastro e o quadro de fronteira parados lado a lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio vai esticar um cabo de vinte e cinco metros do alto do mastro da rádio até uma estaca a sete metros do pé do mastro. A Debinha quer a altura do mastro. [confident, clear, unhurried voice] Aposto em vinte e cinco menos sete: dezoito metros de mastro. [curious] Qual é o lado mais comprido desse triângulo? [short pause] [confident, clear, unhurried voice] A hipotenusa fica de frente para o ângulo reto: aqui, o cabo. Com a e b para os catetos, o mastro e o chão, e c para a hipotenusa, a ao quadrado mais b ao quadrado é igual a c ao quadrado. [interested, animated voice] Por que vale? Quatro cópias do triângulo num quadrado de lado a mais b deixam livre um quadrado de lado c. Então a mais b ao quadrado é igual a c ao quadrado mais dois a b; abrindo o quadrado da soma, sobra o teorema. [pleased, lively voice] Para achar um cateto, tire os quadrados: seiscentos e vinte e cinco menos quarenta e nove dá quinhentos e setenta e seis, vinte e quatro ao quadrado. O mastro tem vinte e quatro metros. Vale em todo triângulo com ângulo reto, com c de frente para ele. [thoughtful] A Debinha arriscou: catetos inteiros dão hipotenusa inteira, como sete, vinte e quatro e vinte e cinco. [curious] Que par de catetos derruba essa afirmação? [short pause] [reassuring, encouraging voice] Um e um: a soma dos quadrados dá dois, que não é quadrado de inteiro. A afirmação só vale quando a ao quadrado mais b ao quadrado é um quadrado perfeito. [upbeat, encouraging voice] Aponte a hipotenusa e diga por que o cateto não é a diferença dos lados. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Tirar os quadrados ou fatorar a diferença

**Clipe:** `video-16-ideia-1`

**Na tela:** No "Na viagem de formatura, a tirolesa tem um cabo de quarenta e um metros, e as plataformas ficam a quarenta metros uma da outra na horizontal.", acampamento; a tirolesa com o cabo de 41 m, “40 m” na horizontal e o desnível com um ponto de interrogação; Dedé e Debinha de capacete. Helena à esquerda. No "Os dois lados quase empatam, então o desnível parece mínimo: um metro só.", embaixo do triângulo, “41 − 40 = 1?”. No "O Dedé tirou os quadrados direto: mil seiscentos e oitenta e um menos mil e seiscentos dá oitenta e um, e nove vezes nove é oitenta e um.", na metade esquerda, as contas do Dedé: 41 × 41 = 1681, 40 × 40 = 1600, 1681 − 1600 = 81 = 9 × 9. No "A Debinha partiu do mesmo triângulo e fatorou: c ao quadrado menos a ao quadrado é igual a c menos a, vezes c mais a.", na metade direita, na mesma altura: c² − a² = (c − a)(c + a); embaixo, (41 − 40)(41 + 40) = 1 × 81. No "Os dois acharam nove metros.", pausa de 3 s: as duas metades paradas, lado a lado, com “9 m” nas duas. No "Ela mostra por que o desnível não é pequeno: com c menos a igual a um, b ao quadrado vale c mais a.", embaixo das contas do Dedé, “sempre funciona, confere”; embaixo das da Debinha, “se c > a: b² = (c − a)(c + a)”; “c − a = 1 → b² = c + a” pisca. No "Agora é a sua vez.", fusão para o palco do jogo da aula 16; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Achar a hipotenusa”, “Tirar os quadrados”, “O outro lado”. No "Um retângulo tem lado doze e diagonal trinta e sete.", visual do jogo: o retângulo com o lado 12 e a diagonal 37 marcados, o triângulo de baixo com o ângulo reto e o outro lado com um ponto de interrogação. No "Antes de tocar, aposte: o outro lado vai dar mais ou menos que trinta e sete menos doze, vinte e cinco?", pausa de 3 s: nenhum lado tocado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na viagem de formatura, a tirolesa tem um cabo de quarenta e um metros, e as plataformas ficam a quarenta metros uma da outra na horizontal. O Dedé e a Debinha querem o desnível. [thoughtful] Os dois lados quase empatam, então o desnível parece mínimo: um metro só. [engaging, energetic, conversational voice] O Dedé tirou os quadrados direto: mil seiscentos e oitenta e um menos mil e seiscentos dá oitenta e um, e nove vezes nove é oitenta e um. A Debinha partiu do mesmo triângulo e fatorou: c ao quadrado menos a ao quadrado é igual a c menos a, vezes c mais a. Aqui, um vezes oitenta e um. [curious] Os dois acharam nove metros. O que a fatoração mostra que a conta direta esconde? [short pause] [pleased, lively voice] Ela mostra por que o desnível não é pequeno: com c menos a igual a um, b ao quadrado vale c mais a. A conta do Dedé serve para quaisquer medidas e confere; a da Debinha vale para todo c maior que a e explica o tamanho. Mesmo com dois lados quase iguais, o cateto que falta não é a diferença deles. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: achar a hipotenusa, tirar os quadrados e achar o outro lado. [engaging, energetic, conversational voice] Um retângulo tem lado doze e diagonal trinta e sete. [curious] Antes de tocar, aposte: o outro lado vai dar mais ou menos que trinta e sete menos doze, vinte e cinco? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira. Depois do jogo, o vídeo 3 (“Prova ou contraexemplo”) testa a fronteira de um argumento escrito em linhas e fecha a aula.

1. **Como no vídeo:** Um retângulo tem lado 12 e diagonal 37. Qual é o outro lado? Toque primeiro na hipotenusa. Rever: “No vídeo: a hipotenusa fica de frente para o ângulo reto.”
2. **Agora outro caso:** Agora lado 60 e diagonal 61. Toque na hipotenusa. Rever: “No vídeo: mesmo com dois lados quase iguais, o cateto que falta não é a diferença deles.”

**Verificação da apostila:** Um retângulo tem um lado 20 e diagonal 52. Qual é o outro lado? Referência para quem acompanha: Outro lado²=(52)²−(20)²=2304; lado=48.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Prova ou contraexemplo: o terceiro lado do suporte

**Clipe:** `video-16-conferir`

**Na tela:** No "Na robótica, o Dedé vai montar o suporte de uma prateleira com duas barras, de seis e de oito decímetros, e uma terceira barra fechando o triângulo.", bancada de projeto; as barras de 6 dm e 8 dm presas por um parafuso, a prateleira encostada e a terceira barra solta; Dedé com a chave, Debinha com a trena. Helena à esquerda. No "Ele escreveu quatro linhas: dois lados, seis e oito; trinta e seis mais sessenta e quatro dá cem, que é dez ao quadrado; o terceiro lado mede dez; logo, todo triângulo com dois lados seis e oito tem o terceiro lado dez.", o argumento do Dedé em linhas numeradas: 1. “Dois lados: 6 e 8.” 2. “36 + 64 = 100 = 10².” 3. “O terceiro lado mede 10.” 4. “Logo, todo triângulo com lados 6 e 8 tem o terceiro lado 10.”. No "Que triângulo com lados seis e oito derruba a linha quatro?", pausa de 3 s: nada se mexe; as quatro linhas paradas. No "Abra mais o ângulo entre as barras: o terceiro lado pode medir doze, e seis, oito e doze formam um triângulo, porque seis mais oito passa de doze.", as barras de 6 e 8 se abrem; a terceira barra cresce até 12; “6 + 8 = 14 > 12 ✓”; a linha 2 ganha contorno e “ângulo reto?” ao lado. No "O argumento vale no domínio dos triângulos com ângulo reto entre os lados seis e oito.", embaixo das linhas, “vale se: ângulo reto entre os lados 6 e 8”; ao lado, “sem ele: 2 < terceiro lado < 14”. No "O Dedé reescreveu a linha quatro: se o ângulo entre os lados seis e oito é reto, o terceiro lado mede dez.", o Dedé troca a linha 4 por “Se o ângulo entre os lados 6 e 8 é reto, o terceiro lado mede 10.”; o esquadro encosta no canto da prateleira. No "Diga em voz alta a condição que faltava e por que o terceiro lado fica entre dois e catorze.", pausa de 3 s: o argumento corrigido parado, com o esquadro no canto.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na robótica, o Dedé vai montar o suporte de uma prateleira com duas barras, de seis e de oito decímetros, e uma terceira barra fechando o triângulo. [thoughtful] Ele escreveu quatro linhas: dois lados, seis e oito; trinta e seis mais sessenta e quatro dá cem, que é dez ao quadrado; o terceiro lado mede dez; logo, todo triângulo com dois lados seis e oito tem o terceiro lado dez. [curious] Que triângulo com lados seis e oito derruba a linha quatro? [short pause] [reassuring, encouraging voice] Abra mais o ângulo entre as barras: o terceiro lado pode medir doze, e seis, oito e doze formam um triângulo, porque seis mais oito passa de doze. A linha dois usou, sem dizer, um ângulo reto entre as barras. [confident, clear, unhurried voice] O argumento vale no domínio dos triângulos com ângulo reto entre os lados seis e oito. Sem essa condição, o terceiro lado pode ter qualquer medida entre dois e catorze. [pleased, lively voice] O Dedé reescreveu a linha quatro: se o ângulo entre os lados seis e oito é reto, o terceiro lado mede dez. Para a prateleira, ele confere o canto com o esquadro. [upbeat, encouraging voice] Diga em voz alta a condição que faltava e por que o terceiro lado fica entre dois e catorze. [short pause] Quando terminar, clique em Concluir aula.
```
