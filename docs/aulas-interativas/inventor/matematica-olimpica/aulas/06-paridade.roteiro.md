# Aula 6 · Pares, ímpares e impossibilidades

**Objetivo observável:** Explicar a soma de números pares e ímpares pelas sobras ao formar pares e usar a contagem de casas para mostrar que uma cobertura com dominós é impossível, sem depender de tentativas.

**Pré-requisitos e apoio:** Retomar as representações e operações usadas nos exemplos; não pressupor domínio pela idade. Exemplos numéricos antes da generalização. Diagrama, tabela e expressão conectados explicitamente. Planejar em etapas.

**Produção:** vídeo em flat 2D montado no EdiSVG, com a voz da Helena gerada no ElevenLabs a partir do `.elevenlabs.txt` desta aula. Cena, câmera, atuação e pausas: [storyboard da aula](../producao-flat2d/aula-06.storyboard.md) e `producao-flat2d/cenas.json`. Nenhuma voz ou gravação está pronta.

**Personagens:** Helena conduz e fala. Dedé e Debinha, na versão Inventor (11 e 12 anos) do acervo flat 2D (`art/aulas/flat-2d/`), atuam na cena e, nos clipes que o storyboard indica, dizem uma frase curta com a própria voz (uma aposta, uma objeção ou um plano, nunca a resposta); todo jovem ilustrado é um dos dois. O Zappy entra só nos clipes que o storyboard indica, como parceiro de teste ou contraponto, com uma frase curta dita com a própria voz, e nunca dá a resposta; na página, ele acompanha o Faça você.

**Pausas:** cada `[short pause]` depois de uma pergunta, de uma aposta ou de um pedido de explicação é a vez de quem assiste. A imagem fica parada, a Helena fica em escuta, e a edição estende o silêncio ao tempo marcado no storyboard.

## Como ensinar nesta faixa

**Entrada:** Pedir uma hipótese em um exemplo concreto. Conferir número, unidade, notação e condições antes de usar uma expressão geral.

**Modelo:** Relacionar caso pequeno, diagrama ou tabela e símbolo. Explicar o que permanece e o que muda em cada registro.

**Participação:** Registrar previsão e testar uma mudança por vez. Separar resultado observado e interpretação; oferecer modelo de registro.

**Retirada:** Pedir alteração de um exemplo e discussão do limite da hipótese. Oferecer pistas por necessidade, sem pressupor autonomia por idade.

**Evidência:** Justificativa curta com condições claras e aplicação em outro caso. Vários testes favoráveis não bastam para provar afirmação universal.

**Forma de registro:** Fala, desenho, apontamento ou escrita conforme o objetivo; acesso e pista registrados separadamente.

## Parte 1 · As sobras formam um par

**Clipe:** `video-6-ideia`

