# Aula 34 · Raízes, estimativas e operações que preservam o valor

**Objetivo observável:** Localizar a raiz quadrada de um inteiro que não é quadrado perfeito entre dois inteiros consecutivos pelos quadrados vizinhos, justificar pela ordem dos quadrados de números não negativos, comparar com o valor da calculadora e reconhecer que a raiz quadrada é sempre não negativa e que a raiz de uma soma não é a soma das raízes.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-34.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · O painel de azulejos da Debinha

**Clipe:** `video-34-ideia`

**Na tela:** No "A Debinha quer um painel quadrado com cinquenta e cinco azulejos para a parede do quarto.", quarto da Debinha; ela na mesa digitalizadora com uma malha de azulejos e o número 55 no canto. Helena à esquerda. No "A raiz quadrada de n é o número não negativo que, ao quadrado, dá n: é o lado do quadrado de n azulejos.", na malha, um quadrado com o lado marcado; embaixo, √n com o nome escrito: “o lado, nunca negativo”. No "Ela cresceu o quadrado: sete por sete, quarenta e nove azulejos, ainda cabe; oito por oito, sessenta e quatro, passa.", na malha, o quadrado 7 × 7 = 49 em azul; a borda até 8 × 8 = 64 em amarelo, passando de 55. No "Então a raiz de cinquenta e cinco fica entre quais inteiros, e por que não pode ser outro?", pausa de 3 s: os dois quadrados parados, o 55 entre o 49 e o 64. No "Para números não negativos, o quadrado maior tem o lado maior: se a é menor que b, a ao quadrado é menor que b ao quadrado.", embaixo: a² ≤ n < (a + 1)² ⇒ a ≤ √n < a + 1, com a ≥ 0; ao lado, 49 < 55 < 64 ⇒ 7 < √55 < 8. No "No quadro, uma afirmação que tenta muita gente: a raiz de uma soma é a soma das raízes.", quadro de fronteira: em Afirmação, “√(a + b) = √a + √b”; em Casos, √(9 + 0) = 3 com um visto e √(9 + 16) = 5 contra 3 + 4 = 7, riscado. No "A condição que a salva: a ou b igual a zero.", em Condição: “a = 0 ou b = 0”; ao lado, um quadrado de 3 e um de 4 que não fecham um quadrado de 7. No "Diga em voz alta, para a Debinha, entre quais inteiros fica a raiz de setenta, e qual quadrado prova isso.", pausa de 3 s: volta ao quarto com a malha, a desigualdade e o quadro, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A Debinha quer um painel quadrado com cinquenta e cinco azulejos para a parede do quarto. Não fecha: cinquenta e cinco não é um quadrado perfeito. [confident, clear, unhurried voice] A raiz quadrada de n é o número não negativo que, ao quadrado, dá n: é o lado do quadrado de n azulejos. [engaging, energetic, conversational voice] Ela cresceu o quadrado: sete por sete, quarenta e nove azulejos, ainda cabe; oito por oito, sessenta e quatro, passa. [curious] Então a raiz de cinquenta e cinco fica entre quais inteiros, e por que não pode ser outro? [short pause] [pleased, lively voice] Para números não negativos, o quadrado maior tem o lado maior: se a é menor que b, a ao quadrado é menor que b ao quadrado. Por isso, se a ao quadrado cabe em n e a mais um ao quadrado passa, a raiz de n fica entre a e a mais um. Aqui, entre sete e oito. [thoughtful] No quadro, uma afirmação que tenta muita gente: a raiz de uma soma é a soma das raízes. Com nove mais zero, confirma. Com nove mais dezesseis, a raiz dá cinco, e três mais quatro dá sete. [pleased, lively voice] A condição que a salva: a ou b igual a zero. Na malha, juntar dois quadrados não forma um quadrado de lado somado. [upbeat, encouraging voice] Diga em voz alta, para a Debinha, entre quais inteiros fica a raiz de setenta, e qual quadrado prova isso. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · A calculadora ou os quadrados vizinhos

**Clipe:** `video-34-aplicar`

**Na tela:** No "A dupla planeja um canteiro quadrado de cento e cinquenta metros quadrados na horta da escola.", bancada de projeto; Dedé e Debinha com a planta da horta: um canteiro quadrado de 150 m². Helena à esquerda. No "Na calculadora dá doze vírgula dois e pouco: fico com o doze.", Dedé fala; na metade esquerda, a calculadora dele com √150 = 12,247… e o 12 contornado; nada mais se mexe. No "A Debinha comparou com os quadrados vizinhos: doze por doze, cento e quarenta e quatro, cabe; treze por treze, cento e sessenta e nove, passa.", na metade direita, na mesma altura, os quadrados 12 × 12 = 144 e 13 × 13 = 169 em volta do 150. No "Os dois chegaram a doze.", pausa de 3 s: as duas metades paradas, lado a lado. No "A calculadora dá casas decimais, mas depende do aparelho e não diz por quê.", embaixo da calculadora, o rótulo “Um valor”; embaixo dos quadrados, “Uma prova”; 144 ≤ 150 < 169 acende. No "Agora é a sua vez, com a malha.", fusão para o palco do jogo da aula 34; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Passar de 120”, “O que cabe”, “Os vizinhos”. No "O número é a raiz de cento e vinte.", visual do jogo: a malha com um quadradinho só, o alvo “120 quadradinhos” e os botões de borda. No "Antes de crescer, aposte: a raiz de cento e vinte passa de onze?", pausa de 3 s: o quadrado não cresce.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] A dupla planeja um canteiro quadrado de cento e cinquenta metros quadrados na horta da escola. Quantos metros inteiros, no máximo, cabem no lado? [confident, clear, unhurried voice] Na calculadora dá doze vírgula dois e pouco: fico com o doze. [engaging, energetic, conversational voice] A Debinha comparou com os quadrados vizinhos: doze por doze, cento e quarenta e quatro, cabe; treze por treze, cento e sessenta e nove, passa. [curious] Os dois chegaram a doze. Qual dos caminhos prova que é doze? [short pause] [pleased, lively voice] A calculadora dá casas decimais, mas depende do aparelho e não diz por quê. Os quadrados vizinhos provam com uma conta de multiplicar e servem para qualquer número: o menor inteiro é o lado do maior quadrado que cabe. [upbeat, encouraging voice] Agora é a sua vez, com a malha. O plano tem três passos: passar de cento e vinte, o que cabe e os vizinhos. [engaging, energetic, conversational voice] O número é a raiz de cento e vinte. [curious] Antes de crescer, aposte: a raiz de cento e vinte passa de onze? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** √120: cresça o quadrado até passar de 120 quadradinhos. Toque em + borda, ou arraste o canto. Rever: “No vídeo: se a ao quadrado cabe em n e a mais um ao quadrado passa, a raiz de n fica entre a e a mais um.”
2. **Agora outro caso:** Agora 200 quadradinhos. Cresça até passar e ache o menor inteiro. Rever: “No vídeo: o menor inteiro é o lado do maior quadrado que cabe.”

**Verificação da apostila:** A raiz quadrada de 37 fica estritamente entre quais inteiros consecutivos? Informe o menor. Referência para quem acompanha: 36<37<49, então a raiz fica entre 6 e 7.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
