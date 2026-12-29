# Aula 26 · Dos triângulos aos ângulos do polígono

**Objetivo observável:** Somar os ângulos de um polígono cortando-o em triângulos com as diagonais de um canto e explicar, pelos lados que encostam nesse canto, por que os triângulos são sempre dois a menos que os lados.

**Pré-requisitos e apoio:** Conferir o domínio dos fundamentos indicados no mapa do curso. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-26.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · Triângulos a partir de um canto

**Clipe:** `video-26-ideia`

**Na tela:** No "O Dedé está desenhando o emblema da guilda do jogo dele, e o emblema tem dez lados: é um decágono.", quarto do Dedé; no notebook, o emblema azul-marinho de dez lados, grande, com uma estrela amarela no centro. Helena à esquerda. No "Ele quer saber quanto somam os dez ângulos de dentro do emblema, sem medir um por um.", o decágono sozinho, com um arco pequeno em cada canto; na área Problema do quadro de investigação, “soma dos 10 ângulos”. No "Lembra do pentágono?", um canto do decágono fica amarelo. No "Aposto que cada lado faz um triângulo, então são dez.", Dedé fala, olhando o emblema; na área Hipótese aparece “10 lados → 10 triângulos?”; nada mais se mexe. No "Você concorda?", pausa de 3 s: o decágono e a hipótese parados. No "O teste é traçar.", do canto amarelo saem sete diagonais, uma de cada vez; os oito triângulos ganham cores diferentes e um número cada, de 1 a 8. No "Oito triângulos de cento e oitenta graus: oito vezes cento e oitenta, mil quatrocentos e quarenta graus.", embaixo, 8 × 180° = 1440°; os arcos dos cantos do decágono acendem, cobertos pelos ângulos dos triângulos. No "Só cuidado: cento e oitenta graus é a soma de um triângulo inteiro, e não o tamanho de um canto do emblema.", Helena de volta; ao lado, um triângulo com os três arcos juntos numa meia volta e, separado, um canto do emblema com um arco menor. No "Com o dedo na tela, conte os triângulos que saem do canto amarelo e diga quantos são.", pausa de 3 s: volta ao decágono com as diagonais e os oito triângulos coloridos, parado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé está desenhando o emblema da guilda do jogo dele, e o emblema tem dez lados: é um decágono. [engaging, energetic, conversational voice] Ele quer saber quanto somam os dez ângulos de dentro do emblema, sem medir um por um. Lembra do pentágono? De um canto, as diagonais cortam o polígono em triângulos, e cada triângulo soma cento e oitenta graus. [confident, clear, unhurried voice] Aposto que cada lado faz um triângulo, então são dez. [curious] Você concorda? [short pause] [confident, clear, unhurried voice] O teste é traçar. Do canto amarelo saem diagonais para todos os cantos que não são vizinhos dele, e aparecem oito triângulos. [pleased, lively voice] Oito triângulos de cento e oitenta graus: oito vezes cento e oitenta, mil quatrocentos e quarenta graus. Os ângulos dos triângulos juntos cobrem exatamente os ângulos do emblema. [thoughtful] Só cuidado: cento e oitenta graus é a soma de um triângulo inteiro, e não o tamanho de um canto do emblema. [upbeat, encouraging voice] Com o dedo na tela, conte os triângulos que saem do canto amarelo e diga quantos são. [short pause] De um canto do decágono, são oito triângulos.
```

## Parte 2 · A tabela e o porquê

**Clipe:** `video-26-aplicar`

**Na tela:** No "Na aula, a Debinha e o Dedé juntaram tudo o que já tinham traçado numa tabela: o número de lados e o número de triângulos de um canto.", sala do 6º ano; Debinha e Dedé de uniforme diante do quadro branco. Helena à esquerda. No "Quatro lados, dois triângulos.", uma tabela de duas colunas, lados e triângulos, cresce linha a linha: 4 e 2, 5 e 3, 6 e 4, 8 e 6, 10 e 8; ao lado de cada linha, o polígono pequeno com as diagonais de um canto. No "O Dedé olhou a tabela e viu um padrão: os triângulos são sempre dois a menos que os lados.", na metade esquerda, a tabela com uma seta “− 2” ao lado de cada linha. No "Cinco casos deram certo. Isso prova que o padrão vale para qualquer polígono?", pausa de 3 s: nada se mexe. No "A Debinha procurou o porquê no desenho.", na metade direita, o hexágono grande: cada lado longe do canto amarelo acende junto com o seu triângulo; os dois lados que encostam no canto ficam cinza. No "A tabela do Dedé mostrou o padrão, e o desenho da Debinha explicou por que ele vale sempre.", as duas metades acesas juntas; embaixo, “lados − 2 = triângulos”. No "Agora é a sua vez.", fusão para o palco do jogo da aula 26; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Diagonais de um canto”, “Contar triângulos”, “180 cada”. No "O polígono tem oito lados, e um dos cantos é amarelo.", visual do jogo: o polígono de oito lados com o canto amarelo, sem nenhuma diagonal. No "Antes de traçar, aposte: quantos triângulos vão sair do canto amarelo?", pausa de 3 s: nenhuma diagonal aparece.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na aula, a Debinha e o Dedé juntaram tudo o que já tinham traçado numa tabela: o número de lados e o número de triângulos de um canto. [engaging, energetic, conversational voice] Quatro lados, dois triângulos. Cinco lados, três. Seis lados, quatro. Oito lados, seis. Dez lados, oito. O Dedé olhou a tabela e viu um padrão: os triângulos são sempre dois a menos que os lados. [curious] Cinco casos deram certo. Isso prova que o padrão vale para qualquer polígono? [short pause] [confident, clear, unhurried voice] A Debinha procurou o porquê no desenho. Cada triângulo tem, do lado de lá do canto amarelo, um lado do polígono só dele. Os dois lados que encostam no canto não ganham triângulo próprio, por isso sobram os outros. [pleased, lively voice] A tabela do Dedé mostrou o padrão, e o desenho da Debinha explicou por que ele vale sempre. Uma hipótese vira certeza quando ganha uma justificativa. [upbeat, encouraging voice] Agora é a sua vez. O plano tem três passos: as diagonais de um canto, contar os triângulos e cento e oitenta para cada um. [engaging, energetic, conversational voice] O polígono tem oito lados, e um dos cantos é amarelo. [curious] Antes de traçar, aposte: quantos triângulos vão sair do canto amarelo? [short pause] [upbeat, encouraging voice] Trace as diagonais e conte os triângulos.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões.

1. **Como no vídeo:** Qual é a soma dos ângulos de um polígono de 8 lados? Do canto amarelo, trace as diagonais. Rever: “No vídeo: de um canto, as diagonais cortam o polígono em triângulos, e cada triângulo soma cento e oitenta graus.”
2. **Agora outro caso:** Agora um polígono de 12 lados. Trace as diagonais do canto amarelo. Rever: “No vídeo: os dois lados que encostam no canto não ganham triângulo próprio.”

**Verificação da apostila:** Qual é a soma dos ângulos internos de um polígono convexo com 9 lados? Referência para quem acompanha: São 7 triângulos de 180°: 1260°.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.