**Na tela:** No "Na educação física, o professor pediu duplas.", quadra da escola; Dedé e Debinha de camiseta de time, cada um à frente do seu grupo desenhado em silhuetas. Helena à esquerda. No "Nos dois grupos, sobra uma pessoa sem dupla.", no quadro de investigação, área Problema: 9 bolinhas em 4 duplas e 1 solta; 7 bolinhas em 3 duplas e 1 solta. No "Se os dois grupos jogarem juntos, vai sobrar alguém sem dupla?", pausa de 3 s: nada se mexe; a área Hipótese pulsa. No "Junte os grupos: as duplas continuam duplas, e as duas pessoas que estavam sozinhas formam uma dupla nova.", na área Teste, os dois grupos deslizam um para o outro; as duas bolinhas soltas se encontram e ganham um arco de dupla. No "Então as sobras de dois ímpares formam mais um par, e a soma de dois ímpares é par.", o arco da dupla nova acende; embaixo, “ímpar + ímpar = par”. No "Dá para escrever isso: nove é igual a duas vezes quatro, mais um.", 9 = 2 × 4 + 1 aparece embaixo do grupo do Dedé, com os rótulos “duplas” e “sobra”. No "E um par com um ímpar?", um grupo de 6 em duplas desliza para junto de um grupo de 7; a bolinha solta continua solta. No "Diga em voz alta se um grupo de onze e um grupo de cinco, juntos, formam duplas sem sobra, e explique pelas sobras.", pausa de 3 s: volta ao quadro de investigação completo, parado; Helena ao lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] Na educação física, o professor pediu duplas. O grupo do Dedé tem nove pessoas, e o grupo da Debinha tem sete. [confident, clear, unhurried voice] Nos dois grupos, sobra uma pessoa sem dupla. Um número ímpar é isso: forma pares e sobra um. [curious] Se os dois grupos jogarem juntos, vai sobrar alguém sem dupla? [short pause] [confident, clear, unhurried voice] Junte os grupos: as duplas continuam duplas, e as duas pessoas que estavam sozinhas formam uma dupla nova. [pleased, lively voice] Então as sobras de dois ímpares formam mais um par, e a soma de dois ímpares é par. [confident, clear, unhurried voice] Dá para escrever isso: nove é igual a duas vezes quatro, mais um. O duas vezes quatro são as duplas, e o mais um é a sobra. [engaging, energetic, conversational voice] E um par com um ímpar? A sobra do ímpar continua sozinha, então a soma é ímpar. [upbeat, encouraging voice] Diga em voz alta se um grupo de onze e um grupo de cinco, juntos, formam duplas sem sobra, e explique pelas sobras. [short pause] Agora clique em Próxima parte.
```

## Parte 2 · Tentar ou contar

**Clipe:** `video-6-ideia-1`

**Na tela:** No "No clube de jogos, o Dedé e a Debinha pegaram um pedaço de tabuleiro de três por três e um monte de dominós, cada um do tamanho de duas casas.", mesa do clube de jogos; um tabuleiro de 3 por 3 casas no meio e uma pilha de dominós; Dedé e Debinha sentados. Helena à esquerda. No "Dá para cobrir as nove casas com dominós, sem sobrepor e sem deixar casa vazia?", pausa de 3 s: vista de cima do tabuleiro vazio, parado. No "O Dedé tentou de vários jeitos, deitando e levantando as peças, e sempre sobrou uma casa.", na metade esquerda, três tentativas do Dedé lado a lado, vistas de cima, cada uma com uma casa vazia num lugar diferente. No "A Debinha nem pegou as peças: contou as casas.", na metade direita, na mesma altura, o tabuleiro com as 9 casas numeradas; ao lado, os números que os dominós cobrem: 2, 4, 6, 8, 10; o 9 fica entre o 8 e o 10. No "As tentativas do Dedé provam que é impossível?", pausa de 3 s: as duas metades paradas. No "Ainda não: alguém poderia achar um jeito que ele não tentou.", embaixo das tentativas, o rótulo “Tentou alguns”; embaixo da contagem, “Vale para todos”. No "As tentativas não foram inúteis: foram elas que levantaram a desconfiança.", Helena de volta; Dedé e Debinha olham o tabuleiro juntos. No "Agora é a sua vez, com cartões de números ímpares.", fusão para o palco do jogo da aula 6; o cartão do plano aparece à direita com três linhas, acesas uma de cada vez: “Juntar dois”, “Juntar o terceiro”, “Concluir”. No "Antes de juntar, aposte: três números ímpares podem somar um número par?", pausa de 3 s: visual do jogo: os cartões de números ímpares, cada um com as suas bolinhas, separados; nenhum cartão junto de outro.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] No clube de jogos, o Dedé e a Debinha pegaram um pedaço de tabuleiro de três por três e um monte de dominós, cada um do tamanho de duas casas. [curious] Dá para cobrir as nove casas com dominós, sem sobrepor e sem deixar casa vazia? [short pause] [engaging, energetic, conversational voice] O Dedé tentou de vários jeitos, deitando e levantando as peças, e sempre sobrou uma casa. A Debinha nem pegou as peças: contou as casas. Cada dominó cobre duas, então os dominós sempre cobrem um número par de casas, e nove é ímpar. [curious] As tentativas do Dedé provam que é impossível? [short pause] [pleased, lively voice] Ainda não: alguém poderia achar um jeito que ele não tentou. A conta da Debinha prova, porque vale para qualquer arrumação: cada dominó cobre duas casas, então um número ímpar de casas nunca fecha. [engaging, energetic, conversational voice] As tentativas não foram inúteis: foram elas que levantaram a desconfiança. [upbeat, encouraging voice] Agora é a sua vez, com cartões de números ímpares. O plano tem três passos: juntar dois, juntar o terceiro e concluir. [curious] Antes de juntar, aposte: três números ímpares podem somar um número par? [short pause] [upbeat, encouraging voice] Para descobrir, clique em Próxima parte.
```

