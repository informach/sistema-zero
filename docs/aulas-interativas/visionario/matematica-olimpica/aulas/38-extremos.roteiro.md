# Aula 38 · Como saber que não existe uma escolha melhor

**Objetivo observável:** Listar todos os retângulos de lados inteiros com uma área dada, testando as larguras só até a raiz quadrada, medir os contornos e justificar que nenhum é menor, sabendo que o contorno nunca fica abaixo de quatro vezes a raiz da área.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Conectar casos concretos, representações e provas. Trabalhar por marcos, com autonomia progressiva e revisão de premissas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-38.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Visionário (15 a 17 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma previsão, de um pedido de prova, de condição ou de contraexemplo é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Interpretar a situação e verificar os fundamentos realmente necessários. Retomar frações, operações, equações e gráficos se preciso.

**Modelo:** Ensinar uma relação nova por vez. Conectar caso, representação e prova; explicitar domínio, hipóteses e o que precisa ser demonstrado.

**Participação:** Escolher um método e justificar sua adequação. Comparar uma alternativa, registrar passos e discutir limite ou fronteira.

**Retirada:** Propor um caso com aparência diferente e pedir que selecione o método. Manter consulta a convenções e fórmulas quando isso não for o objetivo.

**Evidência:** Demonstrar ou refutar com condições explícitas, conferir casos de fronteira e transferir para uma nova situação observada, sem presumir autonomia total.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Um canteiro bom não prova nada

**Clipe:** `video-38-ideia`

**Na tela:** No "O grêmio ganhou dezesseis placas quadradas de grama, de um metro de lado, para um canteiro retangular.", bancada de projeto; em cima, dezesseis placas quadradas de papel e um rolo de tela; a planta do pátio aberta. Dedé e Debinha de pé. Helena à esquerda. No "O Dedé montou um canteiro de um por dezesseis, depois um de dois por oito, e achou vinte metros de tela.", vista de cima: as placas em 1 × 16 (contorno 34) e depois em 2 × 8 (contorno 20), com os números ao lado. No "Melhorou, então parei: esse dois por oito é o melhor canteiro.", Dedé fala, de braços cruzados ao lado das placas em 2 × 8; nada mais se mexe. No "Achar um canteiro bom prova que não existe um melhor?", pausa de 3 s: nada se mexe; o 2 × 8 pulsa. No "Não prova.", a lista: 1 × 16 → 34; 2 × 8 → 20; 4 × 4 → 16; a largura 3 riscada (não fecha); uma linha tracejada em √16 = 4 e, depois dela, os pares invertidos apagados. No "E há um motivo além da lista.", embaixo: (√a − √b)² ≥ 0 ⇒ a + b ≥ 2√(ab); P = 2(a + b) ≥ 4√n; a legenda: a, b = lados; n = ab, a área; P = contorno; igual só se a = b. No "No quadro de fronteira, o Dedé testou: o canteiro de maior área tem também o maior contorno.", quadro de fronteira. Afirmação: “Mais área, mais contorno.” Casos: 2 × 2 e 3 × 3 (confirma); 4 × 4 (área 16, contorno 16) e 1 × 9 (área 9, contorno 20) (derruba, com contorno laranja); dois canteiros de mesma área (nem testa). Condição: “os dois são quadrados”. No "Explique em voz alta por que não é preciso testar larguras maiores que a raiz da área.", pausa de 3 s: volta à bancada com a lista, a desigualdade e o quadro de fronteira, parados.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O grêmio ganhou dezesseis placas quadradas de grama, de um metro de lado, para um canteiro retangular. A tela da cerca é cara: quanto menor o contorno, melhor. [engaging, energetic, conversational voice] O Dedé montou um canteiro de um por dezesseis, depois um de dois por oito, e achou vinte metros de tela. [confident, clear, unhurried voice] Melhorou, então parei: esse dois por oito é o melhor canteiro. [curious] Achar um canteiro bom prova que não existe um melhor? [short pause] [reassuring, encouraging voice] Não prova. A Debinha listou todos os pares de lados inteiros com produto dezesseis, testando as larguras de um até quatro, a raiz de dezesseis. Passou da raiz, os pares só se repetem invertidos. Como a lista está completa, o quatro por quatro, com dezesseis metros, é o menor. [thoughtful] E há um motivo além da lista. Para lados a e b positivos com a vezes b igual a n, a mais b menos duas vezes a raiz de a b é o quadrado da raiz de a menos a raiz de b, e um quadrado nunca é negativo. Por isso o contorno nunca fica abaixo de quatro vezes a raiz de n, e só chega lá quando a é igual a b. No quadro de fronteira, o Dedé testou: o canteiro de maior área tem também o maior contorno. Dois por dois contra três por três confirma. O quatro por quatro contra o um por nove derruba: área maior, contorno menor. A condição que salva é os dois serem quadrados. [upbeat, encouraging voice] Explique em voz alta por que não é preciso testar larguras maiores que a raiz da área. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Testar tudo ou parar na raiz

**Clipe:** `video-38-aplicar`

**Na tela:** No "No jogo que o Dedé publica no Estúdio, o inventário tem trinta casas, e ele quer arrumar todas num retângulo na tela.", quarto do Dedé; no monitor, o editor do Estúdio com trinta casas de inventário soltas. Debinha de pé ao lado. Helena à esquerda. No "O Dedé testou as linhas de uma em uma, de um até trinta, e anotou oito retângulos, em pé e deitados.", metade esquerda: uma coluna de 30 testes, com os que fecham marcados: 1 × 30, 2 × 15, 3 × 10, 5 × 6, 6 × 5, 10 × 3, 15 × 2, 30 × 1. No "A Debinha parou no cinco.", metade direita, a mesma lista vazia de partida: só as larguras 1 a 5 testadas; fecham 1 × 30, 2 × 15, 3 × 10, 5 × 6; embaixo, a ≤ b ⇒ a² ≤ ab = 30 ⇒ a ≤ √30 ≈ 5,5. No "O que cada método mostra que o outro não mostra?", pausa de 3 s: as duas metades paradas, lado a lado. No "A lista do Dedé mostra cada retângulo em pé e deitado, mas cresce com o número.", embaixo do Dedé, o rótulo “Mostra em pé e deitado”; embaixo da Debinha, “Prova que a lista está completa”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 38; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Listar todos”, “Medir o contorno”, “Escolher o menor”. No "São nove quadradinhos, e o um por nove já está na lista.", visual do jogo: nove quadradinhos, o controle de linhas em 1 e, na lista, o 1 × 9 com o contorno escrito. No "Faça a sua aposta: o três por três é um retângulo que entra na lista?", pausa de 3 s: nenhum retângulo novo é guardado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No jogo que o Dedé publica no Estúdio, o inventário tem trinta casas, e ele quer arrumar todas num retângulo na tela. [engaging, energetic, conversational voice] O Dedé testou as linhas de uma em uma, de um até trinta, e anotou oito retângulos, em pé e deitados. [thoughtful] A Debinha parou no cinco. Se a vezes b é trinta e a é o lado menor, a vezes a não passa de trinta, então a não passa da raiz de trinta, que fica entre cinco e seis. [curious] Os dois chegaram aos mesmos retângulos. O que cada método mostra que o outro não mostra? [short pause] [pleased, lively voice] A lista do Dedé mostra cada retângulo em pé e deitado, mas cresce com o número. O corte da Debinha mostra por que a lista está completa: todo par tem um lado até a raiz. Teste as linhas só até a raiz e guarde cada par uma vez. E, se o número é primo, a lista tem um par só. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: primeiro, listar todos; depois, medir o contorno; e, por fim, escolher o menor. [engaging, energetic, conversational voice] São nove quadradinhos, e o um por nove já está na lista. [curious] Faça a sua aposta: o três por três é um retângulo que entra na lista? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e, depois do acerto, pedem o teste da fronteira: tocar o caso que testa de verdade uma afirmação que parece valer sempre e escolher, entre três cartões, a condição que a deixa verdadeira.

1. **Como no vídeo:** Com 9 quadradinhos, que retângulos dá para fazer? 1 × 9 já está na lista. Mude as linhas e guarde. Rever: “No vídeo: o contorno nunca fica abaixo de quatro vezes a raiz de n, e só chega lá quando a é igual a b.”
2. **Agora outro caso:** Agora são 22 quadradinhos, e a lista está vazia. Teste as linhas e guarde cada retângulo. Rever: “No vídeo: teste as linhas só até a raiz e guarde cada par uma vez.”

**Verificação da apostila:** Com 12 quadradinhos, forme um retângulo com lados inteiros. Qual é o menor perímetro? Referência para quem acompanha: Os pares de lados são 1×12, 2×6 e 3×4, com perímetros 26, 16 e 14.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