## Faça você

Depois do vídeo 2, o jogo da aula, acompanhado pelo Zappy na página. O momento 1 é o caso em que o vídeo 2 para; o momento 2 é um caso novo. O vídeo não mostra a resposta de nenhum dos dois. Os dois momentos mostram o plano que o vídeo 2 apresenta, começam com uma previsão (a aposta em que o vídeo 2 para) e terminam no “Por quê?”, a escolha da razão certa entre três cartões. Depois do jogo, o vídeo 3 mostra o engano comum da aula e fecha a aula.

1. **Como no vídeo:** Junte dois cartões: toque num e depois no outro, ou arraste um sobre o outro. Rever: “No vídeo: as sobras de dois ímpares formam mais um par.”
2. **Agora outro caso:** Toque numa casa para pôr um dominó. "Girar" deixa o dominó deitado ou em pé. Rever: “No vídeo: cada dominó cobre duas casas, então um número ímpar de casas nunca fecha.”

**Verificação da apostila:** É possível que a soma de três números ímpares seja par? Explique por pares ou por expressões. Referência para quem acompanha: Não. Dois ímpares somam um par; somar outro ímpar produz ímpar.

**Critério:** previsão anterior, ação observada, explicação e novo caso. Apoio de acesso e pista matemática são registrados separadamente.

## Parte 3 · Olho no raciocínio: quadrado não é o motivo

**Clipe:** `video-6-conferir`

**Na tela:** No "O Dedé está criando as salas de um jogo, e o chão de cada sala é coberto por placas do tamanho de duas casas.", quarto do Dedé; no notebook, a planta de uma sala quadriculada e uma placa de duas casas; Debinha sentada ao lado. Helena à esquerda. No "Depois do tabuleiro de três por três, o Dedé anotou uma regra para o jogo.", um balão de pensamento sobre o Dedé: “sala quadrada → não dá”. No "Sala quadrada nunca dá para cobrir: o três por três provou.", Dedé fala, digitando a regra no notebook; nada mais se mexe. No "Essa regra se sustenta?", pausa de 3 s: nada se mexe. No "A Debinha desenhou uma sala de quatro por quatro: são dezesseis casas, e oito placas cobrem tudo, duas em cada fileira.", vista de cima de uma sala de 4 por 4; as placas entram duas por fileira, até cobrir as 16 casas. No "O que impedia no três por três não era ser quadrado, e sim ter nove casas, um número ímpar.", lado a lado, na mesma escala: a sala de 3 por 3 com 9 casas e uma vazia, e a de 4 por 4 coberta; embaixo, “9: ímpar” e “16: par”. No "O Dedé riscou a regra e escreveu outra: com um número ímpar de casas, não dá.", o balão do Dedé troca a regra; ele sorri; Debinha faz sinal de positivo. No "Explique em voz alta, como se fosse para o Dedé, por que um único contraexemplo basta para derrubar a regra dele.", pausa de 3 s: a cena parada nas duas salas lado a lado.

**Fala para ElevenLabs:**

```text
[upbeat, welcoming voice] O Dedé está criando as salas de um jogo, e o chão de cada sala é coberto por placas do tamanho de duas casas. [thoughtful] Depois do tabuleiro de três por três, o Dedé anotou uma regra para o jogo. [confident, clear, unhurried voice] Sala quadrada nunca dá para cobrir: o três por três provou. [curious] Essa regra se sustenta? [short pause] [reassuring, encouraging voice] A Debinha desenhou uma sala de quatro por quatro: são dezesseis casas, e oito placas cobrem tudo, duas em cada fileira. Um único caso assim, que derruba a regra, se chama contraexemplo. [confident, clear, unhurried voice] O que impedia no três por três não era ser quadrado, e sim ter nove casas, um número ímpar. O motivo é a conta das casas, e não a forma da sala. [pleased, lively voice] O Dedé riscou a regra e escreveu outra: com um número ímpar de casas, não dá. [upbeat, encouraging voice] Explique em voz alta, como se fosse para o Dedé, por que um único contraexemplo basta para derrubar a regra dele. [short pause] Quando terminar, clique em Concluir aula.
```
